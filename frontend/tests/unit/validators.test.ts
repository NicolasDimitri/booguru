import { describe, it, expect } from 'vitest';
import {
  onlyDigits,
  formatPostalCode,
  isValidPostalCode,
  formatCpf,
  isValidCpf,
  formatPhone,
} from '@utils/validators';

describe('onlyDigits', () => {
  it('remove todos os caracteres não numéricos', () => {
    expect(onlyDigits('58.400-296')).toBe('58400296');
    expect(onlyDigits('(83) 99999-8888')).toBe('83999998888');
  });
});

describe('formatPostalCode', () => {
  it('aplica a máscara de CEP corretamente', () => {
    expect(formatPostalCode('58400296')).toBe('58400-296');
  });

  it('não quebra com entrada parcial', () => {
    expect(formatPostalCode('584')).toBe('584');
  });

  it('ignora dígitos excedentes além de 8', () => {
    expect(formatPostalCode('584002961234')).toBe('58400-296');
  });
});

describe('isValidPostalCode', () => {
  it('aceita CEP com 8 dígitos', () => {
    expect(isValidPostalCode('58400-296')).toBe(true);
  });

  it('rejeita CEP com menos de 8 dígitos', () => {
    expect(isValidPostalCode('5840-29')).toBe(false);
  });
});

describe('formatCpf', () => {
  it('aplica a máscara de CPF corretamente', () => {
    expect(formatCpf('12345678901')).toBe('123.456.789-01');
  });
});

describe('isValidCpf', () => {
  it('valida um CPF com dígitos verificadores corretos', () => {
    // CPF gerado para fins de teste, matematicamente válido.
    expect(isValidCpf('11144477735')).toBe(true);
  });

  it('rejeita CPF com sequência de dígitos repetidos', () => {
    expect(isValidCpf('00000000000')).toBe(false);
  });

  it('rejeita CPF com dígito verificador inválido', () => {
    expect(isValidCpf('11144477736')).toBe(false);
  });

  it('rejeita CPF com tamanho incorreto', () => {
    expect(isValidCpf('123456789')).toBe(false);
  });
});

describe('formatPhone', () => {
  it('formata telefone celular (11 dígitos) corretamente', () => {
    expect(formatPhone('83999998888')).toBe('(83) 99999-8888');
  });

  it('formata telefone fixo (10 dígitos) corretamente', () => {
    expect(formatPhone('8332218888')).toBe('(83) 3221-8888');
  });
});
