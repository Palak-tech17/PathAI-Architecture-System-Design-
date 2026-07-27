const { Router } = require('express');
const { signup, login, me } = require('./auth.controller');
const { requireAuth } = require('../../middleware/auth');

const router = Router();

router.post('/signup', signup);
router.post('/login', login);
router.get('/me', requireAuth, me);

module.exports = router;
