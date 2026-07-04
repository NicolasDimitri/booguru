import { useEffect, useState } from 'react';
import { fetchProductBySlug, fetchProductImages } from '@services/productService';
import type { CatalogProduct, ProductImage } from '@types/database';

interface UseProductDetailResult {
  product: CatalogProduct | null;
  images: ProductImage[];
  isLoading: boolean;
  error: string | null;
}

/** Busca um produto pelo slug e suas imagens associadas, para a página de detalhe. */
export function useProductDetail(slug: string): UseProductDetailResult {
  const [product, setProduct] = useState<CatalogProduct | null>(null);
  const [images, setImages] = useState<ProductImage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setError(null);

    (async () => {
      try {
        const productData = await fetchProductBySlug(slug);
        if (!isMounted) return;

        setProduct(productData);

        if (productData) {
          const imagesData = await fetchProductImages(productData.id);
          if (isMounted) setImages(imagesData);
        }
      } catch (err) {
        if (isMounted) setError((err as Error).message);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [slug]);

  return { product, images, isLoading, error };
}
