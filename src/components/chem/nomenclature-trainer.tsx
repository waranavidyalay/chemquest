"use client";

import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowRight,
  Atom,
  BookOpen,
  CheckCircle2,
  Flame,
  FlaskConical,
  GraduationCap,
  Hexagon,
  Lightbulb,
  Link2,
  ListChecks,
  PenLine,
  Repeat2,
  RotateCcw,
  Trophy,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { cn } from "@/lib/utils";

// ─── Types ───────────────────────────────────────────────────────────────────

type Direction = "toFormula" | "toName";
type AnswerMode = "mcq" | "typed";
type Phase = "idle" | "playing" | "summary";
type CategoryId = "ionic" | "covalent" | "acids" | "organic";

type Translate = (key: string, vars?: Record<string, string | number>) => string;

interface Pair {
  id: string;
  name: string; // IUPAC / international name (shown in MCQ options)
  formula: string; // display formula with Unicode subscripts
  altNames?: readonly string[]; // extra accepted typed names
  altPlain?: readonly string[]; // extra accepted typed formulas
  whyKey: string;
}

interface Question {
  pair: Pair;
  dir: Direction;
  options: readonly string[] | null; // 4 display strings for MCQ, null for typed
  given: string | null;
  result: boolean | null;
}

interface CategoryMeta {
  id: CategoryId;
  labelKey: string;
  descKey: string;
  icon: LucideIcon;
  pool: readonly Pair[];
  rulesTitleKey: string;
  ruleLines: readonly string[];
}

// ─── Constants ───────────────────────────────────────────────────────────────

const ROUND_SIZE = 10;
const XP_PER_CORRECT = 10;

const SUB_DIGITS: Record<string, string> = {
  "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4",
  "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9",
};

// a. Ionic compounds with Stock notation
const IONIC_PAIRS: readonly Pair[] = [
  { id: "fe2o3", name: "iron(III) oxide", formula: "Fe₂O₃", whyKey: "nom.why.fe2o3" },
  { id: "feo", name: "iron(II) oxide", formula: "FeO", whyKey: "nom.why.feo" },
  { id: "fes", name: "iron(II) sulfide", formula: "FeS", whyKey: "nom.why.fes" },
  { id: "cuso4", name: "copper(II) sulfate", formula: "CuSO₄", whyKey: "nom.why.cuso4" },
  { id: "cu2o", name: "copper(I) oxide", formula: "Cu₂O", whyKey: "nom.why.cu2o" },
  { id: "cucl2", name: "copper(II) chloride", formula: "CuCl₂", whyKey: "nom.why.cucl2" },
  { id: "pbno32", name: "lead(II) nitrate", formula: "Pb(NO₃)₂", whyKey: "nom.why.pbno32" },
  { id: "pbo2", name: "lead(IV) oxide", formula: "PbO₂", whyKey: "nom.why.pbo2" },
  { id: "sncl4", name: "tin(IV) chloride", formula: "SnCl₄", whyKey: "nom.why.sncl4" },
  { id: "cr2so43", name: "chromium(III) sulfate", formula: "Cr₂(SO₄)₃", whyKey: "nom.why.cr2so43" },
  { id: "croh3", name: "chromium(III) hydroxide", formula: "Cr(OH)₃", whyKey: "nom.why.croh3" },
  { id: "fe2so43", name: "iron(III) sulfate", formula: "Fe₂(SO₄)₃", whyKey: "nom.why.fe2so43" },
];

// b. Covalent prefixes
const COVALENT_PAIRS: readonly Pair[] = [
  { id: "co", name: "carbon monoxide", formula: "CO", whyKey: "nom.why.co" },
  { id: "co2", name: "carbon dioxide", formula: "CO₂", whyKey: "nom.why.co2" },
  { id: "n2o", name: "dinitrogen monoxide", formula: "N₂O", altNames: ["nitrous oxide"], whyKey: "nom.why.n2o" },
  { id: "no2", name: "nitrogen dioxide", formula: "NO₂", whyKey: "nom.why.no2" },
  { id: "n2o4", name: "dinitrogen tetroxide", formula: "N₂O₄", whyKey: "nom.why.n2o4" },
  { id: "so2", name: "sulfur dioxide", formula: "SO₂", whyKey: "nom.why.so2" },
  { id: "so3", name: "sulfur trioxide", formula: "SO₃", whyKey: "nom.why.so3" },
  { id: "pcl3", name: "phosphorus trichloride", formula: "PCl₃", whyKey: "nom.why.pcl3" },
  { id: "pcl5", name: "phosphorus pentachloride", formula: "PCl₅", whyKey: "nom.why.pcl5" },
  { id: "sf6", name: "sulfur hexafluoride", formula: "SF₆", whyKey: "nom.why.sf6" },
  { id: "ccl4", name: "carbon tetrachloride", formula: "CCl₄", whyKey: "nom.why.ccl4" },
  { id: "p2o5", name: "diphosphorus pentoxide", formula: "P₂O₅", whyKey: "nom.why.p2o5" },
];

