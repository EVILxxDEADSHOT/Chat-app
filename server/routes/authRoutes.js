const express = require('express');
const router = express.Router();
const { signup, login, resetPassword } = require('../controllers/authController');
const { validateSignup, validateLogin } = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimiter');

router.post('/signup', authLimiter, validateSignup, signup);
router.post('/login', authLimiter, validateLogin, login);
router.post('/reset-password', authLimiter, resetPassword);

module.exports = router;
