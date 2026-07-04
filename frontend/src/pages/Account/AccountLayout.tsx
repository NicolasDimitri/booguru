import { NavLink, Outlet } from 'react-router-dom';
import './Account.css';

/** Layout compartilhado pelas sub-páginas de "Minha conta" (perfil, pedidos, endereços). */
export function AccountLayout() {
  return (
    <div className="container account-layout">
      <nav className="account-nav">
        <NavLink to="/conta" end className={({ isActive }) => (isActive ? 'active' : '')}>
          Meus dados
        </NavLink>
        <NavLink to="/conta/pedidos" className={({ isActive }) => (isActive ? 'active' : '')}>
          Meus pedidos
        </NavLink>
        <NavLink to="/conta/enderecos" className={({ isActive }) => (isActive ? 'active' : '')}>
          Meus endereços
        </NavLink>
      </nav>

      <div className="account-content">
        <Outlet />
      </div>
    </div>
  );
}
