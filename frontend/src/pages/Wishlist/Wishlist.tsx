import { Link } from 'react-router-dom';
import { useWishlist } from '@hooks/useWishlist';
import { useAuth } from '@contexts/AuthContext';
import { ProductGrid } from '@components/product/ProductGrid';
import { Button } from '@components/ui';
import './Wishlist.css';

/** Página da lista de desejos (favoritos) do cliente. */
export function Wishlist() {
  const { user } = useAuth();
  const { wishlistProducts, isLoading } = useWishlist();

  if (!user) {
    return (
      <div className="container wishlist-guest">
        <h1>Lista de desejos</h1>
        <p>Entre na sua conta para salvar seus amigurumis favoritos.</p>
        <Link to="/entrar">
          <Button size="lg">Entrar</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container wishlist-page">
      <h1>Sua lista de desejos</h1>
      <ProductGrid
        products={wishlistProducts}
        isLoading={isLoading}
        emptyMessage="Você ainda não favoritou nenhum amigurumi. Explore o catálogo e clique no ♡ dos seus favoritos!"
      />
    </div>
  );
}
