'use strict';

const router = require('express').Router();
const ctrl = require('../controllers/comment.controller');
const { authenticate } = require('../middleware/auth.middleware');

router.delete('/:commentId', authenticate, ctrl.deleteComment);

module.exports = router;
