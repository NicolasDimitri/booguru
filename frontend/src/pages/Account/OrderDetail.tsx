import { useEffect, useState } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { fetchOrderWithItems, cancelOwnOrder } from '@services/orderService';
import { Badge, Button, Card, Spinner } from '@components/ui';
import { formatCentsToBRL } from '@utils/currency';
import { ORDER_STATUS_INFO } from '@utils/orderStatus';
import type { Order, OrderItem } from '@types/database';
import toast from 'react-hot-toast';
import './Account.css';

interface PaymentLocationState {
  pixQrCode?: string;
  pixCode?: string;
  boletoUrl?: string;
}

/** Página de detalhe de um pedido, mostrando itens, status e instruções de pagamento (PIX/boleto), se aplicável. */
export function OrderDetail() {
  const { orderId } = useParams<{ orderId: string }>();
  const location = useLocation();
  const paymentState = location.state as PaymentLocationState | undefined;

  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCancelling, setIsCancelling] = useState(false);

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

  async function handleCancel() {
    if (!order) return;
    setIsCancelling(true);
    try {
      await cancelOwnOrder(order.id);
      setOrder({ ...order, status: 'cancelled' });
      toast.success('Pedido cancelado.');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setIsCancelling(false);
    }
  }

  if (isLoading) {
    return <Spinner size="lg" label="Carregando pedido..." />;
  }

  if (!order) {
    return <p>Pedido não encontrado.</p>;
  }

  const statusInfo = ORDER_STATUS_INFO[order.status];

  return (
    <div className="order-detail">
      <Link to="/conta/pedidos" className="order-detail__back">
        ← Voltar para meus pedidos
      </Link>

      <Card className="order-detail__card">
        <div className="order-detail__header">
          <div>
            <h1>{order.order_number}</h1>
            <span>{new Date(order.created_at).toLocaleDateString('pt-BR')}</span>
          </div>
          <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
        </div>

        {paymentState?.pixQrCode && (
          <div className="order-detail__pix">
            <h2>Pague com PIX</h2>
            <img src={paymentState.pixQrCode} alt="QR Code para pagamento PIX" />
            {paymentState.pixCode && (
              <>
                <p>Ou copie o código abaixo:</p>
                <code className="order-detail__pix-code">{paymentState.pixCode}</code>
              </>
            )}
          </div>
        )}

        {paymentState?.boletoUrl && (
          <div className="order-detail__boleto">
            <a href={paymentState.boletoUrl} target="_blank" rel="noopener noreferrer">
              <Button>Visualizar boleto</Button>
            </a>
          </div>
        )}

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
            <span>Frete ({order.shipping_carrier} {order.shipping_service})</span>
            <span>{formatCentsToBRL(order.shipping_cents)}</span>
          </div>
          <div className="order-detail__item order-detail__item--total">
            <span>Total</span>
            <span>{formatCentsToBRL(order.total_cents)}</span>
          </div>
        </div>

        {order.status === 'pending_payment' && (
          <Button variant="danger" isLoading={isCancelling} onClick={handleCancel}>
            Cancelar pedido
          </Button>
        )}
      </Card>
    </div>
  );
}
