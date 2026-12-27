import bcrypt from "bcryptjs";
import { db } from "@/lib/db";

// Shared demo-account definition so the demo user is always created with the
// exact same rich progress whether it's seeded by /api/seed-demo OR lazily by
// the auth provider on the first demo login. This makes the "Try demo" flow
// bulletproof — it works even if /api/seed-demo was never called (e.g. a fresh
// production DB after deploy).

export const DEMO_EMAIL = "demo@chemquest.app";
export const DEMO_PASSWORD = "demo1234";
export const DEMO_NAME = "Dr. Demo Alchemist";

// Rich demo progress: level 8, lots of atoms, ~54 elements unlocked, badges.
const DEMO_UNLOCKED = Array.from({ length: 54 }, (_, i) => i + 1); // Z 1..54
const DEMO_BADGES = [
  "first-element",
  "octet-master",
  "bond-forger",
  "reaction-wizard",
  "period-explorer",
  "streak-7",
  "quiz-duelist",
];
const DEMO_QUESTS = [
  { id: "q-explore", title: "Discover 3 new elements", goal: 3, progress: 3, reward: { xp: 60, atoms: 30 }, done: true },
  { id: "q-build", title: "Build 2 stable atoms", goal: 2, progress: 1, reward: { xp: 80, atoms: 40 }, done: false },
  { id: "q-bonds", title: "Forge 2 molecules", goal: 2, progress: 2, reward: { xp: 90, atoms: 45 }, done: true },
  { id: "q-balance", title: "Balance 3 reactions", goal: 3, progress: 2, reward: { xp: 120, atoms: 60 }, done: false },
];
const DEMO_COUNTERS = {
  elementsDiscovered: 48,
  atomsBuilt: 12,
  moleculesForged: 9,
  reactionsBalanced: 6,
  quizWins: 4,
};

// Idempotently ensure the demo account exists with the canonical password and
// rich progress. Safe to call on every demo sign-in. Returns the user row.
export async function ensureDemoAccount() {
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const existing = await db.user.findUnique({
    where: { email: DEMO_EMAIL },
    include: { progress: true },
  });

  if (!existing) {
    const created = await db.user.create({
      data: {
        email: DEMO_EMAIL,
        name: DEMO_NAME,
        password: hash,
        progress: {
          create: {
            level: 8,
            xp: 340,
            atoms: 750,
            streak: 12,
            unlockedElements: JSON.stringify(DEMO_UNLOCKED),
            badges: JSON.stringify(DEMO_BADGES),
            quests: JSON.stringify(DEMO_QUESTS),
            counters: JSON.stringify(DEMO_COUNTERS),
            lastVisit: new Date().toISOString().slice(0, 10),
          },
        },
      },
      include: { progress: true },
    });
    return created;
  }

  // Ensure the known demo password & name are set (in case they drifted).
  await db.user.update({
    where: { id: existing.id },
    data: { password: hash, name: DEMO_NAME },
  });

  // Refresh progress to the canonical rich state so re-seeding keeps demo fresh.
  if (existing.progress) {
    await db.profile.update({
      where: { userId: existing.id },
      data: {
        level: 8,
        xp: 340,
        atoms: 750,
        streak: 12,
        unlockedElements: JSON.stringify(DEMO_UNLOCKED),
        badges: JSON.stringify(DEMO_BADGES),
        quests: JSON.stringify(DEMO_QUESTS),
        counters: JSON.stringify(DEMO_COUNTERS),
        lastVisit: new Date().toISOString().slice(0, 10),
      },
    });
  } else {
    await db.profile.create({
      data: {
        userId: existing.id,
        level: 8,
        xp: 340,
        atoms: 750,
        streak: 12,
        unlockedElements: JSON.stringify(DEMO_UNLOCKED),
        badges: JSON.stringify(DEMO_BADGES),
        quests: JSON.stringify(DEMO_QUESTS),
        counters: JSON.stringify(DEMO_COUNTERS),
        lastVisit: new Date().toISOString().slice(0, 10),
      },
    });
  }

  return { ...existing, password: hash, name: DEMO_NAME };
}
