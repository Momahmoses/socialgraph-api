'use strict';

const UserModel = require('../models/user.model');
const { success, error, paginated } = require('../utils/response');

async function getProfile(req, res, next) {
  try {
    const { username } = req.params;
    const user = await UserModel.findByUsername(username);
    if (!user) return error(res, 'User not found.', 404);

    let isFollowing = false;
    if (req.user && req.user.id !== user.id) {
      isFollowing = await UserModel.isFollowing(req.user.id, user.id);
    }

    return success(res, { ...user, is_following: isFollowing });
  } catch (err) {
    next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const { full_name, bio, avatar_url, website } = req.body;
    const updated = await UserModel.update(req.user.id, { full_name, bio, avatar_url, website });
    return success(res, updated, 'Profile updated successfully.');
  } catch (err) {
    next(err);
  }
}

async function followUser(req, res, next) {
  try {
    const targetUser = await UserModel.findByUsername(req.params.username);
    if (!targetUser) return error(res, 'User not found.', 404);
    if (targetUser.id === req.user.id) return error(res, 'You cannot follow yourself.', 400);

    const alreadyFollowing = await UserModel.isFollowing(req.user.id, targetUser.id);
    if (alreadyFollowing) return error(res, 'You are already following this user.', 409);

    await UserModel.follow(req.user.id, targetUser.id);
    return success(res, {}, `You are now following @${targetUser.username}.`);
  } catch (err) {
    next(err);
  }
}

async function unfollowUser(req, res, next) {
  try {
    const targetUser = await UserModel.findByUsername(req.params.username);
    if (!targetUser) return error(res, 'User not found.', 404);

    await UserModel.unfollow(req.user.id, targetUser.id);
    return success(res, {}, `You have unfollowed @${targetUser.username}.`);
  } catch (err) {
    next(err);
  }
}

async function getFollowers(req, res, next) {
  try {
    const user = await UserModel.findByUsername(req.params.username);
    if (!user) return error(res, 'User not found.', 404);
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);
    const offset = (page - 1) * limit;
    const followers = await UserModel.getFollowers(user.id, limit, offset);
    return paginated(res, followers, { page, limit, total: user.followers_count });
  } catch (err) {
    next(err);
  }
}

async function getFollowing(req, res, next) {
  try {
    const user = await UserModel.findByUsername(req.params.username);
    if (!user) return error(res, 'User not found.', 404);
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);
    const offset = (page - 1) * limit;
    const following = await UserModel.getFollowing(user.id, limit, offset);
    return paginated(res, following, { page, limit, total: user.following_count });
  } catch (err) {
    next(err);
  }
}

async function searchUsers(req, res, next) {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 2) return error(res, 'Search query must be at least 2 characters.', 400);
    const users = await UserModel.searchUsers(q.trim());
    return success(res, users);
  } catch (err) {
    next(err);
  }
}

module.exports = { getProfile, updateProfile, followUser, unfollowUser, getFollowers, getFollowing, searchUsers };
