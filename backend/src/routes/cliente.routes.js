const express = require('express');
const clienteController = require('../controllers/cliente.controller');
const direccionController = require('../controllers/direccion.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const requireRole = require('../middlewares/role.middleware');

const router = express.Router();

// Perfil y seguridad de la cuenta propia
router.get('/perfil', authMiddleware, clienteController.getProfile);
router.put('/perfil', authMiddleware, clienteController.updateProfile);
router.put('/password', authMiddleware, clienteController.changePassword);
router.get('/mis-pedidos', authMiddleware, clienteController.getMyOrders);

// Libreta multi-dirección del cliente autenticado (Casa / Oficina / Otro)
router.get('/direcciones', authMiddleware, direccionController.listMine);
router.post('/direcciones', authMiddleware, direccionController.createMine);
router.put('/direcciones/:idDireccion', authMiddleware, direccionController.updateMine);
router.patch(
  '/direcciones/:idDireccion/principal',
  authMiddleware,
  direccionController.setPrincipalMine
);
router.delete('/direcciones/:idDireccion', authMiddleware, direccionController.removeMine);

// Gestión administrativa de cuentas, suspensión sin pérdida de historial, roles y desbloqueo
router.get('/', authMiddleware, requireRole('admin'), clienteController.listAll);
router.patch('/:id/estado', authMiddleware, requireRole('admin'), clienteController.updateAccountStatus);
router.patch('/:id/rol', authMiddleware, requireRole('admin'), clienteController.updateRole);
router.patch('/:id/desbloquear-login', authMiddleware, requireRole('admin'), clienteController.unlockLogin);

module.exports = router;
