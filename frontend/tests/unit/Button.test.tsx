import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from '@components/ui/Button';

describe('Button', () => {
  it('renderiza o texto passado como children', () => {
    render(<Button>Comprar agora</Button>);
    expect(screen.getByRole('button', { name: 'Comprar agora' })).toBeInTheDocument();
  });

  it('chama onClick quando clicado', () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Clique aqui</Button>);

    fireEvent.click(screen.getByRole('button'));

    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('fica desabilitado e não chama onClick quando isLoading é true', () => {
    const handleClick = vi.fn();
    render(
      <Button isLoading onClick={handleClick}>
        Enviando
      </Button>
    );

    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');

    fireEvent.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('fica desabilitado quando a prop disabled é passada', () => {
    render(<Button disabled>Indisponível</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('aplica a classe da variante correta', () => {
    render(<Button variant="danger">Excluir</Button>);
    expect(screen.getByRole('button')).toHaveClass('btn--danger');
  });
});
