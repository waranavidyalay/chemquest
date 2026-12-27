"use client";

/* ============================================================
 * Flashcards — Spaced-repetition study mode for ChemQuest
 * (Task ID: 10)
 *
 * A card-flip study game where students drill element symbols,
 * names, and key properties using a simple Leitner-style box
 * system (Again→0, Hard→1, Good→2, Easy→3).
 *
 * Three study modes:
 *   - "symbol-to-name" : show symbol, recall name
 *   - "name-to-symbol" : show name, recall symbol
 *   - "properties"     : show name, recall a randomised key property
 *
 * Decks:
 *   - "all"            : every unlocked element
 *   - <category>       : only unlocked elements in that category
 *                        (Alkali Metal, Halogen, Noble Gas, …)
 *
 * Rewards on session end:
 *   addXp(studiedCount * 8) + grantAtoms(studiedCount * 2)
 * ========================================================== */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Layers,
  RotateCcw,
  Check,
  X,
  ArrowRight,
  Brain,
  Sparkles,
  Clock,
  Trophy,
  Zap,
  Keyboard,
  Undo2,
  Play,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { useGame } from "@/store/game";
import { toast } from "sonner";
import {
  ELEMENTS,
  CATEGORY_LABELS,
  valenceElectrons,
  type ChemElement,
  type ElementCategory,
} from "@/lib/chem/elements";
import { getElementName, getElementSummary } from "@/lib/chem/element-i18n";
import { useI18n } from "@/components/providers/i18n-provider";

/* ---------- types & constants ---------- */

type Phase = "setup" | "study" | "summary";
type StudyMode = "symbol-to-name" | "name-to-symbol" | "properties";
type Rating = "again" | "hard" | "good" | "easy";

interface DeckOption {
  id: string; // "all" | ElementCategory
  label: string;
  count: number;
}

interface PropSpec {
  key: string;
  label: string; // shown on front ("Atomic Number?")
  render: (e: ChemElement) => string; // shown on back ("11")
}

const MODE_OPTIONS: { id: StudyMode; label: string; hint: string }[] = [
  { id: "symbol-to-name", label: "Symbol → Name", hint: "See the symbol, recall the element name." },
  { id: "name-to-symbol", label: "Name → Symbol", hint: "See the name, recall the chemical symbol." },
  { id: "properties", label: "Properties", hint: "See the name, recall a random key property." },
];

/** Self-assessment buttons — colour-mapped per task brief. */
const RATING_BUTTONS: {
  id: Rating;
  label: string;
  key: string;
  icon: typeof Check;
  className: string;
  box: number;
}[] = [
  {
    id: "again",
    label: "Again",
    key: "1",
    icon: X,
    className:
      "border-rose-500/50 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25 hover:border-rose-500/70",
    box: 0,
  },
  {
    id: "hard",
    label: "Hard",
    key: "2",
    icon: Brain,
    className:
      "border-amber-500/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 hover:border-amber-500/70",
    box: 1,
  },
  {
    id: "good",
    label: "Good",
    key: "3",
    icon: Check,
    className:
      "border-emerald-500/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25 hover:border-emerald-500/70",
    box: 2,
  },
  {
    id: "easy",
    label: "Easy",
    key: "4",
    icon: Sparkles,
    className:
      "border-sky-500/50 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25 hover:border-sky-500/70",
    box: 3,
  },
];

/** Property pool for "properties" mode — 21 property types × 118 elements = 2478
 *  property cards + 118 symbol-to-name + 118 name-to-symbol = 2714 total flashcards. */
