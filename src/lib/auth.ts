import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { ensureDemoAccount, DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/demo";

// In NextAuth v4.24.x the canonical way to trust the request's forwarded host
// (so the origin is auto-detected behind any reverse proxy — Caddy, nginx,
// Vercel, Netlify, Docker) is the AUTH_TRUST_HOST env var. Without it AND
// without NEXTAUTH_URL set, NextAuth falls back to http://localhost:3000 as
// the origin, so the credentials sign-in response redirects the browser to
// localhost:3000 — which silently breaks login on any real deployment.
// We default it to "true" here so the app is production-ready out of the box;
// set NEXTAUTH_URL explicitly if you need a pinned origin.
if (process.env.NODE_ENV === "production" && !process.env.AUTH_TRUST_HOST && !process.env.NEXTAUTH_URL) {
  process.env.AUTH_TRUST_HOST = "true";
}

// Cookie configuration that works in every environment:
// 1. Direct HTTPS access (Vercel/Netlify/Cloudflare deployments)
// 2. Plain HTTP on localhost / 127.0.0.1 (browsers treat loopback origins as
//    trustworthy and allow Secure cookies to be set there)
// 3. Inside cross-site iframes (preview panels, embedded demos): NextAuth's
//    default `SameSite=Lax` is REJECTED in third-party contexts — the sign-in
//    request succeeds but the session cookie is never stored or sent, so the
//    app silently stays logged out. `SameSite=None` + `Secure` fixes that,
//    and `partitioned: true` (CHIPS) keeps the cookie working even when
//    browsers block unpartitioned third-party cookies.
const cookieOptions = {
  httpOnly: true,
  sameSite: "none" as const,
  path: "/",
  secure: true,
};
// NextAuth uses __Secure- / __Host- prefixed names in production (HTTPS-only
// prefixes); dev keeps the plain names so plain-HTTP localhost still works.
const production = process.env.NODE_ENV === "production";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  pages: {
    // We use a client-side modal, so point sign-in back to home
    signIn: "/",
  },
  cookies: {
    sessionToken: {
      name: production ? "__Secure-next-auth.session-token" : "next-auth.session-token",
      options: { ...cookieOptions, partitioned: true },
    },
    callbackUrl: {
      name: production ? "__Secure-next-auth.callback-url" : "next-auth.callback-url",
      options: cookieOptions,
    },
    csrfToken: {
      name: production ? "__Host-next-auth.csrf-token" : "next-auth.csrf-token",
      options: cookieOptions,
    },
    pkceCodeVerifier: {
      name: production ? "__Secure-next-auth.pkce.code_verifier" : "next-auth.pkce.code_verifier",
      options: cookieOptions,
    },
    state: {
      name: production ? "__Secure-next-auth.state" : "next-auth.state",
      options: cookieOptions,
    },
    nonce: {
      name: production ? "__Secure-next-auth.nonce" : "next-auth.nonce",
      options: cookieOptions,
    },
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password ?? "";
        if (!email || !password) return null;

        try {
          // Brute-force guard. The canonical demo account gets a generous cap
          // (it is a shared, publicly-documented login used by reviewers and
          // exhibition visitors — lockouts there just look like "demo broken").
          const maxAttempts = email === DEMO_EMAIL ? 30 : 8;
          const rl = rateLimit(`signin:${email}`, maxAttempts, 5 * 60_000);
          if (!rl.allowed) {
            console.warn(`[auth] rate-limited sign-in for ${email} (retry in ${Math.ceil(rl.retryAfterMs / 1000)}s)`);
            return null;
          }

          // Lazy demo seeding: if someone signs in with the canonical demo
          // credentials and the demo account doesn't exist yet (e.g. on a fresh
          // production DB after deploy, or the /api/seed-demo call was missed),
          // create it on the fly so the "Try demo" flow never fails.
          if (email === DEMO_EMAIL && password === DEMO_PASSWORD) {
            try {
              await ensureDemoAccount();
            } catch (err) {
              // If seeding fails, fall through to normal lookup — a previously
              // seeded account may still authenticate successfully.
              console.error("[auth] demo seed failed:", err instanceof Error ? err.message : err);
            }
          }

          const user = await db.user.findUnique({
            where: { email },
          });
          if (!user) return null;
          const ok = await bcrypt.compare(password, user.password);
          if (!ok) return null;
          return {
            id: user.id,
            email: user.email,
            name: user.name ?? undefined,
          };
        } catch (err) {
          // Surface the REAL cause (missing DATABASE_URL, unreachable Turso,
          // missing tables, engine binary issues...) in the platform's
          // function logs instead of failing as a generic "CredentialsSignin".
          console.error("[auth] authorize DB error:", err instanceof Error ? err.message : err);
          return null;
        }
      },
    }),
    // Google OAuth — only active when env vars are set
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? [
          (await import("next-auth/providers/google")).default({
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
          }),
        ]
      : []),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.email = user.email ?? "";
        token.name = user.name ?? "";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string }).id = token.id as string;
        session.user.email = token.email as string;
        session.user.name = (token.name as string) ?? session.user.name;
      }
      return session;
    },
  },
  // A stable NEXTAUTH_SECRET must be present in production. We keep a dev
  // fallback so local `bun run dev` works out of the box, but warn loudly.
  secret: process.env.NEXTAUTH_SECRET || "chemquest-dev-secret-change-in-production",
};

if (process.env.NODE_ENV === "production" && !process.env.NEXTAUTH_SECRET) {
  console.warn(
    "[auth] WARNING: NEXTAUTH_SECRET is not set in production. " +
      "Set a stable secret (e.g. `openssl rand -base64 32`) to keep sessions secure and valid across restarts."
  );
}
