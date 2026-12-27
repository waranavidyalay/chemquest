"use client";

// ─────────────────────────────────────────────────────────────────────────────
// ChemQuest — Molar Mass & Composition Calculator (Task 3-j)
//
// • Robust recursive-descent parser: element symbols, counts, nested ( ) and
//   [ ], hydrate dots (· . *), Unicode subscripts (H₂SO₄), leading hydrate
//   multipliers (·5H2O) and whitespace tolerance. Never crashes on bad input.
// • Live molar mass (4 dp), classification chips, % composition bar with
//   legend, full element breakdown table and atom-count summary.
// • "Estimate the molar mass" practice game — 6 random compounds per round,
//   ±0.5 g/mol tolerance, +10 XP per correct answer (awarded once/question).
//
// Hydration safety: no Math.random()/Date.now() during render — all
// randomness happens inside event handlers, so SSR and client match.
// ─────────────────────────────────────────────────────────────────────────────

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Atom,
  Calculator,
  CheckCircle2,
  History,
  ListChecks,
  Percent,
  Play,
  RefreshCw,
  Trophy,
  XCircle,
} from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { ELEMENTS, type ChemElement } from "@/lib/chem/elements";
import { cn } from "@/lib/utils";

// ─── Constants ───────────────────────────────────────────────────────────────

const SUBSCRIPT_TO_DIGIT: Record<string, string> = {
  "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4",
  "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9",
};

const DIGIT_TO_SUBSCRIPT = ["₀", "₁", "₂", "₃", "₄", "₅", "₆", "₇", "₈", "₉"];

const MAX_NESTING_DEPTH = 16;

const SEGMENT_COLORS = [
  "#38bdf8", "#f472b6", "#a78bfa", "#34d399", "#fbbf24",
  "#f87171", "#22d3ee", "#a3e635", "#fb923c", "#e879f9",
  "#4ade80", "#fdba74", "#c084fc", "#facc15", "#60a5fa", "#f9a8d4",
];

const QUICK_FORMULAS = [
  "H2O", "CO2", "NaCl", "C6H12O6", "CaCO3", "H2SO4",
  "(NH4)2SO4", "Ca(OH)2", "CuSO4·5H2O", "KMnO4", "NaHCO3", "C12H22O11",
];

const PRACTICE_POOL = [
  "H2O", "CO2", "CH4", "NH3", "HCl", "NaCl", "NaOH", "MgO", "CaCO3", "H2SO4",
  "HNO3", "C6H12O6", "Ca(OH)2", "(NH4)2SO4", "CuSO4·5H2O", "KMnO4", "NaHCO3",
  "C12H22O11", "Fe2O3", "Al2(SO4)3", "K2Cr2O7", "ZnSO4·7H2O",
];

const PRACTICE_LENGTH = 6;
const PRACTICE_XP = 10;
const PRACTICE_TOLERANCE = 0.5;

const ELEMENT_BY_SYMBOL = new Map<string, ChemElement>(
  ELEMENTS.map((el): [string, ChemElement] => [el.symbol, el])
);

const METAL_CATEGORIES = new Set<ChemElement["category"]>([
  "alkali", "alkaline", "transition", "post", "lanthanide", "actinide",
]);

const NONMETAL_CATEGORIES = new Set<ChemElement["category"]>([
  "nonmetal", "halogen", "metalloid", "noble",
]);

// ─── Parser ──────────────────────────────────────────────────────────────────

type ErrorKind = "empty" | "unknown-element" | "unbalanced" | "syntax";

interface ParseErrorInfo {
  kind: ErrorKind;
  symbol?: string;
  char?: string;
}

interface CompositionRow {
  symbol: string;
  name: string;
  count: number;
  mass: number;
  subtotal: number;
}

interface ParsedFormula {
  ok: true;
  isHydrate: boolean;
  waterOfCrystallisation: boolean;
  rows: CompositionRow[];
  totalAtoms: number;
}

type ParseResult = ParsedFormula | { ok: false; error: ParseErrorInfo };

class FormulaParseError extends Error {
  readonly info: ParseErrorInfo;
  constructor(info: ParseErrorInfo) {
    super(info.kind);
    this.info = info;
  }
}

