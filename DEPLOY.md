# ChemQuest — Production Deployment Guide

ChemQuest is a full-stack Next.js 16 app (Prisma + NextAuth + 30 chemistry
modules, 25 languages). This guide covers deploying the included ZIP to
**Vercel**, **Netlify**, **Cloudflare**, or any self-hosted server.

> मराठी लघु मार्गदर्शन खाली आहे — "मराठी क्विक स्टार्ट" section पहा (§8).

---

## 1. What's inside the ZIP

```
chemquest/
├── src/                  # App source (pages, API routes, components, i18n)
├── prisma/               # Database schema (User + Profile)
├── public/               # Static assets + exhibition downloads
├── db/custom.db          # Pre-seeded demo database (for local runs)
├── scripts/              # turso-setup.ts + i18n tooling
├── netlify.toml          # Netlify build config (ready)
├── vercel.json           # Vercel build config (ready)
├── .env.example          # All env vars, documented
├── .z-ai-config.example  # AI features credential template
├── DEPLOY.md             # ← this file
├── NETLIFY.md            # Detailed Netlify + Turso walkthrough
└── package.json / tsconfig.json / next.config.ts / ...
```

## 2. Environment variables (all platforms)

> **ZERO-CONFIG DEMO:** if you skip the env vars entirely, the app still
> boots and the demo login WORKS — `src/lib/db.ts` falls back to a writable
> ephemeral SQLite (`/tmp/chemquest.db`) whose tables are auto-created on the
> first request, and the demo account re-seeds itself on sign-in. The
> trade-off: saved progress resets when the serverless instance cold-starts.
> Set the vars below only when you want persistent data / tighter security.

| Variable          | Required | Value / Example                              | Purpose |
| ----------------- | -------- | -------------------------------------------- | ------- |
| `DATABASE_URL`    | Recommended | `libsql://…` (persistent) — falls back to `file:/tmp/chemquest.db` if unset | Database connection |
| `TURSO_AUTH_TOKEN`| With Turso | `eyJ…`                                      | Turso auth token |
| `NEXTAUTH_SECRET` | Recommended | `openssl rand -hex 32` output                | Stable session signing (a built-in fallback keeps logins working without it) |
| `NEXTAUTH_URL`    | Optional | `https://your-site.netlify.app`              | Your public URL (host is auto-detected without it) |
| `AUTH_TRUST_HOST` | Optional | `true`                                       | Trust proxy host headers (auto-defaulted in production) |

**AI features note** — Photo Doubt / Voice Doubt / AI Tutor read a
`.z-ai-config` JSON file (`apiKey` + `baseUrl`, see `.z-ai-config.example`).
Copy your real config into the project root **before deploying** if you want
AI features live. Without it, everything else works and those 3 modules show
a friendly "service unavailable" message.

## 3. Database — choose ONE option

### Option A — Turso (recommended: persistent, free)

Turso is a free SQLite-compatible cloud DB that survives serverless
invocations and redeploys. ~5 minutes:

```bash
# 1. Create a free DB at https://turso.tech (or via CLI)
turso db create chemquest
turso db show chemquest --url        # → libsql://chemquest-<user>.turso.io
turso db tokens create chemquest     # → token string

# 2. (OPTIONAL) Pre-seed tables + demo account from your machine:
bun install
DATABASE_URL="libsql://chemquest-<user>.turso.io" \
TURSO_AUTH_TOKEN="eyJ..." \
bun run turso:setup
```

Then set `DATABASE_URL` + `TURSO_AUTH_TOKEN` on your platform. Done — data
persists forever.

> **Note:** step 2 is now optional — on first request the app creates the
> tables automatically over libSQL HTTP and lazily seeds the demo account.
> Running `turso:setup` just pre-seeds earlier if you prefer.

### Option B — Ephemeral SQLite (fastest demo, zero setup)

Do nothing — if `DATABASE_URL` is unset the app **automatically** uses
`file:/tmp/chemquest.db` (or set it explicitly to the same value). Tables are
auto-created on the first request and the demo account re-seeds itself.
Caveat: serverless filesystems are ephemeral, so saved progress resets when
the instance cold-starts (fine for a live demo; records not durable). The
`/api/health` endpoint reports this state as
`checks.persistence = "warn"` with `detail.dbBackend` showing the fallback
path, so you can always tell which mode you are in.

