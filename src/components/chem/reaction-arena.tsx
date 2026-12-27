"use client";

import { Fragment, useMemo, useState } from "react";
import {
  FlaskConical,
  Check,
  CheckCheck,
  Sparkles,
  Snowflake,
  Flame,
  ArrowRight,
  RotateCcw,
  Lightbulb,
  Trophy,
  Minus,
  Plus,
  Zap,
} from "lucide-react";
import { useGame } from "@/store/game";
import { REACTIONS, type Reaction } from "@/lib/chem/reactions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

/* =========================================================================
   Formula parser
   - Supports multi-letter element symbols (Na, Cl, Fe, Ca, ...)
   - Supports Unicode subscript digits (U+2080..U+2089) AND ASCII digits
   - Returns a map of element -> total atom count for the formula
   ========================================================================= */

const SUBSCRIPT_MAP: Record<string, string> = {
  "\u2080": "0",
  "\u2081": "1",
  "\u2082": "2",
  "\u2083": "3",
  "\u2084": "4",
  "\u2085": "5",
  "\u2086": "6",
  "\u2087": "7",
  "\u2088": "8",
  "\u2089": "9",
};

// [A-Z][a-z]? captures one element symbol; trailing digits (ASCII or subscript) are the count
const TOKEN_RE = /([A-Z][a-z]?)([0-9\u2080-\u2089]*)/g;

export function parseFormula(formula: string): Record<string, number> {
  const out: Record<string, number> = {};
  TOKEN_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = TOKEN_RE.exec(formula)) !== null) {
    const el = m[1];
    if (!el) continue;
    const raw = m[2] || "";
    let count = 1;
    if (raw) {
      const digits = raw.replace(/[\u2080-\u2089]/g, (c) => SUBSCRIPT_MAP[c] ?? c);
      const n = parseInt(digits, 10);
      if (!Number.isNaN(n) && n > 0) count = n;
    }
    out[el] = (out[el] ?? 0) + count;
  }
  return out;
}

interface TallyRow {
  element: string;
  reactant: number;
  product: number;
  balanced: boolean;
}

function computeTally(reaction: Reaction, coeffs: number[]): {
  rows: TallyRow[];
  allBalanced: boolean;
} {
  const r: Record<string, number> = {};
  const p: Record<string, number> = {};

  reaction.reactants.forEach((term, i) => {
    const c = coeffs[i] ?? 1;
    for (const [el, n] of Object.entries(parseFormula(term.formula))) {
      r[el] = (r[el] ?? 0) + c * n;
    }
  });
  reaction.products.forEach((term, i) => {
    const c = coeffs[reaction.reactants.length + i] ?? 1;
    for (const [el, n] of Object.entries(parseFormula(term.formula))) {
      p[el] = (p[el] ?? 0) + c * n;
    }
  });

  const elements = Array.from(
    new Set([...Object.keys(r), ...Object.keys(p)])
  ).sort((a, b) => a.localeCompare(b));

  const rows: TallyRow[] = elements.map((el) => ({
    element: el,
    reactant: r[el] ?? 0,
    product: p[el] ?? 0,
    balanced: (r[el] ?? 0) === (p[el] ?? 0),
  }));

  const allBalanced = rows.length > 0 && rows.every((row) => row.balanced);
  return { rows, allBalanced };
}

/* =========================================================================
   Coefficient stepper (inline, 1..9, min 1, max 9)
   ========================================================================= */

interface CoeffStepperProps {
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
  highlight?: boolean;
}

function CoeffStepper({ value, onChange, disabled, highlight }: CoeffStepperProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-md border bg-background/70 p-0.5 align-middle transition-colors",
        highlight
          ? "border-amber-400/60 bg-amber-400/10"
          : "border-border/60"
      )}
    >
      <button
        type="button"
        aria-label="decrease coefficient"
        disabled={disabled}
        onClick={() => onChange(Math.max(1, value - 1))}
        className="flex h-7 w-7 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span
        key={value}
        className={cn(
          "min-w-[1.75rem] text-center font-mono text-lg font-bold tabular-nums sm:text-xl",
          highlight ? "text-amber-300" : "text-foreground"
        )}
      >
        {value}
      </span>
      <button
        type="button"
        aria-label="increase coefficient"
        disabled={disabled}
        onClick={() => onChange(Math.min(9, value + 1))}
        className="flex h-7 w-7 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </span>
  );
}

