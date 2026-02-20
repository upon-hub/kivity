#!/bin/bash
# Step 5: Configure CORS
# Usage: ./05-configure-cors.sh [FRONTEND_URL]

echo "🔧 Step 5: CORS Configuration"
echo "============================"
echo ""

# Get FRONTEND_URL
if [ -z "$1" ]; then
    read -p "Enter your Vercel frontend URL: " FRONTEND_URL
else
    FRONTEND_URL="$1"
fi

if [ -z "$FRONTEND_URL" ]; then
    echo "❌ Error: Frontend URL is required"
    exit 1
fi

# Remove trailing slash if present
FRONTEND_URL="${FRONTEND_URL%/}"

echo "📋 Manual CORS Configuration Steps:"
echo ""
echo "1. Go to https://dashboard.render.com"
echo "2. Select your backend service (kivity-backend)"
echo "3. Go to 'Environment' tab"
echo "4. Add/Update environment variable:"
echo ""
echo "   Key: FRONTEND_URL"
echo "   Value: $FRONTEND_URL"
echo ""
echo "5. Render will automatically redeploy"
echo "6. Wait for redeployment to complete"
echo ""
read -p "Press Enter after CORS is configured..."

echo ""
echo "✅ CORS configuration complete!"
echo ""
echo "🔍 Testing CORS..."
echo "   Backend should now accept requests from: $FRONTEND_URL"
echo ""
echo "📝 Next: Run verification script"
echo "   ../03-verification/06-verify-deployment.sh $FRONTEND_URL"
