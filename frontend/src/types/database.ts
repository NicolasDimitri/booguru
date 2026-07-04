/**
 * Tipos que espelham o schema do banco de dados (PostgreSQL/Supabase).
 *
 * Mantidos manualmente em sincronia com as migrations em
 * /database/migrations. Em um projeto maior, estes tipos poderiam ser
 * gerados automaticamente via `supabase gen types typescript`.
 */

/** Hierarquia de acesso do usuário na aplicação. */
export type UserRole = 'admin' | 'customer';

/** Ciclo de vida de um pedido. */
export type OrderStatus =
  | 'pending_payment'
  | 'paid'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

/** Status de uma transação de pagamento (refletindo a API do PagBank). */
export type PaymentStatus =
  | 'pending'
  | 'authorized'
  | 'paid'
  | 'declined'
  | 'cancelled'
  | 'refunded'
  | 'chargeback';

/** Método de pagamento suportado no checkout. */
export type PaymentMethod = 'credit_card' | 'pix' | 'boleto';

/** Status de uma sala de chat de suporte. */
export type ChatStatus = 'open' | 'closed';

/** Perfil público do usuário autenticado (tabela `profiles`). */
export interface Profile {
  id: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

/** Categoria de produto (tabela `categories`). */
export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  created_at: string;
}

/** Produto do catálogo (tabela `products`). */
export interface Product {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  description: string;
  short_description: string | null;
  price_cents: number;
  compare_at_cents: number | null;
  stock_quantity: number;
  is_active: boolean;
  allow_backorder: boolean;
  weight_grams: number;
  height_cm: number;
  width_cm: number;
  length_cm: number;
  made_to_order: boolean;
  production_days: number | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

/** Imagem de um produto (tabela `product_images`). */
export interface ProductImage {
  id: string;
  product_id: string;
  storage_path: string;
  alt_text: string | null;
  display_order: number;
  created_at: string;
}

/**
 * Linha consolidada da view `catalog_products`, usada pelo frontend para
 * listar produtos sem precisar fazer múltiplos joins manualmente.
 */
export interface CatalogProduct {
  id: string;
  name: string;
  slug: string;
  description: string;
  short_description: string | null;
  price_cents: number;
  compare_at_cents: number | null;
  stock_quantity: number;
  is_active: boolean;
  allow_backorder: boolean;
  made_to_order: boolean;
  production_days: number | null;
  weight_grams: number;
  height_cm: number;
  width_cm: number;
  length_cm: number;
  category_id: string | null;
  category_name: string | null;
  category_slug: string | null;
  /** true se houver estoque OU se aceitar encomenda mesmo esgotado. */
  is_available_for_purchase: boolean;
  /** Caminho relativo dentro do bucket `product-images` no Storage. */
  primary_image_path: string | null;
  average_rating: number;
  review_count: number;
  created_at: string;
}

/** Solicitação de aviso de disponibilidade (tabela `stock_notifications`). */
export interface StockNotification {
  id: string;
  product_id: string;
  user_id: string | null;
  email: string;
  notified_at: string | null;
  created_at: string;
}

/** Endereço de entrega (tabela `addresses`). */
export interface Address {
  id: string;
  user_id: string;
  label: string;
  recipient_name: string;
  postal_code: string;
  street: string;
  number: string;
  complement: string | null;
  neighborhood: string;
  city: string;
  state: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

/** Item no carrinho de compras (tabela `cart_items`). */
export interface CartItem {
  id: string;
  user_id: string;
  product_id: string;
  quantity: number;
  created_at: string;
  updated_at: string;
}

/** Pedido (tabela `orders`). */
export interface Order {
  id: string;
  order_number: string;
  user_id: string;
  address_id: string | null;
  status: OrderStatus;
  subtotal_cents: number;
  shipping_cents: number;
  discount_cents: number;
  total_cents: number;
  shipping_carrier: string | null;
  shipping_service: string | null;
  shipping_deadline_days: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

/** Item de um pedido (tabela `order_items`), com snapshot de preço/nome. */
export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  unit_price_cents: number;
  quantity: number;
  total_cents: number;
}

/** Transação de pagamento (tabela `payments`). */
export interface Payment {
  id: string;
  order_id: string;
  pagbank_order_id: string | null;
  pagbank_charge_id: string | null;
  method: PaymentMethod;
  status: PaymentStatus;
  amount_cents: number;
  raw_response: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

/** Sala de chat de suporte (tabela `chat_rooms`). */
export interface ChatRoom {
  id: string;
  customer_id: string;
  customer_name: string;
  status: ChatStatus;
  assigned_admin: string | null;
  last_message_at: string;
  created_at: string;
}

/** Mensagem de chat (tabela `chat_messages`). */
export interface ChatMessage {
  id: string;
  room_id: string;
  sender_id: string;
  sender_role: UserRole;
  content: string;
  is_read: boolean;
  created_at: string;
}

/** Item da lista de desejos (tabela `wishlist_items`). */
export interface WishlistItem {
  id: string;
  user_id: string;
  product_id: string;
  created_at: string;
}

/** Avaliação de produto (tabela `product_reviews`). */
export interface ProductReview {
  id: string;
  product_id: string;
  user_id: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string | null;
  created_at: string;
}
