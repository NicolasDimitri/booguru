// ============================================================================
// Edge Function: calculate-shipping
// ----------------------------------------------------------------------------
// Calcula as opções de frete disponíveis (Correios, transportadoras) entre
// o endereço fixo de origem da loja Booguru e o CEP de destino informado
// pelo cliente, somando peso e dimensões de todos os itens do carrinho.
//
// Usa a API do Melhor Envio (https://docs.melhorenvio.com.br), que agrega
// múltiplas transportadoras (Correios, Jadlog, etc) em uma única chamada.
//
// O token de integração do Melhor Envio é mantido em segredo (variável de
// ambiente da Edge Function), nunca exposto ao frontend.
// ============================================================================
import { STORE_ORIGIN, type ShippingItem, type ShippingOption } from '../_shared/types.ts';
import { handleCorsPreflightRequest, jsonResponse } from '../_shared/cors.ts';

interface CalculateShippingRequestBody {
  destination_postal_code: string;
  items: ShippingItem[];
}

interface MelhorEnvioCalculateResponseItem {
  id: number;
  name: string;
  price: string;
  delivery_time: number;
  company: { name: string; picture?: string };
  error?: string;
}

const MELHOR_ENVIO_BASE_URL = Deno.env.get('MELHOR_ENVIO_ENV') === 'production'
  ? 'https://melhorenvio.com.br/api/v2'
  : 'https://sandbox.melhorenvio.com.br/api/v2';

Deno.serve(async (req: Request) => {
  const preflightResponse = handleCorsPreflightRequest(req);
  if (preflightResponse) return preflightResponse;

  try {
    const body: CalculateShippingRequestBody = await req.json();
    const { destination_postal_code, items } = body;

    if (!destination_postal_code || !items || items.length === 0) {
      return jsonResponse({ error: 'Dados insuficientes para calcular o frete.' }, 400);
    }

    // Soma o peso total e usa as maiores dimensões entre os itens (aproximação
    // simples e segura: o pacote final nunca será menor que o maior item).
    const totalWeightKg = items.reduce((sum, item) => sum + (item.weight_grams * item.quantity) / 1000, 0);
    const maxHeight = Math.max(...items.map((i) => i.height_cm), 2);
    const maxWidth = Math.max(...items.map((i) => i.width_cm), 11);
    const maxLength = Math.max(...items.map((i) => i.length_cm), 16);

    const melhorEnvioToken = Deno.env.get('MELHOR_ENVIO_TOKEN');
    if (!melhorEnvioToken) {
      return jsonResponse({ error: 'Token do Melhor Envio não configurado no servidor.' }, 500);
    }

    const payload = {
      from: { postal_code: STORE_ORIGIN.postal_code.replace('-', '') },
      to: { postal_code: destination_postal_code.replace(/\D/g, '') },
      package: {
        height: maxHeight,
        width: maxWidth,
        length: maxLength,
        weight: Math.max(totalWeightKg, 0.1),
      },
    };

    const response = await fetch(`${MELHOR_ENVIO_BASE_URL}/me/shipment/calculate`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${melhorEnvioToken}`,
        'Content-Type': 'application/json',
        'User-Agent': 'Booguru (contato@booguru.com.br)',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Erro na API do Melhor Envio:', errorText);
      return jsonResponse({ error: 'Não foi possível calcular o frete no momento.' }, 502);
    }

    const data: MelhorEnvioCalculateResponseItem[] = await response.json();

    const options: ShippingOption[] = data
      .filter((item) => !item.error)
      .map((item) => ({
        id: item.id,
        company: item.company.name,
        service: item.name,
        price_cents: Math.round(parseFloat(item.price) * 100),
        delivery_days: item.delivery_time,
        company_logo_url: item.company.picture,
      }));

    return jsonResponse({ options });
  } catch (error) {
    console.error('Erro inesperado ao calcular frete:', error);
    return jsonResponse({ error: 'Erro interno ao calcular o frete.' }, 500);
  }
});
