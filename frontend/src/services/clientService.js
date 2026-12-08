/**
 * Servicio Administrativo de Clientes, Suspensión de Cuentas, Roles y Desbloqueo (/api/clientes/*).
 * Exclusivo para usuarios con rol 'admin'.
 */

import { apiClient } from './apiClient';

export const clientService = {
  /**
   * Lista todos los usuarios registrados en el sistema (GET /api/clientes).
   * @returns {Promise<Array<Object>>}
   */
  async getAllClients() {
    const data = await apiClient('/clientes', {
      method: 'GET',
    });
    return Array.isArray(data) ? data : [];
  },

  /**
   * Suspende o reactiva una cuenta sin perder su historial de pedidos (PATCH /api/clientes/:id/estado).
   * @param {number|string} idCliente
   * @param {{ activo: boolean, motivo_suspension?: string|null }} payload
   * @returns {Promise<Object>}
   */
  async updateAccountStatus(idCliente, payload) {
    return apiClient(`/clientes/${encodeURIComponent(idCliente)}/estado`, {
      method: 'PATCH',
      body: payload,
    });
  },

  /**
   * Actualiza el rol operativo de una cuenta ('cliente' | 'despachador' | 'admin').
   * @param {number|string} idCliente
   * @param {{ rol: 'cliente' | 'despachador' | 'admin' }} payload
   * @returns {Promise<Object>}
   */
  async updateRole(idCliente, payload) {
    return apiClient(`/clientes/${encodeURIComponent(idCliente)}/rol`, {
      method: 'PATCH',
      body: payload,
    });
  },

  /**
   * Desbloquea manualmente una cuenta bloqueada por intentos fallidos de inicio de sesión.
   * @param {number|string} idCliente
   * @returns {Promise<Object>}
   */
  async unlockLogin(idCliente) {
    return apiClient(`/clientes/${encodeURIComponent(idCliente)}/desbloquear-login`, {
      method: 'PATCH',
    });
  },
};

export default clientService;
