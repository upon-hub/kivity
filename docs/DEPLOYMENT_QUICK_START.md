# Quick Start Deployment Guide

**For users who want to deploy quickly without reading the full guide.**

## Prerequisites Checklist

- [ ] GitHub repository with code
- [ ] Supabase account (free tier OK)
- [ ] Render account (free tier OK)
- [ ] Vercel account (free tier OK)

---

## 🚀 5-Minute Deployment

### Step 1: Database (Supabase) - 2 minutes

1. Go to [Supabase](https://app.supabase.com) → **New Project**
2. Name: `kivity-db`, set password, choose region
3. Go to **Settings** → **Database** → Copy **Connection String**
4. Replace `[YOUR-PASSWORD]` with your password
5. **Save this connection string!**

**Quick Command:**
```bash
cd backend
export DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@db.xxxx.supabase.co:5432/postgres"
npx prisma generate
npx prisma migrate deploy
```

---

### Step 2: Backend (Render) - 2 minutes

1. Go to [Render](https://dashboard.render.com) → **New +** → **Web Service**
2. Connect GitHub repo
3. Settings:
   - **Name**: `kivity-backend`
   - **Root Directory**: `backend`
   - **Build Command**: `npm ci && npx prisma generate && npm run build`
   - **Start Command**: `npm start`
4. Environment Variables:
   ```
   DATABASE_URL = [Your Supabase connection string from Step 1]
   JWT_SECRET = [Run: openssl rand -base64 32]
   PORT = 10000
   ```
5. Click **Create Web Service**
6. Wait 5-10 minutes, copy the **Service URL**

**Quick Command (Generate JWT Secret):**
```bash
# Linux/Mac:
openssl rand -base64 32

# Windows PowerShell:
-join ((65..90) + (97..122) + (48..57) | Get-Random -Count 32 | % {[char]$_})
```

---

### Step 3: Frontend (Vercel) - 1 minute

1. Go to [Vercel](https://vercel.com/dashboard) → **Add New** → **Project**
2. Import GitHub repo
3. Settings:
   - **Root Directory**: `kivity-app`
   - **Framework**: Create React App (auto-detected)
4. Environment Variables:
   ```
   REACT_APP_API_URL = [Your Render backend URL from Step 2]
   ```
5. Click **Deploy**
6. Wait 2-5 minutes, copy your **Deployment URL**

---

### Step 4: Update CORS - 30 seconds

1. Go back to Render Dashboard → Your Backend Service
2. **Environment** → Add:
   ```
   FRONTEND_URL = [Your Vercel URL from Step 3]
   ```
3. Render auto-redeploys

---

## ✅ Verify Deployment

**Test Backend:**
```bash
curl https://your-backend.onrender.com/health
# Should return: {"status":"ok","timestamp":"..."}
```

**Test Frontend:**
- Visit your Vercel URL
- Check browser console (F12) for errors
- Try registering/logging in

---

## 🆘 Quick Troubleshooting

**Backend not working?**
- Check Render logs: Dashboard → Logs
- Verify `DATABASE_URL` is correct
- Ensure migrations ran: `npx prisma migrate deploy`

**Frontend can't connect to backend?**
- Check `REACT_APP_API_URL` in Vercel (no trailing slash!)
- Verify `FRONTEND_URL` in Render matches Vercel URL
- Check browser console for CORS errors

**Database connection failed?**
- Verify Supabase project is active
- Check connection string format
- Ensure password doesn't have special characters (or URL-encode them)

---

## 📚 Next Steps

- Read [Complete Deployment Guide](./CLOUD_DEPLOYMENT_COMPLETE.md) for detailed instructions
- Set up monitoring and alerts
- Configure custom domains
- Set up CI/CD for automatic deployments

---

**Need Help?** Check the [Troubleshooting Section](./CLOUD_DEPLOYMENT_COMPLETE.md#-troubleshooting) in the complete guide.