// c. Common acids & bases
const ACID_PAIRS: readonly Pair[] = [
  { id: "h2so4", name: "sulfuric acid", formula: "H₂SO₄", whyKey: "nom.why.h2so4" },
  { id: "hno3", name: "nitric acid", formula: "HNO₃", whyKey: "nom.why.hno3" },
  { id: "hcl", name: "hydrochloric acid", formula: "HCl", whyKey: "nom.why.hcl" },
  { id: "h3po4", name: "phosphoric acid", formula: "H₃PO₄", whyKey: "nom.why.h3po4" },
  { id: "ch3cooh", name: "ethanoic acid", formula: "CH₃COOH", altNames: ["acetic acid"], altPlain: ["C2H4O2"], whyKey: "nom.why.ch3cooh" },
  { id: "h2co3", name: "carbonic acid", formula: "H₂CO₃", whyKey: "nom.why.h2co3" },
  { id: "hno2", name: "nitrous acid", formula: "HNO₂", whyKey: "nom.why.hno2" },
  { id: "naoh", name: "sodium hydroxide", formula: "NaOH", whyKey: "nom.why.naoh" },
  { id: "caoh2", name: "calcium hydroxide", formula: "Ca(OH)₂", whyKey: "nom.why.caoh2" },
  { id: "nh4oh", name: "ammonium hydroxide", formula: "NH₄OH", whyKey: "nom.why.nh4oh" },
  { id: "koh", name: "potassium hydroxide", formula: "KOH", whyKey: "nom.why.koh" },
];

// d. Organic basics
const ORGANIC_PAIRS: readonly Pair[] = [
  { id: "ch4", name: "methane", formula: "CH₄", whyKey: "nom.why.ch4" },
  { id: "c2h6", name: "ethane", formula: "C₂H₆", whyKey: "nom.why.c2h6" },
  { id: "c3h8", name: "propane", formula: "C₃H₈", whyKey: "nom.why.c3h8" },
  { id: "c4h10", name: "butane", formula: "C₄H₁₀", whyKey: "nom.why.c4h10" },
  { id: "c5h12", name: "pentane", formula: "C₅H₁₂", whyKey: "nom.why.c5h12" },
  { id: "c6h14", name: "hexane", formula: "C₆H₁₄", whyKey: "nom.why.c6h14" },
  { id: "c7h16", name: "heptane", formula: "C₇H₁₆", whyKey: "nom.why.c7h16" },
  { id: "c8h18", name: "octane", formula: "C₈H₁₈", whyKey: "nom.why.c8h18" },
  { id: "ch3cl", name: "chloromethane", formula: "CH₃Cl", whyKey: "nom.why.ch3cl" },
  { id: "c2h5oh", name: "ethanol", formula: "C₂H₅OH", altNames: ["ethyl alcohol"], altPlain: ["C2H6O", "CH3CH2OH"], whyKey: "nom.why.c2h5oh" },
  { id: "c2h4", name: "ethene", formula: "C₂H₄", altNames: ["ethylene"], whyKey: "nom.why.c2h4" },
  { id: "c2h2", name: "ethyne", formula: "C₂H₂", altNames: ["acetylene"], whyKey: "nom.why.c2h2" },
  { id: "c3h6", name: "propene", formula: "C₃H₆", altNames: ["propylene"], whyKey: "nom.why.c3h6" },
];

