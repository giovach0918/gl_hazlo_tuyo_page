import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { ProductCard } from '../components';
import { PRODUCTS_DATA, CATEGORIES_DATA } from '../data/mockData';
import { useCart } from '../hooks/useCart';

export default function CategoryPage({ categorySlug: propCategorySlug, onAddToCart }) {
  const { categorySlug: paramCategorySlug } = useParams();
  const rawSlug = propCategorySlug || paramCategorySlug || '';
  const cleanSlug = rawSlug.replace(/^categoria-/, '').toLowerCase();

  const { addItem } = useCart();

  // Búsqueda estricta de la categoría por slug o id exacto (sin objeto sintético fallback)
  const currentCategory = CATEGORIES_DATA.find(
    (c) => (c.slug && c.slug.toLowerCase() === cleanSlug) || (c.id && c.id.toLowerCase() === cleanSlug)
  );

  const isNotFound = !currentCategory;

  // Filtrado estricto por categorySlug exacto
  const filteredProducts = isNotFound
    ? []
    : PRODUCTS_DATA.filter((p) => p.categorySlug?.toLowerCase() === cleanSlug);

  const handleAddToCart = (product) => {
    if (onAddToCart) {
      onAddToCart(product);
    } else {
      addItem(product, product.quantity || 1, true);
    }
  };

  const categoryLabel = isNotFound
    ? 'Categoría no encontrada'
    : currentCategory.name || currentCategory.title;

  return (
    <div className="container mx-auto px-4 py-8 lg:py-16">
      {/* Migas de Pan (Breadcrumbs) */}
      <nav
        aria-label="Migas de pan"
        className="mb-6 lg:mb-8 flex items-center flex-wrap gap-2 text-sm text-marca-gris font-medium"
      >
        <Link
          to="/"
          className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] hover:text-marca-primario transition-colors focus:outline-none focus:ring-2 focus:ring-marca-primario rounded px-1"
        >
          Inicio
        </Link>
        <span className="text-marca-gris/50" aria-hidden="true">
          /
        </span>
        <span className="text-marca-negro font-bold" aria-current="page">
          {categoryLabel}
        </span>
      </nav>

      {isNotFound ? (
        <section
          aria-labelledby="category-not-found-title"
          className="w-full max-w-2xl bg-white rounded-3xl shadow-xl shadow-marca-negro/5 border border-zinc-100 p-8 sm:p-12 md:p-14 text-center mx-auto my-8 flex flex-col items-center"
        >
          <div
            aria-hidden="true"
            className="w-20 h-20 mx-auto mb-6 rounded-full bg-marca-primario/10 border border-marca-primario/20 flex items-center justify-center text-marca-primario shadow-sm"
          >
            <svg width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>
          <span className="inline-flex items-center gap-2 bg-marca-primario/10 text-marca-primario border border-marca-primario/20 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-4">
            Categoría no disponible
          </span>
          <h1
            id="category-not-found-title"
            className="text-2xl sm:text-3xl md:text-4xl font-corporativa font-black text-marca-negro tracking-tight mb-2"
          >
            Categoría no encontrada
          </h1>
          <div
            aria-hidden="true"
            className="h-1 w-24 bg-gradient-to-r from-marca-primario to-indigo-400 rounded-full mx-auto mt-3 mb-6"
          />
          <p className="text-marca-gris text-base sm:text-lg mb-8 leading-relaxed max-w-md">
            La categoría solicitada no existe o no se encuentra disponible en este momento.
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-8 py-4 bg-marca-primario hover:bg-indigo-600 text-white font-corporativa font-black text-sm uppercase tracking-wider rounded-xl shadow-[0_4px_20px_rgba(46,47,220,0.4)] hover:shadow-[0_6px_25px_rgba(46,47,220,0.6)] hover:-translate-y-0.5 transition-all duration-200 active:scale-95 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
          >
            Explorar toda la tienda
          </Link>
        </section>
      ) : (
        <>
          <header className="mb-8 lg:mb-12 text-center max-w-3xl mx-auto">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-corporativa font-black text-marca-negro tracking-tight">
              {categoryLabel}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-marca-gris font-medium">
              {currentCategory.description || 'Tecnología y bienestar con envío gratis a todo Colombia.'}
            </p>
          </header>

          <section aria-label="Catálogo de productos de la categoría">
            {filteredProducts.length === 0 ? (
              <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl shadow-marca-negro/5 border border-zinc-100 p-8 sm:p-12 md:p-14 text-center mx-auto my-4 flex flex-col items-center">
                <span className="inline-flex items-center gap-2 bg-marca-primario/10 text-marca-primario border border-marca-primario/20 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-4">
                  Catálogo vacío
                </span>
                <h2 className="text-2xl sm:text-3xl font-corporativa font-black text-marca-negro tracking-tight mb-2">
                  No se encontraron productos en esta categoría
                </h2>
                <div
                  aria-hidden="true"
                  className="h-1 w-24 bg-gradient-to-r from-marca-primario to-indigo-400 rounded-full mx-auto mt-3 mb-6"
                />
                <p className="text-marca-gris text-base sm:text-lg mb-8 leading-relaxed max-w-md">
                  Actualmente no tenemos artículos disponibles en esta sección, pero puedes descubrir nuestras novedades en toda la tienda.
                </p>
                <Link
                  to="/"
                  className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-8 py-4 bg-marca-primario hover:bg-indigo-600 text-white font-corporativa font-black text-sm uppercase tracking-wider rounded-xl shadow-[0_4px_20px_rgba(46,47,220,0.4)] hover:shadow-[0_6px_25px_rgba(46,47,220,0.6)] hover:-translate-y-0.5 transition-all duration-200 active:scale-95 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
                >
                  Explorar toda la tienda
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onAddToCart={() => handleAddToCart(product)}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
