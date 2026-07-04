-- ============================================================================
-- Migration: 0002_categories_and_products
-- Descrição: Catálogo de produtos (amigurumis) com categorias, controle de
--            estoque, imagens (Supabase Storage) e produtos esgotados que
--            permanecem visíveis no catálogo (com flag de disponibilidade).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. TABELA: categories
-- ----------------------------------------------------------------------------
create table if not exists public.categories (
  id          uuid primary key default uuid_generate_v4(),
  name        text not null unique,
  slug        text not null unique,
  description text,
  created_at  timestamptz not null default now()
);

comment on table public.categories is 'Categorias de produtos, ex: Animais, Bonecas, Personagens, Chaveiros, Sob Encomenda.';

-- ----------------------------------------------------------------------------
-- 2. TABELA: products
-- ----------------------------------------------------------------------------
create table if not exists public.products (
  id                uuid primary key default uuid_generate_v4(),
  category_id       uuid references public.categories (id) on delete set null,
  name              text not null,
  slug              text not null unique,
  description       text not null default '',
  short_description text,

  -- Preço em centavos (boa prática: evita problemas de arredondamento com float).
  price_cents       integer not null check (price_cents >= 0),
  compare_at_cents  integer check (compare_at_cents is null or compare_at_cents >= price_cents),

  -- Estoque e disponibilidade.
  stock_quantity    integer not null default 0 check (stock_quantity >= 0),
  -- is_active controla se o produto aparece no catálogo (soft delete).
  is_active         boolean not null default true,
  -- allow_backorder permite manter o produto "comprável" via encomenda mesmo
  -- com estoque zero (ex: feito sob encomenda). Quando false e stock = 0,
  -- o produto aparece esgotado, sem opção de compra, apenas de "avise-me".
  allow_backorder   boolean not null default false,

  -- Dimensões físicas usadas no cálculo de frete (em cm e gramas).
  weight_grams      integer not null default 100 check (weight_grams > 0),
  height_cm         numeric(6,2) not null default 10 check (height_cm > 0),
  width_cm          numeric(6,2) not null default 10 check (width_cm > 0),
  length_cm         numeric(6,2) not null default 10 check (length_cm > 0),

  -- Metadados de produto.
  made_to_order     boolean not null default false, -- feito sob encomenda
  production_days   integer,                          -- prazo de produção, se sob encomenda

  created_by        uuid references public.profiles (id),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

comment on table public.products is 'Catálogo de amigurumis. Produtos esgotados continuam visíveis (is_active = true, stock_quantity = 0) apenas sem opção de compra direta.';
comment on column public.products.price_cents is 'Preço armazenado em centavos (R$ 1,00 = 100) para evitar erros de arredondamento com ponto flutuante.';
comment on column public.products.allow_backorder is 'Se true, produto pode ser comprado mesmo com estoque 0 (feito sob encomenda).';

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row
  execute function public.set_updated_at();

create index if not exists idx_products_category on public.products (category_id);
create index if not exists idx_products_active on public.products (is_active);
create index if not exists idx_products_slug on public.products (slug);

-- ----------------------------------------------------------------------------
-- 3. TABELA: product_images
-- Várias imagens por produto, armazenadas no Supabase Storage (bucket
-- "product-images"). Esta tabela guarda apenas o caminho/URL pública.
-- ----------------------------------------------------------------------------
create table if not exists public.product_images (
  id            uuid primary key default uuid_generate_v4(),
  product_id    uuid not null references public.products (id) on delete cascade,
  -- Caminho relativo dentro do bucket do Storage, ex:
  -- "products/coelho-bege/coelho-bege-1.png"
  storage_path  text not null,
  alt_text      text,
  display_order integer not null default 0,
  created_at    timestamptz not null default now()
);

comment on table public.product_images is 'Imagens de cada produto. storage_path referencia um arquivo no bucket "product-images" do Supabase Storage.';

create index if not exists idx_product_images_product on public.product_images (product_id, display_order);

-- ----------------------------------------------------------------------------
-- 4. TABELA: stock_notifications ("avise-me quando chegar")
-- Quando o produto está esgotado (stock = 0 e allow_backorder = false),
-- o cliente pode solicitar para ser avisado quando o estoque for reposto.
-- ----------------------------------------------------------------------------
create table if not exists public.stock_notifications (
  id          uuid primary key default uuid_generate_v4(),
  product_id  uuid not null references public.products (id) on delete cascade,
  user_id     uuid references public.profiles (id) on delete cascade,
  -- Permite também solicitação de visitantes não autenticados, via e-mail.
  email       text not null,
  notified_at timestamptz,
  created_at  timestamptz not null default now(),

  unique (product_id, email)
);

comment on table public.stock_notifications is 'Solicitações de aviso de disponibilidade para produtos esgotados.';

-- ----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY
-- ----------------------------------------------------------------------------
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.stock_notifications enable row level security;

-- categories: leitura pública, escrita só admin.
create policy "categories_select_public"
  on public.categories for select
  using (true);

create policy "categories_insert_admin"
  on public.categories for insert
  with check (public.is_admin());

create policy "categories_update_admin"
  on public.categories for update
  using (public.is_admin());

create policy "categories_delete_admin"
  on public.categories for delete
  using (public.is_admin());

-- products: leitura pública apenas de produtos ativos; admins veem tudo.
create policy "products_select_public_active"
  on public.products for select
  using (is_active = true);

create policy "products_select_admin_all"
  on public.products for select
  using (public.is_admin());

create policy "products_insert_admin"
  on public.products for insert
  with check (public.is_admin());

create policy "products_update_admin"
  on public.products for update
  using (public.is_admin());

create policy "products_delete_admin"
  on public.products for delete
  using (public.is_admin());

-- product_images: leitura pública, escrita só admin.
create policy "product_images_select_public"
  on public.product_images for select
  using (true);

create policy "product_images_insert_admin"
  on public.product_images for insert
  with check (public.is_admin());

create policy "product_images_update_admin"
  on public.product_images for update
  using (public.is_admin());

create policy "product_images_delete_admin"
  on public.product_images for delete
  using (public.is_admin());

-- stock_notifications: qualquer pessoa pode criar solicitação (inclusive
-- visitante anônimo, daí "with check (true)"); leitura restrita ao próprio
-- usuário ou admin.
create policy "stock_notifications_insert_anyone"
  on public.stock_notifications for insert
  with check (true);

create policy "stock_notifications_select_own"
  on public.stock_notifications for select
  using (auth.uid() = user_id);

create policy "stock_notifications_select_admin"
  on public.stock_notifications for select
  using (public.is_admin());

create policy "stock_notifications_update_admin"
  on public.stock_notifications for update
  using (public.is_admin());
