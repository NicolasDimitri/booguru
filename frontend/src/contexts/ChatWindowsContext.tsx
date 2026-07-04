import { createContext, useContext, useState, type ReactNode } from 'react';

/**
 * Contexto que controla a UI das janelas de chat flutuantes (minimizáveis
 * no canto da tela). A lógica de dados (mensagens, salas) fica em
 * `chatService.ts` e nos componentes de chat; este contexto só gerencia
 * QUAIS janelas estão abertas/minimizadas na tela do administrador,
 * permitindo múltiplas conversas simultâneas.
 */

export interface OpenChatWindow {
  roomId: string;
  customerName: string;
  isMinimized: boolean;
}

interface ChatWindowsContextValue {
  openWindows: OpenChatWindow[];
  openChatWindow: (roomId: string, customerName: string) => void;
  closeChatWindow: (roomId: string) => void;
  toggleMinimize: (roomId: string) => void;
}

const ChatWindowsContext = createContext<ChatWindowsContextValue | undefined>(undefined);

export function ChatWindowsProvider({ children }: { children: ReactNode }) {
  const [openWindows, setOpenWindows] = useState<OpenChatWindow[]>([]);

  function openChatWindow(roomId: string, customerName: string) {
    setOpenWindows((prev) => {
      const exists = prev.find((w) => w.roomId === roomId);
      if (exists) {
        // Se já está aberta mas minimizada, apenas restaura.
        return prev.map((w) => (w.roomId === roomId ? { ...w, isMinimized: false } : w));
      }
      return [...prev, { roomId, customerName, isMinimized: false }];
    });
  }

  function closeChatWindow(roomId: string) {
    setOpenWindows((prev) => prev.filter((w) => w.roomId !== roomId));
  }

  function toggleMinimize(roomId: string) {
    setOpenWindows((prev) =>
      prev.map((w) => (w.roomId === roomId ? { ...w, isMinimized: !w.isMinimized } : w))
    );
  }

  return (
    <ChatWindowsContext.Provider
      value={{ openWindows, openChatWindow, closeChatWindow, toggleMinimize }}
    >
      {children}
    </ChatWindowsContext.Provider>
  );
}

/** Hook para acessar o contexto de janelas de chat. */
export function useChatWindows(): ChatWindowsContextValue {
  const context = useContext(ChatWindowsContext);
  if (!context) {
    throw new Error('useChatWindows deve ser usado dentro de um ChatWindowsProvider');
  }
  return context;
}
