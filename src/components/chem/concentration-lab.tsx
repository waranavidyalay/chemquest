"use client";

/**
 * Solution Concentration Lab
 *
 * Five calculators (molarity, molality, normality, dilution, mixing) with
 * Given → Formula → Substitution → Result step boxes, one worked example per
 * tool, a 6-question randomized practice set (±2% tolerance, +15 XP per
 * correct answer, awarded once per question) and a Learn reference tab.
 *
 * Hydration safety: Math.random() is used ONLY inside generateQuestions(),
 * which is called from useEffect / event handlers — never during render.
 */

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  AlertTriangle,
  Beaker,
  BookOpen,
  Calculator,
  CheckCircle2,
  Combine,
  Droplets,
  FlaskConical,
  Info,
  Lightbulb,
  ListOrdered,
  RotateCcw,
  Scale,
  Sigma,
  Target,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

// ─── Constants & data ────────────────────────────────────────────────────────

const XP_PER_Q = 15; // XP for each correct practice answer (once per question)
const TOL = 0.02; // ±2% tolerance on practice answers
const PRACTICE_COUNT = 6;

interface Solute {
  id: string;
  nameKey: string;
  mm: number; // exact molar mass, g/mol
}

const SOLUTES: Solute[] = [
  { id: "naoh", nameKey: "conc.solute.naoh", mm: 40.0 },
  { id: "nacl", nameKey: "conc.solute.nacl", mm: 58.44 },
  { id: "h2so4", nameKey: "conc.solute.h2so4", mm: 98.08 },
  { id: "koh", nameKey: "conc.solute.koh", mm: 56.11 },
  { id: "kmno4", nameKey: "conc.solute.kmno4", mm: 158.03 },
  { id: "cuso4", nameKey: "conc.solute.cuso4", mm: 159.61 }, // anhydrous
  { id: "cuso4h", nameKey: "conc.solute.cuso4h", mm: 249.68 }, // pentahydrate
  { id: "glucose", nameKey: "conc.solute.glucose", mm: 180.16 },
  { id: "caco3", nameKey: "conc.solute.caco3", mm: 100.09 },
  { id: "hcl", nameKey: "conc.solute.hcl", mm: 36.46 },
  { id: "kcl", nameKey: "conc.solute.kcl", mm: 74.55 },
];

interface FactorOption {
  id: string;
  labelKey: string;
  nf: number;
}

const FACTORS: FactorOption[] = [
  { id: "h2so4", labelKey: "conc.normality.factor.h2so4", nf: 2 },
  { id: "hcl", labelKey: "conc.normality.factor.hcl", nf: 1 },
  { id: "naoh", labelKey: "conc.normality.factor.naoh", nf: 1 },
  { id: "caoh2", labelKey: "conc.normality.factor.caoh2", nf: 2 },
  { id: "aloh3", labelKey: "conc.normality.factor.aloh3", nf: 3 },
  { id: "kmno4acid", labelKey: "conc.normality.factor.kmno4Acid", nf: 5 },
  { id: "kmno4basic", labelKey: "conc.normality.factor.kmno4Neutral", nf: 1 },
  { id: "na2co3", labelKey: "conc.normality.factor.na2co3", nf: 2 },
];

const TABS: { value: string; labelKey: string; icon: LucideIcon }[] = [
  { value: "molarity", labelKey: "conc.tab.molarity", icon: Calculator },
  { value: "molality", labelKey: "conc.tab.molality", icon: Scale },
  { value: "normality", labelKey: "conc.tab.normality", icon: Sigma },
  { value: "dilution", labelKey: "conc.tab.dilution", icon: Droplets },
  { value: "mixing", labelKey: "conc.tab.mixing", icon: Combine },
  { value: "practice", labelKey: "conc.tab.practice", icon: Target },
  { value: "learn", labelKey: "conc.tab.learn", icon: BookOpen },
];

const LEARN_ROWS: { termKey: string; meaningKey: string; formula: string; unit: string; tempKey: string; useKey: string }[] = [
  { termKey: "conc.learn.term.M", meaningKey: "conc.learn.meaning.M", formula: "M = n ÷ V(L)", unit: "mol/L", tempKey: "conc.learn.temp.M", useKey: "conc.learn.use.M" },
  { termKey: "conc.learn.term.m", meaningKey: "conc.learn.meaning.m", formula: "m = n ÷ kg(solvent)", unit: "mol/kg", tempKey: "conc.learn.temp.m", useKey: "conc.learn.use.m" },
  { termKey: "conc.learn.term.N", meaningKey: "conc.learn.meaning.N", formula: "N = M × n-factor", unit: "eq/L", tempKey: "conc.learn.temp.N", useKey: "conc.learn.use.N" },
  { termKey: "conc.learn.term.wv", meaningKey: "conc.learn.meaning.wv", formula: "% w/v = (g ÷ 100 mL) × 100", unit: "g/100 mL", tempKey: "conc.learn.temp.wv", useKey: "conc.learn.use.wv" },
  { termKey: "conc.learn.term.ww", meaningKey: "conc.learn.meaning.ww", formula: "% w/w = (g ÷ 100 g) × 100", unit: "g/100 g", tempKey: "conc.learn.temp.ww", useKey: "conc.learn.use.ww" },
];

const WHEN_CARDS: { key: string; termKey: string }[] = [
  { key: "conc.learn.when.M", termKey: "conc.learn.term.M" },
  { key: "conc.learn.when.m", termKey: "conc.learn.term.m" },
  { key: "conc.learn.when.N", termKey: "conc.learn.term.N" },
  { key: "conc.learn.when.percent", termKey: "conc.learn.term.wv" },
];

const RECIPE_KEYS: string[] = [
  "conc.learn.recipe.naoh",
  "conc.learn.recipe.koh",
  "conc.learn.recipe.nacl",
  "conc.learn.recipe.hcl",
  "conc.learn.recipe.h2so4",
  "conc.learn.recipe.cuso4",
  "conc.learn.recipe.glucose",
  "conc.learn.recipe.kmno4",
  "conc.learn.recipe.na2co3",
];

// ─── Numeric helpers ─────────────────────────────────────────────────────────

/** Parse a string field; returns null when blank or not a finite number. */
function num(s: string): number | null {
  const t = s.trim();
  if (t === "") return null;
  const v = Number(t);
  return Number.isFinite(v) ? v : null;
}

/** Fixed decimals with trailing zeros trimmed: fmt(0.83333) → "0.8333". */
function fmt(x: number, dp = 4): string {
  return Number(x.toFixed(dp)).toString();
}

const round2 = (x: number): number => Math.round(x * 100) / 100;
const round4 = (x: number): number => Math.round(x * 10000) / 10000;

function randChoice<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ─── Shared types ────────────────────────────────────────────────────────────

interface StepData {
  labelKey: string;
  value: string; // numeric substitution / formula, kept inline
}

type MolarField = "M" | "n" | "v";

type MolarSolve =
  | { kind: "ok"; field: MolarField; M: number; n: number; vL: number; steps: StepData[] }
  | { kind: "hint" }
  | { kind: "error" };

type DilutionField = "M1" | "V1" | "M2" | "V2";

type DilutionSolve =
  | { kind: "ok"; field: DilutionField; M1: number; V1: number; M2: number; V2: number; steps: StepData[] }
  | { kind: "hint" }
  | { kind: "error" };

