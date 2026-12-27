"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowRight,
  ArrowUpDown,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Droplets,
  FlaskConical,
  GripVertical,
  Lightbulb,
  Play,
  Repeat,
  RotateCcw,
  ShieldCheck,
  Trophy,
  XCircle,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

/* =========================================================================
   Electrochemical Series Game — three tabs:
   1. Rank 10 metals by reactivity (dnd-kit sortable + arrow buttons).
   2. Displacement predictor (10 curated YES/NO cases with equations).
   3. E° reference table (14 electrodes, gradient scale, how-to-read).
   All randomness runs in handlers/effects only, never during render
   (hydration-safe). XP: 25 for a perfect ranking (once per completion),
   10 per correct prediction (once per question).
   ========================================================================= */

type MetalSymbol = "K" | "Na" | "Ca" | "Mg" | "Al" | "Zn" | "Fe" | "Pb" | "H" | "Cu" | "Ag";

/** Correct answer: top → bottom by decreasing reactivity (activity series, H as reference). */
const TARGET_ORDER: readonly MetalSymbol[] = ["K", "Na", "Ca", "Mg", "Al", "Zn", "Fe", "Pb", "H", "Cu"];

/** Standard reduction potentials E° in volts (25 °C, 1 M, 1 atm) — verified values. */
const E0: Record<MetalSymbol, number> = {
  K: -2.93,
  Na: -2.71,
  Ca: -2.87,
  Mg: -2.37,
  Al: -1.66,
  Zn: -0.76,
  Fe: -0.44,
  Pb: -0.13,
  H: 0.0,
  Cu: 0.34,
  Ag: 0.8,
};

const RANK_XP = 25;
const XP_PER_CORRECT = 10;

/** Range of the E° scale, used for the colour gradient (reactive red → noble violet). */
const E0_MIN = -3.04;
const E0_MAX = 1.5;

interface Electrode {
  couple: string;
  e0: number;
}

/** Standard reduction potentials for the reference tab (sorted before render). */
const ELECTRODES: Electrode[] = [
  { couple: "Li⁺/Li", e0: -3.04 },
  { couple: "K⁺/K", e0: -2.93 },
  { couple: "Ca²⁺/Ca", e0: -2.87 },
  { couple: "Na⁺/Na", e0: -2.71 },
  { couple: "Mg²⁺/Mg", e0: -2.37 },
  { couple: "Al³⁺/Al", e0: -1.66 },
  { couple: "Zn²⁺/Zn", e0: -0.76 },
  { couple: "Fe²⁺/Fe", e0: -0.44 },
  { couple: "Pb²⁺/Pb", e0: -0.13 },
  { couple: "H⁺/H₂", e0: 0.0 },
  { couple: "Cu²⁺/Cu", e0: 0.34 },
  { couple: "Ag⁺/Ag", e0: 0.80 },
  { couple: "Hg²⁺/Hg", e0: 0.85 },
  { couple: "Au³⁺/Au", e0: 1.50 },
];

const SORTED_ELECTRODES: Electrode[] = [...ELECTRODES].sort((a, b) => a.e0 - b.e0);

interface DisplacementQ {
  id: string;
  /** metal strip that is dipped in */
  x: MetalSymbol;
  /** metal whose salt solution is used */
  y: MetalSymbol;
  salt: string;
  /** true → displacement happens */
  answer: boolean;
  /** balanced equation for YES cases */
  equation: string | null;
  whyKey: string;
}