/* =========================================================================
   Reaction effect particle systems (CSS-based)
   ========================================================================= */

function ExoParticles() {
  const sparks = Array.from({ length: 14 });
  return (
    <>
      {/* central flash */}
      <div
        className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange-300/40 blur-2xl"
      />
      {/* rising heat shimmer */}
      {[0, 1, 2, 3, 4].map((i) => (
        <div
          key={`shimmer-${i}`}
          className="absolute"
          style={{ left: `${14 + i * 17}%`, bottom: 0 }}
        >
          <svg width="22" height="64" viewBox="0 0 22 64">
            <path
              d="M6 64 Q2 48 6 32 Q10 16 6 0"
              stroke="rgba(251,146,60,0.85)"
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
            />
          </svg>
        </div>
      ))}
      {/* outward sparks */}
      {sparks.map((_, i) => {
        const angle = (i / sparks.length) * Math.PI * 2;
        const dist = 50 + (i % 3) * 22;
        return (
          <div
            key={`spark-${i}`}
            className="absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full bg-amber-200"
            style={{ boxShadow: "0 0 6px 1px rgba(251,191,36,0.95)" }}
          />
        );
      })}
    </>
  );
}

function EndoParticles() {
  return (
    <>
      {/* chill vapor */}
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={`vapor-${i}`}
          className="absolute rounded-full bg-cyan-100/30 blur-md"
          style={{ left: `${20 + i * 12}%`, bottom: 18, width: 26, height: 26 }}
        />
      ))}
      {/* ice crystals */}
      {Array.from({ length: 6 }).map((_, i) => {
        const x = 14 + i * 14 + (i % 2) * 4;
        const y = 22 + (i % 3) * 22;
        return (
          <div
            key={`ice-${i}`}
            className="absolute"
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            <Snowflake
              className="h-5 w-5 text-cyan-200"
              style={{ filter: "drop-shadow(0 0 4px rgba(103,232,249,0.95))" }}
            />
          </div>
        );
      })}
    </>
  );
}

function NeutralParticles() {
  return (
    <>
      {/* color-change swirl */}
      <div
        className="absolute left-1/2 top-1/2 h-32 w-32 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            "conic-gradient(from 0deg, rgba(167,139,250,0.65), rgba(217,70,239,0.4), rgba(139,92,246,0.65), rgba(167,139,250,0.65))",
          filter: "blur(6px)",
        }}
      />
      {/* gentle bubbles */}
      {Array.from({ length: 8 }).map((_, i) => {
        const size = 10 + (i % 3) * 4;
        return (
          <div
            key={`bubble-${i}`}
            className="absolute rounded-full border border-violet-200/60 bg-violet-300/10"
            style={{ left: `${15 + i * 9}%`, bottom: 12, width: size, height: size }}
          />
        );
      })}
    </>
  );
}

/* =========================================================================
   Reaction chamber — holds the effect animation + description
   ========================================================================= */

const EFFECT_TONE = {
  exothermic: {
    ring: "border-orange-500/40",
    glow: "shadow-[0_0_40px_-10px_rgba(249,115,22,0.55)]",
    label: "Exothermic",
    Icon: Flame,
    iconColor: "text-orange-400",
    badge: "border-orange-500/30 bg-orange-500/15 text-orange-300",
    bgClass:
      "bg-[radial-gradient(circle_at_center,rgba(249,115,22,0.55),rgba(239,68,68,0.25)_50%,transparent_75%)]",
  },
  endothermic: {
    ring: "border-cyan-500/40",
    glow: "shadow-[0_0_40px_-10px_rgba(34,211,238,0.55)]",
    label: "Endothermic",
    Icon: Snowflake,
    iconColor: "text-cyan-300",
    badge: "border-cyan-500/30 bg-cyan-500/15 text-cyan-300",
    bgClass:
      "bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.5),rgba(34,211,238,0.2)_50%,transparent_75%)]",
  },
  neutral: {
    ring: "border-violet-500/40",
    glow: "shadow-[0_0_40px_-10px_rgba(139,92,246,0.55)]",
    label: "Neutral",
    Icon: Sparkles,
    iconColor: "text-violet-300",
    badge: "border-violet-500/30 bg-violet-500/15 text-violet-300",
    bgClass:
      "bg-[radial-gradient(circle_at_center,rgba(167,139,250,0.5),rgba(139,92,246,0.2)_50%,transparent_75%)]",
  },
} as const;

