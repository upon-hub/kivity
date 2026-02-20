#!/bin/bash
# Utility: Test Frontend Accessibility
# Usage: ./test-frontend.sh [FRONTEND_URL]

FRONTEND_URL="${1:-https://kivity.vercel.app}"
FRONTEND_URL="${FRONTEND_URL%/}"

echo "🔍 Testing Frontend Accessibility"
echo "=================================="
echo ""
echo "URL: $FRONTEND_URL"
echo ""

status_code=$(curl -s -o /dev/null -w "%{http_code}" "$FRONTEND_URL")

if [ "$status_code" = "200" ]; then
    echo "✅ Status: Accessible (HTTP $status_code)"
    echo "Visit: $FRONTEND_URL"
else
    echo "⚠️  Status: HTTP $status_code"
    echo "This might be normal if authentication is required"
    echo "Please verify manually: $FRONTEND_URL"
fi
