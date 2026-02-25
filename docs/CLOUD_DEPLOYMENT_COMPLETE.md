# Complete Cloud Deployment Guide - Kivity Platform

**Version:** 2.0.0  
**Last Updated:** February 2026  
**Architecture:** Self-Hosted Node.js + PostgreSQL → Cloud Services Migration

---

## 📋 Table of Contents

1. [System Overview](#system-overview)
2. [Architecture Diagram](#architecture-diagram)
3. [Prerequisites](#prerequisites)
4. [Step-by-Step Deployment](#step-by-step-deployment)
5. [Environment Configuration](#environment-configuration)
6. [Automated Deployment Scripts](#automated-deployment-scripts)
7. [Verification & Testing](#verification--testing)
8. [Troubleshooting](#troubleshooting)
9. [Maintenance & Updates](#maintenance--updates)

---

## 🏗️ System Overview

### Current Architecture (v2.0.0)
- **Frontend**: React 18 + TypeScript + Material-UI
- **Backend**: Node.js + Express + Prisma ORM
- **Database**: PostgreSQL (via Supabase)
- **Authentication**: Supabase Auth
- **Deployment**: Cloud-native (Vercel + Render + Supabase)

### Cloud Services Stack
```
┌─────────────────────────────────────────────────────────┐
│                    CLIENT LAYER                        │
│  Web Browser / Mobile App (React SPA)                  │
└───────────────────┬───────────────────────────────────┘
                    │ HTTPS
                    ▼
┌─────────────────────────────────────────────────────────┐
│              FRONTEND (Vercel)                        │
│  - Static hosting + CDN                               │
│  - Automatic HTTPS                                     │
│  - Global edge network                                │
└───────────────────┬───────────────────────────────────┘
                    │ REST API (HTTPS)
                    ▼
┌─────────────────────────────────────────────────────────┐
│              BACKEND (Render)                         │
│  - Node.js + Express                                  │
│  - Auto-scaling                                       │
│  - Health checks                                      │
└───────────────────┬───────────────────────────────────┘
                    │ PostgreSQL Connection
                    ▼
┌─────────────────────────────────────────────────────────┐
│            DATABASE (Supabase)                        │
│  - Managed PostgreSQL                                 │
│  - Automatic backups                                 │
│  - Connection pooling                                │
└───────────────────────────────────────────────────────┘
```

---

## 📐 Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                         USER DEVICES                               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐        │
│  │   Web    │  │  Mobile  │  │  Tablet  │  │   PWA    │        │
│  │ Browser  │  │   App    │  │   App    │  │ Install  │        │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘        │
└───────┼─────────────┼─────────────┼─────────────┼──────────────┘
        │             │             │             │
        └─────────────┴─────────────┴─────────────┘
                      │ HTTPS
                      ▼
        ┌─────────────────────────────┐
        │   VERCEL (Frontend)        │
        │  - React Build             │
        │  - CDN Distribution       │
        │  - Edge Functions         │
        └─────────────┬─────────────┘
                      │ REST API
                      │ (HTTPS)
                      ▼
        ┌─────────────────────────────┐
        │   RENDER (Backend)        │
        │  - Express Server         │
        │  - JWT Authentication     │
        │  - API Routes             │
        └─────────────┬─────────────┘
                      │ PostgreSQL
                      │ (SSL)
                      ▼
        ┌─────────────────────────────┐
        │   SUPABASE (Database & Auth)       │
        │  - PostgreSQL 15+          │
        │  - Connection Pooling      │
        │  - Automatic Backups       │
        │  - Authentication API      │
        └─────────────────────────────┘
```

---

## ✅ Prerequisites

### Required Accounts
- [ ] GitHub Account (for repository hosting)
- [ ] [Vercel Account](https://vercel.com/signup) (Free tier available)
- [ ] [Render Account](https://render.com/signup) (Free tier available)
- [ ] [Supabase Account](https://supabase.com/signup) (Free tier available)

### Required Tools (Local Development)
- [ ] Node.js 20+ installed
- [ ] Git installed
- [ ] Code editor (VS Code recommended)

### Repository Setup
- [ ] Code pushed to GitHub repository
- [ ] Repository is public OR connected to your accounts

---

## 🚀 Step-by-Step Deployment

### Phase 1: Database Setup (Supabase)

#### Step 1.1: Create Supabase Project

**Manual Steps:**
1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Click **"New Project"**
3. Fill in:
   - **Name**: `kivity-production` (or your preferred name)
   - **Database Password**: Generate a strong password (save this!)
   - **Region**: Choose closest to your users
   - **Pricing Plan**: Free (or Pro if needed)

**Automated Command:**
```bash
# Note: Supabase CLI can be used for automation
# Install Supabase CLI first:
npm install -g supabase

# Login to Supabase
supabase login

# Create project (requires Supabase CLI and API token)
# This is typically done via dashboard for first-time setup
```

#### Step 1.2: Get Database Connection String

**Manual Steps:**
1. In Supabase Dashboard, go to **Project Settings** → **Database**
2. Find **Connection String** section
3. Copy the **URI** format connection string
4. It looks like: `postgresql://postgres:[YOUR-PASSWORD]@db.xxxx.supabase.co:5432/postgres`
5. Replace `[YOUR-PASSWORD]` with your actual password

**Automated Script:**
```bash
# Save connection string to environment variable
# Windows PowerShell:
$env:DATABASE_URL = "postgresql://postgres:YOUR_PASSWORD@db.xxxx.supabase.co:5432/postgres"

# Linux/Mac:
export DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@db.xxxx.supabase.co:5432/postgres"
```

#### Step 1.3: Run Database Migrations

**Automated Command:**
```bash
cd backend

# Set database URL
# Windows PowerShell:
$env:DATABASE_URL = "postgresql://postgres:YOUR_PASSWORD@db.xxxx.supabase.co:5432/postgres"

# Linux/Mac:
export DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@db.xxxx.supabase.co:5432/postgres"

# Generate Prisma Client
npx prisma generate

# Run migrations
npx prisma migrate deploy

# Verify connection
npx prisma db pull
```

**Expected Output:**
```
✅ Database connection successful
✅ Migrations applied
```

---

### Phase 2: Backend Deployment (Render)

#### Step 2.1: Prepare Backend Configuration

**Update CORS Configuration:**

The backend needs to allow requests from your Vercel frontend domain. Update `backend/src/app.ts`:

```typescript
// backend/src/app.ts
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import authRoutes from './routes/authRoutes';
import adminRoutes from './routes/adminRoutes';

const app = express();

// CORS Configuration - Allow frontend domain
const corsOptions = {
  origin: process.env.FRONTEND_URL || '*', // Set to your Vercel URL in production
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(express.json());
app.use(cors(corsOptions)); // Updated CORS
app.use(helmet());
app.use(morgan('dev'));

// ... rest of the code
```

**Create Environment File Template:**

Create `backend/.env.example`:
```bash
# Database
DATABASE_URL=postgresql://postgres:password@localhost:5432/kivity

# JWT Secret (generate a strong random string)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Server Port
PORT=3001

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:3000
```

#### Step 2.2: Deploy to Render

**Manual Steps:**
1. Go to [Render Dashboard](https://dashboard.render.com)
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub repository
4. Configure:
   - **Name**: `kivity-backend`
   - **Root Directory**: `backend`
   - **Environment**: `Node`
   - **Build Command**: `npm ci && npx prisma generate && npm run build`
   - **Start Command**: `npm start`
   - **Instance Type**: Free (or paid for better performance)

5. **Environment Variables** (add these):
   ```
   DATABASE_URL = [Your Supabase connection string]
   JWT_SECRET = [Generate random string: openssl rand -base64 32]
   PORT = 10000
   FRONTEND_URL = [Your Vercel URL - will add after frontend deploy]
   ```

6. Click **"Create Web Service"**
7. Wait for deployment (5-10 minutes)
8. Copy the **Service URL** (e.g., `https://kivity-backend.onrender.com`)

**Automated via Render.yaml:**

The project already includes `backend/render.yaml`. You can use Render's Blueprint feature:

1. In Render Dashboard, select **"New +"** → **"Blueprint"**
2. Connect your GitHub repository
3. Render will detect `render.yaml` and auto-configure
4. You'll still need to set environment variables manually in the dashboard

**Render.yaml Configuration:**
```yaml
services:
  - type: web
    name: kivity-backend
    env: node
    plan: free
    buildCommand: npm ci && npx prisma generate && npm run build
    startCommand: npm start
    envVars:
      - key: PORT
        value: 10000
      - key: DATABASE_URL
        sync: false  # Set manually in dashboard
      - key: JWT_SECRET
        generateValue: true  # Auto-generate
      - key: FRONTEND_URL
        sync: false  # Set after frontend deploy
```

#### Step 2.3: Verify Backend Deployment

**Test Health Endpoint:**
```bash
# Replace with your Render URL
curl https://kivity-backend.onrender.com/health

# Expected response:
# {"status":"ok","timestamp":"2026-02-15T..."}
```

**Automated Verification Script:**
```bash
# Create verify-backend.sh
#!/bin/bash
BACKEND_URL="${1:-https://kivity-backend.onrender.com}"

echo "Testing backend health endpoint..."
response=$(curl -s -o /dev/null -w "%{http_code}" "$BACKEND_URL/health")

if [ "$response" = "200" ]; then
    echo "✅ Backend is healthy!"
    curl "$BACKEND_URL/health"
else
    echo "❌ Backend health check failed (HTTP $response)"
    exit 1
fi
```

---

### Phase 3: Frontend Deployment (Vercel)

#### Step 3.1: Prepare Frontend Configuration

**Update API Configuration:**

Ensure `kivity-app/src/services/api.ts` uses environment variable:

```typescript
// kivity-app/src/services/api.ts
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// ... rest of the code
```

**Create Environment File Template:**

Create `kivity-app/.env.production.example`:
```bash
# Backend API URL (no trailing slash)
REACT_APP_API_URL=https://kivity-backend.onrender.com

# App Configuration
REACT_APP_NAME=Kivity
REACT_APP_VERSION=2.0.0
REACT_APP_ENVIRONMENT=production
```

#### Step 3.2: Deploy to Vercel

**Option A: Via Vercel Dashboard (Recommended for first-time)**

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Click **"Add New..."** → **"Project"**
3. Import your GitHub repository
4. Configure:
   - **Framework Preset**: Create React App (auto-detected)
   - **Root Directory**: `kivity-app` (click "Edit" to change)
   - **Build Command**: `npm run build` (default)
   - **Output Directory**: `build` (default)

5. **Environment Variables** (add these):
   ```
   REACT_APP_API_URL = https://kivity-backend.onrender.com
   REACT_APP_NAME = Kivity
   REACT_APP_VERSION = 2.0.0
   REACT_APP_ENVIRONMENT = production
   ```

6. Click **"Deploy"**
7. Wait for deployment (2-5 minutes)
8. Copy your **Deployment URL** (e.g., `https://kivity.vercel.app`)

**Option B: Via Vercel CLI (Automated)**

```bash
# Install Vercel CLI
npm install -g vercel

# Login to Vercel
vercel login

# Navigate to frontend directory
cd kivity-app

# Deploy to production
vercel --prod

# Follow prompts:
# - Set up and deploy? Yes
# - Which scope? [Your account]
# - Link to existing project? No (first time) or Yes (updates)
# - Project name? kivity-app
# - Directory? ./
# - Override settings? No

# Set environment variables
vercel env add REACT_APP_API_URL production
# Enter: https://kivity-backend.onrender.com

vercel env add REACT_APP_NAME production
# Enter: Kivity

# Redeploy with new env vars
vercel --prod
```

**Option C: Via vercel.json (Configuration File)**

The project already includes `kivity-app/vercel.json`. Vercel will use this automatically.

#### Step 3.3: Update Backend CORS

After frontend is deployed, update backend CORS to allow your Vercel domain:

1. Go to Render Dashboard → Your Backend Service → **Environment**
2. Add/Update: `FRONTEND_URL = https://your-app.vercel.app`
3. Render will automatically redeploy

**Or via Render CLI:**
```bash
# Install Render CLI
npm install -g render-cli

# Update environment variable
render env:set FRONTEND_URL=https://your-app.vercel.app --service kivity-backend
```

#### Step 3.4: Verify Frontend Deployment

**Test Frontend:**
1. Visit your Vercel URL
2. Open browser DevTools (F12) → Console
3. Check for any errors
4. Try logging in or registering

**Automated Verification:**
```bash
# Create verify-frontend.sh
#!/bin/bash
FRONTEND_URL="${1:-https://your-app.vercel.app}"

echo "Testing frontend deployment..."
response=$(curl -s -o /dev/null -w "%{http_code}" "$FRONTEND_URL")

if [ "$response" = "200" ]; then
    echo "✅ Frontend is accessible!"
    echo "Visit: $FRONTEND_URL"
else
    echo "❌ Frontend check failed (HTTP $response)"
    exit 1
fi
```

---

## 🔧 Environment Configuration

### Backend Environment Variables (Render)

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `DATABASE_URL` | Supabase PostgreSQL connection string | `postgresql://postgres:pass@db.xxx.supabase.co:5432/postgres` | ✅ Yes |
| `JWT_SECRET` | Secret key for JWT token signing | Random 32+ character string | ✅ Yes |
| `PORT` | Server port (Render sets this automatically) | `10000` | ✅ Yes |
| `FRONTEND_URL` | Frontend URL for CORS | `https://kivity.vercel.app` | ✅ Yes |
| `NODE_ENV` | Node environment | `production` | Optional |

**Generate JWT Secret:**
```bash
# Linux/Mac:
openssl rand -base64 32

# Windows PowerShell:
-join ((65..90) + (97..122) + (48..57) | Get-Random -Count 32 | % {[char]$_})
```

### Frontend Environment Variables (Vercel)

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `REACT_APP_API_URL` | Backend API URL (no trailing slash) | `https://kivity-backend.onrender.com` | ✅ Yes |
| `REACT_APP_NAME` | Application name | `Kivity` | Optional |
| `REACT_APP_VERSION` | Application version | `2.0.0` | Optional |
| `REACT_APP_ENVIRONMENT` | Environment name | `production` | Optional |

---

## 🤖 Automated Deployment Scripts

### Complete Deployment Script

Create `scripts/deploy-cloud.sh`:

```bash
#!/bin/bash
set -e

echo "🚀 Kivity Cloud Deployment Script"
echo "================================"

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check prerequisites
echo -e "${YELLOW}Checking prerequisites...${NC}"
command -v node >/dev/null 2>&1 || { echo -e "${RED}Node.js is required but not installed.${NC}" >&2; exit 1; }
command -v git >/dev/null 2>&1 || { echo -e "${RED}Git is required but not installed.${NC}" >&2; exit 1; }

# Step 1: Database Setup
echo -e "\n${YELLOW}Step 1: Database Setup${NC}"
read -p "Enter your Supabase DATABASE_URL: " DATABASE_URL
export DATABASE_URL

cd backend
echo "Generating Prisma Client..."
npx prisma generate

echo "Running database migrations..."
npx prisma migrate deploy

echo -e "${GREEN}✅ Database setup complete!${NC}"

# Step 2: Backend Deployment
echo -e "\n${YELLOW}Step 2: Backend Deployment${NC}"
read -p "Enter your Render service name (or press Enter to skip): " RENDER_SERVICE

if [ ! -z "$RENDER_SERVICE" ]; then
    echo "Backend deployment instructions:"
    echo "1. Go to https://dashboard.render.com"
    echo "2. Create new Web Service"
    echo "3. Connect GitHub repository"
    echo "4. Set Root Directory: backend"
    echo "5. Set Environment Variables:"
    echo "   - DATABASE_URL: $DATABASE_URL"
    echo "   - JWT_SECRET: [Generate with: openssl rand -base64 32]"
    echo "   - PORT: 10000"
    read -p "Press Enter after backend is deployed..."
    read -p "Enter your Render backend URL: " BACKEND_URL
else
    read -p "Enter your existing Render backend URL: " BACKEND_URL
fi

# Verify backend
echo "Verifying backend..."
BACKEND_HEALTH=$(curl -s "$BACKEND_URL/health" | grep -o '"status":"ok"' || echo "")
if [ -z "$BACKEND_HEALTH" ]; then
    echo -e "${RED}❌ Backend health check failed!${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Backend is healthy!${NC}"

# Step 3: Frontend Deployment
echo -e "\n${YELLOW}Step 3: Frontend Deployment${NC}"
cd ../kivity-app

echo "Frontend deployment instructions:"
echo "1. Go to https://vercel.com/dashboard"
echo "2. Import GitHub repository"
echo "3. Set Root Directory: kivity-app"
echo "4. Set Environment Variables:"
echo "   - REACT_APP_API_URL: $BACKEND_URL"
read -p "Press Enter after frontend is deployed..."
read -p "Enter your Vercel frontend URL: " FRONTEND_URL

# Update backend CORS
echo -e "\n${YELLOW}Updating backend CORS...${NC}"
echo "Go to Render Dashboard → Environment → Add FRONTEND_URL=$FRONTEND_URL"

echo -e "\n${GREEN}✅ Deployment complete!${NC}"
echo "Frontend: $FRONTEND_URL"
echo "Backend: $BACKEND_URL"
```

**Make executable:**
```bash
chmod +x scripts/deploy-cloud.sh
```

### Windows PowerShell Deployment Script

Create `scripts/deploy-cloud.ps1`:

```powershell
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
```

---

## ✅ Verification & Testing

### End-to-End Testing Checklist

**1. Database Connection**
```bash
cd backend
npx prisma studio
# Should open Prisma Studio showing your database tables
```

**2. Backend API Testing**
```bash
# Health check
curl https://your-backend.onrender.com/health

# Expected: {"status":"ok","timestamp":"..."}

# Test registration endpoint (if public)
curl -X POST https://your-backend.onrender.com/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test123!","displayName":"Test User"}'
```

**3. Frontend Testing**
- [ ] Visit frontend URL
- [ ] Check browser console for errors
- [ ] Test user registration
- [ ] Test user login
- [ ] Test API calls to backend
- [ ] Verify CORS headers (check Network tab)

**4. Integration Testing**
```bash
# Create test script: scripts/test-integration.sh
#!/bin/bash
BACKEND_URL="${1:-https://kivity-backend.onrender.com}"
FRONTEND_URL="${2:-https://kivity.vercel.app}"

echo "Testing Backend..."
BACKEND_STATUS=$(curl -s "$BACKEND_URL/health" | jq -r '.status')
if [ "$BACKEND_STATUS" = "ok" ]; then
    echo "✅ Backend: OK"
else
    echo "❌ Backend: FAILED"
fi

echo "Testing Frontend..."
FRONTEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$FRONTEND_URL")
if [ "$FRONTEND_STATUS" = "200" ]; then
    echo "✅ Frontend: OK"
else
    echo "❌ Frontend: FAILED (HTTP $FRONTEND_STATUS)"
fi
```

---

## 🔍 Troubleshooting

### Common Issues

#### 1. Database Connection Errors

**Symptoms:**
- Backend logs show: `Error: P1001: Can't reach database server`
- Migration fails

**Solutions:**
```bash
# Verify DATABASE_URL format
echo $DATABASE_URL
# Should be: postgresql://postgres:PASSWORD@db.xxx.supabase.co:5432/postgres

# Test connection manually
psql "$DATABASE_URL" -c "SELECT version();"

# Check Supabase dashboard → Database → Connection Pooling
# Ensure you're using the correct connection string (direct vs pooled)
```

#### 2. CORS Errors

**Symptoms:**
- Browser console: `Access to XMLHttpRequest blocked by CORS policy`
- API calls fail from frontend

**Solutions:**
1. Verify `FRONTEND_URL` in Render backend environment variables
2. Check backend CORS configuration in `backend/src/app.ts`
3. Ensure no trailing slash in `REACT_APP_API_URL`
4. Clear browser cache and hard refresh (Ctrl+Shift+R)

**Debug CORS:**
```bash
# Test CORS headers
curl -H "Origin: https://your-app.vercel.app" \
     -H "Access-Control-Request-Method: POST" \
     -H "Access-Control-Request-Headers: Content-Type" \
     -X OPTIONS \
     https://your-backend.onrender.com/auth/login \
     -v
```

#### 3. Environment Variables Not Loading

**Symptoms:**
- Frontend shows `localhost` API URL
- Backend uses default values

**Solutions:**
- **Vercel**: Environment variables must be set in dashboard, then redeploy
- **Render**: Check environment variables in dashboard, restart service
- **Local**: Ensure `.env` files are in correct directories

**Verify Environment Variables:**
```bash
# Backend (Render logs)
# Check Render dashboard → Logs for environment variable values

# Frontend (Browser console)
console.log(process.env.REACT_APP_API_URL);
```

#### 4. Build Failures

**Backend Build Issues:**
```bash
# Common: Prisma Client not generated
cd backend
npx prisma generate
npm run build

# Common: TypeScript errors
npm run build 2>&1 | grep error
```

**Frontend Build Issues:**
```bash
# Common: Missing dependencies
cd kivity-app
rm -rf node_modules package-lock.json
npm install
npm run build

# Common: Environment variables
# Ensure REACT_APP_API_URL is set in Vercel dashboard
```

#### 5. Render Free Tier Limitations

**Symptoms:**
- Service spins down after inactivity
- Slow cold starts

**Solutions:**
- Use Render's "Always On" feature (paid)
- Or implement health check pinging service
- Consider upgrading to paid tier for production

**Health Check Ping Script:**
```bash
# Create scripts/ping-render.sh
#!/bin/bash
RENDER_URL="${1:-https://kivity-backend.onrender.com}"

while true; do
    curl -s "$RENDER_URL/health" > /dev/null
    echo "Pinged at $(date)"
    sleep 300  # Ping every 5 minutes
done
```

---

## 🔄 Maintenance & Updates

### Updating Backend

```bash
# 1. Make code changes locally
# 2. Test locally
cd backend
npm run dev

# 3. Push to GitHub
git add .
git commit -m "Update backend"
git push origin main

# 4. Render auto-deploys (if connected to GitHub)
# Or manually trigger: Render Dashboard → Manual Deploy
```

### Updating Frontend

```bash
# 1. Make code changes locally
# 2. Test locally
cd kivity-app
npm start

# 3. Push to GitHub
git add .
git commit -m "Update frontend"
git push origin main

# 4. Vercel auto-deploys (if connected to GitHub)
```

### Database Migrations

```bash
# Create new migration
cd backend
npx prisma migrate dev --name add_new_feature

# Apply to production (Supabase)
export DATABASE_URL="your-production-database-url"
npx prisma migrate deploy

# Or via Render: Render Dashboard → Shell → Run migration command
```

### Monitoring

**Render Monitoring:**
- Dashboard → Metrics: CPU, Memory, Request logs
- Dashboard → Logs: Real-time application logs

**Vercel Monitoring:**
- Dashboard → Analytics: Page views, performance
- Dashboard → Logs: Function logs, edge logs

**Supabase Monitoring:**
- Dashboard → Database → Connection Pooling: Active connections
- Dashboard → Logs: Query logs

---

## 📚 Additional Resources

- [Render Documentation](https://render.com/docs)
- [Vercel Documentation](https://vercel.com/docs)
- [Supabase Documentation](https://supabase.com/docs)
- [Prisma Documentation](https://www.prisma.io/docs)

---

## 🎯 Quick Reference Commands

```bash
# Database
cd backend
npx prisma generate
npx prisma migrate deploy
npx prisma studio

# Backend
cd backend
npm run build
npm start

# Frontend
cd kivity-app
npm run build
npm start

# Deployment
# Backend: Push to GitHub → Render auto-deploys
# Frontend: Push to GitHub → Vercel auto-deploys
```

---

**Last Updated:** February 15, 2026  
**Maintained By:** Development Team  
**Questions?** Open an issue in the repository