const CATEGORY_MAP: Record<CategoryId, CategoryMeta> = {
  ionic: {
    id: "ionic",
    labelKey: "nom.tab.ionic",
    descKey: "nom.cat.ionic.desc",
    icon: Atom,
    pool: IONIC_PAIRS,
    rulesTitleKey: "nom.rules.ionic.title",
    ruleLines: ["nom.rules.ionic.1", "nom.rules.ionic.2", "nom.rules.ionic.3"],
  },
  covalent: {
    id: "covalent",
    labelKey: "nom.tab.covalent",
    descKey: "nom.cat.covalent.desc",
    icon: Link2,
    pool: COVALENT_PAIRS,
    rulesTitleKey: "nom.rules.covalent.title",
    ruleLines: ["nom.rules.covalent.1", "nom.rules.covalent.2", "nom.rules.covalent.3"],
  },
  acids: {
    id: "acids",
    labelKey: "nom.tab.acids",
    descKey: "nom.cat.acids.desc",
    icon: FlaskConical,
    pool: ACID_PAIRS,
    rulesTitleKey: "nom.rules.acids.title",
    ruleLines: ["nom.rules.acids.1", "nom.rules.acids.2", "nom.rules.acids.3"],
  },
  organic: {
    id: "organic",
    labelKey: "nom.tab.organic",
    descKey: "nom.cat.organic.desc",
    icon: Hexagon,
    pool: ORGANIC_PAIRS,
    rulesTitleKey: "nom.rules.organic.title",
    ruleLines: ["nom.rules.organic.1", "nom.rules.organic.2", "nom.rules.organic.3"],
  },
};

const CATEGORY_IDS: readonly CategoryId[] = ["ionic", "covalent", "acids", "organic"];

const PREFIXES: readonly (readonly [string, string])[] = [
  ["1", "mono"], ["2", "di"], ["3", "tri"], ["4", "tetra"], ["5", "penta"],
  ["6", "hexa"], ["7", "hepta"], ["8", "octa"], ["9", "nona"], ["10", "deca"],
];

const STOCK_METALS = [
  { symbol: "Fe", cations: "Fe²⁺ · Fe³⁺", roman: "II · III", example: "FeO · Fe₂O₃" },
  { symbol: "Cu", cations: "Cu⁺ · Cu²⁺", roman: "I · II", example: "Cu₂O · CuSO₄" },
  { symbol: "Pb", cations: "Pb²⁺ · Pb⁴⁺", roman: "II · IV", example: "Pb(NO₃)₂ · PbO₂" },
  { symbol: "Sn", cations: "Sn²⁺ · Sn⁴⁺", roman: "II · IV", example: "SnCl₂ · SnCl₄" },
  { symbol: "Cr", cations: "Cr³⁺", roman: "III", example: "Cr(OH)₃" },
  { symbol: "Mn", cations: "Mn²⁺ · Mn⁴⁺", roman: "II · IV", example: "MnCl₂ · MnO₂" },
] as const;

const ACID_PATTERNS = [
  { titleKey: "nom.ref.pat.binary.t", descKey: "nom.ref.pat.binary.d" },
  { titleKey: "nom.ref.pat.oxo.t", descKey: "nom.ref.pat.oxo.d" },
  { titleKey: "nom.ref.pat.base.t", descKey: "nom.ref.pat.base.d" },
] as const;

const ALKANES = [
  { carbons: 1, formula: "CH₄", name: "methane" },
  { carbons: 2, formula: "C₂H₆", name: "ethane" },
  { carbons: 3, formula: "C₃H₈", name: "propane" },
  { carbons: 4, formula: "C₄H₁₀", name: "butane" },
  { carbons: 5, formula: "C₅H₁₂", name: "pentane" },
  { carbons: 6, formula: "C₆H₁₄", name: "hexane" },
  { carbons: 7, formula: "C₇H₁₆", name: "heptane" },
  { carbons: 8, formula: "C₈H₁₈", name: "octane" },
] as const;

const chipClass =
  "inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border/60 bg-card/50 px-3 py-1 text-xs font-medium text-muted-foreground";

// ─── Normalisation helpers ───────────────────────────────────────────────────

/** Unicode subscripts → ASCII digits ("Fe₂O₃" → "Fe2O3"). */
function toPlain(formula: string): string {
  return formula.replace(/[₀-₉]/g, (c) => SUB_DIGITS[c] ?? c);
}

/** Formula comparison key: subscripts + whitespace ignored; case kept (Co ≠ CO). */
function normFormula(value: string): string {
  return toPlain(value).replace(/\s+/g, "");
}

