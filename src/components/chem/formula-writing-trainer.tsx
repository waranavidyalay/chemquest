"use client";

import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowLeftRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Flame,
  Grid3x3,
  Lightbulb,
  ListChecks,
  Lock,
  Play,
  RotateCcw,
  Target,
  Trophy,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { cn } from "@/lib/utils";

// ─── Types ───────────────────────────────────────────────────────────────────

type Level = 1 | 2 | 3;
type Sign = 1 | -1;
type AnswerMode = "assemble" | "mcq";
type AnswerStatus = "answering" | "correct" | "wrong";
type Screen = "levels" | "question" | "result";
type ChipTone = "idle" | "selected" | "right" | "wrong";
type BestScores = Record<Level, number>;

interface IonDef {
  id: string;
  symbol: string; // plain ASCII — digits are rendered as Unicode subscripts
  charge: number; // magnitude (1–3)
  sign: Sign;
  nameKey: string;
  poly: boolean; // polyatomic → bracketed when subscript > 1
  minLevel: Level;
}

interface Question {
  cation: IonDef;
  anion: IonDef;
  rawC: number; // raw criss-cross value landing on the cation (= anion charge)
  rawA: number; // raw criss-cross value landing on the anion (= cation charge)
  g: number; // gcd of the raw values
  cSub: number; // simplified cation subscript
  aSub: number; // simplified anion subscript
  formula: string; // plain ASCII formula
  options: string[]; // 4 MCQ options (plain ASCII)
}

// ─── Ion bank ────────────────────────────────────────────────────────────────

const CATIONS: IonDef[] = [
  { id: "na", symbol: "Na", charge: 1, sign: 1, nameKey: "fw.ion.na", poly: false, minLevel: 1 },
  { id: "k", symbol: "K", charge: 1, sign: 1, nameKey: "fw.ion.k", poly: false, minLevel: 1 },
  { id: "h", symbol: "H", charge: 1, sign: 1, nameKey: "fw.ion.h", poly: false, minLevel: 1 },
  { id: "ag", symbol: "Ag", charge: 1, sign: 1, nameKey: "fw.ion.ag", poly: false, minLevel: 1 },
  { id: "mg", symbol: "Mg", charge: 2, sign: 1, nameKey: "fw.ion.mg", poly: false, minLevel: 2 },
  { id: "ca", symbol: "Ca", charge: 2, sign: 1, nameKey: "fw.ion.ca", poly: false, minLevel: 2 },
  { id: "zn", symbol: "Zn", charge: 2, sign: 1, nameKey: "fw.ion.zn", poly: false, minLevel: 2 },
  { id: "al", symbol: "Al", charge: 3, sign: 1, nameKey: "fw.ion.al", poly: false, minLevel: 2 },
  { id: "cu1", symbol: "Cu", charge: 1, sign: 1, nameKey: "fw.ion.cu1", poly: false, minLevel: 3 },
  { id: "cu2", symbol: "Cu", charge: 2, sign: 1, nameKey: "fw.ion.cu2", poly: false, minLevel: 3 },
  { id: "fe2", symbol: "Fe", charge: 2, sign: 1, nameKey: "fw.ion.fe2", poly: false, minLevel: 3 },
  { id: "fe3", symbol: "Fe", charge: 3, sign: 1, nameKey: "fw.ion.fe3", poly: false, minLevel: 3 },
  { id: "nh4", symbol: "NH4", charge: 1, sign: 1, nameKey: "fw.ion.nh4", poly: true, minLevel: 3 },
];

const ANIONS: IonDef[] = [
  { id: "cl", symbol: "Cl", charge: 1, sign: -1, nameKey: "fw.ion.cl", poly: false, minLevel: 1 },
  { id: "br", symbol: "Br", charge: 1, sign: -1, nameKey: "fw.ion.br", poly: false, minLevel: 1 },
  { id: "i", symbol: "I", charge: 1, sign: -1, nameKey: "fw.ion.i", poly: false, minLevel: 1 },
  { id: "f", symbol: "F", charge: 1, sign: -1, nameKey: "fw.ion.f", poly: false, minLevel: 1 },
  { id: "o", symbol: "O", charge: 2, sign: -1, nameKey: "fw.ion.o", poly: false, minLevel: 2 },
  { id: "s", symbol: "S", charge: 2, sign: -1, nameKey: "fw.ion.s", poly: false, minLevel: 2 },
  { id: "oh", symbol: "OH", charge: 1, sign: -1, nameKey: "fw.ion.oh", poly: true, minLevel: 3 },
  { id: "no3", symbol: "NO3", charge: 1, sign: -1, nameKey: "fw.ion.no3", poly: true, minLevel: 3 },
  { id: "hco3", symbol: "HCO3", charge: 1, sign: -1, nameKey: "fw.ion.hco3", poly: true, minLevel: 3 },
  { id: "co3", symbol: "CO3", charge: 2, sign: -1, nameKey: "fw.ion.co3", poly: true, minLevel: 3 },
  { id: "so4", symbol: "SO4", charge: 2, sign: -1, nameKey: "fw.ion.so4", poly: true, minLevel: 3 },
  { id: "po4", symbol: "PO4", charge: 3, sign: -1, nameKey: "fw.ion.po4", poly: true, minLevel: 3 },
  { id: "ch3coo", symbol: "CH3COO", charge: 1, sign: -1, nameKey: "fw.ion.ch3coo", poly: true, minLevel: 3 },
];

