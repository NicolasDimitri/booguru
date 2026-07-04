/// <reference types="vite/client" />

/**
 * Tipagem das variáveis de ambiente expostas pelo Vite (prefixo VITE_),
 * acessadas via `import.meta.env`. Mantém a tipagem em sincronia com o
 * `.env.example`.
 */
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
