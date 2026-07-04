import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { creditCardSchema, type CreditCardFormValues } from '@utils/schemas';
import { formatCpf, isValidCpf, onlyDigits } from '@utils/validators';
import { Input, Button } from '@components/ui';
import type { PaymentMethod } from '@types/database';
import './PaymentMethodForm.css';

interface PaymentMethodFormProps {
  onSubmitCard: (values: CreditCardFormValues, customerTaxId: string) => Promise<void>;
  onSubmitPix: (customerTaxId: string) => Promise<void>;
  onSubmitBoleto: (customerTaxId: string) => Promise<void>;
  isSubmitting: boolean;
}

const INSTALLMENT_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/**
 * Formulário de pagamento com abas para cartão de crédito, PIX e boleto.
 * O PagBank exige o CPF do comprador em qualquer método de pagamento, por
 * isso ele é coletado uma única vez no topo do formulário, antes da
 * escolha do método. Os dados do cartão são enviados apenas para a Edge
 * Function `pagbank-create-order` (nunca persistidos em texto puro no banco).
 */
export function PaymentMethodForm({
  onSubmitCard,
  onSubmitPix,
  onSubmitBoleto,
  isSubmitting,
}: PaymentMethodFormProps) {
  const [method, setMethod] = useState<PaymentMethod>('credit_card');
  const [customerTaxId, setCustomerTaxId] = useState('');
  const isTaxIdValid = isValidCpf(customerTaxId);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CreditCardFormValues>({
    resolver: zodResolver(creditCardSchema),
    defaultValues: { installments: 1 },
  });

  const cardHolderCpf = watch('holder_tax_id');

  return (
    <div className="payment-form">
      <Input
        label="CPF do comprador"
        placeholder="000.000.000-00"
        value={customerTaxId}
        onChange={(e) => setCustomerTaxId(formatCpf(e.target.value))}
        error={customerTaxId.length > 0 && !isTaxIdValid ? 'CPF inválido' : undefined}
        hint="Exigido pelo PagBank para processar qualquer forma de pagamento."
      />

      <div className="payment-form__tabs">
        <button
          className={`payment-form__tab ${method === 'credit_card' ? 'payment-form__tab--active' : ''}`}
          onClick={() => setMethod('credit_card')}
          type="button"
        >
          💳 Cartão
        </button>
        <button
          className={`payment-form__tab ${method === 'pix' ? 'payment-form__tab--active' : ''}`}
          onClick={() => setMethod('pix')}
          type="button"
        >
          ⚡ PIX
        </button>
        <button
          className={`payment-form__tab ${method === 'boleto' ? 'payment-form__tab--active' : ''}`}
          onClick={() => setMethod('boleto')}
          type="button"
        >
          🧾 Boleto
        </button>
      </div>

      {method === 'credit_card' && (
        <form
          onSubmit={handleSubmit((values) => onSubmitCard(values, customerTaxId))}
          className="payment-form__card-fields"
        >
          <Input
            label="Nome impresso no cartão"
            placeholder="Como está no cartão"
            error={errors.holder_name?.message}
            {...register('holder_name')}
          />
          <Input
            label="Número do cartão"
            placeholder="0000 0000 0000 0000"
            inputMode="numeric"
            error={errors.number?.message}
            onChange={(e) => setValue('number', onlyDigits(e.target.value))}
          />
          <div className="payment-form__row">
            <Input label="Mês" placeholder="MM" maxLength={2} error={errors.exp_month?.message} {...register('exp_month')} />
            <Input label="Ano" placeholder="AAAA" maxLength={4} error={errors.exp_year?.message} {...register('exp_year')} />
            <Input label="CVV" placeholder="123" maxLength={4} error={errors.security_code?.message} {...register('security_code')} />
          </div>
          <Input
            label="CPF do titular do cartão"
            placeholder="000.000.000-00"
            value={cardHolderCpf ?? ''}
            onChange={(e) => setValue('holder_tax_id', formatCpf(e.target.value))}
            error={errors.holder_tax_id?.message}
            hint="Pode ser diferente do CPF do comprador informado acima."
          />

          <div className="input-group">
            <label htmlFor="installments" className="input-group__label">
              Parcelas
            </label>
            <select
              id="installments"
              className="payment-form__select"
              {...register('installments', { valueAsNumber: true })}
            >
              {INSTALLMENT_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}x sem juros
                </option>
              ))}
            </select>
          </div>

          <Button type="submit" size="lg" fullWidth isLoading={isSubmitting} disabled={!isTaxIdValid}>
            Pagar com cartão
          </Button>
        </form>
      )}

      {method === 'pix' && (
        <div className="payment-form__alt-method">
          <p>Você receberá um QR Code para pagar instantaneamente com PIX.</p>
          <Button
            size="lg"
            fullWidth
            isLoading={isSubmitting}
            disabled={!isTaxIdValid}
            onClick={() => onSubmitPix(customerTaxId)}
          >
            Gerar QR Code PIX
          </Button>
        </div>
      )}

      {method === 'boleto' && (
        <div className="payment-form__alt-method">
          <p>O boleto vence em 3 dias úteis. O pedido só é confirmado após a compensação do pagamento.</p>
          <Button
            size="lg"
            fullWidth
            isLoading={isSubmitting}
            disabled={!isTaxIdValid}
            onClick={() => onSubmitBoleto(customerTaxId)}
          >
            Gerar boleto
          </Button>
        </div>
      )}
    </div>
  );
}