const DISPLACEMENT_QS: DisplacementQ[] = [
  { id: "zn-cuso4", x: "Zn", y: "Cu", salt: "CuSO₄", answer: true, equation: "Zn + CuSO₄ → ZnSO₄ + Cu", whyKey: "ec.q.zn-cuso4.why" },
  { id: "cu-znso4", x: "Cu", y: "Zn", salt: "ZnSO₄", answer: false, equation: null, whyKey: "ec.q.cu-znso4.why" },
  { id: "ag-cuso4", x: "Ag", y: "Cu", salt: "CuSO₄", answer: false, equation: null, whyKey: "ec.q.ag-cuso4.why" },
  { id: "mg-feso4", x: "Mg", y: "Fe", salt: "FeSO₄", answer: true, equation: "Mg + FeSO₄ → MgSO₄ + Fe", whyKey: "ec.q.mg-feso4.why" },
  { id: "fe-mgso4", x: "Fe", y: "Mg", salt: "MgSO₄", answer: false, equation: null, whyKey: "ec.q.fe-mgso4.why" },
  { id: "zn-feso4", x: "Zn", y: "Fe", salt: "FeSO₄", answer: true, equation: "Zn + FeSO₄ → ZnSO₄ + Fe", whyKey: "ec.q.zn-feso4.why" },
  { id: "cu-agno3", x: "Cu", y: "Ag", salt: "AgNO₃", answer: true, equation: "Cu + 2AgNO₃ → Cu(NO₃)₂ + 2Ag", whyKey: "ec.q.cu-agno3.why" },
  { id: "pb-cuso4", x: "Pb", y: "Cu", salt: "CuSO₄", answer: true, equation: "Pb + CuSO₄ → PbSO₄ + Cu", whyKey: "ec.q.pb-cuso4.why" },
  { id: "mg-caso4", x: "Mg", y: "Ca", salt: "CaSO₄", answer: false, equation: null, whyKey: "ec.q.mg-caso4.why" },
  { id: "al-znso4", x: "Al", y: "Zn", salt: "ZnSO₄", answer: true, equation: "2Al + 3ZnSO₄ → Al₂(SO₄)₃ + 3Zn", whyKey: "ec.q.al-znso4.why" },
];

interface RefPoint {
  icon: LucideIcon;
  titleKey: string;
  descKey: string;
  tint: string;
}

const REF_POINTS: RefPoint[] = [
  {
    icon: Lightbulb,
    titleKey: "ec.ref.point.read.title",
    descKey: "ec.ref.point.read.desc",
    tint: "border-amber-400/40 bg-amber-500/10 text-amber-300",
  },
  {
    icon: Repeat,
    titleKey: "ec.ref.point.displace.title",
    descKey: "ec.ref.point.displace.desc",
    tint: "border-sky-400/40 bg-sky-500/10 text-sky-300",
  },
  {
    icon: Zap,
    titleKey: "ec.ref.point.electrodes.title",
    descKey: "ec.ref.point.electrodes.desc",
    tint: "border-violet-400/40 bg-violet-500/10 text-violet-300",
  },
  {
    icon: ShieldCheck,
    titleKey: "ec.ref.point.corrosion.title",
    descKey: "ec.ref.point.corrosion.desc",
    tint: "border-emerald-400/40 bg-emerald-500/10 text-emerald-300",
  },
  {
    icon: Droplets,
    titleKey: "ec.ref.point.hydrogen.title",
    descKey: "ec.ref.point.hydrogen.desc",
    tint: "border-cyan-400/40 bg-cyan-500/10 text-cyan-300",
  },
];

/* ─── Helpers ─────────────────────────────────────────────────────────────── */

function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Red (reactive / reducing) → green (mid) → violet (noble / oxidising). */
function e0Tone(v: number): { fg: string; bg: string } {
  const t = Math.min(1, Math.max(0, (v - E0_MIN) / (E0_MAX - E0_MIN)));
  const hue = Math.round(25 + t * 240);
  return { fg: `hsl(${hue} 85% 62%)`, bg: `hsl(${hue} 85% 62% / 0.14)` };
}

function formatE0(v: number): string {
  if (v === 0) return "0.00";
  return `${v > 0 ? "+" : ""}${v.toFixed(2)}`;
}

/* ─── Small shared UI atoms ───────────────────────────────────────────────── */

const TAB_BASE =
  "inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors";
const TAB_ON = "border-primary bg-primary/15 text-primary";
const TAB_OFF = "border-border/60 bg-card/50 text-muted-foreground hover:text-foreground";
const CHIP =
  "inline-flex min-h-[28px] items-center gap-1.5 rounded-full border border-border/60 bg-background/40 px-3 py-1 text-xs font-semibold";
const BTN_PRIMARY =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition-transform hover:scale-[1.02] disabled:pointer-events-none disabled:opacity-50";
const BTN_GHOST =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-border/60 bg-card/50 px-4 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground";

/* ─── Sortable rank row ───────────────────────────────────────────────────── */

type RowStatus = "idle" | "correct" | "wrong";

