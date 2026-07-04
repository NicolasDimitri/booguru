import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

/**
 * Cria um cliente Supabase autenticado com a `service_role` key, usado
 * exclusivamente dentro das Edge Functions (nunca no frontend). Este
 * cliente ignora as políticas de RLS, então deve ser usado com cuidado —
 * apenas para operações de escrita explicitamente controladas pela lógica
 * da própria função (ex: registrar o resultado de um pagamento).
 */
export function createServiceRoleClient(): SupabaseClient {
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Variáveis de ambiente do Supabase (service role) não configuradas.');
  }

  return createClient(supabaseUrl, serviceRoleKey);
}
