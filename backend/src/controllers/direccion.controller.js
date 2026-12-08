const direccionService = require('../services/direccion.service');
const { sendSuccess } = require('../utils/apiResponse');

const direccionController = {
  async listMine(req, res, next) {
    try {
      const direcciones = await direccionService.listByCliente(req.user.id_cliente);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Libreta de direcciones obtenida exitosamente.',
        data: direcciones,
      });
    } catch (err) {
      return next(err);
    }
  },

  async createMine(req, res, next) {
    try {
      const direccion = await direccionService.createForCliente(req.user.id_cliente, req.body);
      return sendSuccess(res, {
        statusCode: 201,
        message: 'Dirección guardada exitosamente en tu libreta.',
        data: direccion,
      });
    } catch (err) {
      return next(err);
    }
  },

  async updateMine(req, res, next) {
    try {
      const direccion = await direccionService.updateForCliente(
        req.user.id_cliente,
        req.params.idDireccion,
        req.body
      );
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Dirección actualizada exitosamente.',
        data: direccion,
      });
    } catch (err) {
      return next(err);
    }
  },

  async setPrincipalMine(req, res, next) {
    try {
      const direccion = await direccionService.setPrincipalForCliente(
        req.user.id_cliente,
        req.params.idDireccion
      );
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Dirección establecida como principal exitosamente.',
        data: direccion,
      });
    } catch (err) {
      return next(err);
    }
  },

  async removeMine(req, res, next) {
    try {
      const result = await direccionService.removeForCliente(
        req.user.id_cliente,
        req.params.idDireccion
      );
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Dirección eliminada de tu libreta.',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },
};

module.exports = direccionController;
