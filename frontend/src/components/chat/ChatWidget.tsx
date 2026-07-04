import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@contexts/AuthContext';
import {
  getOrCreateMyChatRoom,
  fetchChatMessages,
  sendChatMessage,
  subscribeToRoomMessages,
} from '@services/chatService';
import { supabase } from '@lib/supabase';
import type { ChatMessage, ChatRoom } from '@types/database';
import './ChatWidget.css';

/**
 * Janela de chat de suporte flutuante, exibida no canto inferior direito
 * para clientes (autenticados). Pode ser minimizada/expandida e mantém o
 * histórico de mensagens em tempo real via Supabase Realtime.
 *
 * Visitantes não autenticados veem um botão que os convida a entrar/criar
 * conta para falar com o suporte (o chat é vinculado a um `customer_id`).
 */
export function ChatWidget() {
  const { user, profile } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [room, setRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Abre a sala (ou cria uma nova) na primeira vez que o widget é aberto.
  useEffect(() => {
    if (!isOpen || !user || !profile || room) return;

    (async () => {
      try {
        const myRoom = await getOrCreateMyChatRoom(profile.full_name);
        setRoom(myRoom);
        const history = await fetchChatMessages(myRoom.id);
        setMessages(history);
      } catch (err) {
        console.error('Erro ao iniciar chat:', err);
      }
    })();
  }, [isOpen, user, profile, room]);

  // Inscreve-se em novas mensagens em tempo real para a sala ativa.
  useEffect(() => {
    if (!room) return;

    const channel = subscribeToRoomMessages(room.id, (newMessage) => {
      setMessages((prev) => [...prev, newMessage]);
    });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [room]);

  // Rola para a última mensagem sempre que a lista muda.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSend(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim() || !room || !user) return;

    setIsSending(true);
    try {
      await sendChatMessage(room.id, user.id, 'customer', draft.trim());
      setDraft('');
    } catch (err) {
      console.error('Erro ao enviar mensagem:', err);
    } finally {
      setIsSending(false);
    }
  }

  // Visitante não autenticado: mostra apenas um convite para entrar.
  if (!user) {
    return (
      <div className="chat-widget chat-widget--guest">
        {isOpen ? (
          <div className="chat-window">
            <div className="chat-window__header">
              <span>Fale com a gente</span>
              <button onClick={() => setIsOpen(false)} aria-label="Fechar chat">
                ✕
              </button>
            </div>
            <div className="chat-window__guest-prompt">
              <p>Entre na sua conta para conversar com nosso suporte em tempo real. 🧶</p>
              <Link to="/entrar" className="chat-window__guest-link">
                Entrar ou criar conta
              </Link>
            </div>
          </div>
        ) : (
          <button className="chat-fab" onClick={() => setIsOpen(true)} aria-label="Abrir chat de suporte">
            💬
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="chat-widget">
      {isOpen ? (
        <div className={`chat-window ${isMinimized ? 'chat-window--minimized' : ''}`}>
          <div className="chat-window__header" onClick={() => setIsMinimized((prev) => !prev)}>
            <span>Suporte Booguru</span>
            <div className="chat-window__header-actions">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMinimized((prev) => !prev);
                }}
                aria-label={isMinimized ? 'Expandir chat' : 'Minimizar chat'}
              >
                {isMinimized ? '▲' : '▼'}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                }}
                aria-label="Fechar chat"
              >
                ✕
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              <div className="chat-window__messages">
                {messages.length === 0 && (
                  <p className="chat-window__empty">
                    Oi, {profile?.full_name.split(' ')[0]}! Como podemos te ajudar hoje? 🧶
                  </p>
                )}
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`chat-bubble ${msg.sender_role === 'admin' ? 'chat-bubble--admin' : 'chat-bubble--customer'}`}
                  >
                    {msg.content}
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              <form onSubmit={handleSend} className="chat-window__form">
                <input
                  type="text"
                  placeholder="Escreva sua mensagem..."
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  aria-label="Mensagem para o suporte"
                />
                <button type="submit" disabled={isSending || !draft.trim()} aria-label="Enviar mensagem">
                  ➤
                </button>
              </form>
            </>
          )}
        </div>
      ) : (
        <button className="chat-fab" onClick={() => setIsOpen(true)} aria-label="Abrir chat de suporte">
          💬
        </button>
      )}
    </div>
  );
}
