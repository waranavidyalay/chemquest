"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Check, Delete, Flame, RotateCcw, SkipForward, Timer, Trophy, Zap } from "lucide-react";
import { toast } from "sonner";
import { ELEMENTS } from "@/lib/chem/elements";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { cn } from "@/lib/utils";

// ─── Tunables ───────────────────────────────────────────────────────────────

const HIGHSCORE_KEY = "chemquest-speed-highscore";
const ROUND_LENGTHS: number[] = [30, 60, 90];
const DEFAULT_ROUND = 60;
const COMBO_BONUS_AT = 3;
const MASS_TOLERANCE = 0.5;
const MAX_INPUT_LEN = 4;
const XP_PER_POINT = 3;
const XP_CAP = 60;

// ~24 compounds. Display formulas use Unicode subscripts; masses and atom
// counts are always computed from the ELEMENTS dataset, so the pool can never
// drift from the periodic table data.
const COMPOUNDS = [
  "H₂O", "NaCl", "CO₂", "CH₄", "NH₃", "HCl", "H₂SO₄", "HNO₃",
  "NaOH", "KOH", "CaCO₃", "CaO", "MgO", "CaCl₂", "Na₂CO₃", "CuSO₄",
  "CuO", "Fe₂O₃", "Al₂O₃", "ZnO", "ZnSO₄", "KMnO₄", "K₂Cr₂O₇", "C₆H₁₂O₆",
];

// Common valency / ionic charges (NCERT-style). iron(II) and iron(III) are
// asked explicitly via labelKey so Fe is never ambiguous.
const VALENCY_SPECIES: { symbol: string; charge: number; labelKey: string | null }[] = [
  { symbol: "Na", charge: 1, labelKey: null },
  { symbol: "K", charge: 1, labelKey: null },
  { symbol: "Ag", charge: 1, labelKey: null },
  { symbol: "Mg", charge: 2, labelKey: null },
  { symbol: "Ca", charge: 2, labelKey: null },
  { symbol: "Zn", charge: 2, labelKey: null },
  { symbol: "Cu", charge: 2, labelKey: null },
  { symbol: "Al", charge: 3, labelKey: null },
  { symbol: "Fe", charge: 2, labelKey: "sp.ironII" },
  { symbol: "Fe", charge: 3, labelKey: "sp.ironIII" },
  { symbol: "Cl", charge: -1, labelKey: null },
  { symbol: "O", charge: -2, labelKey: null },
  { symbol: "S", charge: -2, labelKey: null },
  { symbol: "N", charge: -3, labelKey: null },
];

const CHARGE_POOL: number[] = [1, 2, 3, -1, -2, -3];

// ─── Types ──────────────────────────────────────────────────────────────────

type Phase = "setup" | "playing" | "results";
type CategoryId = "molarMass" | "countAtoms" | "valency" | "heavier";

interface MolarMassQ { kind: "molarMass"; formula: string; mass: number }
interface CountAtomsQ { kind: "countAtoms"; formula: string; atoms: number }
interface ValencyQ { kind: "valency"; symbol: string; labelKey: string | null; charge: number; options: number[] }
interface HeavierQ { kind: "heavier"; formulaA: string; formulaB: string; heavier: "a" | "b" }
type Question = MolarMassQ | CountAtomsQ | ValencyQ | HeavierQ;

const CATEGORY_META: { id: CategoryId; labelKey: string; descKey: string }[] = [
  { id: "molarMass", labelKey: "sp.cat.molarMass", descKey: "sp.cat.molarMassDesc" },
  { id: "countAtoms", labelKey: "sp.cat.countAtoms", descKey: "sp.cat.countAtomsDesc" },
  { id: "valency", labelKey: "sp.cat.valency", descKey: "sp.cat.valencyDesc" },
  { id: "heavier", labelKey: "sp.cat.heavier", descKey: "sp.cat.heavierDesc" },
];

// ─── Formula helpers ────────────────────────────────────────────────────────

