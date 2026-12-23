# VirtualLab — Backend

The **single, centralized backend** for VirtualLab. Both the [dashboard](../dashboard) and [frontend](../frontend) connect to this same backend — do not create separate backends for them.

## Responsibilities

- **Database** — data models, migrations, and persistence.
- **Authentication & authorization** — identity, sessions/tokens, and permission checks.
- **Shared services & modules** — reusable domain and infrastructure logic.
- **APIs** — the contract consumed by both the dashboard and frontend (`/api/v1`).
- **Core business logic** — the single source of truth for all rules.

## Technology Stack

- **Runtime:** Node.js (`>= 18.0.0`)
- **Framework:** Express.js
- **Database:** MongoDB Atlas with Mongoose ODM
- **Middleware:** Helmet, CORS, `compression`, Morgan, `express.json`
- **Configuration:** `dotenv`
- **Testing:** Node.js built-in test runner (`node --test`) and Supertest

## Prerequisites

- Node.js `>= 18.0.0` and `npm`
- A MongoDB Atlas cluster (or local MongoDB instance) connection string

## Installation

```bash
cd backend
npm install
```

## Environment Configuration

Copy `.env.example` to `.env` inside `backend/` and fill in your values:

```bash
cp .env.example .env
```

Required variables:

| Variable | Description | Example / Default |
|---|---|---|
| `PORT` | HTTP port for the Express server | `5000` (default) |
| `MONGODB_URI` | MongoDB Atlas connection string | `mongodb+srv://<username>:<password>@<cluster>.mongodb.net/virtuallab?retryWrites=true&w=majority` |
| `JWT_SECRET` | Secret key reserved for JWT signing | `replace_with_strong_random_secret` |
| `JWT_EXPIRES_IN` | Token expiration duration | `24h` (default) |
| `CLIENT_URL` | Allowed CORS origin for the client app | `http://localhost:5173` |

> Never commit `.env` or real credentials to version control. `.env` is excluded by the root `.gitignore`.

## Running the Server

### Development

Starts the server with Node's built-in file watcher (`node --watch server.js`):

```bash
npm run dev
```

### Production

```bash
npm start
```

### MongoDB Connection Behavior

- `server.js` validates environment variables and connects to MongoDB **before** opening the HTTP port.
- `config/database.js` retries failed connection attempts up to 3 times with incremental backoff and avoids duplicate connections.
- On `SIGINT` or `SIGTERM`, the server closes active HTTP connections and disconnects from MongoDB cleanly.

## Testing

Run the backend test suite (uses `node --test` with mocked Mongoose connection state; no live MongoDB credentials required):

```bash
npm test
```

## Health Endpoint

`GET /api/v1/health`

Reports both application status and live MongoDB connection state.

### Healthy Response (`200 OK`)

