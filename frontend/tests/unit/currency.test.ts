import { describe, it, expect } from 'vitest';
import { formatCentsToBRL, brlToCents, centsToBrl } from '@utils/currency';

describe('formatCentsToBRL', () => {
  it('formata centavos inteiros para o padrão monetário brasileiro', () => {
    expect(formatCentsToBRL(8990)).toBe('R$ 89,90');
  });

  it('formata zero corretamente', () => {
    expect(formatCentsToBRL(0)).toBe('R$ 0,00');
  });

  it('formata valores acima de mil com separador de milhar', () => {
    expect(formatCentsToBRL(150000)).toBe('R$ 1.500,00');
  });
});

describe('brlToCents', () => {
  it('converte um valor em reais para centavos inteiros', () => {
    expect(brlToCents(89.9)).toBe(8990);
  });

  it('arredonda corretamente valores com imprecisão de float', () => {
    expect(brlToCents(10.1)).toBe(1010);
  });
});

describe('centsToBrl', () => {
  it('converte centavos para reais (número decimal)', () => {
    expect(centsToBrl(8990)).toBe(89.9);
  });
});
