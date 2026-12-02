/**
 * Servicio de Autenticación y Perfil de Cliente (/api/auth/* y /api/clientes/*).
 * Conecta directamente con el backend Express + MySQL2.
 */

import { apiClient } from './apiClient';

export const authService = {
  /**
   * Registra un nuevo cliente (POST /api/auth/registro).
   *
   * @param {{
   *   documento: string,
   *   nombres: string,
   *   apellidos: string,
   *   correo: string,
   *   password: string,
   *   telefono?: string,
   *   direccion?: string,
   *   acepta_novedades?: boolean
   * }} payload
   * @returns {Promise<{ token: string, cliente: Object }>}
   */
  async register(payload) {
    return apiClient('/auth/registro', {
      method: 'POST',
      body: payload,
      skipAuth: true,
      skipAuthCleanup: true,
    });
  },

  /**
   * Inicia sesión con correo y contraseña (POST /api/auth/login).
   *
   * @param {{ correo: string, password: string }} payload
   * @returns {Promise<{ token: string, cliente: Object }>}
   */
  async login(payload) {
    return apiClient('/auth/login', {
      method: 'POST',
      body: payload,
      skipAuth: true,
      skipAuthCleanup: true,
    });
  },

  /**
   * Obtiene el perfil actualizado del usuario autenticado (GET /api/auth/perfil),
   * incluyendo el estado real de `descuento_bienvenida_usado`.
   *
   * @returns {Promise<Object>}
   */
  async getProfile() {
    return apiClient('/auth/perfil', {
      method: 'GET',
    });
  },

  /**
   * Actualiza los datos personales del cliente autenticado (PUT /api/clientes/perfil).
   *
   * @param {{
   *   nombres?: string,
   *   apellidos?: string,
   *   telefono?: string|null,
   *   direccion?: string|null,
   *   acepta_novedades?: boolean
   * }} payload
   * @returns {Promise<Object>}
   */
  async updateProfile(payload) {
    return apiClient('/clientes/perfil', {
      method: 'PUT',
      body: payload,
    });
  },

  /**
   * Cambia la contraseña del cliente autenticado (PUT /api/clientes/password).
   *
   * @param {{ password_actual: string, password_nueva: string }} payload
   * @returns {Promise<{ actualizado: boolean, message: string }>}
   */
  async changePassword(payload) {
    const envelope = await apiClient('/clientes/password', {
      method: 'PUT',
      body: payload,
      rawEnvelope: true,
    });

    return {
      ...(envelope?.data || { actualizado: true }),
      message: envelope?.message || 'Contraseña actualizada exitosamente.',
    };
  },
};

export default authService;
