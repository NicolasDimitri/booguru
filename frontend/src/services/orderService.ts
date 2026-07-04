import { supabase } from '@lib/supabase';
import type { Address, Order, OrderItem, OrderStatus } from '@types/database';

/**
 * Camada de acesso a dados de endereços e pedidos.
 */

// ---------------------------------------------------------------------------
// Endereços
// ---------------------------------------------------------------------------

export type AddressInput = Omit<Address, 'id' | 'created_at' | 'updated_at'>;

export async function fetchAddresses(): Promise<Address[]> {
  const { data, error } = await supabase
    .from('addresses')
    .select('*')
    .order('is_default', { ascending: false });

  if (error) {
    throw new Error(`Erro ao buscar endereços: ${error.message}`);
  }

  return data as Address[];
}

export async function createAddress(input: AddressInput): Promise<Address> {
  const { data, error } = await supabase.from('addresses').insert(input).select().single();

  if (error) {
    throw new Error(`Erro ao salvar endereço: ${error.message}`);
  }

  return data as Address;
}

export async function deleteAddress(id: string): Promise<void> {
  const { error } = await supabase.from('addresses').delete().eq('id', id);

  if (error) {
    throw new Error(`Erro ao remover endereço: ${error.message}`);
  }
}

// ---------------------------------------------------------------------------
// Pedidos
// ---------------------------------------------------------------------------

interface CreateOrderParams {
  addressId: string;
  shippingCents: number;
  shippingCarrier: string;
  shippingService: string;
  shippingDeadlineDays: number;
}

/**
 * Cria um pedido a partir do carrinho atual, chamando a função RPC
 * transacional `create_order_from_cart` (ver migration 0006). Toda a
 * validação de estoque e baixa atômica acontece no banco.
 */
export async function createOrderFromCart(params: CreateOrderParams): Promise<Order> {
  const { data, error } = await supabase.rpc('create_order_from_cart', {
    p_address_id: params.addressId,
    p_shipping_cents: params.shippingCents,
    p_shipping_carrier: params.shippingCarrier,
    p_shipping_service: params.shippingService,
    p_shipping_deadline_days: params.shippingDeadlineDays,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data as Order;
}

/** Busca os pedidos do usuário autenticado, mais recentes primeiro. */
export async function fetchMyOrders(): Promise<Order[]> {
  const { data, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Erro ao buscar pedidos: ${error.message}`);
  }

  return data as Order[];
}

/** Busca um pedido específico com seus itens. */
export async function fetchOrderWithItems(
  orderId: string
): Promise<{ order: Order; items: OrderItem[] }> {
  const [orderResult, itemsResult] = await Promise.all([
    supabase.from('orders').select('*').eq('id', orderId).single(),
    supabase.from('order_items').select('*').eq('order_id', orderId),
  ]);

  if (orderResult.error) {
    throw new Error(`Erro ao buscar pedido: ${orderResult.error.message}`);
  }
  if (itemsResult.error) {
    throw new Error(`Erro ao buscar itens do pedido: ${itemsResult.error.message}`);
  }

  return { order: orderResult.data as Order, items: itemsResult.data as OrderItem[] };
}

/** [ADMIN] Busca todos os pedidos da loja, mais recentes primeiro. */
export async function fetchAllOrdersForAdmin(): Promise<Order[]> {
  const { data, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Erro ao buscar pedidos (admin): ${error.message}`);
  }

  return data as Order[];
}

/** [ADMIN] Atualiza o status de um pedido (ex: marcar como enviado). */
export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const { error } = await supabase.from('orders').update({ status }).eq('id', orderId);

  if (error) {
    throw new Error(`Erro ao atualizar status do pedido: ${error.message}`);
  }
}

/** Cliente cancela o próprio pedido, desde que ainda esteja pendente de pagamento. */
export async function cancelOwnOrder(orderId: string): Promise<void> {
  const { error } = await supabase
    .from('orders')
    .update({ status: 'cancelled' })
    .eq('id', orderId)
    .eq('status', 'pending_payment');

  if (error) {
    throw new Error(`Erro ao cancelar pedido: ${error.message}`);
  }
}