function ReactionChamber({
  effect,
  active,
  animKey,
  description,
}: {
  effect: Reaction["effect"];
  active: boolean;
  animKey: number;
  description: string;
}) {
  const tone = EFFECT_TONE[effect];
  const ToneIcon = tone.Icon;

  return (
    <Card
      className={cn(
        "overflow-hidden border bg-card/40 transition-shadow",
        tone.ring,
        active && tone.glow
      )}
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <FlaskConical className="h-4 w-4 text-primary" />
            Reaction Chamber
          </CardTitle>
          <Badge variant="outline" className={cn("gap-1 border", tone.badge)}>
            <ToneIcon className="h-3 w-3" />
            {tone.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div
          className="relative h-56 w-full overflow-hidden rounded-xl border border-border/60 bg-gradient-to-b from-slate-950 to-slate-900"
          aria-live="polite"
        >
          {/* idle state */}
          
            {!active && (
              <div
                key="idle"
                className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground"
              >
                <FlaskConical className={cn("h-10 w-10", tone.iconColor)} />
                <p className="text-xs">Awaiting balanced equation…</p>
              </div>
            )}
          

          {/* active effect */}
          
            {active && (
              <div
                key={`effect-${animKey}`}
                className="absolute inset-0"
              >
                <div
                  className={cn("absolute inset-0", tone.bgClass)}
                />
                {effect === "exothermic" && <ExoParticles />}
                {effect === "endothermic" && <EndoParticles />}
                {effect === "neutral" && <NeutralParticles />}
              </div>
            )}
          

          {/* chamber footer label */}
          <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/40 px-3 py-1 text-[10px] text-white/60 backdrop-blur">
            chem-verse · safe-mode demo
          </div>
        </div>

        
          {active && (
            <div
              className="mt-3 overflow-hidden"
            >
              <p className="rounded-lg border border-border/60 bg-background/40 p-3 text-sm leading-relaxed text-muted-foreground">
                <Sparkles className="mr-1.5 inline h-3.5 w-3.5 text-amber-400" />
                {description}
              </p>
            </div>
          )}
        
      </CardContent>
    </Card>
  );
}

/* =========================================================================
   A single term: stepper + formula (renders inline)
   ========================================================================= */

function TermDisplay({
  formula,
  coeff,
  slotIdx,
  onChange,
  disabled,
  highlight,
}: {
  formula: string;
  coeff: number;
  slotIdx: number;
  onChange: (slotIdx: number, value: number) => void;
  disabled?: boolean;
  highlight?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 align-middle">
      <CoeffStepper
        value={coeff}
        onChange={(v) => onChange(slotIdx, v)}
        disabled={disabled}
        highlight={highlight}
      />
      <span className="font-mono">{formula}</span>
    </span>
  );
}

/* =========================================================================
   Header — title + progress tracker
   ========================================================================= */

function Header({
  balancedCount,
  progressPct,
  totalReactions,
}: {
  balancedCount: number;
  progressPct: number;
  totalReactions: number;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="flex items-center gap-2 text-2xl font-black tracking-tight sm:text-3xl">
          <FlaskConical className="h-6 w-6 text-amber-400" />
          Reaction Arena
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Balance real chemical equations, then watch each reaction come to life in
          the chamber.
        </p>
      </div>
      <div className="w-full sm:w-64">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Reactions balanced</span>
          <span className="font-semibold text-foreground">
            {balancedCount} / {totalReactions}
          </span>
        </div>
        <Progress value={progressPct} className="mt-1.5 h-2" />
      </div>
    </div>
  );
}

/* =========================================================================
   Main component
   ========================================================================= */

export function ReactionArena() {
  const { addXp, grantAtoms, recordReactionBalanced } = useGame();

  const reactions = REACTIONS;
  const [currentIdx, setCurrentIdx] = useState(0);
  const [coeffs, setCoeffs] = useState<number[]>(() =>
    REACTIONS[0].solution.map(() => 1)
  );
  const [balancedIds, setBalancedIds] = useState<Set<string>>(new Set());
  const [showSuccess, setShowSuccess] = useState(false);
  const [hintedSlots, setHintedSlots] = useState<Set<number>>(new Set());
  const [animKey, setAnimKey] = useState(0);

  const reaction = reactions[currentIdx];
  const tally = useMemo(() => computeTally(reaction, coeffs), [reaction, coeffs]);
  const currentSolved = balancedIds.has(reaction.id);
  const allDone = balancedIds.size >= reactions.length;
  const progressPct = Math.round((balancedIds.size / reactions.length) * 100);

  const goToReaction = (idx: number) => {
    const next = ((idx % reactions.length) + reactions.length) % reactions.length;
    const r = reactions[next];
    const solved = balancedIds.has(r.id);
    setCoeffs(solved ? [...r.solution] : r.solution.map(() => 1));
    setCurrentIdx(next);
    setShowSuccess(false);
    setHintedSlots(new Set());
    setAnimKey((k) => k + 1);
  };

  const handleSetCoeff = (slotIdx: number, value: number) => {
    if (currentSolved) return;
    setCoeffs((prev) => {
      const next = [...prev];
      next[slotIdx] = value;
      return next;
    });
  };

  const handleCheck = () => {
    if (currentSolved) {
      toast("Already balanced!", { description: "Move on to the next reaction." });
      return;
    }
    if (!tally.allBalanced) {
      const wrong = tally.rows.filter((row) => !row.balanced);
      toast.error("Not balanced yet", {
        description: `${wrong.length} element${
          wrong.length === 1 ? "" : "s"
        } still mismatch — check the atom tally.`,
        icon: <Check className="h-4 w-4" />,
      });
      return;
    }
    // success!
    setShowSuccess(true);
    setAnimKey((k) => k + 1);
    setBalancedIds((prev) => {
      const ns = new Set(prev);
      ns.add(reaction.id);
      return ns;
    });
    recordReactionBalanced();
    addXp(reaction.xp);
    grantAtoms(Math.round(reaction.xp / 2));
    toast.success("Equation balanced!", {
      description: `+${reaction.xp} XP · +${Math.round(reaction.xp / 2)} Atoms`,
      icon: <CheckCheck className="h-4 w-4" />,
    });
  };

  const handleHint = () => {
    if (currentSolved) return;
    const wrong = reaction.slots.filter(
      (s) => coeffs[s.idx] !== reaction.solution[s.idx]
    );
    if (wrong.length === 0) {
      toast("All coefficients match the solution!", {
        description: "Press Check Balance to confirm.",
      });
      return;
    }
    const target = wrong[0];
    const correct = reaction.solution[target.idx];
    setCoeffs((prev) => {
      const next = [...prev];
      next[target.idx] = correct;
      return next;
    });
    setHintedSlots((prev) => {
      const ns = new Set(prev);
      ns.add(target.idx);
      return ns;
    });
    toast("Hint used", {
      description: `Coefficient for ${target.label} set to ${correct}.`,
      icon: <Lightbulb className="h-4 w-4 text-amber-400" />,
    });
  };

  const handleReset = () => {
    if (currentSolved) return;
    setCoeffs(reaction.solution.map(() => 1));
    setHintedSlots(new Set());
    toast("Coefficients reset", { description: "Back to all 1s." });
  };

  const handleNext = () => {
    let nextIdx = (currentIdx + 1) % reactions.length;
    let tries = 0;
    while (balancedIds.has(reactions[nextIdx].id) && tries < reactions.length) {
      nextIdx = (nextIdx + 1) % reactions.length;
      tries += 1;
    }
    goToReaction(nextIdx);
  };

  const handlePlayAgain = () => {
    setBalancedIds(new Set());
    setCurrentIdx(0);
    setCoeffs(reactions[0].solution.map(() => 1));
    setShowSuccess(false);
    setHintedSlots(new Set());
    setAnimKey((k) => k + 1);
  };

  const isHinted = (slotIdx: number) =>
    hintedSlots.has(slotIdx) && coeffs[slotIdx] === reaction.solution[slotIdx];

  /* ----- completion state ----- */
  if (allDone) {
    return (
      <section className="space-y-6">
        <Header balancedCount={balancedIds.size} progressPct={progressPct} totalReactions={reactions.length} />
        <Card className="relative overflow-hidden border-amber-400/40 bg-gradient-to-br from-amber-500/10 via-card to-emerald-500/10">
          <div className="pointer-events-none absolute inset-0 opacity-50">
            <div className="absolute -top-16 -left-10 h-60 w-60 rounded-full bg-amber-400/20 blur-3xl" />
            <div className="absolute -bottom-20 right-0 h-72 w-72 rounded-full bg-emerald-400/20 blur-3xl" />
          </div>
          <CardContent className="relative z-10 flex flex-col items-center gap-4 py-12 text-center">
            <div
              className="flex h-20 w-20 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300"
            >
              <Trophy className="h-10 w-10" />
            </div>
            <div>
              <h3 className="text-2xl font-black tracking-tight sm:text-3xl">
                Reaction Wizard!
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                You balanced all {reactions.length} reactions in the Chem-Verse. The
                entropy pulse is stabilising — reality thanks you.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {reactions.map((r) => (
                <Badge
                  key={r.id}
                  variant="outline"
                  className="gap-1 border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                >
                  <Check className="h-3 w-3" />
                  {r.id}
                </Badge>
              ))}
            </div>
            <Button onClick={handlePlayAgain} variant="outline" className="mt-2">
              <RotateCcw className="h-4 w-4" /> Play Again
            </Button>
          </CardContent>
        </Card>
      </section>
    );
  }

  /* ----- main game ----- */
  const reactantTerms = reaction.reactants.map((r, i) => ({
    side: "reactant" as const,
    formula: r.formula,
    slotIdx: i,
  }));
  const productTerms = reaction.products.map((p, i) => ({
    side: "product" as const,
    formula: p.formula,
    slotIdx: reaction.reactants.length + i,
  }));

  return (
    <section className="space-y-6">
      <Header balancedCount={balancedIds.size} progressPct={progressPct} totalReactions={reactions.length} />

      {/* reaction selector pills */}
      <nav
        className="flex flex-wrap gap-1.5"
        aria-label="Jump to a reaction"
      >
        {reactions.map((r, i) => {
          const solved = balancedIds.has(r.id);
          const isCurrent = i === currentIdx;
          return (
            <button
              key={r.id}
              onClick={() => goToReaction(i)}
              aria-current={isCurrent ? "true" : undefined}
              className={cn(
                "flex h-8 min-w-8 items-center justify-center gap-1 rounded-full border px-2.5 text-xs font-medium transition-colors",
                isCurrent
                  ? "border-primary bg-primary/15 text-primary"
                  : solved
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                    : "border-border/60 bg-card/40 text-muted-foreground hover:bg-card/70 hover:text-foreground"
              )}
              aria-label={`Reaction ${i + 1}: ${r.id}`}
            >
              {solved ? <Check className="h-3 w-3" /> : <span>{i + 1}</span>}
            </button>
          );
        })}
      </nav>

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        {/* LEFT: equation + controls */}
        <Card className="border-border/60 bg-card/50">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <FlaskConical className="h-4 w-4 text-primary" />
                Balance the Equation
              </CardTitle>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="outline" className="capitalize">
                  {reaction.type.replace("-", " ")}
                </Badge>
                <Badge
                  variant="outline"
                  className={cn(
                    "gap-1 capitalize",
                    reaction.effect === "exothermic" &&
                      "border-orange-500/40 bg-orange-500/10 text-orange-300",
                    reaction.effect === "endothermic" &&
                      "border-cyan-500/40 bg-cyan-500/10 text-cyan-300",
                    reaction.effect === "neutral" &&
                      "border-violet-500/40 bg-violet-500/10 text-violet-300"
                  )}
                >
                  {reaction.effect === "exothermic" && <Flame className="h-3 w-3" />}
                  {reaction.effect === "endothermic" && (
                    <Snowflake className="h-3 w-3" />
                  )}
                  {reaction.effect === "neutral" && <Sparkles className="h-3 w-3" />}
                  {reaction.effect}
                </Badge>
                {currentSolved && (
                  <Badge className="gap-1 bg-emerald-500/20 text-emerald-300">
                    <CheckCheck className="h-3 w-3" /> Solved
                  </Badge>
                )}
              </div>
            </div>
            <CardDescription className="text-xs">
              Adjust coefficients (1–9) so the atom counts match on both sides.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            {/* Equation hero */}
            <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-slate-950 to-slate-900 p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-3 text-center font-mono text-xl font-bold tracking-tight sm:text-2xl md:text-3xl">
                {reactantTerms.map((t, i) => (
                  <Fragment key={`r-${t.slotIdx}`}>
                    {i > 0 && <span className="px-1 text-muted-foreground">+</span>}
                    <TermDisplay
                      formula={t.formula}
                      coeff={coeffs[t.slotIdx]}
                      slotIdx={t.slotIdx}
                      onChange={handleSetCoeff}
                      disabled={currentSolved}
                      highlight={isHinted(t.slotIdx)}
                    />
                  </Fragment>
                ))}
                <span
                  className="mx-2 inline-flex items-center text-primary"
                  aria-label="yields"
                >
                  →
                </span>
                {productTerms.map((t, i) => (
                  <Fragment key={`p-${t.slotIdx}`}>
                    {i > 0 && <span className="px-1 text-muted-foreground">+</span>}
                    <TermDisplay
                      formula={t.formula}
                      coeff={coeffs[t.slotIdx]}
                      slotIdx={t.slotIdx}
                      onChange={handleSetCoeff}
                      disabled={currentSolved}
                      highlight={isHinted(t.slotIdx)}
                    />
                  </Fragment>
                ))}
              </div>
            </div>

            {/* Controls */}
            <div className="flex flex-wrap items-center gap-2">
              {!currentSolved ? (
                <>
                  <Button onClick={handleCheck} className="gap-1.5">
                    <Check className="h-4 w-4" /> Check Balance
                  </Button>
                  <Button variant="outline" onClick={handleHint} className="gap-1.5">
                    <Lightbulb className="h-4 w-4 text-amber-400" /> Hint
                  </Button>
                  <Button variant="ghost" onClick={handleReset} className="gap-1.5">
                    <RotateCcw className="h-4 w-4" /> Reset
                  </Button>
                </>
              ) : (
                <Button onClick={handleNext} className="gap-1.5">
                  Next reaction <ArrowRight className="h-4 w-4" />
                </Button>
              )}
              <div className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
                <Zap className="h-3.5 w-3.5 text-primary" />
                Reward:{" "}
                <span className="font-semibold text-foreground">{reaction.xp} XP</span>
                <span className="text-amber-400">
                  · +{Math.round(reaction.xp / 2)} atoms
                </span>
              </div>
            </div>

            {/* Solved hint pointing to chamber */}
            
              {currentSolved && (
                <div
                  className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-200"
                >
                  <Sparkles className="h-4 w-4 text-amber-400" />
                  <span>
                    Balanced! Watch the reaction unfold in the chamber
                    <ArrowRight className="ml-1 inline h-3.5 w-3.5" />
                  </span>
                </div>
              )}
            
          </CardContent>
        </Card>

        {/* RIGHT: atom tally + chamber */}
        <div className="space-y-5">
          {/* Atom tally */}
          <Card className="border-border/60 bg-card/50">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center justify-between text-base">
                <span className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-primary" />
                  Atom Tally
                </span>
                {tally.allBalanced ? (
                  <Badge className="gap-1 bg-emerald-500/20 text-emerald-300">
                    <CheckCheck className="h-3 w-3" /> Balanced
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="border-rose-500/40 bg-rose-500/10 text-rose-300"
                  >
                    Unbalanced
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-hidden rounded-lg border border-border/60">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/60 bg-background/40 text-[11px] uppercase tracking-wide text-muted-foreground">
                      <th className="px-3 py-2 text-left font-medium">Element</th>
                      <th className="px-3 py-2 text-right font-medium">Reactants</th>
                      <th className="px-3 py-2 text-right font-medium">Products</th>
                    </tr>
                  </thead>
                  <tbody aria-live="polite">
                    {tally.rows.map((row) => (
                      <tr
                        key={row.element}
                        className={cn(
                          "border-b border-border/40 last:border-0",
                          row.balanced ? "bg-emerald-500/5" : "bg-rose-500/5"
                        )}
                      >
                        <td className="px-3 py-2 font-mono font-semibold">
                          {row.element}
                        </td>
                        <td
                          className={cn(
                            "px-3 py-2 text-right tabular-nums",
                            row.balanced ? "text-emerald-300" : "text-rose-300"
                          )}
                        >
                          {row.reactant}
                        </td>
                        <td
                          className={cn(
                            "px-3 py-2 text-right tabular-nums",
                            row.balanced ? "text-emerald-300" : "text-rose-300"
                          )}
                        >
                          {row.product}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">
                Green rows match — rose rows need work. Match every element to
                balance the equation.
              </p>
            </CardContent>
          </Card>

          {/* Reaction chamber */}
          <ReactionChamber
            effect={reaction.effect}
            active={showSuccess || currentSolved}
            animKey={animKey}
            description={reaction.description}
          />
        </div>
      </div>
    </section>
  );
}
