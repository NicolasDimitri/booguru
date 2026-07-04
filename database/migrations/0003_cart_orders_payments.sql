-- ============================================================================
-- Migration: 0003_cart_orders_payments
-- Descrição: Carrinho de compras, endereços de entrega, pedidos, itens do
--            pedido, registro de frete calculado e pagamentos (PagBank).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. TABELA: addresses
-- Endereços de entrega cadastrados pelo cliente.
-- ----------------------------------------------------------------------------
create table if not exists public.addresses (
  id            uuid primary key default uuid_generate_v4(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  label         text not null default 'Principal', -- ex: "Casa", "Trabalho"
  recipient_name text not null,
  postal_code   text not null,  -- CEP, somente dígitos
  street        text not null,
  number        text not null,
  complement    text,
  neighborhood  text not null,
  city          text not null,
  state         text not null check (char_length(state) = 2), -- UF
  is_default    boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.addresses is 'Endereços de entrega cadastrados pelos clientes.';

drop trigger if exists trg_addresses_updated_at on public.addresses;
create trigger trg_addresses_updated_at
  before update on public.addresses
  for each row
  execute function public.set_updated_at();

create index if not exists idx_addresses_user on public.addresses (user_id);

-- ----------------------------------------------------------------------------
-- 2. TABELA: cart_items
-- Carrinho persistente por usuário autenticado (1 linha por produto).
-- Carrinho de visitantes (não logados) é tratado no frontend (localStorage)
-- e migrado para esta tabela no login/checkout.
-- ----------------------------------------------------------------------------
create table if not exists public.cart_items (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  product_id  uuid not null references public.products (id) on delete cascade,
  quantity    integer not null check (quantity > 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  unique (user_id, product_id)
);

comment on table public.cart_items is 'Itens no carrinho de compras de cada usuário autenticado.';

drop trigger if exists trg_cart_items_updated_at on public.cart_items;
create trigger trg_cart_items_updated_at
  before update on public.cart_items
  for each row
  execute function public.set_updated_at();

create index if not exists idx_cart_items_user on public.cart_items (user_id);

-- ----------------------------------------------------------------------------
-- 3. TABELA: orders
-- ----------------------------------------------------------------------------
create table if not exists public.orders (
  id                  uuid primary key default uuid_generate_v4(),
  -- Código curto e amigável exibido ao cliente, ex: "BOO-2026-000123".
  order_number        text not null unique,
  user_id             uuid not null references public.profiles (id),
  address_id          uuid references public.addresses (id),

  status              public.order_status not null default 'pending_payment',

  -- Valores em centavos.
  subtotal_cents      integer not null check (subtotal_cents >= 0),
  shipping_cents      integer not null default 0 check (shipping_cents >= 0),
  discount_cents      integer not null default 0 check (discount_cents >= 0),
  total_cents         integer not null check (total_cents >= 0),

  -- Dados do frete escolhido (snapshot, para histórico mesmo se a API mudar).
  shipping_carrier    text,        -- ex: "Correios", "Jadlog"
  shipping_service    text,        -- ex: "PAC", "SEDEX"
  shipping_deadline_days integer,

  notes               text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

comment on table public.orders is 'Pedidos realizados pelos clientes.';

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row
  execute function public.set_updated_at();

create index if not exists idx_orders_user on public.orders (user_id);
create index if not exists idx_orders_status on public.orders (status);

-- ----------------------------------------------------------------------------
-- 4. TABELA: order_items
-- Snapshot dos produtos no momento da compra (preço e nome não mudam
-- retroativamente se o produto for alterado depois).
-- ----------------------------------------------------------------------------
create table if not exists public.order_items (
  id                uuid primary key default uuid_generate_v4(),
  order_id          uuid not null references public.orders (id) on delete cascade,
  product_id        uuid references public.products (id),
  product_name      text not null,   -- snapshot do nome no momento da compra
  unit_price_cents  integer not null check (unit_price_cents >= 0),
  quantity          integer not null check (quantity > 0),
  total_cents       integer not null check (total_cents >= 0)
);

comment on table public.order_items is 'Itens de cada pedido, com snapshot de nome e preço no momento da compra.';

create index if not exists idx_order_items_order on public.order_items (order_id);

-- ----------------------------------------------------------------------------
-- 5. TABELA: payments
-- Registro de cada tentativa/transação de pagamento via PagBank.
-- ----------------------------------------------------------------------------
create table if not exists public.payments (
  id                  uuid primary key default uuid_generate_v4(),
  order_id            uuid not null references public.orders (id) on delete cascade,
  -- ID da transação/pedido retornado pela API do PagBank.
  pagbank_order_id    text,
  pagbank_charge_id   text,
  method              text not null check (method in ('credit_card', 'pix', 'boleto')),
  status              public.payment_status not null default 'pending',
  amount_cents        integer not null check (amount_cents >= 0),
  -- Payload bruto de resposta da API, útil para auditoria/depuração.
  raw_response        jsonb,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

comment on table public.payments is 'Transações de pagamento processadas via PagBank (PagSeguro) para cada pedido.';

drop trigger if exists trg_payments_updated_at on public.payments;
create trigger trg_payments_updated_at
  before update on public.payments
  for each row
  execute function public.set_updated_at();

create index if not exists idx_payments_order on public.payments (order_id);
create index if not exists idx_payments_pagbank_order on public.payments (pagbank_order_id);

-- ----------------------------------------------------------------------------
-- 6. FUNÇÃO: gera número de pedido amigável (BOO-AAAA-XXXXXX)
-- ----------------------------------------------------------------------------
create sequence if not exists public.order_number_seq;

create or replace function public.generate_order_number()
returns text
language sql
as $$
  select 'BOO-' || to_char(now(), 'YYYY') || '-' ||
         lpad(nextval('public.order_number_seq')::text, 6, '0');
$$;

-- ----------------------------------------------------------------------------
-- 7. ROW LEVEL SECURITY
-- ----------------------------------------------------------------------------
alter table public.addresses enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;

-- addresses: cada usuário só vê/edita os próprios; admin vê todos (suporte).
create policy "addresses_select_own"
  on public.addresses for select
  using (auth.uid() = user_id);

create policy "addresses_select_admin"
  on public.addresses for select
  using (public.is_admin());

create policy "addresses_insert_own"
  on public.addresses for insert
  with check (auth.uid() = user_id);

create policy "addresses_update_own"
  on public.addresses for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "addresses_delete_own"
  on public.addresses for delete
  using (auth.uid() = user_id);

-- cart_items: cada usuário só vê/edita o próprio carrinho.
create policy "cart_items_select_own"
  on public.cart_items for select
  using (auth.uid() = user_id);

create policy "cart_items_insert_own"
  on public.cart_items for insert
  with check (auth.uid() = user_id);

create policy "cart_items_update_own"
  on public.cart_items for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "cart_items_delete_own"
  on public.cart_items for delete
  using (auth.uid() = user_id);

-- orders: cliente vê só os próprios pedidos; admin vê todos.
create policy "orders_select_own"
  on public.orders for select
  using (auth.uid() = user_id);

create policy "orders_select_admin"
  on public.orders for select
  using (public.is_admin());

-- NOTA DE SEGURANÇA: não existe policy de INSERT para usuários comuns em
-- orders. A única forma de criar um pedido é através da função
-- `create_order_from_cart` (ver migration 0006), que é `security definer`
-- e calcula subtotal/total a partir dos preços reais do catálogo — nunca
-- de input arbitrário do cliente. Se uma policy de insert para o usuário
-- existisse aqui, o cliente poderia criar pedidos via API REST já com
-- status 'paid' ou com total_cents artificialmente baixo.

-- Atualização de status de pedido é restrita ao admin (cliente não pode
-- "marcar como pago" manualmente, por exemplo).
create policy "orders_update_admin"
  on public.orders for update
  using (public.is_admin());

-- Cliente pode cancelar o próprio pedido (a transição específica — apenas
-- para 'cancelled', e apenas a partir de 'pending_payment' — é garantida
-- pelo trigger `trg_restrict_customer_order_update` abaixo, já que RLS por
-- si só não restringe QUAIS colunas podem ser alteradas em uma linha).
create policy "orders_update_own_cancel"
  on public.orders for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- order_items: visível para quem é dono do pedido relacionado, ou admin.
create policy "order_items_select_own"
  on public.order_items for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id and o.user_id = auth.uid()
    )
  );

create policy "order_items_select_admin"
  on public.order_items for select
  using (public.is_admin());

-- NOTA DE SEGURANÇA: não existe policy de INSERT para usuários comuns em
-- order_items. A única forma de criar itens de pedido é através da função
-- `create_order_from_cart` (ver migration 0006), que é `security definer`
-- e roda com privilégios elevados, inserindo preços/nomes vindos do
-- catálogo real — nunca de input arbitrário do cliente. Se uma policy de
-- insert para o usuário fosse adicionada aqui, um cliente poderia inserir
-- itens com preço e nome falsos diretamente via API REST.

-- payments: cliente vê pagamentos dos próprios pedidos; admin vê todos.
-- Escrita feita apenas via Edge Function (service_role), por isso não há
-- policy de insert/update para usuários comuns.
create policy "payments_select_own"
  on public.payments for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = payments.order_id and o.user_id = auth.uid()
    )
  );

create policy "payments_select_admin"
  on public.payments for select
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- 8. TRIGGER DE PROTEÇÃO: restringe o que um CLIENTE (não-admin) pode
-- alterar em seu próprio pedido via UPDATE direto na tabela. A policy de
-- RLS `orders_update_own_cancel` garante apenas a posse da linha — este
-- trigger garante que, quando quem está atualizando não é admin, a única
-- mudança permitida é cancelar um pedido que ainda está pendente de
-- pagamento. Qualquer tentativa de alterar valores, frete ou definir
-- outro status é silenciosamente revertida.
-- ----------------------------------------------------------------------------
create or replace function public.restrict_customer_order_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin() then
    return new;
  end if;

  -- Cliente só pode cancelar um pedido que ainda esteja pendente de pagamento.
  if old.status = 'pending_payment' and new.status = 'cancelled' then
    -- Garante que nenhum outro campo monetário/logístico foi alterado
    -- junto com a mudança de status.
    new.subtotal_cents := old.subtotal_cents;
    new.shipping_cents := old.shipping_cents;
    new.discount_cents := old.discount_cents;
    new.total_cents := old.total_cents;
    new.shipping_carrier := old.shipping_carrier;
    new.shipping_service := old.shipping_service;
    new.shipping_deadline_days := old.shipping_deadline_days;
    new.address_id := old.address_id;
    new.order_number := old.order_number;
    new.user_id := old.user_id;
    return new;
  end if;

  -- Qualquer outra tentativa de alteração por um não-admin é ignorada:
  -- a linha permanece exatamente como estava.
  return old;
end;
$$;

drop trigger if exists trg_restrict_customer_order_update on public.orders;
create trigger trg_restrict_customer_order_update
  before update on public.orders
  for each row
  execute function public.restrict_customer_order_update();
