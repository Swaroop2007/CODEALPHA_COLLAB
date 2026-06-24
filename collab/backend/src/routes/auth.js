const express = require('express');
const router = express.Router();
const auth = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');

router.post('/register', auth.register);
router.post('/login', auth.login);
router.post('/refresh', auth.refreshTokens);
router.post('/logout', auth.logout);
router.get('/me', authenticate, auth.getMe);

module.exports = router;
