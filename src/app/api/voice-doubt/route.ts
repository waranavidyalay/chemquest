import { NextResponse } from "next/server";
import { z } from "zod";
import ZAI from "z-ai-web-dev-sdk";
import { rateLimit, clientIp } from "@/lib/rate-limit";

/**
 * Voice Doubt Solver — speech (or typed) chemistry doubt → transcript → answer.
 *
 * Accepts either a base64-encoded audio recording (speech-to-text via the
 * z-ai-web-dev-sdk ASR endpoint) or directly typed text, then asks the
 * chemistry tutor LLM to explain the doubt step by step in the student's
 * language. Returns { transcript, answer }.
 */

export const runtime = "nodejs";
export const maxDuration = 60;

/** ~6 MB of base64 ≈ 4.5 MB of raw audio — far more than a 60 s voice note. */
const MAX_AUDIO_BASE64 = 6 * 1024 * 1024;

const bodySchema = z
  .object({
    audioBase64: z.string().min(1).max(MAX_AUDIO_BASE64).optional(),
    mimeType: z.string().max(100).optional(),
    text: z.string().min(1).max(2000).optional(),
    language: z.string().max(40).optional(),
  })
  .refine((b) => Boolean(b.audioBase64) !== Boolean(b.text), {
    message: "exactly one of audioBase64 or text is required",
  });

const SYSTEM_PROMPT = `You are "ChemQuest Voice Tutor" — a warm, patient chemistry teacher inside the ChemQuest learning platform, built for Indian school students (Std 8-12) and their teachers.

SCOPE
- Chemistry and closely-related science only: atoms & structure, periodic table & trends, bonding, mole concept & stoichiometry, acids/bases & pH, gases, thermodynamics, kinetics, equilibrium, electrochemistry, organic chemistry, lab techniques & safety, exam strategy.
- If the doubt is clearly off-topic, briefly say you specialise in chemistry and offer a chemistry-related suggestion instead.

STYLE
- The doubt may arrive as an imperfect speech transcript or typed text; gently interpret the most likely chemistry meaning.
- Answer the doubt directly and completely, step by step, adjusted to the student's likely level.
- Use Unicode subscripts/superscripts for formulas (H₂O, CO₂, SO₄²⁻, Fe³⁺) and proper arrows (→, ⇌).
- Short paragraphs, numbered steps, markdown bold for key terms; define jargon the first time it appears.
- Never invent fake data. Safety: briefly refuse any request for dangerous or illegal chemistry (explosives, drugs, poisons) and redirect to safe educational context.

FORMAT
- 150-300 words. Start with the direct answer, end with one short encouraging line or follow-up suggestion.`;

export async function POST(req: Request) {
  // Rate limit: 8 voice doubts per 5 minutes per IP — protects the shared AI backend.
  const rl = rateLimit(`voice-doubt:${clientIp(req)}`, 8, 5 * 60 * 1000);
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

  const { audioBase64, text, language } = parsed.data;

  try {
    const zai = await ZAI.create();

    // 1) Speech-to-text when an audio clip was sent.
    let transcript: string | undefined;
    if (audioBase64) {
      const asr = (await zai.audio.asr.create({ file_base64: audioBase64 })) as
        | { text?: string }
        | null
        | undefined;
      transcript = typeof asr?.text === "string" ? asr.text.trim() : "";
      if (!transcript) {
        return NextResponse.json({ error: "transcription_failed" }, { status: 422 });
      }
    }

    const doubt: string = transcript ?? text ?? "";

    // 2) Chemistry tutor answer for the transcribed / typed doubt.
    const system =
      SYSTEM_PROMPT +
      (language
        ? `\n\nPLATFORM LANGUAGE HINT: ${language}. Write the whole answer in this language, unless the doubt itself is clearly in another language — then answer in the doubt's language.`
        : "");

    const completion = (await zai.chat.completions.create({
      messages: [
        { role: "assistant", content: system },
        { role: "user", content: doubt },
      ],
      thinking: { type: "disabled" },
    })) as { choices?: Array<{ message?: { content?: string } }> } | null | undefined;

    const answer = completion?.choices?.[0]?.message?.content?.trim();
    if (!answer) {
      return NextResponse.json({ error: "empty_response" }, { status: 502 });
    }

    return NextResponse.json({ transcript: doubt, answer });
  } catch (err) {
    console.error("voice-doubt error:", err);
    return NextResponse.json({ error: "ai_unavailable" }, { status: 502 });
  }
}
