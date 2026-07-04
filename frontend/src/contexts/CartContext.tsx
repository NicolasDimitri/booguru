import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import { useAuth } from './AuthContext';
import {
  fetchCartItems,
  upsertCartItem,
  updateCartItemQuantity,
  removeCartItem,
  clearCart as clearCartInDb,
} from '@services/cartService';
import { fetchCatalogProducts } from '@services/productService';
import type { CatalogProduct } from '@types/database';

const GUEST_CART_STORAGE_KEY = 'booguru:guest_cart';

/** Item de carrinho enriquecido com os dados do produto, prontos para exibição. */
export interface CartLine {
  /** ID da linha no banco (cart_items.id) — null para itens de visitante ainda não sincronizados. */
  cartItemId: string | null;
  product: CatalogProduct;
  quantity: number;
}

interface GuestCartEntry {
  productId: string;
  quantity: number;
}

interface CartContextValue {
  lines: CartLine[];
  isLoading: boolean;
  /** Soma da quantidade de todos os itens (exibido no ícone do carrinho). */
  totalItems: number;
  /** Soma do preço de todos os itens, em centavos. */
  subtotalCents: number;
  addItem: (product: CatalogProduct, quantity?: number) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  refresh: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

// ---------------------------------------------------------------------------
// Helpers de carrinho de visitante (localStorage)
// ---------------------------------------------------------------------------

function readGuestCart(): GuestCartEntry[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as GuestCartEntry[]) : [];
  } catch {
    return [];
  }
}

function writeGuestCart(entries: GuestCartEntry[]): void {
  localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(entries));
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  /** Carrega o carrinho do banco (autenticado) ou do localStorage (visitante), resolvendo os dados de produto. */
  const refresh = useCallback(async () => {
    setIsLoading(true);
    try {
      if (user) {
        const items = await fetchCartItems();
        const products = await fetchCatalogProducts();
        const productMap = new Map(products.map((p) => [p.id, p]));

        const resolvedLines: CartLine[] = items
          .map((item) => {
            const product = productMap.get(item.product_id);
            if (!product) return null;
            return { cartItemId: item.id, product, quantity: item.quantity };
          })
          .filter((line): line is CartLine => line !== null);

        setLines(resolvedLines);
      } else {
        const guestEntries = readGuestCart();
        if (guestEntries.length === 0) {
          setLines([]);
          return;
        }

        const products = await fetchCatalogProducts();
        const productMap = new Map(products.map((p) => [p.id, p]));

        const resolvedLines: CartLine[] = guestEntries
          .map((entry) => {
            const product = productMap.get(entry.productId);
            if (!product) return null;
            return { cartItemId: null, product, quantity: entry.quantity };
          })
          .filter((line): line is CartLine => line !== null);

        setLines(resolvedLines);
      }
    } catch (err) {
      console.error('Erro ao carregar carrinho:', err);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Recarrega o carrinho sempre que o usuário loga/desloga.
  useEffect(() => {
    refresh();
  }, [refresh]);

  /**
   * Ao detectar login (user passa de null para um valor), migra os itens
   * que estavam no carrinho de visitante para o banco de dados, e limpa o
   * localStorage.
   */
  useEffect(() => {
    if (!user) return;

    const guestEntries = readGuestCart();
    if (guestEntries.length === 0) return;

    (async () => {
      try {
        await Promise.all(
          guestEntries.map((entry) => upsertCartItem(user.id, entry.productId, entry.quantity))
        );
        writeGuestCart([]);
        await refresh();
      } catch (err) {
        console.error('Erro ao migrar carrinho de visitante:', err);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  async function addItem(product: CatalogProduct, quantity = 1) {
    if (user) {
      await upsertCartItem(user.id, product.id, quantity);
    } else {
      const entries = readGuestCart();
      const existing = entries.find((e) => e.productId === product.id);
      if (existing) {
        existing.quantity += quantity;
      } else {
        entries.push({ productId: product.id, quantity });
      }
      writeGuestCart(entries);
    }
    await refresh();
  }

  async function updateQuantity(productId: string, quantity: number) {
    if (quantity <= 0) {
      await removeItem(productId);
      return;
    }

    if (user) {
      const line = lines.find((l) => l.product.id === productId);
      if (line?.cartItemId) {
        await updateCartItemQuantity(line.cartItemId, quantity);
      }
    } else {
      const entries = readGuestCart();
      const existing = entries.find((e) => e.productId === productId);
      if (existing) {
        existing.quantity = quantity;
        writeGuestCart(entries);
      }
    }
    await refresh();
  }

  async function removeItem(productId: string) {
    if (user) {
      const line = lines.find((l) => l.product.id === productId);
      if (line?.cartItemId) {
        await removeCartItem(line.cartItemId);
      }
    } else {
      const entries = readGuestCart().filter((e) => e.productId !== productId);
      writeGuestCart(entries);
    }
    await refresh();
  }

  async function clearCart() {
    if (user) {
      await clearCartInDb(user.id);
    } else {
      writeGuestCart([]);
    }
    await refresh();
  }

  const totalItems = lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotalCents = lines.reduce((sum, line) => sum + line.product.price_cents * line.quantity, 0);

  const value: CartContextValue = {
    lines,
    isLoading,
    totalItems,
    subtotalCents,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    refresh,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

/** Hook para acessar o contexto do carrinho. Lança erro se usado fora do CartProvider. */
export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart deve ser usado dentro de um CartProvider');
  }
  return context;
}
