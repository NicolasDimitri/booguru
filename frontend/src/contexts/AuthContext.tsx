import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@lib/supabase';
import { fetchProfile } from '@services/authService';
import type { Profile } from '@types/database';

/**
 * Contexto global de autenticação. Mantém a sessão do Supabase Auth
 * sincronizada com o perfil público da aplicação (tabela `profiles`),
 * que contém o campo `role` usado para diferenciar admin de customer.
 */
interface AuthContextValue {
  /** Sessão bruta do Supabase Auth (token, etc). */
  session: Session | null;
  /** Usuário autenticado (auth.users), ou null se deslogado. */
  user: User | null;
  /** Perfil público da aplicação, incluindo o `role`. Null enquanto carrega. */
  profile: Profile | null;
  /** true enquanto a sessão inicial ainda está sendo carregada. */
  isLoading: boolean;
  /** Atalho para `profile?.role === 'admin'`. */
  isAdmin: boolean;
  /** Recarrega o perfil do usuário atual (útil após editar o perfil). */
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  async function loadProfile(userId: string) {
    try {
      const data = await fetchProfile(userId);
      setProfile(data);
    } catch (err) {
      console.error('Falha ao carregar perfil do usuário:', err);
      setProfile(null);
    }
  }

  useEffect(() => {
    // Carrega a sessão inicial (se o usuário já estava logado anteriormente).
    supabase.auth.getSession().then(async ({ data: { session: initialSession } }) => {
      setSession(initialSession);
      if (initialSession?.user) {
        await loadProfile(initialSession.user.id);
      }
      setIsLoading(false);
    });

    // Mantém a sessão sincronizada com eventos de login/logout/refresh de token.
    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      setSession(newSession);
      if (newSession?.user) {
        await loadProfile(newSession.user.id);
      } else {
        setProfile(null);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  async function refreshProfile() {
    if (session?.user) {
      await loadProfile(session.user.id);
    }
  }

  const value: AuthContextValue = {
    session,
    user: session?.user ?? null,
    profile,
    isLoading,
    isAdmin: profile?.role === 'admin',
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Hook para acessar o contexto de autenticação. Lança erro se usado fora do AuthProvider. */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  }
  return context;
}
