const clienteService = require('../services/cliente.service');
const pedidoService = require('../services/pedido.service');
const { sendSuccess } = require('../utils/apiResponse');

const clienteController = {
  async getProfile(req, res, next) {
    try {
      const perfil = await clienteService.getProfile(req.user.id_cliente);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Perfil del cliente obtenido exitosamente.',
        data: perfil,
      });
    } catch (err) {
      return next(err);
    }
  },

  async updateProfile(req, res, next) {
    try {
      const perfil = await clienteService.updateProfile(req.user.id_cliente, req.body);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Perfil actualizado exitosamente.',
        data: perfil,
      });
    } catch (err) {
      return next(err);
    }
  },

  async changePassword(req, res, next) {
    try {
      const result = await clienteService.changePassword(req.user.id_cliente, req.body);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Contraseña actualizada exitosamente.',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },

  async getMyOrders(req, res, next) {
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

  async listAll(req, res, next) {
    try {
      const clientes = await clienteService.listAll();
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Listado de clientes obtenido exitosamente.',
        data: clientes,
      });
    } catch (err) {
      return next(err);
    }
  },

  async updateAccountStatus(req, res, next) {
    try {
      const updated = await clienteService.updateAccountStatus(
        req.params.id,
        req.body,
        req.user
      );
      const accion = updated.activo ? 'reactivada' : 'suspendida';
      return sendSuccess(res, {
        statusCode: 200,
        message: `Cuenta de ${updated.correo} ${accion} exitosamente (historial preservado).`,
        data: updated,
      });
    } catch (err) {
      return next(err);
    }
  },

  async updateRole(req, res, next) {
    try {
      const updated = await clienteService.updateRole(req.params.id, req.body, req.user);
      return sendSuccess(res, {
        statusCode: 200,
        message: `Rol de ${updated.correo} actualizado a "${updated.rol}".`,
        data: updated,
      });
    } catch (err) {
      return next(err);
    }
  },

  async unlockLogin(req, res, next) {
    try {
      const updated = await clienteService.unlockLogin(req.params.id);
      return sendSuccess(res, {
        statusCode: 200,
        message: `Bloqueo temporal de inicio de sesión restablecido para ${updated.correo}.`,
        data: updated,
      });
    } catch (err) {
      return next(err);
    }
  },
};

module.exports = clienteController;
