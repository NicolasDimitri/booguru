import { useEffect, useState } from 'react';
import { fetchAddresses, createAddress, deleteAddress } from '@services/orderService';
import { useAuth } from '@contexts/AuthContext';
import { AddressForm } from '@components/checkout/AddressForm';
import { Button, Card, Spinner } from '@components/ui';
import type { Address } from '@types/database';
import type { AddressFormValues } from '@utils/schemas';
import toast from 'react-hot-toast';
import './Account.css';

/** Página de listagem e cadastro de endereços de entrega do cliente. */
export function MyAddresses() {
  const { user } = useAuth();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);

  useEffect(() => {
    fetchAddresses()
      .then(setAddresses)
      .catch((err) => console.error('Erro ao buscar endereços:', err))
      .finally(() => setIsLoading(false));
  }, []);

  async function handleCreate(values: AddressFormValues) {
    if (!user) return;
    setIsSubmitting(true);
    try {
      const newAddress = await createAddress({
        ...values,
        complement: values.complement ?? null,
        user_id: user.id,
        is_default: addresses.length === 0,
      });
      setAddresses((prev) => [...prev, newAddress]);
      setIsFormOpen(false);
      toast.success('Endereço adicionado!');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteAddress(id);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      toast.success('Endereço removido.');
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  if (isLoading) {
    return <Spinner label="Carregando endereços..." />;
  }

  return (
    <div className="my-addresses">
      {addresses.map((address) => (
        <Card key={address.id} className="my-addresses__card">
          <div>
            <strong>{address.label}</strong>
            <p>
              {address.street}, {address.number} {address.complement && `— ${address.complement}`}
              <br />
              {address.neighborhood}, {address.city}/{address.state} — CEP {address.postal_code}
            </p>
          </div>
          <Button variant="ghost" onClick={() => handleDelete(address.id)}>
            Remover
          </Button>
        </Card>
      ))}

      {isFormOpen ? (
        <Card>
          <AddressForm onSubmit={handleCreate} isSubmitting={isSubmitting} />
        </Card>
      ) : (
        <Button variant="outline" onClick={() => setIsFormOpen(true)}>
          + Adicionar novo endereço
        </Button>
      )}
    </div>
  );
}
