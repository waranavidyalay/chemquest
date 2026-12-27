"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeftRight,
  ArrowRight,
  Ban,
  BookOpen,
  CheckCircle2,
  Combine,
  Droplets,
  Eye,
  Flame,
  FlaskConical,
  Lightbulb,
  ListOrdered,
  Play,
  Repeat,
  RotateCcw,
  Scale,
  Split,
  Trophy,
  XCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

/* =========================================================================
   Reaction Predictor — pick the products from the reactants.
   Pool of 30 curated reactions covering 7 types; each round draws a
   stratified set of 12 (at least one of every type). All randomness runs
   inside handlers only, never during render (hydration-safe).
   ========================================================================= */

type RpType =
  | "combination"
  | "decomposition"
  | "displacement"
  | "double"
  | "precipitation"
  | "neutralisation"
  | "combustion";

type RpCond = "none" | "dilute" | "heat" | "sunlight" | "mno2" | "vinegar";

interface RpItem {
  id: string;
  /** reactant formulas shown in the prompt */
  reactants: string;
  cond: RpCond;
  /** arrow with condition marker used in the balanced equation */
  arrow: string;
  /** left (reactant) side of the balanced equation, with coefficients */
  lhs: string;
  /** right (product) side of the balanced equation; "" when no reaction */
  rhs: string;
  type: RpType;
  /** correct products; null → the right answer is "no reaction" */
  correct: string | null;
  /** three plausible-but-wrong product sets (null = no-reaction decoy) */
  distractors: (string | null)[];
}

interface RoundQuestion {
  item: RpItem;
  options: (string | null)[];
  answerIdx: number;
}

const QUESTIONS_PER_ROUND = 12;
const XP_PER_CORRECT = 10;
const PERFECT_BONUS = 20;

const COND_KEYS: Record<Exclude<RpCond, "none">, string> = {
  dilute: "rp.cond.dilute",
  heat: "rp.cond.heat",
  sunlight: "rp.cond.sunlight",
  mno2: "rp.cond.mno2",
  vinegar: "rp.cond.vinegar",
};

const TYPE_META: Record<
  RpType,
  { labelKey: string; icon: LucideIcon; badge: string; bar: string }
> = {
  combination: {
    labelKey: "rp.type.combination",
    icon: Combine,
    badge: "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/40",
    bar: "bg-emerald-400",
  },
  decomposition: {
    labelKey: "rp.type.decomposition",
    icon: Split,
    badge: "bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/40",
    bar: "bg-amber-400",
  },
  displacement: {
    labelKey: "rp.type.displacement",
    icon: Repeat,
    badge: "bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/40",
    bar: "bg-sky-400",
  },
  double: {
    labelKey: "rp.type.double",
    icon: ArrowLeftRight,
    badge: "bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/40",
    bar: "bg-violet-400",
  },
  precipitation: {
    labelKey: "rp.type.precipitation",
    icon: Droplets,
    badge: "bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/40",
    bar: "bg-cyan-400",
  },
  neutralisation: {
    labelKey: "rp.type.neutralisation",
    icon: Scale,
    badge: "bg-lime-500/15 text-lime-300 ring-1 ring-lime-400/40",
    bar: "bg-lime-400",
  },
  combustion: {
    labelKey: "rp.type.combustion",
    icon: Flame,
    badge: "bg-orange-500/15 text-orange-300 ring-1 ring-orange-400/40",
    bar: "bg-orange-400",
  },
};

const TYPE_ORDER = Object.keys(TYPE_META) as RpType[];

/* ─── Pool: 30 reactions across all 7 types ─────────────────────────────── */

