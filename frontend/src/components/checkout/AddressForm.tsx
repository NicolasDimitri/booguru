import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { addressSchema, type AddressFormValues } from '@utils/schemas';
import { formatPostalCode } from '@utils/validators';
import { Input, Button } from '@components/ui';
import './AddressForm.css';

interface AddressFormProps {
  onSubmit: (values: AddressFormValues) => Promise<void>;
  isSubmitting?: boolean;
  defaultValues?: Partial<AddressFormValues>;
}

/** Formulário de cadastro de endereço de entrega, validado com Zod. */
export function AddressForm({ onSubmit, isSubmitting = false, defaultValues }: AddressFormProps) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<AddressFormValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: { label: 'Principal', ...defaultValues },
  });

  const postalCode = watch('postal_code');

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="address-form">
      <Input label="Nome do endereço" placeholder="Ex: Casa, Trabalho" error={errors.label?.message} {...register('label')} />

      <Input
        label="Nome do destinatário"
        placeholder="Quem vai receber a encomenda"
        error={errors.recipient_name?.message}
        {...register('recipient_name')}
      />

      <Input
        label="CEP"
        placeholder="00000-000"
        value={postalCode ?? ''}
        onChange={(e) => setValue('postal_code', formatPostalCode(e.target.value))}
        error={errors.postal_code?.message}
        inputMode="numeric"
      />

      <div className="address-form__row">
        <Input
          label="Rua"
          placeholder="Nome da rua"
          error={errors.street?.message}
          {...register('street')}
        />
        <Input label="Número" placeholder="Nº" error={errors.number?.message} {...register('number')} />
      </div>

      <Input
        label="Complemento (opcional)"
        placeholder="Apto, bloco, ponto de referência"
        error={errors.complement?.message}
        {...register('complement')}
      />

      <div className="address-form__row">
        <Input
          label="Bairro"
          placeholder="Bairro"
          error={errors.neighborhood?.message}
          {...register('neighborhood')}
        />
        <Input label="Cidade" placeholder="Cidade" error={errors.city?.message} {...register('city')} />
        <Input label="UF" placeholder="PB" maxLength={2} error={errors.state?.message} {...register('state')} />
      </div>

      <Button type="submit" isLoading={isSubmitting} fullWidth>
        Salvar endereço
      </Button>
    </form>
  );
}
