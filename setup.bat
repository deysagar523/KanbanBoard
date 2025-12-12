@echo off
echo Advanced Kanban Backend - Quick Setup
echo ========================================
echo.

REM Check if Docker is running
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo Docker is not running. Please start Docker Desktop first.
    exit /b 1
)

echo Docker is running
echo.

REM Start Docker containers
echo Starting PostgreSQL and Redis...
docker compose up -d

REM Wait for services to be ready
echo Waiting for database to be ready...
timeout /t 5 /nobreak >nul

REM Generate Prisma Client
echo Generating Prisma Client...
call npm run prisma:generate

REM Run migrations
echo Running database migrations...
call npm run prisma:migrate

REM Seed database
echo Seeding database with test data...
call npm run prisma:seed

echo.
echo Setup complete!
echo.
echo Test Credentials:
echo    Admin: admin@kanban.com / admin123
echo    Member: member@kanban.com / member123
echo.
echo Next Steps:
echo    1. Start API server:     npm run dev
echo    2. Start worker:         npm run worker (in new terminal)
echo    3. View docs:            http://localhost:3000/docs
echo.
pause
