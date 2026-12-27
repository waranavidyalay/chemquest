import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output is required by the self-host build/start scripts
  // (`cp -r .next/static .next/standalone/.next/` + `node .next/standalone/server.js`).
  // Platform deploys (Vercel/Netlify) override this automatically, so it is
  // harmless there.
  output: "standalone",
  // Allow the dev HMR/assets when the app is embedded in a cross-origin
  // iframe (preview panels load it via 127.0.0.1 / alternate origins).
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  // Full type checking runs during `next build` (tsc is clean — keep it on
  // so regressions surface in CI/build logs instead of silently deploying).
  typescript: {
    ignoreBuildErrors: false,
  },
  // Note: Next 16 no longer runs ESLint during builds, so no eslint key needed.
  // Keep native/external packages out of the server bundle so Prisma's
  // query engine binary and bcrypt native bits resolve correctly at runtime.
  serverExternalPackages: ["@prisma/client", "bcryptjs"],
  // Force the Prisma query engine + client into the standalone bundle —
  // without this the traced output can miss the native engine binary and
  // the server crashes at runtime with "Query engine library not found".
  outputFileTracingIncludes: {
    "/**": ["./node_modules/@prisma/**", "./node_modules/.prisma/**"],
  },
  reactStrictMode: false,
};

export default nextConfig;
