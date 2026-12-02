const productoService = require('../services/producto.service');
const { sendSuccess } = require('../utils/apiResponse');

const productoController = {
  async listAll(req, res, next) {
    try {
      const productos = await productoService.listAll(req.query);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Productos obtenidos exitosamente.',
        data: productos,
      });
    } catch (err) {
      return next(err);
    }
  },

  async getBySku(req, res, next) {
    try {
      const producto = await productoService.getBySku(req.params.sku);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Producto obtenido por SKU exitosamente.',
        data: producto,
      });
    } catch (err) {
      return next(err);
    }
  },

  async getBySlug(req, res, next) {
    try {
      const producto = await productoService.getBySlug(req.params.slug);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Producto obtenido por slug exitosamente.',
        data: producto,
      });
    } catch (err) {
      return next(err);
    }
  },

  async getOne(req, res, next) {
    try {
      const producto = await productoService.getByIdentifier(req.params.identificador);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Producto obtenido exitosamente.',
        data: producto,
      });
    } catch (err) {
      return next(err);
    }
  },

  async create(req, res, next) {
    try {
      const producto = await productoService.create(req.body);
      return sendSuccess(res, {
        statusCode: 201,
        message: 'Producto creado exitosamente.',
        data: producto,
      });
    } catch (err) {
      return next(err);
    }
  },

  async update(req, res, next) {
    try {
      const producto = await productoService.update(req.params.sku, req.body);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Producto actualizado exitosamente.',
        data: producto,
      });
    } catch (err) {
      return next(err);
    }
  },

  async remove(req, res, next) {
    try {
      const result = await productoService.remove(req.params.sku);
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Producto eliminado exitosamente.',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },
};

module.exports = productoController;
