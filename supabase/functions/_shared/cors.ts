/**
 * Headers CORS compartilhados por todas as Edge Functions. Necessários
 * porque as funções são chamadas diretamente do navegador (via
 * `supabase.functions.invoke`), em um domínio diferente (Vercel) do
 * domínio das próprias Edge Functions (Supabase).
 */
export const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

/** Resposta padrão para requisições OPTIONS (preflight CORS). */
export function handleCorsPreflightRequest(req: Request): Response | null {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }
  return null;
}

/** Monta uma resposta JSON padronizada, já com os headers CORS aplicados. */
export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}
