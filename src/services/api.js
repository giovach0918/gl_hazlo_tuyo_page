/**
 * @deprecated Este módulo está deprecado.
 * El estándar oficial de servicios para GL Hazlo Tuyo está modularizado en:
 * - `apiClient.js` (cliente HTTP base centralizado)
 * - `productService.js` (servicio de productos con fallback controlado)
 * - `categoryService.js` (servicio de categorías con fallback controlado)
 *
 * Se mantiene este archivo por compatibilidad delegando directamente en los servicios oficiales.
 */

import { productService } from './productService';
import { categoryService } from './categoryService';

export const api = {
  // 1. Obtener todos los productos (con filtros opcionales)
  getProducts(params = {}) {
    return productService.getProducts(params);
  },

  // 2. Obtener un producto por su slug o ID
  getProductBySlug(slug) {
    return productService.getProductBySlug(slug);
  },

  // 3. Obtener todas las categorías
  getCategories() {
    return categoryService.getCategories();
  },
};

export default api;
