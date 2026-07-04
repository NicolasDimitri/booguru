import { supabase } from '@lib/supabase';
import type { CartItem } from '@types/database';

/**
 * Camada de acesso a dados do carrinho de compras persistente (usuários
 * autenticados). Para visitantes não autenticados, o carrinho é mantido
 * inteiramente no `CartContext` (estado local + localStorage) e migrado
 * para estas tabelas no momento do login.
 */

/** Busca todos os itens do carrinho do usuário autenticado. */
export async function fetchCartItems(): Promise<CartItem[]> {
  const { data, error } = await supabase.from('cart_items').select('*');

  if (error) {
    throw new Error(`Erro ao buscar carrinho: ${error.message}`);
  }

  return data as CartItem[];
}

/**
 * Adiciona um produto ao carrinho ou incrementa a quantidade se já existir
 * (graças à constraint UNIQUE (user_id, product_id) + upsert).
 */
export async function upsertCartItem(userId: string, productId: string, quantity: number): Promise<void> {
  const { error } = await supabase
    .from('cart_items')
    .upsert(
      { user_id: userId, product_id: productId, quantity },
      { onConflict: 'user_id,product_id' }
    );

  if (error) {
    throw new Error(`Erro ao adicionar item ao carrinho: ${error.message}`);
  }
}

/** Atualiza a quantidade de um item específico do carrinho. */
export async function updateCartItemQuantity(cartItemId: string, quantity: number): Promise<void> {
  const { error } = await supabase.from('cart_items').update({ quantity }).eq('id', cartItemId);

  if (error) {
    throw new Error(`Erro ao atualizar quantidade: ${error.message}`);
  }
}

/** Remove um item do carrinho. */
export async function removeCartItem(cartItemId: string): Promise<void> {
  const { error } = await supabase.from('cart_items').delete().eq('id', cartItemId);

  if (error) {
    throw new Error(`Erro ao remover item do carrinho: ${error.message}`);
  }
}

/** Limpa todo o carrinho do usuário (usado após finalizar a compra). */
export async function clearCart(userId: string): Promise<void> {
  const { error } = await supabase.from('cart_items').delete().eq('user_id', userId);

  if (error) {
    throw new Error(`Erro ao limpar carrinho: ${error.message}`);
  }
}