type PracticeType = "molarity" | "molality" | "normality" | "dilution" | "mixing" | "mass";

interface PracticeQ {
  id: string;
  type: PracticeType;
  promptKey: string;
  vars: Record<string, string | number>;
  nameKey?: string; // translated into the {solute} variable at render time
  answer: number;
  unit: string;
  steps: StepData[];
  input: string;
  submitted: boolean;
  correct: boolean;
  xpGiven: boolean;
}

const DILUTION_LABELS: Record<DilutionField, { labelKey: string; unit: string }> = {
  M1: { labelKey: "conc.dilution.m1", unit: "mol/L" },
  V1: { labelKey: "conc.dilution.v1", unit: "mL" },
  M2: { labelKey: "conc.dilution.m2", unit: "mol/L" },
  V2: { labelKey: "conc.dilution.v2", unit: "mL" },
};

// ─── Presentational building blocks ─────────────────────────────────────────

function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function Field({
  label,
  unit,
  hint,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  unit?: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const v = num(value);
  const bad = v !== null && v <= 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <Label className="text-xs font-semibold text-muted-foreground">
          {label}
          {unit ? <span className="ml-1 font-mono font-normal opacity-70">({unit})</span> : null}
        </Label>
      </div>
      <Input
        type="number"
        inputMode="decimal"
        min="0"
        step="any"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={cn("h-11 w-full font-mono text-base", bad && "border-rose-500/60 focus-visible:ring-rose-500/40")}
      />
      {hint ? <p className="text-[11px] leading-snug text-muted-foreground/80">{hint}</p> : null}
    </div>
  );
}

function SolutePicker({
  label,
  hint,
  value,
  onChange,
  items,
}: {
  label: string;
  hint: string;
  value: string;
  onChange: (v: string) => void;
  items: { id: string; label: string; mm: number }[];
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold text-muted-foreground">{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-11 w-full" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((s) => (
            <SelectItem key={s.id} value={s.id} className="py-2.5">
              {s.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="text-[11px] leading-snug text-muted-foreground/80">{hint}</p>
    </div>
  );
}

function ResultCard({
  label,
  value,
  unit,
  hint,
  className,
}: {
  label: string;
  value: string;
  unit: string;
  hint?: string;
  className?: string;
}) {
  return (
    <Reveal className={cn("rounded-2xl border border-emerald-500/40 bg-emerald-500/5 p-4", className)}>
      <div className="text-xs font-bold uppercase tracking-wide text-emerald-400/80">{label}</div>
      <div className="mt-1 flex flex-wrap items-baseline gap-2">
        <span className="text-3xl font-black text-emerald-300">{value}</span>
        <span className="font-mono text-sm text-muted-foreground">{unit}</span>
      </div>
      {hint ? <p className="mt-1 font-mono text-xs text-muted-foreground">{hint}</p> : null}
    </Reveal>
  );
}

function StepBox({
  title,
  steps,
  translate,
  className,
}: {
  title: string;
  steps: StepData[];
  translate: (key: string) => string;
  className?: string;
}) {
  return (
    <Reveal className={cn("rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur", className)}>
      <div className="mb-2 flex items-center gap-2 text-sm font-bold">
        <ListOrdered className="size-4 text-primary" />
        {title}
      </div>
      <ol className="space-y-2">
        {steps.map((s, i) => (
          <li
            key={i}
            className="flex flex-col gap-1 rounded-lg border border-border/40 bg-background/40 px-3 py-2 sm:flex-row sm:items-baseline sm:gap-3"
          >
            <span className="shrink-0 text-[11px] font-bold uppercase tracking-wide text-muted-foreground sm:w-24">
              {translate(s.labelKey)}
            </span>
            <span className="break-words font-mono text-[13px] leading-relaxed text-foreground/90">{s.value}</span>
          </li>
        ))}
      </ol>
    </Reveal>
  );
}

function ExampleCard({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4">
      <div className="mb-1.5 flex items-center gap-2 text-sm font-bold text-amber-400">
        <Lightbulb className="size-4" />
        {title}
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
    </div>
  );
}

function ErrorNote({
  text,
  tone = "info",
  className,
}: {
  text: string;
  tone?: "info" | "warn";
  className?: string;
}) {
  if (!text) return null;
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-xl border p-3 text-xs leading-relaxed sm:text-sm",
        tone === "info"
          ? "border-border/50 bg-background/40 text-muted-foreground"
          : "border-amber-500/40 bg-amber-500/5 text-amber-300",
        className
      )}
    >
      {tone === "info" ? <Info className="mt-0.5 size-4 shrink-0 text-primary" /> : <AlertTriangle className="mt-0.5 size-4 shrink-0" />}
      <span>{text}</span>
    </div>
  );
}

function ToolCard({
  icon,
  title,
  intro,
  children,
}: {
  icon: ReactNode;
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
      <div className="mb-1 flex items-center gap-2 text-lg font-bold">
        <span className="text-primary">{icon}</span>
        {title}
      </div>
      {intro ? <p className="mb-4 mt-1 text-sm leading-relaxed text-muted-foreground">{intro}</p> : null}
      {children}
    </div>
  );
}

// ─── Practice set generation (client-only: uses Math.random) ────────────────

