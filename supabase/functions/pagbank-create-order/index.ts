// ============================================================================
// Edge Function: pagbank-create-order
// ----------------------------------------------------------------------------
// Recebe os dados do pedido já criado no banco (via RPC create_order_from_cart)
// e processa o pagamento através da API de Orders do PagBank (PagSeguro),
// suportando cartão de crédito, PIX e boleto.
//
// Documentação oficial: https://developer.pagbank.com.br/reference/criar-pedido
//
// O token de integração do PagBank é mantido em segredo (variável de
// ambiente da Edge Function), nunca exposto ao frontend. Esta função
// também é responsável por validar que o pedido pertence ao usuário
// autenticado antes de processar qualquer cobrança.
// ============================================================================
import { handleCorsPreflightRequest, jsonResponse } from '../_shared/cors.ts';
import { createServiceRoleClient } from '../_shared/supabaseClient.ts';

interface CreditCardInput {
  holder_name: string;
  number: string;
  exp_month: string;
  exp_year: string;
  security_code: string;
  holder_tax_id: string;
  installments: number;
}

interface CreatePaymentRequestBody {
  order_id: string;
  method: 'credit_card' | 'pix' | 'boleto';
  /** CPF do comprador, exigido pelo PagBank em qualquer método de pagamento. */
  customer_tax_id: string;
  card?: CreditCardInput;
}

const PAGBANK_BASE_URL =
  Deno.env.get('VITE_PAGBANK_ENV') === 'production'
    ? 'https://api.pagseguro.com'
    : 'https://sandbox.api.pagseguro.com';

Deno.serve(async (req: Request) => {
  const preflightResponse = handleCorsPreflightRequest(req);
  if (preflightResponse) return preflightResponse;

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Não autenticado.' }, 401);
    }

    const supabase = createServiceRoleClient();

    // Valida o usuário a partir do JWT enviado pelo frontend (mesmo usando
    // o cliente service_role para as operações de escrita, validamos a
    // identidade explicitamente aqui).
    const { data: userData, error: userError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );
    if (userError || !userData.user) {
      return jsonResponse({ error: 'Sessão inválida.' }, 401);
    }

    const body: CreatePaymentRequestBody = await req.json();
    const { order_id, method, card, customer_tax_id } = body;

    if (!customer_tax_id) {
      return jsonResponse({ error: 'CPF do comprador é obrigatório para processar o pagamento.' }, 400);
    }

    // Busca o pedido e confirma que pertence ao usuário autenticado.
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('*')
      .eq('id', order_id)
      .eq('user_id', userData.user.id)
      .single();

    if (orderError || !order) {
      return jsonResponse({ error: 'Pedido não encontrado.' }, 404);
    }

    const pagbankToken = Deno.env.get('PAGBANK_TOKEN');
    if (!pagbankToken) {
      return jsonResponse({ error: 'Integração de pagamento não configurada no servidor.' }, 500);
    }

    // Busca dados do perfil para preencher o "customer" exigido pelo PagBank.
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, phone')
      .eq('id', userData.user.id)
      .single();

    const amountCents = order.total_cents;

    // Monta o payload de cobrança de acordo com o método escolhido.
    // A estrutura segue o formato da Orders API v4 do PagBank.
    const chargePayload = buildPagBankChargePayload({
      method,
      amountCents,
      orderNumber: order.order_number,
      customerName: profile?.full_name ?? userData.user.email ?? 'Cliente Booguru',
      customerEmail: userData.user.email ?? '',
      customerTaxId: customer_tax_id,
      card,
    });

    const pagbankResponse = await fetch(`${PAGBANK_BASE_URL}/orders`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${pagbankToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(chargePayload),
    });

    const pagbankData = await pagbankResponse.json();

    if (!pagbankResponse.ok) {
      console.error('Erro na API do PagBank:', pagbankData);

      await supabase.from('payments').insert({
        order_id: order.id,
        method,
        status: 'declined',
        amount_cents: amountCents,
        raw_response: pagbankData,
      });

      return jsonResponse({
        payment_id: '',
        status: 'declined',
        error_message: extractFriendlyErrorMessage(pagbankData),
      });
    }

    const charge = pagbankData.charges?.[0];
    const chargeStatus = charge?.status ?? 'pending';

    const { data: paymentRecord } = await supabase
      .from('payments')
      .insert({
        order_id: order.id,
        pagbank_order_id: pagbankData.id,
        pagbank_charge_id: charge?.id ?? null,
        method,
        status: mapPagBankStatus(chargeStatus),
        amount_cents: amountCents,
        raw_response: pagbankData,
      })
      .select()
      .single();

    // Se o pagamento já foi confirmado de imediato (comum em sandbox/PIX
    // simulado), atualiza o status do pedido também.
    if (mapPagBankStatus(chargeStatus) === 'paid') {
      await supabase.from('orders').update({ status: 'paid' }).eq('id', order.id);
    }

    return jsonResponse({
      payment_id: paymentRecord?.id ?? '',
      status: chargeStatus,
      pix_qr_code_image: pagbankData.qr_codes?.[0]?.links?.find((l: { rel: string }) => l.rel === 'QRCODE.PNG')
        ?.href,
      pix_qr_code_text: pagbankData.qr_codes?.[0]?.text,
      boleto_url: charge?.payment_method?.boleto?.formatted_barcode
        ? charge.links?.find((l: { rel: string }) => l.rel === 'PAYMENT_SLIP')?.href
        : undefined,
    });
  } catch (error) {
    console.error('Erro inesperado ao processar pagamento:', error);
    return jsonResponse({ error: 'Erro interno ao processar o pagamento.' }, 500);
  }
});

