'use strict';

const PostModel = require('../models/post.model');
const { paginated } = require('../utils/response');

async function getFeed(req, res, next) {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);
    const offset = (page - 1) * limit;
    const posts = await PostModel.getFeed(req.user.id, limit, offset);
    return paginated(res, posts, { page, limit });
  } catch (err) {
    next(err);
  }
}

module.exports = { getFeed };
