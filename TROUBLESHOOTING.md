# Troubleshooting Guide

Common issues and their solutions for the Advanced Kanban Backend.

## Installation Issues

### Issue: `npm install` fails

**Symptoms:**

```
npm ERR! code ERESOLVE
npm ERR! ERESOLVE unable to resolve dependency tree
```

**Solutions:**

1. Clear npm cache:

   ```bash
   npm cache clean --force
   ```

2. Delete node_modules and package-lock.json:

   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```

3. Use `--legacy-peer-deps`:
   ```bash
   npm install --legacy-peer-deps
   ```

### Issue: TypeScript errors during development

**Symptoms:**

```
Cannot find module '@prisma/client'
Cannot find module 'express'
```

**Solution:**
These are expected before running `npm install`. After installing dependencies, run:

```bash
npm run prisma:generate
```

## Docker Issues

### Issue: Docker daemon not running

**Symptoms:**

```
Cannot connect to the Docker daemon
```

**Solution:**

1. Start Docker Desktop
2. Wait for Docker to fully start (check system tray icon)
3. Verify: `docker ps`

### Issue: Port 5432 already in use

**Symptoms:**

```
Error starting userland proxy: listen tcp 0.0.0.0:5432: bind: address already in use
```

**Solutions:**

1. Stop existing PostgreSQL:

   ```bash
   # Windows
   net stop postgresql-x64-16

   # Mac/Linux
   sudo systemctl stop postgresql
   ```

2. Or change port in docker-compose.yml:

   ```yaml
   services:
     postgres:
       ports:
         - "5433:5432" # Use 5433 instead
   ```

   Then update DATABASE_URL in .env:

   ```
   DATABASE_URL="postgresql://kanban_user:kanban_pass@localhost:5433/kanban_db"
   ```

### Issue: Port 6379 already in use (Redis)

**Solution:**
Similar to PostgreSQL, either stop existing Redis or change port in docker-compose.yml.

### Issue: Containers not starting

**Symptoms:**

```
ERROR: for postgres  Container "xxxxx" is unhealthy
```

**Solution:**

1. Check logs:

   ```bash
   docker compose logs postgres
   docker compose logs redis
   ```

2. Remove volumes and restart:
   ```bash
   docker compose down -v
   docker compose up -d
   ```

## Database Issues

### Issue: Prisma migration fails

**Symptoms:**

```
Can't reach database server at `localhost:5432`
```

**Solutions:**

1. Verify Docker containers are running:

   ```bash
   docker compose ps
   ```

2. Check database connectivity:

   ```bash
   docker exec -it kanban_postgres psql -U kanban_user -d kanban_db
   ```

3. Verify DATABASE_URL in .env matches docker-compose.yml

4. Reset database:
   ```bash
   docker compose down -v
   docker compose up -d
   sleep 5
   npm run prisma:migrate
   ```

### Issue: "Migration failed" error

**Symptoms:**

```
Migration `xxxxx` failed to apply cleanly to the shadow database
```

**Solution:**
Reset migrations:

```bash
# ⚠️ This deletes all data
npm run prisma:migrate reset
```

Or manually:

```bash
# Drop shadow database
docker exec -it kanban_postgres psql -U kanban_user -c "DROP DATABASE IF EXISTS kanban_db_shadow;"