/** Monta o payload de criação de pedido + cobrança no formato esperado pela API do PagBank. */
function buildPagBankChargePayload(params: {
  method: 'credit_card' | 'pix' | 'boleto';
  amountCents: number;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerTaxId: string;
  card?: CreditCardInput;
}) {
  const { method, amountCents, orderNumber, customerName, customerEmail, customerTaxId, card } = params;

  const base = {
    reference_id: orderNumber,
    customer: {
      name: customerName,
      email: customerEmail,
      // Para cartão, usa o CPF do titular informado no cartão (deve ser o
      // mesmo do comprador na maioria dos casos); para PIX/boleto, usa o
      // CPF informado diretamente no checkout.
      tax_id: (card?.holder_tax_id ?? customerTaxId).replace(/\D/g, ''),
    },
    items: [{ name: `Pedido ${orderNumber} - Booguru`, quantity: 1, unit_amount: amountCents }],
  };

  if (method === 'credit_card' && card) {
    return {
      ...base,
      charges: [
        {
          reference_id: orderNumber,
          description: `Pedido ${orderNumber}`,
          amount: { value: amountCents, currency: 'BRL' },
          payment_method: {
            type: 'CREDIT_CARD',
            installments: card.installments,
            capture: true,
            card: {
              number: card.number,
              exp_month: card.exp_month,
              exp_year: card.exp_year,
              security_code: card.security_code,
              holder: { name: card.holder_name, tax_id: card.holder_tax_id.replace(/\D/g, '') },
            },
          },
        },
      ],
    };
  }

  if (method === 'pix') {
    return {
      ...base,
      qr_codes: [{ amount: { value: amountCents } }],
    };
  }

  // boleto
  return {
    ...base,
    charges: [
      {
        reference_id: orderNumber,
        description: `Pedido ${orderNumber}`,
        amount: { value: amountCents, currency: 'BRL' },
        payment_method: { type: 'BOLETO' },
      },
    ],
  };
}

/** Traduz o status de cobrança do PagBank para o enum interno usado no banco. */
function mapPagBankStatus(pagbankStatus: string): string {
  const map: Record<string, string> = {
    PAID: 'paid',
    AUTHORIZED: 'authorized',
    DECLINED: 'declined',
    CANCELED: 'cancelled',
    IN_ANALYSIS: 'pending',
    WAITING: 'pending',
  };
  return map[pagbankStatus] ?? 'pending';
}

/** Extrai uma mensagem de erro amigável a partir da resposta de erro do PagBank. */
function extractFriendlyErrorMessage(pagbankData: unknown): string {
  if (
    typeof pagbankData === 'object' &&
    pagbankData !== null &&
    'error_messages' in pagbankData &&
    Array.isArray((pagbankData as { error_messages: unknown[] }).error_messages)
  ) {
    const messages = (pagbankData as { error_messages: { description?: string }[] }).error_messages;
    const first = messages[0]?.description;
    if (first) return first;
  }
  return 'Pagamento não autorizado. Verifique os dados e tente novamente.';
}
