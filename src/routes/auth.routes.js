'use strict';

const router = require('express').Router();
const { register, login, refreshToken, logout } = require('../controllers/auth.controller');
const { validate } = require('../middleware/validate.middleware');
const { authenticate } = require('../middleware/auth.middleware');
const { register: registerSchema, login: loginSchema, refreshToken: refreshSchema } = require('../validations/auth.validation');

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/refresh-token', validate(refreshSchema), refreshToken);
router.post('/logout', authenticate, logout);

module.exports = router;
