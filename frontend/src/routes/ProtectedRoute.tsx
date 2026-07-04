import { type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@contexts/AuthContext';
import { Spinner } from '@components/ui';

interface ProtectedRouteProps {
  children: ReactNode;
  /** Se true, exige que o usuário tenha role = 'admin'. */
  requireAdmin?: boolean;
}

/**
 * Envolve páginas que exigem autenticação. Redireciona para o login se o
 * usuário não estiver autenticado, e para a home se `requireAdmin` for
 * true e o usuário não for administrador.
 */
export function ProtectedRoute({ children, requireAdmin = false }: ProtectedRouteProps) {
  const { user, profile, isLoading, isAdmin } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <Spinner size="lg" label="Verificando sua sessão..." />;
  }

  if (!user) {
    return <Navigate to="/entrar" state={{ from: location }} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  // Aguarda o perfil carregar antes de liberar conteúdo que dependa do role.
  if (requireAdmin && !profile) {
    return <Spinner size="lg" label="Carregando seu perfil..." />;
  }

  return <>{children}</>;
}
