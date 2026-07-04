import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { ChatWidget } from '@components/chat/ChatWidget';
import { useAuth } from '@contexts/AuthContext';

/**
 * Layout padrão usado por todas as páginas públicas e de cliente.
 * Renderiza o cabeçalho, o conteúdo da rota atual (via `<Outlet />`), o
 * rodapé, e o widget de chat de suporte flutuante (apenas para clientes,
 * não para admins, que têm seu próprio painel de chat).
 */
export function MainLayout() {
  const { isAdmin } = useAuth();

  return (
    <div className="app-shell">
      <Header />
      <main className="app-shell__content">
        <Outlet />
      </main>
      <Footer />
      {!isAdmin && <ChatWidget />}
    </div>
  );
}
