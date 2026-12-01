const express = require('express');
const categoriaController = require('../controllers/categoria.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const requireRole = require('../middlewares/role.middleware');

const router = express.Router();

router.get('/', categoriaController.listAll);
router.get('/:identificador', categoriaController.getOne);
router.post('/', authMiddleware, requireRole('admin'), categoriaController.create);
router.put('/:id', authMiddleware, requireRole('admin'), categoriaController.update);
router.delete('/:id', authMiddleware, requireRole('admin'), categoriaController.remove);

module.exports = router;
