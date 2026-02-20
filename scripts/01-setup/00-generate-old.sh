#!/bin/bash
# Generate a secure JWT secret

echo "Generating JWT Secret..."
SECRET=$(openssl rand -base64 32)
echo ""
echo "✅ Generated JWT Secret:"
echo "$SECRET"
echo ""
echo "Add this to your Render environment variables as JWT_SECRET"
