const pedidoService = require('../services/pedido.service');
const { sendSuccess } = require('../utils/apiResponse');

const pedidoController = {
  async create(req, res, next) {
    try {
      const pedido = await pedidoService.createOrder(req.body, req.user || null);
      return sendSuccess(res, {
        statusCode: 201,
        message: `Pedido registrado exitosamente con guía ${pedido.codigo_guia}.`,
        data: pedido,
      });
    } catch (err) {
      return next(err);
    }
  },

  async trackByGuia(req, res, next) {
    try {
      const tracking = await pedidoService.trackByGuia(req.params.codigoGuia);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Información de rastreo obtenida exitosamente.',
        data: tracking,
      });
    } catch (err) {
      return next(err);
    }
  },

  async listMyOrders(req, res, next) {
    try {
      const pedidos = await pedidoService.listByCliente(req.user.id_cliente);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Historial de pedidos obtenido exitosamente.',
        data: pedidos,
      });
    } catch (err) {
      return next(err);
    }
  },

  async getById(req, res, next) {
    try {
      const pedido = await pedidoService.getById(req.params.id, req.user);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Detalle del pedido obtenido exitosamente.',
        data: pedido,
      });
    } catch (err) {
      return next(err);
    }
  },

  async listAll(req, res, next) {
    try {
      const pedidos = await pedidoService.listAll(req.query);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Listado general de pedidos obtenido exitosamente.',
        data: pedidos,
      });
    } catch (err) {
      return next(err);
    }
  },

  async updateStatus(req, res, next) {
    try {
      const pedido = await pedidoService.updateStatus(req.params.id, req.body, req.user || null);
      return sendSuccess(res, {
        statusCode: 200,
        message: `Estado del pedido actualizado a "${pedido.estado}".`,
        data: pedido,
      });
    } catch (err) {
      return next(err);
    }
  },
};

module.exports = pedidoController;
