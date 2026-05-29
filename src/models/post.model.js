'use strict';

const { query, getClient } = require('../config/database');

class PostModel {
  async create({ userId, caption, mediaUrls, mediaType }) {
    const client = await getClient();
    try {
      await client.query('BEGIN');
      const postResult = await client.query(
        `INSERT INTO posts (user_id, caption, media_type)
         VALUES ($1, $2, $3) RETURNING *`,
        [userId, caption, mediaType]
      );
      const post = postResult.rows[0];

      if (mediaUrls && mediaUrls.length) {
        const mediaInserts = mediaUrls.map((url, i) =>
          client.query(
            `INSERT INTO post_media (post_id, media_url, display_order) VALUES ($1, $2, $3)`,
            [post.id, url, i]
          )
        );
        await Promise.all(mediaInserts);
      }

      await client.query(
        `UPDATE users SET posts_count = posts_count + 1 WHERE id = $1`,
        [userId]
      );
      await client.query('COMMIT');
      return post;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async findById(postId, requestingUserId = null) {
    const result = await query(
      `SELECT p.*, u.username, u.full_name, u.avatar_url, u.is_verified,
              ARRAY_AGG(pm.media_url ORDER BY pm.display_order) FILTER (WHERE pm.media_url IS NOT NULL) AS media_urls,
              ${requestingUserId ? `EXISTS(SELECT 1 FROM likes WHERE post_id = p.id AND user_id = $2)` : 'false'} AS is_liked_by_me
       FROM posts p
       JOIN users u ON p.user_id = u.id
       LEFT JOIN post_media pm ON p.id = pm.post_id
       WHERE p.id = $1 AND p.is_deleted = false
       GROUP BY p.id, u.username, u.full_name, u.avatar_url, u.is_verified`,
      requestingUserId ? [postId, requestingUserId] : [postId]
    );
    return result.rows[0] || null;
  }

  async getUserPosts(userId, limit = 12, offset = 0) {
    const result = await query(
      `SELECT p.id, p.caption, p.likes_count, p.comments_count, p.created_at,
              ARRAY_AGG(pm.media_url ORDER BY pm.display_order) FILTER (WHERE pm.media_url IS NOT NULL) AS media_urls
       FROM posts p
       LEFT JOIN post_media pm ON p.id = pm.post_id
       WHERE p.user_id = $1 AND p.is_deleted = false
       GROUP BY p.id ORDER BY p.created_at DESC LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );
    return result.rows;
  }

  async like(postId, userId) {
    const client = await getClient();
    try {
      await client.query('BEGIN');
      const inserted = await client.query(
        `INSERT INTO likes (post_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [postId, userId]
      );
      if (inserted.rowCount > 0) {
        await client.query(
          `UPDATE posts SET likes_count = likes_count + 1 WHERE id = $1`,
          [postId]
        );
      }
      await client.query('COMMIT');
      return inserted.rowCount > 0;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async unlike(postId, userId) {
    const client = await getClient();
    try {
      await client.query('BEGIN');
      const deleted = await client.query(
        `DELETE FROM likes WHERE post_id = $1 AND user_id = $2`,
        [postId, userId]
      );
      if (deleted.rowCount > 0) {
        await client.query(
          `UPDATE posts SET likes_count = GREATEST(0, likes_count - 1) WHERE id = $1`,
          [postId]
        );
      }
      await client.query('COMMIT');
      return deleted.rowCount > 0;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async softDelete(postId, userId) {
    const client = await getClient();
    try {
      await client.query('BEGIN');
      const result = await client.query(
        `UPDATE posts SET is_deleted = true WHERE id = $1 AND user_id = $2 RETURNING id`,
        [postId, userId]
      );
      if (result.rowCount > 0) {
        await client.query(
          `UPDATE users SET posts_count = GREATEST(0, posts_count - 1) WHERE id = $1`,
          [userId]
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

  async getFeed(userId, limit = 20, offset = 0) {
    const result = await query(
      `SELECT p.id, p.caption, p.likes_count, p.comments_count, p.created_at,
              u.id AS author_id, u.username, u.full_name, u.avatar_url, u.is_verified,
              ARRAY_AGG(pm.media_url ORDER BY pm.display_order) FILTER (WHERE pm.media_url IS NOT NULL) AS media_urls,
              EXISTS(SELECT 1 FROM likes l WHERE l.post_id = p.id AND l.user_id = $1) AS is_liked_by_me
       FROM posts p
       JOIN follows f ON p.user_id = f.following_id
       JOIN users u ON p.user_id = u.id
       LEFT JOIN post_media pm ON p.id = pm.post_id
       WHERE f.follower_id = $1 AND p.is_deleted = false
       GROUP BY p.id, u.id
       ORDER BY p.created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );
    return result.rows;
  }
}

module.exports = new PostModel();