/** Unicode subscripts → digits; hydrate separators (· • ⋅ *) → "."; strip whitespace. */
function normalizeInput(raw: string): string {
  return raw
    .replace(/[₀-₉]/g, (ch) => SUBSCRIPT_TO_DIGIT[ch] ?? ch)
    .replace(/[·•⋅*]/g, ".")
    .replace(/\s+/g, "");
}

function toSubscript(digits: string): string {
  return digits
    .split("")
    .map((d) => DIGIT_TO_SUBSCRIPT[Number(d)] ?? d)
    .join("");
}

/** H2O → H₂O, keeping hydrate multipliers (the 5 in CuSO4·5H2O) full size. */
function prettyFormula(raw: string): string {
  return raw.replace(
    /([A-Za-z)\]])(\d+)/g,
    (_match, prev: string, digits: string) => `${prev}${toSubscript(digits)}`
  );
}

function readCount(src: string, start: number): { count: number; next: number } {
  let end = start;
  while (end < src.length && src[end] >= "0" && src[end] <= "9") end += 1;
  if (end === start) return { count: 1, next: start };
  return { count: parseInt(src.slice(start, end), 10), next: end };
}

/**
 * Recursive-descent group reader. Consumes element symbols, counts and nested
 * ( )/[ ] groups until `stop` (or end of string), accumulating element counts
 * into `out`. Throws FormulaParseError on any malformed input — never crashes.
 */
function readGroup(
  src: string,
  start: number,
  stop: string | null,
  out: Map<string, number>,
  depth: number
): number {
  let i = start;
  while (i < src.length) {
    const ch = src[i];
    if (stop !== null && ch === stop) return i + 1;
    if (ch === ")" || ch === "]") {
      throw new FormulaParseError({ kind: "unbalanced" });
    }
    if (ch === "(" || ch === "[") {
      if (depth >= MAX_NESTING_DEPTH) {
        throw new FormulaParseError({ kind: "syntax", char: ch });
      }
      const inner = new Map<string, number>();
      i = readGroup(src, i + 1, ch === "(" ? ")" : "]", inner, depth + 1);
      const { count, next } = readCount(src, i);
      i = next;
      for (const [sym, n] of inner) {
        out.set(sym, (out.get(sym) ?? 0) + n * count);
      }
      continue;
    }
    if (ch >= "A" && ch <= "Z") {
      let end = i + 1;
      if (end < src.length && src[end] >= "a" && src[end] <= "z") end += 1;
      const symbol = src.slice(i, end);
      if (!ELEMENT_BY_SYMBOL.has(symbol)) {
        throw new FormulaParseError({ kind: "unknown-element", symbol });
      }
      const { count, next } = readCount(src, end);
      out.set(symbol, (out.get(symbol) ?? 0) + count);
      i = next;
      continue;
    }
    throw new FormulaParseError({ kind: "syntax", char: ch });
  }
  if (stop !== null) throw new FormulaParseError({ kind: "unbalanced" });
  return i;
}

/** One dot-separated segment, honouring an optional leading multiplier (·5H2O). */
function readSegment(src: string): { multiplier: number; comp: Map<string, number> } {
  const { count: multiplier, next } = readCount(src, 0);
  const rest = src.slice(next);
  if (rest.length === 0) throw new FormulaParseError({ kind: "syntax", char: src });
  const comp = new Map<string, number>();
  readGroup(rest, 0, null, comp, 0);
  return { multiplier, comp };
}

function parseFormula(raw: string): ParseResult {
  const normalized = normalizeInput(raw);
  if (normalized.length === 0) return { ok: false, error: { kind: "empty" } };
  const parts = normalized.split(".");
  if (parts.some((part) => part.length === 0)) {
    return { ok: false, error: { kind: "syntax", char: "." } };
  }
  try {
    const totals = new Map<string, number>();
    const order: string[] = [];
    let lastRaw: Map<string, number> | null = null;
    for (const part of parts) {
      const { multiplier, comp } = readSegment(part);
      for (const [sym, n] of comp) {
        if (!totals.has(sym)) order.push(sym);
        totals.set(sym, (totals.get(sym) ?? 0) + n * multiplier);
      }
      lastRaw = comp;
    }
    let totalAtoms = 0;
    for (const n of totals.values()) totalAtoms += n;
    const rows: CompositionRow[] = [];
    for (const sym of order) {
      const el = ELEMENT_BY_SYMBOL.get(sym);
      if (!el) continue;
      const count = totals.get(sym) ?? 0;
      rows.push({ symbol: sym, name: el.name, count, mass: el.mass, subtotal: el.mass * count });
    }
    const waterOfCrystallisation =
      parts.length > 1 &&
      lastRaw !== null &&
      lastRaw.size === 2 &&
      (lastRaw.get("H") ?? 0) === 2 &&
      (lastRaw.get("O") ?? 0) === 1;
    return {
      ok: true,
      isHydrate: parts.length > 1,
      waterOfCrystallisation,
      rows,
      totalAtoms,
    };
  } catch (err) {
    if (err instanceof FormulaParseError) return { ok: false, error: err.info };
    return { ok: false, error: { kind: "syntax" } };
  }
}

