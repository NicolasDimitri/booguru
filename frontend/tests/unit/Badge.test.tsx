import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Badge } from '@components/ui/Badge';

describe('Badge', () => {
  it('renderiza o conteúdo passado', () => {
    render(<Badge>Esgotado</Badge>);
    expect(screen.getByText('Esgotado')).toBeInTheDocument();
  });

  it('aplica a classe de variante padrão (neutral) quando nenhuma é especificada', () => {
    render(<Badge>Padrão</Badge>);
    expect(screen.getByText('Padrão')).toHaveClass('badge--neutral');
  });

  it('aplica a classe de variante especificada', () => {
    render(<Badge variant="danger">Erro</Badge>);
    expect(screen.getByText('Erro')).toHaveClass('badge--danger');
  });
});
