import { NavLink, Outlet } from 'react-router-dom';
import { Logo } from '@components/ui';
import { AdminChatDock } from '@components/chat/AdminChatDock';
import './AdminLayout.css';

/**
 * Layout do painel administrativo, com navegação lateral própria
 * (separada do site público) e o dock de chat de suporte com múltiplas
 * janelas simultâneas.
 */
export function AdminLayout() {
  return (
    <div className="admin-layout">
      <header className="admin-layout__topbar">
        <Logo size={36} iconOnly={false} />
        <span className="admin-layout__badge">Painel administrativo</span>
        <NavLink to="/" className="admin-layout__exit-link">
          ← Voltar para a loja
        </NavLink>
      </header>

      <div className="admin-layout__body">
        <nav className="admin-layout__nav">
          <NavLink to="/admin" end className={({ isActive }) => (isActive ? 'active' : '')}>
            Visão geral
          </NavLink>
          <NavLink to="/admin/produtos" className={({ isActive }) => (isActive ? 'active' : '')}>
            Produtos
          </NavLink>
          <NavLink to="/admin/pedidos" className={({ isActive }) => (isActive ? 'active' : '')}>
            Pedidos
          </NavLink>
          <NavLink to="/admin/categorias" className={({ isActive }) => (isActive ? 'active' : '')}>
            Categorias
          </NavLink>
        </nav>

        <main className="admin-layout__content">
          <Outlet />
        </main>
      </div>

      <AdminChatDock />
    </div>
  );
}
