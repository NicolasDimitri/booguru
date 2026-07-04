import { supabase, STORAGE_BUCKETS } from '@lib/supabase';

/**
 * Resolve o caminho relativo de uma imagem salvo no banco (ex:
 * "products/coelhinho-bege/1.png") para a URL pública completa do Supabase
 * Storage, que pode ser usada diretamente em um <img src="...">.
 *
 * Como o bucket "product-images" é público (ver migration 0005), não é
 * necessário gerar signed URLs — getPublicUrl apenas monta a URL, sem
 * fazer nenhuma chamada de rede.
 *
 * @param storagePath Caminho relativo dentro do bucket, vindo da coluna
 *                     `storage_path` da tabela `product_images`.
 * @returns URL pública completa da imagem, ou um placeholder local caso
 *          o caminho seja nulo/vazio (produto ainda sem foto cadastrada).
 */
export function getProductImageUrl(storagePath: string | null | undefined): string {
  if (!storagePath) {
    return '/images/placeholder-amigurumi.svg';
  }

  const { data } = supabase.storage.from(STORAGE_BUCKETS.PRODUCT_IMAGES).getPublicUrl(storagePath);

  return data.publicUrl;
}

/**
 * Resolve a URL pública do avatar de um usuário, salvo no bucket "avatars"
 * sob o caminho "<user_id>/<arquivo>".
 */
export function getAvatarUrl(storagePath: string | null | undefined): string {
  if (!storagePath) {
    return '/images/avatar-placeholder.svg';
  }

  const { data } = supabase.storage.from(STORAGE_BUCKETS.AVATARS).getPublicUrl(storagePath);

  return data.publicUrl;
}

/**
 * Faz upload de uma imagem de produto para o Storage, dentro de uma pasta
 * nomeada com o slug do produto. Usado na tela de administração ao
 * cadastrar/editar um produto.
 *
 * @param productSlug Slug do produto (usado como nome da pasta).
 * @param file Arquivo de imagem selecionado pelo admin.
 * @returns O `storage_path` relativo a ser salvo na tabela `product_images`.
 */
export async function uploadProductImage(productSlug: string, file: File): Promise<string> {
  const fileExt = file.name.split('.').pop();
  const fileName = `${Date.now()}.${fileExt}`;
  const storagePath = `products/${productSlug}/${fileName}`;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKETS.PRODUCT_IMAGES)
    .upload(storagePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    throw new Error(`Falha ao enviar imagem: ${error.message}`);
  }

  return storagePath;
}

/**
 * Faz upload do avatar do usuário autenticado, salvando dentro de uma
 * pasta nomeada com o próprio user_id — formato exigido pela policy de
 * RLS do bucket "avatars" (ver migration 0005), que restringe escrita a
 * `(storage.foldername(name))[1] = auth.uid()`.
 *
 * @param userId ID do usuário autenticado (deve ser igual a auth.uid()).
 * @param file Arquivo de imagem selecionado pelo usuário.
 * @returns O `storage_path` relativo a ser salvo em `profiles.avatar_url`.
 */
export async function uploadAvatar(userId: string, file: File): Promise<string> {
  const fileExt = file.name.split('.').pop();
  const storagePath = `${userId}/avatar.${fileExt}`;

  const { error } = await supabase.storage.from(STORAGE_BUCKETS.AVATARS).upload(storagePath, file, {
    cacheControl: '3600',
    upsert: true,
  });

  if (error) {
    throw new Error(`Falha ao enviar avatar: ${error.message}`);
  }

  return storagePath;
}

/** Remove uma imagem de produto do Storage a partir do seu storage_path. */
export async function deleteProductImage(storagePath: string): Promise<void> {
  const { error } = await supabase.storage.from(STORAGE_BUCKETS.PRODUCT_IMAGES).remove([storagePath]);

  if (error) {
    throw new Error(`Falha ao remover imagem: ${error.message}`);
  }
}
