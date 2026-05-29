'use strict';

const router = require('express').Router();
const ctrl = require('../controllers/post.controller');
const commentCtrl = require('../controllers/comment.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { createPost, createComment } = require('../validations/post.validation');

router.post('/', authenticate, validate(createPost), ctrl.createPost);
router.get('/:postId', authenticate, ctrl.getPost);
router.delete('/:postId', authenticate, ctrl.deletePost);
router.post('/:postId/like', authenticate, ctrl.likePost);
router.delete('/:postId/like', authenticate, ctrl.unlikePost);
router.get('/:postId/comments', authenticate, commentCtrl.getComments);
router.post('/:postId/comments', authenticate, validate(createComment), commentCtrl.addComment);

module.exports = router;
