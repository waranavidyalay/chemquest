# Deploy ChemQuest to Netlify

ChemQuest is a Next.js 16 app. On Netlify (serverless) the local SQLite file
**cannot persist** across function invocations, so we use **Turso (libSQL)** —
a free, SQLite-compatible database that speaks HTTP. The codebase auto-detects
the backend: `file:` → local SQLite, `libsql:` → Turso. Zero code changes.

This guide takes you from a fresh ZIP to a live, working deploy in ~10 minutes.

---

## Step 0 — Zero-config express deploy (demo works with NO env vars)

In a hurry for the exhibition? Deploy the ZIP to Netlify and add **no
environment variables at all** — the app auto-detects the missing database
and falls back to a writable ephemeral SQLite (`/tmp/chemquest.db`):

- **Demo login works out of the box** ("Try demo account" button), tables
  auto-create and the demo account re-seeds itself on the first sign-in.
- **Trade-off:** registered users' saved progress resets whenever the
  serverless function cold-starts (typically after minutes of inactivity).
  Fine for classroom demos; not fine if you want students' progress kept.

Verify after deploy: `https://<your-site>.netlify.app/api/health` should say
`"status":"ok"` with `detail.dbBackend` mentioning the zero-config fallback.

Then, when you have 10 minutes, add Turso below to make progress persistent.

---

## Step 1 — Create a free Turso database (2 min)

1. Sign up at **https://turso.tech** (free tier: 500 DBs, 9 GB, generous reads).
2. Install the Turso CLI and log in:
   ```bash
   # On any machine with bash:
   curl -sSfL https://get.tur.so/install.sh | bash
   turso auth login
   ```
3. Create a database for ChemQuest:
   ```bash
   turso db create chemquest
   ```
4. Get the connection URL + auth token (you'll paste these into Netlify):
   ```bash
   turso db show chemquest --url         # → libsql://chemquest-<your-user>.turso.io
   turso db tokens create chemquest       # → eyJ... (long token string)
   ```

Keep both strings handy — you'll paste them into Netlify in Step 3.

## Step 2 — (Optional) Create the tables on Turso

> The app now **auto-creates its tables on Turso on the first request** and
> lazily seeds the demo account — you can skip this step entirely and jump
> to Step 3. Run it only if you want the tables pre-seeded before deploying.

From the unzipped project folder on your machine, run the bundled setup
script — it creates the tables and seeds the demo account directly over
libSQL HTTP (no Prisma engine needed):

```bash
# In the project root, set the Turso URL + token in your shell env
export DATABASE_URL="libsql://chemquest-<your-user>.turso.io"
export TURSO_AUTH_TOKEN="eyJ..."

bun install
bun run turso:setup
```

You should see `✓ Tables created (User, Profile)` and
`✓ Demo account seeded (demo@chemquest.app / demo1234)`.

> Alternative: `bunx prisma generate && bunx prisma db push` also works if
> your Prisma CLI version supports libSQL URLs. The setup script above is the
> reliable path.

## Step 3 — Deploy to Netlify (3 min)

1. Push the unzipped folder to a **GitHub repo** (Netlify builds SSR Next.js
   apps from Git — drag-and-drop only works for static sites, not here).
   Or use the CLI: `npm i -g netlify-cli && netlify init && netlify deploy --build --prod`.
2. Netlify auto-detects Next.js and reads `netlify.toml`. Confirm the build settings:
   - **Build command**: `prisma generate && next build` (from netlify.toml)
   - **Publish directory**: `.next`
3. **Set environment variables** (Site settings → Environment variables):

   | Key                  | Value                                            |
   | --------------------- | ------------------------------------------------ |
   | `DATABASE_URL`       | `libsql://chemquest-<your-user>.turso.io`         |
   | `TURSO_AUTH_TOKEN`    | `eyJ...` (the token from Step 1)                  |
   | `NEXTAUTH_SECRET`     | a random 32+ char string (`openssl rand -base64 32`) |
   | `AUTH_TRUST_HOST`     | `true`                                           |

   > `NEXTAUTH_URL` is **not** needed — `AUTH_TRUST_HOST=true` auto-detects
   > the Netlify domain. You can set `NEXTAUTH_URL=https://yoursite.netlify.app`
   > if you prefer to pin it.

4. Click **Deploy site**. The first build takes ~2-3 min.

## Step 4 — Verify the deploy (1 min)

1. Once deployed, open your Netlify URL.
2. The landing page should load (hero, features, periodic table cards).
3. Click **"Try Demo"** → you should land in the dashboard as
   `Dr. Demo Alchemist` (demo@chemquest.app / demo1234). The demo account is
   auto-created on first login (lazy seed), so this works even on a fresh DB.
4. Run the health check:
   ```bash
   curl https://yoursite.netlify.app/api/health
   # Expect: {"status":"ok","checks":{"db":"ok","authSecret":"ok","authOrigin":"ok"},...}
   ```

If all three checks are `ok`, the deploy is production-ready.

## Step 5 (optional) — Seed the demo account manually

The "Try Demo" button lazy-creates the account on first click, but if you want
to pre-seed it for reviewers:

```bash
curl -X POST https://yoursite.netlify.app/api/seed-demo
```

---

## How it works (architecture notes)

- **`netlify.toml`** — build command `prisma generate && next build`, publish
  `.next`, Node 20, and `@netlify/plugin-nextjs` (auto-installed by Netlify)
  handles App Router SSR as Netlify functions.
- **`prisma/schema.prisma`** — `provider = "sqlite"` stays (libSQL is
  SQLite-compatible; Prisma 6 supports driver adapters without preview flags).
- **`src/lib/db.ts`** — if `DATABASE_URL` starts with `libsql:`, instantiates
  `PrismaClient` with the `@prisma/adapter-libsql` adapter (pure JS — no
  native query engine shipped to the serverless function); otherwise uses the
  default Prisma client for local `file:` SQLite and auto-creates tables on
  first use.

## Troubleshooting

### "There is a problem with the server configuration"
`NEXTAUTH_SECRET` is missing in Netlify env vars. Generate one and set it.

### Demo login redirects to localhost
`AUTH_TRUST_HOST=true` is missing in Netlify env vars. Set it.

### Build fails on Netlify
Check the build log: the most common causes are a wrong `DATABASE_URL`
(Turso URL typo) or a missing env var. The build itself needs no DB —
`prisma generate` compiles the client only; tables are created by
`bun run turso:setup` (Step 2) and live data flows at runtime.

### Functions return 500 with "Query engine library not found"
This should never happen with the libSQL adapter (it's pure JS). If it does,
confirm `@prisma/adapter-libsql` and `@libsql/client` are in `package.json`
dependencies (they are, by default).

### Data resets on every visit
You're still using a `file:` DATABASE_URL. Switch to `libsql://...` + a Turso
auth token (Step 1).

---

Need the full generic deploy guide (VPS/Docker/Vercel)? See `DEPLOY.md`.
