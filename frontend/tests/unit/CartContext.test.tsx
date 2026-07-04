import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CartProvider, useCart } from '@contexts/CartContext';
import type { CatalogProduct } from '@types/database';

// Mocka o AuthContext para simular um visitante não autenticado (user = null),
// que é o cenário principal testado aqui: carrinho em localStorage. O Vitest
// resolve o alias "@contexts/AuthContext" para o mesmo arquivo físico que
// CartContext.tsx importa via "./AuthContext", então um único mock basta.
vi.mock('@contexts/AuthContext', () => ({
  useAuth: () => ({ user: null, profile: null, session: null, isLoading: false, isAdmin: false }),
}));

// Mocka o serviço de produtos para não depender de uma rede/Supabase real.
const mockProduct: CatalogProduct = {
  id: 'prod-1',
  name: 'Coelhinho Bege',
  slug: 'coelhinho-bege',
  description: 'desc',
  short_description: null,
  price_cents: 5000,
  compare_at_cents: null,
  stock_quantity: 10,
  is_active: true,
  allow_backorder: false,
  made_to_order: false,
  production_days: null,
  weight_grams: 100,
  height_cm: 10,
  width_cm: 10,
  length_cm: 10,
  category_id: null,
  category_name: null,
  category_slug: null,
  is_available_for_purchase: true,
  primary_image_path: null,
  average_rating: 0,
  review_count: 0,
  created_at: new Date().toISOString(),
};

vi.mock('@services/productService', () => ({
  fetchCatalogProducts: vi.fn().mockResolvedValue([mockProduct]),
}));

vi.mock('@services/cartService', () => ({
  fetchCartItems: vi.fn().mockResolvedValue([]),
  upsertCartItem: vi.fn(),
  updateCartItemQuantity: vi.fn(),
  removeCartItem: vi.fn(),
  clearCart: vi.fn(),
}));

/** Componente de teste que expõe o estado do carrinho via texto na tela. */
function CartConsumer() {
  const { lines, totalItems, subtotalCents, addItem, removeItem } = useCart();
  return (
    <div>
      <span data-testid="total-items">{totalItems}</span>
      <span data-testid="subtotal">{subtotalCents}</span>
      <button onClick={() => addItem(mockProduct, 2)}>Adicionar 2x</button>
      <button onClick={() => removeItem(mockProduct.id)}>Remover</button>
      <ul>
        {lines.map((line) => (
          <li key={line.product.id}>{line.product.name}</li>
        ))}
      </ul>
    </div>
  );
}

describe('CartContext (carrinho de visitante)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('inicia com carrinho vazio quando não há nada no localStorage', async () => {
    render(
      <CartProvider>
        <CartConsumer />
      </CartProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('total-items')).toHaveTextContent('0');
    });
  });

  it('adiciona um item ao carrinho e atualiza o total e subtotal', async () => {
    const user = userEvent.setup();
    render(
      <CartProvider>
        <CartConsumer />
      </CartProvider>
    );

    await waitFor(() => expect(screen.getByTestId('total-items')).toHaveTextContent('0'));

    await user.click(screen.getByText('Adicionar 2x'));

    await waitFor(() => {
      expect(screen.getByTestId('total-items')).toHaveTextContent('2');
      expect(screen.getByTestId('subtotal')).toHaveTextContent('10000'); // 2 * 5000 centavos
    });

    expect(screen.getByText('Coelhinho Bege')).toBeInTheDocument();
  });

  it('persiste o carrinho de visitante no localStorage', async () => {
    const user = userEvent.setup();
    render(
      <CartProvider>
        <CartConsumer />
      </CartProvider>
    );

    await waitFor(() => expect(screen.getByTestId('total-items')).toHaveTextContent('0'));
    await user.click(screen.getByText('Adicionar 2x'));

    await waitFor(() => {
      const stored = localStorage.getItem('booguru:guest_cart');
      expect(stored).not.toBeNull();
      expect(JSON.parse(stored as string)).toEqual([{ productId: 'prod-1', quantity: 2 }]);
    });
  });

  it('remove um item do carrinho', async () => {
    const user = userEvent.setup();
    render(
      <CartProvider>
        <CartConsumer />
      </CartProvider>
    );

    await waitFor(() => expect(screen.getByTestId('total-items')).toHaveTextContent('0'));
    await user.click(screen.getByText('Adicionar 2x'));
    await waitFor(() => expect(screen.getByTestId('total-items')).toHaveTextContent('2'));

    await user.click(screen.getByText('Remover'));

    await waitFor(() => {
      expect(screen.getByTestId('total-items')).toHaveTextContent('0');
    });
  });
});
