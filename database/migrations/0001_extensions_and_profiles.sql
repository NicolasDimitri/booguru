-- ============================================================================
-- Migration: 0001_extensions_and_profiles
-- Descrição: Habilita extensões necessárias, cria tipos enumerados e a tabela
--            de perfis de usuário (profiles), espelhando auth.users do
--            Supabase com o campo de hierarquia (admin | customer).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. EXTENSÕES
-- ----------------------------------------------------------------------------
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 2. TIPOS ENUMERADOS
-- ----------------------------------------------------------------------------

-- Hierarquia de usuários da aplicação.
do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum ('admin', 'customer');
  end if;
end $$;

-- Status do pedido, do início ao fim do ciclo de vida.
do $$
begin
  if not exists (select 1 from pg_type where typname = 'order_status') then
    create type public.order_status as enum (
      'pending_payment',  -- pedido criado, aguardando confirmação de pagamento
      'paid',              -- pagamento confirmado pelo PagBank
      'processing',        -- pedido em preparação (crochê em produção/separação)
      'shipped',           -- pedido enviado pela transportadora
      'delivered',         -- pedido entregue ao cliente
      'cancelled',         -- pedido cancelado (por cliente ou admin)
      'refunded'           -- pagamento devolvido
    );
  end if;
end $$;

-- Status do pagamento, refletindo os possíveis estados retornados pelo PagBank.
do $$
begin
  if not exists (select 1 from pg_type where typname = 'payment_status') then
    create type public.payment_status as enum (
      'pending',
      'authorized',
      'paid',
      'declined',
      'cancelled',
      'refunded',
      'chargeback'
    );
  end if;
end $$;

-- Status de uma sala/conversa de chat de suporte.
do $$
begin
  if not exists (select 1 from pg_type where typname = 'chat_status') then
    create type public.chat_status as enum ('open', 'closed');
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 3. TABELA: profiles
-- Espelha auth.users (Supabase Auth) com dados públicos da aplicação e o
-- nível de hierarquia do usuário (admin ou customer).
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null,
  phone       text,
  role        public.user_role not null default 'customer',
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.profiles is
  'Perfil público de cada usuário autenticado. Relaciona 1:1 com auth.users e define a hierarquia (admin/customer).';
comment on column public.profiles.role is
  'Nível de hierarquia do usuário: admin (gerencia loja) ou customer (compra na loja).';

-- Trigger genérica para manter "updated_at" sempre atualizado.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. TRIGGER: cria automaticamente um profile ao registrar um novo usuário
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', 'Cliente Booguru'),
    -- Por padrão todo novo cadastro é 'customer'. Promoção a 'admin' deve
    -- ser feita manualmente no painel do Supabase ou por outro admin.
    'customer'
  );
  return new;
end;
$$;

drop trigger if exists trg_on_auth_user_created on auth.users;
create trigger trg_on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 5. FUNÇÃO HELPER: verifica se o usuário autenticado é admin
-- Usada extensivamente nas policies de RLS das demais tabelas.
-- ----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

comment on function public.is_admin() is
  'Retorna true se o usuário autenticado (auth.uid()) possui role = admin. Usada nas policies de RLS.';

-- ----------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY: profiles
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;

-- Cada usuário pode ler o próprio perfil.
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

-- Admins podem ler todos os perfis (necessário para o painel admin).
create policy "profiles_select_admin"
  on public.profiles for select
  using (public.is_admin());

-- Cada usuário pode atualizar apenas seus próprios dados básicos
-- (full_name, phone, avatar_url) — NUNCA o campo role.
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Apenas admins podem alterar o "role" de qualquer usuário (promover/rebaixar).
create policy "profiles_update_admin"
  on public.profiles for update
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- 7. TRIGGER DE PROTEÇÃO: impede que um usuário comum altere o próprio
-- "role" via UPDATE direto na tabela (ex: chamando a API REST manualmente).
-- A policy de RLS acima garante apenas que o usuário só pode tocar na
-- PRÓPRIA linha — não impede, por si só, que ele altere QUALQUER coluna
-- dessa linha, incluindo "role". Este trigger fecha essa lacuna: se quem
-- está fazendo a alteração não é admin, o valor de "role" é silenciosamente
-- mantido como estava antes, ignorando qualquer tentativa de alterá-lo.
-- ----------------------------------------------------------------------------
create or replace function public.prevent_self_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    new.role := old.role;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_self_role_escalation on public.profiles;
create trigger trg_prevent_self_role_escalation
  before update on public.profiles
  for each row
  execute function public.prevent_self_role_escalation();

-- Inserção é feita exclusivamente pela trigger handle_new_user (security definer),
-- então não há policy de insert para usuários comuns.
