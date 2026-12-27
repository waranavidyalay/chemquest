"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  Flame,
  GitBranch,
  GraduationCap,
  Layers,
  RotateCcw,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { cn } from "@/lib/utils";

// ─── Chemistry data: oxidation-number drill (16 species, easy → hard) ───────
// Every answer verified: sum of oxidation numbers = 0 (neutral) or ion charge.

type DrillLevel = "easy" | "medium" | "hard";

interface DrillSpecies {
  id: string;
  formula: string;
  target: string;
  level: DrillLevel;
  answer: number;
  choices: number[];
  ruleKey: string;
  work: string;
}

const DRILL_SPECIES: DrillSpecies[] = [
  // Easy
  { id: "nacl", formula: "NaCl", target: "Cl", level: "easy", answer: -1, choices: [-3, -2, -1, 0, 1], ruleKey: "redox.drill.rule.group1", work: "(+1) + x = 0 → x = −1" },
  { id: "h2o", formula: "H₂O", target: "O", level: "easy", answer: -2, choices: [-2, -1, 0, 1, 2], ruleKey: "redox.drill.rule.oxygen", work: "2(+1) + x = 0 → x = −2" },
  { id: "o2", formula: "O₂", target: "O", level: "easy", answer: 0, choices: [-2, -1, 0, 1, 2], ruleKey: "redox.drill.rule.free", work: "" },
  { id: "mgcl2", formula: "MgCl₂", target: "Mg", level: "easy", answer: 2, choices: [0, 1, 2, 3, 4], ruleKey: "redox.drill.rule.group2", work: "x + 2(−1) = 0 → x = +2" },
  // Medium
  { id: "h2so4", formula: "H₂SO₄", target: "S", level: "medium", answer: 6, choices: [-2, 2, 4, 6, 8], ruleKey: "redox.drill.rule.oxygen", work: "2(+1) + x + 4(−2) = 0 → x = +6" },
  { id: "kmno4", formula: "KMnO₄", target: "Mn", level: "medium", answer: 7, choices: [2, 4, 6, 7, 8], ruleKey: "redox.drill.rule.oxygen", work: "(+1) + x + 4(−2) = 0 → x = +7" },
  { id: "hno3", formula: "HNO₃", target: "N", level: "medium", answer: 5, choices: [-3, 1, 3, 5, 6], ruleKey: "redox.drill.rule.oxygen", work: "(+1) + x + 3(−2) = 0 → x = +5" },
  { id: "co2", formula: "CO₂", target: "C", level: "medium", answer: 4, choices: [-4, -2, 2, 4, 6], ruleKey: "redox.drill.rule.oxygen", work: "x + 2(−2) = 0 → x = +4" },
  { id: "fe2o3", formula: "Fe₂O₃", target: "Fe", level: "medium", answer: 3, choices: [1, 2, 3, 4, 6], ruleKey: "redox.drill.rule.oxygen", work: "2x + 3(−2) = 0 → x = +3" },
  // Hard
  { id: "cr2o7", formula: "Cr₂O₇²⁻", target: "Cr", level: "hard", answer: 6, choices: [2, 3, 4, 6, 7], ruleKey: "redox.drill.rule.ion", work: "2x + 7(−2) = −2 → x = +6" },
  { id: "mno4", formula: "MnO₄⁻", target: "Mn", level: "hard", answer: 7, choices: [2, 4, 6, 7, 8], ruleKey: "redox.drill.rule.ion", work: "x + 4(−2) = −1 → x = +7" },
  { id: "nh4", formula: "NH₄⁺", target: "N", level: "hard", answer: -3, choices: [-5, -3, -1, 1, 3], ruleKey: "redox.drill.rule.ion", work: "x + 4(+1) = +1 → x = −3" },
  { id: "s2o3", formula: "S₂O₃²⁻", target: "S", level: "hard", answer: 2, choices: [-2, 0, 2, 4, 6], ruleKey: "redox.drill.rule.ion", work: "2x + 3(−2) = −2 → x = +2" },
  { id: "clo3", formula: "ClO₃⁻", target: "Cl", level: "hard", answer: 5, choices: [-1, 1, 3, 5, 7], ruleKey: "redox.drill.rule.ion", work: "x + 3(−2) = −1 → x = +5" },
  { id: "fecnc6", formula: "Fe(CN)₆³⁻", target: "Fe", level: "hard", answer: 3, choices: [0, 2, 3, 4, 6], ruleKey: "redox.drill.rule.cn", work: "x + 6(−1) = −3 → x = +3" },
  { id: "h2o2", formula: "H₂O₂", target: "O", level: "hard", answer: -1, choices: [-2, -1, 0, 1, 2], ruleKey: "redox.drill.rule.peroxide", work: "2(+1) + 2x = 0 → x = −1" },
];

// ─── Chemistry data: redox roles (10 verified equations) ────────────────────

type RoleKind = "ox" | "red" | "agentRed" | "agentOx";

interface RoleChange {
  sp: string;
  from: number;
  to: number;
  e: number;
}

interface RoleEquation {
  id: string;
  equation: string;
  species: string[];
  ox: RoleChange;
  red: RoleChange;
  transfer: string;
}

