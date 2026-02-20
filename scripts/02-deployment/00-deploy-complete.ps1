# Kivity Cloud Deployment Script (PowerShell)
Write-Host "🚀 Kivity Cloud Deployment Script" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan

# Step 1: Database Setup
Write-Host "`nStep 1: Database Setup" -ForegroundColor Yellow
$DATABASE_URL = Read-Host "Enter your Supabase DATABASE_URL"
$env:DATABASE_URL = $DATABASE_URL

Set-Location backend
Write-Host "Generating Prisma Client..." -ForegroundColor Gray
npx prisma generate

Write-Host "Running database migrations..." -ForegroundColor Gray
npx prisma migrate deploy

Write-Host "✅ Database setup complete!" -ForegroundColor Green

# Step 2: Backend Deployment
Write-Host "`nStep 2: Backend Deployment" -ForegroundColor Yellow
$BACKEND_URL = Read-Host "Enter your Render backend URL"

# Verify backend
Write-Host "Verifying backend..." -ForegroundColor Gray
try {
    $response = Invoke-WebRequest -Uri "$BACKEND_URL/health" -UseBasicParsing
    if ($response.StatusCode -eq 200) {
        Write-Host "✅ Backend is healthy!" -ForegroundColor Green
    }
} catch {
    Write-Host "❌ Backend health check failed!" -ForegroundColor Red
    exit 1
}

# Step 3: Frontend Deployment
Write-Host "`nStep 3: Frontend Deployment" -ForegroundColor Yellow
Set-Location ../kivity-app

$FRONTEND_URL = Read-Host "Enter your Vercel frontend URL"

Write-Host "`n✅ Deployment complete!" -ForegroundColor Green
Write-Host "Frontend: $FRONTEND_URL"
Write-Host "Backend: $BACKEND_URL"