// ─── Constants ───────────────────────────────────────────────────────────────

const XP_PER_CORRECT = 10;
const PASS_MARK = 7;
const QUESTIONS_PER_LEVEL = 10;
const BEST_KEY = "chemquest-fw-best";
const LEVELS: Level[] = [1, 2, 3];
const CHARGE_CHOICES: number[] = [1, 2, 3];
const RULE_KEYS: string[] = ["fw.ref.rule.1", "fw.ref.rule.2", "fw.ref.rule.3", "fw.ref.rule.4", "fw.ref.rule.5"];

const MEM_AIDS: { ion: string; key: string }[] = [
  { ion: "NH₄⁺", key: "fw.mem.nh4" },
  { ion: "OH⁻", key: "fw.mem.oh" },
  { ion: "NO₃⁻", key: "fw.mem.no3" },
  { ion: "HCO₃⁻", key: "fw.mem.hco3" },
  { ion: "CO₃²⁻ / SO₄²⁻", key: "fw.mem.co3so4" },
  { ion: "PO₄³⁻", key: "fw.mem.po4" },
];

const WORKED: { formula: string; key: string }[] = [
  { formula: "NaCl", key: "fw.ex.nacl" },
  { formula: "CaCl2", key: "fw.ex.cacl2" },
  { formula: "Al2O3", key: "fw.ex.al2o3" },
  { formula: "(NH4)2SO4", key: "fw.ex.nh4so4" },
  { formula: "Fe2(CO3)3", key: "fw.ex.fe2co3" },
];

// ─── Chemistry helpers ───────────────────────────────────────────────────────

const SUBSCRIPTS: Record<string, string> = {
  "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄",
  "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉",
};

const SUPERSCRIPTS: Record<string, string> = { "1": "¹", "2": "²", "3": "³" };

function gcd(a: number, b: number): number {
  let x = a;
  let y = b;
  while (y !== 0) {
    const r = x % y;
    x = y;
    y = r;
  }
  return x;
}

// Math.random is ONLY called through shuffle/buildOptions inside event
// handlers (startLevel) — never during render, so hydration is safe.
function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

function capitalise(s: string): string {
  return s.length === 0 ? s : s.charAt(0).toUpperCase() + s.slice(1);
}

function toSub(text: string): string {
  return text.replace(/[0-9]/g, (d) => SUBSCRIPTS[d] ?? d);
}

/** "SO4" + 2− → "SO₄²⁻"; charge 1 shows no magnitude (Na⁺, Cl⁻). */
function ionDisplay(ion: IonDef, magnitude?: number): string {
  const abs = magnitude ?? ion.charge;
  const mag = abs === 1 ? "" : (SUPERSCRIPTS[String(abs)] ?? String(abs));
  return `${toSub(ion.symbol)}${mag}${ion.sign === 1 ? "⁺" : "⁻"}`;
}

function ionPart(ion: IonDef, n: number): string {
  if (n <= 1) return ion.symbol;
  return ion.poly ? `(${ion.symbol})${n}` : `${ion.symbol}${n}`;
}

function buildFormula(cat: IonDef, an: IonDef, cCount: number, aCount: number): string {
  const cPart = ionPart(cat, cCount);
  const aPart = ionPart(an, aCount);
  // Ethanoate is conventionally written first when it carries no subscript (CH₃COONa).
  if (an.id === "ch3coo" && aCount <= 1 && cCount <= 1) return aPart + cPart;
  return cPart + aPart;
}

/** Hydrogen only forms the hydrogen halides here — H₂O / H₂CO₃ are molecular acids with their own names. */
function isValidPair(c: IonDef, a: IonDef): boolean {
  if (c.id === "h") return a.id === "f" || a.id === "cl" || a.id === "br" || a.id === "i";
  return true;
}