function generateQuestions(): PracticeQ[] {
  const base = { input: "", submitted: false, correct: false, xpGiven: false };
  const given = (value: string): StepData => ({ labelKey: "conc.steps.given", value });
  const formula = (value: string): StepData => ({ labelKey: "conc.steps.formula", value });
  const subst = (value: string): StepData => ({ labelKey: "conc.steps.substitution", value });
  const result = (value: string): StepData => ({ labelKey: "conc.steps.result", value });

  // Q1 — molarity from mass + volume
  const s1 = randChoice(SOLUTES);
  const n1 = randChoice([0.05, 0.1, 0.15, 0.2, 0.25, 0.5]);
  const vol1 = randChoice([100, 200, 250, 500, 1000, 2000]);
  const mass1 = round2(s1.mm * n1);
  const nDisp1 = mass1 / s1.mm;
  const vL1 = vol1 / 1000;
  const ans1 = round4(nDisp1 / vL1);

  // Q2 — molality from mass + solvent mass
  const s2 = randChoice(SOLUTES);
  const n2 = randChoice([0.1, 0.2, 0.25, 0.5]);
  const solv2 = randChoice([100, 200, 250, 500, 1000]);
  const mass2 = round2(s2.mm * n2);
  const nDisp2 = mass2 / s2.mm;
  const kg2 = solv2 / 1000;
  const ans2 = round4(nDisp2 / kg2);

  // Q3 — normality from molarity + n-factor
  const f3 = randChoice(FACTORS);
  const m3 = randChoice([0.05, 0.1, 0.2, 0.25, 0.5, 1]);
  const ans3 = round4(m3 * f3.nf);

  // Q4 — dilution: find V1 from M1, M2, V2
  let m4 = 2;
  let m42 = 0.5;
  let v24 = 250;
  let v14 = 62.5;
  for (let i = 0; i < 50; i++) {
    m4 = randChoice([1, 2, 4, 6, 10]);
    m42 = randChoice([0.1, 0.2, 0.25, 0.5]);
    v24 = randChoice([100, 250, 500, 1000]);
    v14 = (m42 * v24) / m4;
    if (v14 >= 5 && v14 <= v24 / 2 && Number.isInteger(round2(v14) * 10)) break;
  }
  v14 = round2(v14);
  const water4 = round2(v24 - v14);

  // Q5 — mixing two solutions
  let m5 = 0.5;
  let v5 = 100;
  let m52 = 1;
  let v52 = 200;
  for (let i = 0; i < 50; i++) {
    m5 = randChoice([0.1, 0.2, 0.25, 0.5, 0.75, 1, 1.5, 2]);
    m52 = randChoice([0.1, 0.2, 0.25, 0.5, 0.75, 1, 1.5, 2]);
    v5 = randChoice([50, 100, 150, 200, 250]);
    v52 = randChoice([50, 100, 150, 200, 250]);
    if (m5 !== m52 && v5 !== v52) break;
  }
  const ans5 = round4((m5 * v5 + m52 * v52) / (v5 + v52));

  // Q6 — mass required for a target molarity + volume
  const s6 = randChoice(SOLUTES);
  const m6 = randChoice([0.05, 0.1, 0.2, 0.25, 0.5, 1]);
  const vol6 = randChoice([100, 250, 500, 1000, 2000]);
  const n6 = (m6 * vol6) / 1000;
  const ans6 = round2(n6 * s6.mm);

  return [
    {
      ...base,
      id: "p1",
      type: "molarity",
      promptKey: "conc.practice.q.molarity",
      vars: { mass: fmt(mass1, 2), vol: vol1 },
      nameKey: s1.nameKey,
      answer: ans1,
      unit: "mol/L",
      steps: [
        given(`mass = ${fmt(mass1, 2)} g · MM = ${s1.mm} g/mol · V = ${vol1} mL = ${fmt(vL1, 4)} L`),
        formula("n = mass ÷ MM ;  M = n ÷ V(L)"),
        subst(`n = ${fmt(mass1, 2)} ÷ ${s1.mm} = ${fmt(nDisp1)} mol ;  M = ${fmt(nDisp1)} ÷ ${fmt(vL1, 4)} = ${fmt(ans1)} mol/L`),
        result(`M = ${fmt(ans1)} mol/L`),
      ],
    },
    {
      ...base,
      id: "p2",
      type: "molality",
      promptKey: "conc.practice.q.molality",
      vars: { mass: fmt(mass2, 2), solvent: solv2 },
      nameKey: s2.nameKey,
      answer: ans2,
      unit: "mol/kg",
      steps: [
        given(`mass = ${fmt(mass2, 2)} g · MM = ${s2.mm} g/mol · solvent = ${solv2} g = ${fmt(kg2, 4)} kg`),
        formula("n = mass ÷ MM ;  m = n ÷ kg(solvent)"),
        subst(`n = ${fmt(mass2, 2)} ÷ ${s2.mm} = ${fmt(nDisp2)} mol ;  m = ${fmt(nDisp2)} ÷ ${fmt(kg2, 4)} = ${fmt(ans2)} mol/kg`),
        result(`m = ${fmt(ans2)} mol/kg`),
      ],
    },
    {
      ...base,
      id: "p3",
      type: "normality",
      promptKey: "conc.practice.q.normality",
      vars: { m: m3, nf: f3.nf },
      nameKey: f3.labelKey,
      answer: ans3,
      unit: "eq/L",
      steps: [
        given(`M = ${fmt(m3, 2)} mol/L · n-factor = ${f3.nf}`),
        formula("N = M × n-factor"),
        subst(`N = ${fmt(m3, 2)} × ${f3.nf} = ${fmt(ans3)} eq/L`),
        result(`N = ${fmt(ans3)} N`),
      ],
    },
    {
      ...base,
      id: "p4",
      type: "dilution",
      promptKey: "conc.practice.q.dilution",
      vars: { m1: m4, m2: m42, v2: v24 },
      answer: v14,
      unit: "mL",
      steps: [
        given(`M₁ = ${fmt(m4, 2)} M · M₂ = ${fmt(m42, 2)} M · V₂ = ${v24} mL`),
        formula("M₁V₁ = M₂V₂  →  V₁ = M₂V₂ ÷ M₁"),
        subst(`V₁ = ${fmt(m42, 2)} × ${v24} ÷ ${fmt(m4, 2)} = ${fmt(v14)} mL`),
        result(`V₁ = ${fmt(v14)} mL ;  water = V₂ − V₁ = ${fmt(water4)} mL`),
      ],
    },
    {
      ...base,
      id: "p5",
      type: "mixing",
      promptKey: "conc.practice.q.mixing",
      vars: { v1: v5, m1: m5, v2: v52, m2: m52 },
      answer: ans5,
      unit: "mol/L",
      steps: [
        given(`M₁V₁ = ${fmt(m5, 2)} × ${v5} · M₂V₂ = ${fmt(m52, 2)} × ${v52}`),
        formula("M_final = (M₁V₁ + M₂V₂) ÷ (V₁ + V₂)"),
        subst(`M_final = (${fmt(m5 * v5, 2)} + ${fmt(m52 * v52, 2)}) ÷ ${fmt(v5 + v52, 2)} = ${fmt(ans5)} mol/L`),
        result(`M_final = ${fmt(ans5)} mol/L`),
      ],
    },
    {
      ...base,
      id: "p6",
      type: "mass",
      promptKey: "conc.practice.q.mass",
      vars: { vol: vol6, m: m6 },
      nameKey: s6.nameKey,
      answer: ans6,
      unit: "g",
      steps: [
        given(`M = ${fmt(m6, 2)} mol/L · V = ${vol6} mL = ${fmt(vol6 / 1000, 4)} L · MM = ${s6.mm} g/mol`),
        formula("n = M × V(L) ;  mass = n × MM"),
        subst(`n = ${fmt(m6, 2)} × ${fmt(vol6 / 1000, 4)} = ${fmt(n6)} mol ;  mass = ${fmt(n6)} × ${s6.mm} = ${fmt(ans6, 2)} g`),
        result(`mass = ${fmt(ans6, 2)} g`),
      ],
    },
  ];
}

// ─── Main component ──────────────────────────────────────────────────────────

