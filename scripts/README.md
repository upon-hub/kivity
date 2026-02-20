# Deployment Scripts Directory

This directory contains organized, numbered scripts for cloud deployment.

## 📁 Directory Structure

```
scripts/
├── 01-setup/              # Initial setup scripts
│   ├── 01-generate-jwt-secret.sh
│   ├── 01-generate-jwt-secret.ps1
│   └── 02-setup-database.sh
│
├── 02-deployment/         # Deployment scripts
│   ├── 03-deploy-backend.sh
│   ├── 04-deploy-frontend.sh
│   └── 05-configure-cors.sh
│
├── 03-verification/       # Verification scripts
│   └── 06-verify-deployment.sh
│
├── 04-utilities/          # Utility scripts
│   ├── test-backend.sh
│   └── test-frontend.sh
│
└── README.md              # This file
```

## 🚀 Quick Start

### Step-by-Step Deployment

**1. Generate JWT Secret**
```bash
# Linux/Mac:
./01-setup/01-generate-jwt-secret.sh

# Windows:
.\01-setup\01-generate-jwt-secret.ps1
```

**2. Setup Database**
```bash
./01-setup/02-setup-database.sh
# Or with DATABASE_URL:
./01-setup/02-setup-database.sh "postgresql://..."
```

**3. Deploy Backend**
```bash
./02-deployment/03-deploy-backend.sh
```

**4. Deploy Frontend**
```bash
./02-deployment/04-deploy-frontend.sh
# Or with BACKEND_URL:
./02-deployment/04-deploy-frontend.sh "https://your-backend.onrender.com"
```

**5. Configure CORS**
```bash
./02-deployment/05-configure-cors.sh
# Or with FRONTEND_URL:
./02-deployment/05-configure-cors.sh "https://your-app.vercel.app"
```

**6. Verify Deployment**
```bash
./03-verification/06-verify-deployment.sh
# Or with URLs:
./03-verification/06-verify-deployment.sh "https://backend.onrender.com" "https://app.vercel.app"
```

## 🔧 Utility Scripts

**Test Backend:**
```bash
./04-utilities/test-backend.sh [BACKEND_URL]
```

**Test Frontend:**
```bash
./04-utilities/test-frontend.sh [FRONTEND_URL]
```

## 📝 Script Execution Order

```
01-generate-jwt-secret.sh
    ↓
02-setup-database.sh
    ↓
03-deploy-backend.sh
    ↓
04-deploy-frontend.sh
    ↓
05-configure-cors.sh
    ↓
06-verify-deployment.sh
```

## ⚠️ Prerequisites

- Node.js 20+ installed
- Git installed
- Supabase account
- Render account
- Vercel account
- `curl` command available (for verification)

## 🐛 Troubleshooting

**Scripts not executable (Linux/Mac):**
```bash
chmod +x scripts/**/*.sh
```

**PowerShell execution policy (Windows):**
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

**Path issues:**
- All scripts assume they're run from project root
- Scripts handle `cd` commands internally
- Use absolute paths if needed

## 📚 Related Documentation

- [Complete Deployment Guide](../docs/CLOUD_DEPLOYMENT_COMPLETE.md)
- [Quick Start Guide](../docs/DEPLOYMENT_QUICK_START.md)
- [Task Breakdown](../docs/DEPLOYMENT_TASKS_BREAKDOWN.md)

---

**Last Updated:** February 15, 2026