function buildOptions(cat: IonDef, an: IonDef, cSub: number, aSub: number, rawC: number, rawA: number): string[] {
  const correct = buildFormula(cat, an, cSub, aSub);
  const candidates: Array<[number, number]> = [
    [rawC, rawA], // unsimplified criss-cross (e.g. Mg₂O₂ for MgO)
    [rawA, rawC], // swapped subscripts — the classic mistake
    [cSub + 1, aSub],
    [cSub, aSub + 1],
    [cSub + 1, aSub + 1],
    [1, 1],
    [Math.max(1, cSub - 1), aSub],
    [cSub, Math.max(1, aSub - 1)],
  ];
  const seen = new Set<string>([correct]);
  const distractors: string[] = [];
  for (const [c, a] of shuffle(candidates)) {
    if (c < 1 || a < 1 || c > 4 || a > 4) continue;
    const formula = buildFormula(cat, an, c, a);
    if (seen.has(formula)) continue;
    seen.add(formula);
    distractors.push(formula);
    if (distractors.length === 3) break;
  }
  return shuffle([correct, ...distractors]);
}

function makeQuestion(cation: IonDef, anion: IonDef): Question {
  const rawC = anion.charge; // number of cations before simplification
  const rawA = cation.charge; // number of anions before simplification
  const g = gcd(rawC, rawA);
  const cSub = rawC / g;
  const aSub = rawA / g;
  return {
    cation,
    anion,
    rawC,
    rawA,
    g,
    cSub,
    aSub,
    formula: buildFormula(cation, anion, cSub, aSub),
    options: buildOptions(cation, anion, cSub, aSub, rawC, rawA),
  };
}

function generateQuestions(level: Level): Question[] {
  const cations = CATIONS.filter((ion) => ion.minLevel <= level);
  const anions = ANIONS.filter((ion) => ion.minLevel <= level);
  const pairs: Array<[IonDef, IonDef]> = [];
  for (const c of cations) {
    for (const a of anions) {
      if (isValidPair(c, a)) pairs.push([c, a]);
    }
  }
  return shuffle(pairs)
    .slice(0, QUESTIONS_PER_LEVEL)
    .map(([c, a]) => makeQuestion(c, a));
}

/** Small triangle at the end of a criss-cross arrow, in viewBox units. */
function arrowHead(x1: number, y1: number, x2: number, y2: number): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const size = 5;
  const bx = x2 - ux * size;
  const by = y2 - uy * size;
  return `${x2},${y2} ${bx + px * size * 0.6},${by + py * size * 0.6} ${bx - px * size * 0.6},${by - py * size * 0.6}`;
}

// ─── Small presentational components ────────────────────────────────────────

function Chip({
  label,
  tone,
  disabled,
  onClick,
}: {
  label: string;
  tone: ChipTone;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "min-h-11 min-w-11 rounded-xl border px-3 font-mono text-sm font-bold transition-colors",
        tone === "idle" &&
          "border-border/60 bg-card/40 text-muted-foreground hover:bg-accent hover:text-accent-foreground",
        tone === "selected" && "border-cyan-400/60 bg-cyan-400/15 text-cyan-300",
        tone === "right" && "border-emerald-400/60 bg-emerald-400/15 text-emerald-300",
        tone === "wrong" && "border-rose-400/60 bg-rose-400/15 text-rose-300",
        disabled && "pointer-events-none",
        disabled && tone === "idle" && "opacity-50"
      )}
    >
      {label}
    </button>
  );
}

function IonCard({
  accent,
  label,
  symbol,
  name,
  charge,
}: {
  accent: "cyan" | "violet";
  label: string;
  symbol: string;
  name: string;
  charge: string | null;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-3 text-center",
        accent === "cyan" ? "border-cyan-400/30 bg-cyan-400/5" : "border-violet-400/30 bg-violet-400/5"
      )}
    >
      <p className={cn("text-[10px] font-bold uppercase tracking-wide", accent === "cyan" ? "text-cyan-300" : "text-violet-300")}>
        {label}
      </p>
      <p className="mt-1 break-all font-mono text-2xl font-extrabold">{symbol}</p>
      <p className="text-xs text-muted-foreground">{name}</p>
      <span
        className={cn(
          "mt-2 inline-block rounded-full px-2.5 py-0.5 font-mono text-sm font-bold",
          accent === "cyan" ? "bg-cyan-400/15 text-cyan-300" : "bg-violet-400/15 text-violet-300"
        )}
      >
        {charge ?? "?"}
      </span>
    </div>
  );
}

