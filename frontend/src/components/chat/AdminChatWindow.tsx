import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '@contexts/AuthContext';
import { useChatWindows } from '@contexts/ChatWindowsContext';
import { fetchChatMessages, sendChatMessage, subscribeToRoomMessages, closeChatRoom } from '@services/chatService';
import { supabase } from '@lib/supabase';
import type { ChatMessage } from '@types/database';
import './ChatWidget.css';

interface AdminChatWindowProps {
  roomId: string;
  customerName: string;
}

/**
 * Uma única janela de conversa no painel do administrador. Várias
 * instâncias deste componente podem existir simultaneamente (uma por
 * cliente), cada uma com seu próprio estado de mensagens e minimização,
 * controlado pelo `ChatWindowsContext`.
 */
export function AdminChatWindow({ roomId, customerName }: AdminChatWindowProps) {
  const { user } = useAuth();
  const { openWindows, closeChatWindow, toggleMinimize } = useChatWindows();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const windowState = openWindows.find((w) => w.roomId === roomId);
  const isMinimized = windowState?.isMinimized ?? false;

  useEffect(() => {
    fetchChatMessages(roomId)
      .then(setMessages)
      .catch((err) => console.error('Erro ao carregar mensagens:', err));

    const channel = subscribeToRoomMessages(roomId, (newMessage) => {
      setMessages((prev) => [...prev, newMessage]);
    });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId]);

  useEffect(() => {
    if (!isMinimized) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isMinimized]);

  async function handleSend(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim() || !user) return;

    setIsSending(true);
    try {
      await sendChatMessage(roomId, user.id, 'admin', draft.trim());
      setDraft('');
    } catch (err) {
      console.error('Erro ao enviar mensagem:', err);
    } finally {
      setIsSending(false);
    }
  }

  async function handleCloseConversation() {
    try {
      await closeChatRoom(roomId);
    } catch (err) {
      console.error('Erro ao encerrar conversa:', err);
    } finally {
      closeChatWindow(roomId);
    }
  }

  return (
    <div className={`chat-window admin-chat-window ${isMinimized ? 'chat-window--minimized' : ''}`}>
      <div className="chat-window__header" onClick={() => toggleMinimize(roomId)}>
        <span>{customerName}</span>
        <div className="chat-window__header-actions">
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleMinimize(roomId);
            }}
            aria-label={isMinimized ? 'Expandir conversa' : 'Minimizar conversa'}
          >
            {isMinimized ? '▲' : '▼'}
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleCloseConversation();
            }}
            aria-label="Encerrar e fechar conversa"
          >
            ✕
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          <div className="chat-window__messages">
            {messages.length === 0 && <p className="chat-window__empty">Nenhuma mensagem ainda.</p>}
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`chat-bubble ${msg.sender_role === 'admin' ? 'chat-bubble--customer' : 'chat-bubble--admin'}`}
              >
                {msg.content}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={handleSend} className="chat-window__form">
            <input
              type="text"
              placeholder={`Responder para ${customerName}...`}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-label={`Mensagem para ${customerName}`}
            />
            <button type="submit" disabled={isSending || !draft.trim()} aria-label="Enviar mensagem">
              ➤
            </button>
          </form>
        </>
      )}
    </div>
  );
}
