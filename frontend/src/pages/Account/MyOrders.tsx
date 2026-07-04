import { Link } from 'react-router-dom';
import { useMyOrders } from '@hooks/useMyOrders';
import { Badge, Spinner, Card } from '@components/ui';
import { formatCentsToBRL } from '@utils/currency';
import { ORDER_STATUS_INFO } from '@utils/orderStatus';
import './Account.css';

/** Lista os pedidos do cliente autenticado, com link para o detalhe de cada um. */
export function MyOrders() {
  const { orders, isLoading } = useMyOrders();

  if (isLoading) {
    return <Spinner size="lg" label="Carregando seus pedidos..." />;
  }

  if (orders.length === 0) {
    return (
      <div className="account-empty">
        <p>Você ainda não fez nenhum pedido.</p>
        <Link to="/catalogo">Ver catálogo</Link>
      </div>
    );
  }

  return (
    <div className="my-orders">
      {orders.map((order) => {
        const statusInfo = ORDER_STATUS_INFO[order.status];
        return (
          <Link key={order.id} to={`/conta/pedidos/${order.id}`} className="my-orders__link">
            <Card className="my-orders__card">
              <div className="my-orders__header">
                <span className="my-orders__number">{order.order_number}</span>
                <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
              </div>
              <div className="my-orders__details">
                <span>{new Date(order.created_at).toLocaleDateString('pt-BR')}</span>
                <span className="my-orders__total">{formatCentsToBRL(order.total_cents)}</span>
              </div>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}
