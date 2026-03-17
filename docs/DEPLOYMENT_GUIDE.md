# 🚀 GhostChat — Deployment Guide

## Architecture
```
Frontend (Vercel)          Backend (Render)          Database
┌──────────────┐          ┌──────────────┐         ┌────────────┐
│  React SPA   │ ──API──▶ │  Express +   │ ──────▶ │  MongoDB   │
│  (Vite CDN)  │ ◀─WS───▶│  Socket.io   │         │  Atlas     │
└──────────────┘          └──────────────┘         └────────────┘
ghostchat.vercel.app      ghostchat-api.onrender.com
```

---

## Step 1: Push to GitHub

```bash
cd c:\CHAT_APP
git init
git add .
git commit -m "Initial commit – GhostChat"
git remote add origin https://github.com/YOUR_USERNAME/ghostchat.git
git push -u origin main
```

---

## Step 2: Deploy Backend on Render

1. Go to [render.com](https://render.com) → **Dashboard** → **New** → **Web Service**
2. Connect your GitHub repo
3. Configure:

| Setting | Value |
|---------|-------|
| **Name** | `ghostchat-api` |
| **Root Directory** | `server` |
| **Runtime** | Node |
| **Build Command** | `npm install` |
| **Start Command** | `node server.js` |

4. Add **Environment Variables** (Settings → Environment):

| Key | Value |
|-----|-------|
| `PORT` | `5000` |
| `NODE_ENV` | `production` |
| `MONGODB_URI` | Your MongoDB Atlas connection string |
| `JWT_SECRET` | A long random string (e.g. `openssl rand -hex 32`) |
| `JWT_EXPIRES_IN` | `30d` |
| `CLIENT_URL` | `https://your-ghostchat.vercel.app` (update after Step 3) |
| `ENCRYPTION_KEY` | 32-character random string |

5. Click **Deploy** → note your URL: `https://ghostchat-api.onrender.com`

---

## Step 3: Deploy Frontend on Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New** → **Project**
2. Import your GitHub repo
3. Configure:

| Setting | Value |
|---------|-------|
| **Root Directory** | `client` |
| **Framework Preset** | Vite |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |

4. Add **Environment Variable**:

| Key | Value |
|-----|-------|
| `VITE_API_URL` | `https://ghostchat-api.onrender.com/api` |

5. Click **Deploy** → note your URL: `https://your-ghostchat.vercel.app`

---

## Step 4: Update Render CORS

Go back to Render → your service → **Environment** → update:

```
CLIENT_URL=https://your-ghostchat.vercel.app
```

Click **Save** → Render will auto-redeploy.

---

## Step 5: Verify

1. Open `https://your-ghostchat.vercel.app`
2. Sign up with a test account
3. Open in another browser/incognito → sign up second account
4. Add each other as friends → send messages
5. Verify encryption, ghost mode, file sharing, themes all work

---

## Custom Domain (Optional)

### Vercel (frontend):
Settings → Domains → Add your domain (e.g. `chat.yourdomain.com`)

### Render (backend):
Settings → Custom Domains → Add (e.g. `api.yourdomain.com`)

Then update:
- Vercel env: `VITE_API_URL=https://api.yourdomain.com/api`
- Render env: `CLIENT_URL=https://chat.yourdomain.com`

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| CORS errors | Ensure `CLIENT_URL` on Render matches your Vercel URL exactly |
| Socket.io not connecting | Render supports WebSockets — ensure URL has no trailing `/api` |
| Cold starts (30s delay) | Normal on Render free tier. Upgrade to Starter ($7/mo) for always-on |
| Files not uploading | Check that the request body limit (`50mb`) isn't being cut by a proxy |