const POOL: RpItem[] = [
  // Combination
  {
    id: "cao-h2o",
    reactants: "CaO + H₂O",
    cond: "none",
    arrow: "→",
    lhs: "CaO + H₂O",
    rhs: "Ca(OH)₂",
    type: "combination",
    correct: "Ca(OH)₂",
    distractors: ["CaO₂ + H₂", "Ca + H₂O₂", null],
  },
  {
    id: "n2-h2",
    reactants: "N₂ + H₂",
    cond: "none",
    arrow: "→",
    lhs: "N₂ + 3H₂",
    rhs: "2NH₃",
    type: "combination",
    correct: "NH₃",
    distractors: ["NH₂", "N₂H₄ + H₂", null],
  },
  {
    id: "mg-o2",
    reactants: "Mg + O₂",
    cond: "none",
    arrow: "→",
    lhs: "2Mg + O₂",
    rhs: "2MgO",
    type: "combination",
    correct: "MgO",
    distractors: ["MgO₂", "Mg₂O", null],
  },
  {
    id: "so3-h2o",
    reactants: "SO₃ + H₂O",
    cond: "none",
    arrow: "→",
    lhs: "SO₃ + H₂O",
    rhs: "H₂SO₄",
    type: "combination",
    correct: "H₂SO₄",
    distractors: ["H₂SO₃", "H₂SO₄ + H₂", null],
  },
  // Decomposition
  {
    id: "caco3",
    reactants: "CaCO₃",
    cond: "heat",
    arrow: "—Δ→",
    lhs: "CaCO₃",
    rhs: "CaO + CO₂↑",
    type: "decomposition",
    correct: "CaO + CO₂",
    distractors: ["CaO + CO", "Ca(OH)₂ + CO₂", null],
  },
  {
    id: "h2o2",
    reactants: "H₂O₂",
    cond: "mno2",
    arrow: "—MnO₂→",
    lhs: "2H₂O₂",
    rhs: "2H₂O + O₂↑",
    type: "decomposition",
    correct: "H₂O + O₂",
    distractors: ["H₂ + O₂", "H₂O + H₂", null],
  },
  {
    id: "kclo3",
    reactants: "KClO₃",
    cond: "heat",
    arrow: "—Δ, MnO₂→",
    lhs: "2KClO₃",
    rhs: "2KCl + 3O₂↑",
    type: "decomposition",
    correct: "KCl + O₂",
    distractors: ["KClO + O₂", "KCl + O₃", null],
  },
  {
    id: "feso4",
    reactants: "FeSO₄",
    cond: "heat",
    arrow: "—Δ→",
    lhs: "2FeSO₄",
    rhs: "Fe₂O₃ + SO₂↑ + SO₃↑",
    type: "decomposition",
    correct: "Fe₂O₃ + SO₂ + SO₃",
    distractors: ["FeO + SO₃", "Fe₂O₃ + SO₂", null],
  },
  {
    id: "pb-no3",
    reactants: "Pb(NO₃)₂",
    cond: "heat",
    arrow: "—Δ→",
    lhs: "2Pb(NO₃)₂",
    rhs: "2PbO + 4NO₂↑ + O₂↑",
    type: "decomposition",
    correct: "PbO + NO₂ + O₂",
    distractors: ["PbO₂ + NO₂", "Pb + NO₂ + O₂", null],
  },
  {
    id: "agbr",
    reactants: "AgBr",
    cond: "sunlight",
    arrow: "—sunlight→",
    lhs: "2AgBr",
    rhs: "2Ag + Br₂",
    type: "decomposition",
    correct: "Ag + Br₂",
    distractors: ["Ag₂O + Br₂", "Ag₂Br + O₂", null],
  },
  // Displacement
  {
    id: "zn-hcl",
    reactants: "Zn + HCl",
    cond: "dilute",
    arrow: "→",
    lhs: "Zn + 2HCl",
    rhs: "ZnCl₂ + H₂↑",
    type: "displacement",
    correct: "ZnCl₂ + H₂",
    distractors: ["ZnCl₂ + O₂", "ZnCl + H₂", null],
  },
  {
    id: "zn-cuso4",
    reactants: "Zn + CuSO₄",
    cond: "none",
    arrow: "→",
    lhs: "Zn + CuSO₄",
    rhs: "ZnSO₄ + Cu",
    type: "displacement",
    correct: "ZnSO₄ + Cu",
    distractors: ["Cu + ZnO", "ZnSO₄ + CuO", null],
  },
  {
    id: "fe-cuso4",
    reactants: "Fe + CuSO₄",
    cond: "none",
    arrow: "→",
    lhs: "Fe + CuSO₄",
    rhs: "FeSO₄ + Cu",
    type: "displacement",
    correct: "FeSO₄ + Cu",
    distractors: ["Fe₂(SO₄)₃ + Cu", "FeSO₄ + H₂", null],
  },
  {
    id: "cu-agno3",
    reactants: "Cu + AgNO₃",
    cond: "none",
    arrow: "→",
    lhs: "Cu + 2AgNO₃",
    rhs: "Cu(NO₃)₂ + 2Ag",
    type: "displacement",
    correct: "Cu(NO₃)₂ + Ag",
    distractors: ["CuNO₃ + Ag", "Cu(NO₃)₂ + H₂", null],
  },
  {
    id: "cu-hcl",
    reactants: "Cu + HCl",
    cond: "dilute",
    arrow: "→",
    lhs: "Cu + HCl",
    rhs: "",
    type: "displacement",
    correct: null,
    distractors: ["CuCl₂ + H₂", "CuCl + H₂", "CuCl₂ + H₂O"],
  },
  {
    id: "fe-h2so4",
    reactants: "Fe + H₂SO₄",
    cond: "dilute",
    arrow: "→",
    lhs: "Fe + H₂SO₄",
    rhs: "FeSO₄ + H₂↑",
    type: "displacement",
    correct: "FeSO₄ + H₂",
    distractors: ["Fe₂(SO₄)₃ + H₂", "FeSO₄ + O₂", null],
  },
  // Double displacement
  {
    id: "na2co3-hcl",
    reactants: "Na₂CO₃ + HCl",
    cond: "none",
    arrow: "→",
    lhs: "Na₂CO₃ + 2HCl",
    rhs: "2NaCl + H₂O + CO₂↑",
    type: "double",
    correct: "NaCl + H₂O + CO₂",
    distractors: ["NaCl + H₂ + CO₂", "NaCl₂ + H₂O + CO₂", null],
  },
  {
    id: "nahco3-ch3cooh",
    reactants: "NaHCO₃ + CH₃COOH",
    cond: "vinegar",
    arrow: "→",
    lhs: "NaHCO₃ + CH₃COOH",
    rhs: "CH₃COONa + H₂O + CO₂↑",
    type: "double",
    correct: "CH₃COONa + H₂O + CO₂",
    distractors: ["CH₃COONa + H₂", "Na₂CO₃ + CH₄", null],
  },
  // Precipitation
  {
    id: "agno3-nacl",
    reactants: "AgNO₃ + NaCl",
    cond: "none",
    arrow: "→",
    lhs: "AgNO₃ + NaCl",
    rhs: "AgCl↓ + NaNO₃",
    type: "precipitation",
    correct: "AgCl↓ + NaNO₃",
    distractors: ["AgCl↓ + NaNO₂", "Ag + NaNO₃ + Cl₂", null],
  },
  {
    id: "bacl2-na2so4",
    reactants: "BaCl₂ + Na₂SO₄",
    cond: "none",
    arrow: "→",
    lhs: "BaCl₂ + Na₂SO₄",
    rhs: "BaSO₄↓ + 2NaCl",
    type: "precipitation",
    correct: "BaSO₄↓ + NaCl",
    distractors: ["BaSO₄↓ + NaCl₂", "BaSO₃↓ + NaCl", null],
  },
  {
    id: "pbno3-ki",
    reactants: "Pb(NO₃)₂ + KI",
    cond: "none",
    arrow: "→",
    lhs: "Pb(NO₃)₂ + 2KI",
    rhs: "PbI₂↓ + 2KNO₃",
    type: "precipitation",
    correct: "PbI₂↓ + KNO₃",
    distractors: ["PbI₂↓ + KNO₂", "PbI↓ + KNO₃", null],
  },
  {
    id: "cuso4-naoh",
    reactants: "CuSO₄ + NaOH",
    cond: "none",
    arrow: "→",
    lhs: "CuSO₄ + 2NaOH",
    rhs: "Cu(OH)₂↓ + Na₂SO₄",
    type: "precipitation",
    correct: "Cu(OH)₂↓ + Na₂SO₄",
    distractors: ["Cu(OH)₂↓ + NaSO₄", "Cu₂O↓ + Na₂SO₄", null],
  },
  // Neutralisation
  {
    id: "hcl-naoh",
    reactants: "HCl + NaOH",
    cond: "none",
    arrow: "→",
    lhs: "HCl + NaOH",
    rhs: "NaCl + H₂O",
    type: "neutralisation",
    correct: "NaCl + H₂O",
    distractors: ["NaCl + H₂", "NaCl₂ + H₂O", null],
  },
  {
    id: "h2so4-koh",
    reactants: "H₂SO₄ + KOH",
    cond: "none",
    arrow: "→",
    lhs: "H₂SO₄ + 2KOH",
    rhs: "K₂SO₄ + 2H₂O",
    type: "neutralisation",
    correct: "K₂SO₄ + H₂O",
    distractors: ["KSO₄ + H₂O", "K₂SO₄ + H₂", null],
  },
  {
    id: "hno3-caoh2",
    reactants: "HNO₃ + Ca(OH)₂",
    cond: "none",
    arrow: "→",
    lhs: "2HNO₃ + Ca(OH)₂",
    rhs: "Ca(NO₃)₂ + 2H₂O",
    type: "neutralisation",
    correct: "Ca(NO₃)₂ + H₂O",
    distractors: ["CaNO₃ + H₂O", "Ca(NO₃)₂ + H₂", null],
  },
  {
    id: "nh4oh-hcl",
    reactants: "NH₄OH + HCl",
    cond: "none",
    arrow: "→",
    lhs: "NH₄OH + HCl",
    rhs: "NH₄Cl + H₂O",
    type: "neutralisation",
    correct: "NH₄Cl + H₂O",
    distractors: ["NH₄Cl₂ + H₂O", "NH₃ + H₂O + Cl₂", null],
  },
  // Combustion
  {
    id: "ch4",
    reactants: "CH₄ + O₂",
    cond: "none",
    arrow: "→",
    lhs: "CH₄ + 2O₂",
    rhs: "CO₂ + 2H₂O",
    type: "combustion",
    correct: "CO₂ + H₂O",
    distractors: ["CO + H₂O", "CO₂ + H₂", null],
  },
  {
    id: "c3h8",
    reactants: "C₃H₈ + O₂",
    cond: "none",
    arrow: "→",
    lhs: "C₃H₈ + 5O₂",
    rhs: "3CO₂ + 4H₂O",
    type: "combustion",
    correct: "CO₂ + H₂O",
    distractors: ["CO + H₂O", "3CO₂ + 4H₂", null],
  },
  {
    id: "c2h5oh",
    reactants: "C₂H₅OH + O₂",
    cond: "none",
    arrow: "→",
    lhs: "C₂H₅OH + 3O₂",
    rhs: "2CO₂ + 3H₂O",
    type: "combustion",
    correct: "CO₂ + H₂O",
    distractors: ["CH₃COOH", "CO + H₂O", null],
  },
  {
    id: "c-o2",
    reactants: "C + O₂",
    cond: "none",
    arrow: "→",
    lhs: "C + O₂",
    rhs: "CO₂",
    type: "combustion",
    correct: "CO₂",
    distractors: ["CO", "CO + H₂O", null],
  },
];

