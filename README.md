# Hashnode — Developer-First Blogging & Publishing Platform

A complete, full-stack technical blogging and publishing platform built on the **Pure MERN Stack** (`MongoDB`, `Express.js`, `React.js`, `Node.js`) — pure JavaScript, no TypeScript, no SSR, no Redux.

## Overview & Abstract
Hashnode enables developers to write technical articles in **Markdown**, embed syntax-highlighted code blocks, organize posts using topic **tags**, save private **drafts**, publish immediately to a public feed, search by title, filter by tag, and manage their own author profiles and publishing dashboards.

## Problem Statement
Many general-purpose blogging tools lack clean developer workflows such as live Markdown preview, language-aware code syntax highlighting, topic-based discovery, and strict draft isolation. Hashnode provides a focused, secure publishing platform engineered around those workflows.

## Project Objectives
- Implement secure JWT + `bcryptjs` authentication with client- and server-side route protection.
- Enforce strict server-side ownership verification on all authoring mutations.
- Model relational-style MongoDB documents (`User`, `Post`, `Tag`) using Mongoose references and indexes.
- Render Markdown safely (blocking raw HTML / XSS and unsafe URLs) with syntax-highlighted fenced code blocks.
- Deliver a responsive, accessible editorial interface usable across desktop, tablet, and mobile viewports.

## Features
### Authentication & Security
- User registration (with frontend confirm-password validation and duplicate email detection).
- Login returning a signed JWT stored in `localStorage` and restored on refresh via `GET /api/auth/me`.
- Password hashing via `bcryptjs` (10 salt rounds); password field excluded by default (`select: false`).
- `helmet` security headers, scoped CORS, auth rate limiting, safe `http://`/`https://` URL validation, and centralized error middleware.
- Express `authMiddleware` and React `ProtectedRoute` guarding private views.

### Post Publishing & Full CRUD
- Create, edit, publish, unpublish (move to draft), and delete posts.
- Auto-generated unique URL slugs (with collision resolution and safe regeneration on title edits).
- Auto-generated excerpts (max 250 characters) and reading-time estimates.
- Live Markdown editor with formatting toolbar and Write / Split / Preview modes.
- Safe Markdown rendering (`react-markdown` + `remark-gfm`, no raw HTML) with Prism syntax highlighting (`react-syntax-highlighter`) and copy-code button.
- Strict draft privacy: drafts never appear in the public feed, search results, tag feeds, slug endpoint, or public author profiles.
- Server-side ownership checks returning `403 Forbidden` for cross-user read-by-ID, edit, or delete attempts.

### Tags, Public Feed, Profiles & Dashboard
- Inline tag search and creation while writing (`POST /api/tags`).
- Dedicated `/tags` directory with published-only post counts and `/tag/:slug` filtered feeds.
- Public `/` feed sorted newest published first with backend-powered title search (`?search=`), tag filtering (`?tag=`), and pagination (`?page=&limit=`).
- Editorial `/post/:slug` reading page with cover image, author card, tags, and comfortable measure.
- Public `/profile/:id` author profiles (published posts only, email never exposed).
- Protected `/settings` profile editor (`name`, `bio`, `avatarUrl`).
- Protected `/dashboard` with real backend-computed stats (total, published, drafts), status filter tabs, and confirmation-modal delete.

## Technology Stack
| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite 6, React Router DOM 6, Context API, Axios, React Markdown, remark-gfm, React Syntax Highlighter (Prism), Lucide React, Responsive CSS |
| Backend | Node.js, Express.js 4, Mongoose 8, JSON Web Token (JWT), bcryptjs, Helmet, CORS, Express Rate Limit, dotenv |
| Database | MongoDB (local Community Server or MongoDB Atlas) |
| Testing | Vitest, Supertest, React Testing Library, jsdom |
| Deployment | Frontend: Vercel / Netlify · Backend: Render / Railway · Database: MongoDB Atlas |

## Architecture
```
[ React SPA (Vite) ]
        │  Axios (HTTP/JSON + Authorization: Bearer <JWT>)
        ▼
[ Express.js REST API ]
        │  Helmet · CORS · Rate Limit · JWT Middleware · Controllers · Error Middleware
        ▼
[ Mongoose ODM ]
        │
        ▼
[ MongoDB Database ]
```

## Database Design
- **User:** `name`, `email` (unique, lowercase), `password` (`select: false`, bcrypt hash), `bio` (max 200), `avatarUrl`, `timestamps`.
- **Post:** `title`, `slug` (unique), `content` (raw Markdown), `excerpt` (max 250), `coverImage`, `status` (`draft` | `published`), `author` (`ObjectId -> User`), `tags` (`[ObjectId -> Tag]`), `publishedAt` (`Date`), `timestamps`.
- **Tag:** `name` (unique, lowercase, trimmed), `slug` (unique), `timestamps`.

