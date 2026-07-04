import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '@contexts/CartContext';
import { CartLineItem } from '@components/product/CartLineItem';
import { Button, Spinner } from '@components/ui';
import { formatCentsToBRL } from '@utils/currency';
import './Cart.css';

/** Página do carrinho de compras, com resumo de valores e botão para seguir ao checkout. */
export function Cart() {
  const { lines, isLoading, subtotalCents, updateQuantity, removeItem } = useCart();
  const navigate = useNavigate();

  const hasUnavailableItems = lines.some((line) => !line.product.is_available_for_purchase);

  if (isLoading) {
    return <Spinner size="lg" label="Carregando seu carrinho..." />;
  }

  if (lines.length === 0) {
    return (
      <div className="container cart-empty">
        <span className="cart-empty__icon">🧶</span>
        <h1>Seu carrinho está vazio</h1>
        <p>Que tal encontrar um novo amiguinho de crochê para chamar de seu?</p>
        <Link to="/catalogo">
          <Button size="lg">Ver catálogo</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container cart-page">
      <h1>Seu carrinho</h1>

      <div className="cart-page__layout">
        <div className="cart-page__items">
          {lines.map((line) => (
            <CartLineItem
              key={line.product.id}
              line={line}
              onUpdateQuantity={updateQuantity}
              onRemove={removeItem}
            />
          ))}
        </div>

        <aside className="cart-page__summary">
          <h2>Resumo do pedido</h2>
          <div className="cart-page__summary-row">
            <span>Subtotal</span>
            <span>{formatCentsToBRL(subtotalCents)}</span>
          </div>
          <p className="cart-page__shipping-note">O frete será calculado na próxima etapa.</p>

          {hasUnavailableItems && (
            <p className="cart-page__warning">
              Há itens indisponíveis no seu carrinho. Remova-os para continuar.
            </p>
          )}

          <Button
            size="lg"
            fullWidth
            disabled={hasUnavailableItems}
            onClick={() => navigate('/checkout')}
          >
            Continuar para o checkout
          </Button>
          <Link to="/catalogo" className="cart-page__continue-shopping">
            Continuar comprando
          </Link>
        </aside>
      </div>
    </div>
  );
}