/* ─── Learn tab content ─────────────────────────────────────────────────── */

const LEARN_CARDS: { type: Exclude<RpType, "precipitation">; example: string }[] = [
  { type: "combination", example: "2Mg + O₂ → 2MgO" },
  { type: "decomposition", example: "CaCO₃ —Δ→ CaO + CO₂↑" },
  { type: "displacement", example: "Zn + CuSO₄ → ZnSO₄ + Cu" },
  { type: "double", example: "AgNO₃ + NaCl → AgCl↓ + NaNO₃" },
  { type: "neutralisation", example: "HCl + NaOH → NaCl + H₂O" },
  { type: "combustion", example: "CH₄ + 2O₂ → CO₂ + 2H₂O" },
];

const ACTIVITY_SERIES = ["K", "Ca", "Na", "Mg", "Al", "Zn", "Fe", "Pb", "H", "Cu", "Hg", "Ag", "Au"];

const NOREACTION_EXAMPLES = ["Cu + HCl", "Cu + FeSO₄", "Ag + CuSO₄"];

/* ─── Round generation (handler-only randomness) ────────────────────────── */

function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildRound(): RoundQuestion[] {
  const byType = new Map<RpType, RpItem[]>();
  for (const item of POOL) {
    const list = byType.get(item.type) ?? [];
    list.push(item);
    byType.set(item.type, list);
  }
  // One guaranteed question per type, then fill the rest at random.
  const picked: RpItem[] = [];
  const rest: RpItem[] = [];
  for (const list of byType.values()) {
    const sh = shuffle(list);
    picked.push(sh[0]);
    rest.push(...sh.slice(1));
  }
  const fillers = shuffle(rest).slice(0, QUESTIONS_PER_ROUND - picked.length);
  const items = shuffle([...picked, ...fillers]);
  return items.map((item) => {
    const options = shuffle([item.correct, ...item.distractors]);
    return { item, options, answerIdx: options.indexOf(item.correct) };
  });
}

