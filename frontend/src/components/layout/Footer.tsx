import { Link } from 'react-router-dom';
import { Logo } from '@components/ui';
import './Footer.css';

/**
 * Rodapé do site, presente em todas as páginas públicas. Contém
 * informações institucionais, links de navegação secundária e dados de
 * contato/redes sociais.
 */
export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__brand">
          <Logo size={48} iconOnly={false} light className="footer__logo" />
          <p className="footer__tagline">
            Amigurumis feitos à mão, ponto a ponto, com muito carinho. Cada peça é única, assim como
            você.
          </p>
          <div className="footer__social">
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram da Booguru">
              Instagram
            </a>
            <a href="https://wa.me/5583999999999" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp da Booguru">
              WhatsApp
            </a>
          </div>
        </div>

        <div className="footer__column">
          <h3>Loja</h3>
          <Link to="/catalogo">Catálogo completo</Link>
          <Link to="/catalogo?categoria=sob-encomenda">Sob encomenda</Link>
          <Link to="/lista-de-desejos">Lista de desejos</Link>
        </div>

        <div className="footer__column">
          <h3>Ajuda</h3>
          <Link to="/sobre">Sobre a Booguru</Link>
          <Link to="/contato">Fale com a gente</Link>
          <Link to="/perguntas-frequentes">Perguntas frequentes</Link>
          <Link to="/trocas-e-devolucoes">Trocas e devoluções</Link>
        </div>

        <div className="footer__column">
          <h3>Contato</h3>
          <p>Campina Grande, PB</p>
          <p>contato@booguru.com.br</p>
          <p>(83) 99999-9999</p>
        </div>
      </div>

      <div className="container footer__bottom">
        <p>© {currentYear} Booguru. Todos os direitos reservados.</p>
        <p>Feito com 🧶 em Campina Grande, PB.</p>
      </div>
    </footer>
  );
}