interface RankRowProps {
  id: MetalSymbol;
  index: number;
  status: RowStatus;
  /** show the E° chip (after a perfect ranking) */
  revealed: boolean;
  /** solved → drag disabled, arrows hidden */
  locked: boolean;
  onMove: (dir: 1 | -1) => void;
}

function RankRow({ id, index, status, revealed, locked, onMove }: RankRowProps) {
  const { t } = useI18n();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id, disabled: locked });
  const tone = e0Tone(E0[id]);

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-xl border p-2 sm:gap-3",
        isDragging
          ? "z-50 border-primary/60 bg-card shadow-xl"
          : status === "correct"
            ? "border-emerald-400/60 bg-emerald-500/10"
            : status === "wrong"
              ? "border-rose-400/60 bg-rose-500/10"
              : "border-border/60 bg-card/60"
      )}
    >
      <span className="w-6 shrink-0 text-center font-mono text-sm font-bold text-muted-foreground">
        {index + 1}
      </span>

      {locked ? (
        <span className="flex h-11 w-11 shrink-0 items-center justify-center">
          <CheckCircle2 className="h-5 w-5 text-emerald-400" />
        </span>
      ) : (
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...(listeners ?? {})}
          aria-label={t("ec.a11y.drag", { m: id })}
          className="flex h-11 w-11 shrink-0 touch-none cursor-grab items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-background/40 hover:text-foreground active:cursor-grabbing"
        >
          <GripVertical className="h-5 w-5" />
        </button>
      )}

      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500/25 to-violet-500/15 font-mono text-sm font-extrabold ring-1 ring-cyan-400/30">
        {id}
      </span>

      <div className="min-w-0 flex-1">
        {revealed && (
          <span
            className="inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-bold"
            style={{ color: tone.fg, backgroundColor: tone.bg }}
          >
            {formatE0(E0[id])} V
          </span>
        )}
      </div>

      {!locked && (
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            aria-label={t("ec.a11y.up", { m: id })}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-border/60 text-muted-foreground transition-colors hover:bg-background/40 hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronUp className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === TARGET_ORDER.length - 1}
            aria-label={t("ec.a11y.down", { m: id })}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-border/60 text-muted-foreground transition-colors hover:bg-background/40 hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronDown className="h-5 w-5" />
          </button>
        </div>
      )}

      {status !== "idle" && (
        <div
          className={cn(
            "flex w-full items-center gap-1.5 text-xs font-semibold",
            status === "correct" ? "text-emerald-300" : "text-rose-300"
          )}
        >
          {status === "correct" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <XCircle className="h-4 w-4 shrink-0" />
          )}
          {status === "correct"
            ? t("ec.rank.correctPos")
            : t("ec.rank.wrongPos", { n: TARGET_ORDER.indexOf(id) + 1 })}
        </div>
      )}
    </div>
  );
}

/* ─── Component ───────────────────────────────────────────────────────────── */

type Tab = "rank" | "predict" | "ref";
type PredictPhase = "idle" | "playing" | "summary";

