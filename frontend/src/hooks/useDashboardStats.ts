import { useEffect, useState } from 'react';
import { fetchAllProductsForAdmin } from '@services/productService';
import { fetchAllOrdersForAdmin } from '@services/orderService';
import type { Order, OrderStatus, Product } from '@types/database';

export interface DashboardStats {
  totalProducts: number;
  outOfStockProducts: number;
  pendingOrders: number;
  totalRevenueCents: number;
  recentOrders: Order[];
}

const REVENUE_COUNTING_STATUSES: OrderStatus[] = ['paid', 'processing', 'shipped', 'delivered'];

/** Agrega estatísticas simples para a visão geral do painel admin. */
export function useDashboardStats(): { stats: DashboardStats | null; isLoading: boolean } {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchAllProductsForAdmin(), fetchAllOrdersForAdmin()])
      .then(([products, orders]: [Product[], Order[]]) => {
        const outOfStockProducts = products.filter(
          (p) => p.stock_quantity === 0 && !p.allow_backorder && p.is_active
        ).length;

        const pendingOrders = orders.filter((o) => o.status === 'pending_payment').length;

        const totalRevenueCents = orders
          .filter((o) => REVENUE_COUNTING_STATUSES.includes(o.status))
          .reduce((sum, o) => sum + o.total_cents, 0);

        setStats({
          totalProducts: products.length,
          outOfStockProducts,
          pendingOrders,
          totalRevenueCents,
          recentOrders: orders.slice(0, 5),
        });
      })
      .catch((err) => console.error('Erro ao carregar estatísticas:', err))
      .finally(() => setIsLoading(false));
  }, []);

  return { stats, isLoading };
}
