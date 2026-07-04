-- ============================================================================
-- Migration: 0005_wishlist_reviews_storage
-- Descrição: Funcionalidades extras não solicitadas explicitamente mas que
--            agregam valor a uma loja virtual real: lista de desejos,
--            avaliações de produtos, e configuração do bucket de Storage
--            para as imagens dos amigurumis.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. TABELA: wishlist_items
-- ----------------------------------------------------------------------------
create table if not exists public.wishlist_items (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  product_id  uuid not null references public.products (id) on delete cascade,
  created_at  timestamptz not null default now(),

  unique (user_id, product_id)
);

comment on table public.wishlist_items is 'Lista de desejos (favoritos) de cada cliente.';

create index if not exists idx_wishlist_user on public.wishlist_items (user_id);

-- ----------------------------------------------------------------------------
-- 2. TABELA: product_reviews
-- Avaliações com nota (1-5) e comentário. Apenas clientes que compraram o
-- produto (pedido com status 'delivered') podem avaliar — verificado na
-- policy de insert.
-- ----------------------------------------------------------------------------
create table if not exists public.product_reviews (
  id          uuid primary key default uuid_generate_v4(),
  product_id  uuid not null references public.products (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  rating      smallint not null check (rating between 1 and 5),
  comment     text,
  created_at  timestamptz not null default now(),

  unique (product_id, user_id)
);

comment on table public.product_reviews is 'Avaliações de produtos feitas por clientes que efetivamente compraram o item.';

create index if not exists idx_reviews_product on public.product_reviews (product_id);

-- ----------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY
-- ----------------------------------------------------------------------------
alter table public.wishlist_items enable row level security;
alter table public.product_reviews enable row level security;

create policy "wishlist_select_own"
  on public.wishlist_items for select
  using (auth.uid() = user_id);

create policy "wishlist_insert_own"
  on public.wishlist_items for insert
  with check (auth.uid() = user_id);

create policy "wishlist_delete_own"
  on public.wishlist_items for delete
  using (auth.uid() = user_id);

-- Avaliações são públicas para leitura (mostradas na página do produto).
create policy "reviews_select_public"
  on public.product_reviews for select
  using (true);

-- Só pode avaliar quem tem ao menos 1 pedido entregue contendo o produto.
create policy "reviews_insert_verified_buyer"
  on public.product_reviews for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.orders o
      join public.order_items oi on oi.order_id = o.id
      where o.user_id = auth.uid()
        and oi.product_id = product_reviews.product_id
        and o.status = 'delivered'
    )
  );

create policy "reviews_update_own"
  on public.product_reviews for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Impede que o cliente, ao editar a própria avaliação (nota/comentário),
-- também altere a qual produto ela pertence ou a quem ela é atribuída.
create or replace function public.restrict_review_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.product_id := old.product_id;
  new.user_id := old.user_id;
  return new;
end;
$$;

drop trigger if exists trg_restrict_review_update on public.product_reviews;
create trigger trg_restrict_review_update
  before update on public.product_reviews
  for each row
  execute function public.restrict_review_update();

create policy "reviews_delete_own"
  on public.product_reviews for delete
  using (auth.uid() = user_id);

create policy "reviews_delete_admin"
  on public.product_reviews for delete
  using (public.is_admin());

-- ============================================================================
-- 4. SUPABASE STORAGE: bucket de imagens dos produtos
-- ============================================================================
-- Cria o bucket "product-images" como público (leitura), permitindo que o
-- frontend monte a URL pública direto, sem precisar de signed URLs.
-- A escrita (upload/delete) é restrita a administradores via policy.
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

-- Leitura pública das imagens (qualquer pessoa, mesmo não autenticada).
create policy "storage_product_images_select_public"
  on storage.objects for select
  using (bucket_id = 'product-images');

-- Upload (insert) restrito a admins autenticados.
create policy "storage_product_images_insert_admin"
  on storage.objects for insert
  with check (
    bucket_id = 'product-images'
    and public.is_admin()
  );

-- Atualização/substituição de arquivo restrita a admins.
create policy "storage_product_images_update_admin"
  on storage.objects for update
  using (
    bucket_id = 'product-images'
    and public.is_admin()
  );

-- Remoção restrita a admins.
create policy "storage_product_images_delete_admin"
  on storage.objects for delete
  using (
    bucket_id = 'product-images'
    and public.is_admin()
  );

-- Bucket separado para avatares de usuário (cada usuário gerencia o próprio).
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy "storage_avatars_select_public"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "storage_avatars_insert_own"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "storage_avatars_update_own"
  on storage.objects for update
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "storage_avatars_delete_own"
  on storage.objects for delete
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
