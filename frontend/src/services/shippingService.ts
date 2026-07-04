import { supabase } from '@lib/supabase';
import type { CalculateShippingRequest, CalculateShippingResponse } from '@types/shipping';

/**
 * Camada de acesso ao cálculo de frete. A lógica de chamada à API externa
 * (Melhor Envio) fica inteiramente na Edge Function `calculate-shipping`,
 * por dois motivos: (1) esconder o token de API do Melhor Envio do
 * frontend, e (2) centralizar o endereço de origem fixo da loja.
 */
export async function calculateShipping(
  payload: CalculateShippingRequest
): Promise<CalculateShippingResponse> {
  const { data, error } = await supabase.functions.invoke<CalculateShippingResponse>(
    'calculate-shipping',
    { body: payload }
  );

  if (error) {
    throw new Error(`Erro ao calcular frete: ${error.message}`);
  }

  if (!data) {
    throw new Error('Resposta vazia ao calcular frete.');
  }

  return data;
}
