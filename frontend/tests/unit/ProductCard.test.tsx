import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ProductCard } from '@components/product/ProductCard';
import type { CatalogProduct } from '@types/database';

const baseProduct: CatalogProduct = {
  id: '1',
  name: 'Coelhinho Bege',
  slug: 'coelhinho-bege',
  description: 'Um coelhinho fofo',
  short_description: 'Coelhinho de crochê',
  price_cents: 8990,
  compare_at_cents: null,
  stock_quantity: 5,
  is_active: true,
  allow_backorder: false,
  made_to_order: false,
  production_days: null,
  weight_grams: 150,
  height_cm: 20,
  width_cm: 10,
  length_cm: 8,
  category_id: 'cat-1',
  category_name: 'Animais',
  category_slug: 'animais',
  is_available_for_purchase: true,
  primary_image_path: null,
  average_rating: 4.5,
  review_count: 10,
  created_at: new Date().toISOString(),
};

function renderCard(product: CatalogProduct, index = 0) {
  return render(
    <MemoryRouter>
      <ProductCard product={product} index={index} />
    </MemoryRouter>
  );
}

describe('ProductCard', () => {
  it('exibe o nome e o preço formatado do produto disponível', () => {
    renderCard(baseProduct);

    expect(screen.getByText('Coelhinho Bege')).toBeInTheDocument();
    expect(screen.getByText('R$ 89,90')).toBeInTheDocument();
  });

  it('exibe a categoria do produto quando presente', () => {
    renderCard(baseProduct);

    expect(screen.getByText('Animais')).toBeInTheDocument();
  });

  it('exibe o selo "Esgotado" e a opção de aviso quando o produto não está disponível', () => {
    const soldOutProduct: CatalogProduct = {
      ...baseProduct,
      stock_quantity: 0,
      allow_backorder: false,
      is_available_for_purchase: false,
    };

    renderCard(soldOutProduct);

    expect(screen.getByText('Esgotado')).toBeInTheDocument();
    expect(screen.getByText('Avise-me quando chegar')).toBeInTheDocument();
    expect(screen.queryByText('R$ 89,90')).not.toBeInTheDocument();
  });

  it('exibe o preço promocional riscado quando há desconto', () => {
    const discountedProduct: CatalogProduct = {
      ...baseProduct,
      price_cents: 7990,
      compare_at_cents: 9990,
    };

    renderCard(discountedProduct);

    expect(screen.getByText('R$ 79,90')).toBeInTheDocument();
    expect(screen.getByText('R$ 99,90')).toBeInTheDocument();
    expect(screen.getByText('Oferta')).toBeInTheDocument();
  });

  it('exibe o selo "Sob encomenda" quando aplicável e disponível', () => {
    const madeToOrderProduct: CatalogProduct = {
      ...baseProduct,
      made_to_order: true,
    };

    renderCard(madeToOrderProduct);

    expect(screen.getByText('Sob encomenda')).toBeInTheDocument();
  });

  it('não exibe a contagem de avaliações quando não há nenhuma', () => {
    const noReviewsProduct: CatalogProduct = {
      ...baseProduct,
      review_count: 0,
    };

    renderCard(noReviewsProduct);

    expect(screen.queryByText('4.5')).not.toBeInTheDocument();
  });
});
