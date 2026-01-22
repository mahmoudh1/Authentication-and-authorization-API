const express = require('express');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');
const { authValidation } = require('../middleware/validator');
const { authLimiter, registrationLimiter, refreshTokenLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.post('/register', registrationLimiter, authValidation.register, authController.register);

router.post('/login', authLimiter, authValidation.login, authController.login);

router.post('/refresh-token', refreshTokenLimiter, authValidation.refreshToken, authController.refreshToken);

router.post('/logout', authenticate, authController.logout);

router.get('/me', authenticate, authController.me);

module.exports = router;
