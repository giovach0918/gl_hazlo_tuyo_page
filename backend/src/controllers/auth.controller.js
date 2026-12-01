const authService = require('../services/auth.service');
const { sendSuccess } = require('../utils/apiResponse');

const authController = {
  async register(req, res, next) {
    try {
      const result = await authService.register(req.body);
      return sendSuccess(res, {
        statusCode: 201,
        message: 'Cliente registrado exitosamente.',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },

  async login(req, res, next) {
    try {
      const result = await authService.login(req.body);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Inicio de sesión exitoso.',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },

  async me(req, res, next) {
    try {
      const cliente = await authService.getAuthenticatedUser(req.user.id_cliente);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Perfil autenticado obtenido exitosamente.',
        data: cliente,
      });
    } catch (err) {
      return next(err);
    }
  },
};

module.exports = authController;
