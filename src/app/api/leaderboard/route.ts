import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// Returns top players by level then xp. Includes the requesting user's rank if logged in.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const myEmail = url.searchParams.get("me")?.toLowerCase();

  const rows = await db.profile.findMany({
    take: 50,
    orderBy: [{ level: "desc" }, { xp: "desc" }],
    include: { user: { select: { name: true, email: true } } },
  });

  const board = rows.map((r, i) => ({
    rank: i + 1,
    name: r.user.name ?? "Alchemist",
    level: r.level,
    xp: r.xp,
    atoms: r.atoms,
    streak: r.streak,
    you: myEmail ? r.user.email?.toLowerCase() === myEmail : false,
  }));

  let myRank: number | null = null;
  if (myEmail) {
    const idx = board.findIndex((b) => b.you);
    myRank = idx >= 0 ? idx + 1 : null;
  }

  return NextResponse.json({ board, myRank });
}
