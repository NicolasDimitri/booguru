-- ============================================================================
-- Migration: 0006_checkout_function_and_views
-- Descrição: Função RPC transacional para criar pedido a partir do carrinho
--            (com baixa de estoque atômica) e views úteis para o frontend.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. VIEW: catalog_products
-- View "pronta para o frontend" com imagem principal e nome de categoria já
-- resolvidos, evitando múltiplos joins client-side. Calcula também o campo
-- "is_available_for_purchase", que é a regra central pedida pelo cliente:
-- produto esgotado continua no catálogo, mas sem opção de compra.
-- ----------------------------------------------------------------------------
create or replace view public.catalog_products as
select
  p.id,
  p.name,
  p.slug,
  p.description,
  p.short_description,
  p.price_cents,
  p.compare_at_cents,
  p.stock_quantity,
  p.is_active,
  p.allow_backorder,
  p.made_to_order,
  p.production_days,
  p.weight_grams,
  p.height_cm,
  p.width_cm,
  p.length_cm,
  c.id   as category_id,
  c.name as category_name,
  c.slug as category_slug,
  -- Disponível para compra se tem estoque OU se aceita encomenda mesmo sem estoque.
  (p.stock_quantity > 0 or p.allow_backorder) as is_available_for_purchase,
  (
    select pi.storage_path
    from public.product_images pi
    where pi.product_id = p.id
    order by pi.display_order asc
    limit 1
  ) as primary_image_path,
  (
    select coalesce(round(avg(pr.rating)::numeric, 1), 0)
    from public.product_reviews pr
    where pr.product_id = p.id
  ) as average_rating,
  (
    select count(*)
    from public.product_reviews pr
    where pr.product_id = p.id
  ) as review_count,
  p.created_at
from public.products p
left join public.categories c on c.id = p.category_id
where p.is_active = true;

comment on view public.catalog_products is 'View consolidada do catálogo para o frontend, já com imagem principal, categoria e flag de disponibilidade de compra.';

-- ----------------------------------------------------------------------------
-- 2. FUNÇÃO RPC: create_order_from_cart
-- Cria um pedido a partir dos itens atuais do carrinho do usuário, de forma
-- atômica: valida estoque, cria orders + order_items, decrementa stock e
-- limpa o carrinho — tudo em uma única transação (rollback automático em
-- caso de erro, ex: estoque insuficiente).
-- ----------------------------------------------------------------------------
create or replace function public.create_order_from_cart(
  p_address_id uuid,
  p_shipping_cents integer,
  p_shipping_carrier text,
  p_shipping_service text,
  p_shipping_deadline_days integer
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_order public.orders;
  v_item record;
  v_subtotal_cents integer := 0;
  v_available boolean;
begin
  if v_user_id is null then
    raise exception 'Usuário não autenticado';
  end if;

  -- Garante que o endereço pertence ao usuário.
  if not exists (
    select 1 from public.addresses
    where id = p_address_id and user_id = v_user_id
  ) then
    raise exception 'Endereço inválido para este usuário';
  end if;

  -- Garante que o carrinho não está vazio.
  if not exists (select 1 from public.cart_items where user_id = v_user_id) then
    raise exception 'Carrinho vazio';
  end if;

  -- Valida disponibilidade de cada item e soma o subtotal.
  for v_item in
    select ci.product_id, ci.quantity, p.price_cents, p.name,
           p.stock_quantity, p.allow_backorder
    from public.cart_items ci
    join public.products p on p.id = ci.product_id
    where ci.user_id = v_user_id
  loop
    v_available := (v_item.stock_quantity >= v_item.quantity) or v_item.allow_backorder;

    if not v_available then
      raise exception 'Produto "%" não possui estoque suficiente (disponível: %, solicitado: %)',
        v_item.name, v_item.stock_quantity, v_item.quantity;
    end if;

    v_subtotal_cents := v_subtotal_cents + (v_item.price_cents * v_item.quantity);
  end loop;

  -- Cria o pedido (status inicial: aguardando pagamento).
  insert into public.orders (
    order_number, user_id, address_id, status,
    subtotal_cents, shipping_cents, discount_cents, total_cents,
    shipping_carrier, shipping_service, shipping_deadline_days
  ) values (
    public.generate_order_number(), v_user_id, p_address_id, 'pending_payment',
    v_subtotal_cents, p_shipping_cents, 0, v_subtotal_cents + p_shipping_cents,
    p_shipping_carrier, p_shipping_service, p_shipping_deadline_days
  )
  returning * into v_order;

  -- Copia itens do carrinho para order_items (snapshot) e baixa estoque.
  for v_item in
    select ci.product_id, ci.quantity, p.price_cents, p.name, p.stock_quantity
    from public.cart_items ci
    join public.products p on p.id = ci.product_id
    where ci.user_id = v_user_id
  loop
    insert into public.order_items (
      order_id, product_id, product_name, unit_price_cents, quantity, total_cents
    ) values (
      v_order.id, v_item.product_id, v_item.name, v_item.price_cents,
      v_item.quantity, v_item.price_cents * v_item.quantity
    );

    -- Decrementa estoque sem deixar ficar negativo (encomendas não baixam estoque negativo).
    update public.products
       set stock_quantity = greatest(0, stock_quantity - v_item.quantity)
     where id = v_item.product_id;
  end loop;

  -- Limpa o carrinho do usuário.
  delete from public.cart_items where user_id = v_user_id;

  return v_order;
end;
$$;

comment on function public.create_order_from_cart is 'Cria um pedido a partir do carrinho atual do usuário autenticado, validando estoque e baixando-o atomicamente. Chamada pelo frontend via supabase.rpc().';

-- Apenas usuários autenticados podem executar (a própria função valida auth.uid()).
revoke all on function public.create_order_from_cart from public;
grant execute on function public.create_order_from_cart to authenticated;

-- ----------------------------------------------------------------------------
-- 3. FUNÇÃO RPC: request_stock_notification
-- Permite que qualquer visitante (autenticado ou não) solicite aviso de
-- disponibilidade de um produto esgotado, via e-mail.
-- ----------------------------------------------------------------------------
create or replace function public.request_stock_notification(
  p_product_id uuid,
  p_email text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.stock_notifications (product_id, user_id, email)
  values (p_product_id, auth.uid(), p_email)
  on conflict (product_id, email) do nothing;
end;
$$;

grant execute on function public.request_stock_notification to anon, authenticated;
