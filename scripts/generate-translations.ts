/**
 * ChemQuest translation generator.
 *
 * Translates the merged English dictionary (base strings + feature fragments)
 * into every ChemQuest locale using the z-ai-web-dev-sdk LLM, writing results
 * to src/lib/i18n/locales/{code}.json.
 *
 * - Idempotent & resumable: existing translations in the locale JSON are kept;
 *   only missing keys are translated.
 * - Validates placeholders ({xp} etc.) survive translation; falls back to
 *   English when a translation is unusable.
 *
 * Usage:
 *   bun scripts/generate-translations.ts                # all locales, missing keys only
 *   bun scripts/generate-translations.ts --locale=mr    # one locale
 *   bun scripts/generate-translations.ts --force        # retranslate everything
 */
import { readFileSync, writeFileSync, existsSync } from "fs";
import path from "path";
import ZAI from "z-ai-web-dev-sdk";

const ROOT = process.cwd();
const LOCALE_DIR = path.join(ROOT, "src/lib/i18n/locales");
const KEYS_DIR = path.join(ROOT, "src/lib/i18n/keys");

const TARGET_LOCALES = [
  "hi", "mr", "bn", "ta", "te", "kn", "ml", "gu", "pa", "or", "as", "ur",
  "sa", "ne", "mai", "gom", "doi", "brx", "mni", "sd", "ks", "sat", "es", "fr",
] as const;

type Dict = Record<string, string>;

const LANGUAGE_NAMES: Record<string, string> = {
  hi: "Hindi", mr: "Marathi", bn: "Bengali", ta: "Tamil", te: "Telugu",
  kn: "Kannada", ml: "Malayalam", gu: "Gujarati", pa: "Punjabi", or: "Odia",
  as: "Assamese", ur: "Urdu", sa: "Sanskrit", ne: "Nepali", mai: "Maithili",
  gom: "Konkani", doi: "Dogri", brx: "Boro (Bodo)", mni: "Manipuri (Meitei)",
  sd: "Sindhi", ks: "Kashmiri", sat: "Santali", es: "Spanish", fr: "French",
};

const BATCH_SIZE = 60;
const LOCALE_CONCURRENCY = 1;
/** Exponential backoff between batch retry attempts (ms) — survives backend rate limits. */
const RETRY_DELAYS = [5000, 15000, 45000, 90000, 180000];
/** Gentle pacing between batches to stay under the shared AI quota. */
const INTER_BATCH_DELAY = 4000;

// ── Build the merged English dictionary ─────────────────────────────────────
async function loadMergedEnglish(): Promise<Dict> {
  const base = JSON.parse(
    readFileSync(path.join(LOCALE_DIR, "en.json"), "utf8")
  ) as Dict;
  const { readdirSync } = await import("fs");
  const files = readdirSync(KEYS_DIR).filter((f) => f.endsWith(".ts")).sort();
  for (const f of files) {
    const mod = await import(path.join(KEYS_DIR, f));
    const frag = (mod as Record<string, unknown>).keys as Dict | undefined;
    if (!frag) {
      console.warn(`WARN: keys/${f} has no "keys" export — skipped`);
      continue;
    }
    Object.assign(base, frag);
  }
  return base;
}

function extractPlaceholders(s: string): string[] {
  return [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
}

function samePlaceholders(a: string, b: string): boolean {
  const pa = extractPlaceholders(a).join(",");
  const pb = extractPlaceholders(b).join(",");
  return pa === pb;
}

function parseJsonLoose(text: string): Record<string, string> | null {
  let t = text.trim();
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) t = fence[1].trim();
  const start = t.indexOf("{");
  if (start === -1) return null;
  const end = t.lastIndexOf("}");
  if (end !== -1 && end > start) {
    try {
      const parsed = JSON.parse(t.slice(start, end + 1));
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, string>;
      }
    } catch {
      // fall through to recovery
    }
  }
  // JSON malformed or truncated (output token limit). Salvage pair-by-pair —
  // this works even when the closing brace was cut off mid-stream.
  const recovered: Record<string, string> = {};
  const body = end > start ? t.slice(start, end + 1) : t.slice(start);
  const pairRe = /"([\w.\-]+)"\s*:\s*"((?:[^"\\]|\\.)*)"/g;
  let m: RegExpExecArray | null;
  while ((m = pairRe.exec(body)) !== null) {
    try {
      recovered[m[1]] = JSON.parse(`"${m[2]}"`);
    } catch {
      recovered[m[1]] = m[2];
    }
  }
  return Object.keys(recovered).length > 0 ? recovered : null;
}