const ROLE_EQUATIONS: RoleEquation[] = [
  { id: "zn-cuso4", equation: "Zn + CuSO₄ → ZnSO₄ + Cu", species: ["Zn", "CuSO₄", "ZnSO₄", "Cu"], ox: { sp: "Zn", from: 0, to: 2, e: 2 }, red: { sp: "CuSO₄", from: 2, to: 0, e: 2 }, transfer: "Zn(0) → Zn(+2) + 2e⁻  ·  Cu(+2) + 2e⁻ → Cu(0)" },
  { id: "mg-o2", equation: "2Mg + O₂ → 2MgO", species: ["Mg", "O₂", "MgO"], ox: { sp: "Mg", from: 0, to: 2, e: 2 }, red: { sp: "O₂", from: 0, to: -2, e: 2 }, transfer: "Mg(0) → Mg(+2) + 2e⁻  ·  O(0) + 2e⁻ → O(−2)" },
  { id: "mno2-hcl", equation: "MnO₂ + 4HCl → MnCl₂ + Cl₂ + 2H₂O", species: ["MnO₂", "HCl", "MnCl₂", "Cl₂", "H₂O"], ox: { sp: "HCl", from: -1, to: 0, e: 1 }, red: { sp: "MnO₂", from: 4, to: 2, e: 2 }, transfer: "Cl(−1) → Cl(0) + e⁻  ·  Mn(+4) + 2e⁻ → Mn(+2)" },
  { id: "fe2o3-co", equation: "Fe₂O₃ + 3CO → 2Fe + 3CO₂", species: ["Fe₂O₃", "CO", "Fe", "CO₂"], ox: { sp: "CO", from: 2, to: 4, e: 2 }, red: { sp: "Fe₂O₃", from: 3, to: 0, e: 3 }, transfer: "C(+2) → C(+4) + 2e⁻  ·  Fe(+3) + 3e⁻ → Fe(0)" },
  { id: "ki-cl2", equation: "2KI + Cl₂ → 2KCl + I₂", species: ["KI", "Cl₂", "KCl", "I₂"], ox: { sp: "KI", from: -1, to: 0, e: 1 }, red: { sp: "Cl₂", from: 0, to: -1, e: 1 }, transfer: "I(−1) → I(0) + e⁻  ·  Cl(0) + e⁻ → Cl(−1)" },
  { id: "cuo-h2", equation: "CuO + H₂ → Cu + H₂O", species: ["CuO", "H₂", "Cu", "H₂O"], ox: { sp: "H₂", from: 0, to: 1, e: 1 }, red: { sp: "CuO", from: 2, to: 0, e: 2 }, transfer: "H(0) → H(+1) + e⁻  ·  Cu(+2) + 2e⁻ → Cu(0)" },
  { id: "na-h2o", equation: "2Na + 2H₂O → 2NaOH + H₂", species: ["Na", "H₂O", "NaOH", "H₂"], ox: { sp: "Na", from: 0, to: 1, e: 1 }, red: { sp: "H₂O", from: 1, to: 0, e: 1 }, transfer: "Na(0) → Na(+1) + e⁻  ·  H(+1) + e⁻ → H(0)" },
  { id: "fe-h2so4", equation: "Fe + H₂SO₄ → FeSO₄ + H₂", species: ["Fe", "H₂SO₄", "FeSO₄", "H₂"], ox: { sp: "Fe", from: 0, to: 2, e: 2 }, red: { sp: "H₂SO₄", from: 1, to: 0, e: 1 }, transfer: "Fe(0) → Fe(+2) + 2e⁻  ·  H(+1) + e⁻ → H(0)" },
  { id: "fe2o3-al", equation: "Fe₂O₃ + 2Al → 2Fe + Al₂O₃", species: ["Fe₂O₃", "Al", "Fe", "Al₂O₃"], ox: { sp: "Al", from: 0, to: 3, e: 3 }, red: { sp: "Fe₂O₃", from: 3, to: 0, e: 3 }, transfer: "Al(0) → Al(+3) + 3e⁻  ·  Fe(+3) + 3e⁻ → Fe(0)" },
  { id: "zno-c", equation: "ZnO + C → Zn + CO", species: ["ZnO", "C", "Zn", "CO"], ox: { sp: "C", from: 0, to: 2, e: 2 }, red: { sp: "ZnO", from: 2, to: 0, e: 2 }, transfer: "C(0) → C(+2) + 2e⁻  ·  Zn(+2) + 2e⁻ → Zn(0)" },
];

const ROLE_ORDER: RoleKind[] = ["ox", "red", "agentRed", "agentOx"];

const ROLE_QKEY: Record<RoleKind, string> = {
  ox: "redox.roles.qOx",
  red: "redox.roles.qRed",
  agentRed: "redox.roles.qAgentRed",
  agentOx: "redox.roles.qAgentOx",
};

function roleAnswer(eq: RoleEquation, role: RoleKind): string {
  return role === "ox" || role === "agentRed" ? eq.ox.sp : eq.red.sp;
}

// ─── Chemistry data: ion-electron walkthroughs (acidic medium) ──────────────
// Final equations verified for atoms AND charge on both sides.

interface WalkPart {
  key?: string;
  chem: string;
  accent?: boolean;
}

interface WalkStep {
  titleKey: string;
  noteKey: string;
  parts: WalkPart[];
}

interface Walkthrough {
  id: string;
  labelKey: string;
  equation: string;
  steps: WalkStep[];
}

const STEP = {
  split: "redox.bal.step.split",
  atoms: "redox.bal.step.atoms",
  oxygen: "redox.bal.step.oxygen",
  hydrogen: "redox.bal.step.hydrogen",
  charge: "redox.bal.step.charge",
  equalise: "redox.bal.step.equalise",
  add: "redox.bal.step.add",
} as const;

const NOTE = {
  split: "redox.bal.noteSplit",
  atoms: "redox.bal.noteAtoms",
  oxygen: "redox.bal.noteO",
  hydrogen: "redox.bal.noteH",
  charge: "redox.bal.noteCharge",
  equalise: "redox.bal.noteEqualise",
  add: "redox.bal.noteAdd",
} as const;

const OX = "redox.bal.ox";
const RED = "redox.bal.red";

