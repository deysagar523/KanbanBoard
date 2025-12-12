# Setup Instructions - Advanced Kanban Backend

## Prerequisites

Before starting, ensure you have:

1. **Node.js 18+** and npm installed
2. **Docker Desktop** installed and running (for PostgreSQL and Redis)
3. **Git** (optional, for version control)

## Quick Start Guide

### Step 1: Install Dependencies

```bash
npm install
```

This will install all required packages including:

- Express.js for the web server
- Prisma for database ORM
- BullMQ for background job processing
- JWT libraries for authentication
- And more...

### Step 2: Start Database Services

Make sure Docker Desktop is running, then:

```bash
docker compose up -d
```

This starts:

- **PostgreSQL** on port 5432
- **Redis** on port 6379

Verify containers are running:

```bash
docker compose ps
```

### Step 3: Configure Environment

The `.env` file has already been created with default values. For production, update:

- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- Database credentials (if different)

### Step 4: Setup Database

Generate Prisma Client:

```bash
npm run prisma:generate
```

Run database migrations:

```bash
npm run prisma:migrate
```

This will:

- Create all tables (users, boards, columns, cards, tasks, etc.)
- Set up relationships and indexes
- Apply constraints

### Step 5: Seed Database

Populate with test data:

```bash
npm run prisma:seed
```

This creates:

- Admin user: `admin@kanban.com` / `admin123`
- Member user: `member@kanban.com` / `member123`
- Sample board with columns and cards

### Step 6: Start the Application

#### Terminal 1 - API Server:

```bash
npm run dev
```

The API server starts on `http://localhost:3000`

#### Terminal 2 - Background Worker:

```bash
npm run worker
```

The worker processes background card enrichment tasks.

### Step 7: Verify Installation

1. **Health Check:**

   ```bash
   curl http://localhost:3000/health
   ```

2. **API Documentation:**
   Open `http://localhost:3000/docs` in your browser

3. **Test Login:**
   ```bash
   curl -X POST http://localhost:3000/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email": "admin@kanban.com", "password": "admin123"}'
   ```

## Testing the API

### 1. Login and Get Access Token

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@kanban.com", "password": "admin123"}'
```

Copy the `accessToken` from the response.

### 2. Create a Board

```bash
curl -X POST http://localhost:3000/boards \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title": "My New Board"}'
```

### 3. List All Boards

```bash
curl -X GET http://localhost:3000/boards \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### 4. Create a Card (Public Endpoint)

```bash
curl -X POST http://localhost:3000/cards \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: test-key-001" \
  -d '{
    "title": "New Task",
    "description": "Task description",
    "columnId": "YOUR_COLUMN_ID",
    "ttl": 60000
  }'
```

Save the `queueId` from the response.

### 5. Check Queue Status

```bash
curl -X GET http://localhost:3000/queues/YOUR_QUEUE_ID/status \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

## Troubleshooting

### Database Connection Issues

**Error:** `Can't reach database server`

**Solution:**

1. Verify Docker containers are running: `docker compose ps`
2. Check PostgreSQL logs: `docker compose logs postgres`
3. Verify DATABASE_URL in `.env` matches docker-compose.yml

### Redis Connection Issues

**Error:** `Redis connection failed`

**Solution:**

1. Verify Redis container: `docker compose ps`
2. Check Redis logs: `docker compose logs redis`
3. Test connection: `docker exec -it kanban_redis redis-cli ping`

### Port Already in Use

**Error:** `Port 3000 is already in use`

**Solution:**

1. Change PORT in `.env` file
2. Or stop the process using port 3000

### Prisma Migration Failed

**Error:** Migration issues

**Solution:**

```bash
# Reset database (⚠️ deletes all data)
npm run prisma:migrate reset

# Or manually drop and recreate
docker compose down -v
docker compose up -d
npm run prisma:migrate
npm run prisma:seed
```

## Production Deployment

### Build for Production

```bash
npm run build
```

This creates optimized JavaScript in the `dist/` folder.

### Run in Production

```bash
NODE_ENV=production npm start
```

### Environment Variables for Production

Update `.env` with production values:

```env
DATABASE_URL="postgresql://prod_user:secure_pass@prod-host:5432/kanban_prod"
REDIS_HOST=prod-redis-host
REDIS_PORT=6379

JWT_ACCESS_SECRET=very-long-random-string-min-32-chars
JWT_REFRESH_SECRET=another-very-long-random-string-min-32-chars
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

PORT=3000
NODE_ENV=production
```

### Production Checklist

- [ ] Update JWT secrets with strong random values
- [ ] Use managed PostgreSQL (AWS RDS, Azure Database, etc.)
- [ ] Use managed Redis (AWS ElastiCache, Azure Cache, etc.)
- [ ] Set up SSL/TLS for database connections
- [ ] Configure reverse proxy (Nginx, Traefik)
- [ ] Set up monitoring and logging (Prometheus, Grafana)
- [ ] Configure CORS for specific origins
- [ ] Set up CI/CD pipeline
- [ ] Enable database backups
- [ ] Configure rate limiting at load balancer level

## Monitoring

### Check Application Health

```bash
curl http://localhost:3000/health
```

### View Worker Logs

Worker logs show job processing:

```
🔧 Card enrichment worker started
🔄 Processing card abc-123, task xyz-456
✅ Job xyz-456 completed successfully
```

### Database Queries

View Prisma logs by setting in `.env`:

```env
DATABASE_URL="postgresql://...?schema=public&connection_limit=10"
```

## Additional Commands

### Database Management

```bash
# Open Prisma Studio (GUI)
npx prisma studio

# Generate migration without applying
npx prisma migrate dev --create-only

# Deploy migrations to production
npx prisma migrate deploy

# Reset database (⚠️ destructive)
npx prisma migrate reset
```

### Docker Management

```bash
# Stop containers
docker compose down

# Stop and remove volumes (⚠️ deletes data)
docker compose down -v

# View logs
docker compose logs -f

# Restart services
docker compose restart
```

## API Testing with Postman

Import the Swagger/OpenAPI spec:

1. Open Postman
2. Import → Link → `http://localhost:3000/docs.json`
3. All endpoints will be imported with examples

## Next Steps

1. **Explore API:** Visit `http://localhost:3000/docs`
2. **Review Code:** Check `src/routes/` for endpoint implementations
3. **Customize:** Modify Prisma schema for your needs
4. **Add Features:** Extend with comments, attachments, etc.
5. **Write Tests:** Add unit and integration tests

## Support

For issues or questions:

- Review the main README.md
- Check Swagger documentation at `/docs`
- Review application logs
- Check Docker container logs

## License

MIT
