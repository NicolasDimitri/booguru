-- ============================================================================
-- Migration: 0004_support_chat
-- Descrição: Chat de suporte em tempo real entre clientes e administradores.
--            Usa Supabase Realtime (Postgres Changes) para que o admin veja
--            novas mensagens instantaneamente, com múltiplas janelas
--            simultâneas (uma por chat_room).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. TABELA: chat_rooms
-- Uma sala por cliente. O nome do cliente é lido via join com profiles,
-- mas mantemos um snapshot em customer_name para exibição rápida no painel
-- admin sem depender de outro join.
-- ----------------------------------------------------------------------------
create table if not exists public.chat_rooms (
  id              uuid primary key default uuid_generate_v4(),
  customer_id     uuid not null references public.profiles (id) on delete cascade,
  customer_name   text not null,
  status          public.chat_status not null default 'open',
  -- Admin responsável pela conversa (opcional, permite múltiplos admins).
  assigned_admin  uuid references public.profiles (id),
  last_message_at timestamptz not null default now(),
  created_at      timestamptz not null default now()
);

-- Garante no máximo 1 sala "aberta" por cliente, mas permite múltiplas
-- salas com status "closed" preservadas no histórico (uma constraint
-- UNIQUE comum em (customer_id, status) impediria isso).
create unique index if not exists idx_chat_rooms_one_open_per_customer
  on public.chat_rooms (customer_id)
  where (status = 'open');

comment on table public.chat_rooms is 'Salas de chat de suporte, uma por cliente. Permite múltiplas janelas simultâneas no painel admin.';

create index if not exists idx_chat_rooms_customer on public.chat_rooms (customer_id);
create index if not exists idx_chat_rooms_status on public.chat_rooms (status);

-- ----------------------------------------------------------------------------
-- 2. TABELA: chat_messages
-- ----------------------------------------------------------------------------
create table if not exists public.chat_messages (
  id          uuid primary key default uuid_generate_v4(),
  room_id     uuid not null references public.chat_rooms (id) on delete cascade,
  sender_id   uuid not null references public.profiles (id),
  -- Redundante mas útil: evita join extra para saber se renderiza a
  -- mensagem do lado "cliente" ou "admin" na UI.
  sender_role public.user_role not null,
  content     text not null check (char_length(trim(content)) > 0),
  is_read     boolean not null default false,
  created_at  timestamptz not null default now()
);

comment on table public.chat_messages is 'Mensagens trocadas dentro de cada chat_room.';

create index if not exists idx_chat_messages_room on public.chat_messages (room_id, created_at);

-- ----------------------------------------------------------------------------
-- 3. TRIGGER: atualiza last_message_at da sala a cada nova mensagem
-- (usado para ordenar as janelas de chat no painel admin pela mais recente).
-- ----------------------------------------------------------------------------
create or replace function public.touch_chat_room_last_message()
returns trigger
language plpgsql
as $$
begin
  update public.chat_rooms
     set last_message_at = new.created_at
   where id = new.room_id;
  return new;
end;
$$;

drop trigger if exists trg_touch_chat_room on public.chat_messages;
create trigger trg_touch_chat_room
  after insert on public.chat_messages
  for each row
  execute function public.touch_chat_room_last_message();

-- ----------------------------------------------------------------------------
-- 4. HABILITA REALTIME nas tabelas de chat
-- (necessário para o Supabase Realtime emitir eventos de INSERT via
-- websocket para quem estiver com subscription ativa).
-- ----------------------------------------------------------------------------
alter publication supabase_realtime add table public.chat_messages;
alter publication supabase_realtime add table public.chat_rooms;

-- ----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY
-- ----------------------------------------------------------------------------
alter table public.chat_rooms enable row level security;
alter table public.chat_messages enable row level security;

