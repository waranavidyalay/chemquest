import { NextResponse } from "next/server";
import { REACTIONS } from "@/lib/chem/reactions";

export async function GET() {
  return NextResponse.json({ reactions: REACTIONS });
}
