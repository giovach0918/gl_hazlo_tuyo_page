/**
 * Servicio para el consumo y validación de Cupones (/api/cupones/*).
 * El encabezado Authorization: Bearer se inyecta automáticamente si el usuario está autenticado.
 */

import { apiClient } from './apiClient';

export const couponService = {
  /**
   * Obtiene los cupones activos vigentes (GET /api/cupones/activos).
   * Invitados reciben solo `solo_registrados = false`; autenticados reciben todos los vigentes.
   *
   * @returns {Promise<Array<Object>>}
   */
  async getActiveCoupons() {
    const data = await apiClient('/cupones/activos', {
      method: 'GET',
    });
    return Array.isArray(data) ? data : [];
  },

  /**
   * Valida un código de cupón frente al subtotal o los ítems del carrito (POST /api/cupones/validar).
   *
   * @param {{ codigo: string, subtotal?: number, items?: Array<{ sku_producto: string, cantidad: number }> }} payload
   * @returns {Promise<Object>}
   */
  async validateCoupon({ codigo, subtotal, items } = {}) {
    const body = {
      codigo: String(codigo || '').trim().toUpperCase(),
    };

    if (subtotal !== undefined && subtotal !== null && subtotal !== '') {
      body.subtotal = Number(subtotal);
    }
    if (Array.isArray(items) && items.length > 0) {
      body.items = items;
    }

    return apiClient('/cupones/validar', {
      method: 'POST',
      body,
    });
  },

  /**
   * Lista todos los cupones del sistema incluyendo métricas de uso (Admin: GET /api/cupones).
   * @returns {Promise<Array<Object>>}
   */
  async getAllCoupons() {
    const data = await apiClient('/cupones', {
      method: 'GET',
    });
    return Array.isArray(data) ? data : [];
  },

  /**
   * Crea un nuevo cupón promocional (Admin: POST /api/cupones).
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  async createCoupon(payload) {
    return apiClient('/cupones', {
      method: 'POST',
      body: payload,
    });
  },

  /**
   * Actualiza un cupón existente por ID (Admin: PUT /api/cupones/:id).
   * @param {number|string} idCupon
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  async updateCoupon(idCupon, payload) {
    return apiClient(`/cupones/${encodeURIComponent(idCupon)}`, {
      method: 'PUT',
      body: payload,
    });
  },

  /**
   * Elimina un cupón por ID (Admin: DELETE /api/cupones/:id).
   * @param {number|string} idCupon
   * @returns {Promise<Object>}
   */
  async deleteCoupon(idCupon) {
    return apiClient(`/cupones/${encodeURIComponent(idCupon)}`, {
      method: 'DELETE',
    });
  },
};

export default couponService;