const WALKTHROUGHS: Walkthrough[] = [
  {
    id: "w1",
    labelKey: "redox.bal.w1",
    equation: "MnO₄⁻ + Fe²⁺ → Mn²⁺ + Fe³⁺",
    steps: [
      { titleKey: STEP.split, noteKey: NOTE.split, parts: [
        { key: OX, chem: "Fe²⁺ → Fe³⁺" },
        { key: RED, chem: "MnO₄⁻ → Mn²⁺" },
      ] },
      { titleKey: STEP.atoms, noteKey: NOTE.atoms, parts: [
        { key: OX, chem: "Fe²⁺ → Fe³⁺" },
        { key: RED, chem: "MnO₄⁻ → Mn²⁺" },
      ] },
      { titleKey: STEP.oxygen, noteKey: NOTE.oxygen, parts: [
        { key: OX, chem: "Fe²⁺ → Fe³⁺" },
        { key: RED, chem: "MnO₄⁻ → Mn²⁺ + 4H₂O" },
      ] },
      { titleKey: STEP.hydrogen, noteKey: NOTE.hydrogen, parts: [
        { key: OX, chem: "Fe²⁺ → Fe³⁺" },
        { key: RED, chem: "8H⁺ + MnO₄⁻ → Mn²⁺ + 4H₂O" },
      ] },
      { titleKey: STEP.charge, noteKey: NOTE.charge, parts: [
        { key: OX, chem: "Fe²⁺ → Fe³⁺ + e⁻" },
        { key: RED, chem: "5e⁻ + 8H⁺ + MnO₄⁻ → Mn²⁺ + 4H₂O" },
      ] },
      { titleKey: STEP.equalise, noteKey: NOTE.equalise, parts: [
        { key: OX, chem: "5Fe²⁺ → 5Fe³⁺ + 5e⁻   (×5)" },
        { key: RED, chem: "5e⁻ + 8H⁺ + MnO₄⁻ → Mn²⁺ + 4H₂O   (×1)" },
      ] },
      { titleKey: STEP.add, noteKey: NOTE.add, parts: [
        { chem: "MnO₄⁻ + 5Fe²⁺ + 8H⁺ → Mn²⁺ + 5Fe³⁺ + 4H₂O", accent: true },
      ] },
    ],
  },
  {
    id: "w2",
    labelKey: "redox.bal.w2",
    equation: "Cr₂O₇²⁻ + Fe²⁺ → Cr³⁺ + Fe³⁺",
    steps: [
      { titleKey: STEP.split, noteKey: NOTE.split, parts: [
        { key: OX, chem: "Fe²⁺ → Fe³⁺" },
        { key: RED, chem: "Cr₂O₇²⁻ → Cr³⁺" },
      ] },
      { titleKey: STEP.atoms, noteKey: NOTE.atoms, parts: [
        { key: OX, chem: "Fe²⁺ → Fe³⁺" },
        { key: RED, chem: "Cr₂O₇²⁻ → 2Cr³⁺" },
      ] },
      { titleKey: STEP.oxygen, noteKey: NOTE.oxygen, parts: [
        { key: OX, chem: "Fe²⁺ → Fe³⁺" },
        { key: RED, chem: "Cr₂O₇²⁻ → 2Cr³⁺ + 7H₂O" },
      ] },
      { titleKey: STEP.hydrogen, noteKey: NOTE.hydrogen, parts: [
        { key: OX, chem: "Fe²⁺ → Fe³⁺" },
        { key: RED, chem: "14H⁺ + Cr₂O₇²⁻ → 2Cr³⁺ + 7H₂O" },
      ] },
      { titleKey: STEP.charge, noteKey: NOTE.charge, parts: [
        { key: OX, chem: "Fe²⁺ → Fe³⁺ + e⁻" },
        { key: RED, chem: "6e⁻ + 14H⁺ + Cr₂O₇²⁻ → 2Cr³⁺ + 7H₂O" },
      ] },
      { titleKey: STEP.equalise, noteKey: NOTE.equalise, parts: [
        { key: OX, chem: "6Fe²⁺ → 6Fe³⁺ + 6e⁻   (×6)" },
        { key: RED, chem: "6e⁻ + 14H⁺ + Cr₂O₇²⁻ → 2Cr³⁺ + 7H₂O   (×1)" },
      ] },
      { titleKey: STEP.add, noteKey: NOTE.add, parts: [
        { chem: "Cr₂O₇²⁻ + 6Fe²⁺ + 14H⁺ → 2Cr³⁺ + 6Fe³⁺ + 7H₂O", accent: true },
      ] },
    ],
  },
  {
    id: "w3",
    labelKey: "redox.bal.w3",
    equation: "I⁻ + MnO₄⁻ → I₂ + Mn²⁺",
    steps: [
      { titleKey: STEP.split, noteKey: NOTE.split, parts: [
        { key: OX, chem: "I⁻ → I₂" },
        { key: RED, chem: "MnO₄⁻ → Mn²⁺" },
      ] },
      { titleKey: STEP.atoms, noteKey: NOTE.atoms, parts: [
        { key: OX, chem: "2I⁻ → I₂" },
        { key: RED, chem: "MnO₄⁻ → Mn²⁺" },
      ] },
      { titleKey: STEP.oxygen, noteKey: NOTE.oxygen, parts: [
        { key: OX, chem: "2I⁻ → I₂" },
        { key: RED, chem: "MnO₄⁻ → Mn²⁺ + 4H₂O" },
      ] },
      { titleKey: STEP.hydrogen, noteKey: NOTE.hydrogen, parts: [
        { key: OX, chem: "2I⁻ → I₂" },
        { key: RED, chem: "8H⁺ + MnO₄⁻ → Mn²⁺ + 4H₂O" },
      ] },
      { titleKey: STEP.charge, noteKey: NOTE.charge, parts: [
        { key: OX, chem: "2I⁻ → I₂ + 2e⁻" },
        { key: RED, chem: "5e⁻ + 8H⁺ + MnO₄⁻ → Mn²⁺ + 4H₂O" },
      ] },
      { titleKey: STEP.equalise, noteKey: NOTE.equalise, parts: [
        { key: OX, chem: "10I⁻ → 5I₂ + 10e⁻   (×5)" },
        { key: RED, chem: "10e⁻ + 16H⁺ + 2MnO₄⁻ → 2Mn²⁺ + 8H₂O   (×2)" },
      ] },
      { titleKey: STEP.add, noteKey: NOTE.add, parts: [
        { chem: "2MnO₄⁻ + 10I⁻ + 16H⁺ → 2Mn²⁺ + 5I₂ + 8H₂O", accent: true },
      ] },
    ],
  },
  {
    id: "w4",
    labelKey: "redox.bal.w4",
    equation: "MnO₄⁻ + C₂O₄²⁻ → Mn²⁺ + CO₂",
    steps: [
      { titleKey: STEP.split, noteKey: NOTE.split, parts: [
        { key: OX, chem: "C₂O₄²⁻ → CO₂" },
        { key: RED, chem: "MnO₄⁻ → Mn²⁺" },
      ] },
      { titleKey: STEP.atoms, noteKey: NOTE.atoms, parts: [
        { key: OX, chem: "C₂O₄²⁻ → 2CO₂" },
        { key: RED, chem: "MnO₄⁻ → Mn²⁺" },
      ] },
      { titleKey: STEP.oxygen, noteKey: NOTE.oxygen, parts: [
        { key: OX, chem: "C₂O₄²⁻ → 2CO₂" },
        { key: RED, chem: "MnO₄⁻ → Mn²⁺ + 4H₂O" },
      ] },
      { titleKey: STEP.hydrogen, noteKey: NOTE.hydrogen, parts: [
        { key: OX, chem: "C₂O₄²⁻ → 2CO₂" },
        { key: RED, chem: "8H⁺ + MnO₄⁻ → Mn²⁺ + 4H₂O" },
      ] },
      { titleKey: STEP.charge, noteKey: NOTE.charge, parts: [
        { key: OX, chem: "C₂O₄²⁻ → 2CO₂ + 2e⁻" },
        { key: RED, chem: "5e⁻ + 8H⁺ + MnO₄⁻ → Mn²⁺ + 4H₂O" },
      ] },
      { titleKey: STEP.equalise, noteKey: NOTE.equalise, parts: [
        { key: OX, chem: "5C₂O₄²⁻ → 10CO₂ + 10e⁻   (×5)" },
        { key: RED, chem: "10e⁻ + 16H⁺ + 2MnO₄⁻ → 2Mn²⁺ + 8H₂O   (×2)" },
      ] },
      { titleKey: STEP.add, noteKey: NOTE.add, parts: [
        { chem: "2MnO₄⁻ + 5C₂O₄²⁻ + 16H⁺ → 2Mn²⁺ + 10CO₂ + 8H₂O", accent: true },
      ] },
    ],
  },
];

