import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

// GET — load the logged-in user's saved game progress
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  }
  const userId = (session.user as { id: string }).id;
  let profile = await db.profile.findUnique({ where: { userId } });
  if (!profile) {
    profile = await db.profile.create({ data: { userId } });
  }
  return NextResponse.json(profileToClient(profile));
}

// PUT — save (upsert) the logged-in user's progress
export async function PUT(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  }
  const userId = (session.user as { id: string }).id;
  const body = await req.json();

  const data = {
    level: clampInt(body.level, 1, 9999),
    xp: clampInt(body.xp, 0, 9_999_999),
    atoms: clampInt(body.atoms, 0, 9_999_999),
    streak: clampInt(body.streak, 0, 9999),
    unlockedElements: JSON.stringify(
      Array.isArray(body.unlockedElements) ? body.unlockedElements : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    ),
    badges: JSON.stringify(Array.isArray(body.badges) ? body.badges : []),
    quests: JSON.stringify(Array.isArray(body.quests) ? body.quests : []),
    counters: JSON.stringify(
      body.counters && typeof body.counters === "object" ? body.counters : {}
    ),
    lastVisit: typeof body.lastVisit === "string" ? body.lastVisit : null,
  };

  const profile = await db.profile.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  });

  return NextResponse.json(profileToClient(profile));
}

function clampInt(v: unknown, min: number, max: number) {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function profileToClient(p: {
  level: number;
  xp: number;
  atoms: number;
  streak: number;
  unlockedElements: string;
  badges: string;
  quests: string;
  counters: string;
  lastVisit: string | null;
}) {
  return {
    level: p.level,
    xp: p.xp,
    atoms: p.atoms,
    streak: p.streak,
    unlockedElements: safeParse(p.unlockedElements, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]),
    badges: safeParse<string[]>(p.badges, []),
    quests: safeParse(p.quests, []),
    counters: safeParse(p.counters, {}),
    lastVisit: p.lastVisit,
  };
}

function safeParse<T>(s: string, fallback: T): T {
  try {
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
}
