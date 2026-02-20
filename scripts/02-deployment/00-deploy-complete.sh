#!/bin/bash
set -e

echo "🚀 Kivity Cloud Deployment Script"
echo "================================"

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check prerequisites
echo -e "${YELLOW}Checking prerequisites...${NC}"
command -v node >/dev/null 2>&1 || { echo -e "${RED}Node.js is required but not installed.${NC}" >&2; exit 1; }
command -v git >/dev/null 2>&1 || { echo -e "${RED}Git is required but not installed.${NC}" >&2; exit 1; }

# Step 1: Database Setup
echo -e "\n${YELLOW}Step 1: Database Setup${NC}"
read -p "Enter your Supabase DATABASE_URL: " DATABASE_URL
export DATABASE_URL

cd backend
echo "Generating Prisma Client..."
npx prisma generate

echo "Running database migrations..."
npx prisma migrate deploy

echo -e "${GREEN}✅ Database setup complete!${NC}"

# Step 2: Backend Deployment
echo -e "\n${YELLOW}Step 2: Backend Deployment${NC}"
read -p "Enter your Render service name (or press Enter to skip): " RENDER_SERVICE

if [ ! -z "$RENDER_SERVICE" ]; then
    echo "Backend deployment instructions:"
    echo "1. Go to https://dashboard.render.com"
    echo "2. Create new Web Service"
    echo "3. Connect GitHub repository"
    echo "4. Set Root Directory: backend"
    echo "5. Set Environment Variables:"
    echo "   - DATABASE_URL: $DATABASE_URL"
    echo "   - JWT_SECRET: [Generate with: openssl rand -base64 32]"
    echo "   - PORT: 10000"
    read -p "Press Enter after backend is deployed..."
    read -p "Enter your Render backend URL: " BACKEND_URL
else
    read -p "Enter your existing Render backend URL: " BACKEND_URL
fi

# Verify backend
echo "Verifying backend..."
BACKEND_HEALTH=$(curl -s "$BACKEND_URL/health" | grep -o '"status":"ok"' || echo "")
if [ -z "$BACKEND_HEALTH" ]; then
    echo -e "${RED}❌ Backend health check failed!${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Backend is healthy!${NC}"

# Step 3: Frontend Deployment
echo -e "\n${YELLOW}Step 3: Frontend Deployment${NC}"
cd ../kivity-app

echo "Frontend deployment instructions:"
echo "1. Go to https://vercel.com/dashboard"
echo "2. Import GitHub repository"
echo "3. Set Root Directory: kivity-app"
echo "4. Set Environment Variables:"
echo "   - REACT_APP_API_URL: $BACKEND_URL"
read -p "Press Enter after frontend is deployed..."
read -p "Enter your Vercel frontend URL: " FRONTEND_URL

# Update backend CORS
echo -e "\n${YELLOW}Updating backend CORS...${NC}"
echo "Go to Render Dashboard → Environment → Add FRONTEND_URL=$FRONTEND_URL"

echo -e "\n${GREEN}✅ Deployment complete!${NC}"
echo "Frontend: $FRONTEND_URL"
echo "Backend: $BACKEND_URL"
