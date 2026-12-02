/**
 * Servicio para el consumo de Productos (/api/productos).
 * Mapea los campos en español de MySQL al formato esperado por los componentes React,
 * manteniendo mockData.js exclusivamente como fallback si el backend no está disponible.
 */

import { apiClient } from './apiClient';
import { PRODUCTS_DATA } from '../data/mockData';

/**
 * Determina si el error proviene de caída/indisponibilidad del backend
 * (red o 5xx) y no de una respuesta de dominio válida como 404.
 * @param {any} error
 * @returns {boolean}
 */
function isBackendUnavailable(error) {
  return !error || error.status === 0 || error.status >= 500;
}

/**
 * Normaliza el campo variantes desde array o JSON string.
 * @param {any} rawVariants
 * @returns {string[]}
 */
function normalizeVariants(rawVariants) {
  if (Array.isArray(rawVariants)) {
    const cleaned = rawVariants.map((v) => String(v).trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned : ['Estándar'];
  }
  if (typeof rawVariants === 'string' && rawVariants.trim() !== '') {
    try {
      const parsed = JSON.parse(rawVariants);
      if (Array.isArray(parsed)) {
        const cleaned = parsed.map((v) => String(v).trim()).filter(Boolean);
        return cleaned.length > 0 ? cleaned : ['Estándar'];
      }
    } catch {
      return [rawVariants.trim()];
    }
  }
  return ['Estándar'];
}

/**
 * Adaptador oficial que transforma un producto de MySQL/API (campos en español)
 * al contrato consumido por los componentes React.
 *
 * @param {Object} raw
 * @returns {Object|null}
 */
export function mapProductFromApi(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const skuProducto = String(raw.sku_producto || raw.sku || raw.id || '')
    .trim()
    .toUpperCase();
  const slug = String(raw.slug || '').trim().toLowerCase();
  const variants = normalizeVariants(raw.variantes ?? raw.variants);

  const rawOriginalPrice =
    raw.precio_anterior !== undefined ? raw.precio_anterior : raw.originalPrice;
  const originalPrice =
    rawOriginalPrice !== null && rawOriginalPrice !== undefined && rawOriginalPrice !== ''
      ? Number(rawOriginalPrice)
      : null;

  const rawStock = raw.stock;
  const stock =
    rawStock !== null && rawStock !== undefined && rawStock !== '' ? Number(rawStock) : 0;

  return {
    id: skuProducto || raw.id || slug,
    sku_producto: skuProducto,
    slug,
    name: raw.nombre_producto ?? raw.name ?? '',
    description: raw.descripcion ?? raw.description ?? '',
    price: Number(raw.precio ?? raw.price ?? 0),
    originalPrice,
    image: raw.imagen ?? raw.image ?? '',
    category: raw.categoria_nombre ?? raw.nombre_categoria ?? raw.category ?? '',
    categorySlug: String(raw.categoria_slug ?? raw.categorySlug ?? '').trim().toLowerCase(),
    id_categoria:
      raw.id_categoria !== undefined && raw.id_categoria !== null
        ? Number(raw.id_categoria)
        : null,
    variant: raw.variant || variants[0] || 'Estándar',
    variants,
    detailsUrl: raw.detailsUrl || (slug ? `/producto/${slug}` : '/'),
    isFeatured: Boolean(raw.destacado ?? raw.isFeatured ?? false),
    stock,
  };
}

/**
 * Normaliza la lista de fallback desde mockData para garantizar `sku_producto` y `stock`.
 * @returns {Array<Object>}
 */
function getNormalizedFallbackProducts() {
  return PRODUCTS_DATA.map((item) =>
    mapProductFromApi({
      ...item,
      sku_producto: item.sku_producto || String(item.id || '').toUpperCase(),
      stock: item.stock ?? 15,
    })
  );
}

/**
 * Resuelve el flag useFallback tanto si el segundo argumento es boolean u objeto de opciones.
 * @param {boolean|{ useFallback?: boolean }} [optionsOrFlag=true]
 * @returns {boolean}
 */
function resolveUseFallback(optionsOrFlag = true) {
  if (typeof optionsOrFlag === 'boolean') return optionsOrFlag;
  if (optionsOrFlag && typeof optionsOrFlag === 'object' && 'useFallback' in optionsOrFlag) {
    return Boolean(optionsOrFlag.useFallback);
  }
  return true;
}

export const productService = {
  mapProductFromApi,

  /**
   * Obtiene el catálogo de productos desde GET /api/productos.
   * Acepta filtros tanto en español (`categoria`, `destacado`, `busqueda`)
   * como en inglés (`category`, `featured`, `search`) por compatibilidad con hooks existentes.
   *
   * @param {Object} [filters={}]
   * @param {string} [filters.categoria]
   * @param {string} [filters.category]
   * @param {boolean} [filters.destacado]
   * @param {boolean} [filters.featured]
   * @param {string} [filters.busqueda]
   * @param {string} [filters.search]
   * @param {boolean} [filters.useFallback=true]
   * @returns {Promise<Array<Object>>}
   */
  async getProducts({
    categoria,
    category,
    destacado,
    featured,
    busqueda,
    search,
    useFallback = true,
  } = {}) {
    const resolvedCategory = categoria ?? category;
    const resolvedFeatured = destacado !== undefined ? destacado : featured;
    const resolvedSearch = busqueda ?? search;

    const params = new URLSearchParams();
    if (resolvedCategory) params.append('categoria', String(resolvedCategory).trim());
    if (resolvedFeatured !== undefined && resolvedFeatured !== null && resolvedFeatured !== '') {
      params.append('destacado', String(Boolean(resolvedFeatured)));
    }
    if (resolvedSearch) params.append('busqueda', String(resolvedSearch).trim());

    const queryString = params.toString();
    const endpoint = queryString ? `/productos?${queryString}` : '/productos';

    try {
      const data = await apiClient(endpoint);
      const list = Array.isArray(data) ? data : data?.productos || data?.products || [];
      return list.map(mapProductFromApi).filter(Boolean);
    } catch (error) {
      if (useFallback && isBackendUnavailable(error)) {
        console.warn(
          '[productService.getProducts] Backend no disponible, usando mockData como fallback:',
          error.message
        );
        let fallback = getNormalizedFallbackProducts();

        if (resolvedCategory) {
          const cleanCat = String(resolvedCategory).trim().toLowerCase();
          fallback = fallback.filter(
            (p) =>
              p.categorySlug === cleanCat ||
              p.category.toLowerCase() === cleanCat
          );
        }
        if (resolvedFeatured !== undefined && resolvedFeatured !== null && resolvedFeatured !== '') {
          const wantFeatured = Boolean(resolvedFeatured);
          fallback = fallback.filter((p) => p.isFeatured === wantFeatured);
        }
        if (resolvedSearch) {
          const term = String(resolvedSearch).trim().toLowerCase();
          fallback = fallback.filter(
            (p) =>
              p.name.toLowerCase().includes(term) ||
              p.description.toLowerCase().includes(term) ||
              p.sku_producto.toLowerCase().includes(term)
          );
        }

        return fallback;
      }
      throw error;
    }
  },

  /**
   * Obtiene un producto estrictamente por slug (GET /api/productos/slug/:slug).
   *
   * @param {string} slug
   * @param {boolean|{ useFallback?: boolean }} [options=true]
   * @returns {Promise<Object>}
   */
  async getProductBySlug(slug, options = true) {
    const cleanSlug = String(slug || '').trim().toLowerCase();
    const useFallback = resolveUseFallback(options);

    try {
      const data = await apiClient(`/productos/slug/${encodeURIComponent(cleanSlug)}`);
      return mapProductFromApi(data);
    } catch (error) {
      if (useFallback && isBackendUnavailable(error)) {
        console.warn(
          `[productService.getProductBySlug] Backend no disponible para slug "${cleanSlug}", usando fallback.`
        );
        const found = getNormalizedFallbackProducts().find((p) => p.slug === cleanSlug);
        if (found) return found;
      }
      throw error;
    }
  },

  /**
   * Obtiene un producto estrictamente por SKU (GET /api/productos/sku/:sku).
   *
   * @param {string} sku
   * @param {boolean|{ useFallback?: boolean }} [options=true]
   * @returns {Promise<Object>}
   */
  async getProductBySku(sku, options = true) {
    const cleanSku = String(sku || '').trim().toUpperCase();
    const useFallback = resolveUseFallback(options);

    try {
      const data = await apiClient(`/productos/sku/${encodeURIComponent(cleanSku)}`);
      return mapProductFromApi(data);
    } catch (error) {
      if (useFallback && isBackendUnavailable(error)) {
        console.warn(
          `[productService.getProductBySku] Backend no disponible para SKU "${cleanSku}", usando fallback.`
        );
        const found = getNormalizedFallbackProducts().find(
          (p) => p.sku_producto === cleanSku
        );
        if (found) return found;
      }
      throw error;
    }
  },

  /**
   * Obtiene un producto por identificador compatible (SKU o slug) mediante GET /api/productos/:identificador.
   *
   * @param {string} identifier
   * @param {boolean|{ useFallback?: boolean }} [options=true]
   * @returns {Promise<Object>}
   */
  async getProductById(identifier, options = true) {
    const cleanId = String(identifier || '').trim();
    const useFallback = resolveUseFallback(options);

    try {
      const data = await apiClient(`/productos/${encodeURIComponent(cleanId)}`);
      return mapProductFromApi(data);
    } catch (error) {
      if (useFallback && isBackendUnavailable(error)) {
        const lower = cleanId.toLowerCase();
        const found = getNormalizedFallbackProducts().find(
          (p) =>
            p.slug === lower ||
            p.sku_producto.toLowerCase() === lower ||
            p.sku_producto.toLowerCase().replace(/^gl-/, '') === lower
        );
        if (found) return found;
      }
      throw error;
    }
  },

  /**
   * Crea un nuevo producto (Admin: POST /api/productos).
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  async createProduct(payload) {
    const data = await apiClient('/productos', {
      method: 'POST',
      body: payload,
    });
    return mapProductFromApi(data);
  },

  /**
   * Actualiza un producto existente por SKU (Admin: PUT /api/productos/:sku).
   * @param {string} sku
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  async updateProduct(sku, payload) {
    const cleanSku = String(sku || '').trim().toUpperCase();
    const data = await apiClient(`/productos/${encodeURIComponent(cleanSku)}`, {
      method: 'PUT',
      body: payload,
    });
    return mapProductFromApi(data);
  },

  /**
   * Elimina un producto por SKU (Admin: DELETE /api/productos/:sku).
   * @param {string} sku
   * @returns {Promise<{ sku_producto: string, eliminado: boolean }>}
   */
  async deleteProduct(sku) {
    const cleanSku = String(sku || '').trim().toUpperCase();
    return apiClient(`/productos/${encodeURIComponent(cleanSku)}`, {
      method: 'DELETE',
    });
  },
};

export default productService;
