import type { OrderStatus } from '@types/database';
import type { BadgeVariant } from '@components/ui';

/** Tradução amigável e variante visual para cada status de pedido. */
export const ORDER_STATUS_INFO: Record<OrderStatus, { label: string; variant: BadgeVariant }> = {
  pending_payment: { label: 'Aguardando pagamento', variant: 'mustard' },
  paid: { label: 'Pagamento confirmado', variant: 'teal' },
  processing: { label: 'Em produção', variant: 'teal' },
  shipped: { label: 'Enviado', variant: 'terracotta' },
  delivered: { label: 'Entregue', variant: 'terracotta' },
  cancelled: { label: 'Cancelado', variant: 'neutral' },
  refunded: { label: 'Reembolsado', variant: 'danger' },
};
