import { useEffect, useState } from 'react';
import { fetchCategories } from '@services/productService';
import type { Category } from '@types/database';

/** Hook simples que busca a lista de categorias uma vez ao montar. */
export function useCategories(): { categories: Category[]; isLoading: boolean } {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch((err) => console.error('Erro ao buscar categorias:', err))
      .finally(() => setIsLoading(false));
  }, []);

  return { categories, isLoading };
}
