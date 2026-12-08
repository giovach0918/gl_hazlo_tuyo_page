/**
 * Servicio para la creación, historial y rastreo de Pedidos (/api/pedidos/*).
 */

import { apiClient } from './apiClient';

export const orderService = {
  /**
   * Crea un pedido transaccional en el servidor (POST /api/pedidos).
   * Funciona tanto para invitados (sin JWT) como para clientes autenticados (con Bearer JWT).
   *
   * @param {{
   *   items: Array<{ sku_producto: string, cantidad: number, variante?: string }>,
   *   codigo_cupon?: string|null,
   *   nombre_destinatario?: string,
   *   documento_destinatario?: string,
   *   telefono_contacto?: string,
   *   correo_contacto?: string,
   *   direccion_envio?: string
   * }} payload
   * @returns {Promise<Object>}
   */
  async createOrder(payload) {
    return apiClient('/pedidos', {
      method: 'POST',
      body: payload,
    });
  },

  /**
   * Obtiene el historial de pedidos del cliente autenticado (GET /api/pedidos/mis-pedidos).
   *
   * @returns {Promise<Array<Object>>}
   */
  async getMyOrders() {
    const data = await apiClient('/pedidos/mis-pedidos', {
      method: 'GET',
    });
    return Array.isArray(data) ? data : [];
  },

  /**
   * Consulta el estado logístico y línea de tiempo por código de guía (GET /api/pedidos/rastreo/:codigoGuia).
   *
   * @param {string} codigoGuia
   * @returns {Promise<Object>}
   */
  async trackOrder(codigoGuia) {
    const normalized = String(codigoGuia || '').trim().toUpperCase();
    return apiClient(`/pedidos/rastreo/${encodeURIComponent(normalized)}`, {
      method: 'GET',
      skipAuth: true,
    });
  },

  /**
   * Consulta el detalle de un pedido por ID (GET /api/pedidos/:id).
   *
   * @param {number|string} idPedido
   * @returns {Promise<Object>}
   */
  async getOrderById(idPedido) {
    return apiClient(`/pedidos/${encodeURIComponent(idPedido)}`, {
      method: 'GET',
    });
  },

  /**
   * Obtiene el listado global de pedidos con filtro opcional por estado (Admin o Despachador: GET /api/pedidos).
   *
   * @param {{ estado?: string }} [filters={}]
   * @returns {Promise<Array<Object>>}
   */
  async getAllOrders({ estado } = {}) {
    const params = new URLSearchParams();
    if (estado && String(estado).trim() !== '' && estado !== 'Todos') {
      params.append('estado', String(estado).trim());
    }
    const qs = params.toString();
    const endpoint = qs ? `/pedidos?${qs}` : '/pedidos';
    const data = await apiClient(endpoint, { method: 'GET' });
    return Array.isArray(data) ? data : [];
  },

  /**
   * Actualiza el estado logístico de un pedido (Admin o Despachador: PATCH /api/pedidos/:id/estado).
   *
   * @param {number|string} idPedido
   * @param {string} estado
   * @returns {Promise<Object>}
   */
  async updateOrderStatus(idPedido, estado) {
    return apiClient(`/pedidos/${encodeURIComponent(idPedido)}/estado`, {
      method: 'PATCH',
      body: { estado },
    });
  },
};

export default orderService;
