const express = require('express');
const { AuthController, registerSchema, loginSchema, refreshTokenSchema, changePasswordSchema } = require('../controllers/AuthController');
const { authenticateUser } = require('../middleware/authenticateUser');
const { validate } = require('../middleware/validation');

const router = express.Router();

// Public routes
router.post('/register', validate(registerSchema), AuthController.register);
router.post('/login', validate(loginSchema), AuthController.login);
router.post('/refresh-token', validate(refreshTokenSchema), AuthController.refreshToken);
router.post('/forgot-password', AuthController.forgotPassword);

// Protected routes
router.use(authenticateUser);
router.get('/profile', AuthController.getProfile);
router.post('/change-password', validate(changePasswordSchema), AuthController.changePassword);
router.post('/logout', AuthController.logout);

module.exports = router;