## 4. Deploy to Vercel

**Via GitHub (recommended — every `git push` auto-deploys):**

1. Push the project to a GitHub repo (see README.md "Pushing to GitHub";
   `.gitignore` already protects `.env` and other secrets).
2. **vercel.com/new** → **Add New… → Project** → Import your repo.
   Vercel auto-detects Next.js; build/install commands come from `vercel.json`
   (`prisma generate && next build`) — leave them untouched.
3. Environment variables (Project → Settings → Environment Variables):
   - `NEXTAUTH_SECRET` — recommended → `openssl rand -hex 32`
   - `DATABASE_URL` + `TURSO_AUTH_TOKEN` — optional (persistent progress via
     Turso §3 Option A). Skip both and the zero-config fallback keeps the
     demo login working.
   - `NEXTAUTH_URL` — optional; auto-detected on Vercel.
4. **Deploy.** `vercel.json` also pins the function region to Mumbai (`bom1`)
   for low latency in India, and 60 s function timeouts for the AI modules.
5. Verify: `https://<your-app>.vercel.app/api/health` → `"status":"ok"`.

> Note: Hobby-plan functions cap at 60 s (`maxDuration` in `vercel.json`
> matches this). If you later upgrade to Pro you can raise it.

**Via CLI (no Git needed):**
```bash
cd chemquest
npm i -g vercel
vercel login
vercel --prod        # follow prompts; add env vars when asked, or set them
                     # beforehand in the Vercel dashboard
```

Verify: `curl https://your-site.vercel.app/api/health` →
`{"status":"ok","checks":{"db":"ok",...}}`

## 5. Deploy to Netlify

The ZIP ships with a ready `netlify.toml` (Next.js runtime plugin pinned).

1. Push the ZIP contents to a GitHub repo (Netlify needs Git or CLI).
2. Netlify → Add new site → Import from Git → pick the repo.
3. Build settings are auto-read from `netlify.toml`
   (command: `prisma generate && next build`).
4. Add env vars (section 2). Full step-by-step Turso walkthrough: `NETLIFY.md`.
5. Deploy.

**Via CLI:**
```bash
cd chemquest
npm i -g netlify-cli
netlify init        # link/create site
netlify env:set DATABASE_URL "libsql://…turso.io"
netlify env:set TURSO_AUTH_TOKEN "eyJ…"
netlify env:set NEXTAUTH_SECRET "<openssl rand -hex 32>"
netlify env:set NEXTAUTH_URL "https://<site>.netlify.app"
netlify deploy --build --prod
```

## 6. Cloudflare — the honest answer

Cloudflare **Workers/Pages cannot run this app's Node APIs** (Prisma's
SQLite engine needs a filesystem + processes that Workers doesn't provide;
the AI SDK needs a Node runtime). Two practical choices:

### Option 1 — Cloudflare Tunnel (perfect for a live exhibition demo)
Run ChemQuest on YOUR laptop during the exhibition and expose it through
Cloudflare's network with a public HTTPS URL:

```bash
# Terminal 1 (the app):
cd chemquest && bun install && DATABASE_URL=file:../db/custom.db bun run dev

# Terminal 2 (public URL in seconds — no account needed):
npx cloudflared tunnel --url http://localhost:3000
# → prints https://<random>.trycloudflare.com — share this link!
```

No deploy, full functionality (DB + AI + auth), internet-accessible.

### Option 2 — Real Cloudflare Workers deploy
Requires swapping Prisma→Turso HTTP client and the AI SDK→direct API calls.
Doable but a code change; if you need it, ask and it can be prepared.

## 7. Self-hosted (Render / Railway / Fly / VPS / Docker)

The most reliable free option after Vercel — full Node runtime, persistent
disk:

```bash
bun install
DATABASE_URL=file:../db/custom.db NEXTAUTH_SECRET=<gen> NEXTAUTH_URL=<url> \
  bun run build          # creates .next/standalone
bun run start            # or: node .next/standalone/server.js  (PORT env supported)
```

On Render/Railway: build command `bun run build` (their default `npm run
build` works too), start command `bun run start`, mount a volume at `db/`.

## 8. मराठी क्विक स्टार्ट (Marathi quick start)

