const express = require('express');
const pedidoController = require('../controllers/pedido.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const optionalAuthMiddleware = require('../middlewares/optionalAuth.middleware');
const requireRole = require('../middlewares/role.middleware');

const router = express.Router();

// Rutas específicas antes de parámetros dinámicos (:id)
router.get('/rastreo/:codigoGuia', pedidoController.trackByGuia);
router.get('/mis-pedidos', authMiddleware, pedidoController.listMyOrders);

// Creación transaccional (soporta tanto invitado como cliente autenticado con JWT)
router.post('/', optionalAuthMiddleware, pedidoController.create);

// Listado global y actualización logística de estado (admin y despachador)
router.get('/', authMiddleware, requireRole('admin', 'despachador'), pedidoController.listAll);
router.patch(
  '/:id/estado',
  authMiddleware,
  requireRole('admin', 'despachador'),
  pedidoController.updateStatus
);

// Detalle individual de pedido (propietario, admin o despachador)
router.get('/:id', authMiddleware, pedidoController.getById);

module.exports = router;
