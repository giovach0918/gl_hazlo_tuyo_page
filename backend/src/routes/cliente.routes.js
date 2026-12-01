const express = require('express');
const clienteController = require('../controllers/cliente.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const requireRole = require('../middlewares/role.middleware');

const router = express.Router();

router.get('/perfil', authMiddleware, clienteController.getProfile);
router.put('/perfil', authMiddleware, clienteController.updateProfile);
router.put('/password', authMiddleware, clienteController.changePassword);
router.get('/mis-pedidos', authMiddleware, clienteController.getMyOrders);
router.get('/', authMiddleware, requireRole('admin'), clienteController.listAll);

module.exports = router;
