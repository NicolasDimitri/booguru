import { Link } from 'react-router-dom';
import { useCatalogProducts } from '@hooks/useCatalogProducts';
import { ProductGrid } from '@components/product/ProductGrid';
import { Button } from '@components/ui';
import './Home.css';

/**
 * Página inicial da loja: seção hero com a proposta da marca, destaques
 * de produtos recentes e chamadas para as categorias principais.
 */
export function Home() {
  const { products, isLoading } = useCatalogProducts();
  const featuredProducts = products.slice(0, 8);

  return (
    <div className="home">
      <section className="home__hero">
        <div className="container home__hero-inner">
          <span className="home__hero-eyebrow">feito à mão, com fio e carinho</span>
          <h1 className="home__hero-title">
            amiguinhos de crochê
            <br />
            pra chamar de seu
          </h1>
          <p className="home__hero-subtitle">
            Cada amigurumi da Booguru é tricotado ponto a ponto, em Campina Grande, com muito carinho e
            atenção aos detalhes. Encontre o seu companheiro de crochê favorito.
          </p>
          <div className="home__hero-actions">
            <Link to="/catalogo">
              <Button size="lg">Ver catálogo completo</Button>
            </Link>
            <Link to="/catalogo?categoria=sob-encomenda">
              <Button size="lg" variant="outline">
                Encomendar peça personalizada
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="home__section container">
        <div className="home__section-header">
          <h2>Novidades da semana</h2>
          <Link to="/catalogo" className="home__see-all">
            Ver todos →
          </Link>
        </div>
        <ProductGrid products={featuredProducts} isLoading={isLoading} />
      </section>

      <section className="home__categories container">
        <h2>Explore por categoria</h2>
        <div className="home__categories-grid">
          <Link to="/catalogo?categoria=animais" className="home__category-card home__category-card--terracotta">
            <span className="home__category-emoji">🐰</span>
            <span>Animais</span>
          </Link>
          <Link to="/catalogo?categoria=personagens" className="home__category-card home__category-card--mustard">
            <span className="home__category-emoji">🧸</span>
            <span>Personagens</span>
          </Link>
          <Link to="/catalogo?categoria=chaveiros" className="home__category-card home__category-card--rose">
            <span className="home__category-emoji">🔑</span>
            <span>Chaveiros</span>
          </Link>
          <Link to="/catalogo?categoria=sob-encomenda" className="home__category-card home__category-card--teal">
            <span className="home__category-emoji">✨</span>
            <span>Sob encomenda</span>
          </Link>
        </div>
      </section>

      <section className="home__banner container">
        <div className="home__banner-card">
          <h2>Tem uma ideia em mente?</h2>
          <p>Fazemos amigurumis personalizados sob encomenda. Conta pra gente pelo chat o que você imaginou!</p>
          <Link to="/catalogo?categoria=sob-encomenda">
            <Button variant="secondary" size="lg">
              Quero uma peça personalizada
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