-- chat_rooms: cliente vê só a própria sala; admin vê todas (múltiplas
-- janelas simultâneas no painel).
create policy "chat_rooms_select_own"
  on public.chat_rooms for select
  using (auth.uid() = customer_id);

create policy "chat_rooms_select_admin"
  on public.chat_rooms for select
  using (public.is_admin());

create policy "chat_rooms_insert_own"
  on public.chat_rooms for insert
  with check (auth.uid() = customer_id);

-- Cliente pode apenas fechar a própria sala (a restrição de que somente
-- "status" pode mudar — preservando customer_id, customer_name e
-- assigned_admin — é garantida pelo trigger `trg_restrict_room_update`).
create policy "chat_rooms_update_own"
  on public.chat_rooms for update
  using (auth.uid() = customer_id)
  with check (auth.uid() = customer_id);

create policy "chat_rooms_update_admin"
  on public.chat_rooms for update
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- TRIGGER DE PROTEÇÃO: impede que o cliente altere a própria identidade
-- (customer_id, customer_name) ou o admin responsável através do UPDATE
-- liberado acima — que existe apenas para permitir fechar a sala.
-- ----------------------------------------------------------------------------
create or replace function public.restrict_chat_room_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin() then
    return new;
  end if;

  new.customer_id := old.customer_id;
  new.customer_name := old.customer_name;
  new.assigned_admin := old.assigned_admin;
  return new;
end;
$$;

drop trigger if exists trg_restrict_room_update on public.chat_rooms;
create trigger trg_restrict_room_update
  before update on public.chat_rooms
  for each row
  execute function public.restrict_chat_room_update();

-- chat_messages: visível para o cliente dono da sala e para qualquer admin.
create policy "chat_messages_select_own"
  on public.chat_messages for select
  using (
    exists (
      select 1 from public.chat_rooms r
      where r.id = chat_messages.room_id and r.customer_id = auth.uid()
    )
  );

create policy "chat_messages_select_admin"
  on public.chat_messages for select
  using (public.is_admin());

-- Inserção: cliente só pode enviar mensagem na própria sala, como si mesmo,
-- e com sender_role = 'customer' (não pode forjar uma mensagem que pareça
-- ter vindo do suporte); admin pode enviar em qualquer sala, como si mesmo,
-- com sender_role = 'admin'.
create policy "chat_messages_insert_own"
  on public.chat_messages for insert
  with check (
    sender_id = auth.uid()
    and (
      (
        sender_role = 'customer'
        and exists (
          select 1 from public.chat_rooms r
          where r.id = chat_messages.room_id and r.customer_id = auth.uid()
        )
      )
      or (sender_role = 'admin' and public.is_admin())
    )
  );

-- Permite marcar mensagens como lidas (cliente ou admin participante).
-- A restrição de QUE apenas "is_read" pode mudar (e não o conteúdo da
-- mensagem ou quem a enviou) é garantida pelo trigger
-- `trg_restrict_message_update` abaixo.
create policy "chat_messages_update_read"
  on public.chat_messages for update
  using (
    exists (
      select 1 from public.chat_rooms r
      where r.id = chat_messages.room_id and r.customer_id = auth.uid()
    )
    or public.is_admin()
  );

-- ----------------------------------------------------------------------------
-- 6. TRIGGER DE PROTEÇÃO: impede que o conteúdo, remetente ou sala de uma
-- mensagem já enviada seja adulterado através do UPDATE liberado acima
-- (que existe apenas para permitir marcar `is_read = true`).
-- ----------------------------------------------------------------------------
create or replace function public.restrict_chat_message_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.content := old.content;
  new.sender_id := old.sender_id;
  new.sender_role := old.sender_role;
  new.room_id := old.room_id;
  new.created_at := old.created_at;
  return new;
end;
$$;

drop trigger if exists trg_restrict_message_update on public.chat_messages;
create trigger trg_restrict_message_update
  before update on public.chat_messages
  for each row
  execute function public.restrict_chat_message_update();
