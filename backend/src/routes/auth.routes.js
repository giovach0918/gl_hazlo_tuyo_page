const express = require('express');
const authController = require('../controllers/auth.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const { loginRateLimiter, registerRateLimiter } = require('../middlewares/rateLimit.middleware');

const router = express.Router();

// Rutas oficiales según orquestacion.md con protección anti-fuerza bruta por IP
router.post('/registro', registerRateLimiter, authController.register);
router.post('/login', loginRateLimiter, authController.login);
router.get('/perfil', authMiddleware, authController.me);

// Alias temporales de compatibilidad
router.post('/register', registerRateLimiter, authController.register);
router.get('/me', authMiddleware, authController.me);

module.exports = router;
