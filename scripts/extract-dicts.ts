/**
 * One-off migration: extract the 4 inline dicts from the legacy
 * src/lib/i18n/translations.ts into src/lib/i18n/locales/*.json
 * Run with: bun scripts/extract-dicts.ts
 */
import { readFileSync, writeFileSync, mkdirSync } from "fs";

const SRC = "src/lib/i18n/translations.ts";
const OUT_DIR = "src/lib/i18n/locales";

const raw = readFileSync(SRC, "utf8");

// Copy the file and append exports for the internal dicts.
const tmp = "/tmp/_legacy-translations.ts";
const patched =
  raw.replace(/const (en|hi|es|fr): Dict = \{/g, "const $1: Record<string, string> = {") +
  "\nexport { en, hi, es, fr };\n";
writeFileSync(tmp, patched);

async function main() {
  const mod = (await import(tmp)) as Record<string, Record<string, string>>;
  mkdirSync(OUT_DIR, { recursive: true });
  for (const code of ["en", "hi", "es", "fr"]) {
    const dict = mod[code] as Record<string, string>;
    const keys = Object.keys(dict);
    writeFileSync(`${OUT_DIR}/${code}.json`, JSON.stringify(dict, null, "\t") + "\n");
    console.log(`${code}: ${keys.length} keys`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
