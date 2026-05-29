'use strict';

const PostModel = require('../models/post.model');
const UserModel = require('../models/user.model');
const { success, created, error, paginated } = require('../utils/response');

async function createPost(req, res, next) {
  try {
    const { caption, media_urls, media_type } = req.body;
    const post = await PostModel.create({
      userId: req.user.id,
      caption,
      mediaUrls: media_urls,
      mediaType: media_type,
    });
    return created(res, post, 'Post created successfully.');
  } catch (err) {
    next(err);
  }
}

async function getPost(req, res, next) {
  try {
    const post = await PostModel.findById(parseInt(req.params.postId), req.user?.id);
    if (!post) return error(res, 'Post not found.', 404);
    return success(res, post);
  } catch (err) {
    next(err);
  }
}

async function getUserPosts(req, res, next) {
  try {
    const user = await UserModel.findByUsername(req.params.username);
    if (!user) return error(res, 'User not found.', 404);
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 12, 30);
    const offset = (page - 1) * limit;
    const posts = await PostModel.getUserPosts(user.id, limit, offset);
    return paginated(res, posts, { page, limit, total: user.posts_count });
  } catch (err) {
    next(err);
  }
}

async function deletePost(req, res, next) {
  try {
    const deleted = await PostModel.softDelete(parseInt(req.params.postId), req.user.id);
    if (!deleted) return error(res, 'Post not found or unauthorized.', 404);
    return success(res, {}, 'Post deleted successfully.');
  } catch (err) {
    next(err);
  }
}

async function likePost(req, res, next) {
  try {
    const post = await PostModel.findById(parseInt(req.params.postId));
    if (!post) return error(res, 'Post not found.', 404);
    const liked = await PostModel.like(parseInt(req.params.postId), req.user.id);
    if (!liked) return error(res, 'You have already liked this post.', 409);
    return success(res, {}, 'Post liked.');
  } catch (err) {
    next(err);
  }
}

async function unlikePost(req, res, next) {
  try {
    await PostModel.unlike(parseInt(req.params.postId), req.user.id);
    return success(res, {}, 'Post unliked.');
  } catch (err) {
    next(err);
  }
}

module.exports = { createPost, getPost, getUserPosts, deletePost, likePost, unlikePost };
