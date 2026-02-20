#!/bin/bash
# Step 4: Frontend Deployment Instructions (Vercel)
# Usage: ./04-deploy-frontend.sh [BACKEND_URL]

echo "🌐 Step 4: Frontend Deployment (Vercel)"
echo "========================================"
echo ""

# Get BACKEND_URL
if [ -z "$1" ]; then
    read -p "Enter your Render backend URL: " BACKEND_URL
else
    BACKEND_URL="$1"
fi

if [ -z "$BACKEND_URL" ]; then
    echo "❌ Error: Backend URL is required"
    exit 1
fi

# Remove trailing slash if present
BACKEND_URL="${BACKEND_URL%/}"

echo "📋 Manual Deployment Steps:"
echo ""
echo "1. Go to https://vercel.com/dashboard"
echo "2. Click 'Add New' → 'Project'"
echo "3. Import your GitHub repository"
echo "4. Configure the project:"
echo "   - Root Directory: kivity-app"
echo "   - Framework Preset: Create React App (auto-detected)"
echo "   - Build Command: npm run build (default)"
echo ""
echo "5. Set Environment Variables:"
echo "   - REACT_APP_API_URL: $BACKEND_URL"
echo "   (Important: No trailing slash!)"
echo ""
echo "6. Click 'Deploy'"
echo "7. Wait for deployment (2-5 minutes)"
echo ""
read -p "Press Enter after frontend is deployed..."

read -p "Enter your Vercel frontend URL (e.g., https://kivity.vercel.app): " FRONTEND_URL

if [ -z "$FRONTEND_URL" ]; then
    echo "❌ Error: Frontend URL is required"
    exit 1
fi

# Remove trailing slash if present
FRONTEND_URL="${FRONTEND_URL%/}"

echo ""
echo "🔍 Verifying frontend..."
FRONTEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$FRONTEND_URL")

if [ "$FRONTEND_STATUS" = "200" ]; then
    echo "✅ Frontend is accessible (HTTP $FRONTEND_STATUS)"
    echo ""
    echo "📝 Next Step: Update CORS configuration"
    echo "   Run: ../05-configure-cors.sh $FRONTEND_URL"
else
    echo "⚠️  Frontend returned HTTP $FRONTEND_STATUS"
    echo "   This might be normal if the page requires authentication"
    echo "   Please verify manually by visiting: $FRONTEND_URL"
fi

echo ""
echo "Frontend URL: $FRONTEND_URL"
echo "Backend URL: $BACKEND_URL"
