import { formatCentsToBRL } from '@utils/currency';
import type { ShippingOption } from '@types/shipping';
import './ShippingOptionPicker.css';

interface ShippingOptionPickerProps {
  options: ShippingOption[];
  selectedId: string | number | null;
  onSelect: (option: ShippingOption) => void;
  isLoading?: boolean;
}

/** Lista de opções de frete (transportadora + serviço + preço + prazo) para o cliente escolher. */
export function ShippingOptionPicker({
  options,
  selectedId,
  onSelect,
  isLoading = false,
}: ShippingOptionPickerProps) {
  if (isLoading) {
    return <p className="shipping-picker__loading">Calculando opções de frete...</p>;
  }

  const validOptions = options.filter((opt) => !opt.error);

  if (validOptions.length === 0) {
    return <p className="shipping-picker__empty">Não encontramos opções de frete para este CEP.</p>;
  }

  return (
    <div className="shipping-picker">
      {validOptions.map((option) => (
        <label
          key={option.id}
          className={`shipping-picker__option ${selectedId === option.id ? 'shipping-picker__option--selected' : ''}`}
        >
          <input
            type="radio"
            name="shipping-option"
            checked={selectedId === option.id}
            onChange={() => onSelect(option)}
          />
          <div className="shipping-picker__details">
            <span className="shipping-picker__carrier">
              {option.company} — {option.service}
            </span>
            <span className="shipping-picker__deadline">
              Chega em até {option.delivery_days} dia(s) útil(eis)
            </span>
          </div>
          <span className="shipping-picker__price">{formatCentsToBRL(option.price_cents)}</span>
        </label>
      ))}
    </div>
  );
}
