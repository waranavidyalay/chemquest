/**
 * ChemQuest — Turso / libSQL one-time setup.
 *
 * Creates the User + Profile tables on the database pointed at by
 * DATABASE_URL (must be a libsql:// URL) and optionally seeds the demo
 * account. Equivalent to `prisma db push`, but implemented directly over
 * libSQL HTTP so it works from any machine without the Prisma engine.
 *
 * Usage:
 *   DATABASE_URL=libsql://chemquest-<user>.turso.io \
 *   TURSO_AUTH_TOKEN=eyJ... \
 *   bun run turso:setup            # tables + demo account (recommended)
 *   bun run turso:setup --tables   # tables only, skip demo seed
 */

import { createClient } from "@libsql/client";
import bcrypt from "bcryptjs";

const url = process.env.DATABASE_URL ?? "";
const token = process.env.TURSO_AUTH_TOKEN ?? "";
const tablesOnly = process.argv.includes("--tables");

if (!url.startsWith("libsql:") && !url.startsWith("http")) {
  console.error(
    "✗ DATABASE_URL must be a libsql:// (Turso) URL.\n" +
      "  Example: DATABASE_URL=libsql://chemquest-<user>.turso.io TURSO_AUTH_TOKEN=... bun run turso:setup"
  );
  process.exit(1);
}

const client = createClient({ url, authToken: token || undefined });

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "password" TEXT NOT NULL,
    "avatar" TEXT,
    "country" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email")`,
  `CREATE TABLE IF NOT EXISTS "Profile" (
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
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Profile_userId_key" ON "Profile"("userId")`,
];

async function main() {
  console.log(`→ Connecting to ${url.replace(/\/\/.*@/, "//***@")}`);
  for (const stmt of SCHEMA) {
    await client.execute(stmt);
  }
  console.log("✓ Tables created (User, Profile).");

  if (!tablesOnly) {
    const demoEmail = "demo@chemquest.app";
    const hash = await bcrypt.hash("demo1234", 10);
    const existing = await client.execute({
      sql: `SELECT id FROM "User" WHERE email = ?`,
      args: [demoEmail],
    });
    if (existing.rows.length === 0) {
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      await client.execute({
        sql: `INSERT INTO "User" (id, email, name, password, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?)`,
        args: [id, demoEmail, "Dr. Demo Alchemist", hash, now, now],
      });
      await client.execute({
        sql: `INSERT INTO "Profile" (id, userId, level, xp, atoms, streak, unlockedElements, badges, quests, counters, lastVisit, updatedAt)
              VALUES (?, ?, 8, 340, 750, 12, ?, ?, ?, ?, ?, ?)`,
        args: [
          crypto.randomUUID(),
          id,
          JSON.stringify(Array.from({ length: 54 }, (_, i) => i + 1)),
          JSON.stringify([
            "first-element",
            "octet-master",
            "bond-forger",
            "reaction-wizard",
            "period-explorer",
            "streak-7",
            "quiz-duelist",
          ]),
          JSON.stringify([]),
          JSON.stringify({}),
          now.slice(0, 10),
          now,
        ],
      });
      console.log(`✓ Demo account seeded (${demoEmail} / demo1234).`);
    } else {
      console.log("✓ Demo account already exists — skipped.");
    }
  }

  client.close();
  console.log("✓ Setup complete. Deploy your site and press 'Try Demo'!");
}

main().catch((err) => {
  console.error("✗ Setup failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
