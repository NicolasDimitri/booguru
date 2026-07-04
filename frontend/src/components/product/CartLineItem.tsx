import { Link } from 'react-router-dom';
import { getProductImageUrl } from '@lib/storage';
import { formatCentsToBRL } from '@utils/currency';
import type { CartLine } from '@contexts/CartContext';
import './CartLineItem.css';

interface CartLineItemProps {
  line: CartLine;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemove: (productId: string) => void;
}

/** Uma linha do carrinho: imagem, nome, seletor de quantidade, subtotal e botão de remover. */
export function CartLineItem({ line, onUpdateQuantity, onRemove }: CartLineItemProps) {
  const { product, quantity } = line;
  const maxQuantity = product.allow_backorder ? 10 : product.stock_quantity;
  const lineTotalCents = product.price_cents * quantity;

  return (
    <div className="cart-line">
      <Link to={`/produto/${product.slug}`} className="cart-line__image">
        <img src={getProductImageUrl(product.primary_image_path)} alt={product.name} />
      </Link>

      <div className="cart-line__details">
        <Link to={`/produto/${product.slug}`} className="cart-line__name">
          {product.name}
        </Link>
        <span className="cart-line__unit-price">{formatCentsToBRL(product.price_cents)} / unidade</span>

        {!product.is_available_for_purchase && (
          <span className="cart-line__warning">
            Este produto ficou indisponível. Remova-o para continuar a compra.
          </span>
        )}
      </div>

      <div className="cart-line__quantity">
        <button onClick={() => onUpdateQuantity(product.id, quantity - 1)} aria-label="Diminuir quantidade">
          −
        </button>
        <span>{quantity}</span>
        <button
          onClick={() => onUpdateQuantity(product.id, quantity + 1)}
          disabled={quantity >= maxQuantity}
          aria-label="Aumentar quantidade"
        >
          +
        </button>
      </div>

      <span className="cart-line__total">{formatCentsToBRL(lineTotalCents)}</span>

      <button className="cart-line__remove" onClick={() => onRemove(product.id)} aria-label={`Remover ${product.name} do carrinho`}>
        ✕
      </button>
    </div>
  );
}