// ─── Classification chips ────────────────────────────────────────────────────

type ChipKind =
  | "element"
  | "hydratedSalt"
  | "hydrate"
  | "organic"
  | "acid"
  | "ionic"
  | "molecular";

const CHIP_KEYS: Record<ChipKind, string> = {
  element: "mm.chip.element",
  hydratedSalt: "mm.chip.hydratedSalt",
  hydrate: "mm.chip.hydrate",
  organic: "mm.chip.organic",
  acid: "mm.chip.acid",
  ionic: "mm.chip.ionic",
  molecular: "mm.chip.molecular",
};

const CHIP_STYLES: Record<ChipKind, string> = {
  element: "border-rose-400/40 bg-rose-500/10 text-rose-300",
  hydratedSalt: "border-cyan-400/40 bg-cyan-500/10 text-cyan-300",
  hydrate: "border-sky-400/40 bg-sky-500/10 text-sky-300",
  organic: "border-lime-400/40 bg-lime-500/10 text-lime-300",
  acid: "border-amber-400/40 bg-amber-500/10 text-amber-300",
  ionic: "border-violet-400/40 bg-violet-500/10 text-violet-300",
  molecular: "border-emerald-400/40 bg-emerald-500/10 text-emerald-300",
};

function classify(result: ParseResult): ChipKind[] {
  if (!result.ok) return [];
  const rows = result.rows;
  if (rows.length === 0) return [];
  const categoryOf = (sym: string): ChemElement["category"] | undefined =>
    ELEMENT_BY_SYMBOL.get(sym)?.category;
  const hasMetal = rows.some((r) => {
    const c = categoryOf(r.symbol);
    return c !== undefined && METAL_CATEGORIES.has(c);
  });
  const hasAnyNonmetal = rows.some((r) => {
    const c = categoryOf(r.symbol);
    return c !== undefined && NONMETAL_CATEGORIES.has(c);
  });
  const hasOtherNonmetal = rows.some((r) => {
    if (r.symbol === "H" || r.symbol === "O") return false;
    const c = categoryOf(r.symbol);
    return c !== undefined && NONMETAL_CATEGORIES.has(c);
  });
  const hasCarbon = rows.some((r) => r.symbol === "C");
  const hasHydrogen = rows.some((r) => r.symbol === "H");
  const carbonCount = rows.find((r) => r.symbol === "C")?.count ?? 0;
  const oxygenCount = rows.find((r) => r.symbol === "O")?.count ?? 0;
  // Carbonate/bicarbonate detection keeps NaHCO3 & friends out of "organic".
  const looksCarbonate = carbonCount > 0 && oxygenCount === carbonCount * 3;
  const organic = hasCarbon && hasHydrogen && !looksCarbonate;
  const allNonmetal = rows.every((r) => {
    const c = categoryOf(r.symbol);
    return c !== undefined && NONMETAL_CATEGORIES.has(c);
  });

  const kinds: ChipKind[] = [];
  if (rows.length === 1) kinds.push("element");
  if (result.waterOfCrystallisation) kinds.push("hydratedSalt");
  else if (result.isHydrate) kinds.push("hydrate");
  if (organic) kinds.push("organic");
  if (rows.length >= 2 && rows[0].symbol === "H" && hasOtherNonmetal) kinds.push("acid");
  if (hasMetal && hasAnyNonmetal && !organic) kinds.push("ionic");
  const isAcid = kinds.includes("acid");
  if (rows.length >= 2 && allNonmetal && !organic && !isAcid) kinds.push("molecular");
  return kinds;
}

// ─── Practice game types ─────────────────────────────────────────────────────

