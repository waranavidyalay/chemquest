# ChemQuest — Gamified Chemistry Universe

Full-stack Next.js 16 app: 118-element 3D periodic table, 30+ interactive
chemistry modules (virtual labs, calculators, games, board-exam prep, AI
doubt solvers), XP/badges/streaks, and **25 languages** including Marathi.

Built for Maharashtra board students (Std 8–12) · Vigyan Pradarshan ready.

## Quick start (local)

```bash
bun install            # or: npm install
cp .env.example .env   # defaults work for local dev
npm run dev            # http://localhost:3000
```

Demo login: **Try Demo** button · demo@chemquest.app / demo1234

> No env vars needed — if `DATABASE_URL` is unset the app automatically uses
> a writable ephemeral SQLite and seeds the demo account on first sign-in.

## Deploy to Vercel (recommended)

1. Push this repo to GitHub (see "Pushing to GitHub" below).
2. Go to **vercel.com/new** → import the repo → Vercel auto-detects Next.js.
3. Add environment variables (Project → Settings → Environment Variables):
   - `NEXTAUTH_SECRET` — recommended (generate: `openssl rand -hex 32`)
   - `DATABASE_URL` + `TURSO_AUTH_TOKEN` — optional, for persistent progress
     (free Turso DB; without them the app runs on the zero-config fallback
     and the demo login still works, but progress resets on cold starts).
4. Deploy. `vercel.json` pins the build command (`prisma generate && next build`)
   and the Mumbai (`bom1`) function region for low latency in India.
5. Verify: `https://<your-app>.vercel.app/api/health` → `"status":"ok"`.

## Pushing to GitHub

The repo is prepared for public publishing:

- `.env` and `.z-ai-config` (real secrets) are git-ignored — never committed.
- Sandbox artifacts (`examples/`, `tests/`, `agent-ctx/`, `mini-services/`,
  `tool-results/`, `.zscripts/`) are git-ignored.
- `.env.example` documents every variable.

```bash
git init
git add .
git commit -m "ChemQuest — gamified chemistry platform"
git branch -M main
git remote add origin https://github.com/<you>/chemquest.git
git push -u origin main
```

## Other platforms

Ready-made configs included:

| Platform     | Config          | Guide                        |
| ------------ | --------------- | ---------------------------- |
| Vercel       | `vercel.json`   | `DEPLOY.md` §4               |
| Netlify      | `netlify.toml`  | `NETLIFY.md` (Turso walkthrough) |
| Cloudflare   | tunnel recipe   | `DEPLOY.md` §6               |
| VPS / Docker | `output: standalone` | `DEPLOY.md` §7          |

Full instructions with env-var tables and troubleshooting: **`DEPLOY.md`**
(मराठी क्विक स्टार्ट: `DEPLOY.md` §8).

## Health & diagnostics

`GET /api/health` returns DB connectivity, which database backend is active,
NextAuth secret/origin status — the first thing to open when login or data
issues appear on any deployment.

## Tech

Next.js 16 (App Router) · TypeScript (strict, build-time typecheck) · Tailwind 4
+ shadcn/ui · Prisma (SQLite / Turso-libSQL) · NextAuth v4 · z-ai-web-dev-sdk
(AI tutor, photo & voice doubts) · Zustand · i18n with 25 locales (RTL support
for Urdu, Sindhi, Kashmiri).
