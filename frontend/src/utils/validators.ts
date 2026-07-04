/**
 * Utilitários de validação e máscara para campos de formulário comuns no
 * checkout brasileiro (CEP, CPF).
 */

/** Remove qualquer caractere não numérico de uma string. */
export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

/** Aplica máscara de CEP: "58000000" -> "58000-000". */
export function formatPostalCode(value: string): string {
  const digits = onlyDigits(value).slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

/** Valida se o CEP possui exatamente 8 dígitos numéricos. */
export function isValidPostalCode(value: string): boolean {
  return /^\d{8}$/.test(onlyDigits(value));
}

/** Aplica máscara de CPF: "12345678901" -> "123.456.789-01". */
export function formatCpf(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

/**
 * Valida um CPF usando o algoritmo oficial de dígitos verificadores.
 * Retorna false para sequências repetidas (ex: "00000000000").
 */
export function isValidCpf(value: string): boolean {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

  const digits = cpf.split('').map(Number);

  const calcCheckDigit = (sliceEnd: number): number => {
    let sum = 0;
    let multiplier = sliceEnd + 1;
    for (let i = 0; i < sliceEnd; i++) {
      sum += (digits[i] ?? 0) * multiplier;
      multiplier--;
    }
    const remainder = (sum * 10) % 11;
    return remainder === 10 ? 0 : remainder;
  };

  const firstCheck = calcCheckDigit(9);
  const secondCheck = calcCheckDigit(10);

  return firstCheck === digits[9] && secondCheck === digits[10];
}

/** Aplica máscara de telefone brasileiro: "11999998888" -> "(11) 99999-8888". */
export function formatPhone(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length <= 10) {
    return digits.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3').trim();
  }
  return digits.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3').trim();
}
