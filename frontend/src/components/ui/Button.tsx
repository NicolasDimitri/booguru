import { type ButtonHTMLAttributes, type ReactNode } from 'react';
import clsx from 'clsx';
import './Button.css';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Exibe um spinner e desabilita o botão enquanto uma ação está em andamento. */
  isLoading?: boolean;
  /** Ícone (ou qualquer elemento) exibido antes do texto. */
  leadingIcon?: ReactNode;
  fullWidth?: boolean;
}

/**
 * Botão padrão da aplicação, em formato de pílula (cantos totalmente
 * arredondados), seguindo a identidade visual da Booguru.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leadingIcon,
  fullWidth = false,
  className,
  children,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={clsx(
        'btn',
        `btn--${variant}`,
        `btn--${size}`,
        fullWidth && 'btn--full',
        isLoading && 'btn--loading',
        className
      )}
      disabled={disabled || isLoading}
      aria-busy={isLoading}
      {...rest}
    >
      {isLoading ? (
        <span className="btn__spinner" aria-hidden="true" />
      ) : (
        leadingIcon && <span className="btn__icon">{leadingIcon}</span>
      )}
      <span>{children}</span>
    </button>
  );
}
