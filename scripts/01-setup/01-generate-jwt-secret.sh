#!/bin/bash
# Step 1: Generate JWT Secret for Backend
# Usage: ./01-generate-jwt-secret.sh

echo "🔐 Step 1: Generating JWT Secret"
echo "================================"
echo ""

# Check if openssl is available
if ! command -v openssl &> /dev/null; then
    echo "❌ Error: openssl is not installed"
    echo "Install openssl or use the PowerShell version: 01-generate-jwt-secret.ps1"
    exit 1
fi

# Generate secret
SECRET=$(openssl rand -base64 32)

echo "✅ Generated JWT Secret:"
echo ""
echo "$SECRET"
echo ""
echo "📝 Next Steps:"
echo "1. Copy the secret above"
echo "2. Add it to Render Dashboard → Environment Variables"
echo "3. Variable name: JWT_SECRET"
echo ""
