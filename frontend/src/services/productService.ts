import { supabase } from '@lib/supabase';
import type { CatalogProduct, Category, Product, ProductImage } from '@types/database';

/**
 * Camada de acesso a dados do catálogo (produtos e categorias).
 * Centraliza todas as queries ao Supabase relacionadas a produtos, para que
 * componentes/páginas não façam chamadas diretas ao `supabase` espalhadas
 * pelo código.
 */

/** Busca todos os produtos ativos do catálogo, com filtros opcionais. */
export async function fetchCatalogProducts(options?: {
  categorySlug?: string;
  searchTerm?: string;
}): Promise<CatalogProduct[]> {
  let query = supabase.from('catalog_products').select('*').order('created_at', { ascending: false });

  if (options?.categorySlug) {
    query = query.eq('category_slug', options.categorySlug);
  }

  if (options?.searchTerm) {
    query = query.ilike('name', `%${options.searchTerm}%`);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Erro ao buscar produtos: ${error.message}`);
  }

  return data as CatalogProduct[];
}

/** Busca um único produto do catálogo pelo slug. */
export async function fetchProductBySlug(slug: string): Promise<CatalogProduct | null> {
  const { data, error } = await supabase.from('catalog_products').select('*').eq('slug', slug).maybeSingle();

  if (error) {
    throw new Error(`Erro ao buscar produto: ${error.message}`);
  }

  return data as CatalogProduct | null;
}

/** Busca todas as imagens de um produto, ordenadas pela ordem de exibição. */
export async function fetchProductImages(productId: string): Promise<ProductImage[]> {
  const { data, error } = await supabase
    .from('product_images')
    .select('*')
    .eq('product_id', productId)
    .order('display_order', { ascending: true });

  if (error) {
    throw new Error(`Erro ao buscar imagens do produto: ${error.message}`);
  }

  return data as ProductImage[];
}

/** Busca todas as categorias cadastradas. */
export async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await supabase.from('categories').select('*').order('name', { ascending: true });

  if (error) {
    throw new Error(`Erro ao buscar categorias: ${error.message}`);
  }

  return data as Category[];
}

// ---------------------------------------------------------------------------
// Operações administrativas (somente admin, garantido pelas policies de RLS)
// ---------------------------------------------------------------------------

export type ProductInput = Omit<Product, 'id' | 'created_at' | 'updated_at' | 'created_by'>;

/** Cria um novo produto no catálogo. Apenas admins (RLS valida no backend). */
export async function createProduct(input: ProductInput): Promise<Product> {
  const { data: userData } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from('products')
    .insert({ ...input, created_by: userData.user?.id })
    .select()
    .single();

  if (error) {
    throw new Error(`Erro ao criar produto: ${error.message}`);
  }

  return data as Product;
}

/** Atualiza um produto existente (preço, estoque, descrição etc). */
export async function updateProduct(id: string, input: Partial<ProductInput>): Promise<Product> {
  const { data, error } = await supabase.from('products').update(input).eq('id', id).select().single();

  if (error) {
    throw new Error(`Erro ao atualizar produto: ${error.message}`);
  }

  return data as Product;
}

/** Desativa um produto (soft delete — não aparece mais no catálogo). */
export async function deactivateProduct(id: string): Promise<void> {
  const { error } = await supabase.from('products').update({ is_active: false }).eq('id', id);

  if (error) {
    throw new Error(`Erro ao desativar produto: ${error.message}`);
  }
}

/** Atualiza apenas a quantidade em estoque de um produto. */
export async function updateProductStock(id: string, stockQuantity: number): Promise<void> {
  const { error } = await supabase.from('products').update({ stock_quantity: stockQuantity }).eq('id', id);

  if (error) {
    throw new Error(`Erro ao atualizar estoque: ${error.message}`);
  }
}

/** Adiciona uma imagem ao produto (após upload no Storage). */
export async function addProductImage(
  productId: string,
  storagePath: string,
  displayOrder = 0
): Promise<ProductImage> {
  const { data, error } = await supabase
    .from('product_images')
    .insert({ product_id: productId, storage_path: storagePath, display_order: displayOrder })
    .select()
    .single();

  if (error) {
    throw new Error(`Erro ao salvar imagem do produto: ${error.message}`);
  }

  return data as ProductImage;
}

/** Remove o registro de uma imagem (não remove o arquivo do Storage — usar deleteProductImage do lib/storage). */
export async function removeProductImageRecord(imageId: string): Promise<void> {
  const { error } = await supabase.from('product_images').delete().eq('id', imageId);

  if (error) {
    throw new Error(`Erro ao remover registro de imagem: ${error.message}`);
  }
}

/** Busca todos os produtos para o painel admin (inclusive inativos). */
export async function fetchAllProductsForAdmin(): Promise<Product[]> {
  const { data, error } = await supabase.from('products').select('*').order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Erro ao buscar produtos (admin): ${error.message}`);
  }

  return data as Product[];
}

/** Solicita aviso de disponibilidade para um produto esgotado. */
export async function requestStockNotification(productId: string, email: string): Promise<void> {
  const { error } = await supabase.rpc('request_stock_notification', {
    p_product_id: productId,
    p_email: email,
  });

  if (error) {
    throw new Error(`Erro ao registrar solicitação de aviso: ${error.message}`);
  }
}
