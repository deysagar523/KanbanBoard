# Advanced Kanban Backend

A production-ready microservice backend for a Kanban system with JWT authentication, RBAC, background processing, and integration-friendly design.

## Features

- ✅ **JWT Authentication** with access & refresh tokens (rotation & blacklisting)
- ✅ **Role-Based Access Control (RBAC)** - Admin, Member, Board-Member
- ✅ **Boards → Columns → Cards** hierarchy with soft deletes
- ✅ **Background Queue Processing** with BullMQ and configurable TTL
- ✅ **Idempotent Public Endpoint** for external card creation
- ✅ **Rate Limiting** (30 req/min for public endpoints)
- ✅ **Retry/Backoff** policies (3 attempts with exponential backoff)
- ✅ **Status-Polling API** with detailed progress (phase, percent, ETA)
- ✅ **PostgreSQL + Redis** for data and caching
- ✅ **Swagger Documentation** at `/docs`

## Tech Stack

- **Runtime:** Node.js with TypeScript
- **Framework:** Express.js
- **Database:** PostgreSQL with Prisma ORM
- **Cache/Queue:** Redis + BullMQ
- **Authentication:** JWT (jsonwebtoken)
- **Validation:** Zod
- **Documentation:** Swagger/OpenAPI

## Project Structure

```
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── seed.ts                # Seed script
├── src/
│   ├── config/
│   │   ├── index.ts           # App configuration
│   │   └── swagger.ts         # Swagger setup
│   ├── lib/
│   │   ├── jwt.ts             # JWT utilities
│   │   ├── prisma.ts          # Prisma client
│   │   ├── queue.ts           # BullMQ setup
│   │   └── redis.ts           # Redis client
│   ├── middleware/
│   │   ├── authenticate.ts    # JWT verification
│   │   ├── authorize.ts       # RBAC guards
│   │   ├── errorHandler.ts    # Global error handler
│   │   └── rateLimiter.ts     # Rate limiting
│   ├── routes/
│   │   ├── auth.routes.ts     # Authentication endpoints
│   │   ├── board.routes.ts    # Board CRUD
│   │   ├── column.routes.ts   # Column CRUD
│   │   └── card.routes.ts     # Card creation & queue status
│   ├── workers/
│   │   └── cardProcessor.ts   # Background worker
│   └── index.ts               # Main application
├── docker-compose.yml         # PostgreSQL + Redis
├── .env.example               # Environment template
└── package.json
```

## Installation

### Prerequisites

- Node.js 18+ and npm
- Docker & Docker Compose (for PostgreSQL and Redis)

### Setup Steps

1. **Clone the repository:**

   ```bash
   git clone <repository-url>
   cd kanban-backend
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Configure environment:**

   ```bash
   cp .env.example .env
   ```

4. **Start PostgreSQL and Redis:**

   ```bash
   docker-compose up -d
   ```

5. **Run database migrations:**

   ```bash
   npm run prisma:generate
   npm run prisma:migrate
   ```

6. **Seed the database:**

   ```bash
   npm run prisma:seed
   ```

7. **Start the API server:**

   ```bash
   npm run dev
   ```

8. **Start the background worker** (in a separate terminal):
   ```bash
   npm run worker
   ```

The API will be available at `http://localhost:3000` and Swagger docs at `http://localhost:3000/docs`.

## Environment Variables

See `.env.example` for all configuration options:

```env
DATABASE_URL="postgresql://kanban_user:kanban_pass@localhost:5432/kanban_db"
REDIS_HOST=localhost
REDIS_PORT=6379

JWT_ACCESS_SECRET=your-super-secret-access-key-change-in-production
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-in-production
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

PORT=3000
NODE_ENV=development
```

## API Endpoints

### Authentication

#### POST `/auth/login`

Login with email and password.

**Request:**

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@kanban.com",
    "password": "admin123"
  }'
```

**Response:**

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "email": "admin@kanban.com",
    "role": "ADMIN"
  }
}
```

#### POST `/auth/refresh`

Refresh access token using refresh token.

**Request:**

```bash
curl -X POST http://localhost:3000/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }'
```

**Response:**

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### Boards

#### POST `/boards`

Create a new board (requires authentication).

**Request:**

```bash
curl -X POST http://localhost:3000/boards \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My Project Board"
  }'
```

**Response:**

```json
{
  "id": "uuid",
  "title": "My Project Board",
  "ownerId": "uuid",
  "deletedAt": null,
  "createdAt": "2025-12-12T...",
  "updatedAt": "2025-12-12T...",
  "owner": {
    "id": "uuid",
    "email": "admin@kanban.com",
    "role": "ADMIN"
  }
}
```

#### GET `/boards`

List all accessible boards.

**Request:**

```bash
curl -X GET http://localhost:3000/boards \
  -H "Authorization: Bearer <accessToken>"
```

#### GET `/boards/:id`

Get board details with columns.

**Request:**

```bash
curl -X GET http://localhost:3000/boards/<boardId> \
  -H "Authorization: Bearer <accessToken>"
```

#### PATCH `/boards/:id`

Update a board (owner or admin only).

**Request:**

```bash
curl -X PATCH http://localhost:3000/boards/<boardId> \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Updated Board Title"
  }'
```

#### DELETE `/boards/:id`

Soft delete a board (owner or admin only).

**Request:**

