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
};

export default couponService;
