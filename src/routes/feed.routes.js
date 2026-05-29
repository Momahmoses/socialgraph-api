'use strict';

const router = require('express').Router();
const { getFeed } = require('../controllers/feed.controller');
const { authenticate } = require('../middleware/auth.middleware');

router.get('/', authenticate, getFeed);

module.exports = router;
