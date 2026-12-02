const express = require('express');
const productoController = require('../controllers/producto.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const requireRole = require('../middlewares/role.middleware');

const router = express.Router();

router.get('/', productoController.listAll);
router.get('/sku/:sku', productoController.getBySku);
router.get('/slug/:slug', productoController.getBySlug);
router.get('/:identificador', productoController.getOne);
router.post('/', authMiddleware, requireRole('admin'), productoController.create);
router.put('/:sku', authMiddleware, requireRole('admin'), productoController.update);
router.delete('/:sku', authMiddleware, requireRole('admin'), productoController.remove);

module.exports = router;
