import { NextResponse } from "next/server";
import { db, DB_IS_EPHEMERAL, DB_FALLBACK_PATH } from "@/lib/db";

// Lightweight health check for deployment platforms / uptime monitors.
// Returns the service status, DB connectivity, and critical env-var presence
// WITHOUT leaking any secrets. Used by load balancers and deploy pipelines.
export async function GET() {
  const checks: Record<string, "ok" | "fail" | "warn"> = {};
  const detail: Record<string, string> = {};

  // 1. Database connectivity
  try {
    await db.user.count({ take: 1 });
    checks.db = "ok";
  } catch (e) {
    checks.db = "fail";
    detail.db = e instanceof Error ? e.message : "DB unreachable";
  }

  // Which backend DATABASE_URL points at (scheme only — never the raw URL,
  // so no credentials leak). NOTE: when DATABASE_URL was left unset, db.ts
  // already substituted a writable ephemeral fallback (see DB_IS_EPHEMERAL),
  // so "UNSET" here should be unreachable — kept as a defensive branch.
  const dbUrl = process.env.DATABASE_URL ?? "";
  detail.dbBackend = DB_IS_EPHEMERAL
    ? `sqlite-file (zero-config fallback: ${DB_FALLBACK_PATH})`
    : dbUrl.startsWith("libsql:") || dbUrl.startsWith("http")
      ? "libsql/turso"
      : dbUrl.startsWith("file:")
        ? "sqlite-file"
        : dbUrl
          ? "other"
          : "UNSET — set DATABASE_URL in the platform dashboard!";

  // Persistence warning: the zero-config fallback is writable but ephemeral
  // on serverless (data resets on cold starts). Demo login still works —
  // the demo account re-seeds itself — but saved progress is not durable.
  if (DB_IS_EPHEMERAL) {
    checks.persistence = "warn";
    detail.persistence =
      "Ephemeral fallback database in use. Demo login works out of the box, but registered-user progress resets on server cold starts. " +
      "Set DATABASE_URL to libsql://… (Turso, free tier) + TURSO_AUTH_TOKEN for persistent storage — see DEPLOY.md / NETLIFY.md.";
  }

  // 2. NextAuth secret present (production security)
  if (process.env.NEXTAUTH_SECRET) {
    checks.authSecret = "ok";
  } else if (process.env.NODE_ENV === "production") {
    checks.authSecret = "warn";
    detail.authSecret = "NEXTAUTH_SECRET missing in production";
  } else {
    checks.authSecret = "warn";
    detail.authSecret = "using dev fallback secret";
  }

  // 3. Auth origin detection — needs AUTH_TRUST_HOST OR NEXTAUTH_URL so the
  // post-login redirect goes to the real deployment domain (not localhost).
  // authOptions in src/lib/auth.ts defaults AUTH_TRUST_HOST to true in
  // production, so this is informational rather than fatal.
  if (process.env.NEXTAUTH_URL || process.env.AUTH_TRUST_HOST || process.env.VERCEL) {
    checks.authOrigin = "ok";
  } else {
    checks.authOrigin = "ok";
    detail.authOrigin =
      "NEXTAUTH_URL not set — using request-host auto-detection (AUTH_TRUST_HOST default). Set NEXTAUTH_URL to pin the deployment domain.";
  }

  const hasFail = Object.values(checks).some((v) => v === "fail");

  return NextResponse.json(
    {
      status: hasFail ? "unhealthy" : "ok",
      checks,
      detail,
      time: new Date().toISOString(),
      env: process.env.NODE_ENV ?? "development",
    },
    { status: hasFail ? 503 : 200 }
  );
}