/** Two animated SVG arrows crossing between the ion cards — the criss-cross. */
function CrossArrows({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <motion.line
        x1={25}
        y1={30}
        x2={75}
        y2={80}
        stroke="#22d3ee"
        strokeWidth={2}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 0.9 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
      />
      <motion.polygon
        points={arrowHead(25, 30, 75, 80)}
        fill="#22d3ee"
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.9 }}
        transition={{ delay: 0.4, duration: 0.15 }}
      />
      <motion.line
        x1={75}
        y1={30}
        x2={25}
        y2={80}
        stroke="#a78bfa"
        strokeWidth={2}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 0.9 }}
        transition={{ duration: 0.45, ease: "easeOut", delay: 0.1 }}
      />
      <motion.polygon
        points={arrowHead(75, 30, 25, 80)}
        fill="#a78bfa"
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.9 }}
        transition={{ delay: 0.5, duration: 0.15 }}
      />
    </svg>
  );
}

function StatTile({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-card/60 p-3 text-center backdrop-blur">
      <Icon className="mx-auto h-4 w-4 text-primary" aria-hidden="true" />
      <div className="mt-1 font-mono text-lg font-bold">{value}</div>
      <div className="text-[11px] text-muted-foreground">{label}</div>
    </div>
  );
}

// ─── Main component ──────────────────────────────────────────────────────────

