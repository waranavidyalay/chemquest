import { NextResponse } from "next/server";
import { QUIZ_QUESTIONS, type QuizQuestion } from "@/lib/chem/quiz";

// Returns quiz questions filtered by topic + difficulty, shuffled.
// This keeps the 500-question dataset server-side, reducing client bundle size.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const topic = url.searchParams.get("topic") || "all";
  const difficulty = url.searchParams.get("difficulty") || "all";
  const count = Math.min(20, Math.max(1, parseInt(url.searchParams.get("count") || "5", 10)));
  const seed = parseInt(url.searchParams.get("seed") || String(Date.now()), 10);

  let pool: QuizQuestion[] = [...QUIZ_QUESTIONS];

  if (topic !== "all") {
    pool = pool.filter((q) => q.topic === topic);
  }
  if (difficulty !== "all") {
    const d = parseInt(difficulty, 10);
    pool = pool.filter((q) => q.difficulty === d);
  }

  // Fallback: if pool is too small, relax filters
  if (pool.length < count) {
    pool = [...QUIZ_QUESTIONS];
    if (topic !== "all") pool = pool.filter((q) => q.topic === topic);
  }
  if (pool.length < count) {
    pool = [...QUIZ_QUESTIONS];
  }

  // Deterministic shuffle using seed
  let s = seed;
  const rng = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const picked = pool.slice(0, count);
  return NextResponse.json({ questions: picked });
}
