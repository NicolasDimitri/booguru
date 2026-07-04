import { useState, type FormEvent } from 'react';
import { useAuth } from '@contexts/AuthContext';
import { requestStockNotification } from '@services/productService';
import { Button, Input } from '@components/ui';

interface StockNotificationFormProps {
  productId: string;
}

/**
 * Formulário exibido na página de produto quando ele está esgotado
 * (sem opção de compra direta). Permite ao cliente — autenticado ou não —
 * deixar o e-mail para ser avisado quando o produto for reabastecido.
 */
export function StockNotificationForm({ productId }: StockNotificationFormProps) {
  const { user } = useAuth();
  const [email, setEmail] = useState(user?.email ?? '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError('Informe um e-mail válido.');
      return;
    }

    setIsSubmitting(true);
    try {
      await requestStockNotification(productId, email.trim());
      setIsSubmitted(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isSubmitted) {
    return (
      <p className="stock-notification__success">
        Pronto! Vamos te avisar por e-mail assim que esse amigurumi voltar ao estoque. 🧶
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="stock-notification__form">
      <Input
        type="email"
        placeholder="seuemail@exemplo.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={error ?? undefined}
        aria-label="E-mail para aviso de disponibilidade"
        required
      />
      <Button type="submit" variant="secondary" isLoading={isSubmitting}>
        Avise-me quando chegar
      </Button>
    </form>
  );
}
