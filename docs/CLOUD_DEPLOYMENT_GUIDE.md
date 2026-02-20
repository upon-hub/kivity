# Cloud Deployment Guide

This guide walks you through deploying the **Kivity** application using the "Free Tier" strategy:
- **Frontend**: Vercel
- **Backend**: Render
- **Database**: Supabase

## Prerequisites
- GitHub Account (for connecting repositories)
- [Vercel Account](https://vercel.com)
- [Render Account](https://render.com)
- [Supabase Account](https://supabase.com)

---

## 1. Database Setup (Supabase)

1.  Log in to [Supabase](https://supabase.com) and create a **New Project**.
2.  Give it a name (e.g., `kivity-db`) and a strong password. **Save this password!**
3.  Choose a region close to you.
4.  Once the project is created, go to **Project Settings** -> **Database**.
5.  Find the **Connection String** (URI) and copy it. It looks like:
    `postgresql://postgres:[YOUR-PASSWORD]@db.xxxx.supabase.co:5432/postgres`
6.  Replace `[YOUR-PASSWORD]` with the password you created in step 2.
    *   **Note:** If your password has special characters, you might need to URL-encode them.

---

## 2. Backend Deployment (Render)

1.  Push your latest code to GitHub.
2.  Log in to [Render](https://render.com).
3.  Click **New +** and select **Web Service**.
4.  Connect your GitHub repository (`kivity`).
5.  **Root Directory**: `backend` (Important!)
6.  **Runtime**: `Node` or `Docker` (Render usually detects Docker).
    *   If using Node: Build Command: `npm ci && npx prisma generate && npm run build`, Start Command: `npm start`
    *   If using Docker (Recommended): It will just use the `Dockerfile`.
7.  **Instance Type**: Free.
8.  **Environment Variables**:
    *   Add Key: `DATABASE_URL`
    *   Add Value: Paste your Supabase Connection String from Step 1.
    *   Add Key: `JWT_SECRET`
    *   Add Value: Generate a random string (e.g., `supersecretkey123`).
9.  Click **Create Web Service**.
10. Wait for the deployment to finish. Copy the **Service URL** (e.g., `https://kivity-backend.onrender.com`).

---

## 3. Frontend Deployment (Vercel)

1.  Log in to [Vercel](https://vercel.com).
2.  Click **Add New ...** -> **Project**.
3.  Import your GitHub repository (`kivity`).
4.  **Framework Preset**: Create React App (should auto-detect).
5.  **Root Directory**: Click "Edit" and select `kivity-app`.
6.  **Environment Variables**:
    *   Add Key: `REACT_APP_API_URL`
    *   Add Value: Your Render Backend URL from Step 2 (e.g., `https://kivity-backend.onrender.com`).
        *   *Note: Ensure NO trailing slash.*
7.  Click **Deploy**.

---

## 4. Final Verification

1.  Visit your new Vercel URL.
2.  Try to Log In or Sign Up.
    *   If it fails, check the Browser Console (F12) and Render Logs.
3.  If you see "Network Error", ensure `REACT_APP_API_URL` is set correctly in Vercel and you redeployed.

## Troubleshooting

-   **Database Connection Errors:** Verify the `DATABASE_URL` in Render. Ensure the password is correct.
-   **CORS Errors:** If the frontend can't talk to the backend, you might need to update the `cors` configuration in `backend/src/index.ts` (or `app.ts`) to allow your new Vercel domain.
    *   *Quick Fix:* Allow all origins temporarily or add `process.env.FRONTEND_URL` to allowed origins.
