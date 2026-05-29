# SocialGraph API

A production-grade **social media backend API** inspired by Instagram, built with **Node.js**, **Express**, and **PostgreSQL**. Solves the core engineering challenge of building a scalable social graph — where users follow each other, create posts, and receive personalised feeds derived from their follow relationships.

## Problem Statement

Building a social network requires solving several non-trivial problems simultaneously: managing bidirectional follow relationships, generating personalised feeds efficiently at scale, handling concurrent like/comment operations without count drift, and securing all endpoints with stateless authentication. This project provides a complete, production-ready solution to all of these.

## Features

- **JWT Authentication** — Access tokens + refresh token rotation with revocation
- **Social Graph** — Follow/unfollow system with accurate follower/following counts via transactions
- **Posts & Media** — Carousel support (up to 10 media per post), captions up to 2200 characters
- **Feed Generation** — Chronological feed from followed users via optimised JOIN query
- **Likes System** — Idempotent like/unlike with transactional count updates
- **Comments** — Nested replies (1 level), soft-delete with count sync
- **Search** — User search by username or full name
- **Security** — Helmet, CORS, rate limiting, input validation (Joi), bcrypt password hashing
- **Observability** — Winston structured logging, request logging via Morgan

## Tech Stack

| Layer        | Technology           |
|--------------|----------------------|
| Runtime      | Node.js 18+          |
| Framework    | Express 4            |
| Database     | PostgreSQL 15+       |
| Auth         | JWT (jsonwebtoken)   |
| Validation   | Joi                  |
| Logging      | Winston + Morgan     |
| Security     | Helmet, bcryptjs     |

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL 15+

### Installation

```bash
git clone https://github.com/Momahmoses/socialgraph-api.git
cd socialgraph-api
npm install
cp .env.example .env
# Fill in .env with your database credentials and secrets
```

### Database Setup

```bash
psql -U postgres -c "CREATE DATABASE socialgraph_db;"
psql -U postgres -d socialgraph_db -f database/schema.sql
```

### Run

```bash
# Development
npm run dev

# Production
npm start
```

The server starts on `http://localhost:5000`.

## API Reference

### Authentication

| Method | Endpoint                    | Description            | Auth |
|--------|-----------------------------|------------------------|------|
| POST   | `/api/v1/auth/register`     | Register new account   | No   |
| POST   | `/api/v1/auth/login`        | Login                  | No   |
| POST   | `/api/v1/auth/refresh-token`| Rotate refresh token   | No   |
| POST   | `/api/v1/auth/logout`       | Logout and revoke token| Yes  |

### Users

| Method | Endpoint                           | Description              | Auth |
|--------|------------------------------------|--------------------------|------|
| GET    | `/api/v1/users/:username`          | Get user profile         | Yes  |
| PATCH  | `/api/v1/users/me/profile`         | Update own profile       | Yes  |
| POST   | `/api/v1/users/:username/follow`   | Follow a user            | Yes  |
| DELETE | `/api/v1/users/:username/follow`   | Unfollow a user          | Yes  |
| GET    | `/api/v1/users/:username/followers`| List followers           | Yes  |
| GET    | `/api/v1/users/:username/following`| List following           | Yes  |
| GET    | `/api/v1/users/:username/posts`    | Get user's posts         | Yes  |
| GET    | `/api/v1/users/search?q=`          | Search users             | Yes  |

### Posts

| Method | Endpoint                          | Description              | Auth |
|--------|-----------------------------------|--------------------------|------|
| POST   | `/api/v1/posts`                   | Create a post            | Yes  |
| GET    | `/api/v1/posts/:postId`           | Get a post               | Yes  |
| DELETE | `/api/v1/posts/:postId`           | Delete own post          | Yes  |
| POST   | `/api/v1/posts/:postId/like`      | Like a post              | Yes  |
| DELETE | `/api/v1/posts/:postId/like`      | Unlike a post            | Yes  |
| GET    | `/api/v1/posts/:postId/comments`  | Get comments             | Yes  |
| POST   | `/api/v1/posts/:postId/comments`  | Add a comment            | Yes  |

### Feed

| Method | Endpoint          | Description                 | Auth |
|--------|-------------------|-----------------------------|------|
| GET    | `/api/v1/feed`    | Get personalised feed       | Yes  |

## Request Examples

### Register
```json
POST /api/v1/auth/register
{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "SecurePass1",
  "full_name": "John Doe"
}
```

### Create Post
```json
POST /api/v1/posts
Authorization: Bearer <token>
{
  "caption": "Beautiful sunset today 🌅",
  "media_urls": ["https://cdn.example.com/image1.jpg"],
  "media_type": "image"
}
```

## Environment Variables

| Variable                 | Description                        | Default       |
|--------------------------|------------------------------------|---------------|
| `PORT`                   | Server port                        | 5000          |
| `DB_HOST`                | PostgreSQL host                    | localhost     |
| `DB_PORT`                | PostgreSQL port                    | 5432          |
| `DB_NAME`                | Database name                      | socialgraph_db|
| `DB_USER`                | Database user                      | postgres      |
| `DB_PASSWORD`            | Database password                  | —             |
| `JWT_SECRET`             | Access token signing secret        | —             |
| `JWT_EXPIRES_IN`         | Access token expiry                | 7d            |
| `JWT_REFRESH_SECRET`     | Refresh token signing secret       | —             |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token expiry               | 30d           |

## Architecture

```
src/
├── config/        # Database pool and environment config
├── controllers/   # Request handlers (auth, users, posts, feed, comments)
├── middleware/    # JWT auth, error handling, Joi validation
├── models/        # Database query layer (UserModel, PostModel, CommentModel)
├── routes/        # Express router definitions
├── utils/         # Logger (Winston), response helpers
└── validations/   # Joi schemas
database/
└── schema.sql     # PostgreSQL DDL — tables, indexes, constraints
```

## License

MIT — MOMAH MOSES .C.
