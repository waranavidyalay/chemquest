import { NextResponse } from "next/server";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { ensureDemoAccount, DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/demo";

// Idempotently creates a demo account with rich progress so reviewers can
// log in instantly without registering. Safe to call multiple times.
export async function POST(req: Request) {
  // Guard against abuse: 10 seed calls per IP per 5 minutes is plenty for
  // the "Try demo" button while stopping scripted hammering.
  const rl = rateLimit(`seed-demo:${clientIp(req)}`, 10, 5 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rl.retryAfterMs / 1000)) } }
    );
  }

  try {
    await ensureDemoAccount();
    return NextResponse.json({ ok: true, email: DEMO_EMAIL, password: DEMO_PASSWORD });
  } catch (e) {
    // Log the real cause (missing DATABASE_URL, unreachable Turso, missing
    // tables…) so it shows up in the platform's function logs.
    console.error("[seed-demo] failed:", e instanceof Error ? e.message : e);
    return NextResponse.json(
      { error: "Failed to seed demo account." },
      { status: 500 }
    );
  }
}