export function FormulaWritingTrainer() {
  const { t } = useI18n();
  const { addXp } = useGame();

  const [tab, setTab] = useState<"play" | "reference">("play");
  const [screen, setScreen] = useState<Screen>("levels");
  const [mode, setMode] = useState<AnswerMode>("assemble");
  const [level, setLevel] = useState<Level>(1);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [pickC, setPickC] = useState<number | null>(null);
  const [pickA, setPickA] = useState<number | null>(null);
  const [subC, setSubC] = useState<number | null>(null);
  const [subA, setSubA] = useState<number | null>(null);
  const [mcqPick, setMcqPick] = useState<string | null>(null);
  const [status, setStatus] = useState<AnswerStatus>("answering");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState<BestScores>({ 1: 0, 2: 0, 3: 0 });
  const [session, setSession] = useState({ answered: 0, correct: 0, streak: 0, bestStreak: 0 });

  // Best scores drive level unlocking — persisted separately from the game store.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(BEST_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<BestScores>;
      setTimeout(() => {
        setBest({
          1: typeof parsed[1] === "number" ? parsed[1] : 0,
          2: typeof parsed[2] === "number" ? parsed[2] : 0,
          3: typeof parsed[3] === "number" ? parsed[3] : 0,
        });
      }, 0);
    } catch {
      // corrupted save — start fresh
    }
  }, []);

  const question = questions[qIndex] ?? null;
  const answered = status !== "answering";
  const compoundName = question
    ? capitalise(`${t(question.cation.nameKey)} ${t(question.anion.nameKey)}`)
    : "";
  const progressPct =
    questions.length === 0
      ? 0
      : Math.round(((qIndex + (answered ? 1 : 0)) / questions.length) * 100);
  const accuracy = session.answered === 0 ? 0 : Math.round((session.correct / session.answered) * 100);

  const isUnlocked = (l: Level): boolean => {
    if (l === 1) return true;
    const prev: Level = l === 2 ? 1 : 2;
    return best[prev] >= PASS_MARK;
  };

  const toneFor = (v: number, picked: number | null, truth: number): ChipTone => {
    if (answered) return v === truth ? "right" : picked === v ? "wrong" : "idle";
    return picked === v ? "selected" : "idle";
  };

  function resetSelections() {
    setPickC(null);
    setPickA(null);
    setSubC(null);
    setSubA(null);
    setMcqPick(null);
    setStatus("answering");
  }

  function startLevel(l: Level) {
    setLevel(l);
    setQuestions(generateQuestions(l)); // Math.random — event handler only
    setQIndex(0);
    setScore(0);
    resetSelections();
    setScreen("question");
  }

  function switchMode(next: AnswerMode) {
    if (mode === next) return;
    setMode(next);
    // Fresh start in the other mode unless the question is already answered.
    if (!answered) {
      setPickC(null);
      setPickA(null);
      setSubC(null);
      setSubA(null);
      setMcqPick(null);
    }
  }

  function recordAnswer(ok: boolean) {
    setStatus(ok ? "correct" : "wrong");
    setSession((s) => {
      const streak = ok ? s.streak + 1 : 0;
      return {
        answered: s.answered + 1,
        correct: s.correct + (ok ? 1 : 0),
        streak,
        bestStreak: Math.max(s.bestStreak, streak),
      };
    });
    if (ok) {
      setScore((v) => v + 1);
      addXp(XP_PER_CORRECT); // once per question — guarded by the status check
      toast.success(t("fw.toast.xp", { formula: question ? toSub(question.formula) : "" }));
    }
  }

  function handleConfirm() {
    if (!question || answered) return;
    if (pickC === null || pickA === null || subC === null || subA === null) return;
    const chargesOk = pickC === question.cation.charge && pickA === question.anion.charge;
    const subsOk = subC === question.cSub && subA === question.aSub;
    recordAnswer(chargesOk && subsOk);
  }

  function handleMcqPick(opt: string) {
    if (!question || answered) return;
    setMcqPick(opt);
    recordAnswer(opt === question.formula);
  }

  function nextQuestion() {
    if (qIndex + 1 >= questions.length) {
      finishLevel();
      return;
    }
    setQIndex((i) => i + 1);
    resetSelections();
  }

  function finishLevel() {
    const nextBest: BestScores = {
      1: level === 1 ? Math.max(best[1], score) : best[1],
      2: level === 2 ? Math.max(best[2], score) : best[2],
      3: level === 3 ? Math.max(best[3], score) : best[3],
    };
    setBest(nextBest);
    try {
      window.localStorage.setItem(BEST_KEY, JSON.stringify(nextBest));
    } catch {
      // storage unavailable — session-only progression
    }
    setScreen("result");
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/10 ring-1 ring-cyan-400/40">
          <Grid3x3 className="h-6 w-6 text-cyan-300" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight">{t("module.formula-writer.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("module.formula-writer.desc")}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("play")}
          className={cn(
            "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors",
            tab === "play"
              ? "border-primary bg-primary/15 text-primary"
              : "border-border/60 bg-card/50 text-muted-foreground"
          )}
        >
          <Grid3x3 className="h-4 w-4" aria-hidden="true" />
          {t("fw.tab.play")}
        </button>
        <button
          type="button"
          onClick={() => setTab("reference")}
          className={cn(
            "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors",
            tab === "reference"
              ? "border-primary bg-primary/15 text-primary"
              : "border-border/60 bg-card/50 text-muted-foreground"
          )}
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          {t("fw.tab.reference")}
        </button>
      </div>

      {tab === "play" && screen === "levels" && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold">{t("fw.chooseLevel")}</h2>
            <p className="text-sm text-muted-foreground">{t("fw.chooseLevelLead")}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {LEVELS.map((l) => {
              const unlocked = isUnlocked(l);
              return (
                <div
                  key={l}
                  className={cn(
                    "rounded-2xl border p-4 backdrop-blur",
                    unlocked ? "border-border/60 bg-card/60" : "border-border/40 bg-card/30 opacity-70"
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full border border-cyan-400/40 bg-cyan-400/10 px-2.5 py-0.5 text-xs font-bold text-cyan-300">
                      {t("fw.level", { n: l })}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <Trophy className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                      {t("fw.best", { score: best[l] })}
                    </span>
                  </div>
                  <h3 className="mt-2 font-bold">{t(`fw.levelName.${l}`)}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{t(`fw.levelDesc.${l}`)}</p>
                  {unlocked ? (
                    <Button className="mt-3 min-h-11 w-full" onClick={() => startLevel(l)}>
                      <Play className="h-4 w-4" aria-hidden="true" />
                      {t("fw.startLevel")}
                    </Button>
                  ) : (
                    <div className="mt-3 flex min-h-11 items-center gap-2 rounded-lg border border-border/40 bg-background/30 px-3 text-xs text-muted-foreground">
                      <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {t("fw.locked", { prev: l - 1 })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Session stats */}
          <div>
            <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">
              {t("fw.statsTitle")}
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatTile icon={Target} label={t("fw.stat.answered")} value={String(session.answered)} />
              <StatTile icon={CheckCircle2} label={t("fw.stat.correct")} value={String(session.correct)} />
              <StatTile icon={Trophy} label={t("fw.stat.accuracy")} value={`${accuracy}%`} />
              <StatTile icon={Flame} label={t("fw.stat.bestStreak")} value={String(session.bestStreak)} />
            </div>
          </div>
        </div>
      )}

      {tab === "play" && screen === "question" && question && (
        <div className="space-y-4">
          {/* HUD */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => setScreen("levels")}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {t("fw.back")}
            </Button>
            <span className="rounded-full border border-cyan-400/40 bg-cyan-400/10 px-3 py-1 text-xs font-bold text-cyan-300">
              {t("fw.level", { n: level })} · {t(`fw.levelName.${level}`)}
            </span>
            <div className="flex items-center gap-4 text-sm font-bold">
              <span className="inline-flex items-center gap-1">
                <Trophy className="h-4 w-4 text-amber-400" aria-hidden="true" />
                {t("fw.score")} {score}
              </span>
              <span className="inline-flex items-center gap-1">
                <Flame className="h-4 w-4 text-orange-400" aria-hidden="true" />
                {t("fw.streak")} {session.streak}
              </span>
            </div>
          </div>

          {/* Progress */}
          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
              <span>{t("fw.question", { n: qIndex + 1, total: questions.length })}</span>
              <span className="inline-flex items-center gap-1">
                <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                {t("fw.crissCross")}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-400 transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Compound name */}
          <motion.div
            key={qIndex}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="rounded-2xl border border-border/60 bg-card/60 p-4 text-center backdrop-blur sm:p-6"
          >
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              {t("fw.writeFormula")}
            </p>
            <p className="mt-1 text-xl font-extrabold sm:text-2xl">{compoundName}</p>
          </motion.div>

          {/* Mode switch */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("fw.mode")}</span>
            <button
              type="button"
              onClick={() => switchMode("assemble")}
              className={cn(
                "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors",
                mode === "assemble"
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border/60 bg-card/50 text-muted-foreground"
              )}
            >
              <Grid3x3 className="h-4 w-4" aria-hidden="true" />
              {t("fw.mode.assemble")}
            </button>
            <button
              type="button"
              onClick={() => switchMode("mcq")}
              className={cn(
                "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors",
                mode === "mcq"
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border/60 bg-card/50 text-muted-foreground"
              )}
            >
              <ListChecks className="h-4 w-4" aria-hidden="true" />
              {t("fw.mode.mcq")}
            </button>
            <p className="flex w-full items-center gap-1.5 text-xs text-muted-foreground">
              <Lightbulb className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
              {t(mode === "assemble" ? "fw.modeHint.assemble" : "fw.modeHint.mcq")}
            </p>
          </div>

          {mode === "assemble" && (
            <div className="space-y-5 rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
              {/* Step 1 — charges */}
              <div className="space-y-3">
                <p className="text-sm font-bold">{t("fw.pickCharge")}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-cyan-400/30 bg-cyan-400/5 p-3">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-cyan-300">
                      {t("fw.cation")} · {t(question.cation.nameKey)}
                    </p>
                    <div className="flex gap-2">
                      {CHARGE_CHOICES.map((v) => (
                        <Chip
                          key={v}
                          label={`${v}+`}
                          disabled={answered}
                          tone={toneFor(v, pickC, question.cation.charge)}
                          onClick={() => setPickC(v)}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl border border-violet-400/30 bg-violet-400/5 p-3">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-violet-300">
                      {t("fw.anion")} · {t(question.anion.nameKey)}
                    </p>
                    <div className="flex gap-2">
                      {CHARGE_CHOICES.map((v) => (
                        <Chip
                          key={v}
                          label={`${v}−`}
                          disabled={answered}
                          tone={toneFor(v, pickA, question.anion.charge)}
                          onClick={() => setPickA(v)}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Step 2 — criss-cross board */}
              <div className="relative rounded-2xl border border-border/40 bg-background/30 p-3 sm:p-4">
                <div className="grid grid-cols-2 gap-3">
                  <IonCard
                    accent="cyan"
                    label={t("fw.cation")}
                    symbol={toSub(question.cation.symbol)}
                    name={t(question.cation.nameKey)}
                    charge={answered ? ionDisplay(question.cation) : pickC !== null ? ionDisplay(question.cation, pickC) : null}
                  />
                  <IonCard
                    accent="violet"
                    label={t("fw.anion")}
                    symbol={toSub(question.anion.symbol)}
                    name={t(question.anion.nameKey)}
                    charge={answered ? ionDisplay(question.anion) : pickA !== null ? ionDisplay(question.anion, pickA) : null}
                  />
                </div>
                <CrossArrows key={`${qIndex}-${pickC}-${pickA}`} active={pickC !== null && pickA !== null} />
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border/40 bg-card/40 p-2 text-center">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                      {t("fw.subscriptOf")} · {t(question.cation.nameKey)}
                    </p>
                    {pickC !== null && pickA !== null && (
                      <p className="text-[10px] text-muted-foreground">{t("fw.crossed", { n: question.rawA })}</p>
                    )}
                    <p className="font-mono text-2xl font-extrabold">{subC ?? "—"}</p>
                  </div>
                  <div className="rounded-xl border border-border/40 bg-card/40 p-2 text-center">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                      {t("fw.subscriptOf")} · {t(question.anion.nameKey)}
                    </p>
                    {pickC !== null && pickA !== null && (
                      <p className="text-[10px] text-muted-foreground">{t("fw.crossed", { n: question.rawC })}</p>
                    )}
                    <p className="font-mono text-2xl font-extrabold">{subA ?? "—"}</p>
                  </div>
                </div>
              </div>

              {/* Step 3 — subscripts */}
              <div className={cn("space-y-3", pickC === null || pickA === null ? "opacity-50" : "")}>
                <p className="text-sm font-bold">{t("fw.pickSubscript")}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-border/40 bg-background/30 p-3">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                      {t("fw.subscriptOf")} — {t(question.cation.nameKey)}
                    </p>
                    <div className="flex gap-2">
                      {CHARGE_CHOICES.map((v) => (
                        <Chip
                          key={v}
                          label={String(v)}
                          disabled={pickC === null || pickA === null || answered}
                          tone={toneFor(v, subC, question.cSub)}
                          onClick={() => setSubC(v)}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl border border-border/40 bg-background/30 p-3">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                      {t("fw.subscriptOf")} — {t(question.anion.nameKey)}
                    </p>
                    <div className="flex gap-2">
                      {CHARGE_CHOICES.map((v) => (
                        <Chip
                          key={v}
                          label={String(v)}
                          disabled={pickC === null || pickA === null || answered}
                          tone={toneFor(v, subA, question.aSub)}
                          onClick={() => setSubA(v)}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Preview + confirm */}
              <div className="flex flex-col items-center gap-3 border-t border-border/40 pt-4">
                <p className="text-xs text-muted-foreground">{t("fw.yourFormula")}</p>
                <p className="min-h-9 font-mono text-2xl font-bold text-cyan-300">
                  {subC !== null && subA !== null
                    ? toSub(buildFormula(question.cation, question.anion, subC, subA))
                    : "—"}
                </p>
                <Button
                  size="lg"
                  className="min-h-11 w-full sm:w-auto"
                  disabled={pickC === null || pickA === null || subC === null || subA === null || answered}
                  onClick={handleConfirm}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {t("fw.confirm")}
                </Button>
              </div>
            </div>
          )}

          {mode === "mcq" && (
            <div className="space-y-4 rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
              <p className="text-sm font-bold">{t("fw.pickFormula")}</p>
              <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
                <span className="rounded-lg border border-cyan-400/40 bg-cyan-400/10 px-2.5 py-1 font-mono font-bold text-cyan-300">
                  {ionDisplay(question.cation)}
                </span>
                <span className="text-muted-foreground">+</span>
                <span className="rounded-lg border border-violet-400/40 bg-violet-400/10 px-2.5 py-1 font-mono font-bold text-violet-300">
                  {ionDisplay(question.anion)}
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {question.options.map((opt) => {
                  const optTone: ChipTone = !answered
                    ? "idle"
                    : opt === question.formula
                      ? "right"
                      : opt === mcqPick
                        ? "wrong"
                        : "idle";
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={answered}
                      onClick={() => handleMcqPick(opt)}
                      className={cn(
                        "min-h-14 rounded-xl border px-4 font-mono text-lg font-bold transition-colors",
                        optTone === "idle" && "border-border/60 bg-card/40 hover:bg-accent",
                        optTone === "right" && "border-emerald-400/60 bg-emerald-400/15 text-emerald-300",
                        optTone === "wrong" && "border-rose-400/60 bg-rose-400/15 text-rose-300",
                        answered && optTone === "idle" && "pointer-events-none opacity-50"
                      )}
                    >
                      {toSub(opt)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Feedback */}
          {answered && (
            <motion.div
              key={`fb-${qIndex}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className={cn(
                "space-y-3 rounded-2xl border p-4 backdrop-blur sm:p-6",
                status === "correct" ? "border-emerald-400/40 bg-emerald-400/5" : "border-rose-400/40 bg-rose-400/5"
              )}
            >
              <div className="flex items-center gap-2">
                {status === "correct" ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
                ) : (
                  <XCircle className="h-5 w-5 shrink-0 text-rose-400" aria-hidden="true" />
                )}
                <p className={cn("font-bold", status === "correct" ? "text-emerald-300" : "text-rose-300")}>
                  {t(status === "correct" ? "fw.correct" : "fw.incorrect")}
                </p>
              </div>
              {mode === "assemble" && status === "wrong" && (
                <p className="text-sm text-muted-foreground">
                  {pickC !== question.cation.charge || pickA !== question.anion.charge
                    ? t("fw.wrongCharges")
                    : t("fw.wrongSubscripts")}
                </p>
              )}
              <div className="rounded-xl border border-border/40 bg-background/30 p-3">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                  {t("fw.answerWas")}
                </p>
                <p className="mt-1 font-mono text-3xl font-extrabold">{toSub(question.formula)}</p>
              </div>
              <p className="font-mono text-sm text-muted-foreground">
                {t("fw.explainCross", {
                  cation: ionDisplay(question.cation),
                  anion: ionDisplay(question.anion),
                  formula: toSub(question.formula),
                })}
              </p>
              <p className="font-mono text-sm text-muted-foreground">
                {question.g > 1
                  ? t("fw.explainSimplify", {
                      raw: `${question.rawC} & ${question.rawA}`,
                      g: question.g,
                      subs: `${question.cSub} & ${question.aSub}`,
                    })
                  : t("fw.explainPlain", {
                      raw: `${question.rawC} & ${question.rawA}`,
                      subs: `${question.cSub} & ${question.aSub}`,
                    })}
              </p>
              <Button className="min-h-11 w-full sm:w-auto" onClick={nextQuestion}>
                {t("fw.next")}
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </motion.div>
          )}
        </div>
      )}

      {tab === "play" && screen === "result" && (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className="mx-auto max-w-md space-y-4 rounded-2xl border border-border/60 bg-card/60 p-6 text-center backdrop-blur"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/10 ring-1 ring-amber-400/40">
            <Trophy className="h-7 w-7 text-amber-300" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-extrabold">{t("fw.levelComplete", { n: level })}</h2>
          <p className="font-mono text-5xl font-black">
            {score}
            <span className="text-2xl text-muted-foreground">/{questions.length}</span>
          </p>
          <p className="text-sm text-muted-foreground">
            {score >= PASS_MARK && level === 3
              ? t("fw.allDone")
              : score >= PASS_MARK
                ? t("fw.levelPassed", { score, next: level + 1 })
                : t("fw.levelFailed", { score })}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center">
            <Button variant="outline" className="min-h-11" onClick={() => startLevel(level)}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {t("fw.retryLevel")}
            </Button>
            {score >= PASS_MARK && level < 3 && (
              <Button className="min-h-11" onClick={() => startLevel(level === 1 ? 2 : 3)}>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
                {t("fw.nextLevel", { n: level === 1 ? 2 : 3 })}
              </Button>
            )}
            <Button variant="ghost" className="min-h-11" onClick={() => setScreen("levels")}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {t("fw.back")}
            </Button>
          </div>
        </motion.div>
      )}

      {tab === "reference" && (
        <div className="space-y-6">
          {/* Rules */}
          <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <div className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 shrink-0 text-amber-400" aria-hidden="true" />
              <h2 className="font-bold">{t("fw.ref.rulesTitle")}</h2>
            </div>
            <ol className="mt-3 space-y-2">
              {RULE_KEYS.map((key, i) => (
                <li
                  key={key}
                  className="flex gap-3 rounded-xl border border-border/40 bg-background/30 p-3"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                    {i + 1}
                  </span>
                  <span className="text-sm">{t(key)}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* Valency table */}
          <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <h2 className="font-bold">{t("fw.ref.valencyTitle")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t("fw.ref.valencyLead")}</p>
            <div className="mt-3 grid gap-4 lg:grid-cols-2">
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-cyan-300">
                  {t("fw.ref.cations")}
                </h3>
                <div className="space-y-2">
                  {CATIONS.map((ion) => (
                    <div
                      key={ion.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border/40 bg-background/30 px-3 py-2"
                    >
                      <span className="font-mono text-sm font-bold text-cyan-300">{ionDisplay(ion)}</span>
                      <span className="min-w-0 flex-1 truncate text-sm">{t(ion.nameKey)}</span>
                      <span className="rounded-full border border-border/40 px-2 py-0.5 text-[11px] font-bold text-muted-foreground">
                        {ion.charge}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-violet-300">
                  {t("fw.ref.anions")}
                </h3>
                <div className="space-y-2">
                  {ANIONS.map((ion) => (
                    <div
                      key={ion.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border/40 bg-background/30 px-3 py-2"
                    >
                      <span className="font-mono text-sm font-bold text-violet-300">{ionDisplay(ion)}</span>
                      <span className="min-w-0 flex-1 truncate text-sm">{t(ion.nameKey)}</span>
                      <span className="rounded-full border border-border/40 px-2 py-0.5 text-[11px] font-bold text-muted-foreground">
                        {ion.charge}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Polyatomic memory aids */}
          <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <h2 className="font-bold">{t("fw.ref.polyTitle")}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {MEM_AIDS.map((aid) => (
                <div key={aid.key} className="rounded-xl border border-border/40 bg-background/30 p-3">
                  <p className="font-mono text-sm font-bold text-violet-300">{aid.ion}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{t(aid.key)}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Worked examples */}
          <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <h2 className="font-bold">{t("fw.ref.workedTitle")}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {WORKED.map((ex) => (
                <div key={ex.key} className="rounded-xl border border-border/40 bg-background/30 p-3">
                  <p className="font-mono text-lg font-extrabold text-cyan-300">{toSub(ex.formula)}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{t(ex.key)}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
