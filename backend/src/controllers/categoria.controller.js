const categoriaService = require('../services/categoria.service');
const { sendSuccess } = require('../utils/apiResponse');

const categoriaController = {
  async listAll(req, res, next) {
    try {
      const categorias = await categoriaService.listAll();
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Categorías obtenidas exitosamente.',
        data: categorias,
      });
    } catch (err) {
      return next(err);
    }
  },

  async getOne(req, res, next) {
    try {
      const categoria = await categoriaService.getByIdentifier(req.params.identificador);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Categoría obtenida exitosamente.',
        data: categoria,
      });
    } catch (err) {
      return next(err);
    }
  },

  async create(req, res, next) {
    try {
      const categoria = await categoriaService.create(req.body);
      return sendSuccess(res, {
        statusCode: 201,
        message: 'Categoría creada exitosamente.',
        data: categoria,
      });
    } catch (err) {
      return next(err);
    }
  },

  async update(req, res, next) {
    try {
      const categoria = await categoriaService.update(req.params.id, req.body);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Categoría actualizada exitosamente.',
        data: categoria,
      });
    } catch (err) {
      return next(err);
    }
  },

  async remove(req, res, next) {
    try {
      const result = await categoriaService.remove(req.params.id);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Categoría eliminada exitosamente.',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },
};

module.exports = categoriaController;
