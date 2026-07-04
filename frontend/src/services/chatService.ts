import { supabase } from '@lib/supabase';
import type { ChatMessage, ChatRoom, UserRole } from '@types/database';
import type { RealtimeChannel } from '@supabase/supabase-js';

/**
 * Camada de acesso ao chat de suporte em tempo real. Usa o Supabase
 * Realtime (Postgres Changes) para notificar instantaneamente quando uma
 * nova mensagem é inserida, tanto para o cliente quanto para o painel
 * administrativo (que pode acompanhar múltiplas salas simultaneamente).
 */

/** Busca a sala de chat aberta do cliente autenticado, criando uma nova se não existir. */
export async function getOrCreateMyChatRoom(customerName: string): Promise<ChatRoom> {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;

  if (!userId) {
    throw new Error('Usuário não autenticado.');
  }

  const { data: existing, error: fetchError } = await supabase
    .from('chat_rooms')
    .select('*')
    .eq('customer_id', userId)
    .eq('status', 'open')
    .maybeSingle();

  if (fetchError) {
    throw new Error(`Erro ao buscar sala de chat: ${fetchError.message}`);
  }

  if (existing) {
    return existing as ChatRoom;
  }

  const { data: created, error: createError } = await supabase
    .from('chat_rooms')
    .insert({ customer_id: userId, customer_name: customerName, status: 'open' })
    .select()
    .single();

  if (createError) {
    throw new Error(`Erro ao criar sala de chat: ${createError.message}`);
  }

  return created as ChatRoom;
}

/** [ADMIN] Busca todas as salas de chat abertas, ordenadas pela mensagem mais recente. */
export async function fetchOpenChatRooms(): Promise<ChatRoom[]> {
  const { data, error } = await supabase
    .from('chat_rooms')
    .select('*')
    .eq('status', 'open')
    .order('last_message_at', { ascending: false });

  if (error) {
    throw new Error(`Erro ao buscar salas de chat: ${error.message}`);
  }

  return data as ChatRoom[];
}

/** Busca o histórico de mensagens de uma sala. */
export async function fetchChatMessages(roomId: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from('chat_messages')
    .select('*')
    .eq('room_id', roomId)
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(`Erro ao buscar mensagens: ${error.message}`);
  }

  return data as ChatMessage[];
}

/** Envia uma nova mensagem em uma sala de chat. */
export async function sendChatMessage(
  roomId: string,
  senderId: string,
  senderRole: UserRole,
  content: string
): Promise<ChatMessage> {
  const { data, error } = await supabase
    .from('chat_messages')
    .insert({ room_id: roomId, sender_id: senderId, sender_role: senderRole, content })
    .select()
    .single();

  if (error) {
    throw new Error(`Erro ao enviar mensagem: ${error.message}`);
  }

  return data as ChatMessage;
}

/** [ADMIN] Fecha uma sala de chat (encerra o atendimento). */
export async function closeChatRoom(roomId: string): Promise<void> {
  const { error } = await supabase.from('chat_rooms').update({ status: 'closed' }).eq('id', roomId);

  if (error) {
    throw new Error(`Erro ao encerrar chat: ${error.message}`);
  }
}

/**
 * Inscreve-se para receber novas mensagens em tempo real de uma sala
 * específica via Supabase Realtime. Retorna o canal, que deve ser
 * removido (`supabase.removeChannel`) ao desmontar o componente.
 */
export function subscribeToRoomMessages(
  roomId: string,
  onNewMessage: (message: ChatMessage) => void
): RealtimeChannel {
  return supabase
    .channel(`chat_messages:room:${roomId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `room_id=eq.${roomId}` },
      (payload) => onNewMessage(payload.new as ChatMessage)
    )
    .subscribe();
}

/**
 * [ADMIN] Inscreve-se para receber atualizações em TODAS as salas de chat
 * abertas (novas mensagens de qualquer cliente), usado para detectar
 * novas conversas no painel administrativo sem precisar de polling.
 */
export function subscribeToAllChatRooms(onChange: () => void): RealtimeChannel {
  return supabase
    .channel('chat_rooms:all')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_rooms' }, onChange)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, onChange)
    .subscribe();
}
