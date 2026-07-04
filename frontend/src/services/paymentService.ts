import { supabase } from '@lib/supabase';
import type { CreatePaymentRequest, CreatePaymentResponse } from '@types/payment';

/**
 * Camada de acesso ao processamento de pagamentos. Toda a comunicação com a
 * API do PagBank acontece na Edge Function `pagbank-create-order`, nunca
 * diretamente do frontend — isso evita expor o token de integração do
 * PagBank no bundle do cliente.
 */
export async function createPayment(payload: CreatePaymentRequest): Promise<CreatePaymentResponse> {
  const { data, error } = await supabase.functions.invoke<CreatePaymentResponse>(
    'pagbank-create-order',
    { body: payload }
  );

  if (error) {
    throw new Error(`Erro ao processar pagamento: ${error.message}`);
  }

  if (!data) {
    throw new Error('Resposta vazia ao processar pagamento.');
  }

  return data;
}
