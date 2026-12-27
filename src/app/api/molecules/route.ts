import { NextResponse } from "next/server";
import { MOLECULES } from "@/lib/chem/molecules";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const bondType = url.searchParams.get("bondType");
  let result = MOLECULES;
  if (bondType && bondType !== "all") {
    result = result.filter((m) => m.bondType === bondType);
  }
  return NextResponse.json({ molecules: result });
}