// ─── Rules reference card ────────────────────────────────────────────────────

const RULES: { titleKey: string; bodyKey: string }[] = [
  { titleKey: "redox.rules.r1", bodyKey: "redox.rules.r1Body" },
  { titleKey: "redox.rules.r2", bodyKey: "redox.rules.r2Body" },
  { titleKey: "redox.rules.r3", bodyKey: "redox.rules.r3Body" },
  { titleKey: "redox.rules.r4", bodyKey: "redox.rules.r4Body" },
  { titleKey: "redox.rules.r5", bodyKey: "redox.rules.r5Body" },
  { titleKey: "redox.rules.r6", bodyKey: "redox.rules.r6Body" },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

const XP_DRILL = 10;
const XP_ROLE = 10;
const XP_WALK = 10;

const LEVEL_STYLE: Record<DrillLevel, string> = {
  easy: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  medium: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  hard: "border-rose-500/40 bg-rose-500/10 text-rose-300",
};

function levelKey(level: DrillLevel): string {
  return `redox.drill.level.${level}`;
}

/** Signed oxidation number with a true minus sign, e.g. "+6" or "−2". */
function fmtOx(n: number): string {
  if (n === 0) return "0";
  return n > 0 ? `+${n}` : `\u2212${Math.abs(n)}`;
}

/** Renders a formula with every occurrence of the target element highlighted. */
function HighlightedFormula({ formula, target }: { formula: string; target?: string }) {
  if (!target || !formula.includes(target)) return <>{formula}</>;
  const parts: ReactNode[] = [];
  let from = 0;
  let k = 0;
  let idx = formula.indexOf(target, from);
  while (idx !== -1) {
    if (idx > from) parts.push(<span key={k++}>{formula.slice(from, idx)}</span>);
    parts.push(
      <span key={k++} className="rounded bg-amber-400/25 px-0.5 font-bold text-amber-200">
        {formula.slice(idx, idx + target.length)}
      </span>
    );
    from = idx + target.length;
    idx = formula.indexOf(target, from);
  }
  if (from < formula.length) parts.push(<span key={k++}>{formula.slice(from)}</span>);
  return <>{parts}</>;
}

// ─── Main component ──────────────────────────────────────────────────────────

export function RedoxTrainer() {
  const { t } = useI18n();
  const { addXp } = useGame();

  // ── Drill state ──
  const [statuses, setStatuses] = useState<Record<string, "correct" | "revealed">>({});
  const [missedOnce, setMissedOnce] = useState<Record<string, boolean>>({});
  const [awarded, setAwarded] = useState<string[]>([]);
  const [drillXp, setDrillXp] = useState(0);
  const [drillIdx, setDrillIdx] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [sign, setSign] = useState<1 | -1>(1);
  const [mag, setMag] = useState("");

  // ── Roles state (rotation offset is picked in an effect — hydration-safe) ──
  const [roleRound, setRoleRound] = useState(0);
  const [roleOffset, setRoleOffset] = useState(0);
  const [roleIdx, setRoleIdx] = useState(0);
  const [rolePicks, setRolePicks] = useState<(string | null)[]>(ROLE_EQUATIONS.map(() => null));
  const [roleScore, setRoleScore] = useState(0);
  const [roleFinished, setRoleFinished] = useState(false);

  useEffect(() => {
    setTimeout(() => {
      setRoleOffset(Math.floor(Math.random() * ROLE_ORDER.length));
      setRoleIdx(0);
      setRolePicks(ROLE_EQUATIONS.map(() => null));
      setRoleScore(0);
      setRoleFinished(false);
    }, 0);
  }, [roleRound]);

  // ── Balance walkthrough state ──
  const [walkIdx, setWalkIdx] = useState(0);
  const [walkRevealed, setWalkRevealed] = useState(1);
  const [walksDone, setWalksDone] = useState<string[]>([]);

  // ── Drill derived ──
  const sp = DRILL_SPECIES[drillIdx];
  const status = statuses[sp.id];
  const answeredCount = Object.keys(statuses).length;
  const correctCount = Object.values(statuses).filter((s) => s === "correct").length;
  const drillDone = answeredCount === DRILL_SPECIES.length;
  const drillAccuracy = Math.round((correctCount / DRILL_SPECIES.length) * 100);

  const levelStats = useMemo(() => {
    const levels: DrillLevel[] = ["easy", "medium", "hard"];
    return levels.map((lv) => {
      const items = DRILL_SPECIES.filter((s) => s.level === lv);
      const correct = items.filter((s) => statuses[s.id] === "correct").length;
      return { level: lv, correct, total: items.length };
    });
  }, [statuses]);

  // ── Roles derived ──
  const eq = ROLE_EQUATIONS[roleIdx];
  const currentRole = ROLE_ORDER[(roleIdx + roleOffset) % ROLE_ORDER.length];
  const pick = rolePicks[roleIdx];
  const rolesAnswered = rolePicks.filter((p) => p !== null).length;

  const roleExplLines = (e: RoleEquation, role: RoleKind): string[] => {
    switch (role) {
      case "ox":
        return [t("redox.roles.explOx", { sp: e.ox.sp, from: fmtOx(e.ox.from), to: fmtOx(e.ox.to), e: e.ox.e })];
      case "red":
        return [t("redox.roles.explRed", { sp: e.red.sp, from: fmtOx(e.red.from), to: fmtOx(e.red.to), e: e.red.e })];
      case "agentRed":
        return [
          t("redox.roles.explAgentRed", { sp: e.ox.sp, other: e.red.sp }),
          t("redox.roles.explOx", { sp: e.ox.sp, from: fmtOx(e.ox.from), to: fmtOx(e.ox.to), e: e.ox.e }),
        ];
      case "agentOx":
        return [
          t("redox.roles.explAgentOx", { sp: e.red.sp, other: e.ox.sp }),
          t("redox.roles.explRed", { sp: e.red.sp, from: fmtOx(e.red.from), to: fmtOx(e.red.to), e: e.red.e }),
        ];
    }
  };

  // ── Drill handlers ──
  function goToSpecies(i: number) {
    setDrillIdx(i);
    setMag("");
    setSign(1);
  }

  function resetDrill() {
    setStatuses({});
    setMissedOnce({});
    setDrillIdx(0);
    setStreak(0);
    setBestStreak(0);
    setDrillXp(0);
    setMag("");
    setSign(1);
  }

  function checkDrill(value: number) {
    if (statuses[sp.id]) return;
    if (value === sp.answer) {
      setStatuses((s) => ({ ...s, [sp.id]: "correct" }));
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      // XP is awarded only the first time this species is answered correctly.
      if (!awarded.includes(sp.id)) {
        setAwarded((a) => [...a, sp.id]);
        setDrillXp((x) => x + XP_DRILL);
        addXp(XP_DRILL);
        toast.success(t("redox.drill.correct"), {
          description: t("redox.drill.xpToast", { xp: XP_DRILL }),
        });
      } else {
        toast.success(t("redox.drill.correct"));
      }
    } else {
      setMissedOnce((m) => ({ ...m, [sp.id]: true }));
      setStreak(0);
    }
  }

  function revealDrill() {
    if (statuses[sp.id]) return;
    setStatuses((s) => ({ ...s, [sp.id]: "revealed" }));
    setStreak(0);
  }

  // ── Roles handlers ──
  function pickRole(choice: string) {
    if (pick !== null) return;
    setRolePicks((picks) => {
      const next = [...picks];
      next[roleIdx] = choice;
      return next;
    });
    if (choice === roleAnswer(eq, currentRole)) {
      setRoleScore((s) => s + 1);
      addXp(XP_ROLE);
      toast.success(t("redox.roles.correct"), {
        description: t("redox.roles.xpToast", { xp: XP_ROLE }),
      });
    }
  }

  function nextRole() {
    if (pick === null) return;
    if (roleIdx === ROLE_EQUATIONS.length - 1) {
      setRoleFinished(true);
    } else {
      setRoleIdx(roleIdx + 1);
    }
  }

  // ── Balance handlers ──
  function awardWalkIfDone(revealed: number) {
    const w = WALKTHROUGHS[walkIdx];
    if (revealed >= w.steps.length && !walksDone.includes(w.id)) {
      setWalksDone((done) => [...done, w.id]);
      addXp(XP_WALK);
      toast.success(t("redox.bal.complete"), {
        description: t("redox.bal.xpToast", { xp: XP_WALK }),
      });
    }
  }

  function revealWalkStep() {
    const next = Math.min(WALKTHROUGHS[walkIdx].steps.length, walkRevealed + 1);
    setWalkRevealed(next);
    awardWalkIfDone(next);
  }

  function revealAllWalk() {
    const total = WALKTHROUGHS[walkIdx].steps.length;
    setWalkRevealed(total);
    awardWalkIfDone(total);
  }

  function selectWalk(i: number) {
    setWalkIdx(i);
    setWalkRevealed(1);
  }

  function restartWalk() {
    setWalkRevealed(1);
  }

  const walk = WALKTHROUGHS[walkIdx];
  const walkComplete = walkRevealed >= walk.steps.length;

  return (
    <div className="space-y-6">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <header className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500/20 to-rose-500/10 ring-1 ring-orange-400/40">
          <ArrowLeftRight className="h-6 w-6 text-orange-300" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight">{t("module.redox.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("module.redox.desc")}</p>
        </div>
      </header>

      {/* ── Tabbed sections ────────────────────────────────────────────────── */}
      <Tabs defaultValue="drill">
        <TabsList className="grid h-12 w-full grid-cols-3">
          <TabsTrigger value="drill" className="gap-1.5 px-1 text-xs sm:text-sm">
            <Layers className="h-4 w-4 shrink-0" />
            {t("redox.tab.drill")}
          </TabsTrigger>
          <TabsTrigger value="roles" className="gap-1.5 px-1 text-xs sm:text-sm">
            <ArrowLeftRight className="h-4 w-4 shrink-0" />
            {t("redox.tab.roles")}
          </TabsTrigger>
          <TabsTrigger value="balance" className="gap-1.5 px-1 text-xs sm:text-sm">
            <GitBranch className="h-4 w-4 shrink-0" />
            {t("redox.tab.balance")}
          </TabsTrigger>
        </TabsList>

        {/* ══ Section A · Oxidation number drill ═══════════════════════════ */}
        <TabsContent value="drill" className="mt-4">
          <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/10 ring-1 ring-amber-400/40">
                  <Layers className="h-5 w-5 text-amber-300" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold sm:text-lg">{t("redox.drill.title")}</h2>
                  <p className="text-xs text-muted-foreground sm:text-sm">{t("redox.drill.lead")}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1.5 rounded-full border border-orange-500/40 bg-orange-500/10 px-3 py-1.5 text-xs font-bold text-orange-300">
                  <Flame className="h-3.5 w-3.5" />
                  {t("redox.drill.streak")} {streak}
                </span>
                <span className="rounded-full border border-border/60 bg-card/40 px-3 py-1.5 text-xs font-bold text-muted-foreground">
                  {t("redox.drill.best")} {bestStreak}
                </span>
              </div>
            </div>

            {/* Progress bar */}
            <div className="mt-4 flex items-center gap-3">
              <Progress value={(answeredCount / DRILL_SPECIES.length) * 100} className="h-2 flex-1" />
              <span className="shrink-0 text-xs font-medium text-muted-foreground">
                {t("redox.drill.solved", { done: answeredCount, total: DRILL_SPECIES.length })}
              </span>
            </div>

            {/* Species navigator */}
            <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-8">
              {DRILL_SPECIES.map((s, i) => {
                const st = statuses[s.id];
                return (
                  <button
                    key={s.id}
                    onClick={() => goToSpecies(i)}
                    aria-label={`${i + 1}. ${s.formula}`}
                    className={cn(
                      "h-11 w-full rounded-lg border text-sm font-bold transition-colors",
                      st === "correct"
                        ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                        : st === "revealed"
                          ? "border-rose-500/50 bg-rose-500/15 text-rose-300"
                          : i === drillIdx
                            ? "border-amber-400/70 bg-amber-400/15 text-amber-200 ring-1 ring-amber-400/50"
                            : "border-border/60 bg-card/40 text-muted-foreground hover:bg-card/70"
                    )}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>

            {/* Summary at the end */}
            {drillDone ? (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="mt-4 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 sm:p-5"
              >
                <h3 className="text-lg font-bold text-emerald-200">{t("redox.drill.done.title")}</h3>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { label: t("redox.drill.done.correct"), value: `${correctCount} / ${DRILL_SPECIES.length}` },
                    { label: t("redox.drill.done.accuracy"), value: `${drillAccuracy}%` },
                    { label: t("redox.drill.done.bestStreak"), value: String(bestStreak) },
                    { label: t("redox.drill.done.xp"), value: `+${drillXp}` },
                  ].map((s) => (
                    <div key={s.label} className="rounded-xl border border-border/40 bg-background/40 p-3">
                      <div className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{s.label}</div>
                      <div className="mt-1 text-xl font-extrabold">{s.value}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {levelStats.map((ls) => (
                    <div key={ls.level} className="rounded-xl border border-border/40 bg-background/30 p-2.5 text-center">
                      <div className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                        {t(levelKey(ls.level))}
                      </div>
                      <div className="mt-0.5 text-sm font-bold">{ls.correct} / {ls.total}</div>
                    </div>
                  ))}
                </div>
                <Button variant="outline" className="mt-4 min-h-11" onClick={resetDrill}>
                  <RotateCcw className="h-4 w-4" />
                  {t("redox.drill.done.retry")}
                </Button>
              </motion.div>
            ) : (
              <>
                {/* Question card */}
                <div className="mt-4 rounded-xl border border-border/50 bg-background/30 p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn("rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide", LEVEL_STYLE[sp.level])}>
                      {t(levelKey(sp.level))}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">{sp.formula}</span>
                  </div>

                  <div className="mt-4 text-center">
                    <div className="font-mono text-3xl font-bold tracking-tight sm:text-4xl">
                      <HighlightedFormula formula={sp.formula} target={sp.target} />
                    </div>
                    <p className="mt-2 text-sm font-medium text-muted-foreground">
                      {t("redox.drill.question", { el: sp.target })}
                    </p>
                  </div>

                  {/* Choice chips */}
                  <div className="mt-4 grid grid-cols-5 gap-1.5">
                    {sp.choices.map((c) => (
                      <button
                        key={c}
                        onClick={() => checkDrill(c)}
                        disabled={status !== undefined}
                        className={cn(
                          "min-h-11 rounded-lg border font-mono text-sm font-bold transition-colors",
                          status
                            ? c === sp.answer
                              ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                              : "border-border/40 bg-card/30 text-muted-foreground opacity-60"
                            : "border-border/60 bg-card/40 hover:border-primary/50 hover:bg-card/70"
                        )}
                      >
                        {fmtOx(c)}
                      </button>
                    ))}
                  </div>

                  {/* Typed answer */}
                  <div className="mt-3 flex gap-2">
                    <div className="flex shrink-0 overflow-hidden rounded-lg border border-border/60">
                      <button
                        onClick={() => setSign(1)}
                        aria-label="+"
                        className={cn(
                          "h-11 w-11 font-bold transition-colors",
                          sign === 1 ? "bg-primary/20 text-primary" : "text-muted-foreground hover:bg-card/60"
                        )}
                      >
                        +
                      </button>
                      <button
                        onClick={() => setSign(-1)}
                        aria-label="−"
                        className={cn(
                          "h-11 w-11 border-l border-border/60 font-bold transition-colors",
                          sign === -1 ? "bg-primary/20 text-primary" : "text-muted-foreground hover:bg-card/60"
                        )}
                      >
                        {"\u2212"}
                      </button>
                    </div>
                    <Input
                      type="number"
                      min={0}
                      inputMode="numeric"
                      value={mag}
                      placeholder={t("redox.drill.placeholder")}
                      aria-label={t("redox.drill.placeholder")}
                      disabled={status !== undefined}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw === "") {
                          setMag("");
                          return;
                        }
                        const n = Math.abs(Math.trunc(Number(raw)));
                        if (Number.isNaN(n)) {
                          setMag("");
                          return;
                        }
                        setMag(String(n));
                        if (raw.trim().startsWith("-")) setSign(-1);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && mag !== "" && status === undefined) {
                          checkDrill(sign * (Number(mag) || 0));
                        }
                      }}
                      className="h-11 min-w-0 flex-1"
                    />
                    <Button
                      className="min-h-11 shrink-0"
                      disabled={status !== undefined || mag === ""}
                      onClick={() => checkDrill(sign * (Number(mag) || 0))}
                    >
                      {t("redox.drill.check")}
                    </Button>
                  </div>

                  {/* Wrong — retry or reveal */}
                  {missedOnce[sp.id] && !status ? (
                    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3">
                      <X className="h-4 w-4 shrink-0 text-rose-400" />
                      <span className="text-sm text-rose-200">{t("redox.drill.wrong")}</span>
                      <Button variant="outline" size="sm" className="ms-auto min-h-9" onClick={revealDrill}>
                        {t("redox.drill.reveal")}
                      </Button>
                    </div>
                  ) : null}

                  {/* Instant feedback with rule-based explanation */}
                  {status ? (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                      className={cn(
                        "mt-4 rounded-xl border p-4",
                        status === "correct" ? "border-emerald-500/40 bg-emerald-500/10" : "border-rose-500/40 bg-rose-500/10"
                      )}
                    >
                      <div className="flex items-center gap-2">
                        {status === "correct" ? (
                          <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <X className="h-4 w-4 shrink-0 text-rose-400" />
                        )}
                        <span className={cn("text-sm font-bold", status === "correct" ? "text-emerald-200" : "text-rose-200")}>
                          {status === "correct" ? t("redox.drill.correct") : t("redox.drill.revealMsg", { ans: fmtOx(sp.answer) })}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t(sp.ruleKey)}</p>
                      {sp.work ? (
                        <div className="mt-2 overflow-x-auto rounded-lg border border-border/40 bg-slate-950/60 p-2.5 text-center">
                          <span className="whitespace-nowrap font-mono text-sm text-emerald-200/90">{sp.work}</span>
                        </div>
                      ) : null}
                      <div className="mt-4 flex justify-end">
                        <Button className="min-h-11" onClick={() => goToSpecies((drillIdx + 1) % DRILL_SPECIES.length)}>
                          {t("redox.drill.next")}
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </motion.div>
                  ) : null}
                </div>
              </>
            )}
          </section>
        </TabsContent>

        {/* ══ Section B · Identify roles ═══════════════════════════════════ */}
        <TabsContent value="roles" className="mt-4">
          <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500/20 to-cyan-500/10 ring-1 ring-sky-400/40">
                <ArrowLeftRight className="h-5 w-5 text-sky-300" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold sm:text-lg">{t("redox.roles.title")}</h2>
                <p className="text-xs text-muted-foreground sm:text-sm">{t("redox.roles.lead")}</p>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <Progress value={(rolesAnswered / ROLE_EQUATIONS.length) * 100} className="h-2 flex-1" />
              <span className="shrink-0 text-xs font-medium text-muted-foreground">
                {t("redox.roles.progress", { n: roleIdx + 1, total: ROLE_EQUATIONS.length })}
              </span>
            </div>

            {roleFinished ? (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="mt-4 rounded-2xl border border-sky-500/40 bg-sky-500/10 p-4 sm:p-5"
              >
                <h3 className="text-lg font-bold text-sky-200">{t("redox.roles.done.title")}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("redox.roles.done.score", { correct: roleScore, total: ROLE_EQUATIONS.length })}
                </p>
                <Button variant="outline" className="mt-4 min-h-11" onClick={() => setRoleRound((r) => r + 1)}>
                  <RotateCcw className="h-4 w-4" />
                  {t("redox.roles.done.retry")}
                </Button>
              </motion.div>
            ) : (
              <div className="mt-4 rounded-xl border border-border/50 bg-background/30 p-4 sm:p-5">
                <div className="overflow-x-auto rounded-lg border border-border/40 bg-slate-950/60 p-3 text-center">
                  <span className="whitespace-nowrap font-mono text-base font-bold sm:text-lg">{eq.equation}</span>
                </div>

                <p className="mt-4 text-sm font-bold sm:text-base">{t(ROLE_QKEY[currentRole])}</p>
                <p className="mt-1 text-xs text-muted-foreground">{t("redox.roles.hint")}</p>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  {eq.species.map((s) => {
                    const answered = pick !== null;
                    const isCorrect = s === roleAnswer(eq, currentRole);
                    const isPick = pick === s;
                    return (
                      <button
                        key={s}
                        onClick={() => pickRole(s)}
                        disabled={answered}
                        className={cn(
                          "flex min-h-11 items-center justify-center rounded-lg border px-2 py-2 font-mono text-sm font-bold transition-colors",
                          answered
                            ? isCorrect
                              ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                              : isPick
                                ? "border-rose-500/50 bg-rose-500/15 text-rose-300"
                                : "border-border/40 bg-card/30 text-muted-foreground opacity-60"
                            : "border-border/60 bg-card/40 hover:border-sky-400/50 hover:bg-card/70"
                        )}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>

                {pick !== null ? (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={cn(
                      "mt-4 rounded-xl border p-4",
                      pick === roleAnswer(eq, currentRole)
                        ? "border-emerald-500/40 bg-emerald-500/10"
                        : "border-rose-500/40 bg-rose-500/10"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      {pick === roleAnswer(eq, currentRole) ? (
                        <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <X className="h-4 w-4 shrink-0 text-rose-400" />
                      )}
                      <span
                        className={cn(
                          "text-sm font-bold",
                          pick === roleAnswer(eq, currentRole) ? "text-emerald-200" : "text-rose-200"
                        )}
                      >
                        {pick === roleAnswer(eq, currentRole) ? t("redox.roles.correct") : t("redox.roles.wrong")}
                      </span>
                    </div>
                    {roleExplLines(eq, currentRole).map((line, i) => (
                      <p key={i} className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {line}
                      </p>
                    ))}
                    <div className="mt-3">
                      <div className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                        {t("redox.roles.transfer")}
                      </div>
                      <div className="mt-1 overflow-x-auto rounded-lg border border-border/40 bg-slate-950/60 p-2.5">
                        <span className="whitespace-nowrap font-mono text-xs text-sky-200/90 sm:text-sm">{eq.transfer}</span>
                      </div>
                    </div>
                    <div className="mt-4 flex justify-end">
                      <Button className="min-h-11" onClick={nextRole}>
                        {roleIdx === ROLE_EQUATIONS.length - 1 ? t("redox.roles.finish") : t("redox.roles.next")}
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </motion.div>
                ) : null}
              </div>
            )}
          </section>
        </TabsContent>

        {/* ══ Section C · Balance by ion-electron method ═══════════════════ */}
        <TabsContent value="balance" className="mt-4">
          <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/10 ring-1 ring-violet-400/40">
                <GitBranch className="h-5 w-5 text-violet-300" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold sm:text-lg">{t("redox.bal.title")}</h2>
                <p className="text-xs text-muted-foreground sm:text-sm">{t("redox.bal.lead")}</p>
              </div>
            </div>

            {/* Walkthrough selector */}
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {WALKTHROUGHS.map((w, i) => (
                <button
                  key={w.id}
                  onClick={() => selectWalk(i)}
                  className={cn(
                    "rounded-xl border p-3 text-left transition-colors",
                    i === walkIdx
                      ? "border-violet-400/60 bg-violet-500/10"
                      : "border-border/60 bg-card/40 hover:bg-card/70"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span className={cn("text-sm font-bold", i === walkIdx ? "text-violet-200" : "text-foreground")}>
                      {t(w.labelKey)}
                    </span>
                    {walksDone.includes(w.id) ? (
                      <Check className="ms-auto h-4 w-4 shrink-0 text-emerald-400" />
                    ) : null}
                  </div>
                  <div className="mt-1 overflow-x-auto">
                    <span className="whitespace-nowrap font-mono text-[11px] text-muted-foreground">{w.equation}</span>
                  </div>
                </button>
              ))}
            </div>

            {/* Walkthrough card */}
            <div className="mt-4 rounded-xl border border-border/50 bg-background/30 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full border border-violet-500/40 bg-violet-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-violet-300">
                  {t("redox.bal.medium")}
                </span>
                <span className="text-xs font-medium text-muted-foreground">
                  {t("redox.bal.stepOf", { n: walkRevealed, total: walk.steps.length })}
                </span>
              </div>

              <div className="mt-3 overflow-x-auto rounded-lg border border-border/40 bg-slate-950/60 p-3 text-center">
                <span className="whitespace-nowrap font-mono text-sm font-bold text-violet-200 sm:text-base">{walk.equation}</span>
              </div>

              <Progress value={(walkRevealed / walk.steps.length) * 100} className="mt-3" />

              <ol className="mt-4 space-y-3">
                {walk.steps.slice(0, walkRevealed).map((step, i) => (
                  <motion.li
                    key={`${walk.id}-${i}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                    className="rounded-xl border border-border/40 bg-card/40 p-3"
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-500/20 text-xs font-bold text-violet-300">
                        {i + 1}
                      </span>
                      <span className="text-sm font-bold">{t(step.titleKey)}</span>
                    </div>
                    <p className="mt-1.5 text-xs italic text-muted-foreground">{t(step.noteKey)}</p>
                    <div className="mt-2 space-y-1.5">
                      {step.parts.map((part, j) => (
                        <div key={j} className="rounded-lg border border-border/30 bg-slate-950/60 px-3 py-2">
                          {part.key ? (
                            <span className="me-2 inline-block rounded bg-violet-500/15 px-1.5 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wide text-violet-300">
                              {t(part.key)}
                            </span>
                          ) : null}
                          <span
                            className={cn(
                              "whitespace-nowrap font-mono text-sm",
                              part.accent ? "font-bold text-emerald-300" : "text-foreground/90"
                            )}
                          >
                            {part.chem}
                          </span>
                        </div>
                      ))}
                    </div>
                  </motion.li>
                ))}
              </ol>

              {walkComplete ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                  className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4"
                >
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span className="text-sm font-bold text-emerald-200">{t("redox.bal.complete")}</span>
                  </div>
                  <Button variant="outline" className="mt-3 min-h-11" onClick={restartWalk}>
                    <RotateCcw className="h-4 w-4" />
                    {t("redox.bal.restart")}
                  </Button>
                </motion.div>
              ) : (
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button className="min-h-11 flex-1 sm:flex-none" onClick={revealWalkStep}>
                    {t("redox.bal.next")}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" className="min-h-11" onClick={revealAllWalk}>
                    {t("redox.bal.showAll")}
                  </Button>
                  <Button variant="ghost" className="min-h-11" onClick={restartWalk}>
                    <RotateCcw className="h-4 w-4" />
                    {t("redox.bal.restart")}
                  </Button>
                </div>
              )}
            </div>
          </section>
        </TabsContent>
      </Tabs>

      {/* ── Rules reference card ───────────────────────────────────────────── */}
      <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 ring-1 ring-emerald-400/40">
            <GraduationCap className="h-5 w-5 text-emerald-300" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold sm:text-lg">{t("redox.rules.title")}</h2>
            <p className="text-xs text-muted-foreground sm:text-sm">{t("redox.rules.lead")}</p>
          </div>
        </div>
        <Accordion type="single" collapsible className="mt-3">
          {RULES.map((rule, i) => (
            <AccordionItem key={rule.titleKey} value={`rule-${i}`}>
              <AccordionTrigger className="text-sm">{t(rule.titleKey)}</AccordionTrigger>
              <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                {t(rule.bodyKey)}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
    </div>
  );
}
