import { useEffect, useState } from 'react';
import { fetchCatalogProducts } from '@services/productService';
import type { CatalogProduct } from '@types/database';

interface UseCatalogProductsOptions {
  categorySlug?: string;
  searchTerm?: string;
}

interface UseCatalogProductsResult {
  products: CatalogProduct[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * Hook que busca produtos do catálogo, reagindo a mudanças nos filtros de
 * categoria e termo de busca. Centraliza o estado de loading/erro para
 * evitar repetição em cada página que lista produtos.
 */
export function useCatalogProducts(options: UseCatalogProductsOptions = {}): UseCatalogProductsResult {
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refetchCounter, setRefetchCounter] = useState(0);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setError(null);

    fetchCatalogProducts(options)
      .then((data) => {
        if (isMounted) setProducts(data);
      })
      .catch((err: Error) => {
        if (isMounted) setError(err.message);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.categorySlug, options.searchTerm, refetchCounter]);

  return { products, isLoading, error, refetch: () => setRefetchCounter((c) => c + 1) };
}
