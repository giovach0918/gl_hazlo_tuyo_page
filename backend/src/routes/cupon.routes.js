const express = require('express');
const cuponController = require('../controllers/cupon.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const optionalAuthMiddleware = require('../middlewares/optionalAuth.middleware');
const requireRole = require('../middlewares/role.middleware');

const router = express.Router();

router.get('/activos', optionalAuthMiddleware, cuponController.listActive);
router.post('/validar', optionalAuthMiddleware, cuponController.validate);
router.get('/', authMiddleware, requireRole('admin'), cuponController.listAll);
router.post('/', authMiddleware, requireRole('admin'), cuponController.create);
router.put('/:id', authMiddleware, requireRole('admin'), cuponController.update);
router.delete('/:id', authMiddleware, requireRole('admin'), cuponController.remove);

module.exports = router;
