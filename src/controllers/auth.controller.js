'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const UserModel = require('../models/user.model');
const { query } = require('../config/database');
const { success, created, error } = require('../utils/response');

function generateTokens(userId) {
  const accessToken = jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
  const refreshToken = jwt.sign({ userId, jti: uuidv4() }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  });
  return { accessToken, refreshToken };
}

async function register(req, res, next) {
  try {
    const { username, email, password, full_name } = req.body;

    const [existingEmail, existingUsername] = await Promise.all([
      UserModel.findByEmail(email),
      UserModel.findByUsername(username),
    ]);

    if (existingEmail) return error(res, 'Email is already registered.', 409);
    if (existingUsername) return error(res, 'Username is already taken.', 409);

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await UserModel.create({ username, email, passwordHash, fullName: full_name });
    const tokens = generateTokens(user.id);

    await query(
      `INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, NOW() + INTERVAL '30 days')`,
      [user.id, tokens.refreshToken]
    );

    return created(res, { user, ...tokens }, 'Account created successfully.');
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await UserModel.findByEmail(email);
    if (!user) return error(res, 'Invalid email or password.', 401);

    const passwordMatch = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatch) return error(res, 'Invalid email or password.', 401);

    const tokens = generateTokens(user.id);
    await query(
      `INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, NOW() + INTERVAL '30 days')`,
      [user.id, tokens.refreshToken]
    );

    await query(`UPDATE users SET last_seen_at = NOW() WHERE id = $1`, [user.id]);

    const { password_hash, ...safeUser } = user;
    return success(res, { user: safeUser, ...tokens }, 'Login successful.');
  } catch (err) {
    next(err);
  }
}

async function refreshToken(req, res, next) {
  try {
    const { refresh_token } = req.body;
    let decoded;
    try {
      decoded = jwt.verify(refresh_token, process.env.JWT_REFRESH_SECRET);
    } catch {
      return error(res, 'Invalid or expired refresh token.', 401);
    }

    const stored = await query(
      `SELECT * FROM refresh_tokens WHERE token = $1 AND is_revoked = false AND expires_at > NOW()`,
      [refresh_token]
    );
    if (!stored.rows.length) return error(res, 'Refresh token has been revoked.', 401);

    await query(`UPDATE refresh_tokens SET is_revoked = true WHERE token = $1`, [refresh_token]);
    const tokens = generateTokens(decoded.userId);
    await query(
      `INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, NOW() + INTERVAL '30 days')`,
      [decoded.userId, tokens.refreshToken]
    );

    return success(res, tokens, 'Token refreshed successfully.');
  } catch (err) {
    next(err);
  }
}

async function logout(req, res, next) {
  try {
    const { refresh_token } = req.body;
    if (refresh_token) {
      await query(`UPDATE refresh_tokens SET is_revoked = true WHERE token = $1`, [refresh_token]);
    }
    return success(res, {}, 'Logged out successfully.');
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, refreshToken, logout };