## API Overview
See [docs/API_DOCUMENTATION.md](./docs/API_DOCUMENTATION.md) for full request/response schemas and status codes.

| Group | Endpoints |
|---|---|
| Health | `GET /api/health` |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Posts | `GET /api/posts`, `GET /api/posts/mine`, `GET /api/posts/id/:id`, `GET /api/posts/:slug`, `POST /api/posts`, `PUT /api/posts/:id`, `DELETE /api/posts/:id` |
| Tags | `GET /api/tags`, `POST /api/tags`, `GET /api/tags/:slug/posts` |
| Users | `GET /api/users/:id`, `PUT /api/users/me` |

## Folder Structure
```
hashnode-platform/
├── client/                  # React + Vite frontend
│   ├── public/              # favicon & Netlify _redirects
│   ├── src/
│   │   ├── api/             # Configured Axios instance
│   │   ├── components/      # common/, layout/, post/, editor/
│   │   ├── context/         # AuthContext
│   │   ├── hooks/           # useAuth
│   │   ├── pages/           # All 11 routes + 404
│   │   ├── styles/          # CSS variables & responsive stylesheet
│   │   ├── tests/           # Vitest + RTL tests
│   │   └── utils/           # Formatting & URL sanitization helpers
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── server/                  # Express + Mongoose backend
│   ├── config/              # MongoDB connection
│   ├── controllers/         # auth, post, tag, user controllers
│   ├── middleware/          # auth, error, rateLimiter, asyncHandler
│   ├── models/              # User, Post, Tag schemas
│   ├── routes/              # REST route definitions
│   ├── scripts/             # Optional local seed script
│   ├── tests/               # Vitest + Supertest integration tests
│   ├── utils/               # token, slugify, excerpt, validators, AppError
│   ├── .env.example
│   ├── app.js
│   ├── server.js
│   └── package.json
├── docs/                    # Requirements, plan, tracker, API, tests, audit
├── render.yaml              # Render backend deployment blueprint
└── README.md
```

## Prerequisites
- **Node.js** LTS (v18+ recommended) and **npm**
- **MongoDB** (local Community Server running on `127.0.0.1:27017` or a MongoDB Atlas connection string)
- **Git**

## Local Setup & Installation

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd hashnode-platform
```

### 2. Install backend dependencies
```bash
cd server
npm install
```

### 3. Configure backend environment
Copy `server/.env.example` to `server/.env` and update the values:
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/hashnode
JWT_SECRET=your-long-random-secret-key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### 4. Install frontend dependencies
```bash
cd ../client
npm install
```

### 5. Configure frontend environment
Copy `client/.env.example` to `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

### 6. (Optional) Seed sample authors, tags, and articles
From `server/`:
```bash
npm run seed
```
Demo credentials created by the seed script (local use only):
- `aarav@hashnode.dev` / `Password123!`
- `priya@hashnode.dev` / `Password123!`

### 7. Run locally
In **Terminal 1** (backend):
```bash
cd server
npm run dev
```
API runs at `http://localhost:5000` (health check: `http://localhost:5000/api/health`).

In **Terminal 2** (frontend):
```bash
cd client
npm run dev
```
App opens at `http://localhost:5173`.

## Running Tests
### Backend API & Integration Tests
Requires a running MongoDB instance (configurable via `TEST_MONGODB_URI`, defaults to `mongodb://127.0.0.1:27017/hashnode_test_suite`):
```bash
cd server
npm test
```

### Frontend Component & Security Tests
```bash
cd client
npm test
```

### Production Build
```bash
cd client
npm run build
```

## Deployment Guide
### Database (MongoDB Atlas)
1. Create a free M0 cluster on MongoDB Atlas.
2. Add a database user and allow network access (`0.0.0.0/0` or your host IPs).
3. Copy the SRV connection string for `MONGODB_URI`.

### Backend (Render or Railway)
- Using **Render Blueprint**: connect your GitHub repo — `render.yaml` configures `rootDir: server`, `npm start`, and `/api/health`.
- Set environment variables: `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL` (your deployed frontend URL).

### Frontend (Vercel or Netlify)
- Set root directory to `client`, build command to `npm run build`, output directory to `dist`.
- Set `VITE_API_URL=https://<your-backend-domain>/api`.
- SPA routing fallback is pre-configured via `client/vercel.json` and `client/public/_redirects`.

### Live Application URL
_To be added after deploying to your hosting accounts._

## Screenshots
_Add desktop and mobile screenshots of the Feed, Article Detail, Post Editor, Dashboard, and Profile pages after deployment._

## Future Scope
- Post likes/reactions and threaded comments.
- Author following and personalized feeds.
- Bookmarks / reading lists.
- Direct cover image uploads via Cloudinary.
- Persistent user dark mode preference.

## Conclusion
Hashnode delivers a clean, secure, tested, pure-MERN publishing platform built from database schema to responsive React interface, satisfying every mandatory MVP requirement of the capstone PRD.
