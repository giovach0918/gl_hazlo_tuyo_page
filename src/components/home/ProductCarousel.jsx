import React from 'react';
import { ProductCard } from '../product/ProductCard';
import { useCarousel } from '../../hooks/useCarousel';
import { cn } from '../../utils/cn';

/**
 * ProductCarousel Component
 * Carrusel interactivo y responsive de productos destacados con auto-play y pausa inteligente.
 *
 * @param {Object} props
 * @param {string} [props.title] Título de la sección de productos.
 * @param {string} [props.subtitle] Subtítulo descriptivo.
 * @param {Array<Object>} props.products Lista de productos.
 * @param {(product: Object) => void} [props.onAddToCart] Callback al añadir al carrito.
 * @param {string} [props.className] Clases adicionales.
 */
export const ProductCarousel = ({
  title = 'Productos Destacados',
  subtitle = 'Los artículos favoritos de nuestros clientes con garantía oficial y pago contra entrega.',
  products = [],
  onAddToCart = () => {},
  className = '',
}) => {
  const { carouselRef, next, prev, handlers } = useCarousel({
    autoPlay: true,
    interval: 4000,
    gap: 24,
  });

  // Filtrar únicamente los productos destacados (isFeatured: true)
  const featuredProducts = React.useMemo(() => {
    const featured = products.filter((p) => p.isFeatured);
    return featured.length > 0 ? featured : products.slice(0, 5);
  }, [products]);

  return (
    <section
      id="catalogo"
      aria-labelledby="catalogo-title"
      className={cn('container mx-auto px-4 py-8 sm:py-12 lg:py-16 mb-12 sm:mb-16', className)}
    >
      {/* Encabezado */}
      <div className="text-center mb-8 sm:mb-12">
        <h2
          id="catalogo-title"
          className="text-2xl sm:text-3xl md:text-4xl font-corporativa font-black text-marca-negro mb-3"
        >
          {title}
        </h2>
        {subtitle && (
          <p className="text-marca-gris text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      {/* Contenedor Carrusel */}
      <div className="relative group">
        {/* Flecha Anterior */}
        <button
          type="button"
          onClick={prev}
          aria-label="Anterior producto"
          className={cn(
            'absolute top-1/2 -translate-y-1/2 z-10 bg-white/95 shadow-xl rounded-full p-3',
            'hover:bg-marca-primario hover:text-white transition-all hidden md:flex',
            'min-h-[48px] min-w-[48px] items-center justify-center -left-4',
            'focus:outline-none focus:ring-2 focus:ring-marca-primario active:scale-95 border border-marca-gris/15'
          )}
        >
          <svg aria-hidden="true" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        {/* Flecha Siguiente */}
        <button
          type="button"
          onClick={next}
          aria-label="Siguiente producto"
          className={cn(
            'absolute top-1/2 -translate-y-1/2 z-10 bg-white/95 shadow-xl rounded-full p-3',
            'hover:bg-marca-primario hover:text-white transition-all hidden md:flex',
            'min-h-[48px] min-w-[48px] items-center justify-center -right-4',
            'focus:outline-none focus:ring-2 focus:ring-marca-primario active:scale-95 border border-marca-gris/15'
          )}
        >
          <svg aria-hidden="true" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>

        {/* Lista de Tarjetas */}
        <ul
          ref={carouselRef}
          {...handlers}
          className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth gap-4 sm:gap-6 pb-6 px-1 hide-scrollbar"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {featuredProducts.map((product) => (
            <li
              key={product.id}
              className="flex-none w-[85%] sm:w-[46%] lg:w-[31%] snap-center"
            >
              <ProductCard product={product} onAddToCart={onAddToCart} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
