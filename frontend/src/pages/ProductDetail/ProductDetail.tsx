import { useState } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { useProductDetail } from '@hooks/useProductDetail';
import { useCart } from '@contexts/CartContext';
import { useWishlist } from '@hooks/useWishlist';
import { getProductImageUrl } from '@lib/storage';
import { formatCentsToBRL } from '@utils/currency';
import { Badge, Button, Spinner } from '@components/ui';
import { StockNotificationForm } from '@components/product/StockNotificationForm';
import { WishlistButton } from '@components/product/WishlistButton';
import type { ProductImage } from '@types/database';
import toast from 'react-hot-toast';
import './ProductDetail.css';

/** Página de detalhe de um produto individual, acessada por `/produto/:slug`. */
export function ProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { product, images, isLoading } = useProductDetail(slug ?? '');
  const { addItem } = useCart();
  const { wishlistProductIds, toggleWishlist } = useWishlist();

  const [quantity, setQuantity] = useState(1);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isAdding, setIsAdding] = useState(false);

  if (isLoading) {
    return <Spinner size="lg" label="Carregando amigurumi..." />;
  }

  if (!product) {
    return <Navigate to="/catalogo" replace />;
  }

  // Quando o produto não tem nenhuma imagem cadastrada, usa um placeholder
  // "virtual" só para a galeria renderizar consistentemente (o componente
  // getProductImageUrl já trata storage_path nulo retornando o SVG padrão).
  const placeholderImage: ProductImage = {
    id: 'placeholder',
    product_id: product.id,
    storage_path: null,
    alt_text: product.name,
    display_order: 0,
    created_at: product.created_at,
  };
  const galleryImages = images.length > 0 ? images : [placeholderImage];
  const activeImage = galleryImages[activeImageIndex] ?? galleryImages[0];

  async function handleAddToCart() {
    setIsAdding(true);
    try {
      await addItem(product!, quantity);
      toast.success(`${quantity}x ${product!.name} adicionado ao carrinho! 🧶`);
    } catch (err) {
      toast.error('Não foi possível adicionar ao carrinho. Tente novamente.');
      console.error(err);
    } finally {
      setIsAdding(false);
    }
  }

  const maxQuantity = product.allow_backorder ? 10 : product.stock_quantity;

  return (
    <div className="container product-detail">
      <div className="product-detail__gallery">
        <div className="product-detail__main-image">
          <img src={getProductImageUrl(activeImage?.storage_path)} alt={product.name} />
        </div>
        {galleryImages.length > 1 && (
          <div className="product-detail__thumbnails">
            {galleryImages.map((img, idx) => (
              <button
                key={img.id}
                className={`product-detail__thumbnail ${idx === activeImageIndex ? 'product-detail__thumbnail--active' : ''}`}
                onClick={() => setActiveImageIndex(idx)}
                aria-label={`Ver imagem ${idx + 1} de ${product.name}`}
              >
                <img src={getProductImageUrl(img.storage_path)} alt="" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="product-detail__info">
        {product.category_name && <Badge variant="terracotta">{product.category_name}</Badge>}
        <div className="product-detail__name-row">
          <h1 className="product-detail__name">{product.name}</h1>
          <WishlistButton
            isInWishlist={wishlistProductIds.has(product.id)}
            onToggle={() => toggleWishlist(product.id)}
          />
        </div>

        {product.review_count > 0 && (
          <div className="product-detail__rating">
            <span aria-hidden="true">★</span> {product.average_rating.toFixed(1)} ·{' '}
            {product.review_count} avaliação(ões)
          </div>
        )}

        <p className="product-detail__price">{formatCentsToBRL(product.price_cents)}</p>

        <p className="product-detail__description">{product.description}</p>

        {product.made_to_order && (
          <p className="product-detail__production-note">
            ✨ Peça feita sob encomenda — prazo de produção de aproximadamente{' '}
            {product.production_days ?? 7} dias antes do envio.
          </p>
        )}

        <div className="product-detail__divider" />

        {product.is_available_for_purchase ? (
          <div className="product-detail__purchase">
            <div className="product-detail__quantity">
              <label htmlFor="quantity">Quantidade</label>
              <div className="product-detail__quantity-control">
                <button onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Diminuir quantidade">
                  −
                </button>
                <input
                  id="quantity"
                  type="number"
                  min={1}
                  max={maxQuantity || 1}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                />
                <button
                  onClick={() => setQuantity((q) => Math.min(maxQuantity || 1, q + 1))}
                  aria-label="Aumentar quantidade"
                >
                  +
                </button>
              </div>
              {!product.allow_backorder && (
                <span className="product-detail__stock-hint">{product.stock_quantity} em estoque</span>
              )}
            </div>

            <Button size="lg" fullWidth isLoading={isAdding} onClick={handleAddToCart}>
              Adicionar ao carrinho
            </Button>
          </div>
        ) : (
          <div className="product-detail__sold-out">
            <p className="product-detail__sold-out-title">Este amigurumi está esgotado no momento 😢</p>
            <StockNotificationForm productId={product.id} />
          </div>
        )}
      </div>
    </div>
  );
}
