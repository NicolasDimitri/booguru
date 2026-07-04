import { Link } from 'react-router-dom';
import { Badge } from '@components/ui';
import { getProductImageUrl } from '@lib/storage';
import { formatCentsToBRL } from '@utils/currency';
import type { CatalogProduct } from '@types/database';
import './ProductCard.css';

/** Paleta de fundos coloridos sólidos, alternada entre os cards do catálogo (inspirada nas fotos reais de produto). */
const CARD_BACKGROUNDS = ['terracotta', 'mustard', 'rose', 'teal'] as const;

export interface ProductCardProps {
  product: CatalogProduct;
  /** Índice do card na grade, usado para alternar a cor de fundo de forma determinística. */
  index?: number;
}

/**
 * Card de produto usado no catálogo, home e busca. Produtos esgotados
 * (sem `is_available_for_purchase`) continuam visíveis, mas com um selo
 * de "Esgotado" no lugar do preço de destaque normal, e o link leva à
 * página de detalhes onde o cliente pode solicitar aviso de disponibilidade.
 */
export function ProductCard({ product, index = 0 }: ProductCardProps) {
  const background = CARD_BACKGROUNDS[index % CARD_BACKGROUNDS.length];
  const hasDiscount = product.compare_at_cents && product.compare_at_cents > product.price_cents;

  return (
    <Link to={`/produto/${product.slug}`} className="product-card">
      <div className={`product-card__image-wrap product-card__image-wrap--${background}`}>
        {!product.is_available_for_purchase && (
          <Badge variant="neutral" className="product-card__badge">
            Esgotado
          </Badge>
        )}
        {product.is_available_for_purchase && hasDiscount && (
          <Badge variant="danger" className="product-card__badge">
            Oferta
          </Badge>
        )}
        {product.made_to_order && product.is_available_for_purchase && (
          <Badge variant="teal" className="product-card__badge product-card__badge--secondary">
            Sob encomenda
          </Badge>
        )}
        <img
          src={getProductImageUrl(product.primary_image_path)}
          alt={product.name}
          className="product-card__image"
          loading="lazy"
        />
      </div>

      <div className="product-card__info">
        {product.category_name && <span className="product-card__category">{product.category_name}</span>}
        <h3 className="product-card__name">{product.name}</h3>

        {product.review_count > 0 && (
          <div className="product-card__rating">
            <span aria-hidden="true">★</span> {product.average_rating.toFixed(1)}{' '}
            <span className="product-card__review-count">({product.review_count})</span>
          </div>
        )}

        <div className="product-card__price-row">
          {product.is_available_for_purchase ? (
            <>
              <span className="product-card__price">{formatCentsToBRL(product.price_cents)}</span>
              {hasDiscount && (
                <span className="product-card__price-compare">
                  {formatCentsToBRL(product.compare_at_cents as number)}
                </span>
              )}
            </>
          ) : (
            <span className="product-card__unavailable">Avise-me quando chegar</span>
          )}
        </div>
      </div>
    </Link>
  );
}
