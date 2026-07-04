import { useEffect, useState } from 'react';
import { useAuth } from '@contexts/AuthContext';
import { useChatWindows } from '@contexts/ChatWindowsContext';
import { fetchOpenChatRooms, subscribeToAllChatRooms } from '@services/chatService';
import { supabase } from '@lib/supabase';
import type { ChatRoom } from '@types/database';
import { AdminChatWindow } from './AdminChatWindow';
import './AdminChatDock.css';

/**
 * Painel de atendimento do administrador: lista todas as salas de chat
 * abertas e permite abrir várias janelas de conversa simultaneamente,
 * cada uma identificada pelo nome do cliente, lado a lado no rodapé da
 * tela (estilo "Facebook Messenger").
 */
export function AdminChatDock() {
  const { profile } = useAuth();
  const { openWindows, openChatWindow } = useChatWindows();
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  async function loadRooms() {
    try {
      const data = await fetchOpenChatRooms();
      setRooms(data);
    } catch (err) {
      console.error('Erro ao carregar salas de chat:', err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadRooms();

    // Atualiza a lista de salas em tempo real sempre que houver uma nova
    // sala ou uma nova mensagem em qualquer conversa (detecta novos clientes).
    const channel = subscribeToAllChatRooms(loadRooms);

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  if (!profile || profile.role !== 'admin') {
    return null;
  }

  return (
    <>
      <aside className="admin-chat-list">
        <h2>Conversas com clientes</h2>
        {isLoading ? (
          <p className="admin-chat-list__hint">Carregando conversas...</p>
        ) : rooms.length === 0 ? (
          <p className="admin-chat-list__hint">Nenhuma conversa em aberto no momento.</p>
        ) : (
          <ul className="admin-chat-list__items">
            {rooms.map((room) => {
              const isOpenWindow = openWindows.some((w) => w.roomId === room.id);
              return (
                <li key={room.id}>
                  <button
                    className={`admin-chat-list__item ${isOpenWindow ? 'admin-chat-list__item--active' : ''}`}
                    onClick={() => openChatWindow(room.id, room.customer_name)}
                  >
                    <span className="admin-chat-list__avatar">
                      {room.customer_name.charAt(0).toUpperCase()}
                    </span>
                    <span className="admin-chat-list__name">{room.customer_name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </aside>

      <div className="admin-chat-dock">
        {openWindows.map((win) => (
          <AdminChatWindow key={win.roomId} roomId={win.roomId} customerName={win.customerName} />
        ))}
      </div>
    </>
  );
}
