/**
 * Utilitários de formatação monetária.
 *
 * Todos os preços são armazenados e manipulados em CENTAVOS (inteiros) em
 * todo o sistema, para evitar problemas de arredondamento com ponto
 * flutuante. A conversão para Reais só acontece na exibição final.
 */

/**
 * Formata um valor em centavos para o formato monetário brasileiro.
 * @example formatCentsToBRL(8990) // "R$ 89,90"
 */
export function formatCentsToBRL(cents: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(cents / 100);
}

/** Converte um valor em Reais (ex: digitado em um form) para centavos inteiros. */
export function brlToCents(value: number): number {
  return Math.round(value * 100);
}

/** Converte centavos para Reais (número decimal), útil para preencher inputs. */
export function centsToBrl(cents: number): number {
  return cents / 100;
}