function chunk<T>(arr: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

/**
 * Split into batches bounded by BOTH key count and source-char budget —
 * large batches overflow the model's output token limit and get truncated.
 */
function chunkByBudget(entries: [string, string][], maxKeys: number, maxChars: number): [string, string][][] {
  const out: [string, string][][] = [];
  let cur: [string, string][] = [];
  let chars = 0;
  for (const entry of entries) {
    const len = entry[1].length;
    if (cur.length > 0 && (cur.length >= maxKeys || chars + len > maxChars)) {
      out.push(cur);
      cur = [];
      chars = 0;
    }
    cur.push(entry);
    chars += len;
  }
  if (cur.length > 0) out.push(cur);
  return out;
}

async function translateBatch(
  zai: Awaited<ReturnType<typeof ZAI.create>>,
  locale: string,
  langName: string,
  entries: [string, string][]
): Promise<Record<string, string>> {
  const payload: Record<string, string> = {};
  for (const [k, v] of entries) payload[k] = v;

  const sys = `You are a professional translator localising "ChemQuest", a chemistry learning app for Indian school students (Std 8-12) and teachers.

Translate every value into ${langName} (${locale}).

STRICT RULES:
- Your ENTIRE reply must be ONE valid JSON object in this exact shape: {"key": "translated value", ...}
- Example of the required output format: {"app.name": "ChemQuest", "hud.level": "<translated>"}
- Never reply with an empty object, a markdown table, a numbered list, or explanations — only the JSON object.
- Keep every {placeholder} like {xp} or {n} EXACTLY as-is, untranslated.
- Keep chemical formulas, symbols, IUPAC names, units (g, mL, mol, kPa, K) and numbers unchanged (H2O, CO2, NaCl, CuSO4, pH, H+, e-).
- Use the standard scientific terminology of ${langName}; where a modern scientific term has no established ${langName} equivalent, use a natural transliteration or keep the English term.
- Keep translations short and UI-appropriate (buttons and labels must stay compact).
- Do not add or drop keys. Return all keys you received.`;

  const completion = await zai.chat.completions.create({
    messages: [
      { role: "assistant", content: sys },
      { role: "user", content: JSON.stringify(payload) },
    ],
    thinking: { type: "disabled" },
  });

  const raw = completion.choices[0]?.message?.content ?? "";
  const parsed = parseJsonLoose(raw);
  if (!parsed) {
    try {
      writeFileSync(`/tmp/failed-raw-${locale}.txt`, `BATCH KEYS: ${entries.map(([k]) => k).join(",")}\n\nRAW (${raw.length}):\n${raw.slice(0, 8000)}`);
    } catch {}
    throw new Error(`unparseable response (${raw.length} chars)`);
  }
  if (Object.keys(parsed).length === 0) {
    throw new Error("empty object response");
  }
  return parsed;
}

async function translateLocale(en: Dict, locale: string, force: boolean, tier: "full" | "short"): Promise<void> {
  const file = path.join(LOCALE_DIR, `${locale}.json`);
  const cache: Dict = existsSync(file)
    ? JSON.parse(readFileSync(file, "utf8"))
    : {};

  const langName = LANGUAGE_NAMES[locale] ?? locale;
  const missing: [string, string][] = [];
  for (const [k, v] of Object.entries(en)) {
    if (!force && typeof cache[k] === "string" && cache[k].trim() !== "") {
      // Retry previous English fallbacks once so earlier partial runs improve.
      if (cache[k] !== v) continue;
    }
    // "short" tier: only UI-sized strings — used for the long tail of locales.
    if (tier === "short" && v.length > 60) continue;
    missing.push([k, v]);
  }

  const total = Object.keys(en).length;
  if (missing.length === 0) {
    console.log(`[${locale}] complete (${total} keys) — nothing to do`);
    return;
  }
  console.log(`[${locale}] ${missing.length}/${total} keys to translate`);

  const zai = await ZAI.create();
  const batches = chunkByBudget(missing, BATCH_SIZE, 2600);
  const result: Dict = { ...cache };
  let ok = 0;
  let fallback = 0;

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    let translated: Record<string, string> | null = null;
    for (let attempt = 1; attempt <= RETRY_DELAYS.length && !translated; attempt++) {
      try {
        translated = await translateBatch(zai, locale, langName, batch);
      } catch (err) {
        const wait = RETRY_DELAYS[attempt - 1];
        console.warn(`[${locale}] batch ${i + 1}/${batches.length} attempt ${attempt} failed: ${(err as Error).message} — retrying in ${wait / 1000}s`);
        if (attempt < RETRY_DELAYS.length) await new Promise((r) => setTimeout(r, wait));
      }
    }
    if (!translated) {
      console.warn(`[${locale}] batch ${i + 1} — falling back to English for ${batch.length} keys`);
      for (const [k, v] of batch) result[k] = v;
      fallback += batch.length;
      continue;
    }
    for (const [k, v] of batch) {
      const t = typeof translated[k] === "string" ? (translated[k] as string).trim() : "";
      if (t && samePlaceholders(v, t)) {
        result[k] = t;
        ok++;
      } else {
        result[k] = v; // placeholder mismatch or missing → English fallback
        fallback++;
      }
    }
    // Persist progress after every batch so re-runs resume cheaply.
    const sorted: Dict = {};
    for (const k of Object.keys(en).sort()) {
      if (result[k] !== undefined) sorted[k] = result[k];
    }
    writeFileSync(file, JSON.stringify(sorted, null, "\t") + "\n");
    console.log(`[${locale}] batch ${i + 1}/${batches.length} done (ok=${ok}, fallback=${fallback})`);
    await new Promise((r) => setTimeout(r, INTER_BATCH_DELAY));
  }

  const finalSorted: Dict = {};
  for (const k of Object.keys(en).sort()) {
    finalSorted[k] = result[k] !== undefined ? result[k] : en[k];
  }
  writeFileSync(file, JSON.stringify(finalSorted, null, "\t") + "\n");
  const covered = Object.values(finalSorted).filter((v) => v && v !== en[Object.keys(finalSorted).find((k) => finalSorted[k] === v) ?? ""]).length;
  console.log(`[${locale}] DONE — translated=${ok}, englishFallback=${fallback}, coverage≈${Math.round((ok / missing.length) * 100)}%`);
  void covered;
}

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const tierArg = args.find((a) => a.startsWith("--tier="));
  const localeArg = args.find((a) => a.startsWith("--locale="));

  // Core locales get the FULL dictionary; the long tail gets the UI tier first.
  const CORE: string[] = ["hi", "mr", "es", "fr"];
  const order = [...CORE, ...TARGET_LOCALES.filter((l) => !CORE.includes(l))];
  const locales = localeArg ? [localeArg.split("=")[1]] : order;

  const en = await loadMergedEnglish();
  console.log(`Merged English dictionary: ${Object.keys(en).length} keys`);
  console.log(`Locales (${locales.length}): ${locales.join(", ")}\n`);

  // Process locales with bounded parallelism to use the shared AI backend efficiently.
  const queue = [...locales];
  const workers = Array.from({ length: Math.min(LOCALE_CONCURRENCY, queue.length) }, async () => {
    while (queue.length > 0) {
      const locale = queue.shift();
      if (!locale) break;
      const tier = CORE.includes(locale) ? "full" : tierArg === "full" ? "full" : "short";
      try {
        await translateLocale(en, locale, force, tier);
      } catch (err) {
        console.error(`[${locale}] FAILED: ${(err as Error).message}`);
      }
    }
  });
  await Promise.all(workers);
  console.log("\nAll done.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
