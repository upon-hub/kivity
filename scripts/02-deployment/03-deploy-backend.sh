#!/bin/bash
# Step 3: Backend Deployment Instructions (Render)
# Usage: ./03-deploy-backend.sh

echo "🚀 Step 3: Backend Deployment (Render)"
echo "======================================"
echo ""

echo "📋 Manual Deployment Steps:"
echo ""
echo "1. Go to https://dashboard.render.com"
echo "2. Click 'New +' → 'Web Service'"
echo "3. Connect your GitHub repository"
echo "4. Configure the service:"
echo "   - Name: kivity-backend"
echo "   - Root Directory: backend"
echo "   - Build Command: npm ci && npx prisma generate && npm run build"
echo "   - Start Command: npm start"
echo "   - Instance Type: Free (or paid for better performance)"
echo ""
echo "5. Set Environment Variables:"
echo "   - DATABASE_URL: [Your Supabase connection string]"
echo "   - JWT_SECRET: [Generated from 01-generate-jwt-secret.sh]"
echo "   - PORT: 10000"
echo ""
echo "6. Click 'Create Web Service'"
echo "7. Wait for deployment (5-10 minutes)"
echo ""
read -p "Press Enter after backend is deployed..."

read -p "Enter your Render backend URL (e.g., https://kivity-backend.onrender.com): " BACKEND_URL

if [ -z "$BACKEND_URL" ]; then
    echo "❌ Error: Backend URL is required"
    exit 1
fi

# Remove trailing slash if present
BACKEND_URL="${BACKEND_URL%/}"

echo ""
echo "🔍 Verifying backend..."
BACKEND_RESPONSE=$(curl -s "$BACKEND_URL/health" || echo "")

if echo "$BACKEND_RESPONSE" | grep -q '"status":"ok"'; then
    echo "✅ Backend is healthy!"
    echo "   Response: $BACKEND_RESPONSE"
    echo ""
    echo "📝 Save this URL for frontend deployment:"
    echo "   BACKEND_URL=$BACKEND_URL"
    echo ""
    echo "Next: Proceed to frontend deployment: ../04-deploy-frontend.sh"
else
    echo "❌ Backend health check failed!"
    echo "   URL: $BACKEND_URL/health"
    echo "   Response: $BACKEND_RESPONSE"
    echo ""
    echo "Please check:"
    echo "1. Render deployment logs"
    echo "2. Environment variables are set correctly"
    echo "3. Database connection is working"
    exit 1
fi
