import { type HTMLAttributes, type ReactNode } from 'react';
import clsx from 'clsx';
import './Card.css';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  /** Remove o padding interno padrão (útil quando o card contém uma imagem full-bleed). */
  noPadding?: boolean;
}

/** Container genérico com cantos bem arredondados e sombra suave. */
export function Card({ children, noPadding = false, className, ...rest }: CardProps) {
  return (
    <div className={clsx('card', !noPadding && 'card--padded', className)} {...rest}>
      {children}
    </div>
  );
}
