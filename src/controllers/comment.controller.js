'use strict';

const CommentModel = require('../models/comment.model');
const PostModel = require('../models/post.model');
const { success, created, error, paginated } = require('../utils/response');

async function addComment(req, res, next) {
  try {
    const post = await PostModel.findById(parseInt(req.params.postId));
    if (!post) return error(res, 'Post not found.', 404);
    const comment = await CommentModel.create({
      postId: parseInt(req.params.postId),
      userId: req.user.id,
      content: req.body.content,
      parentId: req.body.parent_id || null,
    });
    return created(res, comment, 'Comment added.');
  } catch (err) {
    next(err);
  }
}

async function getComments(req, res, next) {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);
    const offset = (page - 1) * limit;
    const comments = await CommentModel.getByPost(parseInt(req.params.postId), limit, offset);
    return paginated(res, comments, { page, limit });
  } catch (err) {
    next(err);
  }
}

async function deleteComment(req, res, next) {
  try {
    const deleted = await CommentModel.delete(parseInt(req.params.commentId), req.user.id);
    if (!deleted) return error(res, 'Comment not found or unauthorized.', 404);
    return success(res, {}, 'Comment deleted.');
  } catch (err) {
    next(err);
  }
}

module.exports = { addComment, getComments, deleteComment };
