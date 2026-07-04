/**
 * Tipos relacionados ao checkout e à integração com a API do PagBank (PagSeguro).
 */
import type { PaymentMethod } from './database';

/** Dados de cartão de crédito coletados no checkout (nunca persistidos em texto puro). */
export interface CreditCardInput {
  holder_name: string;
  number: string;
  exp_month: string;
  exp_year: string;
  security_code: string;
  /** CPF do titular do cartão, exigido pelo PagBank. */
  holder_tax_id: string;
  /** Número de parcelas escolhido. */
  installments: number;
}

/** Payload enviado para a Edge Function que cria a cobrança no PagBank. */
export interface CreatePaymentRequest {
  order_id: string;
  method: PaymentMethod;
  /** CPF do comprador, exigido pelo PagBank em qualquer método de pagamento. */
  customer_tax_id: string;
  /** Obrigatório apenas quando method === 'credit_card'. */
  card?: CreditCardInput;
}

/** Resposta da Edge Function de criação de pagamento. */
export interface CreatePaymentResponse {
  payment_id: string;
  status: string;
  /** Presente quando o método é PIX: imagem do QR Code em base64. */
  pix_qr_code_image?: string;
  /** Presente quando o método é PIX: código "copia e cola". */
  pix_qr_code_text?: string;
  /** Presente quando o método é boleto: URL para visualizar/imprimir. */
  boleto_url?: string;
  /** Mensagem de erro amigável, caso a transação seja recusada. */
  error_message?: string;
}
