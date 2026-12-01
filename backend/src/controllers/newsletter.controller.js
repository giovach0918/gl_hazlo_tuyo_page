const newsletterService = require('../services/newsletter.service');
const { sendSuccess } = require('../utils/apiResponse');

const newsletterController = {
  async subscribe(req, res, next) {
    try {
      const result = await newsletterService.subscribe(req.body);
      return sendSuccess(res, {
        statusCode: result.created ? 201 : 200,
        message: result.message,
        data: result.suscriptor,
      });
    } catch (err) {
      return next(err);
    }
  },

  async unsubscribe(req, res, next) {
    try {
      const suscriptor = await newsletterService.unsubscribe(req.body);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Suscripción cancelada exitosamente.',
        data: suscriptor,
      });
    } catch (err) {
      return next(err);
    }
  },

  async listAll(req, res, next) {
    try {
      const suscriptores = await newsletterService.listAll();
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Suscriptores obtenidos exitosamente.',
        data: suscriptores,
      });
    } catch (err) {
      return next(err);
    }
  },
};

module.exports = newsletterController;
