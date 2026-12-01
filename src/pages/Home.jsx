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
  CATEGORIES_DATA,
  PRODUCTS_DATA,
  TESTIMONIALS_DATA,
} from '../data/mockData';
import { useCart } from '../hooks/useCart';

export default function Home({ onAddToCart }) {
  const { addItem } = useCart();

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

      {/* Carrusel de Categorías */}
      <CategoryCarousel
        title="Explora por Categorías"
        subtitle="Soluciones diseñadas para tu descanso, tonificación e hidratación activa."
        categories={CATEGORIES_DATA}
      />

      {/* Carrusel de Productos Destacados */}
      <ProductCarousel
        title="Productos Destacados"
        subtitle="Los artículos favoritos de nuestros clientes con garantía oficial y pago contra entrega."
        products={PRODUCTS_DATA}
        onAddToCart={handleAddToCart}
      />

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
