import { NextResponse } from "next/server";
import { GLOSSARY, searchGlossary, type GlossaryCategory } from "@/lib/chem/glossary";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const query = url.searchParams.get("q") || "";
  const category = url.searchParams.get("category") || "all";

  let result = query ? searchGlossary(query) : [...GLOSSARY];
  if (category !== "all") {
    result = result.filter((e) => e.category === (category as GlossaryCategory));
  }
  return NextResponse.json({ terms: result, total: GLOSSARY.length });
}