export function ElectrochemicalSeriesGame() {
  const { t } = useI18n();
  const { addXp } = useGame();

  const [tab, setTab] = useState<Tab>("rank");

  // Tab 1 — ranking game
  const [order, setOrder] = useState<MetalSymbol[]>([]);
  const [checked, setChecked] = useState(false);
  const [solved, setSolved] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [rankXpGranted, setRankXpGranted] = useState(false);

  // Tab 2 — displacement predictor
  const [phase, setPhase] = useState<PredictPhase>("idle");
  const [questions, setQuestions] = useState<DisplacementQ[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  /** question ids that already granted XP — 10 XP per correct, once per question */
  const [xpQuestionIds, setXpQuestionIds] = useState<string[]>([]);

  // Hydration-safe: shuffle only after mount.
  useEffect(() => {
    setTimeout(() => setOrder(shuffle(TARGET_ORDER)), 0);
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  /* ── Ranking handlers ── */

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (solved || !over || active.id === over.id) return;
    setOrder((prev) => {
      const from = prev.indexOf(String(active.id) as MetalSymbol);
      const to = prev.indexOf(String(over.id) as MetalSymbol);
      if (from < 0 || to < 0) return prev;
      return arrayMove(prev, from, to);
    });
    setChecked(false);
  };

  const handleMove = (index: number, dir: 1 | -1) => {
    if (solved) return;
    const to = index + dir;
    if (to < 0 || to >= order.length) return;
    setOrder((prev) => arrayMove(prev, index, to));
    setChecked(false);
  };

  const handleCheck = () => {
    if (solved || order.length === 0) return;
    const correctCount = order.reduce(
      (acc, m, i) => (m === TARGET_ORDER[i] ? acc + 1 : acc),
      0
    );
    setChecked(true);
    setAttempts((a) => a + 1);
    if (correctCount === TARGET_ORDER.length) {
      setSolved(true);
      if (!rankXpGranted) {
        addXp(RANK_XP);
        setRankXpGranted(true);
        toast.success(t("ec.toast.rank.title"), { description: t("ec.toast.rank.desc") });
      }
    }
  };

  const handleReset = () => {
    setOrder(shuffle(TARGET_ORDER));
    setChecked(false);
    setSolved(false);
    setAttempts(0);
  };

  const rowStatus = (index: number): RowStatus => {
    if (!checked || solved) return "idle";
    return order[index] === TARGET_ORDER[index] ? "correct" : "wrong";
  };

  const correctCount = order.reduce(
    (acc, m, i) => (m === TARGET_ORDER[i] ? acc + 1 : acc),
    0
  );

  /* ── Predictor handlers ── */

  const startRound = () => {
    setQuestions(shuffle(DISPLACEMENT_QS));
    setQIdx(0);
    setPicked(null);
    setScore(0);
    setXpEarned(0);
    setPhase("playing");
  };

  const handlePick = (answer: boolean) => {
    if (picked !== null || phase !== "playing") return;
    const current = questions[qIdx];
    if (!current) return;
    setPicked(answer);
    if (answer === current.answer) {
      setScore((s) => s + 1);
      if (!xpQuestionIds.includes(current.id)) {
        addXp(XP_PER_CORRECT);
        setXpEarned((x) => x + XP_PER_CORRECT);
        setXpQuestionIds((ids) => [...ids, current.id]);
      }
    }
  };

  const handleNext = () => {
    if (qIdx >= questions.length - 1) {
      setPhase("summary");
      toast.success(t("ec.toast.predict.title"), {
        description: t("ec.toast.predict.desc", { n: score, total: questions.length, xp: xpEarned }),
      });
    } else {
      setQIdx((i) => i + 1);
      setPicked(null);
    }
  };

  /* ── Derived values ── */

  const q = questions[qIdx];
  const answered = phase === "playing" && picked !== null && q !== undefined;
  const isCorrect = q !== undefined && picked !== null && picked === q.answer;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/25 to-violet-500/10 ring-1 ring-cyan-400/40">
          <FlaskConical className="h-6 w-6 text-cyan-300" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight">{t("module.ec-series.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("module.ec-series.desc")}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("rank")}
          className={cn(TAB_BASE, tab === "rank" ? TAB_ON : TAB_OFF)}
        >
          <ArrowUpDown className="h-4 w-4" />
          {t("ec.tab.rank")}
        </button>
        <button
          type="button"
          onClick={() => setTab("predict")}
          className={cn(TAB_BASE, tab === "predict" ? TAB_ON : TAB_OFF)}
        >
          <FlaskConical className="h-4 w-4" />
          {t("ec.tab.predict")}
        </button>
        <button
          type="button"
          onClick={() => setTab("ref")}
          className={cn(TAB_BASE, tab === "ref" ? TAB_ON : TAB_OFF)}
        >
          <BookOpen className="h-4 w-4" />
          {t("ec.tab.ref")}
        </button>
      </div>

      {/* ── Tab 1 · Ranking game ─────────────────────────────────────────── */}
      {tab === "rank" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <h2 className="text-lg font-extrabold tracking-tight">{t("ec.rank.title")}</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t("ec.rank.desc")}</p>
          </div>

          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-emerald-300">
              <ChevronUp className="h-4 w-4" />
              {t("ec.rank.top")}
            </div>

            <div className="mt-2">
              {order.length === 0 ? (
                <div className="space-y-2" aria-hidden="true">
                  {TARGET_ORDER.map((m) => (
                    <div key={m} className="h-14 animate-pulse rounded-xl bg-card/40" />
                  ))}
                </div>
              ) : (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext items={order} strategy={verticalListSortingStrategy}>
                    <div className="space-y-2">
                      {order.map((m, i) => (
                        <RankRow
                          key={m}
                          id={m}
                          index={i}
                          status={rowStatus(i)}
                          revealed={solved}
                          locked={solved}
                          onMove={(dir) => handleMove(i, dir)}
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              )}
            </div>

            <div className="mt-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-rose-300">
              <ChevronDown className="h-4 w-4" />
              {t("ec.rank.bottom")}
            </div>

            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{t("ec.rank.hint")}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground/80">{t("ec.rank.h2note")}</p>

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <span className={CHIP}>{t("ec.rank.attempts", { n: attempts })}</span>
              <button
                type="button"
                onClick={handleCheck}
                disabled={solved}
                className={cn(BTN_PRIMARY, "flex-1 sm:flex-none")}
              >
                <CheckCircle2 className="h-4 w-4" />
                {t("ec.rank.check")}
              </button>
              <button type="button" onClick={handleReset} className={BTN_GHOST}>
                <RotateCcw className="h-4 w-4" />
                {t("ec.rank.reset")}
              </button>
            </div>
          </div>

          {checked && !solved && order.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-4 text-sm font-semibold leading-relaxed text-amber-200"
            >
              {t("ec.rank.checked", { n: correctCount, total: TARGET_ORDER.length })}{" "}
              {t("ec.rank.again")}
            </motion.div>
          )}

          {solved && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="rounded-2xl border border-emerald-400/50 bg-emerald-500/10 p-4 backdrop-blur sm:p-6"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/30 to-cyan-500/15 ring-1 ring-emerald-400/40">
                  <Trophy className="h-6 w-6 text-emerald-300" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-lg font-extrabold tracking-tight text-emerald-200">
                    {t("ec.rank.success.title")}
                  </h3>
                  <p className="text-sm text-muted-foreground">{t("ec.rank.success.desc")}</p>
                </div>
              </div>
              <div className="mt-4 rounded-xl border border-border/60 bg-background/40 p-4">
                <div className="flex items-center gap-2">
                  <span className="rounded-md border border-border/60 bg-background/40 px-2 py-0.5 font-mono text-xs font-bold text-muted-foreground">
                    {t("ec.rank.e0.col")}
                  </span>
                  <h4 className="text-sm font-bold">{t("ec.rank.e0.title")}</h4>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {t("ec.rank.e0.desc")}
                </p>
              </div>
            </motion.div>
          )}
        </div>
      )}

      {/* ── Tab 2 · Displacement predictor ───────────────────────────────── */}
      {tab === "predict" && phase === "idle" && (
        <div className="rounded-2xl border border-border/60 bg-card/60 p-6 backdrop-blur">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/25 to-violet-500/10 ring-1 ring-cyan-400/40">
            <FlaskConical className="h-7 w-7 text-cyan-300" />
          </div>
          <h2 className="mt-3 text-xl font-extrabold tracking-tight">{t("ec.predict.title")}</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t("ec.predict.desc")}</p>
          <p className="mt-3 text-xs font-bold uppercase tracking-wide text-muted-foreground/80">
            {t("ec.predict.meta", { n: DISPLACEMENT_QS.length, xp: XP_PER_CORRECT })}
          </p>
          <button type="button" onClick={startRound} className={cn(BTN_PRIMARY, "mt-5 w-full sm:w-auto")}>
            <Play className="h-4 w-4" />
            {t("ec.predict.start")}
          </button>
        </div>
      )}

      {tab === "predict" && phase === "playing" && q !== undefined && (
        <div className="space-y-4">
          {/* Round HUD */}
          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                {t("ec.predict.progress", { i: qIdx + 1, n: questions.length })}
              </span>
              <div className="flex items-center gap-2">
                <span className={CHIP}>
                  {t("ec.predict.score")} <span className="font-mono font-bold">{score}</span>
                </span>
                <span className={CHIP}>
                  {t("ec.predict.xpEarned")}{" "}
                  <span className="font-mono font-bold text-primary">+{xpEarned}</span>
                </span>
              </div>
            </div>
            <Progress
              className="mt-3"
              value={((qIdx + (answered ? 1 : 0)) / questions.length) * 100}
            />
          </div>

          {/* Question */}
          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <h2 className="text-base font-extrabold tracking-tight sm:text-lg">
              {t("ec.predict.question", { x: q.x, y: q.y })}
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded-lg border border-amber-400/40 bg-amber-500/10 px-3 py-1.5 font-mono text-sm font-extrabold text-amber-200">
                {q.x}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-3 py-1.5 font-mono text-sm font-bold text-cyan-200">
                {q.salt}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {t("ec.predict.setup", { x: q.x, salt: q.salt })}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={answered}
                onClick={() => handlePick(true)}
                className={cn(
                  "flex min-h-[52px] items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-bold transition-all active:scale-[0.98] disabled:pointer-events-none",
                  !answered && "border-emerald-400/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20",
                  answered &&
                    q.answer &&
                    "border-emerald-400/70 bg-emerald-500/20 text-emerald-100 ring-1 ring-emerald-400/50",
                  answered && !q.answer && picked === true && "border-rose-400/60 bg-rose-500/15 text-rose-200",
                  answered && !q.answer && picked !== true && "border-border/40 bg-background/20 text-muted-foreground/50"
                )}
              >
                {answered && q.answer && <CheckCircle2 className="h-5 w-5 shrink-0" />}
                {answered && !q.answer && picked === true && <XCircle className="h-5 w-5 shrink-0" />}
                {t("ec.predict.yes")}
              </button>
              <button
                type="button"
                disabled={answered}
                onClick={() => handlePick(false)}
                className={cn(
                  "flex min-h-[52px] items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-bold transition-all active:scale-[0.98] disabled:pointer-events-none",
                  !answered && "border-rose-400/40 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20",
                  answered &&
                    !q.answer &&
                    "border-rose-400/70 bg-rose-500/20 text-rose-100 ring-1 ring-rose-400/50",
                  answered && q.answer && picked === false && "border-emerald-400/60 bg-emerald-500/15 text-emerald-200",
                  answered && q.answer && picked !== false && "border-border/40 bg-background/20 text-muted-foreground/50"
                )}
              >
                {answered && !q.answer && <CheckCircle2 className="h-5 w-5 shrink-0" />}
                {answered && q.answer && picked === false && <XCircle className="h-5 w-5 shrink-0" />}
                {t("ec.predict.no")}
              </button>
            </div>
          </div>

          {/* Feedback */}
          {answered && q !== undefined && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6"
            >
              <div className="flex items-center gap-2">
                {isCorrect ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                ) : (
                  <XCircle className="h-5 w-5 shrink-0 text-rose-400" />
                )}
                <span
                  className={cn(
                    "text-sm font-extrabold",
                    isCorrect ? "text-emerald-300" : "text-rose-300"
                  )}
                >
                  {isCorrect ? t("ec.predict.correct") : t("ec.predict.wrong")}
                </span>
                <span
                  className={cn(
                    "ml-auto inline-flex items-center rounded-full px-3 py-1 text-xs font-bold",
                    q.answer
                      ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/40"
                      : "bg-rose-500/15 text-rose-300 ring-1 ring-rose-400/40"
                  )}
                >
                  {q.answer ? t("ec.predict.verdict.yes") : t("ec.predict.verdict.no")}
                </span>
              </div>

              {q.answer && q.equation && (
                <div className="mt-3 rounded-xl border border-border/60 bg-slate-950 p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                    {t("ec.predict.equation")}
                  </div>
                  <div className="mt-1 text-center font-mono text-sm font-bold text-emerald-300 sm:text-base">
                    {q.equation}
                  </div>
                </div>
              )}

              <div className="mt-3 rounded-xl border border-border/40 bg-background/30 p-3">
                <div className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                  {t("ec.predict.why")}
                </div>
                <p className="mt-1 text-sm leading-relaxed">{t(q.whyKey)}</p>
              </div>

              <button
                type="button"
                onClick={handleNext}
                className={cn(BTN_PRIMARY, "mt-4 w-full sm:w-auto")}
              >
                {qIdx >= questions.length - 1 ? t("ec.predict.finish") : t("ec.predict.next")}
                <ArrowRight className="h-4 w-4" />
              </button>
            </motion.div>
          )}
        </div>
      )}

      {tab === "predict" && phase === "summary" && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="rounded-2xl border border-border/60 bg-card/60 p-6 text-center backdrop-blur"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/25 to-emerald-500/10 ring-1 ring-amber-400/40">
            <Trophy className="h-7 w-7 text-amber-300" />
          </div>
          <h2 className="mt-3 text-xl font-extrabold tracking-tight">{t("ec.predict.summary.title")}</h2>
          <p className="mt-2 text-2xl font-black">
            {t("ec.predict.summary.score", { n: score, total: questions.length })}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <span className={CHIP}>
              {t("ec.predict.score")}{" "}
              <span className="font-mono font-bold">
                {score}/{questions.length}
              </span>
            </span>
            <span className={CHIP}>
              {t("ec.predict.xpEarned")}{" "}
              <span className="font-mono font-bold text-primary">+{xpEarned}</span>
            </span>
          </div>
          <button type="button" onClick={startRound} className={cn(BTN_PRIMARY, "mt-5 w-full sm:w-auto")}>
            <RotateCcw className="h-4 w-4" />
            {t("ec.predict.summary.again")}
          </button>
        </motion.div>
      )}

      {/* ── Tab 3 · Reference table ──────────────────────────────────────── */}
      {tab === "ref" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <h2 className="text-lg font-extrabold tracking-tight">{t("ec.ref.title")}</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t("ec.ref.desc")}</p>

            {/* Gradient legend */}
            <div className="mt-4">
              <div
                className="h-2 w-full rounded-full"
                style={{
                  background:
                    "linear-gradient(90deg, hsl(25 85% 55%), hsl(145 85% 55%), hsl(265 85% 62%))",
                }}
              />
              <div className="mt-1.5 flex flex-wrap items-start justify-between gap-x-4 gap-y-1 text-[11px] font-semibold leading-snug text-muted-foreground">
                <span>{t("ec.ref.legend.reducing")}</span>
                <span className="text-right">{t("ec.ref.legend.oxidising")}</span>
              </div>
            </div>

            {/* Sorted table */}
            <div className="mt-4 overflow-hidden rounded-xl border border-border/60">
              <div className="flex items-center gap-3 border-b border-border/60 bg-background/50 px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                <span className="min-w-0 flex-1">{t("ec.ref.col.couple")}</span>
                <span className="shrink-0">{t("ec.ref.col.e0")}</span>
                <span className="w-16 shrink-0 text-right sm:w-28">{t("ec.ref.col.scale")}</span>
              </div>
              <div className="divide-y divide-border/40">
                {SORTED_ELECTRODES.map((e, i) => {
                  const tone = e0Tone(e.e0);
                  const pct = Math.round(((e.e0 - E0_MIN) / (E0_MAX - E0_MIN)) * 100);
                  const isHydrogen = e.couple === "H⁺/H₂";
                  return (
                    <div
                      key={e.couple}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5",
                        i % 2 === 1 && !isHydrogen && "bg-background/30",
                        isHydrogen && "bg-primary/10"
                      )}
                    >
                      <span className="min-w-0 flex-1 truncate font-mono text-sm font-bold">
                        {e.couple}
                      </span>
                      <span
                        className="shrink-0 rounded-md border px-2 py-0.5 font-mono text-xs font-bold"
                        style={{ color: tone.fg, backgroundColor: tone.bg }}
                      >
                        {formatE0(e.e0)}
                      </span>
                      <span className="relative h-1.5 w-16 shrink-0 rounded-full bg-border/40 sm:w-28">
                        <span
                          className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-background"
                          style={{ left: `${pct}%`, backgroundColor: tone.fg }}
                        />
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* How to read */}
          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <h3 className="text-base font-extrabold tracking-tight">{t("ec.ref.howto.title")}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t("ec.ref.howto.desc")}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {REF_POINTS.map((point) => (
                <div
                  key={point.titleKey}
                  className="rounded-xl border border-border/40 bg-background/30 p-3.5"
                >
                  <h4 className="flex items-center gap-2 text-sm font-bold">
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border",
                        point.tint
                      )}
                    >
                      <point.icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">{t(point.titleKey)}</span>
                  </h4>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {t(point.descKey)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
