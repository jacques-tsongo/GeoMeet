const express = require('express');
const auth = require('../middleware/authMiddleware');
const { loginLimiter, registerLimiter } = require('../middleware/rateLimit');
const { register, login, logout } = require('../controllers/authController');

const router = express.Router();

router.post('/register', registerLimiter, register);
router.post('/login', loginLimiter, login);
router.post('/logout', auth, logout);

module.exports = router;
