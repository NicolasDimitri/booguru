import { type ReactNode } from 'react';
import clsx from 'clsx';
import './Badge.css';

export type BadgeVariant = 'terracotta' | 'mustard' | 'rose' | 'teal' | 'neutral' | 'danger';

export interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

/** Etiqueta arredondada usada para destacar status: "Esgotado", "Novo", "-20%" etc. */
export function Badge({ children, variant = 'neutral', className }: BadgeProps) {
  return <span className={clsx('badge', `badge--${variant}`, className)}>{children}</span>;
}