export function ConcentrationLab() {
  const { t } = useI18n();
  const { addXp } = useGame();

  // Molarity tool state
  const [mSoluteId, setMSoluteId] = useState("naoh");
  const [mMode, setMMode] = useState<"direct" | "solve">("direct");
  const [mMass, setMMass] = useState("4");
  const [mMm, setMMm] = useState("40");
  const [mVol, setMVol] = useState("1000");
  const [sM, setSM] = useState("");
  const [sN, setSN] = useState("0.25");
  const [sV, setSV] = useState("500");

  // Molality tool state
  const [moSoluteId, setMoSoluteId] = useState("glucose");
  const [moMass, setMoMass] = useState("18.02");
  const [moMm, setMoMm] = useState("180.16");
  const [moSolvent, setMoSolvent] = useState("500");

  // Normality tool state
  const [nSoluteId, setNSoluteId] = useState("h2so4");
  const [nMm, setNMm] = useState("98.08");
  const [nMolarity, setNMolarity] = useState("0.1");
  const [nFactorId, setNFactorId] = useState("h2so4");

  // Dilution tool state
  const [dM1, setDM1] = useState("2");
  const [dV1, setDV1] = useState("");
  const [dM2, setDM2] = useState("0.5");
  const [dV2, setDV2] = useState("250");

  // Mixing tool state
  const [mixM1, setMixM1] = useState("0.5");
  const [mixV1, setMixV1] = useState("100");
  const [mixM2, setMixM2] = useState("1");
  const [mixV2, setMixV2] = useState("200");

  // Practice state (generated client-side only)
  const [questions, setQuestions] = useState<PracticeQ[]>([]);
  useEffect(() => {
    setTimeout(() => setQuestions(generateQuestions()), 0);
  }, []);

  const regenerate = useCallback(() => {
    setQuestions(generateQuestions());
  }, []);

  const updateInput = useCallback((id: string, v: string) => {
    setQuestions((prev) => prev.map((x) => (x.id === id ? { ...x, input: v } : x)));
  }, []);

  const checkAnswer = useCallback(
    (q: PracticeQ) => {
      const v = num(q.input);
      if (v === null || v < 0) return;
      const isCorrect = Math.abs(v - q.answer) <= Math.abs(q.answer) * TOL;
      if (isCorrect && !q.xpGiven) {
        addXp(XP_PER_Q);
        toast.success(t("conc.practice.toast.correct", { xp: XP_PER_Q }));
      } else if (!isCorrect) {
        toast.error(t("conc.practice.toast.wrong"));
      }
      setQuestions((prev) =>
        prev.map((x) =>
          x.id === q.id ? { ...x, submitted: true, correct: isCorrect, xpGiven: x.xpGiven || isCorrect } : x
        )
      );
    },
    [addXp, t]
  );

  const score = questions.filter((q) => q.correct).length;

  const promptOf = useCallback(
    (q: PracticeQ): string =>
      t(q.promptKey, { ...q.vars, ...(q.nameKey ? { solute: t(q.nameKey) } : {}) }),
    [t]
  );

  const soluteItems = useMemo(
    () => SOLUTES.map((s) => ({ id: s.id, label: t(s.nameKey), mm: s.mm })),
    [t]
  );

  const handleSolute = (
    setSolute: (id: string) => void,
    setMm: (mm: string) => void
  ) => (id: string) => {
    setSolute(id);
    const s = SOLUTES.find((x) => x.id === id);
    if (s) setMm(String(s.mm));
  };

  // ── Molarity: direct mode (mass + volume → M) ──
  const molarDirect = useMemo(() => {
    const mass = num(mMass);
    const mm = num(mMm);
    const vm = num(mVol);
    if (mass !== null && mm !== null && vm !== null && mass > 0 && mm > 0 && vm > 0) {
      const n = mass / mm;
      const vL = vm / 1000;
      const M = n / vL;
      const steps: StepData[] = [
        { labelKey: "conc.steps.given", value: `mass = ${fmt(mass, 2)} g · MM = ${fmt(mm, 2)} g/mol · V = ${fmt(vm, 2)} mL = ${fmt(vL, 4)} L` },
        { labelKey: "conc.steps.formula", value: "n = mass ÷ MM ;  M = n ÷ V(L)" },
        { labelKey: "conc.steps.substitution", value: `n = ${fmt(mass, 2)} ÷ ${fmt(mm, 2)} = ${fmt(n)} mol ;  M = ${fmt(n)} ÷ ${fmt(vL, 4)} = ${fmt(M)} mol/L` },
        { labelKey: "conc.steps.result", value: `M = ${fmt(M)} mol/L` },
      ];
      return { ok: true as const, n, vL, M, steps };
    }
    const touched = [mMass, mMm, mVol].some((s) => s.trim() !== "");
    const invalid = [mMass, mMm, mVol].some((s) => {
      const v = num(s);
      return s.trim() !== "" && (v === null || v <= 0);
    });
    return touched ? { ok: false as const, invalid } : null;
  }, [mMass, mMm, mVol]);

  // ── Molarity: solve-for-missing mode (any two of M / n / V) ──
  const molarSolve = useMemo<MolarSolve | null>(() => {
    if (mMode !== "solve") return null;
    const M = num(sM);
    const n = num(sN);
    const vRaw = num(sV);
    const vL = vRaw !== null ? vRaw / 1000 : null;
    const blanks = [sM.trim() === "", sN.trim() === "", sV.trim() === ""].filter(Boolean).length;
    if (blanks !== 1) return { kind: "hint" };
    const givenVals = [M, n, vL].filter((x): x is number => x !== null);
    if (givenVals.some((x) => x <= 0)) return { kind: "error" };
    if (M === null && n !== null && vL !== null) {
      const Mc = n / vL;
      return {
        kind: "ok",
        field: "M",
        M: Mc,
        n,
        vL,
        steps: [
          { labelKey: "conc.steps.given", value: `n = ${fmt(n)} mol · V = ${fmt(vL * 1000, 2)} mL = ${fmt(vL, 4)} L` },
          { labelKey: "conc.steps.formula", value: "M = n ÷ V(L)" },
          { labelKey: "conc.steps.substitution", value: `M = ${fmt(n)} ÷ ${fmt(vL, 4)} = ${fmt(Mc)} mol/L` },
          { labelKey: "conc.steps.result", value: `M = ${fmt(Mc)} mol/L` },
        ],
      };
    }
    if (n === null && M !== null && vL !== null) {
      const nc = M * vL;
      return {
        kind: "ok",
        field: "n",
        M,
        n: nc,
        vL,
        steps: [
          { labelKey: "conc.steps.given", value: `M = ${fmt(M, 4)} mol/L · V = ${fmt(vL * 1000, 2)} mL = ${fmt(vL, 4)} L` },
          { labelKey: "conc.steps.formula", value: "n = M × V(L)" },
          { labelKey: "conc.steps.substitution", value: `n = ${fmt(M, 4)} × ${fmt(vL, 4)} = ${fmt(nc)} mol` },
          { labelKey: "conc.steps.result", value: `n = ${fmt(nc)} mol` },
        ],
      };
    }
    if (vL === null && M !== null && n !== null) {
      const vLc = n / M;
      return {
        kind: "ok",
        field: "v",
        M,
        n,
        vL: vLc,
        steps: [
          { labelKey: "conc.steps.given", value: `n = ${fmt(n)} mol · M = ${fmt(M, 4)} mol/L` },
          { labelKey: "conc.steps.formula", value: "V(L) = n ÷ M ;  V(mL) = V(L) × 1000" },
          { labelKey: "conc.steps.substitution", value: `V = ${fmt(n)} ÷ ${fmt(M, 4)} = ${fmt(vLc, 6)} L = ${fmt(vLc * 1000, 2)} mL` },
          { labelKey: "conc.steps.result", value: `V = ${fmt(vLc * 1000, 2)} mL` },
        ],
      };
    }
    return { kind: "hint" };
  }, [mMode, sM, sN, sV]);

  // Mass required for the current moles in solve mode
  const massNeeded = useMemo(() => {
    if (mMode !== "solve") return null;
    const mm = num(mMm);
    const n = molarSolve !== null && molarSolve.kind === "ok" ? molarSolve.n : num(sN);
    if (mm === null || mm <= 0 || n === null || n <= 0) return null;
    return { n, mm, mass: n * mm };
  }, [mMode, molarSolve, mMm, sN]);

  // ── Molality ──
  const molality = useMemo(() => {
    const mass = num(moMass);
    const mm = num(moMm);
    const solv = num(moSolvent);
    if (mass !== null && mm !== null && solv !== null && mass > 0 && mm > 0 && solv > 0) {
      const n = mass / mm;
      const kg = solv / 1000;
      const m = n / kg;
      const steps: StepData[] = [
        { labelKey: "conc.steps.given", value: `mass = ${fmt(mass, 2)} g · MM = ${fmt(mm, 2)} g/mol · solvent = ${fmt(solv, 2)} g = ${fmt(kg, 4)} kg` },
        { labelKey: "conc.steps.formula", value: "n = mass ÷ MM ;  m = n ÷ kg(solvent)" },
        { labelKey: "conc.steps.substitution", value: `n = ${fmt(mass, 2)} ÷ ${fmt(mm, 2)} = ${fmt(n)} mol ;  m = ${fmt(n)} ÷ ${fmt(kg, 4)} = ${fmt(m)} mol/kg` },
        { labelKey: "conc.steps.result", value: `m = ${fmt(m)} mol/kg` },
      ];
      return { ok: true as const, n, kg, m, steps };
    }
    const touched = [moMass, moMm, moSolvent].some((s) => s.trim() !== "");
    const invalid = [moMass, moMm, moSolvent].some((s) => {
      const v = num(s);
      return s.trim() !== "" && (v === null || v <= 0);
    });
    return touched ? { ok: false as const, invalid } : null;
  }, [moMass, moMm, moSolvent]);

  // ── Normality ──
  const normality = useMemo(() => {
    const M = num(nMolarity);
    const mm = num(nMm);
    const f = FACTORS.find((x) => x.id === nFactorId);
    if (M !== null && mm !== null && f !== undefined && M > 0 && mm > 0) {
      const N = M * f.nf;
      const eqMass = mm / f.nf;
      const steps: StepData[] = [
        { labelKey: "conc.steps.given", value: `M = ${fmt(M, 2)} mol/L · n-factor = ${f.nf}` },
        { labelKey: "conc.steps.formula", value: "N = M × n-factor ;  equivalent mass = MM ÷ n-factor" },
        { labelKey: "conc.steps.substitution", value: `N = ${fmt(M, 2)} × ${f.nf} = ${fmt(N)} eq/L ;  eq. mass = ${fmt(mm, 2)} ÷ ${f.nf} = ${fmt(eqMass, 2)} g/eq` },
        { labelKey: "conc.steps.result", value: `N = ${fmt(N)} N · equivalent mass = ${fmt(eqMass, 2)} g/eq` },
      ];
      return { ok: true as const, N, eqMass, steps };
    }
    const touched = [nMolarity, nMm].some((s) => s.trim() !== "");
    const invalid = [nMolarity, nMm].some((s) => {
      const v = num(s);
      return s.trim() !== "" && (v === null || v <= 0);
    });
    return touched ? { ok: false as const, invalid } : null;
  }, [nMolarity, nMm, nFactorId]);

  // ── Dilution (M1V1 = M2V2, solve the blank field) ──
  const dilution = useMemo<DilutionSolve>(() => {
    const M1 = num(dM1);
    const V1 = num(dV1);
    const M2 = num(dM2);
    const V2 = num(dV2);
    const blanks = [dM1, dV1, dM2, dV2].filter((s) => s.trim() === "").length;
    if (blanks !== 1) return { kind: "hint" };
    const givenVals = [M1, V1, M2, V2].filter((x): x is number => x !== null);
    if (givenVals.some((x) => x <= 0)) return { kind: "error" };
    if (V1 === null && M1 !== null && M2 !== null && V2 !== null) {
      const v = (M2 * V2) / M1;
      return {
        kind: "ok",
        field: "V1",
        M1,
        V1: v,
        M2,
        V2,
        steps: [
          { labelKey: "conc.steps.given", value: `M₁ = ${fmt(M1, 4)} M · M₂ = ${fmt(M2, 4)} M · V₂ = ${fmt(V2, 2)} mL` },
          { labelKey: "conc.steps.formula", value: "M₁V₁ = M₂V₂  →  V₁ = M₂V₂ ÷ M₁" },
          { labelKey: "conc.steps.substitution", value: `V₁ = ${fmt(M2, 4)} × ${fmt(V2, 2)} ÷ ${fmt(M1, 4)} = ${fmt(v)} mL` },
          { labelKey: "conc.steps.result", value: `V₁ = ${fmt(v)} mL ;  water = V₂ − V₁ = ${fmt(V2 - v)} mL` },
        ],
      };
    }
    if (M1 === null && V1 !== null && M2 !== null && V2 !== null) {
      const m = (M2 * V2) / V1;
      return {
        kind: "ok",
        field: "M1",
        M1: m,
        V1,
        M2,
        V2,
        steps: [
          { labelKey: "conc.steps.given", value: `V₁ = ${fmt(V1, 2)} mL · M₂ = ${fmt(M2, 4)} M · V₂ = ${fmt(V2, 2)} mL` },
          { labelKey: "conc.steps.formula", value: "M₁V₁ = M₂V₂  →  M₁ = M₂V₂ ÷ V₁" },
          { labelKey: "conc.steps.substitution", value: `M₁ = ${fmt(M2, 4)} × ${fmt(V2, 2)} ÷ ${fmt(V1, 2)} = ${fmt(m)} M` },
          { labelKey: "conc.steps.result", value: `M₁ = ${fmt(m)} M` },
        ],
      };
    }
    if (M2 === null && M1 !== null && V1 !== null && V2 !== null) {
      const m = (M1 * V1) / V2;
      return {
        kind: "ok",
        field: "M2",
        M1,
        V1,
        M2: m,
        V2,
        steps: [
          { labelKey: "conc.steps.given", value: `M₁ = ${fmt(M1, 4)} M · V₁ = ${fmt(V1, 2)} mL · V₂ = ${fmt(V2, 2)} mL` },
          { labelKey: "conc.steps.formula", value: "M₁V₁ = M₂V₂  →  M₂ = M₁V₁ ÷ V₂" },
          { labelKey: "conc.steps.substitution", value: `M₂ = ${fmt(M1, 4)} × ${fmt(V1, 2)} ÷ ${fmt(V2, 2)} = ${fmt(m)} M` },
          { labelKey: "conc.steps.result", value: `M₂ = ${fmt(m)} M` },
        ],
      };
    }
    if (V2 === null && M1 !== null && V1 !== null && M2 !== null) {
      const v = (M1 * V1) / M2;
      return {
        kind: "ok",
        field: "V2",
        M1,
        V1,
        M2,
        V2: v,
        steps: [
          { labelKey: "conc.steps.given", value: `M₁ = ${fmt(M1, 4)} M · V₁ = ${fmt(V1, 2)} mL · M₂ = ${fmt(M2, 4)} M` },
          { labelKey: "conc.steps.formula", value: "M₁V₁ = M₂V₂  →  V₂ = M₁V₁ ÷ M₂" },
          { labelKey: "conc.steps.substitution", value: `V₂ = ${fmt(M1, 4)} × ${fmt(V1, 2)} ÷ ${fmt(M2, 4)} = ${fmt(v)} mL` },
          { labelKey: "conc.steps.result", value: `V₂ = ${fmt(v)} mL ;  water = V₂ − V₁ = ${fmt(v - V1)} mL` },
        ],
      };
    }
    return { kind: "hint" };
  }, [dM1, dV1, dM2, dV2]);

  // ── Mixing ──
  const mixing = useMemo(() => {
    const M1 = num(mixM1);
    const V1 = num(mixV1);
    const M2 = num(mixM2);
    const V2 = num(mixV2);
    if (
      M1 !== null && V1 !== null && M2 !== null && V2 !== null &&
      M1 > 0 && V1 > 0 && M2 > 0 && V2 > 0
    ) {
      const nTot = (M1 * V1 + M2 * V2) / 1000;
      const vTot = (V1 + V2) / 1000;
      const Mf = nTot / vTot;
      const steps: StepData[] = [
        { labelKey: "conc.steps.given", value: `M₁V₁ = ${fmt(M1, 4)} × ${fmt(V1, 2)} · M₂V₂ = ${fmt(M2, 4)} × ${fmt(V2, 2)}` },
        { labelKey: "conc.steps.formula", value: "M_final = (M₁V₁ + M₂V₂) ÷ (V₁ + V₂)" },
        { labelKey: "conc.steps.substitution", value: `M_final = (${fmt(M1 * V1, 2)} + ${fmt(M2 * V2, 2)}) ÷ ${fmt(V1 + V2, 2)} = ${fmt(Mf)} mol/L` },
        { labelKey: "conc.steps.result", value: `M_final = ${fmt(Mf)} mol/L · n₁+n₂ = ${fmt(nTot)} mol · V₁+V₂ = ${fmt(vTot, 4)} L` },
      ];
      return { ok: true as const, Mf, nTot, vTot, steps };
    }
    const touched = [mixM1, mixV1, mixM2, mixV2].some((s) => s.trim() !== "");
    const invalid = [mixM1, mixV1, mixM2, mixV2].some((s) => {
      const v = num(s);
      return s.trim() !== "" && (v === null || v <= 0);
    });
    return touched ? { ok: false as const, invalid } : null;
  }, [mixM1, mixV1, mixM2, mixV2]);

  const soluteProps = { items: soluteItems, label: t("conc.common.solute"), hint: t("conc.common.soluteHint") };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/10 ring-1 ring-cyan-400/40">
          <FlaskConical className="size-6 text-cyan-400" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight">{t("module.concentration.title")}</h1>
          <p className="text-sm leading-snug text-muted-foreground">{t("conc.header.lead")}</p>
        </div>
      </div>

      <Tabs defaultValue="molarity" className="w-full gap-4">
        <TabsList className="grid h-auto w-full grid-cols-4 gap-1 rounded-xl bg-muted/50 p-1 sm:grid-cols-7">
          {TABS.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="min-h-11 flex-col gap-0.5 rounded-lg px-1 py-1.5 text-[11px] leading-tight sm:flex-row sm:gap-1.5 sm:px-2 sm:text-xs"
            >
              <tab.icon className="size-4" />
              {t(tab.labelKey)}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* ── Molarity ─────────────────────────────────────────────────── */}
        <TabsContent value="molarity" className="space-y-4">
          <ToolCard
            icon={<Calculator className="size-5" />}
            title={t("conc.tab.molarity")}
            intro={mMode === "direct" ? t("conc.molarity.directHint") : t("conc.molarity.solveHint")}
          >
            <div className="mb-4 grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={mMode === "direct" ? "default" : "outline"}
                className="h-11"
                onClick={() => setMMode("direct")}
              >
                <Calculator className="size-4" />
                {t("conc.molarity.mode.direct")}
              </Button>
              <Button
                type="button"
                variant={mMode === "solve" ? "default" : "outline"}
                className="h-11"
                onClick={() => setMMode("solve")}
              >
                <Sigma className="size-4" />
                {t("conc.molarity.mode.solve")}
              </Button>
            </div>

            {mMode === "direct" ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <SolutePicker
                    label={soluteProps.label}
                    hint={soluteProps.hint}
                    items={soluteItems}
                    value={mSoluteId}
                    onChange={handleSolute(setMSoluteId, setMMm)}
                  />
                  <Field label={t("conc.common.molarMass")} unit="g/mol" hint={t("conc.common.molarMassHint")} value={mMm} onChange={setMMm} />
                  <Field label={t("conc.common.mass")} unit="g" hint={t("conc.common.massHint")} value={mMass} onChange={setMMass} />
                  <Field label={t("conc.common.volume")} unit="mL" hint={t("conc.common.volumeHint")} value={mVol} onChange={setMVol} />
                </div>
                {molarDirect === null ? null : molarDirect.ok ? (
                  <ResultCard
                    className="mt-4"
                    label={t("conc.common.molarity")}
                    value={fmt(molarDirect.M)}
                    unit="mol/L"
                    hint={`n = ${fmt(molarDirect.n)} mol · V = ${fmt(molarDirect.vL, 4)} L`}
                  />
                ) : molarDirect.invalid ? (
                  <ErrorNote className="mt-4" tone="warn" text={t("conc.common.error.invalid")} />
                ) : null}
                {molarDirect?.ok ? <StepBox title={t("conc.steps.title")} steps={molarDirect.steps} translate={t} className="mt-4" /> : null}
              </>
            ) : (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label={t("conc.common.molarity")} unit="mol/L" hint={t("conc.common.molarityHint")} value={sM} onChange={setSM} placeholder="—" />
                  <Field label={t("conc.common.moles")} unit="mol" hint={t("conc.common.molesHint")} value={sN} onChange={setSN} placeholder="—" />
                  <Field label={t("conc.common.volume")} unit="mL" hint={t("conc.common.volumeHint")} value={sV} onChange={setSV} placeholder="—" />
                </div>
                {massNeeded ? (
                  <div className="mt-4 flex flex-wrap items-baseline justify-between gap-1 rounded-xl border border-sky-500/30 bg-sky-500/5 px-3 py-2">
                    <span className="text-xs font-semibold text-sky-300">{t("conc.molarity.massNeeded")}</span>
                    <span className="font-mono text-sm text-sky-200">
                      {fmt(massNeeded.n)} mol × {fmt(massNeeded.mm, 2)} g/mol = {fmt(massNeeded.mass, 2)} g
                    </span>
                  </div>
                ) : null}
                {molarSolve === null ? null : molarSolve.kind === "ok" ? (
                  <ResultCard
                    className="mt-4"
                    label={
                      molarSolve.field === "M"
                        ? t("conc.common.molarity")
                        : molarSolve.field === "n"
                          ? t("conc.common.moles")
                          : t("conc.common.volume")
                    }
                    value={
                      molarSolve.field === "M"
                        ? fmt(molarSolve.M)
                        : molarSolve.field === "n"
                          ? fmt(molarSolve.n)
                          : fmt(molarSolve.vL * 1000)
                    }
                    unit={molarSolve.field === "M" ? "mol/L" : molarSolve.field === "n" ? "mol" : "mL"}
                  />
                ) : (
                  <ErrorNote
                    className="mt-4"
                    tone={molarSolve.kind === "hint" ? "info" : "warn"}
                    text={molarSolve.kind === "hint" ? t("conc.common.error.needTwo") : t("conc.common.error.invalid")}
                  />
                )}
                {molarSolve?.kind === "ok" ? <StepBox title={t("conc.steps.title")} steps={molarSolve.steps} translate={t} className="mt-4" /> : null}
              </>
            )}
          </ToolCard>
          <ExampleCard title={t("conc.example.title")} text={t("conc.molarity.example.text")} />
        </TabsContent>

        {/* ── Molality ─────────────────────────────────────────────────── */}
        <TabsContent value="molality" className="space-y-4">
          <ToolCard icon={<Scale className="size-5" />} title={t("conc.tab.molality")} intro={t("conc.molality.intro")}>
            <div className="grid gap-4 sm:grid-cols-2">
              <SolutePicker
                label={soluteProps.label}
                hint={soluteProps.hint}
                items={soluteItems}
                value={moSoluteId}
                onChange={handleSolute(setMoSoluteId, setMoMm)}
              />
              <Field label={t("conc.common.molarMass")} unit="g/mol" hint={t("conc.common.molarMassHint")} value={moMm} onChange={setMoMm} />
              <Field label={t("conc.common.mass")} unit="g" hint={t("conc.common.massHint")} value={moMass} onChange={setMoMass} />
              <Field label={t("conc.common.solventMass")} unit="g" hint={t("conc.common.solventHint")} value={moSolvent} onChange={setMoSolvent} />
            </div>
            {molality === null ? null : molality.ok ? (
              <ResultCard
                className="mt-4"
                label={t("conc.common.molality")}
                value={fmt(molality.m)}
                unit="mol/kg"
                hint={`n = ${fmt(molality.n)} mol · solvent = ${fmt(molality.kg, 4)} kg`}
              />
            ) : molality.invalid ? (
              <ErrorNote className="mt-4" tone="warn" text={t("conc.common.error.invalid")} />
            ) : null}
            {molality?.ok ? <StepBox title={t("conc.steps.title")} steps={molality.steps} translate={t} className="mt-4" /> : null}
          </ToolCard>
          <ExampleCard title={t("conc.example.title")} text={t("conc.molality.example.text")} />
        </TabsContent>

        {/* ── Normality ────────────────────────────────────────────────── */}
        <TabsContent value="normality" className="space-y-4">
          <ToolCard icon={<Sigma className="size-5" />} title={t("conc.tab.normality")} intro={t("conc.normality.intro")}>
            <div className="grid gap-4 sm:grid-cols-2">
              <SolutePicker
                label={soluteProps.label}
                hint={soluteProps.hint}
                items={soluteItems}
                value={nSoluteId}
                onChange={handleSolute(setNSoluteId, setNMm)}
              />
              <Field label={t("conc.common.molarMass")} unit="g/mol" hint={t("conc.common.molarMassHint")} value={nMm} onChange={setNMm} />
              <Field label={t("conc.common.molarity")} unit="mol/L" hint={t("conc.common.volumeHint")} value={nMolarity} onChange={setNMolarity} />
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-muted-foreground">{t("conc.normality.factor")}</Label>
                <Select value={nFactorId} onValueChange={setNFactorId}>
                  <SelectTrigger className="h-11 w-full" aria-label={t("conc.normality.factor")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FACTORS.map((f) => (
                      <SelectItem key={f.id} value={f.id} className="py-2.5">
                        {t(f.labelKey)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-[11px] leading-snug text-muted-foreground/80">
                  N = M × n-factor · eq. mass = MM ÷ n-factor
                </p>
              </div>
            </div>
            {normality === null ? null : normality.ok ? (
              <>
                <ResultCard
                  className="mt-4"
                  label={t("conc.common.normality")}
                  value={fmt(normality.N)}
                  unit="eq/L (N)"
                  hint={`N = M × n-factor · M = ${fmt(num(nMolarity) ?? 0, 2)} mol/L`}
                />
                <Reveal className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-500/40 bg-violet-500/5 p-4">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wide text-violet-400/80">{t("conc.normality.eqmass.title")}</div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-2xl font-black text-violet-300">{fmt(normality.eqMass, 2)}</span>
                      <span className="font-mono text-sm text-muted-foreground">g/eq</span>
                    </div>
                  </div>
                  <p className="max-w-md text-xs leading-relaxed text-muted-foreground">{t("conc.normality.eqmass.explain")}</p>
                </Reveal>
                <StepBox title={t("conc.steps.title")} steps={normality.steps} translate={t} className="mt-4" />
              </>
            ) : normality !== null && normality.invalid ? (
              <ErrorNote className="mt-4" tone="warn" text={t("conc.common.error.invalid")} />
            ) : null}
          </ToolCard>
          <ExampleCard title={t("conc.example.title")} text={t("conc.normality.example.text")} />
        </TabsContent>

        {/* ── Dilution ─────────────────────────────────────────────────── */}
        <TabsContent value="dilution" className="space-y-4">
          <ToolCard icon={<Droplets className="size-5" />} title={t("conc.tab.dilution")} intro={t("conc.dilution.intro")}>
            <ErrorNote className="mb-4" text={t("conc.dilution.solveHint")} />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-3 rounded-xl border border-border/40 p-3">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  <FlaskConical className="size-3.5" />
                  {t("conc.dilution.stock")}
                </div>
                <Field label={t("conc.dilution.m1")} unit="mol/L" value={dM1} onChange={setDM1} placeholder="—" />
                <Field label={t("conc.dilution.v1")} unit="mL" value={dV1} onChange={setDV1} placeholder="—" />
              </div>
              <div className="space-y-3 rounded-xl border border-border/40 p-3">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  <Droplets className="size-3.5" />
                  {t("conc.dilution.target")}
                </div>
                <Field label={t("conc.dilution.m2")} unit="mol/L" value={dM2} onChange={setDM2} placeholder="—" />
                <Field label={t("conc.dilution.v2")} unit="mL" value={dV2} onChange={setDV2} placeholder="—" />
              </div>
            </div>
            {dilution.kind === "ok" ? (
              <>
                <ResultCard
                  className="mt-4"
                  label={t(DILUTION_LABELS[dilution.field].labelKey)}
                  value={fmt(dilution[dilution.field])}
                  unit={DILUTION_LABELS[dilution.field].unit}
                  hint={`M₁V₁ = M₂V₂ · ${fmt(dilution.M1, 4)} × ${fmt(dilution.V1, 2)} = ${fmt(dilution.M2, 4)} × ${fmt(dilution.V2, 2)} (mmol)`}
                />
                {dilution.V2 - dilution.V1 > 0 ? (
                  <Reveal className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-500/40 bg-sky-500/5 p-4">
                    <div className="flex items-center gap-3">
                      <Droplets className="size-6 shrink-0 text-sky-400" />
                      <div>
                        <div className="text-xs font-bold uppercase tracking-wide text-sky-400/80">{t("conc.dilution.water.title")}</div>
                        <div className="font-mono text-lg font-bold text-sky-300">V₂ − V₁ = {fmt(dilution.V2 - dilution.V1)} mL</div>
                      </div>
                    </div>
                    <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">{t("conc.dilution.water.note")}</p>
                  </Reveal>
                ) : null}
                {dilution.V1 > dilution.V2 ? (
                  <ErrorNote className="mt-4" tone="warn" text={t("conc.dilution.warn.v1gtv2")} />
                ) : null}
                <StepBox title={t("conc.steps.title")} steps={dilution.steps} translate={t} className="mt-4" />
              </>
            ) : (
              <ErrorNote
                className="mt-4"
                tone={dilution.kind === "hint" ? "info" : "warn"}
                text={dilution.kind === "hint" ? t("conc.common.error.needThree") : t("conc.common.error.invalid")}
              />
            )}
          </ToolCard>
          <ExampleCard title={t("conc.example.title")} text={t("conc.dilution.example.text")} />
        </TabsContent>

        {/* ── Mixing ───────────────────────────────────────────────────── */}
        <TabsContent value="mixing" className="space-y-4">
          <ToolCard icon={<Combine className="size-5" />} title={t("conc.tab.mixing")} intro={t("conc.mixing.intro")}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-3 rounded-xl border border-border/40 p-3">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  <FlaskConical className="size-3.5" />
                  {t("conc.mixing.solutionA")}
                </div>
                <Field label={t("conc.mixing.m1")} unit="mol/L" value={mixM1} onChange={setMixM1} />
                <Field label={t("conc.mixing.v1")} unit="mL" value={mixV1} onChange={setMixV1} />
              </div>
              <div className="space-y-3 rounded-xl border border-border/40 p-3">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  <Beaker className="size-3.5" />
                  {t("conc.mixing.solutionB")}
                </div>
                <Field label={t("conc.mixing.m2")} unit="mol/L" value={mixM2} onChange={setMixM2} />
                <Field label={t("conc.mixing.v2")} unit="mL" value={mixV2} onChange={setMixV2} />
              </div>
            </div>
            {mixing === null ? null : mixing.ok ? (
              <>
                <ResultCard
                  className="mt-4"
                  label={t("conc.common.molarity")}
                  value={fmt(mixing.Mf)}
                  unit="mol/L"
                  hint={`n₁+n₂ = ${fmt(mixing.nTot)} mol · V₁+V₂ = ${fmt(mixing.vTot, 4)} L`}
                />
                <ErrorNote className="mt-4" text={t("conc.mixing.note")} />
                <StepBox title={t("conc.steps.title")} steps={mixing.steps} translate={t} className="mt-4" />
              </>
            ) : mixing.invalid ? (
              <ErrorNote className="mt-4" tone="warn" text={t("conc.common.error.invalid")} />
            ) : null}
          </ToolCard>
          <ExampleCard title={t("conc.example.title")} text={t("conc.mixing.example.text")} />
        </TabsContent>

        {/* ── Practice ─────────────────────────────────────────────────── */}
        <TabsContent value="practice" className="space-y-4">
          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-lg font-bold">
                <Target className="size-5 text-primary" />
                {t("conc.practice.title")}
              </div>
              <Button variant="outline" className="h-11" onClick={regenerate}>
                <RotateCcw className="size-4" />
                {t("conc.practice.newSet")}
              </Button>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t("conc.practice.intro")}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-full border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary">
                {t("conc.practice.score")}: {score}/{PRACTICE_COUNT}
              </span>
              <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-300">
                {t("conc.practice.xpEarned")}: +{score * XP_PER_Q} XP
              </span>
            </div>

            <div className="mt-4 space-y-4">
              {questions.length === 0 ? (
                <div className="space-y-3">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="h-28 animate-pulse rounded-xl bg-muted/40" />
                  ))}
                </div>
              ) : (
                questions.map((q, idx) => (
                  <div key={q.id} className="rounded-xl border border-border/50 bg-background/40 p-4">
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                        {idx + 1}
                      </span>
                      <p className="text-sm leading-relaxed">{promptOf(q)}</p>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="any"
                        className="h-11 w-36 font-mono"
                        value={q.input}
                        placeholder={t("conc.practice.placeholder")}
                        disabled={q.correct}
                        onChange={(e) => updateInput(q.id, e.target.value)}
                      />
                      <span className="font-mono text-xs text-muted-foreground">{q.unit}</span>
                      <Button className="h-11" disabled={q.correct} onClick={() => checkAnswer(q)}>
                        {t("conc.practice.check")}
                      </Button>
                    </div>
                    {q.submitted ? (
                      <div className="mt-3">
                        <div className={cn("flex flex-wrap items-center gap-2 text-sm font-semibold", q.correct ? "text-emerald-400" : "text-rose-400")}>
                          {q.correct ? <CheckCircle2 className="size-4 shrink-0" /> : <XCircle className="size-4 shrink-0" />}
                          {q.correct ? t("conc.practice.correct") : t("conc.practice.incorrect")}
                          {q.correct && q.xpGiven ? <span className="font-mono text-xs">+{XP_PER_Q} XP</span> : null}
                        </div>
                        <StepBox title={t("conc.practice.reveal")} steps={q.steps} translate={t} className="mt-2" />
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </div>
        </TabsContent>

        {/* ── Learn ────────────────────────────────────────────────────── */}
        <TabsContent value="learn" className="space-y-4">
          <ToolCard icon={<BookOpen className="size-5" />} title={t("conc.learn.title")} intro={t("conc.learn.intro")}>
            <div className="overflow-x-auto rounded-xl border border-border/50">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="whitespace-nowrap">{t("conc.learn.col.term")}</TableHead>
                    <TableHead>{t("conc.learn.col.meaning")}</TableHead>
                    <TableHead className="whitespace-nowrap">{t("conc.learn.col.formula")}</TableHead>
                    <TableHead className="whitespace-nowrap">{t("conc.learn.col.unit")}</TableHead>
                    <TableHead>{t("conc.learn.col.temp")}</TableHead>
                    <TableHead>{t("conc.learn.col.use")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {LEARN_ROWS.map((r) => (
                    <TableRow key={r.termKey}>
                      <TableCell className="whitespace-nowrap font-bold text-foreground">{t(r.termKey)}</TableCell>
                      <TableCell className="text-muted-foreground">{t(r.meaningKey)}</TableCell>
                      <TableCell className="whitespace-nowrap font-mono text-xs">{r.formula}</TableCell>
                      <TableCell className="whitespace-nowrap font-mono text-xs">{r.unit}</TableCell>
                      <TableCell className="text-muted-foreground">{t(r.tempKey)}</TableCell>
                      <TableCell className="text-muted-foreground">{t(r.useKey)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </ToolCard>

          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <div className="mb-3 flex items-center gap-2 text-lg font-bold">
              <Info className="size-5 text-primary" />
              {t("conc.learn.when.title")}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {WHEN_CARDS.map((c) => (
                <div key={c.key} className="rounded-xl border border-border/50 bg-background/40 p-3">
                  <div className="mb-1 font-mono text-sm font-bold text-primary">{t(c.termKey)}</div>
                  <p className="text-xs leading-relaxed text-muted-foreground">{t(c.key)}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <div className="mb-1 flex items-center gap-2 text-lg font-bold">
              <Beaker className="size-5 text-sky-400" />
              {t("conc.learn.recipes.title")}
            </div>
            <p className="mb-3 text-sm leading-relaxed text-muted-foreground">{t("conc.learn.recipes.intro")}</p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {RECIPE_KEYS.map((k) => (
                <li key={k} className="rounded-lg border border-border/40 bg-background/40 px-3 py-2.5 text-sm leading-relaxed">
                  {t(k)}
                </li>
              ))}
            </ul>
            <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-amber-300/90">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              {t("conc.learn.recipes.note")}
            </p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
