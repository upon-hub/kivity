# Cloud Deployment Tasks Breakdown

**Project:** Kivity Platform v2.0.0  
**Migration:** Local Ubuntu Host → Cloud Services  
**Date:** February 2026

---

## 📋 Task Overview

### Current State
- ✅ Self-hosted Node.js + PostgreSQL backend (v2.0.0)
- ✅ React frontend with REST API integration
- ✅ JWT authentication system
- ✅ Prisma ORM with PostgreSQL
- ⚠️ Currently running on local Ubuntu host

### Target State
- ✅ Frontend deployed on Vercel (CDN + Edge)
- ✅ Backend deployed on Render (Auto-scaling)
- ✅ Database hosted on Supabase (Managed PostgreSQL)
- ✅ Automatic HTTPS/SSL
- ✅ Global CDN distribution
- ✅ Zero infrastructure management

---

## 🎯 Task Breakdown

### Phase 1: Preparation & Planning ✅

**Tasks:**
- [x] Review current architecture (ARCHITECTURE.md)
- [x] Review changelog (CHANGELOG.md)
- [x] Identify cloud service requirements
- [x] Plan migration strategy
- [x] Document deployment process

**Deliverables:**
- ✅ Complete deployment guide
- ✅ Quick start guide
- ✅ Automated scripts
- ✅ Environment variable templates

**Time Estimate:** 2-3 hours

---

### Phase 2: Database Migration (Supabase)

**Tasks:**
- [ ] Create Supabase account
- [ ] Create new PostgreSQL project
- [ ] Configure database settings (region, password)
- [ ] Get connection string
- [ ] Test local connection
- [ ] Run Prisma migrations
- [ ] Verify schema creation
- [ ] Test database operations

**Commands:**
```bash
# 1. Set environment variable
export DATABASE_URL="postgresql://postgres:PASSWORD@db.xxx.supabase.co:5432/postgres"

# 2. Generate Prisma Client
cd backend
npx prisma generate

# 3. Run migrations
npx prisma migrate deploy

# 4. Verify (optional)
npx prisma studio
```

**Deliverables:**
- ✅ Database connection string
- ✅ Migrated schema
- ✅ Verified connection

**Time Estimate:** 15-20 minutes

**Prerequisites:**
- Supabase account
- Database password saved securely

---

### Phase 3: Backend Configuration

**Tasks:**
- [x] Update CORS configuration (`backend/src/app.ts`)
- [ ] Create `.env.example` template
- [ ] Update `render.yaml` configuration
- [ ] Test CORS locally
- [ ] Generate JWT secret
- [ ] Document environment variables

**Code Changes:**
```typescript
// backend/src/app.ts - Updated CORS
const corsOptions = {
  origin: process.env.FRONTEND_URL || '*',
  credentials: true,
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));
```

**Commands:**
```bash
# Generate JWT Secret
openssl rand -base64 32

# Test locally
cd backend
npm run dev
```

**Deliverables:**
- ✅ Updated CORS configuration
- ✅ Environment variable documentation
- ✅ JWT secret generated

**Time Estimate:** 10-15 minutes

---

### Phase 4: Backend Deployment (Render)

**Tasks:**
- [ ] Create Render account
- [ ] Connect GitHub repository
- [ ] Create new Web Service
- [ ] Configure build settings:
  - Root Directory: `backend`
  - Build Command: `npm ci && npx prisma generate && npm run build`
  - Start Command: `npm start`
- [ ] Set environment variables:
  - `DATABASE_URL`
  - `JWT_SECRET`
  - `PORT` (10000)
- [ ] Deploy service
- [ ] Wait for deployment (5-10 min)
- [ ] Test health endpoint
- [ ] Verify logs

**Manual Steps:**
1. Go to https://dashboard.render.com
2. Click **New +** → **Web Service**
3. Connect GitHub repo
4. Configure as above
5. Deploy

**Automated Option:**
- Use `backend/render.yaml` with Render Blueprint
- Still need to set environment variables manually

**Verification:**
```bash
# Test health endpoint
curl https://your-backend.onrender.com/health

# Expected: {"status":"ok","timestamp":"..."}
```

**Deliverables:**
- ✅ Deployed backend service
- ✅ Working health endpoint
- ✅ Backend URL

**Time Estimate:** 15-20 minutes

**Prerequisites:**
- Phase 2 completed (database ready)
- GitHub repository connected

---

### Phase 5: Frontend Configuration

**Tasks:**
- [ ] Update API service configuration
- [ ] Create `.env.production.example`
- [ ] Verify `vercel.json` configuration
- [ ] Test API connection locally
- [ ] Document frontend environment variables

**Code Verification:**
```typescript
// kivity-app/src/services/api.ts
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';
```

**Commands:**
```bash
# Test locally with production API
cd kivity-app
export REACT_APP_API_URL="https://your-backend.onrender.com"
npm start
```

**Deliverables:**
- ✅ Verified API configuration
- ✅ Environment variable template
- ✅ Local testing completed

**Time Estimate:** 5-10 minutes

**Prerequisites:**
- Phase 4 completed (backend deployed)

---

### Phase 6: Frontend Deployment (Vercel)

**Tasks:**
- [ ] Create Vercel account
- [ ] Import GitHub repository
- [ ] Configure project:
  - Root Directory: `kivity-app`
  - Framework: Create React App
- [ ] Set environment variables:
  - `REACT_APP_API_URL` (backend URL)
- [ ] Deploy
- [ ] Wait for deployment (2-5 min)
- [ ] Test frontend URL
- [ ] Check browser console for errors

**Manual Steps:**
1. Go to https://vercel.com/dashboard
2. Click **Add New** → **Project**
3. Import GitHub repo
4. Configure as above
5. Deploy

