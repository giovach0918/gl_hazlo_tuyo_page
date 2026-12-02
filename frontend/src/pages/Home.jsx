import React from 'react';
import {
  HeroBanner,
  CategoryCarousel,
  ProductCarousel,
  VideoSection,
  TestimonialsSection,
} from '../components';
import {
  HERO_DATA,
  TESTIMONIALS_DATA,
} from '../data/mockData';
import { useCart } from '../hooks/useCart';
import { useCategories } from '../hooks/useCategories';
import { useProducts } from '../hooks/useProducts';

export default function Home({ onAddToCart }) {
  const { addItem } = useCart();
  const { categories, loading: categoriesLoading } = useCategories();
  const { products, loading: productsLoading } = useProducts({ destacado: true });

  const handleAddToCart = onAddToCart || ((product) => {
    addItem(product, product.quantity || 1, true);
  });

  return (
    <>
      {/* Banner Hero Principal */}
      <HeroBanner
        badge={HERO_DATA.badge}
        title={HERO_DATA.title}
        description={HERO_DATA.description}
        ctaText={HERO_DATA.ctaText}
        ctaHref={HERO_DATA.ctaHref}
        bgImage={HERO_DATA.bgImage}
      />

      {/* Carrusel de Categorías (conectado a GET /api/categorias vía useCategories) */}
      {categoriesLoading && categories.length === 0 ? (
        <section
          aria-label="Cargando categorías"
          className="container mx-auto px-4 py-12 sm:py-16 text-center"
        >
          <p className="text-marca-gris font-semibold">Cargando categorías...</p>
        </section>
      ) : (
        <CategoryCarousel
          title="Explora por Categorías"
          subtitle="Soluciones diseñadas para tu descanso, tonificación e hidratación activa."
          categories={categories}
        />
      )}

      {/* Carrusel de Productos Destacados (conectado a GET /api/productos?destacado=true vía useProducts) */}
      {productsLoading && products.length === 0 ? (
        <section
          id="catalogo"
          aria-label="Cargando productos destacados"
          className="container mx-auto px-4 py-12 sm:py-16 text-center"
        >
          <p className="text-marca-gris font-semibold">Cargando productos destacados...</p>
        </section>
      ) : (
        <ProductCarousel
          title="Productos Destacados"
          subtitle="Los artículos favoritos de nuestros clientes con garantía oficial y pago contra entrega."
          products={products}
          onAddToCart={handleAddToCart}
        />
      )}

      {/* Video Demostrativo */}
      <VideoSection />

      {/* Testimonios de Clientes */}
      <TestimonialsSection
        title="Lo que dicen nuestros clientes"
        subtitle="Únete a miles de colombianos que ya mejoraron su bienestar."
        testimonials={TESTIMONIALS_DATA}
      />
    </>
  );
}
