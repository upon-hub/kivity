#!/bin/bash
# Verification script for cloud deployment

BACKEND_URL="${1:-https://kivity-backend.onrender.com}"
FRONTEND_URL="${2:-https://kivity.vercel.app}"

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo "🔍 Verifying Cloud Deployment"
echo "=========================="
echo ""

# Test Backend
echo -e "${YELLOW}Testing Backend...${NC}"
BACKEND_RESPONSE=$(curl -s "$BACKEND_URL/health" || echo "")
if echo "$BACKEND_RESPONSE" | grep -q '"status":"ok"'; then
    echo -e "${GREEN}✅ Backend: Healthy${NC}"
    echo "   Response: $BACKEND_RESPONSE"
else
    echo -e "${RED}❌ Backend: Unhealthy${NC}"
    echo "   URL: $BACKEND_URL/health"
    echo "   Response: $BACKEND_RESPONSE"
fi

echo ""

# Test Frontend
echo -e "${YELLOW}Testing Frontend...${NC}"
FRONTEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$FRONTEND_URL")
if [ "$FRONTEND_STATUS" = "200" ]; then
    echo -e "${GREEN}✅ Frontend: Accessible (HTTP $FRONTEND_STATUS)${NC}"
else
    echo -e "${RED}❌ Frontend: Not accessible (HTTP $FRONTEND_STATUS)${NC}"
fi

echo ""
echo "Backend URL: $BACKEND_URL"
echo "Frontend URL: $FRONTEND_URL"
