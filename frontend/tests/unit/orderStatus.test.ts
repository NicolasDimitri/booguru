import { describe, it, expect } from 'vitest';
import { ORDER_STATUS_INFO } from '@utils/orderStatus';
import type { OrderStatus } from '@types/database';

describe('ORDER_STATUS_INFO', () => {
  const allStatuses: OrderStatus[] = [
    'pending_payment',
    'paid',
    'processing',
    'shipped',
    'delivered',
    'cancelled',
    'refunded',
  ];

  it('possui uma entrada para cada status possível de pedido', () => {
    allStatuses.forEach((status) => {
      expect(ORDER_STATUS_INFO[status]).toBeDefined();
      expect(ORDER_STATUS_INFO[status].label).toBeTruthy();
      expect(ORDER_STATUS_INFO[status].variant).toBeTruthy();
    });
  });

  it('traduz "pending_payment" para um rótulo em português', () => {
    expect(ORDER_STATUS_INFO.pending_payment.label).toBe('Aguardando pagamento');
  });

  it('traduz "delivered" para um rótulo em português', () => {
    expect(ORDER_STATUS_INFO.delivered.label).toBe('Entregue');
  });
});
