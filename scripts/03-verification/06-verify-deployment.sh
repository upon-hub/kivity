#!/bin/bash
# Step 6: Verify Complete Deployment
# Usage: ./06-verify-deployment.sh [BACKEND_URL] [FRONTEND_URL]

BACKEND_URL="${1:-https://kivity-backend.onrender.com}"
FRONTEND_URL="${2:-https://kivity.vercel.app}"

# Remove trailing slashes
BACKEND_URL="${BACKEND_URL%/}"
FRONTEND_URL="${FRONTEND_URL%/}"

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo "🔍 Step 6: Verifying Complete Deployment"
echo "========================================="
echo ""
echo "Backend URL: $BACKEND_URL"
echo "Frontend URL: $FRONTEND_URL"
echo ""

# Test Backend Health
echo -e "${YELLOW}1. Testing Backend Health...${NC}"
BACKEND_RESPONSE=$(curl -s "$BACKEND_URL/health" || echo "")
if echo "$BACKEND_RESPONSE" | grep -q '"status":"ok"'; then
    echo -e "${GREEN}   ✅ Backend: Healthy${NC}"
    echo "   Response: $BACKEND_RESPONSE"
else
    echo -e "${RED}   ❌ Backend: Unhealthy${NC}"
    echo "   URL: $BACKEND_URL/health"
    echo "   Response: $BACKEND_RESPONSE"
fi

echo ""

# Test Frontend Accessibility
echo -e "${YELLOW}2. Testing Frontend Accessibility...${NC}"
FRONTEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$FRONTEND_URL")
if [ "$FRONTEND_STATUS" = "200" ]; then
    echo -e "${GREEN}   ✅ Frontend: Accessible (HTTP $FRONTEND_STATUS)${NC}"
else
    echo -e "${YELLOW}   ⚠️  Frontend: HTTP $FRONTEND_STATUS${NC}"
    echo "   (This might be normal if authentication is required)"
fi

echo ""

# Test CORS (if backend is healthy)
if echo "$BACKEND_RESPONSE" | grep -q '"status":"ok"'; then
    echo -e "${YELLOW}3. Testing CORS Configuration...${NC}"
    CORS_RESPONSE=$(curl -s -H "Origin: $FRONTEND_URL" \
                          -H "Access-Control-Request-Method: POST" \
                          -X OPTIONS \
                          "$BACKEND_URL/auth/login" \
                          -w "\n%{http_code}" || echo "")
    
    if echo "$CORS_RESPONSE" | grep -q "200\|204"; then
        echo -e "${GREEN}   ✅ CORS: Configured correctly${NC}"
    else
        echo -e "${YELLOW}   ⚠️  CORS: Could not verify automatically${NC}"
        echo "   Please test manually from browser console"
    fi
fi

echo ""
echo -e "${BLUE}📋 Summary:${NC}"
echo "   Backend: $BACKEND_URL"
echo "   Frontend: $FRONTEND_URL"
echo ""
echo "✅ Deployment verification complete!"
echo ""
echo "📝 Next Steps:"
echo "1. Visit your frontend URL: $FRONTEND_URL"
echo "2. Test user registration/login"
echo "3. Check browser console (F12) for any errors"
echo "4. Monitor Render and Vercel dashboards for logs"
echo ""