Returned when the Express server is running and Mongoose `readyState === 1` (`connected`):

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "uptime": 12.34,
    "timestamp": "2026-12-16T00:00:00.000Z",
    "database": {
      "status": "connected",
      "readyState": 1
    }
  }
}
```

### Database-Unavailable Response (`503 Service Unavailable`)

Returned when MongoDB is disconnected, connecting, or disconnecting:

```json
{
  "success": false,
  "error": {
    "code": "SERVICE_UNAVAILABLE",
    "message": "Database connection is unavailable (status: disconnected)."
  }
}
```

## Authentication & RBAC APIs

All authentication endpoints are mounted under `/api/v1/auth`.

### Security & Token Configuration

- **Password hashing:** Passwords are hashed using `bcryptjs` with **10 salt rounds** and stored only as `passwordHash` (`select: false` on the `User` Mongoose schema and stripped from JSON serialization).
- **JWT signing & expiration:** Signed with `jsonwebtoken` using `JWT_SECRET` and a default expiration of **24 hours** (`JWT_EXPIRES_IN=24h`). Token payloads contain only `{ sub, role, email }`.
- **Supported roles:** `student` (default) and `teacher`.
- **Middleware:**
  - `requireAuth` (`middleware/auth.middleware.js`): Extracts and verifies `Authorization: Bearer <token>`, rejecting missing, invalid, or expired tokens with `401` and attaching `req.user` (`{ id, role, email }`).
  - `requireRole(...roles)` (`middleware/auth.middleware.js`): Enforces `student` / `teacher` role access after `requireAuth`, returning `403 FORBIDDEN` for unauthorized roles.

### Endpoints

#### `POST /api/v1/auth/register` (Public)

Registers a new `student` or `teacher` account and returns `201 Created` with a signed JWT and sanitized user profile.

Request body:

```json
{
  "fullName": "Abebe Bikila",
  "email": "abebe@example.com",
  "password": "Password123",
  "role": "student",
  "gradeLevel": "Grade 11",
  "school": "Addis High School"
}
```

Duplicate email registrations return `409 Conflict` (`EMAIL_ALREADY_EXISTS`).

#### `POST /api/v1/auth/login` (Public)

Authenticates credentials and returns `200 OK` with `{ token, user }`. Invalid credentials return `401 Unauthorized` (`INVALID_CREDENTIALS`).

Request body:

```json
{
  "email": "abebe@example.com",
  "password": "Password123"
}
```

#### `GET /api/v1/auth/me` (Protected — `requireAuth`)

Requires `Authorization: Bearer <token>` and returns `200 OK` with the authenticated user's safe profile (`{ user }`). Missing or invalid tokens return `401 Unauthorized`.

### Local Authentication Testing

1. Run the automated suite (uses mocked Mongoose persistence and unit-level JWT/bcrypt checks; no live MongoDB required):
   ```bash
   npm test
   ```
2. For manual testing against a running server, configure `backend/.env` with a valid `MONGODB_URI` and `JWT_SECRET`, start the server with `npm run dev`, and test `/api/v1/auth/register`, `/api/v1/auth/login`, and `/api/v1/auth/me`.

## Seeding Experiments

Populate the 3 Version 1 MVP physics experiments (`ohms-law`, `simple-pendulum`, `hookes-law`) into MongoDB:

```bash
npm run seed
```

`seed/seed.js` upserts each experiment by `slug`, so running `npm run seed` multiple times updates definitions in place without creating duplicates.

## Experiments, Progress & Teacher Reports APIs

All endpoints below require `Authorization: Bearer <token>` (`requireAuth`).

### Experiments (`/api/v1/experiments`)

| Method | Path | Access | Description |
|---|---|---|---|
| `GET` | `/api/v1/experiments` | Student, Teacher | List experiment summaries with `totalSteps`. |
| `GET` | `/api/v1/experiments/:slug` | Student, Teacher | Fetch full experiment definition (`canvasConfig`, `steps`, `quizQuestions` without `correctIndex`). |
| `POST` | `/api/v1/experiments` | Teacher | Create a new experiment definition. |

### Student Progress (`/api/v1/progress`)

Restricted to `student` role (`requireRole('student')`).

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/progress/me` | List all progress records for the authenticated student. |
| `GET` | `/api/v1/progress/:experimentId` | Resume saved progress (returns default `not_started` state on first launch). |
| `POST` | `/api/v1/progress/:experimentId/step` | Idempotently record completed `stepNumber`, `timeDeltaSeconds`, and `hintsUsedDelta`. |
| `POST` | `/api/v1/progress/:experimentId/mistake` | Log a safety/validation mistake (`{ stepNumber, code, message }`). |
| `POST` | `/api/v1/progress/:experimentId/complete` | Submit `{ answers, timeDeltaSeconds }` and compute `quizScore`, `labScore`, and `totalScore` server-side. |

### Teacher Reports (`/api/v1/reports`)

Restricted to `teacher` role (`requireRole('teacher')`).

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/reports/students` | Aggregated student progress, scores, time spent, and mistakes. Supports `experimentSlug`, `experimentId`, `studentId`, `search`, `status` (`not_started` \| `in_progress` \| `completed`), `sortBy` (`fullName` \| `averageScore` \| `totalTimeSpentSeconds` \| `completedCount`), and `sortOrder` (`asc` \| `desc`). |

## Troubleshooting

- **Startup fails with `Missing required environment variable(s)`:** Ensure `backend/.env` exists and defines `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL`.
- **MongoDB connection times out or fails after retries:** Verify `MONGODB_URI` credentials, database name, and that your current IP address is allowlisted in MongoDB Atlas Network Access.
- **CORS errors from frontend/dashboard:** Ensure `CLIENT_URL` in `backend/.env` matches the exact origin (protocol, host, and port) of the client application.
