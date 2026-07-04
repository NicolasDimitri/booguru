-- ============================================================================
-- Script de inicialização: roles e schemas do Supabase
-- ----------------------------------------------------------------------------
-- A imagem oficial `supabase/postgres` já vem com isso pré-configurado.
-- Este script existe como camada de segurança/idempotência para garantir
-- que os roles e schemas necessários existam antes de aplicar as
-- migrations do projeto (0001_*.sql em diante), mesmo que a imagem do
-- Postgres usada não seja exatamente a oficial do Supabase.
-- ============================================================================

-- Roles usados pelas políticas de RLS e pelos serviços da stack.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin noinherit;
  end if;

  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin noinherit;
  end if;

  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin noinherit bypassrls;
  end if;

  if not exists (select 1 from pg_roles where rolname = 'authenticator') then
    create role authenticator noinherit login password 'postgres';
  end if;
end $$;

grant anon to authenticator;
grant authenticated to authenticator;
grant service_role to authenticator;

-- Schemas usados pelo GoTrue (auth) e pelo Storage API.
create schema if not exists auth;
create schema if not exists storage;
create schema if not exists _realtime;

grant usage on schema public to anon, authenticated, service_role;
grant usage on schema storage to anon, authenticated, service_role;

alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;

-- Tabela minimalista `auth.users`, compatível com o que o GoTrue gerencia
-- e com o que nossas migrations referenciam via foreign key.
-- (O GoTrue, ao iniciar, aplica suas próprias migrations completas nesse
-- schema — esta definição mínima existe apenas para o caso de as
-- migrations do projeto rodarem antes do primeiro boot do GoTrue.)
create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  raw_user_meta_data jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);
