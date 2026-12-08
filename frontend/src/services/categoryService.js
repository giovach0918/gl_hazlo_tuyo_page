/**
 * Servicio para el consumo de Categorías (/api/categorias).
 * Mapea los campos en español de MySQL al formato esperado por los componentes React,
 * manteniendo mockData.js exclusivamente como fallback si el backend no está disponible.
 */

import { apiClient } from './apiClient';
import { CATEGORIES_DATA } from '../data/mockData';

/**
 * Determina si el error proviene de caída/indisponibilidad del backend.
 * @param {any} error
 * @returns {boolean}
 */
function isBackendUnavailable(error) {
  return !error || error.status === 0 || error.status >= 500;
}

/**
 * Adaptador oficial que transforma una categoría de MySQL/API (campos en español)
 * al contrato consumido por los componentes React.
 *
 * @param {Object} raw
 * @returns {Object|null}
 */
export function mapCategoryFromApi(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const slug = String(raw.slug || '').trim().toLowerCase();
  const name = raw.nombre_categoria ?? raw.name ?? raw.title ?? '';
  const idCategoria =
    raw.id_categoria !== undefined && raw.id_categoria !== null
      ? Number(raw.id_categoria)
      : null;
  const totalProductos =
    raw.total_productos !== undefined && raw.total_productos !== null
      ? Number(raw.total_productos)
      : Number(raw.totalProducts ?? 0);

  return {
    id: idCategoria !== null ? idCategoria : raw.id || `cat-${slug}`,
    id_categoria: idCategoria,
    slug,
    name,
    title: name,
    description: raw.descripcion ?? raw.description ?? '',
    image: raw.imagen ?? raw.image ?? '',
    href: raw.href || (slug ? `/categoria/${slug}` : '/'),
    ctaText: raw.ctaText || (name ? `Explorar ${name}` : 'Explorar'),
    totalProducts: totalProductos,
    total_productos: totalProductos,
  };
}

/**
 * Resuelve el flag useFallback tanto si el argumento es boolean u objeto de opciones.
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

export const categoryService = {
  mapCategoryFromApi,

  /**
   * Obtiene la lista completa de categorías desde GET /api/categorias.
   *
   * @param {boolean|{ useFallback?: boolean }} [options=true]
   * @returns {Promise<Array<Object>>}
   */
  async getCategories(options = true) {
    const useFallback = resolveUseFallback(options);

    try {
      const data = await apiClient('/categorias');
      const list = Array.isArray(data) ? data : data?.categorias || data?.categories || [];
      return list.map(mapCategoryFromApi).filter(Boolean);
    } catch (error) {
      if (useFallback && isBackendUnavailable(error)) {
        console.warn(
          '[categoryService.getCategories] Backend no disponible, usando CATEGORIES_DATA como fallback:',
          error.message
        );
        return CATEGORIES_DATA.map(mapCategoryFromApi).filter(Boolean);
      }
      throw error;
    }
  },

  /**
   * Obtiene el detalle de una categoría por slug (o identificador) desde GET /api/categorias/:slug.
   *
   * @param {string|number} slug
   * @param {boolean|{ useFallback?: boolean }} [options=true]
   * @returns {Promise<Object>}
   */
  async getCategoryBySlug(slug, options = true) {
    const cleanSlug = String(slug || '').trim().toLowerCase();
    const useFallback = resolveUseFallback(options);

    try {
      const data = await apiClient(`/categorias/${encodeURIComponent(cleanSlug)}`);
      return mapCategoryFromApi(data);
    } catch (error) {
      if (useFallback && isBackendUnavailable(error)) {
        console.warn(
          `[categoryService.getCategoryBySlug] Backend no disponible para "${cleanSlug}", usando fallback.`
        );
        const found = CATEGORIES_DATA.find(
          (c) =>
            c.slug?.toLowerCase() === cleanSlug ||
            String(c.id).toLowerCase() === cleanSlug
        );
        if (found) return mapCategoryFromApi(found);
      }
      throw error;
    }
  },

  /**
   * Alias de compatibilidad hacia atrás para consultar por ID o slug.
   *
   * @param {string|number} id
   * @param {boolean|{ useFallback?: boolean }} [options=true]
   * @returns {Promise<Object>}
   */
  async getCategoryById(id, options = true) {
    return this.getCategoryBySlug(id, options);
  },

  /**
   * Crea una nueva categoría (Admin: POST /api/categorias).
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  async createCategory(payload) {
    const data = await apiClient('/categorias', {
      method: 'POST',
      body: payload,
    });
    return mapCategoryFromApi(data);
  },

  /**
   * Actualiza una categoría por ID (Admin: PUT /api/categorias/:id).
   * @param {number|string} idCategoria
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  async updateCategory(idCategoria, payload) {
    const data = await apiClient(`/categorias/${encodeURIComponent(idCategoria)}`, {
      method: 'PUT',
      body: payload,
    });
    return mapCategoryFromApi(data);
  },

  /**
   * Elimina una categoría sin productos asociados (Admin: DELETE /api/categorias/:id).
   * @param {number|string} idCategoria
   * @returns {Promise<Object>}
   */
  async deleteCategory(idCategoria) {
    return apiClient(`/categorias/${encodeURIComponent(idCategoria)}`, {
      method: 'DELETE',
    });
  },
};

export default categoryService;
