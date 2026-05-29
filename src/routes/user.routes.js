'use strict';

const router = require('express').Router();
const ctrl = require('../controllers/user.controller');
const postCtrl = require('../controllers/post.controller');
const { authenticate } = require('../middleware/auth.middleware');

router.get('/search', authenticate, ctrl.searchUsers);
router.get('/:username', authenticate, ctrl.getProfile);
router.patch('/me/profile', authenticate, ctrl.updateProfile);
router.post('/:username/follow', authenticate, ctrl.followUser);
router.delete('/:username/follow', authenticate, ctrl.unfollowUser);
router.get('/:username/followers', authenticate, ctrl.getFollowers);
router.get('/:username/following', authenticate, ctrl.getFollowing);
router.get('/:username/posts', authenticate, postCtrl.getUserPosts);

module.exports = router;
