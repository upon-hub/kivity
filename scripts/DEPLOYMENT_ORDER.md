# Deployment Scripts Execution Order

**Follow these scripts in order for complete cloud deployment.**

---

## 📋 Complete Deployment Flow

### Phase 1: Setup (scripts/01-setup/)

**Step 1: Generate JWT Secret**
```bash
cd scripts/01-setup
./01-generate-jwt-secret.sh
# Or Windows: .\01-generate-jwt-secret.ps1
```
**Output:** JWT secret to use in Render environment variables

**Step 2: Setup Database**
```bash
cd scripts/01-setup
./02-setup-database.sh
# Or with URL: ./02-setup-database.sh "postgresql://..."
```
**Output:** Database migrations applied, Prisma client generated

---

### Phase 2: Deployment (scripts/02-deployment/)

**Step 3: Deploy Backend**
```bash
cd scripts/02-deployment
./03-deploy-backend.sh
```
**Actions:**
1. Provides Render deployment instructions
2. Waits for manual deployment
3. Verifies backend health
4. **Output:** Backend URL

**Step 4: Deploy Frontend**
```bash
cd scripts/02-deployment
./04-deploy-frontend.sh
# Or with backend URL: ./04-deploy-frontend.sh "https://backend.onrender.com"
```
**Actions:**
1. Provides Vercel deployment instructions
2. Waits for manual deployment
3. Verifies frontend accessibility
4. **Output:** Frontend URL

**Step 5: Configure CORS**
```bash
cd scripts/02-deployment
./05-configure-cors.sh
# Or with frontend URL: ./05-configure-cors.sh "https://app.vercel.app"
```
**Actions:**
1. Provides Render CORS configuration instructions
2. Waits for manual configuration
3. **Output:** CORS configured

---

### Phase 3: Verification (scripts/03-verification/)

**Step 6: Verify Deployment**
```bash
cd scripts/03-verification
./06-verify-deployment.sh
# Or with URLs: ./06-verify-deployment.sh "https://backend.onrender.com" "https://app.vercel.app"
```
**Actions:**
1. Tests backend health endpoint
2. Tests frontend accessibility
3. Tests CORS configuration
4. **Output:** Complete verification report

---

## 🔧 Utility Scripts (scripts/04-utilities/)

**Quick Backend Test:**
```bash
cd scripts/04-utilities
./test-backend.sh [BACKEND_URL]
```

**Quick Frontend Test:**
```bash
cd scripts/04-utilities
./test-frontend.sh [FRONTEND_URL]
```

---

## 📊 Script Dependencies

```
01-generate-jwt-secret.sh
    ↓ (manual: copy JWT secret)
02-setup-database.sh
    ↓ (requires: DATABASE_URL)
03-deploy-backend.sh
    ↓ (requires: DATABASE_URL, JWT_SECRET)
    ↓ (outputs: BACKEND_URL)
04-deploy-frontend.sh
    ↓ (requires: BACKEND_URL)
    ↓ (outputs: FRONTEND_URL)
05-configure-cors.sh
    ↓ (requires: FRONTEND_URL)
06-verify-deployment.sh
    ↓ (requires: BACKEND_URL, FRONTEND_URL)
```

---

## ⚡ Quick Command Reference

**Complete deployment (from project root):**
```bash
# 1. Generate secret
cd scripts/01-setup && ./01-generate-jwt-secret.sh && cd ../..

# 2. Setup database (after creating Supabase project)
cd scripts/01-setup && ./02-setup-database.sh && cd ../..

# 3-6. Follow prompts in each script
cd scripts/02-deployment && ./03-deploy-backend.sh
cd scripts/02-deployment && ./04-deploy-frontend.sh
cd scripts/02-deployment && ./05-configure-cors.sh
cd scripts/03-verification && ./06-verify-deployment.sh
```

---

## 📝 Notes

- All scripts assume execution from project root directory
- Scripts handle directory changes internally (`cd backend`, `cd kivity-app`)
- Old scripts (00-*.sh) are kept for reference but use numbered versions
- PowerShell versions (.ps1) available for Windows users
- All scripts include error handling and validation

---

**Last Updated:** February 15, 2026
