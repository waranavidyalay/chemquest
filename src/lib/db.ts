import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql";

/**
 * ChemQuest database client — dual backend, zero config switches:
 *
 * - `DATABASE_URL=file:...`  → local SQLite file (sandbox, VPS, Docker).
 *   A lazy bootstrap runs `CREATE TABLE IF NOT EXISTS` once per process, so a
 *   FRESH database file (e.g. `/tmp/chemquest.db` on serverless platforms)
 *   becomes usable on the very first query without running `prisma db push`.
 *
 * - `DATABASE_URL=libsql://...` (+ optional `TURSO_AUTH_TOKEN`) → Turso
 *   (libSQL over HTTP). This is the RECOMMENDED setup for Netlify/Vercel
 *   because the database persists across serverless invocations. Set up
 *   tables once with `bun scripts/turso-setup.ts` (see DEPLOY.md).
 *
 * Both paths export the exact same `db` client, so no route code changes.
 */

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  dbBootstrap?: Promise<void>;
};

/**
 * ZERO-CONFIG FALLBACK for fresh deploys (Netlify/Vercel/Docker) where the
 * platform env vars were never set. Without DATABASE_URL Prisma refuses to
 * start ("Environment variable not found: DATABASE_URL") and EVERY login —
 * including the demo — fails as a generic `CredentialsSignin`.
 *
 * We instead point Prisma at a WRITABLE SQLite file and let the schema
 * bootstrap below create tables on first query:
 * - Linux/serverless → /tmp/chemquest.db (the only writable dir on
 *   Netlify/Vercel/Lambda functions). Data is EPHEMERAL: it survives while
 *   the function instance stays warm and resets on cold starts — perfectly
 *   fine for demos/exhibitions, and the demo account re-seeds itself.
 * - Windows dev → ./db/chemquest-fallback.db.
 *
 * For PERSISTENT storage set DATABASE_URL to libsql://… (+ TURSO_AUTH_TOKEN)
 * in the platform dashboard — see DEPLOY.md / NETLIFY.md.
 */
// NOTE: use an absolute path on Windows (relative file: URLs are resolved
// against the prisma/schema.prisma directory, which surprises everyone).
const FALLBACK_PATH =
  process.platform === "win32"
    ? `file:${join(process.cwd(), "db", "chemquest-fallback.db").replace(/\\/g, "/")}`
    : "file:/tmp/chemquest.db";

let usedFallback = false;
if (!process.env.DATABASE_URL) {
  if (process.platform === "win32") {
    try {
      // The ./db folder may not exist on a pristine checkout — create it.
      mkdirSync(join(process.cwd(), "db"), { recursive: true });
    } catch {
      /* best effort — Prisma will surface a clear error if this truly fails */
    }
  }
  process.env.DATABASE_URL = FALLBACK_PATH;
  usedFallback = true;
  console.warn(
    `[db] DATABASE_URL was not set — falling back to ${FALLBACK_PATH}. ` +
      `Data is EPHEMERAL on serverless (reset on cold start). ` +
      `Set DATABASE_URL (libsql:// + TURSO_AUTH_TOKEN) for persistent storage — see DEPLOY.md.`
  );
}

/** True when we are running on the ephemeral fallback database. */
export const DB_IS_EPHEMERAL = usedFallback;
/** The fallback file: URL (only meaningful when DB_IS_EPHEMERAL is true). */
export const DB_FALLBACK_PATH = FALLBACK_PATH;

const DATABASE_URL = process.env.DATABASE_URL ?? "";
const IS_LIBSQL = DATABASE_URL.startsWith("libsql:") || DATABASE_URL.startsWith("http");

function buildClient(): PrismaClient {
  if (IS_LIBSQL) {
    // Turso / libSQL server — talks HTTP, works on serverless platforms.
    // NOTE: @prisma/adapter-libsql v6 takes a CONFIG object ({ url, authToken })
    // and builds its own client internally — passing a Client instance here
    // makes every query fail with "URL_INVALID: The URL 'undefined'".
    const token = process.env.TURSO_AUTH_TOKEN;
    const adapter = new PrismaLibSQL({
      url: DATABASE_URL,
      authToken: token || undefined,
    });
    return new PrismaClient({ adapter, log: ["error"] });
  }
  // Plain SQLite file (local dev, Docker, VPS, or ephemeral /tmp on serverless).
  return new PrismaClient({ log: ["error"] });
}

/**
 * Idempotent schema bootstrap. Runs at most once per process; on an existing
 * database it is a cheap no-op (IF NOT EXISTS). Columns mirror
 * prisma/schema.prisma exactly (User + Profile).
 *
 * Runs for BOTH backends:
 * - file: SQLite (local dev, Docker, VPS, ephemeral /tmp on serverless)
 * - libsql: (Turso) — so a FRESH Turso database works with zero manual
 *   setup (scripts/turso-setup.ts is no longer a required step; it remains
 *   useful for pre-seeding from a local machine).
 */
async function bootstrapSqliteSchema(client: PrismaClient): Promise<void> {
  if (!IS_LIBSQL && !DATABASE_URL.startsWith("file:")) return;
  await client.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "User" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "email" TEXT NOT NULL,
      "name" TEXT,
      "password" TEXT NOT NULL,
      "avatar" TEXT,
      "country" TEXT,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL
    )
  `);
  await client.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email")`);
  await client.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "Profile" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "userId" TEXT NOT NULL,
      "level" INTEGER NOT NULL DEFAULT 1,
      "xp" INTEGER NOT NULL DEFAULT 0,
      "atoms" INTEGER NOT NULL DEFAULT 50,
      "streak" INTEGER NOT NULL DEFAULT 1,
      "unlockedElements" TEXT NOT NULL DEFAULT '[1,2,3,4,5,6,7,8,9,10]',
      "badges" TEXT NOT NULL DEFAULT '[]',
      "quests" TEXT NOT NULL DEFAULT '[]',
      "counters" TEXT NOT NULL DEFAULT '{}',
      "lastVisit" TEXT,
      "updatedAt" DATETIME NOT NULL,
      CONSTRAINT "Profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
    )
  `);
  await client.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "Profile_userId_key" ON "Profile"("userId")`);
}

function ensureSchema(client: PrismaClient): Promise<void> {
  globalForPrisma.dbBootstrap ??= bootstrapSqliteSchema(client).catch((err) => {
    // Allow a retry on the next query instead of caching the failure.
    globalForPrisma.dbBootstrap = undefined;
    throw err;
  });
  return globalForPrisma.dbBootstrap;
}

const _client = globalForPrisma.prisma ?? buildClient();

export const db = _client.$extends({
  query: {
    $allModels: {
      async $allOperations({ args, query }) {
        await ensureSchema(_client);
        return query(args);
      },
    },
  },
}) as unknown as PrismaClient;

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = _client;