/* ─── Small shared UI atoms ─────────────────────────────────────────────── */

const TAB_BASE =
  "inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors";
const TAB_ON = "border-primary bg-primary/15 text-primary";
const TAB_OFF = "border-border/60 bg-card/50 text-muted-foreground hover:text-foreground";
const CHIP =
  "inline-flex min-h-[28px] items-center gap-1.5 rounded-full border border-border/60 bg-background/40 px-3 py-1 text-xs font-semibold";

function StatTile({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="rounded-xl border border-border/40 bg-background/30 p-3 text-center">
      <div className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className={cn("mt-1 font-mono text-xl font-extrabold", accent)}>{value}</div>
    </div>
  );
}

/* ─── Component ─────────────────────────────────────────────────────────── */

export function ReactionPredictor() {
  const { t } = useI18n();
  const { addXp } = useGame();

  const [tab, setTab] = useState<"play" | "learn">("play");
  const [phase, setPhase] = useState<"idle" | "playing" | "summary">("idle");
  const [round, setRound] = useState<RoundQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [pickedIdx, setPickedIdx] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [earnedXp, setEarnedXp] = useState(0);
  const [results, setResults] = useState<{ id: string; type: RpType; correct: boolean }[]>([]);

  const startRound = () => {
    setRound(buildRound());
    setQIdx(0);
    setPickedIdx(null);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setEarnedXp(0);
    setResults([]);
    setPhase("playing");
    setTab("play");
  };

  const handlePick = (idx: number) => {
    if (pickedIdx !== null || phase !== "playing") return;
    const q = round[qIdx];
    if (!q) return;
    const correct = idx === q.answerIdx;
    const isLast = qIdx === round.length - 1;
    const newScore = correct ? score + 1 : score;
    const newStreak = correct ? streak + 1 : 0;

    setPickedIdx(idx);
    setScore(newScore);
    setStreak(newStreak);
    setBestStreak((b) => Math.max(b, newStreak));
    setResults((r) => [...r, { id: q.item.id, type: q.item.type, correct }]);
    if (correct) {
      addXp(XP_PER_CORRECT);
      setEarnedXp((x) => x + XP_PER_CORRECT);
    }
    if (isLast && newScore === round.length) {
      addXp(PERFECT_BONUS);
      setEarnedXp((x) => x + PERFECT_BONUS);
      toast.success(t("rp.toast.perfect"), { description: t("rp.toast.perfectDesc") });
    }
  };

  const nextQuestion = () => {
    if (qIdx >= round.length - 1) {
      setPhase("summary");
    } else {
      setQIdx((i) => i + 1);
      setPickedIdx(null);
    }
  };

  // ── Derived values ───────────────────────────────────────────────────────
  const q = round[qIdx];
  const answered = phase === "playing" && pickedIdx !== null && q !== undefined;
  const isCorrect = answered && pickedIdx === q.answerIdx;
  const accuracy = round.length > 0 ? Math.round((score / round.length) * 100) : 0;
  const perfect = round.length > 0 && score === round.length;
  const stats = TYPE_ORDER.map((type) => {
    const rs = results.filter((r) => r.type === type);
    const total = rs.length;
    const correct = rs.filter((r) => r.correct).length;
    return { type, total, correct, pct: total > 0 ? Math.round((correct / total) * 100) : 0 };
  })
    .filter((s) => s.total > 0)
    .sort((a, b) => a.pct - b.pct || b.total - a.total);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500/25 to-orange-500/10 ring-1 ring-rose-400/40">
          <FlaskConical className="h-6 w-6 text-rose-300" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight">{t("module.reaction-predictor.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("module.reaction-predictor.desc")}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setTab("play")} className={cn(TAB_BASE, tab === "play" ? TAB_ON : TAB_OFF)}>
          <FlaskConical className="h-4 w-4" />
          {t("rp.tab.play")}
        </button>
        <button onClick={() => setTab("learn")} className={cn(TAB_BASE, tab === "learn" ? TAB_ON : TAB_OFF)}>
          <BookOpen className="h-4 w-4" />
          {t("rp.tab.learn")}
        </button>
      </div>

      {tab === "play" && phase === "idle" && (
        <div className="rounded-2xl border border-border/60 bg-card/60 p-6 backdrop-blur">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500/25 to-orange-500/10 ring-1 ring-rose-400/40">
            <FlaskConical className="h-7 w-7 text-rose-300" />
          </div>
          <h2 className="mt-3 text-xl font-extrabold tracking-tight">{t("rp.start.title")}</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t("rp.start.desc")}</p>
          <p className="mt-3 text-xs font-bold uppercase tracking-wide text-muted-foreground/80">
            {t("rp.start.meta", { items: POOL.length, types: TYPE_ORDER.length })}
          </p>
          <button
            onClick={startRound}
            className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition-transform hover:scale-[1.02] sm:w-auto"
          >
            <Play className="h-4 w-4" />
            {t("rp.start.button")}
          </button>
        </div>
      )}

      {tab === "play" && phase === "playing" && q !== undefined && (
        <div className="space-y-4">
          {/* Round HUD */}
          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                {t("rp.question.of", { i: qIdx + 1, n: round.length })}
              </span>
              <div className="flex items-center gap-2">
                <span className={CHIP}>
                  {t("rp.score")} <span className="font-mono font-bold">{score}</span>
                </span>
                <motion.span
                  key={streak}
                  initial={{ scale: 1.3 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 400, damping: 15 }}
                  aria-label={t("rp.streak")}
                  className={cn(
                    CHIP,
                    streak >= 3 && "border-orange-400/50 bg-orange-500/15 text-orange-300"
                  )}
                >
                  <Flame className="h-4 w-4" />
                  <span className="font-mono font-bold">{streak}</span>
                </motion.span>
              </div>
            </div>
            <Progress
              className="mt-3"
              value={answered ? ((qIdx + 1) / round.length) * 100 : (qIdx / round.length) * 100}
            />
          </div>

          {/* Question */}
          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">{t("rp.pick")}</h2>
            <div className="mt-3 rounded-xl border border-border/40 bg-background/40 p-4 text-center">
              <p className="font-mono text-lg font-bold sm:text-xl">
                {q.item.reactants}
                {q.item.cond !== "none" && (
                  <span className="ml-1 text-xs font-semibold text-muted-foreground">
                    ({t(COND_KEYS[q.item.cond])})
                  </span>
                )}
                <span className="mx-2 text-muted-foreground">→</span>
                <span className="text-primary">?</span>
              </p>
            </div>
            <p className="mt-2 text-xs text-muted-foreground/80">{t("rp.pickHint")}</p>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {q.options.map((opt, idx) => {
                const state = !answered
                  ? "idle"
                  : idx === q.answerIdx
                    ? "correct"
                    : idx === pickedIdx
                      ? "wrong"
                      : "dim";
                return (
                  <button
                    key={`${q.item.id}-${idx}`}
                    disabled={answered}
                    onClick={() => handlePick(idx)}
                    className={cn(
                      "flex min-h-[44px] items-center gap-3 rounded-xl border px-4 py-3 text-left transition-all",
                      state === "idle" &&
                        "border-border/60 bg-background/30 hover:border-primary/60 hover:bg-primary/10 active:scale-[0.98]",
                      state === "correct" && "border-emerald-400/60 bg-emerald-500/15 text-emerald-200",
                      state === "wrong" && "border-rose-400/60 bg-rose-500/15 text-rose-200",
                      state === "dim" && "border-border/40 bg-background/20 text-muted-foreground/60"
                    )}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border/40 bg-background/40 font-mono text-xs font-bold">
                      {"ABCD"[idx]}
                    </span>
                    <span className="min-w-0 flex-1 font-mono text-sm font-semibold">
                      {opt === null ? t("rp.noReaction") : opt}
                    </span>
                    {state === "correct" && <CheckCircle2 className="h-5 w-5 shrink-0" />}
                    {state === "wrong" && <XCircle className="h-5 w-5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Feedback */}
          {answered && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6"
            >
              <div className="flex flex-wrap items-center gap-2">
                {isCorrect ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                ) : (
                  <XCircle className="h-5 w-5 shrink-0 text-rose-400" />
                )}
                <span className={cn("text-base font-extrabold", isCorrect ? "text-emerald-300" : "text-rose-300")}>
                  {t(isCorrect ? "rp.feedback.correct" : "rp.feedback.wrong")}
                </span>
                <span
                  className={cn(
                    "ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold",
                    TYPE_META[q.item.type].badge
                  )}
                >
                  {(() => {
                    const M = TYPE_META[q.item.type];
                    return (
                      <>
                        <M.icon className="h-3.5 w-3.5" />
                        {t(M.labelKey)}
                      </>
                    );
                  })()}
                </span>
              </div>

              <div className="mt-4">
                <div className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                  {t("rp.feedback.equation")}
                </div>
                <div className="mt-1.5 rounded-xl border border-border/40 bg-background/40 p-3 text-center font-mono text-sm font-bold sm:text-base">
                  {q.item.lhs} {q.item.arrow} {q.item.correct === null ? t("rp.noReaction") : q.item.rhs}
                </div>
              </div>

              <div className="mt-3 rounded-xl border border-amber-400/30 bg-amber-500/5 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-amber-300/90">
                  <Lightbulb className="h-3.5 w-3.5" />
                  {t("rp.feedback.why")}
                </div>
                <p className="mt-1 text-sm leading-relaxed text-foreground/90">{t(`rp.why.${q.item.id}`)}</p>
              </div>

              <div className="mt-3 rounded-xl border border-cyan-400/30 bg-cyan-500/5 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-cyan-300/90">
                  <Eye className="h-3.5 w-3.5" />
                  {t("rp.feedback.obs")}
                </div>
                <p className="mt-1 text-sm leading-relaxed text-foreground/90">{t(`rp.obs.${q.item.id}`)}</p>
              </div>

              <button
                onClick={nextQuestion}
                className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-bold text-primary-foreground transition-transform hover:scale-[1.01]"
              >
                {qIdx >= round.length - 1 ? <Trophy className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
                {qIdx >= round.length - 1 ? t("rp.finish") : t("rp.next")}
              </button>
            </motion.div>
          )}
        </div>
      )}

      {tab === "play" && phase === "summary" && (
        <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400/30 to-yellow-500/10 ring-1 ring-amber-400/40">
              <Trophy className="h-6 w-6 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xl font-extrabold tracking-tight">{t("rp.summary.title")}</h2>
              <p className="text-sm text-muted-foreground">
                {t("rp.summary.score", { n: score, total: round.length })}
              </p>
            </div>
          </div>

          {perfect && (
            <div className="mt-3 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-sm font-bold text-amber-300">
              {t("rp.summary.perfect")}
            </div>
          )}

          <div className="mt-4 grid grid-cols-3 gap-3">
            <StatTile label={t("rp.summary.accuracy")} value={`${accuracy}%`} accent="text-emerald-300" />
            <StatTile label={t("rp.xpLabel")} value={`+${earnedXp}`} accent="text-amber-300" />
            <StatTile label={t("rp.summary.bestStreak")} value={String(bestStreak)} accent="text-orange-300" />
          </div>

          <div className="mt-5">
            <div className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              {t("rp.summary.breakdown")}
            </div>
            <div className="mt-2 space-y-2">
              {stats.map((s, i) => {
                const M = TYPE_META[s.type];
                return (
                  <div
                    key={s.type}
                    className={cn(
                      "rounded-xl border p-3",
                      i === 0 ? "border-rose-400/40 bg-rose-500/5" : "border-border/40 bg-background/30"
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-sm">
                      <span className="flex items-center gap-1.5 font-semibold">
                        <M.icon className="h-4 w-4" />
                        {t(M.labelKey)}
                      </span>
                      <span className="font-mono text-xs font-bold text-muted-foreground">
                        {s.correct}/{s.total} · {s.pct}%
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-background/60">
                      <div className={cn("h-full rounded-full", M.bar)} style={{ width: `${Math.max(s.pct, 4)}%` }} />
                    </div>
                    {i === 0 && (
                      <div className="mt-1.5 text-[11px] font-bold uppercase tracking-wide text-rose-300">
                        {t("rp.summary.weakest")}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5">
            <div className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              {t("rp.summary.review")}
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {results.map((r) => {
                const M = TYPE_META[r.type];
                return (
                  <div
                    key={r.id}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-xl border p-2 text-center",
                      r.correct ? "border-emerald-400/40 bg-emerald-500/10" : "border-rose-400/40 bg-rose-500/10"
                    )}
                  >
                    {r.correct ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-400" />
                    )}
                    <span className="flex items-center gap-0.5 text-[10px] font-semibold leading-tight text-muted-foreground">
                      <M.icon className="h-3 w-3 shrink-0" />
                      {t(M.labelKey)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            onClick={startRound}
            className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-bold text-primary-foreground transition-transform hover:scale-[1.01]"
          >
            <RotateCcw className="h-4 w-4" />
            {t("rp.summary.again")}
          </button>
        </div>
      )}

      {tab === "learn" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <h2 className="text-lg font-extrabold tracking-tight">{t("rp.learn.title")}</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t("rp.learn.subtitle")}</p>
          </div>

          {/* Six reaction-type definition cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {LEARN_CARDS.map(({ type, example }) => {
              const M = TYPE_META[type];
              return (
                <div
                  key={type}
                  className="flex flex-col rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur"
                >
                  <div className="flex items-center gap-2">
                    <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", M.badge)}>
                      <M.icon className="h-4 w-4" />
                    </span>
                    <h3 className="text-sm font-bold leading-tight">{t(`rp.learn.type.${type}.title`)}</h3>
                  </div>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                    {t(`rp.learn.type.${type}.def`)}
                  </p>
                  <div className="mt-3 rounded-lg border border-border/40 bg-background/40 p-2">
                    <div className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                      {t("rp.learn.example")}
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold">{example}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Activity series */}
          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/40">
                <ListOrdered className="h-4 w-4" />
              </span>
              <h3 className="text-sm font-bold">{t("rp.learn.activity.title")}</h3>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {ACTIVITY_SERIES.map((m, i) => (
                <span key={m} className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "inline-flex min-h-[28px] items-center rounded-lg border px-2 font-mono text-xs font-bold",
                      m === "H"
                        ? "border-dashed border-amber-400/60 bg-amber-500/10 text-amber-300"
                        : "border-border/60 bg-background/40"
                    )}
                  >
                    {m}
                  </span>
                  {i < ACTIVITY_SERIES.length - 1 && (
                    <ArrowRight className="h-3 w-3 shrink-0 text-muted-foreground/60" />
                  )}
                </span>
              ))}
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t("rp.learn.activity.desc")}</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("rp.learn.activity.halogens")}</p>
          </div>

          {/* No-reaction logic */}
          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-500/15 text-rose-300 ring-1 ring-rose-400/40">
                <Ban className="h-4 w-4" />
              </span>
              <h3 className="text-sm font-bold">{t("rp.learn.noreaction.title")}</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t("rp.learn.noreaction.desc")}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {NOREACTION_EXAMPLES.map((lhs) => (
                <div
                  key={lhs}
                  className="rounded-lg border border-border/40 bg-background/40 p-2 text-center font-mono text-xs font-bold"
                >
                  {lhs} <span className="mx-0.5 text-muted-foreground">→</span> {t("rp.noReaction")}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
