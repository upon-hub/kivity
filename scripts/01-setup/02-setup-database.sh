#!/bin/bash
# Step 2: Setup Database (Supabase)
# Usage: ./02-setup-database.sh [DATABASE_URL]

set -e

echo "🗄️  Step 2: Database Setup"
echo "============================"
echo ""

# Get DATABASE_URL
if [ -z "$1" ]; then
    read -p "Enter your Supabase DATABASE_URL: " DATABASE_URL
else
    DATABASE_URL="$1"
fi

if [ -z "$DATABASE_URL" ]; then
    echo "❌ Error: DATABASE_URL is required"
    exit 1
fi

export DATABASE_URL

# Check if we're in the right directory
if [ ! -d "backend" ]; then
    echo "❌ Error: backend directory not found"
    echo "Please run this script from the project root directory"
    exit 1
fi

cd backend

# Check prerequisites
if ! command -v node &> /dev/null; then
    echo "❌ Error: Node.js is not installed"
    exit 1
fi

if ! command -v npx &> /dev/null; then
    echo "❌ Error: npx is not installed"
    exit 1
fi

echo "📦 Generating Prisma Client..."
npx prisma generate

echo ""
echo "🔄 Running database migrations..."
npx prisma migrate deploy

echo ""
echo "✅ Database setup complete!"
echo ""
echo "📝 Next Steps:"
echo "1. Verify database connection: npx prisma studio"
echo "2. Proceed to backend deployment: ../02-deployment/03-deploy-backend.sh"
echo ""
