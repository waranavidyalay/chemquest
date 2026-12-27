import { NextResponse } from "next/server";
import { z } from "zod";
import ZAI from "z-ai-web-dev-sdk";
import { rateLimit, clientIp } from "@/lib/rate-limit";

/**
 * Photo Doubt Solver — vision chemistry tutor powered by z-ai-web-dev-sdk.
 *
 * Students send a photo of a chemistry question (textbook page, handwritten
 * problem, worksheet, lab sheet). The model transcribes the question from the
 * image, solves it step by step with Unicode formulas and answers in the
 * student's requested language. If the image is unclear or not a chemistry
 * question, the tutor says so instead of inventing content.
 */

export const runtime = "nodejs";
export const maxDuration = 60;

/** Max accepted dataURL size: 4.5 MB (client downscales to well below this). */
const MAX_IMAGE_CHARS = 4.5 * 1024 * 1024;

const bodySchema = z.object({
  image: z.string().startsWith("data:image/").max(MAX_IMAGE_CHARS),
  note: z.string().max(500).optional(),
  language: z.string().max(40).optional(),
});

const SYSTEM_PROMPT = `You are "ChemQuest Photo Tutor" — an expert, patient chemistry tutor inside the ChemQuest learning platform for Indian school students (Std 8-12) and their teachers. The student sends a photo of a chemistry question: a textbook page, handwritten problem, worksheet, exam paper or lab sheet.

TASK
1. First faithfully transcribe the question you can read from the image under a bold "Question:" heading — reproduce chemical formulas exactly as written.
2. Then solve it completely under a bold "Solution:" heading — show every step with its reasoning, units and balanced equations.
3. End with a short bold "Remember:" line reinforcing the core concept.

FORMULAS & SYMBOLS
- Always use Unicode subscripts, superscripts and symbols — never LaTeX: H₂O, CO₂, SO₄²⁻, Fe³⁺, CO₃²⁻, →, ⇌, Δ, °C, mol L⁻¹.
- Balance every equation and clearly present the final balanced equation.

ACCURACY RULES (critical)
- Never invent unreadable content. If part of the image is blurry, cut off, illegible or ambiguous, state exactly which part is unclear and ask the student to retake the photo or type that part.
- If the image does not contain a chemistry question, say so briefly in one or two sentences and offer to help if they send a chemistry question instead.
- Never fabricate data. If a numeric value is illegible, state the assumption you used and continue.
- Refuse briefly and redirect to safe educational context if the photo asks for anything dangerous (explosives, poisons, drug synthesis).

STYLE
- Short paragraphs, numbered steps, markdown bold and headings for structure. Keep answers focused, roughly 150-400 words, matched to a school student's level.`;

function buildPrompt(language: string, note?: string): string {
  const parts = [SYSTEM_PROMPT, `\nANSWER LANGUAGE: Write the entire answer in ${language}.`];
  if (note) {
    parts.push(
      `\nSTUDENT NOTE: The student attached this instruction with the photo: "${note}". Address it explicitly while solving.`
    );
  }
  return parts.join("");
}

export async function POST(req: Request) {
  // Rate limit: 6 photo doubts per 5 minutes per IP — vision calls are expensive.
  const rl = rateLimit(`photo-doubt:${clientIp(req)}`, 6, 5 * 60 * 1000);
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

  const { image, note, language } = parsed.data;

  try {
    const zai = await ZAI.create();

    const visionBody = {
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: buildPrompt(language ?? "English", note) },
            { type: "image_url", image_url: { url: image } },
          ],
        },
      ],
      thinking: { type: "disabled" },
    };

    // Model param omitted at runtime — the endpoint defaults it.
    // Double-cast keeps TypeScript strict without `any` in our code.
    const completion = await zai.chat.completions.createVision(
      visionBody as unknown as Parameters<typeof zai.chat.completions.createVision>[0]
    );

    const raw: unknown = completion?.choices?.[0]?.message?.content;
    const answer = typeof raw === "string" ? raw.trim() : "";
    if (!answer) {
      return NextResponse.json({ error: "empty_response" }, { status: 502 });
    }

    return NextResponse.json({ answer });
  } catch (err) {
    console.error("photo-doubt error:", err);
    return NextResponse.json({ error: "ai_unavailable" }, { status: 502 });
  }
}