/** Name comparison key: case, spaces, hyphens, dots and brackets ignored; both sulfate spellings. */
function normName(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\s()[\].-]/g, "")
    .replace(/sulph/g, "sulf");
}

function typedIsCorrect(pair: Pair, dir: Direction, raw: string): boolean {
  if (dir === "toFormula") {
    const v = normFormula(raw);
    if (!v) return false;
    return v === toPlain(pair.formula) || (pair.altPlain ?? []).some((a) => normFormula(a) === v);
  }
  const v = normName(raw);
  if (!v) return false;
  return v === normName(pair.name) || (pair.altNames ?? []).some((a) => normName(a) === v);
}

/** Fisher–Yates shuffle — only ever called from event handlers, never during render. */
function shuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function buildRound(pool: readonly Pair[], dir: Direction, mode: AnswerMode): Question[] {
  return shuffle(pool)
    .slice(0, ROUND_SIZE)
    .map((pair): Question => {
      let options: readonly string[] | null = null;
      if (mode === "mcq") {
        const correctDisplay = dir === "toFormula" ? pair.formula : pair.name;
        const others = shuffle(pool.filter((p) => p.id !== pair.id))
          .map((p) => (dir === "toFormula" ? p.formula : p.name))
          .filter((d, i, all) => all.indexOf(d) === i && d !== correctDisplay)
          .slice(0, 3);
        options = shuffle([correctDisplay, ...others]);
      }
      return { pair, dir, options, given: null, result: null };
    });
}

// ─── Small presentational helpers ────────────────────────────────────────────

