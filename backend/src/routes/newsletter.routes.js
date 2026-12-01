const express = require('express');
const newsletterController = require('../controllers/newsletter.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const requireRole = require('../middlewares/role.middleware');

const router = express.Router();

router.post('/', newsletterController.subscribe);
router.post('/suscribir', newsletterController.subscribe);
router.post('/desuscribir', newsletterController.unsubscribe);
router.get('/', authMiddleware, requireRole('admin'), newsletterController.listAll);

module.exports = router;
