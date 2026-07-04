import { Spinner } from '@components/ui';
import { ProductCard } from './ProductCard';
import type { CatalogProduct } from '@types/database';
import './ProductGrid.css';

export interface ProductGridProps {
  products: CatalogProduct[];
  isLoading?: boolean;
  emptyMessage?: string;
}

/** Grade responsiva de produtos: 4 colunas no desktop, 2 no tablet, 1 no celular. */
export function ProductGrid({
  products,
  isLoading = false,
  emptyMessage = 'Nenhum produto encontrado.',
}: ProductGridProps) {
  if (isLoading) {
    return <Spinner size="lg" label="Buscando amigurumis..." />;
  }

  if (products.length === 0) {
    return (
      <div className="product-grid__empty">
        <p>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="product-grid">
      {products.map((product, index) => (
        <ProductCard key={product.id} product={product} index={index} />
      ))}
    </div>
  );
}
