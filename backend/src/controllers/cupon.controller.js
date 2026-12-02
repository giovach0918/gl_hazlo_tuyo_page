const cuponService = require('../services/cupon.service');
const { sendSuccess } = require('../utils/apiResponse');

const cuponController = {
  async listActive(req, res, next) {
    try {
      const cupones = await cuponService.listActive(req.user || null);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Cupones activos obtenidos exitosamente.',
        data: cupones,
      });
    } catch (err) {
      return next(err);
    }
  },

  async validate(req, res, next) {
    try {
      const result = await cuponService.validateCoupon(req.body, req.user || null);
      return sendSuccess(res, {
        statusCode: 200,
        message: result.nota,
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },

  async listAll(req, res, next) {
    try {
      const cupones = await cuponService.listAll();
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Cupones obtenidos exitosamente.',
        data: cupones,
      });
    } catch (err) {
      return next(err);
    }
  },

  async create(req, res, next) {
    try {
      const cupon = await cuponService.create(req.body);
      return sendSuccess(res, {
        statusCode: 201,
        message: 'Cupón creado exitosamente.',
        data: cupon,
      });
    } catch (err) {
      return next(err);
    }
  },

  async update(req, res, next) {
    try {
      const cupon = await cuponService.update(req.params.id, req.body);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Cupón actualizado exitosamente.',
        data: cupon,
      });
    } catch (err) {
      return next(err);
    }
  },

  async remove(req, res, next) {
    try {
      const result = await cuponService.remove(req.params.id);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Cupón eliminado exitosamente.',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },
};

module.exports = cuponController;