const SUBSCRIPT_MAP: Record<string, number> = {
  "₀": 0, "₁": 1, "₂": 2, "₃": 3, "₄": 4,
  "₅": 5, "₆": 6, "₇": 7, "₈": 8, "₉": 9,
};

const toAsciiFormula = (formula: string): string =>
  formula.replace(/[₀-₉]/g, (c) => String(SUBSCRIPT_MAP[c] ?? 0));

const elementMass = (symbol: string): number => {
  const el = ELEMENTS.find((e) => e.symbol === symbol);
  return el ? el.mass : NaN;
};

const massCache = new Map<string, number>();

function molarMass(formula: string): number {
  const cached = massCache.get(formula);
  if (cached !== undefined) return cached;
  const ascii = toAsciiFormula(formula);
  let mass = 0;
  const regex = /([A-Z][a-z]?)([0-9]*)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(ascii)) !== null) {
    mass += elementMass(match[1]) * (match[2] ? parseInt(match[2], 10) : 1);
  }
  massCache.set(formula, mass);
  return mass;
}

function countAtoms(formula: string): number {
  const ascii = toAsciiFormula(formula);
  let total = 0;
  const regex = /([A-Z][a-z]?)([0-9]*)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(ascii)) !== null) {
    total += match[2] ? parseInt(match[2], 10) : 1;
  }
  return total;
}

// ─── Random helpers (event handlers only — never called during render) ─────