type PracticePhase = "idle" | "playing" | "feedback" | "done";

interface PracticeQuestion {
  formula: string;
  answer: number;
}

// ─── Component ───────────────────────────────────────────────────────────────

export function MolarMassCalculator() {
  const { t } = useI18n();
  const { addXp } = useGame();

  // Calculator state
  const [tab, setTab] = useState<"calculator" | "practice">("calculator");
  const [formula, setFormula] = useState("H2O");
  const [history, setHistory] = useState<string[]>([]);

  // Practice state
  const [practicePhase, setPracticePhase] = useState<PracticePhase>("idle");
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [guess, setGuess] = useState("");
  const [wasCorrect, setWasCorrect] = useState(false);
  const [score, setScore] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);

  const parsed = useMemo(() => parseFormula(formula), [formula]);

  const breakdown = useMemo(() => {
    if (!parsed.ok) return null;
    const totalMass = parsed.rows.reduce((sum, row) => sum + row.subtotal, 0);
    if (totalMass <= 0) return null;
    const segments = [...parsed.rows]
      .sort((a, b) => b.subtotal - a.subtotal)
      .map((row) => ({ ...row, pct: (row.subtotal / totalMass) * 100 }));
    return { totalMass, segments };
  }, [parsed]);

  const chips = useMemo(() => classify(parsed), [parsed]);

  const currentQ = questions[qIndex];
  const currentParsed = useMemo(
    () => (currentQ ? parseFormula(currentQ.formula) : null),
    [currentQ]
  );

  const guessValue = Number(guess);
  const guessValid = guess.trim() !== "" && Number.isFinite(guessValue);

  const pushHistory = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    setHistory((prev) => [trimmed, ...prev.filter((item) => item !== trimmed)].slice(0, 6));
  };

  const errorText = (info: ParseErrorInfo): string => {
    switch (info.kind) {
      case "empty":
        return t("mm.error.empty");
      case "unknown-element":
        return t("mm.error.unknown", { symbol: info.symbol ?? "?" });
      case "unbalanced":
        return t("mm.error.unbalanced");
      case "syntax":
        return t("mm.error.syntax", { char: info.char ?? "?" });
    }
  };

  const startPractice = () => {
    const pool = [...PRACTICE_POOL];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const picked = pool.slice(0, PRACTICE_LENGTH);
    setQuestions(
      picked.map((f) => {
        const res = parseFormula(f);
        const answer = res.ok ? res.rows.reduce((sum, row) => sum + row.subtotal, 0) : 0;
        return { formula: f, answer };
      })
    );
    setQIndex(0);
    setScore(0);
    setXpEarned(0);
    setGuess("");
    setPracticePhase("playing");
  };

  const submitGuess = () => {
    if (practicePhase !== "playing" || !currentQ) return;
    const value = Number(guess);
    if (guess.trim() === "" || !Number.isFinite(value)) return;
    const correct = Math.abs(value - currentQ.answer) <= PRACTICE_TOLERANCE;
    setWasCorrect(correct);
    if (correct) {
      setScore((s) => s + 1);
      setXpEarned((x) => x + PRACTICE_XP);
      addXp(PRACTICE_XP); // exactly once per correct answer
      toast.success(t("mm.practice.xpToast", { xp: PRACTICE_XP }));
    }
    pushHistory(currentQ.formula);
    setPracticePhase("feedback");
  };

  const nextQuestion = () => {
    if (practicePhase !== "feedback") return;
    if (qIndex + 1 >= questions.length) {
      setPracticePhase("done");
      return;
    }
    setQIndex((i) => i + 1);
    setGuess("");
    setPracticePhase("playing");
  };

  const quickChipClass =
    "inline-flex min-h-[44px] items-center rounded-lg border border-border/40 bg-background/30 px-3 font-mono text-sm transition-colors hover:border-primary/50 hover:bg-primary/10";

  return (
    <div className="space-y-6">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500/25 to-emerald-500/15 ring-1 ring-sky-400/40">
          <Calculator className="size-6 text-sky-300" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{t("module.molar-mass.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("module.molar-mass.desc")}</p>
        </div>
      </div>

      {/* ── Tabs ───────────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("calculator")}
          className={cn(
            "inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 text-sm font-semibold transition-colors",
            tab === "calculator"
              ? "border-primary bg-primary/15 text-primary"
              : "border-border/60 bg-card/50 text-muted-foreground hover:text-foreground"
          )}
        >
          <Calculator className="size-4" />
          {t("mm.tab.calculator")}
        </button>
        <button
          type="button"
          onClick={() => setTab("practice")}
          className={cn(
            "inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 text-sm font-semibold transition-colors",
            tab === "practice"
              ? "border-primary bg-primary/15 text-primary"
              : "border-border/60 bg-card/50 text-muted-foreground hover:text-foreground"
          )}
        >
          <ListChecks className="size-4" />
          {t("mm.tab.practice")}
        </button>
      </div>

      {tab === "calculator" ? (
        <div className="space-y-6">
          {/* ── Formula input card ─────────────────────────────────────────── */}
          <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <label
              htmlFor="mm-formula-input"
              className="mb-2 block text-xs font-bold uppercase tracking-wide text-muted-foreground"
            >
              {t("mm.input.label")}
            </label>
            <input
              id="mm-formula-input"
              type="text"
              value={formula}
              onChange={(e) => setFormula(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && parsed.ok) pushHistory(formula);
              }}
              placeholder={t("mm.input.placeholder")}
              autoComplete="off"
              spellCheck={false}
              className="h-12 w-full rounded-xl border border-border/60 bg-background/40 px-4 font-mono text-lg tracking-wide outline-none transition-colors focus:border-primary/60 focus:ring-2 focus:ring-primary/20"
            />
            {!parsed.ok && (
              <p className="mt-2 flex items-start gap-1.5 break-words text-sm text-rose-400">
                <XCircle className="mt-0.5 size-4 shrink-0" />
                <span>{errorText(parsed.error)}</span>
              </p>
            )}
            {parsed.ok && (
              <p className="mt-2 text-xs text-muted-foreground">{t("mm.input.hint")}</p>
            )}

            {/* Quick formulas */}
            <div className="mt-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                {t("mm.chips.quick")}
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_FORMULAS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      setFormula(f);
                      pushHistory(f);
                    }}
                    className={quickChipClass}
                  >
                    {prettyFormula(f)}
                  </button>
                ))}
              </div>
            </div>

            {/* Recent history (session state) */}
            <div className="mt-4">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                <History className="size-3.5" />
                {t("mm.chips.recent")}
              </p>
              {history.length === 0 ? (
                <p className="text-xs text-muted-foreground/80">{t("mm.chips.recentEmpty")}</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {history.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFormula(f)}
                      className={cn(quickChipClass, "border-amber-400/30 bg-amber-500/5 hover:border-amber-400/60 hover:bg-amber-500/10")}
                    >
                      {prettyFormula(f)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* ── Live results ───────────────────────────────────────────────── */}
          {parsed.ok && breakdown && (
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="space-y-6"
            >
              {/* Total molar mass + classification + atom count */}
              <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  <Percent className="size-4" />
                  {t("mm.results.title")}
                </div>
                <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-4xl font-black tabular-nums tracking-tight sm:text-5xl">
                    {breakdown.totalMass.toFixed(4)}
                  </span>
                  <span className="text-base font-semibold text-muted-foreground">g/mol</span>
                </div>
                {chips.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {chips.map((kind) => (
                      <span
                        key={kind}
                        className={cn(
                          "rounded-full border px-3 py-1 text-xs font-semibold",
                          CHIP_STYLES[kind]
                        )}
                      >
                        {t(CHIP_KEYS[kind])}
                      </span>
                    ))}
                  </div>
                )}
                {/* Atom count summary: Ca(OH)₂ = 1 Ca + 2 O + 2 H = 5 atoms per formula unit */}
                <div className="mt-4 rounded-xl border border-border/40 bg-background/30 p-3 text-sm leading-relaxed text-muted-foreground">
                  <span className="mr-1 break-all font-mono font-bold text-foreground">
                    {prettyFormula(formula.trim())}
                  </span>
                  {t("mm.atomSummary", {
                    breakdown: parsed.rows.map((row) => `${row.count} ${row.symbol}`).join(" + "),
                    total: parsed.totalAtoms,
                  })}
                </div>
              </section>

              {/* Percentage composition bar */}
              <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  <Percent className="size-4" />
                  {t("mm.bar.title")}
                </div>
                <div className="mt-3 flex h-4 w-full overflow-hidden rounded-full border border-border/40 bg-background/30">
                  {breakdown.segments.map((seg, i) => (
                    <motion.div
                      key={seg.symbol}
                      initial={{ width: 0 }}
                      animate={{ width: `${seg.pct}%` }}
                      transition={{ duration: 0.45, ease: "easeOut" }}
                      style={{ backgroundColor: SEGMENT_COLORS[i % SEGMENT_COLORS.length] }}
                      title={`${seg.symbol} — ${seg.pct.toFixed(2)}%`}
                    />
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
                  {breakdown.segments.map((seg, i) => (
                    <span
                      key={seg.symbol}
                      className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
                    >
                      <span
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: SEGMENT_COLORS[i % SEGMENT_COLORS.length] }}
                      />
                      <span className="font-mono font-semibold text-foreground">{seg.symbol}</span>
                      <span className="tabular-nums">{seg.pct.toFixed(2)}%</span>
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-xs text-muted-foreground/80">{t("mm.bar.hint")}</p>
              </section>

              {/* Breakdown table */}
              <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  <Atom className="size-4" />
                  {t("mm.breakdown.title")}
                </div>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[460px] border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-border/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                        <th className="py-2 pr-3 font-bold">{t("mm.table.element")}</th>
                        <th className="py-2 pr-3 font-bold">{t("mm.table.name")}</th>
                        <th className="py-2 pr-3 text-right font-bold">{t("mm.table.count")}</th>
                        <th className="py-2 pr-3 text-right font-bold">
                          {t("mm.table.atomicMass")} (g/mol)
                        </th>
                        <th className="py-2 pr-3 text-right font-bold">
                          {t("mm.table.subtotal")} (g/mol)
                        </th>
                        <th className="py-2 text-right font-bold">{t("mm.table.massPct")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {breakdown.segments.map((seg, i) => (
                        <tr key={seg.symbol} className="border-b border-border/30 last:border-0">
                          <td className="py-2.5 pr-3">
                            <span className="inline-flex items-center gap-2 font-mono font-bold">
                              <span
                                className="size-2.5 rounded-full"
                                style={{ backgroundColor: SEGMENT_COLORS[i % SEGMENT_COLORS.length] }}
                              />
                              {seg.symbol}
                            </span>
                          </td>
                          <td className="py-2.5 pr-3 text-muted-foreground">{seg.name}</td>
                          <td className="py-2.5 pr-3 text-right tabular-nums">{seg.count}</td>
                          <td className="py-2.5 pr-3 text-right tabular-nums text-muted-foreground">
                            {seg.mass.toFixed(3)}
                          </td>
                          <td className="py-2.5 pr-3 text-right tabular-nums">
                            {seg.subtotal.toFixed(4)}
                          </td>
                          <td
                            className="py-2.5 text-right font-bold tabular-nums"
                            style={{ color: SEGMENT_COLORS[i % SEGMENT_COLORS.length] }}
                          >
                            {seg.pct.toFixed(2)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td
                          colSpan={4}
                          className="py-2 text-right text-xs font-bold uppercase tracking-wide text-muted-foreground"
                        >
                          {t("mm.results.title")}
                        </td>
                        <td className="py-2 text-right font-black tabular-nums">
                          {breakdown.totalMass.toFixed(4)}
                        </td>
                        <td className="py-2 text-right font-black tabular-nums">100%</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </section>
            </motion.section>
          )}
        </div>
      ) : (
        /* ── Practice: estimate the molar mass ─────────────────────────────── */
        <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
            <ListChecks className="size-4" />
            {t("mm.practice.title")}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{t("mm.practice.desc")}</p>

          {practicePhase === "idle" && (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={startPractice}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground transition-transform hover:scale-[1.02] active:scale-[0.98]"
              >
                <Play className="size-4" />
                {t("mm.practice.start")}
              </button>
            </div>
          )}

          {(practicePhase === "playing" || practicePhase === "feedback") && currentQ && (
            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-muted-foreground">
                <span>
                  {t("mm.practice.question", { index: qIndex + 1, total: PRACTICE_LENGTH })}
                </span>
                <span className="rounded-full border border-border/40 bg-background/30 px-3 py-1">
                  {t("mm.practice.scoreLine", { score, total: PRACTICE_LENGTH })}
                </span>
              </div>

              <div className="rounded-xl border border-primary/30 bg-primary/5 p-6">
                <p className="text-center font-mono text-3xl font-bold tracking-wide sm:text-4xl">
                  {prettyFormula(currentQ.formula)}
                </p>

                {practicePhase === "playing" ? (
                  <div className="mx-auto mt-5 max-w-md space-y-3">
                    <label
                      htmlFor="mm-practice-guess"
                      className="block text-center text-xs font-bold uppercase tracking-wide text-muted-foreground"
                    >
                      {t("mm.practice.guessLabel")} (g/mol)
                    </label>
                    <div className="flex flex-col gap-3 sm:flex-row">
                      <input
                        id="mm-practice-guess"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="any"
                        value={guess}
                        onChange={(e) => setGuess(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") submitGuess();
                        }}
                        placeholder={t("mm.practice.inputPlaceholder")}
                        className="h-12 min-h-[44px] flex-1 rounded-xl border border-border/60 bg-background/40 px-4 text-center font-mono text-lg outline-none transition-colors focus:border-primary/60 focus:ring-2 focus:ring-primary/20"
                      />
                      <button
                        type="button"
                        onClick={submitGuess}
                        disabled={!guessValid}
                        className="inline-flex h-12 min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <CheckCircle2 className="size-4" />
                        {t("mm.practice.submit")}
                      </button>
                    </div>
                    <p className="text-center text-xs text-muted-foreground">
                      {t("mm.practice.tolerance")}
                    </p>
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    {(() => {
                      const submitted = Number(guess);
                      const diff = Number.isFinite(submitted)
                        ? Math.abs(submitted - currentQ.answer)
                        : 0;
                      return (
                        <div
                          className={cn(
                            "flex flex-wrap items-center justify-center gap-2 text-center text-sm font-bold sm:text-base",
                            wasCorrect ? "text-emerald-400" : "text-rose-400"
                          )}
                        >
                          {wasCorrect ? (
                            <CheckCircle2 className="size-5 shrink-0" />
                          ) : (
                            <XCircle className="size-5 shrink-0" />
                          )}
                          {wasCorrect
                            ? t("mm.practice.correct", {
                                formula: prettyFormula(currentQ.formula),
                                mass: currentQ.answer.toFixed(2),
                              })
                            : t("mm.practice.incorrect", {
                                formula: prettyFormula(currentQ.formula),
                                mass: currentQ.answer.toFixed(2),
                                diff: diff.toFixed(2),
                              })}
                        </div>
                      );
                    })()}
                    <div className="flex justify-center">
                      <button
                        type="button"
                        onClick={nextQuestion}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border/60 bg-background/40 px-6 text-sm font-bold transition-colors hover:border-primary/50 hover:bg-primary/10"
                      >
                        {t("mm.practice.next")}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Breakdown reveal after answering */}
              {practicePhase === "feedback" && currentParsed?.ok && (
                <div className="rounded-xl border border-border/40 bg-background/30 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    {t("mm.practice.breakdown")}
                  </p>
                  <ul className="mt-2 space-y-1.5 text-sm">
                    {currentParsed.rows.map((row) => (
                      <li
                        key={row.symbol}
                        className="flex flex-wrap items-baseline justify-between gap-x-3 font-mono tabular-nums"
                      >
                        <span className="font-bold">
                          {row.count} × {row.symbol}
                        </span>
                        <span className="text-muted-foreground">
                          {row.mass.toFixed(3)} × {row.count} = {row.subtotal.toFixed(3)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 border-t border-border/40 pt-2 text-sm font-bold">
                    {t("mm.results.title")}:{" "}
                    <span className="tabular-nums">{currentQ.answer.toFixed(4)}</span> g/mol
                  </p>
                </div>
              )}
            </div>
          )}

          {practicePhase === "done" && (
            <div className="mt-6 flex flex-col items-center gap-4 text-center">
              <Trophy className="size-10 text-amber-300" />
              <p className="text-xl font-extrabold">{t("mm.practice.doneTitle")}</p>
              <p className="text-sm text-muted-foreground">
                {t("mm.practice.doneScore", { score, total: PRACTICE_LENGTH, xp: xpEarned })}
              </p>
              <button
                type="button"
                onClick={startPractice}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground transition-transform hover:scale-[1.02] active:scale-[0.98]"
              >
                <RefreshCw className="size-4" />
                {t("mm.practice.restart")}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