**Automated Option:**
```bash
# Install Vercel CLI
npm install -g vercel

# Login
vercel login

# Deploy
cd kivity-app
vercel --prod

# Set environment variables
vercel env add REACT_APP_API_URL production
```

**Verification:**
- Visit Vercel URL
- Check browser console (F12)
- Test user registration/login
- Verify API calls work

**Deliverables:**
- ✅ Deployed frontend
- ✅ Working frontend URL
- ✅ Verified API integration

**Time Estimate:** 10-15 minutes

**Prerequisites:**
- Phase 4 completed (backend deployed)

---

### Phase 7: CORS Configuration

**Tasks:**
- [ ] Update backend `FRONTEND_URL` environment variable
- [ ] Trigger backend redeploy (automatic)
- [ ] Test CORS from frontend
- [ ] Verify API calls work
- [ ] Check browser network tab for CORS headers

**Steps:**
1. Go to Render Dashboard → Backend Service → Environment
2. Add/Update: `FRONTEND_URL = https://your-app.vercel.app`
3. Render auto-redeploys
4. Test frontend → backend API calls

**Verification:**
```bash
# Test CORS headers
curl -H "Origin: https://your-app.vercel.app" \
     -H "Access-Control-Request-Method: POST" \
     -X OPTIONS \
     https://your-backend.onrender.com/auth/login \
     -v
```

**Deliverables:**
- ✅ CORS configured
- ✅ Frontend-backend communication working

**Time Estimate:** 5 minutes

**Prerequisites:**
- Phase 4 & 6 completed

---

### Phase 8: Testing & Verification

**Tasks:**
- [ ] End-to-end testing:
  - [ ] User registration
  - [ ] User login
  - [ ] API calls
  - [ ] Database operations
- [ ] Performance testing:
  - [ ] Page load times
  - [ ] API response times
- [ ] Error handling:
  - [ ] Test error scenarios
  - [ ] Verify error messages
- [ ] Security testing:
  - [ ] CORS verification
  - [ ] JWT token validation
  - [ ] HTTPS enforcement

**Automated Testing:**
```bash
# Run verification script
./scripts/verify-deployment.sh https://backend.onrender.com https://app.vercel.app
```

**Deliverables:**
- ✅ Test results
- ✅ Performance metrics
- ✅ Security verification

**Time Estimate:** 30-45 minutes

---

### Phase 9: Documentation & Handoff

**Tasks:**
- [x] Complete deployment guide
- [x] Quick start guide
- [x] Troubleshooting guide
- [ ] Update README with deployment info
- [ ] Document environment variables
- [ ] Create runbook for operations

**Deliverables:**
- ✅ Complete documentation
- ✅ Updated README
- ✅ Operations runbook

**Time Estimate:** 1-2 hours

---

## 📊 Time Estimates Summary

| Phase | Task | Time Estimate |
|-------|------|---------------|
| 1 | Preparation | 2-3 hours ✅ |
| 2 | Database Setup | 15-20 min |
| 3 | Backend Config | 10-15 min ✅ |
| 4 | Backend Deploy | 15-20 min |
| 5 | Frontend Config | 5-10 min |
| 6 | Frontend Deploy | 10-15 min |
| 7 | CORS Config | 5 min |
| 8 | Testing | 30-45 min |
| 9 | Documentation | 1-2 hours ✅ |
| **Total** | | **~4-5 hours** |

---

## 🎯 Critical Path

```
Phase 1 (Prep) → Phase 2 (DB) → Phase 3 (Backend Config) → Phase 4 (Backend Deploy)
                                                              ↓
Phase 9 (Docs) ← Phase 8 (Test) ← Phase 7 (CORS) ← Phase 6 (Frontend Deploy) ← Phase 5 (Frontend Config)
```

**Dependencies:**
- Phase 4 depends on Phase 2 & 3
- Phase 6 depends on Phase 4 & 5
- Phase 7 depends on Phase 4 & 6
- Phase 8 depends on all previous phases

---

## ✅ Checklist for Deployment

### Pre-Deployment
- [ ] All code committed to GitHub
- [ ] Database migrations tested locally
- [ ] Environment variables documented
- [ ] CORS configuration updated
- [ ] JWT secret generated

### Deployment
- [ ] Supabase project created
- [ ] Database migrations applied
- [ ] Render backend deployed
- [ ] Vercel frontend deployed
- [ ] CORS configured

### Post-Deployment
- [ ] Health checks passing
- [ ] End-to-end tests passing
- [ ] Performance verified
- [ ] Security verified
- [ ] Documentation updated

---

## 🚨 Risk Mitigation

### Risk: Database Migration Fails
**Mitigation:**
- Test migrations locally first
- Backup existing database
- Use Supabase's backup feature

### Risk: Backend Deployment Fails
**Mitigation:**
- Check Render logs
- Verify environment variables
- Test build locally first

### Risk: CORS Issues
**Mitigation:**
- Configure CORS properly
- Test from browser console
- Verify environment variables

### Risk: Environment Variables Not Set
**Mitigation:**
- Use `.env.example` templates
- Document all required variables
- Verify in deployment dashboards

---

## 📚 Reference Documents

- [Complete Deployment Guide](./CLOUD_DEPLOYMENT_COMPLETE.md)
- [Quick Start Guide](./DEPLOYMENT_QUICK_START.md)
- [Architecture Documentation](../ARCHITECTURE.md)
- [Changelog](../CHANGELOG.md)

---

**Last Updated:** February 15, 2026  
**Status:** Ready for Deployment  
**Next Steps:** Begin Phase 2 (Database Setup)