```bash
curl -X DELETE http://localhost:3000/boards/<boardId> \
  -H "Authorization: Bearer <accessToken>"
```

### Columns

#### POST `/boards/:boardId/columns`

Create a new column in a board.

**Request:**

```bash
curl -X POST http://localhost:3000/boards/<boardId>/columns \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "In Progress",
    "position": 1
  }'
```

**Response:**

```json
{
  "id": "uuid",
  "boardId": "uuid",
  "title": "In Progress",
  "position": 1,
  "deletedAt": null,
  "createdAt": "2025-12-12T...",
  "updatedAt": "2025-12-12T...",
  "_count": {
    "cards": 0
  }
}
```

#### PATCH `/columns/:id`

Update a column.

**Request:**

```bash
curl -X PATCH http://localhost:3000/columns/<columnId> \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Completed",
    "position": 3
  }'
```

#### DELETE `/columns/:id`

Soft delete a column.

**Request:**

```bash
curl -X DELETE http://localhost:3000/columns/<columnId> \
  -H "Authorization: Bearer <accessToken>"
```

### Cards

#### POST `/cards` (Public Endpoint)

Create a new card with background enrichment. **No authentication required**, but rate-limited to 30 requests/minute per IP.

**Request:**

```bash
curl -X POST http://localhost:3000/cards \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: unique-key-123" \
  -d '{
    "title": "Implement feature X",
    "description": "Add new functionality to the system",
    "columnId": "uuid",
    "ttl": 60000
  }'
```

**Response:**

```json
{
  "cardId": "uuid",
  "queueId": "queue-uuid",
  "queueStatus": "queued",
  "ttl": 60000,
  "card": {
    "id": "uuid",
    "title": "Implement feature X",
    "description": "Add new functionality to the system",
    "columnId": "uuid",
    "createdAt": "2025-12-12T...",
    "updatedAt": "2025-12-12T..."
  }
}
```

**Idempotency:** If the same `Idempotency-Key` is sent within 24 hours, the cached response is returned.

### Queue Status

#### GET `/queues/:queueId/status`

Get the status of a background enrichment task.

**Request:**

```bash
curl -X GET http://localhost:3000/queues/<queueId>/status \
  -H "Authorization: Bearer <accessToken>"
```

**Response:**

```json
{
  "queueId": "queue-uuid",
  "cardId": "uuid",
  "state": "PROCESSING",
  "phase": "running",
  "percent": 45.23,
  "etaSeconds": 32,
  "enqueuedAt": "2025-12-12T10:00:00.000Z",
  "startedAt": "2025-12-12T10:00:05.000Z",
  "completedAt": null,
  "ttlMs": 60000
}
```

**Phases:**

- `starting` (0-5% of TTL)
- `running` (5-95% of TTL)
- `ending` (95-100% of TTL)
- `completed` (finished)

**States:** `QUEUED`, `PROCESSING`, `COMPLETED`, `FAILED`, `TIMED_OUT`

## RBAC Rules

| Role             | Boards                       | Columns/Cards               |
| ---------------- | ---------------------------- | --------------------------- |
| **ADMIN**        | Full CRUD on all boards      | Full CRUD on all resources  |
| **MEMBER**       | Read-only on assigned boards | Read-only                   |
| **Board-Member** | CRUD on assigned boards      | CRUD within assigned boards |

## Background Processing

Cards trigger background enrichment tasks with:

- **Configurable TTL** (default 60 seconds)
- **Retry logic:** 3 attempts with exponential backoff (2s, 4s, 8s)
- **States:** QUEUED → PROCESSING → COMPLETED/FAILED/TIMED_OUT
- **Progress tracking:** Phase, percent, and ETA

## Rate Limiting

- **Public endpoints** (`/cards`): 30 requests/minute per IP
- **Auth endpoints** (`/auth/login`): 5 attempts per 15 minutes

## Error Codes

| Code | Error                 | Description                        |
| ---- | --------------------- | ---------------------------------- |
| 401  | Unauthorized          | Missing, invalid, or expired token |
| 403  | Forbidden             | Insufficient permissions (RBAC)    |
| 404  | Not Found             | Resource doesn't exist             |
| 422  | ValidationError       | Invalid request data               |
| 429  | Too Many Requests     | Rate limit exceeded                |
| 500  | Internal Server Error | Unexpected server error            |

## Test Credentials

After running `npm run prisma:seed`:

- **Admin:** `admin@kanban.com` / `admin123`
- **Member:** `member@kanban.com` / `member123`

## Development

### Run in development mode:

```bash
npm run dev
```

### Run the background worker:

```bash
npm run worker
```

### Build for production:

```bash
npm run build
npm start
```

### Database operations:

```bash
npm run prisma:generate  # Generate Prisma Client
npm run prisma:migrate   # Run migrations
npm run prisma:seed      # Seed database
```

## Architecture Highlights

- **Clean Separation:** Routes, middleware, business logic, and data access are cleanly separated
- **Type Safety:** Full TypeScript coverage with Zod validation
- **Production Ready:** Error handling, logging, graceful shutdown, health checks
- **Scalable:** Stateless design with Redis for distributed caching and queues
- **Idempotent:** Public card creation supports idempotency keys
- **Observable:** Swagger docs + structured logging

## License

MIT

## Contributing

Pull requests are welcome! Please follow the existing code style and add tests for new features.
