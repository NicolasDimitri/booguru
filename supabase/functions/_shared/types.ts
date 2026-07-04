/**
 * Tipos compartilhados entre as Edge Functions do Supabase (Deno runtime).
 * Mantidos separados dos tipos do frontend pois as Edge Functions rodam em
 * um runtime diferente (Deno, não Node/bundler).
 */

/** Endereço de origem fixo da loja, usado em todo cálculo de frete. */
export interface StoreOrigin {
  postal_code: string;
  street: string;
  number: string;
  neighborhood: string;
  city: string;
  state: string;
}

/**
 * Endereço de origem da Booguru, conforme informado pelo proprietário da
 * loja. Usado como ponto de partida em todos os cálculos de frete via
 * Melhor Envio.
 */
export const STORE_ORIGIN: StoreOrigin = {
  postal_code: '58407-270', // Rua Pedro da Costa Agra, José Pinheiro, Campina Grande - PB
  street: 'Rua Pedro da Costa Agra',
  number: '296',
  neighborhood: 'José Pinheiro',
  city: 'Campina Grande',
  state: 'PB',
};

export interface ShippingItem {
  quantity: number;
  weight_grams: number;
  height_cm: number;
  width_cm: number;
  length_cm: number;
}

export interface ShippingOption {
  id: number | string;
  company: string;
  service: string;
  price_cents: number;
  delivery_days: number;
  company_logo_url?: string;
  error?: string;
}
