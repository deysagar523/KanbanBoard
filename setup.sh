#!/bin/bash

echo "🚀 Advanced Kanban Backend - Quick Setup"
echo "========================================"
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker Desktop first."
    exit 1
fi

echo "✅ Docker is running"
echo ""

# Start Docker containers
echo "📦 Starting PostgreSQL and Redis..."
docker compose up -d

# Wait for services to be ready
echo "⏳ Waiting for database to be ready..."
sleep 5

# Generate Prisma Client
echo "🔧 Generating Prisma Client..."
npm run prisma:generate

# Run migrations
echo "🗄️  Running database migrations..."
npm run prisma:migrate

# Seed database
echo "🌱 Seeding database with test data..."
npm run prisma:seed

echo ""
echo "✅ Setup complete!"
echo ""
echo "📝 Test Credentials:"
echo "   Admin: admin@kanban.com / admin123"
echo "   Member: member@kanban.com / member123"
echo ""
echo "🎯 Next Steps:"
echo "   1. Start API server:     npm run dev"
echo "   2. Start worker:         npm run worker (in new terminal)"
echo "   3. View docs:            http://localhost:3000/docs"
echo ""