# Reset main database
docker compose down -v
docker compose up -d
npm run prisma:migrate
npm run prisma:seed
```

### Issue: Seed script fails

**Symptoms:**

```
Error: Invalid `prisma.user.create()` invocation
```

**Solutions:**

1. Ensure migrations ran successfully:

   ```bash
   npm run prisma:migrate
   ```

2. Check database is empty or reset it:
   ```bash
   npm run prisma:migrate reset
   npm run prisma:seed
   ```

## Redis Issues

### Issue: Redis connection refused

**Symptoms:**

```
Error: connect ECONNREFUSED 127.0.0.1:6379
```

**Solutions:**

1. Verify Redis container is running:

   ```bash
   docker compose ps redis
   ```

2. Check Redis logs:

   ```bash
   docker compose logs redis
   ```

3. Test Redis connection:

   ```bash
   docker exec -it kanban_redis redis-cli ping
   # Should return: PONG
   ```

4. Restart Redis container:
   ```bash
   docker compose restart redis
   ```

## Application Issues

### Issue: Server won't start

**Symptoms:**

```
Error: listen EADDRINUSE: address already in use :::3000
```

**Solutions:**

1. Change PORT in .env:

   ```
   PORT=3001
   ```

2. Or kill process using port 3000:

   ```bash
   # Windows
   netstat -ano | findstr :3000
   taskkill /PID <PID> /F

   # Mac/Linux
   lsof -ti:3000 | xargs kill -9
   ```

### Issue: Worker won't start

**Symptoms:**

```
Worker error: Redis connection failed
```

**Solution:**
Ensure Redis is running and accessible:

```bash
docker compose ps redis
docker exec -it kanban_redis redis-cli ping
```

### Issue: TypeScript compilation errors

**Symptoms:**

```
TSError: ⨯ Unable to compile TypeScript
```

**Solutions:**

1. Check TypeScript version:

   ```bash
   npx tsc --version
   ```

2. Regenerate Prisma Client:

   ```bash
   npm run prisma:generate
   ```

3. Clean and rebuild:
   ```bash
   rm -rf dist/
   npm run build
   ```

## API Issues

### Issue: 401 Unauthorized on protected routes

**Symptoms:**

```json
{
  "error": "Unauthorized",
  "message": "Invalid or expired token"
}
```

**Solutions:**

1. Verify token is valid:

   - Check expiration (access tokens expire in 15 minutes)
   - Ensure token is in format: `Bearer <token>`

2. Get a fresh token:

   ```bash
   curl -X POST http://localhost:3000/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email": "admin@kanban.com", "password": "admin123"}'
   ```

3. Check JWT secrets in .env match what was used to generate tokens

### Issue: 403 Forbidden errors

**Symptoms:**

```json
{
  "error": "Forbidden",
  "message": "Insufficient permissions"
}
```

**Solution:**
Check user role:

- Admin: Full access
- Member: Read-only
- Board-member: Limited to assigned boards

Login with appropriate user:

```bash
# Admin access
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@kanban.com", "password": "admin123"}'
```

### Issue: 429 Too Many Requests

**Symptoms:**

```json
{
  "error": "Too Many Requests",
  "message": "Rate limit exceeded. Please try again later."
}
```

**Solution:**
Wait 60 seconds for rate limit to reset, or:

- Use different IP address
- Increase rate limit in src/middleware/rateLimiter.ts (not recommended for production)

### Issue: 422 Validation Error

**Symptoms:**

```json
{
  "error": "ValidationError",
  "message": "Invalid request data",
  "details": [...]
}
```

**Solution:**
Check request body matches schema:

- Required fields are present
- Data types are correct (strings, numbers, UUIDs)
- Values meet constraints (min length, max length, etc.)

Example valid request:

```json
{
  "title": "My Board",
  "description": "Optional description"
}
```

## Background Processing Issues

### Issue: Cards not being processed

**Symptoms:**

- Card created successfully
- Queue status stuck on "QUEUED"
- No worker logs

**Solutions:**

1. Verify worker is running:

   ```bash
   npm run worker
   ```

2. Check worker logs for errors

3. Verify Redis connection:

   ```bash
   docker exec -it kanban_redis redis-cli ping
   ```

4. Check BullMQ queue in Redis:
   ```bash
   docker exec -it kanban_redis redis-cli
   > KEYS bull:card-enrichment:*
   ```

### Issue: Tasks timing out

**Symptoms:**

```json
{
  "state": "TIMED_OUT",
  "phase": "completed",
  "percent": 100
}
```

**Solution:**
This is expected behavior when TTL is exceeded. Increase TTL when creating cards:

```json
{
  "title": "My Card",
  "columnId": "...",
  "ttl": 120000 // 2 minutes instead of default 60s
}
```

### Issue: Worker crashes during processing

**Symptoms:**

```
Worker error: ...
Process exited
```

**Solutions:**

1. Check worker logs for specific error

2. Verify database connection is stable

3. Ensure enough memory/CPU resources

4. Restart worker:
   ```bash
   npm run worker
   ```

## Performance Issues

### Issue: Slow API responses

**Solutions:**

1. Check database query performance:

   - Enable Prisma query logging
   - Add indexes if needed

2. Verify Redis is responding quickly:

   ```bash
   docker exec -it kanban_redis redis-cli --latency
   ```

3. Check Docker resource allocation:
   - Docker Desktop → Settings → Resources
   - Increase CPU/Memory if needed

### Issue: High memory usage

**Solutions:**

1. Limit worker concurrency in src/lib/queue.ts:

   ```typescript
   concurrency: 2; // Reduce from 5
   ```

2. Adjust BullMQ job retention:
   ```typescript
   removeOnComplete: {
     count: 10,  // Reduce from 100
     age: 300
   }
   ```

## Development Issues

### Issue: Hot reload not working

**Solution:**
Verify nodemon configuration in nodemon.json:

```json
{
  "watch": ["src"],
  "ext": "ts,json",
  "exec": "ts-node src/index.ts"
}
```

### Issue: Environment variables not loading

**Solutions:**

1. Verify .env file exists in project root

2. Check .env file format (no spaces around =):

   ```
   PORT=3000
   DATABASE_URL="postgresql://..."
   ```

3. Restart development server after changing .env

## Testing Issues

### Issue: Swagger docs not loading

**Symptoms:**

- http://localhost:3000/docs returns 404

**Solutions:**

1. Verify server is running on correct port

2. Check Swagger setup in src/config/swagger.ts

3. View raw spec: http://localhost:3000/docs.json

### Issue: Postman requests fail

**Solutions:**

1. Update collection variables:

   - baseUrl: http://localhost:3000
   - accessToken: (get from login response)
   - boardId, columnId, etc.

2. Ensure tokens are fresh (not expired)

3. Check request headers and body format

## Windows-Specific Issues

### Issue: Line ending errors

**Symptoms:**

```
'\r': command not found
```

**Solution:**
Configure Git to handle line endings:

```bash
git config --global core.autocrlf true
```

### Issue: PowerShell execution policy

**Symptoms:**

```
cannot be loaded because running scripts is disabled
```

**Solution:**

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

## macOS/Linux Issues

### Issue: Permission denied on setup.sh

**Solution:**
Make script executable:

```bash
chmod +x setup.sh
./setup.sh
```

## Getting Help

If you're still experiencing issues:

1. **Check logs:**

   - API server: Check console output
   - Worker: Check worker process logs
   - Docker: `docker compose logs`

2. **Verify setup:**

   - Run through SETUP.md step by step
   - Check CHECKLIST.md for missed steps

3. **Test components individually:**

   - Database: Connect with psql
   - Redis: Test with redis-cli
   - API: Use health check endpoint

4. **Clean slate:**

   ```bash
   # Stop everything
   docker compose down -v
   rm -rf node_modules dist

   # Fresh install
   npm install
   docker compose up -d
   npm run prisma:generate
   npm run prisma:migrate
   npm run prisma:seed
   npm run dev
   ```

## Common Error Messages

| Error                 | Likely Cause          | Solution                    |
| --------------------- | --------------------- | --------------------------- |
| ECONNREFUSED          | Service not running   | Start Docker containers     |
| EADDRINUSE            | Port already in use   | Change port or kill process |
| Invalid token         | Token expired/invalid | Get fresh token via login   |
| Validation failed     | Wrong data format     | Check request body schema   |
| Rate limit exceeded   | Too many requests     | Wait or use different IP    |
| Cannot find module    | Missing dependencies  | Run npm install             |
| Prisma Client missing | Client not generated  | Run prisma:generate         |

## Debug Mode

Enable verbose logging:

1. **Prisma queries:**

   ```typescript
   // In src/lib/prisma.ts
   log: ["query", "info", "warn", "error"];
   ```

2. **Express debugging:**

   ```bash
   DEBUG=express:* npm run dev
   ```

3. **Redis operations:**

   ```bash
   docker exec -it kanban_redis redis-cli MONITOR
   ```

4. **BullMQ jobs:**
   ```typescript
   // Worker emits detailed events
   worker.on("active", (job) => console.log("Active:", job.id));
   worker.on("progress", (job, progress) => console.log("Progress:", progress));
   ```
