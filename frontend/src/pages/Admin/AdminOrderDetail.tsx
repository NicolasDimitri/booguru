import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchOrderWithItems, updateOrderStatus } from '@services/orderService';
import { Badge, Card, Spinner } from '@components/ui';
import { formatCentsToBRL } from '@utils/currency';
import { ORDER_STATUS_INFO } from '@utils/orderStatus';
import type { Order, OrderItem, OrderStatus } from '@types/database';
import toast from 'react-hot-toast';
import '@pages/Account/Account.css';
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

/** Página de detalhe completo de um pedido, visível apenas para o admin. */
export function AdminOrderDetail() {
  const { orderId } = useParams<{ orderId: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!orderId) return;
    fetchOrderWithItems(orderId)
      .then(({ order, items }) => {
        setOrder(order);
        setItems(items);
      })
      .catch((err) => console.error('Erro ao buscar pedido:', err))
      .finally(() => setIsLoading(false));
  }, [orderId]);

  async function handleStatusChange(status: OrderStatus) {
    if (!order) return;
    try {
      await updateOrderStatus(order.id, status);
      setOrder({ ...order, status });
      toast.success('Status atualizado.');
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  if (isLoading) return <Spinner size="lg" label="Carregando pedido..." />;
  if (!order) return <p>Pedido não encontrado.</p>;

  return (
    <div className="order-detail">
      <Link to="/admin/pedidos" className="order-detail__back">
        ← Voltar para pedidos
      </Link>

      <Card className="order-detail__card">
        <div className="order-detail__header">
          <div>
            <h1>{order.order_number}</h1>
            <span>{new Date(order.created_at).toLocaleDateString('pt-BR')}</span>
          </div>
          <Badge variant={ORDER_STATUS_INFO[order.status].variant}>{ORDER_STATUS_INFO[order.status].label}</Badge>
        </div>

        <div className="input-group">
          <label className="input-group__label" htmlFor="status">
            Alterar status do pedido
          </label>
          <select
            id="status"
            className="admin-orders__status-select"
            value={order.status}
            onChange={(e) => handleStatusChange(e.target.value as OrderStatus)}
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {ORDER_STATUS_INFO[status].label}
              </option>
            ))}
          </select>
        </div>

        <h2>Itens do pedido</h2>
        <div className="order-detail__items">
          {items.map((item) => (
            <div key={item.id} className="order-detail__item">
              <span>
                {item.quantity}x {item.product_name}
              </span>
              <span>{formatCentsToBRL(item.total_cents)}</span>
            </div>
          ))}
        </div>

        <div className="order-detail__totals">
          <div className="order-detail__item">
            <span>Subtotal</span>
            <span>{formatCentsToBRL(order.subtotal_cents)}</span>
          </div>
          <div className="order-detail__item">
            <span>
              Frete ({order.shipping_carrier} {order.shipping_service})
            </span>
            <span>{formatCentsToBRL(order.shipping_cents)}</span>
          </div>
          <div className="order-detail__item order-detail__item--total">
            <span>Total</span>
            <span>{formatCentsToBRL(order.total_cents)}</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
