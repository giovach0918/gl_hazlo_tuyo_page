import { useState, useEffect, useCallback } from 'react';
import { productService } from '../services/productService';

/**
 * Custom Hook para consultar y sincronizar productos desde la API (/api/productos).
 * Acepta filtros tanto en español (`categoria`, `destacado`, `busqueda`)
 * como en inglés (`category`, `featured`, `search`).
 *
 * @param {Object} [options={}]
 * @param {string} [options.categoria] - Filtrar por slug o ID de categoría
 * @param {string} [options.category] - Alias de `categoria`
 * @param {boolean} [options.destacado] - Filtrar solo productos destacados
 * @param {boolean} [options.featured] - Alias de `destacado`
 * @param {string} [options.busqueda] - Filtrar por texto de búsqueda
 * @param {string} [options.search] - Alias de `busqueda`
 * @param {boolean} [options.autoFetch=true] - Ejecutar la consulta automáticamente al montar
 * @returns {{
 *   products: Array<Object>,
 *   loading: boolean,
 *   error: string|null,
 *   refetch: () => Promise<void>
 * }}
 */
export const useProducts = ({
  categoria,
  category,
  destacado,
  featured,
  busqueda,
  search,
  autoFetch = true,
} = {}) => {
  const resolvedCategory = categoria ?? category;
  const resolvedFeatured = destacado !== undefined ? destacado : featured;
  const resolvedSearch = busqueda ?? search;

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(autoFetch);
  const [error, setError] = useState(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await productService.getProducts({
        categoria: resolvedCategory,
        destacado: resolvedFeatured,
        busqueda: resolvedSearch,
      });
      setProducts(data);
    } catch (err) {
      console.error('[useProducts] Error al cargar productos:', err);
      setError(err.message || 'Error al cargar los productos');
    } finally {
      setLoading(false);
    }
  }, [resolvedCategory, resolvedFeatured, resolvedSearch]);

  useEffect(() => {
    if (autoFetch) {
      fetchProducts();
    }
  }, [fetchProducts, autoFetch]);

  return {
    products,
    loading,
    error,
    refetch: fetchProducts,
  };
};

export default useProducts;
