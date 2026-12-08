/**
 * Servicio para la suscripción al Newsletter (/api/newsletter/*).
 */

import { apiClient } from './apiClient';

export const newsletterService = {
  /**
   * Suscribe o reactiva un correo en el newsletter (POST /api/newsletter/suscribir).
   *
   * @param {string|{ correo: string }} correoOrPayload
   * @returns {Promise<{ ok: boolean, message: string, suscriptor: Object, correo?: string, activo?: boolean }>}
   */
  async subscribe(correoOrPayload) {
    const correo =
      typeof correoOrPayload === 'string'
        ? correoOrPayload.trim().toLowerCase()
        : String(correoOrPayload?.correo || '').trim().toLowerCase();

    const envelope = await apiClient('/newsletter/suscribir', {
      method: 'POST',
      body: { correo },
      skipAuth: true,
      rawEnvelope: true,
    });

    return {
      ok: Boolean(envelope?.ok ?? true),
      message: envelope?.message || 'Suscripción registrada exitosamente.',
      suscriptor: envelope?.data || null,
      ...(envelope?.data || {}),
    };
  },

  /**
   * Desactiva la suscripción de un correo (POST /api/newsletter/desuscribir).
   *
   * @param {string|{ correo: string }} correoOrPayload
   * @returns {Promise<Object>}
   */
  async unsubscribe(correoOrPayload) {
    const correo =
      typeof correoOrPayload === 'string'
        ? correoOrPayload.trim().toLowerCase()
        : String(correoOrPayload?.correo || '').trim().toLowerCase();

    return apiClient('/newsletter/desuscribir', {
      method: 'POST',
      body: { correo },
      skipAuth: true,
    });
  },

  /**
   * Lista todos los suscriptores registrados en el boletín (Admin: GET /api/newsletter).
   * @returns {Promise<Array<Object>>}
   */
  async getAllSubscribers() {
    const data = await apiClient('/newsletter', {
      method: 'GET',
    });
    return Array.isArray(data) ? data : [];
  },
};

export default newsletterService;
