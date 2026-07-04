import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@contexts/AuthContext';
import { useCart } from '@contexts/CartContext';
import { signOut } from '@services/authService';
import { Logo } from '@components/ui';
import './Header.css';

/**
 * Cabeçalho fixo do site, presente em todas as páginas públicas.
 * Inclui logo, navegação, busca, ícone de carrinho com contador e menu de
 * usuário (login/cadastro ou avatar com opções, dependendo do estado).
 */
export function Header() {
  const { user, profile, isAdmin } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  function handleSearchSubmit(event: FormEvent) {
    event.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/catalogo?busca=${encodeURIComponent(searchTerm.trim())}`);
      setIsMobileMenuOpen(false);
    }
  }

  async function handleLogout() {
    await signOut();
    navigate('/');
  }

  return (
    <header className="header">
      <div className="container header__inner">
        <Link to="/" className="header__logo" aria-label="Booguru - página inicial">
          <Logo size={40} iconOnly={false} />
        </Link>

        <nav className={`header__nav ${isMobileMenuOpen ? 'header__nav--open' : ''}`}>
          <Link to="/catalogo" onClick={() => setIsMobileMenuOpen(false)}>
            Catálogo
          </Link>
          <Link to="/sobre" onClick={() => setIsMobileMenuOpen(false)}>
            Sobre
          </Link>
          <Link to="/contato" onClick={() => setIsMobileMenuOpen(false)}>
            Contato
          </Link>
          {isAdmin && (
            <Link to="/admin" onClick={() => setIsMobileMenuOpen(false)} className="header__admin-link">
              Painel admin
            </Link>
          )}

          <form onSubmit={handleSearchSubmit} className="header__search header__search--mobile">
            <input
              type="search"
              placeholder="Buscar amigurumis..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Buscar produtos"
            />
          </form>

          <div className="header__nav-actions">
            {user ? (
              <>
                <Link to="/conta" onClick={() => setIsMobileMenuOpen(false)}>
                  Minha conta
                </Link>
                <button onClick={handleLogout} className="header__logout-btn">
                  Sair
                </button>
              </>
            ) : (
              <>
                <Link to="/entrar" onClick={() => setIsMobileMenuOpen(false)}>
                  Entrar
                </Link>
                <Link to="/cadastrar" onClick={() => setIsMobileMenuOpen(false)}>
                  Criar conta
                </Link>
              </>
            )}
          </div>
        </nav>

        <div className="header__actions">
          <form onSubmit={handleSearchSubmit} className="header__search header__search--desktop">
            <input
              type="search"
              placeholder="Buscar amigurumis..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Buscar produtos"
            />
          </form>

          <Link to="/lista-de-desejos" className="header__icon-btn" aria-label="Lista de desejos">
            ♡
          </Link>

          <Link to="/carrinho" className="header__icon-btn header__cart-btn" aria-label="Carrinho de compras">
            🧶
            {totalItems > 0 && <span className="header__cart-badge">{totalItems}</span>}
          </Link>

          {user && (
            <Link to="/conta" className="header__avatar" aria-label="Minha conta">
              {profile?.full_name?.charAt(0).toUpperCase() ?? '?'}
            </Link>
          )}

          <button
            className="header__menu-toggle"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-label={isMobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>
    </header>
  );
}
