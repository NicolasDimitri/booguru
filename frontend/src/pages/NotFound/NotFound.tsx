import { Link } from 'react-router-dom';
import { Button } from '@components/ui';
import './NotFound.css';

/** Página exibida quando a rota acessada não existe. */
export function NotFound() {
  return (
    <div className="not-found">
      <span className="not-found__icon">🧶</span>
      <h1>404</h1>
      <p>Ops! Esse fio se perdeu... a página que você procura não existe.</p>
      <Link to="/">
        <Button size="lg">Voltar para a home</Button>
      </Link>
    </div>
  );
}
