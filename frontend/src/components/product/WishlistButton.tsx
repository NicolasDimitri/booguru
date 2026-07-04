import { useAuth } from '@contexts/AuthContext';
import './WishlistButton.css';

interface WishlistButtonProps {
  isInWishlist: boolean;
  onToggle: () => void;
}

/** Botão de coração para adicionar/remover um produto da lista de desejos. */
export function WishlistButton({ isInWishlist, onToggle }: WishlistButtonProps) {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <button
      className={`wishlist-btn ${isInWishlist ? 'wishlist-btn--active' : ''}`}
      onClick={onToggle}
      aria-label={isInWishlist ? 'Remover da lista de desejos' : 'Adicionar à lista de desejos'}
      aria-pressed={isInWishlist}
    >
      {isInWishlist ? '♥' : '♡'}
    </button>
  );
}
