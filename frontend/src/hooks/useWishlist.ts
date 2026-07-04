import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@lib/supabase';
import { fetchCatalogProducts } from '@services/productService';
import { useAuth } from '@contexts/AuthContext';
import type { CatalogProduct } from '@types/database';

interface UseWishlistResult {
  wishlistProducts: CatalogProduct[];
  wishlistProductIds: Set<string>;
  isLoading: boolean;
  toggleWishlist: (productId: string) => Promise<void>;
}

/**
 * Gerencia a lista de desejos do cliente autenticado: busca os produtos
 * favoritados e permite adicionar/remover.
 */
export function useWishlist(): UseWishlistResult {
  const { user } = useAuth();
  const [wishlistProductIds, setWishlistProductIds] = useState<Set<string>>(new Set());
  const [wishlistProducts, setWishlistProducts] = useState<CatalogProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadWishlist = useCallback(async () => {
    if (!user) {
      setWishlistProductIds(new Set());
      setWishlistProducts([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.from('wishlist_items').select('product_id');
      if (error) throw error;

      const ids = new Set((data ?? []).map((row) => row.product_id as string));
      setWishlistProductIds(ids);

      if (ids.size > 0) {
        const allProducts = await fetchCatalogProducts();
        setWishlistProducts(allProducts.filter((p) => ids.has(p.id)));
      } else {
        setWishlistProducts([]);
      }
    } catch (err) {
      console.error('Erro ao buscar lista de desejos:', err);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  async function toggleWishlist(productId: string) {
    if (!user) return;

    const isInWishlist = wishlistProductIds.has(productId);
    try {
      if (isInWishlist) {
        await supabase.from('wishlist_items').delete().eq('user_id', user.id).eq('product_id', productId);
      } else {
        await supabase.from('wishlist_items').insert({ user_id: user.id, product_id: productId });
      }
      await loadWishlist();
    } catch (err) {
      console.error('Erro ao atualizar lista de desejos:', err);
    }
  }

  return { wishlistProducts, wishlistProductIds, isLoading, toggleWishlist };
}
