import { useSearchParams } from 'react-router-dom';
import { useCatalogProducts } from '@hooks/useCatalogProducts';
import { useCategories } from '@hooks/useCategories';
import { ProductGrid } from '@components/product/ProductGrid';
import clsx from 'clsx';
import './Catalog.css';

/**
 * Página de catálogo completo, com filtro por categoria (via query string
 * `?categoria=slug`) e busca por texto (via `?busca=termo`), ambos
 * sincronizados com a URL para permitir compartilhar/voltar com o
 * histórico do navegador.
 */
export function Catalog() {
  const [searchParams, setSearchParams] = useSearchParams();
  const categorySlug = searchParams.get('categoria') ?? undefined;
  const searchTerm = searchParams.get('busca') ?? undefined;

  const { categories } = useCategories();
  const { products, isLoading } = useCatalogProducts({ categorySlug, searchTerm });

  function handleCategoryClick(slug: string | null) {
    const next = new URLSearchParams(searchParams);
    if (slug) {
      next.set('categoria', slug);
    } else {
      next.delete('categoria');
    }
    setSearchParams(next);
  }

  return (
    <div className="container catalog">
      <header className="catalog__header">
        <h1>{searchTerm ? `Resultados para "${searchTerm}"` : 'Catálogo completo'}</h1>
        <p>{products.length} amigurumi(s) encontrado(s)</p>
      </header>

      <div className="catalog__filters">
        <button
          className={clsx('catalog__filter-chip', !categorySlug && 'catalog__filter-chip--active')}
          onClick={() => handleCategoryClick(null)}
        >
          Todos
        </button>
        {categories.map((category) => (
          <button
            key={category.id}
            className={clsx(
              'catalog__filter-chip',
              categorySlug === category.slug && 'catalog__filter-chip--active'
            )}
            onClick={() => handleCategoryClick(category.slug)}
          >
            {category.name}
          </button>
        ))}
      </div>

      <ProductGrid
        products={products}
        isLoading={isLoading}
        emptyMessage="Nenhum amigurumi encontrado com esses filtros. Tente outra categoria ou termo de busca."
      />
    </div>
  );
}
