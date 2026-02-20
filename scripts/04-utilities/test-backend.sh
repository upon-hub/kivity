#!/bin/bash
# Utility: Test Backend Health Endpoint
# Usage: ./test-backend.sh [BACKEND_URL]

BACKEND_URL="${1:-https://kivity-backend.onrender.com}"
BACKEND_URL="${BACKEND_URL%/}"

echo "🔍 Testing Backend Health"
echo "========================"
echo ""
echo "URL: $BACKEND_URL/health"
echo ""

response=$(curl -s "$BACKEND_URL/health")
status_code=$(curl -s -o /dev/null -w "%{http_code}" "$BACKEND_URL/health")

if [ "$status_code" = "200" ]; then
    echo "✅ Status: Healthy (HTTP $status_code)"
    echo "Response: $response"
else
    echo "❌ Status: Unhealthy (HTTP $status_code)"
    echo "Response: $response"
    exit 1
fi