const PROPERTY_POOL: PropSpec[] = [
  { key: "atomic-number", label: "Atomic Number", render: (e) => `${e.z}` },
  { key: "valence", label: "Valence Electrons", render: (e) => `${valenceElectrons(e)}` },
  { key: "category", label: "Category", render: (e) => CATEGORY_LABELS[e.category] },
  { key: "state", label: "State at Room Temp", render: (e) => e.state.charAt(0).toUpperCase() + e.state.slice(1) },
  { key: "period", label: "Period", render: (e) => `${e.period}` },
  { key: "group", label: "Group", render: (e) => `${e.group || "f-block"}` },
  { key: "electronegativity", label: "Electronegativity", render: (e) => (e.electronegativity != null ? `${e.electronegativity}` : "N/A") },
  { key: "oxidation", label: "Common Oxidation States", render: (e) => e.oxidationStates ?? "—" },
  { key: "atomic-mass", label: "Atomic Mass (u)", render: (e) => `${e.mass}` },
  { key: "shells", label: "Electron Shells", render: (e) => e.shells.join(" · ") },
  { key: "num-shells", label: "Number of Shells", render: (e) => `${e.shells.length}` },
  { key: "neutrons", label: "Neutrons (most common)", render: (e) => `${Math.round(e.mass) - e.z}` },
  { key: "melting-point", label: "Melting Point (K)", render: (e) => (e.meltingPoint != null ? `${e.meltingPoint} K` : "Unknown") },
  { key: "boiling-point", label: "Boiling Point (K)", render: (e) => (e.boilingPoint != null ? `${e.boilingPoint} K` : "Unknown") },
  { key: "density", label: "Density", render: (e) => (e.density != null ? `${e.density}` : "Unknown") },
  { key: "electron-config", label: "Electron Configuration", render: (e) => e.electronConfig ?? "—" },
  { key: "common-isotope", label: "Common Isotope", render: (e) => e.commonIsotope ?? "—" },
  { key: "crystal-structure", label: "Crystal Structure", render: (e) => e.crystalStructure ?? "unknown" },
  { key: "discovered", label: "Discovered", render: (e) => e.discovered },
  { key: "summary", label: "Summary", render: (e) => e.summary },
  { key: "uses", label: "Real-life Uses", render: (e) => e.uses },
];

const XP_PER_CARD = 8;
const ATOMS_PER_CARD = 2;