function randOf<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffled<T>(arr: readonly T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const fmtCharge = (c: number): string => (c > 0 ? `+${c}` : `${c}`);

// ─── Question generators (called from handlers only) ────────────────────────

function genMolarMass(): MolarMassQ {
  const formula = randOf(COMPOUNDS);
  return { kind: "molarMass", formula, mass: molarMass(formula) };
}

function genCountAtoms(): CountAtomsQ {
  const formula = randOf(COMPOUNDS);
  return { kind: "countAtoms", formula, atoms: countAtoms(formula) };
}

function genValency(): ValencyQ {
  const species = randOf(VALENCY_SPECIES);
  const distractors = shuffled(CHARGE_POOL.filter((c) => c !== species.charge)).slice(0, 3);
  return {
    kind: "valency",
    symbol: species.symbol,
    labelKey: species.labelKey,
    charge: species.charge,
    options: shuffled([species.charge, ...distractors]),
  };
}

function genHeavier(): HeavierQ {
  const a = randOf(COMPOUNDS);
  let b = randOf(COMPOUNDS);
  let guard = 0;
  while ((b === a || molarMass(b) === molarMass(a)) && guard < 40) {
    b = randOf(COMPOUNDS);
    guard += 1;
  }
  return {
    kind: "heavier",
    formulaA: a,
    formulaB: b,
    heavier: molarMass(a) > molarMass(b) ? "a" : "b",
  };
}

function genQuestion(active: CategoryId[]): Question {
  const kind = randOf(active);
  switch (kind) {
    case "molarMass":
      return genMolarMass();
    case "countAtoms":
      return genCountAtoms();
    case "valency":
      return genValency();
    case "heavier":
      return genHeavier();
  }
}

// ─── Component ──────────────────────────────────────────────────────────────

export function SpeedMath() {
  const { t } = useI18n();
  const { addXp } = useGame();

  const [phase, setPhase] = useState<Phase>("setup");
  const [activeCats, setActiveCats] = useState<CategoryId[]>(["molarMass", "countAtoms"]);
  const [roundLen, setRoundLen] = useState(DEFAULT_ROUND);
  const [timeLeft, setTimeLeft] = useState(DEFAULT_ROUND);
  const [question, setQuestion] = useState<Question | null>(null);
  const [qNumber, setQNumber] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [input, setInput] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [isNewHigh, setIsNewHigh] = useState(false);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeLeftRef = useRef(DEFAULT_ROUND);

  // Load persisted high score after mount (hydration-safe).
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(HIGHSCORE_KEY);
      if (raw !== null) {
        const parsed = parseInt(raw, 10);
        if (!Number.isNaN(parsed)) setTimeout(() => setBestScore(parsed), 0);
      }
    } catch {}
  }, []);

  // 60-second countdown — interval only while playing, always cleaned up.
  useEffect(() => {
    if (phase !== "playing") return;
    timerRef.current = setInterval(() => {
      const next = timeLeftRef.current - 1;
      timeLeftRef.current = next;
      if (next <= 0) {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setTimeLeft(0);
        setPhase("results");
      } else {
        setTimeLeft(next);
      }
    }, 1000);
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [phase]);

  // Award XP once per round end + persist a new high score.
  useEffect(() => {
    if (phase !== "results") return;
    setTimeout(() => {
      const xp = Math.min(XP_CAP, score * XP_PER_POINT);
      setXpEarned(xp);
      addXp(xp);
      toast.success(t("sp.roundComplete", { score }), {
        description: t("sp.xpToast", { n: xp }),
      });
      if (score > bestScore) {
        setIsNewHigh(true);
        setBestScore(score);
        try {
          window.localStorage.setItem(HIGHSCORE_KEY, String(score));
        } catch {}
      } else {
        setIsNewHigh(false);
      }
    }, 0);
  }, [phase, score, bestScore, addXp, t]);

  // ── Round flow ──

  const startRound = useCallback(() => {
    if (activeCats.length === 0) return;
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setAnsweredCount(0);
    setQNumber(1);
    setInput("");
    setXpEarned(0);
    setIsNewHigh(false);
    setTimeLeft(roundLen);
    timeLeftRef.current = roundLen;
    setQuestion(genQuestion(activeCats));
    setPhase("playing");
  }, [activeCats, roundLen]);

  const advance = useCallback(() => {
    setQNumber((n) => n + 1);
    setInput("");
    setQuestion(genQuestion(activeCats));
  }, [activeCats]);

  const registerCorrect = useCallback(() => {
    setScore((s) => s + 1);
    setCorrectCount((c) => c + 1);
    setAnsweredCount((a) => a + 1);
    setStreak((s) => {
      const next = s + 1;
      setBestStreak((b) => Math.max(b, next));
      return next;
    });
  }, []);

  const registerWrong = useCallback(() => {
    setAnsweredCount((a) => a + 1);
    setStreak(0);
    setShakeKey((k) => k + 1);
  }, []);

  const isTypedQuestion = question?.kind === "molarMass" || question?.kind === "countAtoms";

  const submitTyped = useCallback(() => {
    if (!question) return;
    if (question.kind !== "molarMass" && question.kind !== "countAtoms") return;
    if (input.length === 0) return;
    const value = parseFloat(input);
    const ok =
      question.kind === "molarMass"
        ? Math.abs(value - question.mass) <= MASS_TOLERANCE
        : parseInt(input, 10) === question.atoms;
    if (ok) registerCorrect();
    else registerWrong();
    advance();
  }, [question, input, registerCorrect, registerWrong, advance]);

  const pressDigit = useCallback((d: string) => {
    setInput((s) => (s.length < MAX_INPUT_LEN ? s + d : s));
  }, []);

  const pressBackspace = useCallback(() => {
    setInput((s) => s.slice(0, -1));
  }, []);

  // Physical keyboard: digits type, Enter submits, Backspace erases.
  useEffect(() => {
    if (phase !== "playing") return;
    if (!question || (question.kind !== "molarMass" && question.kind !== "countAtoms")) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        pressDigit(e.key);
      } else if (e.key === "Backspace") {
        pressBackspace();
      } else if (e.key === "Enter") {
        submitTyped();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, question, pressDigit, pressBackspace, submitTyped]);

  const answerValency = useCallback(
    (choice: number) => {
      if (!question || question.kind !== "valency") return;
      if (choice === question.charge) registerCorrect();
      else registerWrong();
      advance();
    },
    [question, registerCorrect, registerWrong, advance]
  );

  const answerHeavier = useCallback(
    (side: "a" | "b") => {
      if (!question || question.kind !== "heavier") return;
      if (side === question.heavier) registerCorrect();
      else registerWrong();
      advance();
    },
    [question, registerCorrect, registerWrong, advance]
  );

  const skipQuestion = useCallback(() => advance(), [advance]);

  const toggleCategory = (id: CategoryId) => {
    setActiveCats((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  };

  const backToSetup = useCallback(() => setPhase("setup"), []);

  const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
  const timePct = Math.max(0, Math.min(100, (timeLeft / roundLen) * 100));

  // ── Render ──

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 p-4 sm:space-y-6 sm:p-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-amber-500/10 ring-1 ring-emerald-400/40">
          <Zap className="h-6 w-6 text-emerald-300" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight">{t("module.speed-math.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("module.speed-math.desc")}</p>
        </div>
      </div>

      {/* ── Setup ── */}
      {phase === "setup" && (
        <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
          <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">{t("sp.categories")}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{t("sp.categoriesHint")}</p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {CATEGORY_META.map((cat) => {
              const active = activeCats.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  onClick={() => toggleCategory(cat.id)}
                  aria-pressed={active}
                  className={cn(
                    "rounded-xl border px-4 py-3 text-left transition-colors",
                    active
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border/60 bg-card/40 text-muted-foreground hover:bg-card/70"
                  )}
                >
                  <span className="flex items-center gap-2 text-sm font-bold">
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border",
                        active ? "border-primary bg-primary text-primary-foreground" : "border-border"
                      )}
                    >
                      {active && <Check className="h-3.5 w-3.5" />}
                    </span>
                    {t(cat.labelKey)}
                  </span>
                  <span className="mt-1 block text-xs opacity-80">{t(cat.descKey)}</span>
                </button>
              );
            })}
          </div>

          <h2 className="mt-6 text-sm font-bold uppercase tracking-wide text-muted-foreground">{t("sp.roundLength")}</h2>
          <div className="mt-2 flex gap-2">
            {ROUND_LENGTHS.map((len) => (
              <button
                key={len}
                onClick={() => setRoundLen(len)}
                aria-pressed={roundLen === len}
                className={cn(
                  "h-11 flex-1 rounded-xl border text-sm font-bold transition-colors",
                  roundLen === len
                    ? "border-primary bg-primary/15 text-primary"
                    : "border-border/60 bg-card/40 text-muted-foreground hover:bg-card/70"
                )}
              >
                {t("sp.seconds", { n: len })}
              </button>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3">
            <span className="flex items-center gap-2 text-sm font-bold text-amber-300">
              <Trophy className="h-4 w-4" />
              {t("sp.best")}
            </span>
            <span className="font-mono text-lg font-black text-amber-300">{bestScore}</span>
          </div>

          <button
            onClick={startRound}
            disabled={activeCats.length === 0}
            className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-amber-400 text-base font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Zap className="h-5 w-5" />
            {t("sp.start")}
          </button>
          {activeCats.length === 0 && (
            <p className="mt-2 text-center text-xs text-rose-400">{t("sp.needOneCategory")}</p>
          )}
          <p className="mt-3 text-center text-[11px] text-muted-foreground">{t("sp.keypadHint")}</p>
        </div>
      )}

      {/* ── Playing ── */}
      {phase === "playing" && question && (
        <div className="space-y-4">
          {/* HUD chips */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-card/60 px-3 py-1.5 text-xs font-bold">
              {t("sp.questionN", { n: qNumber })}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-300">
              <Zap className="h-3.5 w-3.5" />
              <span className="uppercase tracking-wide opacity-70">{t("sp.score")}</span>
              <motion.span
                key={score}
                initial={{ scale: 1.4 }}
                animate={{ scale: 1 }}
                className="font-mono text-sm font-black"
              >
                {score}
              </motion.span>
            </span>
            {streak >= 2 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-300">
                <Flame className="h-3.5 w-3.5" />
                {t("sp.combo", { n: streak })}
              </span>
            )}
            <span
              className={cn(
                "ml-auto inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold",
                timeLeft <= 5
                  ? "border-rose-500/50 bg-rose-500/10 text-rose-300"
                  : "border-border/60 bg-card/60"
              )}
            >
              <Timer className="h-3.5 w-3.5" />
              <span className="uppercase tracking-wide opacity-70">{t("sp.time")}</span>
              <span className="font-mono text-sm font-black">{timeLeft}</span>
            </span>
          </div>

          {/* Shrinking time bar */}
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-1000 ease-linear",
                timeLeft <= 5 ? "bg-rose-500" : "bg-gradient-to-r from-emerald-500 to-amber-400"
              )}
              style={{ width: `${timePct}%` }}
            />
          </div>

          {/* Combo bonus text */}
          {streak >= COMBO_BONUS_AT && (
            <p className="flex items-center justify-center gap-1.5 text-center text-xs font-bold text-amber-300">
              <Flame className="h-4 w-4 animate-pulse" />
              {t("sp.comboHot")}
            </p>
          )}

          {/* Question card (shakes on wrong) */}
          <motion.div
            key={shakeKey}
            initial={{ x: 0 }}
            animate={shakeKey > 0 ? { x: [0, -10, 10, -6, 6, 0] } : { x: 0 }}
            transition={{ duration: 0.35 }}
            className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6"
          >
            {question.kind === "molarMass" && (
              <div className="text-center">
                <p className="text-sm text-muted-foreground">{t("sp.qMolarMass")}</p>
                <p className="mt-3 break-all font-mono text-4xl font-black tracking-tight sm:text-5xl">
                  {question.formula}
                </p>
                <div className="mt-6 flex items-baseline justify-center gap-2">
                  <span
                    className={cn(
                      "font-mono text-5xl font-black sm:text-6xl",
                      input ? "text-foreground" : "text-muted-foreground/40"
                    )}
                  >
                    {input || "?"}
                  </span>
                  <span className="text-sm font-bold text-muted-foreground">{t("sp.gPerMol")}</span>
                </div>
              </div>
            )}

            {question.kind === "countAtoms" && (
              <div className="text-center">
                <p className="text-sm text-muted-foreground">{t("sp.qCountAtoms")}</p>
                <p className="mt-3 break-all font-mono text-4xl font-black tracking-tight sm:text-5xl">
                  {question.formula}
                </p>
                <div className="mt-6 flex items-baseline justify-center gap-2">
                  <span
                    className={cn(
                      "font-mono text-5xl font-black sm:text-6xl",
                      input ? "text-foreground" : "text-muted-foreground/40"
                    )}
                  >
                    {input || "?"}
                  </span>
                  <span className="text-sm font-bold text-muted-foreground">{t("sp.atomsUnit")}</span>
                </div>
              </div>
            )}

            {question.kind === "valency" && (
              <div className="text-center">
                <p className="text-sm text-muted-foreground">{t("sp.qValency")}</p>
                <p className="mt-3 font-mono text-5xl font-black tracking-tight">{question.symbol}</p>
                {question.labelKey && (
                  <p className="mt-1 text-sm font-bold text-muted-foreground">{t(question.labelKey)}</p>
                )}
                <div className="mx-auto mt-6 grid max-w-xs grid-cols-2 gap-3">
                  {question.options.map((opt) => (
                    <button
                      key={opt}
                      onClick={() => answerValency(opt)}
                      className="h-16 rounded-xl border border-border/60 bg-card/40 font-mono text-2xl font-black transition-colors hover:border-primary hover:bg-primary/10 active:scale-95"
                    >
                      {fmtCharge(opt)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {question.kind === "heavier" && (
              <div className="text-center">
                <p className="text-sm text-muted-foreground">{t("sp.qHeavier")}</p>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {(["a", "b"] as const).map((side) => (
                    <button
                      key={side}
                      onClick={() => answerHeavier(side)}
                      className="flex h-24 items-center justify-center rounded-xl border border-border/60 bg-card/40 px-2 transition-colors hover:border-primary hover:bg-primary/10 active:scale-95"
                    >
                      <span className="break-all font-mono text-2xl font-black tracking-tight sm:text-3xl">
                        {side === "a" ? question.formulaA : question.formulaB}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>

          {/* Skip */}
          <button
            onClick={skipQuestion}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-border/60 bg-card/40 text-sm font-bold text-muted-foreground transition-colors hover:bg-card/70"
          >
            <SkipForward className="h-4 w-4" />
            {t("sp.skip")}
          </button>

          {/* Numeric keypad (typed questions only) */}
          {isTypedQuestion && (
            <div className="grid grid-cols-3 gap-2">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
                <button
                  key={d}
                  onClick={() => pressDigit(d)}
                  className="h-14 rounded-xl border border-border/60 bg-card/40 font-mono text-xl font-bold transition-colors hover:bg-card/70 active:bg-primary/15"
                >
                  {d}
                </button>
              ))}
              <button
                onClick={pressBackspace}
                aria-label={t("sp.backspace")}
                className="flex h-14 items-center justify-center rounded-xl border border-border/60 bg-card/40 transition-colors hover:bg-card/70 active:bg-primary/15"
              >
                <Delete className="h-5 w-5" />
              </button>
              <button
                onClick={() => pressDigit("0")}
                className="h-14 rounded-xl border border-border/60 bg-card/40 font-mono text-xl font-bold transition-colors hover:bg-card/70 active:bg-primary/15"
              >
                0
              </button>
              <button
                onClick={submitTyped}
                disabled={input.length === 0}
                className="h-14 rounded-xl bg-gradient-to-r from-emerald-500 to-amber-400 text-sm font-extrabold text-slate-950 transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
              >
                {t("sp.submit")}
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── Results ── */}
      {phase === "results" && (
        <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/20 to-emerald-500/10 ring-1 ring-amber-400/40">
              <Trophy className="h-6 w-6 text-amber-300" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("sp.roundSummary")}</p>
              <h2 className="text-xl font-extrabold">{t("sp.timesUp")}</h2>
            </div>
          </div>

          {isNewHigh && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-amber-300">
              <Flame className="h-5 w-5" />
              <span className="text-sm font-bold">{t("sp.newHighScore")}</span>
            </div>
          )}

          <div className="mt-5 text-center">
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("sp.finalScore")}</p>
            <p className="text-6xl font-black tracking-tight">{score}</p>
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-sm font-bold text-emerald-300">
              <Zap className="h-4 w-4" />
              {t("sp.xpEarned", { n: xpEarned })}
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-border/60 bg-background/40 p-3 text-center">
              <p className="flex items-center justify-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                <Flame className="h-3.5 w-3.5" />
                {t("sp.bestCombo")}
              </p>
              <p className="mt-1 font-mono text-2xl font-black">{bestStreak}</p>
            </div>
            <div className="rounded-xl border border-border/60 bg-background/40 p-3 text-center">
              <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{t("sp.accuracy")}</p>
              <p className="mt-1 font-mono text-2xl font-black">{accuracy}%</p>
            </div>
            <div className="rounded-xl border border-border/60 bg-background/40 p-3 text-center">
              <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{t("sp.answered")}</p>
              <p className="mt-1 font-mono text-2xl font-black">{answeredCount}</p>
            </div>
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-center">
              <p className="flex items-center justify-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-amber-300">
                <Trophy className="h-3.5 w-3.5" />
                {t("sp.best")}
              </p>
              <p className="mt-1 font-mono text-2xl font-black text-amber-300">{bestScore}</p>
            </div>
          </div>

          <button
            onClick={backToSetup}
            className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-amber-400 text-base font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20"
          >
            <RotateCcw className="h-5 w-5" />
            {t("sp.playAgain")}
          </button>
        </div>
      )}
    </div>
  );
}
