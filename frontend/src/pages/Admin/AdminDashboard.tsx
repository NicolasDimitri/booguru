import { Link } from 'react-router-dom';
import { useDashboardStats } from '@hooks/useDashboardStats';
import { Card, Spinner, Badge } from '@components/ui';
import { formatCentsToBRL } from '@utils/currency';
import { ORDER_STATUS_INFO } from '@utils/orderStatus';
import './AdminDashboard.css';

/** Visão geral do painel administrativo: indicadores rápidos da loja. */
export function AdminDashboard() {
  const { stats, isLoading } = useDashboardStats();

  if (isLoading || !stats) {
    return <Spinner size="lg" label="Carregando estatísticas..." />;
  }

  return (
    <div className="admin-dashboard">
      <h1>Visão geral</h1>

      <div className="admin-dashboard__stats">
        <Card className="admin-dashboard__stat-card">
          <span className="admin-dashboard__stat-label">Receita total</span>
          <span className="admin-dashboard__stat-value">{formatCentsToBRL(stats.totalRevenueCents)}</span>
        </Card>
        <Card className="admin-dashboard__stat-card">
          <span className="admin-dashboard__stat-label">Pedidos pendentes</span>
          <span className="admin-dashboard__stat-value">{stats.pendingOrders}</span>
        </Card>
        <Card className="admin-dashboard__stat-card">
          <span className="admin-dashboard__stat-label">Produtos cadastrados</span>
          <span className="admin-dashboard__stat-value">{stats.totalProducts}</span>
        </Card>
        <Card className="admin-dashboard__stat-card admin-dashboard__stat-card--warning">
          <span className="admin-dashboard__stat-label">Produtos esgotados</span>
          <span className="admin-dashboard__stat-value">{stats.outOfStockProducts}</span>
        </Card>
      </div>

      <h2>Pedidos recentes</h2>
      <Card noPadding>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Pedido</th>
              <th>Status</th>
              <th>Total</th>
              <th>Data</th>
            </tr>
          </thead>
          <tbody>
            {stats.recentOrders.map((order) => (
              <tr key={order.id}>
                <td>
                  <Link to={`/admin/pedidos/${order.id}`}>{order.order_number}</Link>
                </td>
                <td>
                  <Badge variant={ORDER_STATUS_INFO[order.status].variant}>
                    {ORDER_STATUS_INFO[order.status].label}
                  </Badge>
                </td>
                <td>{formatCentsToBRL(order.total_cents)}</td>
                <td>{new Date(order.created_at).toLocaleDateString('pt-BR')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
