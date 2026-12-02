const express = require('express');
const authController = require('../controllers/auth.controller');
const authMiddleware = require('../middlewares/auth.middleware');

const router = express.Router();

// Rutas oficiales según orquestacion.md
router.post('/registro', authController.register);
router.post('/login', authController.login);
router.get('/perfil', authMiddleware, authController.me);

// Alias temporales de compatibilidad
router.post('/register', authController.register);
router.get('/me', authMiddleware, authController.me);

module.exports = router;
