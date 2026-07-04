import { forwardRef, type InputHTMLAttributes } from 'react';
import clsx from 'clsx';
import './Input.css';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  /** Mensagem de erro de validação, exibida abaixo do campo. */
  error?: string;
  /** Texto de ajuda exibido quando não há erro. */
  hint?: string;
}

/**
 * Campo de texto padrão da aplicação, com suporte a label, mensagem de erro
 * (integração com react-hook-form) e texto de ajuda.
 *
 * Usa forwardRef para funcionar corretamente com `register()` do
 * react-hook-form.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, id, className, ...rest }, ref) => {
    const inputId = id ?? rest.name;

    return (
      <div className="input-group">
        {label && (
          <label htmlFor={inputId} className="input-group__label">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={clsx('input-group__field', error && 'input-group__field--error', className)}
          aria-invalid={!!error}
          aria-describedby={error ? `${inputId}-error` : undefined}
          {...rest}
        />
        {error ? (
          <p id={`${inputId}-error`} className="input-group__error" role="alert">
            {error}
          </p>
        ) : hint ? (
          <p className="input-group__hint">{hint}</p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';