1. **ZIP उघडा** (unzip) आणि त्या फोल्डरमध्ये जा.
2. **Vercel** (सर्वात सोपं):
   - vercel.com वर login → **Add New → Project** → ZIP मधील फोल्डर GitHub वर upload करून import करा.
   - **Settings → Environment Variables** मध्ये टाका:
     - `DATABASE_URL=file:/tmp/chemquest.db`
     - `NEXTAUTH_SECRET=` (टर्मिनलमध्ये `openssl rand -hex 32` चालवून जो नंबर येतो तो)
     - `NEXTAUTH_URL=https://तुमचं-साइट.vercel.app`
   - **Deploy** दाबा — 5 मिनिटांत साइट लाइव्ह!
3. **Data कायम ठेवायचं असेल तर** (progress साठवून ठेवण्यासाठी): turso.tech वर फ्री database बनवा आणि `NETLIFY.md` मधील पहिल्या 3 स्टेप्स करा (`DATABASE_URL` ला `libsql://…` द्या).
4. **Exhibition देमोसाठी सर्वात जलद पर्याय — Cloudflare Tunnel** (§6 Option 1): लॅपटॉपवर अॅप चालू ठेवून `npx cloudflared tunnel --url http://localhost:3000` — public URL तसेचच मिळेल, सर्व features (AI + progress) 100% चालतात.
5. **AI फीचर्स** (Photo/Voice Doubt, AI Tutor) ला `.z-ai-config` फाईल project root मध्ये हवी (`.z-ai-config.example` पहा). नसेल तरी बाकी सर्व 27 modules चालतील.


### Login fails on Netlify / Vercel — 3-minute diagnosis

Open **`https://your-site/api/health`** in a browser (the failure toast in the
app quotes this diagnosis automatically now):

| Response | Meaning → Fix |
| --- | --- |
| `checks.db = "fail"` + `detail.db` mentions DATABASE_URL | Env var set but wrong/unreachable → fix `DATABASE_URL` (+ `TURSO_AUTH_TOKEN`) in the platform dashboard, redeploy. |
| `checks.db = "ok"` + `detail.dbBackend = "sqlite-file (zero-config fallback…)"` | Working in zero-config mode — demo login works; progress is ephemeral. Add Turso (§3 Option A) for persistence. |
| `checks.db = "ok"` but login still fails | (a) You clicked login >8 times in 5 min → wait 5 min (demo account allows 30). (b) `NEXTAUTH_SECRET` changed between deploys → keep it stable. |

Also check the platform's **function logs** (Netlify: Site → Deploys → Latest deploy → Functions tab, or the site's "Functions" log stream). Login and demo-seed errors print the exact reason prefixed `[auth] authorize DB error:` / `[seed-demo] failed:`.

## 9. Troubleshooting

| Symptom | Cause → Fix |
| --- | --- |
| "There is a problem with the server configuration" | Missing `NEXTAUTH_SECRET` → set it (openssl rand -hex 32). |
| Login redirects to `localhost:3000` | Set `NEXTAUTH_URL` **or** `AUTH_TRUST_HOST=true`. |
| `db:"error"` in /api/health | `DATABASE_URL` wrong/unreachable → check URL + token. |
| "Query engine library not found" at runtime | Build ran elsewhere than runtime platform → keep build+runtime on the same platform (Vercel/Netlify do this automatically). |
| AI modules show "service unavailable" | `.z-ai-config` missing/invalid → copy real config to project root and redeploy. |
| Progress resets on Vercel/Netlify | Expected with the zero-config fallback or `file:` DB (ephemeral) → switch to Turso (§3 Option A). |
| Sessions lost after redeploy | `NEXTAUTH_SECRET` changed (or unset) → set a stable one (`openssl rand -hex 32`). |

## 10. Post-deploy checklist

```bash
curl https://your-site/api/health      # {"status":"ok","checks":{"db":"ok",...}}
curl -X POST https://your-site/api/seed-demo   # pre-seed demo (optional; lazy-creates anyway)
```
Then open the site → **Try Demo** → log in as `Dr. Demo Alchemist`
(demo@chemquest.app / demo1234) and click through Titration Lab, Mole
Concept, Speed Math, Board Questions — and switch language to मराठी!
