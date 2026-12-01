const express = require('express');
const { testConnection } = require('../config/db');
const { sendSuccess } = require('../utils/apiResponse');

const authRoutes = require('./auth.routes');
const clienteRoutes = require('./cliente.routes');
const categoriaRoutes = require('./categoria.routes');
const productoRoutes = require('./producto.routes');
const cuponRoutes = require('./cupon.routes');
const pedidoRoutes = require('./pedido.routes');
const newsletterRoutes = require('./newsletter.routes');

const router = express.Router();

router.get('/health', async (req, res, next) => {
  try {
    await testConnection();
    return sendSuccess(res, {
      statusCode: 200,
      message: 'API GL Hazlo Tuyo operativa y conectada a MySQL.',
      data: {
        status: 'ok',
        database: 'connected',
        timestamp: new Date().toISOString(),
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.use('/auth', authRoutes);
router.use('/clientes', clienteRoutes);
router.use('/categorias', categoriaRoutes);
router.use('/productos', productoRoutes);
router.use('/cupones', cuponRoutes);
router.use('/pedidos', pedidoRoutes);
router.use('/newsletter', newsletterRoutes);

module.exports = router;
