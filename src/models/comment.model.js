'use strict';

const { query, getClient } = require('../config/database');

class CommentModel {
  async create({ postId, userId, content, parentId = null }) {
    const client = await getClient();
    try {
      await client.query('BEGIN');
      const result = await client.query(
        `INSERT INTO comments (post_id, user_id, content, parent_id)
         VALUES ($1, $2, $3, $4)
         RETURNING id, post_id, user_id, content, parent_id, created_at`,
        [postId, userId, content, parentId]
      );
      await client.query(
        `UPDATE posts SET comments_count = comments_count + 1 WHERE id = $1`,
        [postId]
      );
      await client.query('COMMIT');
      return result.rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async getByPost(postId, limit = 20, offset = 0) {
    const result = await query(
      `SELECT c.id, c.content, c.parent_id, c.likes_count, c.created_at,
              u.id AS user_id, u.username, u.avatar_url, u.is_verified
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.post_id = $1 AND c.parent_id IS NULL AND c.is_deleted = false
       ORDER BY c.created_at ASC LIMIT $2 OFFSET $3`,
      [postId, limit, offset]
    );
    return result.rows;
  }

  async getReplies(commentId) {
    const result = await query(
      `SELECT c.id, c.content, c.likes_count, c.created_at,
              u.id AS user_id, u.username, u.avatar_url
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.parent_id = $1 AND c.is_deleted = false
       ORDER BY c.created_at ASC`,
      [commentId]
    );
    return result.rows;
  }

  async delete(commentId, userId) {
    const client = await getClient();
    try {
      await client.query('BEGIN');
      const result = await client.query(
        `UPDATE comments SET is_deleted = true
         WHERE id = $1 AND user_id = $2 AND is_deleted = false
         RETURNING post_id`,
        [commentId, userId]
      );
      if (result.rowCount > 0) {
        await client.query(
          `UPDATE posts SET comments_count = GREATEST(0, comments_count - 1) WHERE id = $1`,
          [result.rows[0].post_id]
        );
      }
      await client.query('COMMIT');
      return result.rowCount > 0;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}

module.exports = new CommentModel();
