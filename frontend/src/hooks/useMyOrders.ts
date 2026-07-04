import { useEffect, useState } from 'react';
import { fetchMyOrders } from '@services/orderService';
import type { Order } from '@types/database';

/** Busca os pedidos do cliente autenticado, mais recentes primeiro. */
export function useMyOrders(): { orders: Order[]; isLoading: boolean; refetch: () => void } {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [counter, setCounter] = useState(0);

  useEffect(() => {
    setIsLoading(true);
    fetchMyOrders()
      .then(setOrders)
      .catch((err) => console.error('Erro ao buscar pedidos:', err))
      .finally(() => setIsLoading(false));
  }, [counter]);

  return { orders, isLoading, refetch: () => setCounter((c) => c + 1) };
}
