/**
 * Tipos relacionados ao cálculo de frete (integração com Melhor Envio).
 */

/** Opção de frete retornada pela API de cálculo (uma por transportadora/serviço). */
export interface ShippingOption {
  /** Identificador do serviço na transportadora (ex: id do Melhor Envio). */
  id: number | string;
  /** Nome da transportadora, ex: "Correios". */
  company: string;
  /** Nome do serviço, ex: "PAC", "SEDEX". */
  service: string;
  /** Preço do frete em centavos. */
  price_cents: number;
  /** Prazo estimado de entrega, em dias úteis. */
  delivery_days: number;
  /** URL do ícone da transportadora, se disponível. */
  company_logo_url?: string;
  /** Mensagem de erro, caso este serviço específico não esteja disponível. */
  error?: string;
}

/** Payload enviado para a Edge Function de cálculo de frete. */
export interface CalculateShippingRequest {
  /** CEP de destino, somente dígitos. */
  destination_postal_code: string;
  /** Itens do carrinho, usados para somar peso e dimensões. */
  items: Array<{
    quantity: number;
    weight_grams: number;
    height_cm: number;
    width_cm: number;
    length_cm: number;
  }>;
}

/** Resposta da Edge Function de cálculo de frete. */
export interface CalculateShippingResponse {
  options: ShippingOption[];
}
