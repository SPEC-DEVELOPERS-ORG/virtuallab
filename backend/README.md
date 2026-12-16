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

## Troubleshooting

- **Startup fails with `Missing required environment variable(s)`:** Ensure `backend/.env` exists and defines `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL`.
- **MongoDB connection times out or fails after retries:** Verify `MONGODB_URI` credentials, database name, and that your current IP address is allowlisted in MongoDB Atlas Network Access.
- **CORS errors from frontend/dashboard:** Ensure `CLIENT_URL` in `backend/.env` matches the exact origin (protocol, host, and port) of the client application.