/* ---------- small helpers ---------- */

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Convert "#RRGGBB" (or "#RGB") to an rgba() string with the given alpha. */
function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return hex;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Perceived luminance check so text stays readable on a CPK colour. */
function isLightColor(hex: string): boolean {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return false;
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luminance > 0.6;
}

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}m ${rem}s`;
}

/** Remove hover:/focus: state variants from a Tailwind class string so a
 *  button's colour tokens can be reused on non-interactive surfaces. */
function stripStateVariants(cls: string): string {
  return cls
    .split(/\s+/)
    .filter((c) => !c.startsWith("hover:") && !c.startsWith("focus:"))
    .join(" ");
}

/* ============================================================
 * Flashcards — main export
 * ========================================================== */

export function Flashcards() {
  const { unlockedElements, addXp, grantAtoms } = useGame();
  const { locale } = useI18n();

  const [phase, setPhase] = useState<Phase>("setup");
  const [deckId, setDeckId] = useState<string>("all");
  const [mode, setMode] = useState<StudyMode>("symbol-to-name");

  // Built when a session starts:
  const [cards, setCards] = useState<ChemElement[]>([]);
  const [propAssignments, setPropAssignments] = useState<PropSpec[]>([]);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Per-card Leitner boxes keyed by z, plus rating log for accuracy.
  const [boxes, setBoxes] = useState<Record<number, number>>({});
  const [ratings, setRatings] = useState<Rating[]>([]);

  // Session timing & reward guard.
  const startTimeRef = useRef<number | null>(null);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const rewardedRef = useRef(false);

  /* ---------- deck options (recomputed when unlocked changes) ---------- */
  const unlockedSet = useMemo(() => new Set(unlockedElements), [unlockedElements]);
  const unlockedEls = useMemo(
    () => ELEMENTS.filter((e) => unlockedSet.has(e.z)),
    [unlockedSet]
  );

  const deckOptions: DeckOption[] = useMemo(() => {
    const catCounts = new Map<ElementCategory, number>();
    for (const e of unlockedEls) {
      catCounts.set(e.category, (catCounts.get(e.category) ?? 0) + 1);
    }
    const opts: DeckOption[] = [
      { id: "all", label: "All unlocked elements", count: unlockedEls.length },
    ];
    // Stable category order: in periodic-table groupings.
    const catOrder: ElementCategory[] = [
      "alkali",
      "alkaline",
      "transition",
      "post",
      "metalloid",
      "nonmetal",
      "halogen",
      "noble",
      "lanthanide",
      "actinide",
      "unknown",
    ];
    for (const c of catOrder) {
      const n = catCounts.get(c);
      if (n) opts.push({ id: c, label: CATEGORY_LABELS[c], count: n });
    }
    return opts;
  }, [unlockedEls]);

  /* ---------- build a deck & start studying ---------- */
  const startStudying = useCallback(() => {
    const pool =
      deckId === "all" ? unlockedEls : unlockedEls.filter((e) => e.category === deckId);
    if (pool.length === 0) {
      toast("No elements in this deck yet — unlock more first!");
      return;
    }
    const shuffled = shuffle(pool);
    // Randomised per-card property so the same deck played twice doesn't
    // ask the same property for the same element.
    const props = shuffled.map(
      () => PROPERTY_POOL[Math.floor(Math.random() * PROPERTY_POOL.length)]
    );
    setCards(shuffled);
    setPropAssignments(props);
    setIdx(0);
    setFlipped(false);
    setBoxes({});
    setRatings([]);
    setSessionSeconds(0);
    startTimeRef.current = Date.now();
    rewardedRef.current = false;
    setPhase("study");
  }, [deckId, unlockedEls]);

  /* ---------- rate current card & advance ---------- */
  const rateCard = useCallback(
    (rating: Rating) => {
      if (phase !== "study") return;
      const card = cards[idx];
      if (!card) return;

      const box = RATING_BUTTONS.find((r) => r.id === rating)?.box ?? 0;
      setBoxes((prev) => ({ ...prev, [card.z]: box }));
      setRatings((prev) => [...prev, rating]);

      const nextIdx = idx + 1;
      if (nextIdx >= cards.length) {
        // End of deck — compute session time & fire rewards once.
        const elapsed = startTimeRef.current
          ? (Date.now() - startTimeRef.current) / 1000
          : 0;
        setSessionSeconds(elapsed);
        if (!rewardedRef.current) {
          rewardedRef.current = true;
          const studied = cards.length;
          const xp = studied * XP_PER_CARD;
          const atoms = studied * ATOMS_PER_CARD;
          addXp(xp);
          grantAtoms(atoms);
          const goodEasy = [...ratings, rating].filter(
            (r) => r === "good" || r === "easy"
          ).length;
          const acc = studied > 0 ? Math.round((goodEasy / studied) * 100) : 0;
          toast.success(`Study session complete!`, {
            description: `+${xp} XP · +${atoms} Atoms · ${acc}% recall · ${formatDuration(elapsed)}`,
            icon: <Brain className="h-4 w-4" />,
          });
        }
        setPhase("summary");
        return;
      }

      // Advance to next card, un-flipped.
      setIdx(nextIdx);
      setFlipped(false);
    },
    [phase, cards, idx, ratings, addXp, grantAtoms]
  );

  const flipCard = useCallback(() => {
    if (phase !== "study") return;
    setFlipped((f) => !f);
  }, [phase]);

  /* ---------- keyboard support ---------- */
  useEffect(() => {
    if (phase !== "study") return;
    const handler = (e: KeyboardEvent) => {
      // Ignore when user is typing in an input/textarea.
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;

      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (!flipped) setFlipped(true);
        return;
      }
      if (flipped) {
        if (e.key === "1") {
          e.preventDefault();
          rateCard("again");
        } else if (e.key === "2") {
          e.preventDefault();
          rateCard("hard");
        } else if (e.key === "3") {
          e.preventDefault();
          rateCard("good");
        } else if (e.key === "4") {
          e.preventDefault();
          rateCard("easy");
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          // "Good" is the default "next" rating.
          rateCard("good");
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [phase, flipped, rateCard]);

  /* ---------- render ---------- */
  if (phase === "setup") {
    return (
      <SetupScreen
        deckOptions={deckOptions}
        deckId={deckId}
        setDeckId={setDeckId}
        mode={mode}
        setMode={setMode}
        onStart={startStudying}
      />
    );
  }

  if (phase === "summary") {
    return (
      <SummaryScreen
        cards={cards}
        ratings={ratings}
        boxes={boxes}
        sessionSeconds={sessionSeconds}
        onRestart={() => setPhase("setup")}
      />
    );
  }

  // phase === "study"
  const current = cards[idx];
  const propSpec = mode === "properties" ? propAssignments[idx] : null;
  const progressPct = cards.length
    ? Math.round((idx / cards.length) * 100)
    : 0;

  return (
    <div className="space-y-5">
      {/* Progress header */}
      <Card className="border-border/60 bg-card/60 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold leading-tight">
                Card{" "}
                <span className="tabular-nums">{idx + 1}</span>
                <span className="text-muted-foreground"> of </span>
                <span className="tabular-nums">{cards.length}</span>
              </div>
              <div className="text-[11px] text-muted-foreground">
                {MODE_OPTIONS.find((m) => m.id === mode)?.label}
              </div>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setPhase("setup")}
            className="text-muted-foreground hover:text-foreground"
          >
            <Undo2 className="h-4 w-4" /> Exit
          </Button>
        </div>
        <Progress value={progressPct} className="mt-3 h-1.5" />
      </Card>

      {/* The flippable card */}
      <div className="flex flex-col items-center">
        
          <div
            key={current?.z ?? idx}
            className="w-full max-w-md"
          >
            <StudyCard
              element={current}
              mode={mode}
              propSpec={propSpec}
              flipped={flipped}
              onFlip={flipCard}
              locale={locale}
            />
          </div>
        

        {/* Flip / rating controls */}
        <div className="mt-5 w-full max-w-md">
          
            {!flipped ? (
              <div
                key="flip"
                className="flex flex-col items-center gap-3"
              >
                <Button size="lg" onClick={flipCard} className="w-full sm:w-auto">
                  <RotateCcw className="h-4 w-4" /> Flip card
                </Button>
                <KeyboardHint text="Space · Enter to flip" />
              </div>
            ) : (
              <div
                key="rate"
                className="flex flex-col gap-3"
              >
                <div className="text-center text-xs text-muted-foreground">
                  How well did you recall it?
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {RATING_BUTTONS.map((b) => {
                    const Icon = b.icon;
                    return (
                      <button
                        key={b.id}
                        onClick={() => rateCard(b.id)}
                        className={cn(
                          "flex flex-col items-center gap-1 rounded-xl border px-2 py-3 text-sm font-semibold transition-colors",
                          b.className
                        )}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{b.label}</span>
                        <span className="text-[10px] opacity-70">[{b.key}]</span>
                      </button>
                    );
                  })}
                </div>
                <KeyboardHint text="1-4 rate · → next" />
              </div>
            )}
          
        </div>
      </div>
    </div>
  );
}

/* ============================================================
 * Setup screen — deck builder + mode selector
 * ========================================================== */

function SetupScreen({
  deckOptions,
  deckId,
  setDeckId,
  mode,
  setMode,
  onStart,
}: {
  deckOptions: DeckOption[];
  deckId: string;
  setDeckId: (id: string) => void;
  mode: StudyMode;
  setMode: (m: StudyMode) => void;
  onStart: () => void;
}) {
  const totalUnlocked = deckOptions[0]?.count ?? 0;

  return (
    <div className="space-y-6">
      {/* Hero */}
      <Card className="relative overflow-hidden border-border/60 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 p-6 sm:p-10">
        <div className="pointer-events-none absolute inset-0 opacity-40">
          <div className="absolute -top-20 -left-20 h-72 w-72 rounded-full bg-primary/30 blur-3xl" />
          <div className="absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-amber-400/20 blur-3xl" />
          <div className="absolute top-1/3 left-1/2 h-60 w-60 rounded-full bg-sky-500/20 blur-3xl" />
        </div>
        <div className="relative z-10">
          <Badge
            variant="outline"
            className="mb-4 gap-1.5 border-primary/40 bg-primary/10 text-primary"
          >
            <Layers className="h-3 w-3" /> Study Mode · Spaced Repetition
          </Badge>
          <h2 className="text-3xl font-black tracking-tight sm:text-4xl md:text-5xl">
            Flashcards
          </h2>
          <p className="mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
            Drill element{" "}
            <span className="font-semibold text-primary">symbols</span>,{" "}
            <span className="font-semibold text-amber-300">names</span>, and{" "}
            <span className="font-semibold text-sky-300">key properties</span>{" "}
            with a Leitner-style self-assessment. Rate how well you recalled each
            card — Again, Hard, Good, or Easy — and progress through the deck.
            Earn <span className="font-semibold text-primary">+8 XP</span> and{" "}
            <span className="font-semibold text-amber-300">+2 Atoms</span> per
            card studied.
          </p>
          <div className="mt-5 flex flex-wrap gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-background/40 px-2.5 py-1">
              <Brain className="h-3.5 w-3.5 text-primary" /> Leitner boxes
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-background/40 px-2.5 py-1">
              <Keyboard className="h-3.5 w-3.5 text-amber-300" /> Keyboard ready
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-background/40 px-2.5 py-1">
              <Sparkles className="h-3.5 w-3.5 text-sky-300" /> {totalUnlocked}{" "}
              elements unlocked
            </span>
          </div>
        </div>
      </Card>

      {/* Deck selector */}
      <Card className="border-border/60 bg-card/60 p-5 sm:p-6">
        <h3 className="mb-3 flex items-center gap-2 font-bold">
          <Layers className="h-5 w-5 text-primary" /> Choose a deck
        </h3>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {deckOptions.map((d) => {
            const active = deckId === d.id;
            const disabled = d.count === 0;
            return (
              <button
                key={d.id}
                disabled={disabled}
                onClick={() => setDeckId(d.id)}
                className={cn(
                  "flex items-center justify-between rounded-xl border p-3 text-left transition-all",
                  active
                    ? "border-primary/60 bg-primary/10"
                    : "border-border/50 bg-background/30 hover:border-border",
                  disabled && "cursor-not-allowed opacity-50"
                )}
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">{d.label}</div>
                  <div className="text-[11px] text-muted-foreground">
                    {d.count} element{d.count === 1 ? "" : "s"}
                  </div>
                </div>
                {active && (
                  <Check className="h-4 w-4 shrink-0 text-primary" />
                )}
              </button>
            );
          })}
        </div>
        {totalUnlocked === 0 && (
          <p className="mt-3 text-xs text-amber-300">
            You haven&apos;t unlocked any elements yet — head to the Periodic
            Table to discover some!
          </p>
        )}
      </Card>

      {/* Mode selector */}
      <Card className="border-border/60 bg-card/60 p-5 sm:p-6">
        <h3 className="mb-3 flex items-center gap-2 font-bold">
          <Brain className="h-5 w-5 text-amber-400" /> Choose a study mode
        </h3>
        <div className="grid gap-2 sm:grid-cols-3">
          {MODE_OPTIONS.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={cn(
                  "rounded-xl border p-4 text-left transition-all",
                  active
                    ? "border-amber-500/60 bg-amber-500/10"
                    : "border-border/50 bg-background/30 hover:border-border"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">{m.label}</span>
                  {active && <Check className="h-4 w-4 text-amber-300" />}
                </div>
                <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                  {m.hint}
                </p>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Start */}
      <div className="flex justify-center">
        <Button
          size="lg"
          onClick={onStart}
          disabled={totalUnlocked === 0}
          className="group w-full sm:w-auto"
        >
          <Play className="h-4 w-4" /> Start studying
          <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Button>
      </div>
    </div>
  );
}

/* ============================================================
 * Study card — 3D flippable, front + back
 * ========================================================== */

function StudyCard({
  element,
  mode,
  propSpec,
  flipped,
  onFlip,
  locale,
}: {
  element: ChemElement | undefined;
  mode: StudyMode;
  propSpec: PropSpec | null;
  flipped: boolean;
  onFlip: () => void;
  locale: ReturnType<typeof useI18n>["locale"];
}) {
  if (!element) {
    return (
      <div className="flex min-h-[20rem] items-center justify-center rounded-2xl border border-border/60 bg-card/60 p-6 text-muted-foreground">
        No cards in this deck.
      </div>
    );
  }

  const name = getElementName(element.z, locale);
  const summary = getElementSummary(element.z, locale);
  const cpk = element.color;
  const symbolText = isLightColor(cpk) ? "text-slate-900" : "text-white";

  return (
    <div className="[perspective:1400px]">
      <div
        onClick={onFlip}
        role="button"
        tabIndex={0}
        aria-label={`Flashcard for ${name}. Click to ${flipped ? "hide" : "reveal"} the answer.`}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onFlip();
          }
        }}
        style={{ transformStyle: "preserve-3d" }}
        className="relative h-[22rem] min-h-[20rem] w-full cursor-pointer select-none"
      >
        {/* ---- FRONT ---- */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl border bg-card/60 p-6 text-center [backface-visibility:hidden]"
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            borderColor: withAlpha(cpk, 0.5),
            boxShadow: `0 0 0 1px ${withAlpha(cpk, 0.15)}, 0 18px 40px -20px ${withAlpha(cpk, 0.45)}`,
          }}
        >
          {/* subtle CPK glow */}
          <div
            className="pointer-events-none absolute inset-0 rounded-2xl opacity-30"
            style={{
              background: `radial-gradient(circle at 50% 30%, ${withAlpha(cpk, 0.35)} 0%, transparent 60%)`,
            }}
          />
          <div className="relative z-10 flex w-full flex-col items-center">
            {/* Atomic number badge */}
            <Badge
              variant="outline"
              className="mb-4 gap-1 border-border/60 bg-background/40 text-muted-foreground tabular-nums"
            >
              Z = {element.z}
            </Badge>

            {/* Front content depends on mode */}
            {mode === "symbol-to-name" && (
              <FrontSymbol element={element} cpk={cpk} symbolText={symbolText} />
            )}
            {mode === "name-to-symbol" && (
              <FrontName name={name} category={element.category} />
            )}
            {mode === "properties" && propSpec && (
              <FrontProperty name={name} propSpec={propSpec} category={element.category} />
            )}

            <div className="mt-6 text-[11px] text-muted-foreground">
              Tap card or press{" "}
              <kbd className="rounded border border-border/60 bg-background/60 px-1 py-0.5 text-[10px]">
                Space
              </kbd>{" "}
              to reveal
            </div>
          </div>
        </div>

        {/* ---- BACK ---- */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl border bg-card/70 p-6 text-center [backface-visibility:hidden]"
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transform: "rotateY(180deg)",
            borderColor: withAlpha(cpk, 0.6),
            boxShadow: `0 0 0 1px ${withAlpha(cpk, 0.2)}, 0 18px 40px -18px ${withAlpha(cpk, 0.55)}`,
          }}
        >
          <div
            className="pointer-events-none absolute inset-0 rounded-2xl opacity-25"
            style={{
              background: `radial-gradient(circle at 50% 25%, ${withAlpha(cpk, 0.45)} 0%, transparent 65%)`,
            }}
          />
          <div className="relative z-10 flex w-full flex-col items-center">
            {/* Mode-specific answer */}
            {mode === "symbol-to-name" && (
              <BackFromSymbol
                element={element}
                name={name}
                summary={summary}
                cpk={cpk}
                symbolText={symbolText}
              />
            )}
            {mode === "name-to-symbol" && (
              <BackFromName
                element={element}
                name={name}
                summary={summary}
                cpk={cpk}
                symbolText={symbolText}
              />
            )}
            {mode === "properties" && propSpec && (
              <BackFromProperty
                element={element}
                name={name}
                propSpec={propSpec}
                cpk={cpk}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Front face variants ---------- */

function FrontSymbol({
  element,
  cpk,
  symbolText,
}: {
  element: ChemElement;
  cpk: string;
  symbolText: string;
}) {
  return (
    <>
      <div
        className="flex h-28 w-28 items-center justify-center rounded-2xl border text-5xl font-black"
        style={{
          backgroundColor: withAlpha(cpk, 0.85),
          borderColor: withAlpha(cpk, 1),
        }}
      >
        <span className={symbolText}>{element.symbol}</span>
      </div>
      <div className="mt-4 text-sm font-medium text-muted-foreground">
        What&apos;s the element name?
      </div>
      <div className="mt-1 text-[11px] text-muted-foreground/80">
        {CATEGORY_LABELS[element.category]}
      </div>
    </>
  );
}

function FrontName({
  name,
  category,
}: {
  name: string;
  category: ElementCategory;
}) {
  return (
    <>
      <div className="px-2 text-4xl font-black leading-tight sm:text-5xl">
        {name}
      </div>
      <div className="mt-3 text-sm font-medium text-muted-foreground">
        What&apos;s the chemical symbol?
      </div>
      <div className="mt-1 text-[11px] text-muted-foreground/80">
        {CATEGORY_LABELS[category]}
      </div>
    </>
  );
}

function FrontProperty({
  name,
  propSpec,
  category,
}: {
  name: string;
  propSpec: PropSpec;
  category: ElementCategory;
}) {
  return (
    <>
      <div className="px-2 text-4xl font-black leading-tight sm:text-5xl">
        {name}
      </div>
      <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
        <Brain className="h-3.5 w-3.5" /> Recall: {propSpec.label}
      </div>
      <div className="mt-2 text-[11px] text-muted-foreground/80">
        {CATEGORY_LABELS[category]}
      </div>
    </>
  );
}

/* ---------- Back face variants ---------- */

function BackFromSymbol({
  element,
  name,
  summary,
  cpk,
  symbolText,
}: {
  element: ChemElement;
  name: string;
  summary: string;
  cpk: string;
  symbolText: string;
}) {
  return (
    <>
      <div className="flex items-center gap-3">
        <div
          className="flex h-14 w-14 items-center justify-center rounded-xl border text-2xl font-black"
          style={{
            backgroundColor: withAlpha(cpk, 0.85),
            borderColor: withAlpha(cpk, 1),
          }}
        >
          <span className={symbolText}>{element.symbol}</span>
        </div>
        <div className="text-left">
          <div className="text-3xl font-black leading-tight sm:text-4xl">
            {name}
          </div>
          <div className="text-xs text-muted-foreground">
            Atomic Number {element.z}
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <span
          className="inline-block h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: cpk }}
          aria-hidden
        />
        <span className="text-xs text-muted-foreground">
          {CATEGORY_LABELS[element.category]} · {element.mass} u
        </span>
      </div>
      {summary && (
        <p className="mt-3 max-w-xs text-xs leading-relaxed text-muted-foreground">
          {summary}
        </p>
      )}
    </>
  );
}

function BackFromName({
  element,
  name,
  summary,
  cpk,
  symbolText,
}: {
  element: ChemElement;
  name: string;
  summary: string;
  cpk: string;
  symbolText: string;
}) {
  return (
    <>
      <div
        className="flex h-32 w-32 items-center justify-center rounded-2xl border text-6xl font-black"
        style={{
          backgroundColor: withAlpha(cpk, 0.85),
          borderColor: withAlpha(cpk, 1),
        }}
      >
        <span className={symbolText}>{element.symbol}</span>
      </div>
      <div className="mt-3 text-lg font-bold">{name}</div>
      <div className="mt-1 flex items-center gap-2">
        <span
          className="inline-block h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: cpk }}
          aria-hidden
        />
        <span className="text-xs text-muted-foreground">
          Z = {element.z} · {CATEGORY_LABELS[element.category]} · {element.mass} u
        </span>
      </div>
      {summary && (
        <p className="mt-2 max-w-xs text-xs leading-relaxed text-muted-foreground">
          {summary}
        </p>
      )}
    </>
  );
}

function BackFromProperty({
  element,
  name,
  propSpec,
  cpk,
}: {
  element: ChemElement;
  name: string;
  propSpec: PropSpec;
  cpk: string;
}) {
  const value = propSpec.render(element);
  return (
    <>
      <div className="text-xs font-semibold uppercase tracking-wide text-amber-300">
        {propSpec.label}
      </div>
      <div className="mt-1 text-4xl font-black leading-tight sm:text-5xl">
        {value}
      </div>
      <div className="mt-3 flex items-center gap-2">
        <span
          className="inline-block h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: cpk }}
          aria-hidden
        />
        <span className="text-xs text-muted-foreground">
          {name} ({element.symbol}) · Z = {element.z}
        </span>
      </div>
      <div className="mt-1 text-[11px] text-muted-foreground/80">
        {CATEGORY_LABELS[element.category]}
      </div>
    </>
  );
}

/* ============================================================
 * Summary screen
 * ========================================================== */

function SummaryScreen({
  cards,
  ratings,
  boxes,
  sessionSeconds,
  onRestart,
}: {
  cards: ChemElement[];
  ratings: Rating[];
  boxes: Record<number, number>;
  sessionSeconds: number;
  onRestart: () => void;
}) {
  const { locale } = useI18n();
  const studied = cards.length;
  const goodEasy = ratings.filter((r) => r === "good" || r === "easy").length;
  const accuracy = studied > 0 ? Math.round((goodEasy / studied) * 100) : 0;
  const xpEarned = studied * XP_PER_CARD;
  const atomsEarned = studied * ATOMS_PER_CARD;

  // Distribution of final boxes.
  const boxCounts = [0, 0, 0, 0];
  for (const z of Object.keys(boxes)) {
    const b = boxes[Number(z)];
    if (b >= 0 && b <= 3) boxCounts[b]++;
  }

  return (
    <div className="space-y-6">
      {/* Hero */}
      <Card className="relative overflow-hidden border-border/60 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 p-6 sm:p-10">
        <div className="pointer-events-none absolute inset-0 opacity-40">
          <div className="absolute -top-20 left-1/4 h-64 w-64 rounded-full bg-primary/30 blur-3xl" />
          <div className="absolute -bottom-24 right-1/4 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" />
        </div>
        <div className="relative z-10 text-center">
          <div
            className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-primary/40 bg-primary/15 text-primary"
          >
            <Trophy className="h-10 w-10" />
          </div>
          <Badge
            variant="outline"
            className="mb-3 gap-1.5 border-primary/40 bg-primary/10 text-primary"
          >
            <Sparkles className="h-3 w-3" /> Session complete
          </Badge>
          <h2 className="text-3xl font-black tracking-tight sm:text-4xl md:text-5xl">
            Nice work, alchemist!
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
            You studied{" "}
            <span className="font-semibold text-primary">{studied}</span>{" "}
            card{studied === 1 ? "" : "s"} with{" "}
            <span className="font-semibold text-amber-300">{accuracy}%</span>{" "}
            recall. Keep it up — spaced repetition compounds over time.
          </p>
        </div>
      </Card>

      {/* Stats grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryStat
          icon={Layers}
          label="Cards studied"
          value={`${studied}`}
          tone="text-primary"
        />
        <SummaryStat
          icon={Check}
          label="Recall accuracy"
          value={`${accuracy}%`}
          tone="text-emerald-300"
          sub={`${goodEasy} Good + Easy`}
        />
        <SummaryStat
          icon={Clock}
          label="Time spent"
          value={formatDuration(sessionSeconds)}
          tone="text-amber-300"
        />
        <SummaryStat
          icon={Zap}
          label="XP earned"
          value={`+${xpEarned}`}
          tone="text-sky-300"
          sub={`+${atomsEarned} Atoms`}
        />
      </div>

      {/* Box distribution */}
      <Card className="border-border/60 bg-card/60 p-5 sm:p-6">
        <h3 className="mb-3 flex items-center gap-2 font-bold">
          <Brain className="h-5 w-5 text-amber-400" /> Leitner box distribution
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {RATING_BUTTONS.map((b, i) => {
            const Icon = b.icon;
            const count = boxCounts[i];
            const pct = studied > 0 ? Math.round((count / studied) * 100) : 0;
            return (
              <div
                key={b.id}
                className={cn(
                  "rounded-xl border p-3",
                  stripStateVariants(b.className)
                )}
              >
                <div className="flex items-center justify-between">
                  <Icon className="h-4 w-4" />
                  <span className="text-lg font-black tabular-nums">{count}</span>
                </div>
                <div className="mt-1 text-xs font-semibold">{b.label}</div>
                <div className="text-[10px] opacity-70">Box {b.box} · {pct}%</div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Card-by-card recap */}
      <Card className="border-border/60 bg-card/60 p-5 sm:p-6">
        <h3 className="mb-3 flex items-center gap-2 font-bold">
          <Layers className="h-5 w-5 text-primary" /> Card recap
        </h3>
        <div className="max-h-72 space-y-1.5 overflow-y-auto cv-scroll pr-1">
          {cards.map((c, i) => {
            const r = ratings[i];
            const button = RATING_BUTTONS.find((b) => b.id === r);
            return (
              <div
                key={c.z}
                className="flex items-center gap-3 rounded-lg border border-border/40 bg-background/30 p-2"
              >
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-xs font-bold"
                  style={{ backgroundColor: withAlpha(c.color, 0.85) }}
                >
                  <span className={isLightColor(c.color) ? "text-slate-900" : "text-white"}>
                    {c.symbol}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">
                    {getElementName(c.z, locale)}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Z = {c.z} · {CATEGORY_LABELS[c.category]}
                  </div>
                </div>
                {button && (
                  <Badge
                    variant="outline"
                    className={cn(
                      "shrink-0 gap-1 border-transparent text-[10px]",
                      stripStateVariants(button.className)
                    )}
                  >
                    <button.icon className="h-3 w-3" /> {button.label}
                  </Badge>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Actions */}
      <div className="flex flex-wrap justify-center gap-3">
        <Button size="lg" onClick={onRestart} className="group">
          <RotateCcw className="h-4 w-4" /> Study again
          <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Button>
      </div>
    </div>
  );
}

function SummaryStat({
  icon: Icon,
  label,
  value,
  sub,
  tone,
}: {
  icon: typeof Trophy;
  label: string;
  value: string;
  sub?: string;
  tone: string;
}) {
  return (
    <Card className="border-border/60 bg-card/60 p-4">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon className={cn("h-4 w-4", tone)} />
        <span className="text-[11px]">{label}</span>
      </div>
      <div className="mt-1 text-2xl font-black tabular-nums">{value}</div>
      {sub && <div className="text-[10px] text-muted-foreground">{sub}</div>}
    </Card>
  );
}

/* ---------- keyboard hint pill ---------- */

function KeyboardHint({ text }: { text: string }) {
  return (
    <div className="inline-flex items-center gap-1.5 rounded-full border border-border/40 bg-background/30 px-2.5 py-1 text-[10px] text-muted-foreground">
      <Keyboard className="h-3 w-3" /> {text}
    </div>
  );
}
