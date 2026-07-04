import { describe, it, expect } from 'vitest';
import { addressSchema, signUpSchema, creditCardSchema } from '@utils/schemas';

describe('addressSchema', () => {
  const validAddress = {
    label: 'Casa',
    recipient_name: 'Maria da Silva',
    postal_code: '58400-296',
    street: 'Rua Pedro da Costa Agra',
    number: '296',
    neighborhood: 'José Pinheiro',
    city: 'Campina Grande',
    state: 'PB',
  };

  it('aceita um endereço válido', () => {
    const result = addressSchema.safeParse(validAddress);
    expect(result.success).toBe(true);
  });

  it('rejeita CEP inválido', () => {
    const result = addressSchema.safeParse({ ...validAddress, postal_code: '123' });
    expect(result.success).toBe(false);
  });

  it('rejeita UF com mais de 2 caracteres', () => {
    const result = addressSchema.safeParse({ ...validAddress, state: 'Paraiba' });
    expect(result.success).toBe(false);
  });

  it('aceita complemento ausente (campo opcional)', () => {
    const result = addressSchema.safeParse(validAddress);
    expect(result.success).toBe(true);
  });
});

describe('signUpSchema', () => {
  const validSignUp = {
    fullName: 'João Pereira',
    email: 'joao@exemplo.com',
    password: 'senha123',
    confirmPassword: 'senha123',
  };

  it('aceita dados de cadastro válidos', () => {
    expect(signUpSchema.safeParse(validSignUp).success).toBe(true);
  });

  it('rejeita quando as senhas não coincidem', () => {
    const result = signUpSchema.safeParse({ ...validSignUp, confirmPassword: 'outrasenha' });
    expect(result.success).toBe(false);
  });

  it('rejeita e-mail inválido', () => {
    const result = signUpSchema.safeParse({ ...validSignUp, email: 'nao-e-um-email' });
    expect(result.success).toBe(false);
  });

  it('rejeita senha com menos de 6 caracteres', () => {
    const result = signUpSchema.safeParse({ ...validSignUp, password: '123', confirmPassword: '123' });
    expect(result.success).toBe(false);
  });
});

describe('creditCardSchema', () => {
  const validCard = {
    holder_name: 'JOAO PEREIRA',
    number: '4111111111111111',
    exp_month: '12',
    exp_year: '2030',
    security_code: '123',
    holder_tax_id: '11144477735',
    installments: 1,
  };

  it('aceita dados de cartão válidos', () => {
    expect(creditCardSchema.safeParse(validCard).success).toBe(true);
  });

  it('rejeita mês de expiração inválido', () => {
    const result = creditCardSchema.safeParse({ ...validCard, exp_month: '13' });
    expect(result.success).toBe(false);
  });

  it('rejeita CPF inválido', () => {
    const result = creditCardSchema.safeParse({ ...validCard, holder_tax_id: '00000000000' });
    expect(result.success).toBe(false);
  });

  it('rejeita número de cartão com letras', () => {
    const result = creditCardSchema.safeParse({ ...validCard, number: '4111abcd11111111' });
    expect(result.success).toBe(false);
  });
});
