import { createClient } from '@supabase/supabase-js';

/**
 * Cliente único do Supabase, usado em toda a aplicação para autenticação,
 * acesso ao banco (via PostgREST + RLS) e Storage.
 *
 * As variáveis de ambiente precisam ter o prefixo `VITE_` para que o Vite
 * as exponha no bundle do cliente (ver `.env.example`).
 */

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!supabaseUrl || !supabaseAnonKey) {
  // Falha rápido e com mensagem clara em vez de um erro genérico do supabase-js
  // mais adiante, difícil de depurar.
  throw new Error(
    'Variáveis de ambiente do Supabase ausentes. ' +
      'Verifique se VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY estão definidas no .env'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

/** Nome dos buckets do Supabase Storage usados pela aplicação. */
export const STORAGE_BUCKETS = {
  PRODUCT_IMAGES: 'product-images',
  AVATARS: 'avatars',
} as const;