function RulesCard({ t, meta }: { t: Translate; meta: CategoryMeta }) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
      <div className="flex items-center gap-2">
        <Lightbulb className="size-4 shrink-0 text-amber-300" />
        <h3 className="text-sm font-bold">{t(meta.rulesTitleKey)}</h3>
      </div>
      <ul className="mt-2 space-y-1.5">
        {meta.ruleLines.map((lineKey) => (
          <li key={lineKey} className="flex gap-2 text-xs leading-relaxed text-muted-foreground">
            <span className="mt-1.5 size-1 shrink-0 rounded-full bg-primary/60" />
            <span>{t(lineKey)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ToggleButton({
  active,
  icon: Icon,
  label,
  onClick,
}: {
  active: boolean;
  icon?: LucideIcon;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium transition-colors",
        active
          ? "border-primary bg-primary/15 text-primary"
          : "border-border/60 bg-background/40 text-muted-foreground hover:border-primary/40 hover:text-foreground"
      )}
    >
      {Icon ? <Icon className="size-4 shrink-0" /> : null}
      {label}
    </button>
  );
}

function ReferenceSection({ t }: { t: Translate }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* Greek prefix table */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
        <h3 className="flex items-center gap-2 text-sm font-bold">
          <Link2 className="size-4 shrink-0 text-sky-300" />
          {t("nom.ref.prefixTitle")}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t("nom.ref.prefixNote")}</p>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {PREFIXES.map(([count, name]) => (
            <div key={name} className="rounded-lg border border-border/40 bg-background/40 px-2 py-2 text-center">
              <div className="text-xs font-bold text-muted-foreground">{count}</div>
              <div className="text-sm font-semibold">{name}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Stock oxidation-number table */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
        <h3 className="flex items-center gap-2 text-sm font-bold">
          <Atom className="size-4 shrink-0 text-rose-300" />
          {t("nom.ref.stockTitle")}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t("nom.ref.stockNote")}</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[420px] text-sm">
            <thead>
              <tr className="border-b border-border/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="py-2 pr-3 font-semibold">{t("nom.ref.col.metal")}</th>
                <th className="py-2 pr-3 font-semibold">{t("nom.ref.col.ions")}</th>
                <th className="py-2 pr-3 font-semibold">{t("nom.ref.col.roman")}</th>
                <th className="py-2 font-semibold">{t("nom.ref.col.example")}</th>
              </tr>
            </thead>
            <tbody>
              {STOCK_METALS.map((m) => (
                <tr key={m.symbol} className="border-b border-border/20 last:border-0">
                  <td className="py-2 pr-3 font-mono font-bold">{m.symbol}</td>
                  <td className="py-2 pr-3 font-mono text-xs">{m.cations}</td>
                  <td className="py-2 pr-3 text-xs font-semibold">{m.roman}</td>
                  <td className="py-2 font-mono text-xs text-muted-foreground">{m.example}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Acid / base naming patterns */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
        <h3 className="flex items-center gap-2 text-sm font-bold">
          <FlaskConical className="size-4 shrink-0 text-amber-300" />
          {t("nom.ref.acidTitle")}
        </h3>
        <div className="mt-3 space-y-2">
          {ACID_PATTERNS.map((p) => (
            <div key={p.titleKey} className="rounded-lg border border-border/40 bg-background/40 p-3">
              <div className="text-sm font-bold">{t(p.titleKey)}</div>
              <div className="mt-1 text-xs leading-relaxed text-muted-foreground">{t(p.descKey)}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Alkane homologous series */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
        <h3 className="flex items-center gap-2 text-sm font-bold">
          <Hexagon className="size-4 shrink-0 text-emerald-300" />
          {t("nom.ref.alkaneTitle")}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t("nom.ref.alkaneNote")}</p>
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="border-b border-border/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="py-2 pr-3 font-semibold">{t("nom.ref.col.formula")}</th>
              <th className="py-2 pr-3 font-semibold">{t("nom.ref.col.name")}</th>
              <th className="py-2 font-semibold">{t("nom.ref.col.carbons")}</th>
            </tr>
          </thead>
          <tbody>
            {ALKANES.map((a) => (
              <tr key={a.formula} className="border-b border-border/20 last:border-0">
                <td className="py-2 pr-3 font-mono font-bold">{a.formula}</td>
                <td className="py-2 pr-3">{a.name}</td>
                <td className="py-2 text-muted-foreground">{a.carbons}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Main component ──────────────────────────────────────────────────────────

export function NomenclatureTrainer() {
  const { t } = useI18n();
  const { addXp } = useGame();

  const [tab, setTab] = useState<CategoryId | "reference">("ionic");
  const [category, setCategory] = useState<CategoryId>("ionic");
  const [dir, setDir] = useState<Direction>("toFormula");
  const [mode, setMode] = useState<AnswerMode>("mcq");
  const [phase, setPhase] = useState<Phase>("idle");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [typed, setTyped] = useState("");
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);

  const meta = CATEGORY_MAP[category];
  const q = phase === "playing" ? questions[qIndex] : undefined;
  const submitted = q !== undefined && q.result !== null;
  const answered = questions.reduce((acc, item) => acc + (item.result !== null ? 1 : 0), 0);
  const score = questions.reduce((acc, item) => acc + (item.result === true ? 1 : 0), 0);

  const startRound = () => {
    const round = buildRound(meta.pool, dir, mode);
    setQuestions(round);
    setQIndex(0);
    setSelected(null);
    setTyped("");
    setStreak(0);
    setBestStreak(0);
    setPhase(round.length > 0 ? "playing" : "idle");
  };

  const handleTabChange = (value: string) => {
    if (value === "reference") {
      setTab("reference");
      return;
    }
    const next = value as CategoryId;
    setTab(next);
    if (next !== category) {
      setCategory(next);
      setPhase("idle");
      setQuestions([]);
      setQIndex(0);
      setSelected(null);
      setTyped("");
      setStreak(0);
      setBestStreak(0);
    }
  };

  const finishAnswer = (correct: boolean, given: string) => {
    const current = questions[qIndex];
    if (!current || current.result !== null) return;
    setQuestions((prev) =>
      prev.map((item, i) => (i === qIndex ? { ...item, given, result: correct } : item))
    );
    if (correct) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      addXp(XP_PER_CORRECT); // XP once per question, only on correct answers
      toast.success(t("nom.toast.correct", { xp: XP_PER_CORRECT, streak: nextStreak }));
    } else {
      setStreak(0);
    }
  };

  const submitMcq = () => {
    const current = questions[qIndex];
    if (!current || selected === null || current.result !== null || current.options === null) return;
    const correctDisplay = current.dir === "toFormula" ? current.pair.formula : current.pair.name;
    const correct = current.options[selected] === correctDisplay;
    finishAnswer(correct, current.options[selected]);
  };

  const submitTyped = () => {
    const current = questions[qIndex];
    if (!current || current.result !== null) return;
    const raw = typed.trim();
    if (!raw) return;
    finishAnswer(typedIsCorrect(current.pair, current.dir, raw), raw);
  };

  const goNext = () => {
    if (phase !== "playing") return;
    if (qIndex + 1 >= questions.length) {
      setPhase("summary");
      const finalScore = questions.reduce((acc, item) => acc + (item.result === true ? 1 : 0), 0);
      toast.success(t("nom.toast.round", { score: finalScore, total: questions.length }));
    } else {
      setQIndex(qIndex + 1);
      setSelected(null);
      setTyped("");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/25 to-fuchsia-500/10 ring-1 ring-violet-400/40">
          <GraduationCap className="size-6 text-violet-300" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight">{t("module.nomenclature.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("nom.lead")}</p>
        </div>
      </div>

      {/* Category / reference tabs */}
      <Tabs value={tab} onValueChange={handleTabChange}>
        <TabsList className="grid h-auto w-full grid-cols-2 gap-1 rounded-xl p-1 sm:grid-cols-5">
          {CATEGORY_IDS.map((id) => {
            const c = CATEGORY_MAP[id];
            const Icon = c.icon;
            return (
              <TabsTrigger key={id} value={id} className="min-h-11 w-full px-3">
                <Icon className="size-4" />
                {t(c.labelKey)}
              </TabsTrigger>
            );
          })}
          <TabsTrigger value="reference" className="min-h-11 w-full px-3">
            <BookOpen className="size-4" />
            {t("nom.tab.reference")}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {tab === "reference" ? (
        <ReferenceSection t={t} />
      ) : phase === "idle" ? (
        /* ── Idle: round setup + rules ── */
        <div className="grid gap-4 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <div className="h-full rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
              <p className="text-sm text-muted-foreground">{t(meta.descKey)}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t("nom.setup")}</p>

              <div className="mt-5 space-y-4">
                <div>
                  <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    <Repeat2 className="size-3.5" />
                    {t("nom.dir.label")}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <ToggleButton
                      active={dir === "toFormula"}
                      icon={PenLine}
                      label={t("nom.dir.toFormula")}
                      onClick={() => setDir("toFormula")}
                    />
                    <ToggleButton
                      active={dir === "toName"}
                      icon={BookOpen}
                      label={t("nom.dir.toName")}
                      onClick={() => setDir("toName")}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    <ListChecks className="size-3.5" />
                    {t("nom.mode.label")}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <ToggleButton
                      active={mode === "mcq"}
                      icon={ListChecks}
                      label={t("nom.mode.mcq")}
                      onClick={() => setMode("mcq")}
                    />
                    <ToggleButton
                      active={mode === "typed"}
                      icon={PenLine}
                      label={t("nom.mode.typed")}
                      onClick={() => setMode("typed")}
                    />
                  </div>
                </div>

                <Button onClick={startRound} size="lg" className="min-h-11 w-full sm:w-auto">
                  {t("nom.start")}
                  <ArrowRight className="size-4" />
                </Button>
                <p className="text-xs text-muted-foreground">{t("nom.startHint")}</p>
              </div>
            </div>
          </div>
          <div className="lg:col-span-2">
            <RulesCard t={t} meta={meta} />
          </div>
        </div>
      ) : phase === "playing" && q ? (
        /* ── Playing ── */
        <div className="space-y-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className={chipClass}>
                  <Repeat2 className="size-3.5" />
                  {t(q.dir === "toFormula" ? "nom.dir.toFormula" : "nom.dir.toName")}
                </span>
                <span className={chipClass}>
                  {mode === "mcq" ? <ListChecks className="size-3.5" /> : <PenLine className="size-3.5" />}
                  {t(mode === "mcq" ? "nom.mode.mcq" : "nom.mode.typed")}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={chipClass}>
                  <Flame className="size-3.5 text-amber-400" />
                  {t("nom.streak")}&nbsp;<b className="text-foreground">{streak}</b>
                </span>
                <span className={chipClass}>
                  <CheckCircle2 className="size-3.5 text-emerald-400" />
                  {t("nom.score")}&nbsp;<b className="text-foreground">{score}</b>
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="shrink-0 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                {t("nom.questionOf", { n: qIndex + 1, total: questions.length })}
              </span>
              <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-background/60">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all duration-300"
                  style={{ width: `${Math.round((answered / Math.max(questions.length, 1)) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={qIndex}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.18 }}
            >
              <div className="space-y-5 rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    {t(q.dir === "toFormula" ? "nom.prompt.toFormula" : "nom.prompt.toName")}
                  </p>
                  <div
                    className={cn(
                      "break-words rounded-xl border border-border/40 bg-background/40 px-4 py-3 text-center",
                      q.dir === "toFormula"
                        ? "text-2xl font-extrabold sm:text-3xl"
                        : "font-mono text-3xl font-black tracking-wide sm:text-4xl"
                    )}
                  >
                    {q.dir === "toFormula" ? q.pair.name : q.pair.formula}
                  </div>
                </div>

                {q.options ? (
                  /* ── MCQ ── */
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">{t("nom.mcq.choose")}</p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {q.options.map((opt, i) => {
                        const isCorrect = opt === (q.dir === "toFormula" ? q.pair.formula : q.pair.name);
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={submitted}
                            onClick={() => setSelected(i)}
                            className={cn(
                              "flex min-h-11 w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors",
                              !submitted && selected === i && "border-primary bg-primary/15 text-primary",
                              !submitted && selected !== i && "border-border/60 bg-background/40 text-foreground hover:border-primary/40",
                              submitted && isCorrect && "border-emerald-500/60 bg-emerald-500/10 text-emerald-300",
                              submitted && !isCorrect && selected === i && "border-rose-500/60 bg-rose-500/10 text-rose-300",
                              submitted && !isCorrect && selected !== i && "border-border/40 bg-background/30 text-muted-foreground"
                            )}
                          >
                            <span className="flex size-6 shrink-0 items-center justify-center rounded-md border border-border/40 bg-background/50 font-mono text-xs font-bold">
                              {String.fromCharCode(65 + i)}
                            </span>
                            <span className={cn("min-w-0 flex-1 break-words", q.dir === "toFormula" && "font-mono")}>
                              {opt}
                            </span>
                            {submitted && isCorrect ? <CheckCircle2 className="size-4 shrink-0 text-emerald-400" /> : null}
                            {submitted && !isCorrect && selected === i ? <XCircle className="size-4 shrink-0 text-rose-400" /> : null}
                          </button>
                        );
                      })}
                    </div>
                    {!submitted ? (
                      <Button onClick={submitMcq} disabled={selected === null} className="min-h-11 w-full sm:w-auto">
                        {t("nom.check")}
                      </Button>
                    ) : null}
                  </div>
                ) : (
                  /* ── Typed input ── */
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      submitTyped();
                    }}
                    className="space-y-2"
                  >
                    <Input
                      value={typed}
                      onChange={(e) => setTyped(e.target.value)}
                      disabled={submitted}
                      placeholder={q.dir === "toFormula" ? t("nom.typePlaceholder.formula") : t("nom.typePlaceholder.name")}
                      aria-label={q.dir === "toFormula" ? t("nom.typePlaceholder.formula") : t("nom.typePlaceholder.name")}
                      autoCapitalize="off"
                      autoCorrect="off"
                      spellCheck={false}
                      className={cn("h-11 text-base", q.dir === "toFormula" && "font-mono")}
                    />
                    <p className="text-xs text-muted-foreground">
                      {q.dir === "toFormula" ? t("nom.typeNote.formula") : t("nom.typeNote.name")}
                    </p>
                    {!submitted ? (
                      <Button type="submit" disabled={!typed.trim()} className="min-h-11 w-full sm:w-auto">
                        {t("nom.check")}
                      </Button>
                    ) : null}
                  </form>
                )}

                {/* Feedback */}
                {submitted && q.result !== null ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.15 }}
                    className={cn(
                      "space-y-3 rounded-xl border p-4",
                      q.result ? "border-emerald-500/50 bg-emerald-500/10" : "border-rose-500/50 bg-rose-500/10"
                    )}
                  >
                    <div className={cn("flex items-center gap-2 text-sm font-bold", q.result ? "text-emerald-300" : "text-rose-300")}>
                      {q.result ? <CheckCircle2 className="size-4 shrink-0" /> : <XCircle className="size-4 shrink-0" />}
                      {t(q.result ? "nom.correct" : "nom.wrong")}
                    </div>
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
                      <span className="text-muted-foreground">{t("nom.answerLabel")}:</span>
                      <span className={cn("font-bold", q.dir === "toFormula" && "font-mono text-base")}>
                        {q.dir === "toFormula" ? q.pair.formula : q.pair.name}
                      </span>
                    </div>
                    {!q.result ? (
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
                        <span className="text-muted-foreground">{t("nom.yourAnswerLabel")}:</span>
                        <span className="break-words text-rose-300">{q.given}</span>
                      </div>
                    ) : null}
                    <div className="rounded-lg border border-border/40 bg-background/40 p-3 text-xs leading-relaxed text-muted-foreground">
                      <span className="font-bold text-foreground">{t("nom.whyLabel")}: </span>
                      {t(q.pair.whyKey)}
                    </div>
                    <Button onClick={goNext} className="min-h-11 w-full sm:w-auto">
                      {qIndex + 1 >= questions.length ? t("nom.finish") : t("nom.next")}
                      <ArrowRight className="size-4" />
                    </Button>
                  </motion.div>
                ) : null}
              </div>
            </motion.div>
          </AnimatePresence>

          <RulesCard t={t} meta={meta} />
        </div>
      ) : phase === "summary" ? (
        /* ── Round summary ── */
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
          <div className="space-y-5 rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/25 to-orange-500/10 ring-1 ring-amber-400/40">
                <Trophy className="size-6 text-amber-300" />
              </div>
              <div className="min-w-0">
                <h2 className="text-xl font-extrabold tracking-tight">{t("nom.summary.title")}</h2>
                <p className="text-sm text-muted-foreground">{t("nom.summary.score", { score, total: questions.length })}</p>
              </div>
              <div className="flex flex-wrap gap-2 sm:ml-auto">
                <span className={chipClass}>
                  <Flame className="size-3.5 text-amber-400" />
                  {t("nom.summary.bestStreak", { n: bestStreak })}
                </span>
                <span className={chipClass}>
                  <GraduationCap className="size-3.5 text-violet-400" />
                  {t("nom.summary.xp", { xp: score * XP_PER_CORRECT })}
                </span>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-muted-foreground">
              {score === questions.length
                ? t("nom.summary.msg.perfect")
                : score >= Math.ceil(questions.length * 0.6)
                  ? t("nom.summary.msg.good")
                  : t("nom.summary.msg.keep")}
            </p>

            <div>
              <h3 className="mb-2 text-sm font-bold">{t("nom.summary.review")}</h3>
              <ul className="space-y-2">
                {questions.map((item, i) => (
                  <li
                    key={item.pair.id}
                    className={cn(
                      "rounded-xl border p-3",
                      item.result ? "border-emerald-500/40 bg-emerald-500/5" : "border-rose-500/40 bg-rose-500/5"
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      {item.result ? (
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                      ) : (
                        <XCircle className="mt-0.5 size-4 shrink-0 text-rose-400" />
                      )}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                          <span className="rounded-md bg-background/60 px-1.5 py-0.5 font-mono text-[10px] font-bold text-muted-foreground">
                            {t("nom.summary.q", { n: i + 1 })}
                          </span>
                          <span className={cn("min-w-0 break-words", item.dir === "toName" && "font-mono")}>
                            {item.dir === "toFormula" ? item.pair.name : item.pair.formula}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {t("nom.yourAnswerLabel")}:{" "}
                          <span className={cn("break-words font-medium", item.result ? "text-emerald-300" : "text-rose-300")}>
                            {item.given ?? "—"}
                          </span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {t("nom.answerLabel")}:{" "}
                          <span className={cn("font-bold text-foreground", item.dir === "toFormula" && "font-mono")}>
                            {item.dir === "toFormula" ? item.pair.formula : item.pair.name}
                          </span>
                        </p>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          <span className="font-bold text-foreground">{t("nom.whyLabel")}: </span>
                          {t(item.pair.whyKey)}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button onClick={startRound} className="min-h-11 w-full sm:w-auto">
                <RotateCcw className="size-4" />
                {t("nom.summary.again")}
              </Button>
              <Button variant="outline" onClick={() => setPhase("idle")} className="min-h-11 w-full sm:w-auto">
                {t("nom.summary.change")}
              </Button>
            </div>
          </div>
        </motion.div>
      ) : null}
    </div>
  );
}
