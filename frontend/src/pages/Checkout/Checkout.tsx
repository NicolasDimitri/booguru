import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '@contexts/CartContext';
import { useAuth } from '@contexts/AuthContext';
import { fetchAddresses, createAddress, createOrderFromCart } from '@services/orderService';
import { calculateShipping } from '@services/shippingService';
import { createPayment } from '@services/paymentService';
import { AddressForm } from '@components/checkout/AddressForm';
import { ShippingOptionPicker } from '@components/checkout/ShippingOptionPicker';
import { PaymentMethodForm } from '@components/checkout/PaymentMethodForm';
import { Button, Spinner, Card } from '@components/ui';
import { formatCentsToBRL } from '@utils/currency';
import type { Address } from '@types/database';
import type { ShippingOption } from '@types/shipping';
import type { AddressFormValues, CreditCardFormValues } from '@utils/schemas';
import toast from 'react-hot-toast';
import './Checkout.css';

type CheckoutStep = 'address' | 'shipping' | 'payment';

/**
 * Página de checkout com fluxo guiado em 3 etapas. O frete é calculado via
 * Edge Function (integração Melhor Envio, com origem fixa da loja) e o
 * pagamento é processado via Edge Function que se comunica com o PagBank.
 */
export function Checkout() {
  const { lines, subtotalCents, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<CheckoutStep>('address');
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(true);
  const [isSavingAddress, setIsSavingAddress] = useState(false);

  const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>([]);
  const [selectedShipping, setSelectedShipping] = useState<ShippingOption | null>(null);
  const [isLoadingShipping, setIsLoadingShipping] = useState(false);

  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  // Redireciona se o carrinho estiver vazio (ex: acesso direto à URL).
  useEffect(() => {
    if (lines.length === 0) {
      navigate('/carrinho');
    }
  }, [lines, navigate]);

  useEffect(() => {
    if (!user) return;
    fetchAddresses()
      .then((data) => {
        setAddresses(data);
        const defaultAddress = data.find((a) => a.is_default) ?? data[0];
        if (defaultAddress) setSelectedAddress(defaultAddress);
      })
      .catch((err) => console.error('Erro ao buscar endereços:', err))
      .finally(() => setIsLoadingAddresses(false));
  }, [user]);

  async function handleSaveAddress(values: AddressFormValues) {
    if (!user) return;
    setIsSavingAddress(true);
    try {
      const newAddress = await createAddress({
        ...values,
        complement: values.complement ?? null,
        user_id: user.id,
        is_default: addresses.length === 0,
      });
      setAddresses((prev) => [...prev, newAddress]);
      setSelectedAddress(newAddress);
      toast.success('Endereço salvo!');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setIsSavingAddress(false);
    }
  }

  async function handleProceedToShipping() {
    if (!selectedAddress) {
      toast.error('Selecione ou cadastre um endereço de entrega.');
      return;
    }

    setStep('shipping');
    setIsLoadingShipping(true);
    try {
      const result = await calculateShipping({
        destination_postal_code: selectedAddress.postal_code,
        items: lines.map((line) => ({
          quantity: line.quantity,
          weight_grams: line.product.weight_grams,
          height_cm: line.product.height_cm,
          width_cm: line.product.width_cm,
          length_cm: line.product.length_cm,
        })),
      });
      setShippingOptions(result.options);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setIsLoadingShipping(false);
    }
  }

  async function finalizeOrderAndPay(
    method: 'credit_card' | 'pix' | 'boleto',
    customerTaxId: string,
    card?: CreditCardFormValues
  ) {
    if (!selectedAddress || !selectedShipping) return;

    setIsProcessingPayment(true);
    try {
      const order = await createOrderFromCart({
        addressId: selectedAddress.id,
        shippingCents: selectedShipping.price_cents,
        shippingCarrier: selectedShipping.company,
        shippingService: selectedShipping.service,
        shippingDeadlineDays: selectedShipping.delivery_days,
      });

      const payment = await createPayment({
        order_id: order.id,
        method,
        customer_tax_id: customerTaxId,
        card: card
          ? {
              holder_name: card.holder_name,
              number: card.number,
              exp_month: card.exp_month,
              exp_year: card.exp_year,
              security_code: card.security_code,
              holder_tax_id: card.holder_tax_id,
              installments: card.installments,
            }
          : undefined,
      });

      if (payment.error_message) {
        toast.error(payment.error_message);
        return;
      }

      await clearCart();
      navigate(`/conta/pedidos/${order.id}`, {
        state: { pixQrCode: payment.pix_qr_code_image, pixCode: payment.pix_qr_code_text, boletoUrl: payment.boleto_url },
      });
      toast.success('Pedido realizado com sucesso! 🧶');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setIsProcessingPayment(false);
    }
  }

  const totalCents = subtotalCents + (selectedShipping?.price_cents ?? 0);

  return (
    <div className="container checkout">
      <h1>Finalizar compra</h1>

      <div className="checkout__steps">
        <span className={step === 'address' ? 'checkout__step--active' : ''}>1. Endereço</span>
        <span className={step === 'shipping' ? 'checkout__step--active' : ''}>2. Frete</span>
        <span className={step === 'payment' ? 'checkout__step--active' : ''}>3. Pagamento</span>
      </div>

      <div className="checkout__layout">
        <div className="checkout__main">
          {step === 'address' && (
            <Card>
              <h2>Endereço de entrega</h2>

              {isLoadingAddresses ? (
                <Spinner />
              ) : (
                <>
                  {addresses.length > 0 && (
                    <div className="checkout__address-list">
                      {addresses.map((address) => (
                        <label
                          key={address.id}
                          className={`checkout__address-option ${selectedAddress?.id === address.id ? 'checkout__address-option--selected' : ''}`}
                        >
                          <input
                            type="radio"
                            name="address"
                            checked={selectedAddress?.id === address.id}
                            onChange={() => setSelectedAddress(address)}
                          />
                          <div>
                            <strong>{address.label}</strong>
                            <p>
                              {address.street}, {address.number} — {address.neighborhood}, {address.city}/
                              {address.state}
                            </p>
                          </div>
                        </label>
                      ))}
                    </div>
                  )}

                  <details className="checkout__new-address">
                    <summary>{addresses.length === 0 ? 'Cadastrar endereço' : 'Adicionar novo endereço'}</summary>
                    <AddressForm onSubmit={handleSaveAddress} isSubmitting={isSavingAddress} />
                  </details>

                  <Button fullWidth size="lg" onClick={handleProceedToShipping} disabled={!selectedAddress}>
                    Continuar para o frete
                  </Button>
                </>
              )}
            </Card>
          )}

          {step === 'shipping' && (
            <Card>
              <h2>Escolha o frete</h2>
              <ShippingOptionPicker
                options={shippingOptions}
                selectedId={selectedShipping?.id ?? null}
                onSelect={setSelectedShipping}
                isLoading={isLoadingShipping}
              />
              <div className="checkout__actions-row">
                <Button variant="ghost" onClick={() => setStep('address')}>
                  Voltar
                </Button>
                <Button onClick={() => setStep('payment')} disabled={!selectedShipping}>
                  Continuar para o pagamento
                </Button>
              </div>
            </Card>
          )}

          {step === 'payment' && (
            <Card>
              <h2>Pagamento</h2>
              <PaymentMethodForm
                isSubmitting={isProcessingPayment}
                onSubmitCard={(values, customerTaxId) =>
                  finalizeOrderAndPay('credit_card', customerTaxId, values)
                }
                onSubmitPix={(customerTaxId) => finalizeOrderAndPay('pix', customerTaxId)}
                onSubmitBoleto={(customerTaxId) => finalizeOrderAndPay('boleto', customerTaxId)}
              />
              <Button variant="ghost" onClick={() => setStep('shipping')} className="checkout__back-btn">
                Voltar
              </Button>
            </Card>
          )}
        </div>

        <aside className="checkout__summary">
          <Card>
            <h2>Resumo</h2>
            {lines.map((line) => (
              <div key={line.product.id} className="checkout__summary-line">
                <span>
                  {line.quantity}x {line.product.name}
                </span>
                <span>{formatCentsToBRL(line.product.price_cents * line.quantity)}</span>
              </div>
            ))}
            <div className="checkout__summary-line">
              <span>Subtotal</span>
              <span>{formatCentsToBRL(subtotalCents)}</span>
            </div>
            <div className="checkout__summary-line">
              <span>Frete</span>
              <span>{selectedShipping ? formatCentsToBRL(selectedShipping.price_cents) : '—'}</span>
            </div>
            <div className="checkout__summary-line checkout__summary-line--total">
              <span>Total</span>
              <span>{formatCentsToBRL(totalCents)}</span>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
