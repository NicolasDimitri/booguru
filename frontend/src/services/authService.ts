import { supabase } from '@lib/supabase';
import type { Profile } from '@types/database';

/**
 * Camada de acesso à autenticação do Supabase e ao perfil público do
 * usuário (tabela `profiles`).
 */

export interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
}

export interface SignInInput {
  email: string;
  password: string;
}

/** Cria uma nova conta de cliente. O perfil em `profiles` é criado automaticamente via trigger no banco. */
export async function signUp({ email, password, fullName, phone }: SignUpInput) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, phone },
    },
  });

  if (error) {
    throw new Error(translateAuthError(error.message));
  }

  return data;
}

/** Autentica um usuário existente com e-mail e senha. */
export async function signIn({ email, password }: SignInInput) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    throw new Error(translateAuthError(error.message));
  }

  return data;
}

/** Encerra a sessão do usuário atual. */
export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw new Error(`Erro ao sair: ${error.message}`);
  }
}

/** Envia e-mail de redefinição de senha. */
export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/redefinir-senha`,
  });

  if (error) {
    throw new Error(`Erro ao solicitar redefinição de senha: ${error.message}`);
  }
}

/** Atualiza a senha do usuário autenticado (usado na tela de redefinição). */
export async function updatePassword(newPassword: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password: newPassword });

  if (error) {
    throw new Error(`Erro ao atualizar senha: ${error.message}`);
  }
}

/** Busca o perfil público (tabela `profiles`) de um usuário pelo ID. */
export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();

  if (error) {
    throw new Error(`Erro ao buscar perfil: ${error.message}`);
  }

  return data as Profile | null;
}

/** Atualiza dados básicos do próprio perfil (nome, telefone, avatar). */
export async function updateOwnProfile(
  userId: string,
  input: Partial<Pick<Profile, 'full_name' | 'phone' | 'avatar_url'>>
): Promise<Profile> {
  const { data, error } = await supabase.from('profiles').update(input).eq('id', userId).select().single();

  if (error) {
    throw new Error(`Erro ao atualizar perfil: ${error.message}`);
  }

  return data as Profile;
}

/**
 * Traduz as mensagens de erro mais comuns do Supabase Auth (em inglês)
 * para mensagens amigáveis em português.
 */
function translateAuthError(message: string): string {
  const translations: Record<string, string> = {
    'Invalid login credentials': 'E-mail ou senha incorretos.',
    'User already registered': 'Este e-mail já está cadastrado.',
    'Email not confirmed': 'Confirme seu e-mail antes de entrar.',
    'Password should be at least 6 characters': 'A senha deve ter no mínimo 6 caracteres.',
  };

  return translations[message] ?? message;
}
