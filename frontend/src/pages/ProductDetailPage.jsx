import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ProductGallery, VariantSelector } from '../components';
import { productService } from '../services/productService';
import { useCart } from '../hooks/useCart';

export default function ProductDetailPage({ productSlug: propProductSlug, onAddToCart }) {
  const { productSlug: paramProductSlug } = useParams();
  const rawParam = propProductSlug || paramProductSlug || '';
  const searchKey = rawParam.replace(/^producto-/, '').trim();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const { addItem } = useCart();

  // Consultar producto real en backend (GET /api/productos/slug/:slug o /sku/:sku)
  useEffect(() => {
    let isMounted = true;

    const loadProduct = async () => {
      if (!searchKey) {
        if (isMounted) {
          setProduct(null);
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setAdded(false);

      try {
        let fetched = null;
        const looksLikeSku = /^gl-/i.test(searchKey);

        if (looksLikeSku) {
          try {
            fetched = await productService.getProductBySku(searchKey);
          } catch {
            fetched = await productService.getProductBySlug(searchKey);
          }
        } else {
          try {
            fetched = await productService.getProductBySlug(searchKey);
          } catch {
            fetched = await productService.getProductBySku(searchKey);
          }
        }

        if (isMounted) {
          setProduct(fetched || null);
          if (fetched) {
            setSelectedVariant(fetched.variants?.[0] || fetched.variant || 'Estándar');
            setQuantity(1);
          }
        }
      } catch {
        if (isMounted) {
          setProduct(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadProduct();

    return () => {
      isMounted = false;
    };
  }, [searchKey]);

  const handleAdd = () => {
    if (!product) return;
    const productToAdd = {
      ...product,
      variant: selectedVariant || product.variants?.[0] || 'Estándar',
      quantity,
    };
    if (onAddToCart) {
      onAddToCart(productToAdd);
    } else {
      addItem(productToAdd, quantity, true);
    }
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-16 text-center space-y-3">
        <p className="text-lg font-bold text-marca-negro">Cargando producto...</p>
        <p className="text-sm text-marca-gris">Consultando detalles y disponibilidad en tiempo real.</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container mx-auto px-4 py-12 lg:py-20 flex justify-center">
        <section
          aria-labelledby="product-not-found-title"
          className="w-full max-w-2xl bg-white rounded-3xl shadow-xl shadow-marca-negro/5 border border-zinc-100 p-8 sm:p-12 md:p-14 text-center flex flex-col items-center"
        >
          <div
            aria-hidden="true"
            className="w-20 h-20 mx-auto mb-6 rounded-full bg-marca-primario/10 border border-marca-primario/20 flex items-center justify-center text-marca-primario shadow-sm"
          >
            <svg width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>
          <span className="inline-flex items-center gap-2 bg-marca-primario/10 text-marca-primario border border-marca-primario/20 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-4">
            Producto no disponible
          </span>
          <h1
            id="product-not-found-title"
            className="text-2xl sm:text-3xl md:text-4xl font-corporativa font-black text-marca-negro tracking-tight mb-2"
          >
            Producto no encontrado
          </h1>
          <div
            aria-hidden="true"
            className="h-1 w-24 bg-gradient-to-r from-marca-primario to-indigo-400 rounded-full mx-auto mt-3 mb-6"
          />
          <p className="text-marca-gris text-base sm:text-lg mb-8 leading-relaxed max-w-md">
            El producto que buscas no existe o ya no se encuentra disponible en nuestro inventario.
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-8 py-4 bg-marca-primario hover:bg-indigo-600 text-white font-corporativa font-black text-sm uppercase tracking-wider rounded-xl shadow-[0_4px_20px_rgba(46,47,220,0.4)] hover:shadow-[0_6px_25px_rgba(46,47,220,0.6)] hover:-translate-y-0.5 transition-all duration-200 active:scale-95 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
          >
            Volver al catálogo
          </Link>
        </section>
      </div>
    );
  }

  const outOfStock = typeof product.stock === 'number' && product.stock <= 0;

  return (
    <div className="container mx-auto px-4 py-8 lg:py-16">
      {/* Migas de Pan (Breadcrumbs) */}
      <nav
        aria-label="Migas de pan"
        className="mb-6 lg:mb-8 flex items-center flex-wrap gap-2 text-sm text-marca-gris font-medium"
      >
        <Link
          to="/"
          className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-1 hover:text-marca-primario transition-colors rounded focus:outline-none focus:ring-2 focus:ring-marca-primario"
        >
          Inicio
        </Link>
        <span className="text-marca-gris/50" aria-hidden="true">/</span>
        <Link
          to={`/categoria/${product.categorySlug}`}
          className="inline-flex items-center min-h-[48px] min-w-[48px] px-1 hover:text-marca-primario transition-colors rounded focus:outline-none focus:ring-2 focus:ring-marca-primario"
        >
          {product.category}
        </Link>
        <span className="text-marca-gris/50" aria-hidden="true">/</span>
        <span className="text-marca-negro font-bold truncate max-w-[200px] sm:max-w-md" aria-current="page">
          {product.name}
        </span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-start">
        {/* Galería Principal (width=600, height=600, loading=eager) */}
        <ProductGallery
          image={product.image}
          images={product.images}
          name={product.name}
          badge="Envío Gratis"
        />

        {/* Información y Compra */}
        <div className="flex flex-col gap-6">
          <div className="border-b border-marca-gris/20 pb-6 flex flex-col gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-xs font-bold text-marca-primario uppercase tracking-wider bg-marca-primario/10 px-3 py-1 rounded-md w-fit">
                {product.category}
              </span>
              {typeof product.stock === 'number' && (
                <span
                  className={`text-xs font-bold px-3 py-1 rounded-md ${
                    outOfStock
                      ? 'bg-red-50 text-red-700'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {outOfStock ? 'Agotado' : `Disponible (${product.stock} uds)`}
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl font-corporativa font-black text-marca-negro tracking-tight leading-tight">
              {product.name}
            </h1>

            {/* Calificación 5 Estrellas */}
            <div className="flex items-center gap-3 mt-1">
              <div
                className="flex items-center gap-1 text-amber-400"
                aria-label="Calificación de 5 estrellas"
              >
                {[...Array(5)].map((_, i) => (
                  <svg
                    aria-hidden="true"
                    key={i}
                    width="20"
                    height="20"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                    className="w-5 h-5 text-amber-400"
                  >
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <span className="text-sm font-semibold text-marca-gris underline decoration-marca-gris/30 underline-offset-4">
                4.9 (128 reseñas)
              </span>
            </div>

            {/* Precio */}
            <div className="mt-2 flex items-center gap-3">
              <span className="text-3xl sm:text-4xl font-black text-marca-primario">
                ${product.price?.toLocaleString('es-CO')} COP
              </span>
              {product.originalPrice && (
                <span className="text-lg text-marca-gris/60 line-through">
                  ${product.originalPrice?.toLocaleString('es-CO')}
                </span>
              )}
            </div>
          </div>

          <p className="text-marca-gris leading-relaxed font-medium">
            {product.description || 'Producto original con garantía oficial de GL Hazlo Tuyo.'}
          </p>

          {/* Selector Atómico de Variantes */}
          <VariantSelector
            variants={product.variants}
            selectedVariant={selectedVariant}
            onSelect={setSelectedVariant}
            label="Variante / Color:"
          />

          {/* Selector de Cantidad y Botón de compra */}
          <div className="flex flex-col sm:flex-row gap-4 pt-2">
            <div className="flex items-center border-2 border-marca-gris/20 rounded-xl bg-white overflow-hidden sm:w-1/3 shadow-sm h-14">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={outOfStock}
                className="px-4 text-marca-gris hover:bg-marca-crema hover:text-marca-negro disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-marca-primario transition-colors h-full min-h-[48px] min-w-[48px] flex-1 text-2xl font-medium leading-none flex items-center justify-center"
                aria-label="Disminuir cantidad"
              >
                -
              </button>
              <span className="w-16 text-center font-bold text-marca-negro text-lg" aria-live="polite">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() =>
                  setQuantity((q) =>
                    typeof product.stock === 'number' && product.stock > 0
                      ? Math.min(product.stock, q + 1)
                      : q + 1
                  )
                }
                disabled={outOfStock}
                className="px-4 text-marca-gris hover:bg-marca-crema hover:text-marca-negro disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-marca-primario transition-colors h-full min-h-[48px] min-w-[48px] flex-1 text-2xl font-medium leading-none flex items-center justify-center"
                aria-label="Aumentar cantidad"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              disabled={outOfStock}
              className="flex-1 bg-marca-primario hover:bg-indigo-600 disabled:opacity-50 text-white font-corporativa font-black py-3 px-8 rounded-xl shadow-[0_4px_20px_rgba(46,47,220,0.4)] hover:shadow-[0_6px_25px_rgba(46,47,220,0.6)] transition-all active:scale-[0.98] uppercase tracking-wide min-h-[48px] min-w-[48px] text-base sm:text-lg h-14 flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-marca-primario"
            >
              {outOfStock ? (
                'Agotado'
              ) : added ? (
                <>
                  <svg aria-hidden="true" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  ¡Añadido!
                </>
              ) : (
                <>
                  <svg aria-hidden="true" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <circle cx="9" cy="21" r="1" />
                    <circle cx="20" cy="21" r="1" />
                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                  </svg>
                  Añadir al Carrito
                </>
              )}
            </button>
          </div>

          {/* Sellos de garantía y confianza */}
          <div className="flex flex-col sm:flex-row flex-wrap gap-y-4 gap-x-6 pt-4 border-t border-marca-gris/15 text-sm font-semibold text-marca-gris justify-between">
            <div className="flex items-center gap-2.5">
              <svg
                aria-hidden="true"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-emerald-600 shrink-0 w-5 h-5"
              >
                <rect x="1" y="3" width="15" height="13" />
                <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                <circle cx="5.5" cy="18.5" r="2.5" />
                <circle cx="18.5" cy="18.5" r="2.5" />
              </svg>
              <span>Envío Gratis a todo Colombia</span>
            </div>

            <div className="flex items-center gap-2.5">
              <svg
                aria-hidden="true"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-marca-primario shrink-0 w-5 h-5"
              >
                <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                <line x1="1" y1="10" x2="23" y2="10" />
              </svg>
              <span>Pago Contra Entrega disponible</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
