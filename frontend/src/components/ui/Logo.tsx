import clsx from 'clsx';
import './Logo.css';

export interface LogoProps {
  size?: number;
  className?: string;
  /** Se true, exibe apenas o ícone circular, sem o texto adicional ao lado. */
  iconOnly?: boolean;
  /** Usa o wordmark em tom claro, para uso sobre fundos escuros (ex: Footer). */
  light?: boolean;
}

/**
 * Logo oficial da Booguru: círculo amarelo-mostarda com ilustração de
 * gatinho (orelhas no "B" de "Boo", rabo enrolado no "guru"). O arquivo
 * fonte está em `/public/images/logo.svg`.
 */
export function Logo({ size = 44, className, iconOnly = true, light = false }: LogoProps) {
  return (
    <span className={clsx('logo', className)}>
      <img src="/images/logo.svg" alt="Booguru" width={size} height={size} className="logo__icon" />
      {!iconOnly && (
        <span className={clsx('logo__wordmark', light && 'logo__wordmark--light')}>booguru</span>
      )}
    </span>
  );
}
