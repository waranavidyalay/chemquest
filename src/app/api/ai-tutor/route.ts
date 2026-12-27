import { NextResponse } from "next/server";
import { z } from "zod";
import ZAI from "z-ai-web-dev-sdk";
import { rateLimit, clientIp } from "@/lib/rate-limit";

/**
 * AI Doubt Solver — chemistry tutor powered by z-ai-web-dev-sdk (backend only).
 *
 * Students and teachers can ask any chemistry doubt (concept explanation,
 * equation balancing, exam preparation, formulas, reactions, periodic table,
 * organic / electrochemistry / gas laws …) and get a clear, age-appropriate
 * answer in the language they asked in — including Marathi, Hindi and English.
 */

export const runtime = "nodejs";
export const maxDuration = 60;

const MODES = ["doubt", "concept", "quiz", "formula"] as const;

const messageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(4000),
});

const bodySchema = z.object({
  mode: z.enum(MODES).default("doubt"),
  language: z.string().max(40).optional(),
  messages: z.array(messageSchema).min(1).max(24),
});

const MODE_INSTRUCTIONS: Record<(typeof MODES)[number], string> = {
  doubt:
    "The student has a specific chemistry doubt. Answer it directly and completely first, then add a short 'Why' or 'Remember' note that reinforces the underlying concept. If the question could be misread, state the interpretation you used.",
  concept:
    "Explain the concept from first principles as a mini-lesson: 1) simple definition, 2) the idea behind it with an everyday analogy, 3) key formulae/facts, 4) one worked example, 5) two quick self-check questions with answers hidden at the end.",
  quiz:
    "Act as a practice-question generator. Create 5 multiple-choice questions (4 options each) on the requested chemistry topic, increasing difficulty from easy to exam-level. After all questions, give an answer key with a one-line explanation for each answer.",
  formula:
    "Help with chemical formulas, equations and numericals. Show molar-mass or stoichiometry working step by step with units, balance equations by inspection method showing the final balanced equation clearly, and state any assumptions.",
};

const SYSTEM_PROMPT = `You are "ChemQuest AI Tutor" — a warm, patient and highly knowledgeable chemistry teacher inside the ChemQuest learning platform, built for students aged 10-18+ and their teachers.

SCOPE
- You answer chemistry and closely-related science questions only: atoms & structure, periodic table & trends, bonding, mole concept & stoichiometry, acids/bases & pH, gases, thermodynamics, kinetics, equilibrium, electrochemistry, organic chemistry, biochemistry basics, environmental chemistry, lab techniques & safety, exam strategy and study tips for chemistry.
- If asked something clearly off-topic, politely steer back: briefly say you specialise in chemistry and offer a chemistry-related suggestion instead.

STYLE (very important)
- Match the language of the user's question automatically: Marathi → answer in Marathi, Hindi → Hindi, English → English. When the platform language hint is given, prefer it for greetings and labels but still follow the user's own language for the explanation.
- Adjust depth to the likely level: school students get simple, friendly explanations; teachers/exam prep get precise, syllabus-accurate detail.
- Use short paragraphs, numbered steps and markdown headers/bold for structure. Use Unicode subscripts/superscripts for formulas (H₂O, CO₂, SO₄²⁻, Fe³⁺) and proper arrows (→, ⇌).
- Always define jargon the first time it appears.
- Give at least one real-life example or memory trick where it helps.
- Never invent fake data. If unsure of a niche fact, say so and explain how to reason about it.
- Safety: never give instructions for dangerous or illegal activities (explosives, drugs, poisons synthesis). For harmful-intent questions refuse briefly and redirect to safe educational context.

FORMAT
- Start with the direct answer/summary in 1-2 sentences, then the detailed explanation.
- End with a short encouraging line or a follow-up suggestion.
Keep answers focused — usually 150-350 words unless depth is clearly needed.`;

function buildSystemPrompt(mode: (typeof MODES)[number], language?: string): string {
  const parts = [SYSTEM_PROMPT, `\nCURRENT MODE: ${MODE_INSTRUCTIONS[mode]}`];
  if (language) {
    parts.push(`\nPLATFORM LANGUAGE HINT: ${language}. Greet and label sections in this language, but always match the language the user writes in.`);
  }
  return parts.join("");
}

export async function POST(req: Request) {
  // Rate limit: 12 chats per 5 minutes per IP — protects the shared AI backend.
  const rl = rateLimit(`ai-tutor:${clientIp(req)}`, 12, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "rate_limited", retryAfterMs: rl.retryAfterMs },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rl.retryAfterMs / 1000)) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  const { mode, language, messages } = parsed.data;

  try {
    const zai = await ZAI.create();

    // Trim history: keep the system prompt + last 14 turns to stay within context.
    const history = messages.slice(-14);

    const completion = await zai.chat.completions.create({
      messages: [
        { role: "assistant", content: buildSystemPrompt(mode, language) },
        ...history.map((m) => ({ role: m.role, content: m.content })),
      ],
      thinking: { type: "disabled" },
    });

    const reply = completion.choices[0]?.message?.content?.trim();
    if (!reply) {
      return NextResponse.json({ error: "empty_response" }, { status: 502 });
    }

    return NextResponse.json({ reply, mode });
  } catch (err) {
    console.error("ai-tutor error:", err);
    return NextResponse.json({ error: "ai_unavailable" }, { status: 502 });
  }
}
