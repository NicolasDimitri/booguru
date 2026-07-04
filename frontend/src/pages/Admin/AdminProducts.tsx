import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchAllProductsForAdmin, updateProductStock, deactivateProduct } from '@services/productService';
import { Badge, Button, Card, Spinner } from '@components/ui';
import { formatCentsToBRL } from '@utils/currency';
import type { Product } from '@types/database';
import toast from 'react-hot-toast';
import './AdminProducts.css';

/**
 * Lista todos os produtos (inclusive inativos) para o admin, com edição
 * rápida de estoque diretamente na tabela e atalho para editar o produto
 * completo ou desativá-lo.
 */
export function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [stockDraft, setStockDraft] = useState<number>(0);

  useEffect(() => {
    fetchAllProductsForAdmin()
      .then(setProducts)
      .catch((err) => console.error('Erro ao carregar produtos:', err))
      .finally(() => setIsLoading(false));
  }, []);

  function startEditingStock(product: Product) {
    setEditingStockId(product.id);
    setStockDraft(product.stock_quantity);
  }

  async function saveStock(productId: string) {
    try {
      await updateProductStock(productId, stockDraft);
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, stock_quantity: stockDraft } : p))
      );
      setEditingStockId(null);
      toast.success('Estoque atualizado!');
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  async function handleDeactivate(productId: string) {
    if (!window.confirm('Remover este produto do catálogo? Ele não aparecerá mais para os clientes.')) {
      return;
    }
    try {
      await deactivateProduct(productId);
      setProducts((prev) => prev.map((p) => (p.id === productId ? { ...p, is_active: false } : p)));
      toast.success('Produto removido do catálogo.');
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  if (isLoading) {
    return <Spinner size="lg" label="Carregando produtos..." />;
  }

  return (
    <div className="admin-products">
      <div className="admin-products__header">
        <h1>Produtos</h1>
        <Link to="/admin/produtos/novo">
          <Button>+ Novo produto</Button>
        </Link>
      </div>

      <Card noPadding>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Produto</th>
              <th>Preço</th>
              <th>Estoque</th>
              <th>Status</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id}>
                <td>{product.name}</td>
                <td>{formatCentsToBRL(product.price_cents)}</td>
                <td>
                  {editingStockId === product.id ? (
                    <div className="admin-products__stock-edit">
                      <input
                        type="number"
                        min={0}
                        value={stockDraft}
                        onChange={(e) => setStockDraft(Number(e.target.value))}
                        autoFocus
                      />
                      <button onClick={() => saveStock(product.id)} aria-label="Salvar estoque">
                        ✓
                      </button>
                      <button onClick={() => setEditingStockId(null)} aria-label="Cancelar">
                        ✕
                      </button>
                    </div>
                  ) : (
                    <button className="admin-products__stock-display" onClick={() => startEditingStock(product)}>
                      {product.stock_quantity}
                      {product.allow_backorder && <span className="admin-products__backorder-tag">+enc.</span>}
                    </button>
                  )}
                </td>
                <td>
                  {!product.is_active ? (
                    <Badge variant="neutral">Inativo</Badge>
                  ) : product.stock_quantity === 0 && !product.allow_backorder ? (
                    <Badge variant="danger">Esgotado</Badge>
                  ) : (
                    <Badge variant="teal">Disponível</Badge>
                  )}
                </td>
                <td className="admin-products__actions">
                  <Link to={`/admin/produtos/${product.id}`}>Editar</Link>
                  {product.is_active && (
                    <button onClick={() => handleDeactivate(product.id)} className="admin-products__remove">
                      Remover
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
