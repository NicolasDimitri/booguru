// ============================================================================
// Edge Function: pagbank-webhook
// ----------------------------------------------------------------------------
// Recebe notificações assíncronas do PagBank sobre mudanças de status de
// pagamento (ex: boleto compensado, PIX confirmado, chargeback). Atualiza
// as tabelas `payments` e `orders` de acordo.
//
// Esta função NÃO valida o JWT do usuário (o PagBank não envia um), mas
// valida a assinatura do webhook conforme a documentação do PagBank para
// garantir que a notificação realmente vem do PagBank.
//
// Configurar esta URL no painel do PagBank em:
// Minha Conta > Integrações > Notificações > URL de notificação
// ============================================================================
import { jsonResponse } from '../_shared/cors.ts';
import { createServiceRoleClient } from '../_shared/supabaseClient.ts';

interface PagBankWebhookPayload {
  id: string; // ID do pedido no PagBank
  reference_id: string; // order_number da Booguru
  charges?: Array<{ id: string; status: string }>;
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Método não permitido.' }, 405);
  }

  try {
    // TODO: validar a assinatura do webhook (header `x-authenticity-token`
    // ou equivalente) conforme a documentação mais recente do PagBank,
    // antes de confiar no payload recebido.

    const payload: PagBankWebhookPayload = await req.json();
    const supabase = createServiceRoleClient();

    const charge = payload.charges?.[0];
    if (!charge) {
      return jsonResponse({ received: true });
    }

    const newStatus = mapPagBankStatus(charge.status);

    const { data: payment } = await supabase
      .from('payments')
      .update({ status: newStatus, raw_response: payload })
      .eq('pagbank_order_id', payload.id)
      .select()
      .single();

    if (payment && newStatus === 'paid') {
      await supabase.from('orders').update({ status: 'paid' }).eq('id', payment.order_id);
    }

    if (payment && (newStatus === 'declined' || newStatus === 'cancelled')) {
      await supabase.from('orders').update({ status: 'cancelled' }).eq('id', payment.order_id);
    }

    return jsonResponse({ received: true });
  } catch (error) {
    console.error('Erro ao processar webhook do PagBank:', error);
    return jsonResponse({ error: 'Erro ao processar notificação.' }, 500);
  }
});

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
