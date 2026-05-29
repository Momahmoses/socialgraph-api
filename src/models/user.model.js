'use strict';

const { query, getClient } = require('../config/database');

class UserModel {
  async create({ username, email, passwordHash, fullName, bio = null, avatarUrl = null }) {
    const result = await query(
      `INSERT INTO users (username, email, password_hash, full_name, bio, avatar_url)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, username, email, full_name, bio, avatar_url, created_at`,
      [username, email, passwordHash, fullName, bio, avatarUrl]
    );
    return result.rows[0];
  }

  async findByEmail(email) {
    const result = await query(
      'SELECT * FROM users WHERE email = $1 AND is_active = true',
      [email]
    );
    return result.rows[0] || null;
  }

  async findByUsername(username) {
    const result = await query(
      'SELECT * FROM users WHERE username = $1 AND is_active = true',
      [username]
    );
    return result.rows[0] || null;
  }

  async findById(id) {
    const result = await query(
      `SELECT id, username, email, full_name, bio, avatar_url, website,
              posts_count, followers_count, following_count, is_verified, created_at
       FROM users WHERE id = $1 AND is_active = true`,
      [id]
    );
    return result.rows[0] || null;
  }

  async update(id, fields) {
    const allowedFields = ['full_name', 'bio', 'avatar_url', 'website'];
    const updates = [];
    const values = [];
    let idx = 1;

    for (const [key, value] of Object.entries(fields)) {
      if (allowedFields.includes(key) && value !== undefined) {
        updates.push(`${key} = $${idx++}`);
        values.push(value);
      }
    }
    if (!updates.length) return null;
    values.push(id);
    const result = await query(
      `UPDATE users SET ${updates.join(', ')}, updated_at = NOW()
       WHERE id = $${idx} RETURNING id, username, full_name, bio, avatar_url, website`,
      values
    );
    return result.rows[0];
  }

  async searchUsers(searchTerm, limit = 20, offset = 0) {
    const result = await query(
      `SELECT id, username, full_name, avatar_url, is_verified
       FROM users
       WHERE (username ILIKE $1 OR full_name ILIKE $1) AND is_active = true
       ORDER BY followers_count DESC
       LIMIT $2 OFFSET $3`,
      [`%${searchTerm}%`, limit, offset]
    );
    return result.rows;
  }

  async follow(followerId, followingId) {
    const client = await getClient();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO follows (follower_id, following_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [followerId, followingId]
      );
      await client.query(
        `UPDATE users SET following_count = following_count + 1 WHERE id = $1`,
        [followerId]
      );
      await client.query(
        `UPDATE users SET followers_count = followers_count + 1 WHERE id = $1`,
        [followingId]
      );
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async unfollow(followerId, followingId) {
    const client = await getClient();
    try {
      await client.query('BEGIN');
      const result = await client.query(
        `DELETE FROM follows WHERE follower_id = $1 AND following_id = $2`,
        [followerId, followingId]
      );
      if (result.rowCount > 0) {
        await client.query(
          `UPDATE users SET following_count = GREATEST(0, following_count - 1) WHERE id = $1`,
          [followerId]
        );
        await client.query(
          `UPDATE users SET followers_count = GREATEST(0, followers_count - 1) WHERE id = $1`,
          [followingId]
        );
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async isFollowing(followerId, followingId) {
    const result = await query(
      'SELECT 1 FROM follows WHERE follower_id = $1 AND following_id = $2',
      [followerId, followingId]
    );
    return result.rows.length > 0;
  }

  async getFollowers(userId, limit = 20, offset = 0) {
    const result = await query(
      `SELECT u.id, u.username, u.full_name, u.avatar_url, u.is_verified
       FROM follows f JOIN users u ON f.follower_id = u.id
       WHERE f.following_id = $1 ORDER BY f.created_at DESC LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );
    return result.rows;
  }

  async getFollowing(userId, limit = 20, offset = 0) {
    const result = await query(
      `SELECT u.id, u.username, u.full_name, u.avatar_url, u.is_verified
       FROM follows f JOIN users u ON f.following_id = u.id
       WHERE f.follower_id = $1 ORDER BY f.created_at DESC LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );
    return result.rows;
  }
}

module.exports = new UserModel();
