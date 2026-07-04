import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchAllOrdersForAdmin, updateOrderStatus } from '@services/orderService';
import { Card, Spinner } from '@components/ui';
import { formatCentsToBRL } from '@utils/currency';
import { ORDER_STATUS_INFO } from '@utils/orderStatus';
import type { Order, OrderStatus } from '@types/database';
import toast from 'react-hot-toast';
import './AdminOrders.css';

const STATUS_OPTIONS: OrderStatus[] = [
  'pending_payment',
  'paid',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
];

/** Lista todos os pedidos da loja, permitindo ao admin atualizar o status de cada um. */
export function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchAllOrdersForAdmin()
      .then(setOrders)
      .catch((err) => console.error('Erro ao carregar pedidos:', err))
      .finally(() => setIsLoading(false));
  }, []);

  async function handleStatusChange(orderId: string, status: OrderStatus) {
    try {
      await updateOrderStatus(orderId, status);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
      toast.success('Status do pedido atualizado.');
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  if (isLoading) {
    return <Spinner size="lg" label="Carregando pedidos..." />;
  }

  return (
    <div className="admin-orders">
      <h1>Pedidos</h1>

      <Card noPadding>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Pedido</th>
              <th>Total</th>
              <th>Status</th>
              <th>Data</th>
              <th>Detalhe</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>{order.order_number}</td>
                <td>{formatCentsToBRL(order.total_cents)}</td>
                <td>
                  <select
                    className="admin-orders__status-select"
                    value={order.status}
                    onChange={(e) => handleStatusChange(order.id, e.target.value as OrderStatus)}
                  >
                    {STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {ORDER_STATUS_INFO[status].label}
                      </option>
                    ))}
                  </select>
                </td>
                <td>{new Date(order.created_at).toLocaleDateString('pt-BR')}</td>
                <td>
                  <Link to={`/admin/pedidos/${order.id}`}>Ver detalhes</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
