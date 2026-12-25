# Bloxistar

React + Vite site with an Express API, ready for Vercel.

- `dist/` (built by `npm run build`) is the website.
- `api/index.ts` holds every `/api/*` route (ticket emails via Resend, Roblox lookup, support chatbot, screenshot uploads). On Vercel it runs as one serverless function.
- `server.ts` runs the same API plus the site locally: `npm install`, copy `.env.example` to `.env`, then `npm run dev`.

## Deploy on Vercel

1. Import this repo in Vercel (Add New → Project). The settings come from `vercel.json`; leave them as detected.
2. Project → Settings → Environment Variables, add:
   - `RESEND_API_KEY` – your Resend key
   - `RESEND_FROM_EMAIL` – `business@bloxistar.com` (domain verified in Resend)
   - `APP_URL` – `https://bloxistar.com`
   - `GEMINI_API_KEY` – optional, turns on the support chatbot
3. Project → Storage → Create → Blob, and connect it to this project. Vercel adds `BLOB_READ_WRITE_TOKEN` itself; customer screenshots are saved there (max 3 MB each).
4. Redeploy so the variables take effect.
5. Firebase console → Authentication → Settings → Authorized domains: add your Vercel domain (and `bloxistar.com`) or Google sign-in will fail.

Test email locally: `npm run test:email -- you@example.com`.
