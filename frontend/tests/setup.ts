import '@testing-library/jest-dom';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

/**
 * Setup global executado antes de cada arquivo de teste.
 * - Estende o `expect` com os matchers do jest-dom (toBeInTheDocument, etc).
 * - Limpa o DOM renderizado após cada teste para evitar vazamento entre testes.
 * - Mocka `window.matchMedia`, que não existe no jsdom mas é usado em alguns
 *   componentes responsivos.
 */

afterEach(() => {
  cleanup();
});

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});
