/**
 * Servicio para la Libreta Multi-Dirección del Cliente (/api/clientes/direcciones/*).
 * Permite gestionar ubicaciones etiquetadas como 'Casa', 'Oficina' u 'Otro' con dirección principal.
 */

import { apiClient } from './apiClient';

export const addressService = {
  /**
   * Obtiene todas las direcciones guardadas del cliente autenticado.
   * @returns {Promise<Array<Object>>}
   */
  async getMyAddresses() {
    const data = await apiClient('/clientes/direcciones', {
      method: 'GET',
    });
    return Array.isArray(data) ? data : [];
  },

  /**
   * Guarda una nueva dirección en la libreta del cliente.
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  async createAddress(payload) {
    return apiClient('/clientes/direcciones', {
      method: 'POST',
      body: payload,
    });
  },

  /**
   * Actualiza una dirección existente por su ID.
   * @param {number|string} idDireccion
   * @param {Object} payload
   * @returns {Promise<Object>}
   */
  async updateAddress(idDireccion, payload) {
    return apiClient(`/clientes/direcciones/${encodeURIComponent(idDireccion)}`, {
      method: 'PUT',
      body: payload,
    });
  },

  /**
   * Marca una dirección guardada como principal.
   * @param {number|string} idDireccion
   * @returns {Promise<Object>}
   */
  async setPrincipalAddress(idDireccion) {
    return apiClient(`/clientes/direcciones/${encodeURIComponent(idDireccion)}/principal`, {
      method: 'PATCH',
    });
  },

  /**
   * Elimina una dirección guardada por su ID.
   * @param {number|string} idDireccion
   * @returns {Promise<{ id_direccion: number, eliminada: boolean }>}
   */
  async deleteAddress(idDireccion) {
    return apiClient(`/clientes/direcciones/${encodeURIComponent(idDireccion)}`, {
      method: 'DELETE',
    });
  },
};

export default addressService;
