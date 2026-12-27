"use client";

import { useEffect, useMemo, useState } from "react";
import { FileText, Printer, RefreshCw, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/providers/i18n-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { ELEMENTS, getElement } from "@/lib/chem/elements";

// ─── Types ───────────────────────────────────────────────────────────────────

type Diff = "easy" | "medium" | "hard";
type TopicId = "valency" | "balancing" | "mole" | "ph" | "periodic" | "mixed";
type TFn = (key: string, vars?: Record<string, string | number>) => string;

interface GenQuestion {
  q: string;
  options: string[];
  correct: number;
  marks: number;
  note?: string;
}

// "b"  — fully banked MCQ (question + 4 options via i18n keys)
// "fo" — "chemical formula of X" template (computed options from data)
// "ba" — "balance this equation" template (verified coefficient sets)
// "mm" — molar mass of X (computed from the periodic-table dataset)
// "mi" — moles in m g of X (computed)
// "mo" — mass of n mol of X (computed)
// "ph" — pH classification of a household solution
// "az" — atomic number of an element (from the dataset)
// "sy" — chemical symbol of an element
// "ns" — name of the element with a given symbol
type ItemDef =
  | { kind: "b"; diff: Diff; q: string; opts: [string, string, string, string]; correct: number; marks: number }
  | { kind: "fo"; diff: Diff; nameKey: string; formula: string; wrong: [string, string, string]; marks: number }
  | { kind: "ba"; diff: Diff; skeleton: string; coeffs: string; wrong: [string, string, string]; balanced: string; marks: number }
  | { kind: "mm"; diff: Diff; nameKey: string; formula: string; marks: number }
  | { kind: "mi"; diff: Diff; nameKey: string; formula: string; mass: number; marks: number }
  | { kind: "mo"; diff: Diff; nameKey: string; formula: string; moles: number; marks: number }
  | { kind: "ph"; diff: Diff; nameKey: string; ph: string; cat: 0 | 1 | 2; marks: number }
  | { kind: "az"; diff: Diff; z: number; marks: number }
  | { kind: "sy"; diff: Diff; z: number; wrong: [string, string, string]; marks: number }
  | { kind: "ns"; diff: Diff; z: number; marks: number };

// ─── Constants ───────────────────────────────────────────────────────────────

const TOPICS: { id: TopicId; labelKey: string }[] = [
  { id: "valency", labelKey: "ws.topic.valency" },
  { id: "balancing", labelKey: "ws.topic.balancing" },
  { id: "mole", labelKey: "ws.topic.mole" },
  { id: "ph", labelKey: "ws.topic.ph" },
  { id: "periodic", labelKey: "ws.topic.periodic" },
  { id: "mixed", labelKey: "ws.topic.mixed" },
];

const DIFFS: { id: Diff; labelKey: string }[] = [
  { id: "easy", labelKey: "ws.difficulty.easy" },
  { id: "medium", labelKey: "ws.difficulty.medium" },
  { id: "hard", labelKey: "ws.difficulty.hard" },
];

const OPT_KEYS = ["ws.paper.optA", "ws.paper.optB", "ws.paper.optC", "ws.paper.optD"] as const;

// Elements whose names are used as MCQ options (all have ws.el.* i18n keys).
const ELEMENT_POOL = [1, 2, 3, 6, 7, 8, 11, 12, 13, 16, 17, 19, 20, 26, 29, 30, 47, 79];

const SUB_DIGITS: Record<string, string> = {
  "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4",
  "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9",
};

const PRINT_CSS = `
@media print {
  @page { margin: 12mm; }
  html, body { background: #ffffff !important; }
  body * { visibility: hidden !important; }
  #ws-print-root, #ws-print-root * { visibility: visible !important; }
  #ws-print-root { position: absolute; left: 0; top: 0; width: 100%; }
  .ws-paper {
    background: #ffffff !important;
    color: #000000 !important;
    box-shadow: none !important;
    max-width: none !important;
  }
  #ws-key-sheet { break-before: page; page-break-before: always; }
  .ws-q { break-inside: avoid; page-break-inside: avoid; }
  .ws-marks { break-inside: avoid; page-break-inside: avoid; }
}
`;

// ─── Deterministic PRNG + helpers ────────────────────────────────────────────

function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let s = Math.imul(a ^ (a >>> 15), 1 | a);
    s = (s + Math.imul(s ^ (s >>> 7), 61 | s)) ^ s;
    return ((s ^ (s >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

const fmt = (n: number): string => n.toFixed(2);

// Molar mass from the real periodic-table dataset (Unicode subscripts supported).
function molarMass(formula: string): number {
  const clean = formula.replace(/[₀-₉]/g, (c) => SUB_DIGITS[c] ?? c);
  let total = 0;
  const re = /([A-Z][a-z]?)(\d*)/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(clean)) !== null) {
    const m = match;
    const el = ELEMENTS.find((e) => e.symbol === m[1]);
    if (!el) return NaN;
    total += el.mass * (m[2] !== "" ? parseInt(m[2], 10) : 1);
  }
  return total;
}

// Three distinct wrong numeric options (guaranteed ≠ correct, ≠ each other, > 0).
function numPool(correct: number, candidates: number[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>([fmt(correct)]);
  for (const c of candidates) {
    if (!Number.isFinite(c) || c <= 0) continue;
    const s = fmt(c);
    if (!seen.has(s)) {
      seen.add(s);
      out.push(s);
    }
    if (out.length === 3) break;
  }
  return out;
}

const elName = (z: number, t: TFn): string => {
  const el = getElement(z);
  return t(`ws.el.${(el?.symbol ?? "").toLowerCase()}`);
};

// ─── Question banks (every topic: 12 banked + 18 template items = 30) ───────

function bank(diff: Diff, qKey: string, correct: number, marks: number): ItemDef {
  return {
    kind: "b",
    diff,
    q: qKey,
    opts: [`${qKey}.o1`, `${qKey}.o2`, `${qKey}.o3`, `${qKey}.o4`],
    correct,
    marks,
  };
}

function bankOpts(diff: Diff, qKey: string, opts: [string, string, string, string], correct: number, marks: number): ItemDef {
  return { kind: "b", diff, q: qKey, opts, correct, marks };
}

// Valency & formulas — banked (easy q1–q4 / medium q5–q8 / hard q9–q12)
const VAL_BANK: ItemDef[] = [
  bank("easy", "ws.v.q1", 1, 1), // valency of oxygen = 2
  bank("easy", "ws.v.q2", 1, 1), // combining power = valency
  bank("easy", "ws.v.q3", 0, 1), // valency of hydrogen = 1
  bank("easy", "ws.v.q4", 0, 1), // halogens show valency 1
  bank("easy", "ws.v.q5", 0, 1), // water = H₂O
  bank("medium", "ws.v.q6", 2, 2), // N in NH₃ = 3
  bank("medium", "ws.v.q7", 1, 2), // Na and K both valency 1
  bank("medium", "ws.v.q8", 1, 2), // Zn in ZnCl₂ = 2
  bank("hard", "ws.v.q9", 2, 3), // S in H₂SO₄ = 6
  bank("hard", "ws.v.q10", 3, 3), // sulphate ion charge = −2
  bank("hard", "ws.v.q11", 2, 3), // Z=13 (Al) valency 3
  bank("hard", "ws.v.q12", 1, 3), // calcium nitrate = Ca(NO₃)₂
];

// Valency & formulas — "formula of X" templates (18)
const VAL_TPL: ItemDef[] = [
  { kind: "fo", diff: "easy", nameKey: "ws.c.sodiumChloride", formula: "NaCl", wrong: ["NaCl₂", "Na₂Cl", "NaC"], marks: 1 },
  { kind: "fo", diff: "easy", nameKey: "ws.c.potassiumChloride", formula: "KCl", wrong: ["KCl₂", "K₂Cl", "KC"], marks: 1 },
  { kind: "fo", diff: "easy", nameKey: "ws.c.magnesiumOxide", formula: "MgO", wrong: ["MgO₂", "Mg₂O", "MgO₃"], marks: 1 },
  { kind: "fo", diff: "easy", nameKey: "ws.c.calciumOxide", formula: "CaO", wrong: ["CaO₂", "Ca₂O", "CaO₃"], marks: 1 },
  { kind: "fo", diff: "easy", nameKey: "ws.c.zincOxide", formula: "ZnO", wrong: ["ZnO₂", "Zn₂O", "ZnO₃"], marks: 1 },
  { kind: "fo", diff: "easy", nameKey: "ws.c.sodiumHydroxide", formula: "NaOH", wrong: ["Na(OH)₂", "Na₂OH", "NaOH₃"], marks: 1 },
  { kind: "fo", diff: "medium", nameKey: "ws.c.sodiumCarbonate", formula: "Na₂CO₃", wrong: ["NaCO₃", "Na(CO₃)₂", "Na₃CO₃"], marks: 2 },
  { kind: "fo", diff: "medium", nameKey: "ws.c.magnesiumNitrate", formula: "Mg(NO₃)₂", wrong: ["MgNO₃", "Mg(NO₃)₃", "Mg₂NO₃"], marks: 2 },
  { kind: "fo", diff: "medium", nameKey: "ws.c.calciumHydroxide", formula: "Ca(OH)₂", wrong: ["CaOH", "Ca(OH)₃", "Ca₂OH"], marks: 2 },
  { kind: "fo", diff: "medium", nameKey: "ws.c.aluminiumOxide", formula: "Al₂O₃", wrong: ["AlO", "AlO₃", "Al₃O₂"], marks: 2 },
  { kind: "fo", diff: "medium", nameKey: "ws.c.zincChloride", formula: "ZnCl₂", wrong: ["ZnCl", "ZnCl₃", "Zn₂Cl"], marks: 2 },
  { kind: "fo", diff: "medium", nameKey: "ws.c.silverChloride", formula: "AgCl", wrong: ["AgCl₂", "Ag₂Cl", "AgCl₃"], marks: 2 },
  { kind: "fo", diff: "hard", nameKey: "ws.c.aluminiumSulfate", formula: "Al₂(SO₄)₃", wrong: ["AlSO₄", "Al₂SO₄", "Al₃(SO₄)₂"], marks: 3 },
  { kind: "fo", diff: "hard", nameKey: "ws.c.calciumPhosphate", formula: "Ca₃(PO₄)₂", wrong: ["CaPO₄", "Ca₂(PO₄)₃", "Ca₃PO₄"], marks: 3 },
  { kind: "fo", diff: "hard", nameKey: "ws.c.ammoniumSulfate", formula: "(NH₄)₂SO₄", wrong: ["NH₄SO₄", "(NH₄)₃SO₄", "NH₄₂SO₄"], marks: 3 },
  { kind: "fo", diff: "hard", nameKey: "ws.c.ironIIIOxide", formula: "Fe₂O₃", wrong: ["FeO", "FeO₃", "Fe₃O₂"], marks: 3 },
  { kind: "fo", diff: "hard", nameKey: "ws.c.copperIISulfate", formula: "CuSO₄", wrong: ["Cu₂SO₄", "CuSO₃", "Cu(SO₄)₂"], marks: 3 },
  { kind: "fo", diff: "hard", nameKey: "ws.c.silverNitrate", formula: "AgNO₃", wrong: ["AgNO₂", "Ag₂NO₃", "Ag(NO₃)₂"], marks: 3 },
];

// Balancing equations — banked (12)
const BAL_BANK: ItemDef[] = [
  bank("easy", "ws.b.q1", 0, 1), // conservation of mass
  bank("easy", "ws.b.q2", 0, 1), // equal on both sides
  bank("easy", "ws.b.q3", 1, 1), // coefficients
  bank("easy", "ws.b.q4", 0, 1), // never change subscripts
  bank("medium", "ws.b.q5", 1, 2), // NH₃ coeff = 2 (N₂+3H₂→2NH₃)
  bank("medium", "ws.b.q6", 1, 2), // H₂O coeff = 2 (CH₄+2O₂→CO₂+2H₂O)
  bank("medium", "ws.b.q7", 1, 2), // HCl coeff = 2 (Zn+2HCl→ZnCl₂+H₂)
  bank("medium", "ws.b.q8", 1, 2), // Mg coeff = 2 (2Mg+O₂→2MgO)
  bank("hard", "ws.b.q9", 2, 3), // O₂ coeff = 5 (C₃H₈+5O₂→3CO₂+4H₂O)
  bank("hard", "ws.b.q10", 1, 3), // Al coeff = 2 (Fe₂O₃+2Al→Al₂O₃+2Fe)
  bank("hard", "ws.b.q11", 2, 3), // H₂O coeff = 4 (3Fe+4H₂O→Fe₃O₄+4H₂)
  bank("hard", "ws.b.q12", 1, 3), // Zn + HCl → hydrogen gas
];

// Balancing equations — skeleton-equation templates (18, every set verified)
const BAL_TPL: ItemDef[] = [
  { kind: "ba", diff: "easy", skeleton: "H₂ + O₂ → H₂O", coeffs: "2, 1, 2", wrong: ["1, 1, 1", "2, 2, 2", "1, 2, 2"], balanced: "2H₂ + O₂ → 2H₂O", marks: 1 },
  { kind: "ba", diff: "easy", skeleton: "Mg + O₂ → MgO", coeffs: "2, 1, 2", wrong: ["1, 1, 1", "2, 1, 1", "1, 2, 2"], balanced: "2Mg + O₂ → 2MgO", marks: 1 },
  { kind: "ba", diff: "easy", skeleton: "Na + Cl₂ → NaCl", coeffs: "2, 1, 2", wrong: ["1, 1, 1", "1, 2, 2", "2, 2, 1"], balanced: "2Na + Cl₂ → 2NaCl", marks: 1 },
  { kind: "ba", diff: "easy", skeleton: "H₂ + Cl₂ → HCl", coeffs: "1, 1, 2", wrong: ["1, 1, 1", "2, 1, 2", "2, 2, 2"], balanced: "H₂ + Cl₂ → 2HCl", marks: 1 },
  { kind: "ba", diff: "easy", skeleton: "Zn + HCl → ZnCl₂ + H₂", coeffs: "1, 2, 1, 1", wrong: ["1, 1, 1, 1", "2, 2, 1, 1", "1, 2, 2, 1"], balanced: "Zn + 2HCl → ZnCl₂ + H₂", marks: 1 },
  { kind: "ba", diff: "easy", skeleton: "N₂ + H₂ → NH₃", coeffs: "1, 3, 2", wrong: ["1, 2, 2", "2, 3, 2", "1, 3, 3"], balanced: "N₂ + 3H₂ → 2NH₃", marks: 1 },
  { kind: "ba", diff: "medium", skeleton: "Al + O₂ → Al₂O₃", coeffs: "4, 3, 2", wrong: ["2, 3, 2", "4, 2, 2", "3, 2, 1"], balanced: "4Al + 3O₂ → 2Al₂O₃", marks: 2 },
  { kind: "ba", diff: "medium", skeleton: "CH₄ + O₂ → CO₂ + H₂O", coeffs: "1, 2, 1, 2", wrong: ["1, 1, 1, 1", "2, 2, 1, 2", "1, 2, 2, 2"], balanced: "CH₄ + 2O₂ → CO₂ + 2H₂O", marks: 2 },
  { kind: "ba", diff: "medium", skeleton: "Ca + H₂O → Ca(OH)₂ + H₂", coeffs: "1, 2, 1, 1", wrong: ["1, 1, 1, 1", "2, 2, 1, 1", "1, 2, 2, 2"], balanced: "Ca + 2H₂O → Ca(OH)₂ + H₂", marks: 2 },
  { kind: "ba", diff: "medium", skeleton: "HNO₃ + Ca(OH)₂ → Ca(NO₃)₂ + H₂O", coeffs: "2, 1, 1, 2", wrong: ["1, 1, 1, 1", "2, 1, 2, 1", "1, 2, 1, 2"], balanced: "2HNO₃ + Ca(OH)₂ → Ca(NO₃)₂ + 2H₂O", marks: 2 },
  { kind: "ba", diff: "medium", skeleton: "NaOH + H₂SO₄ → Na₂SO₄ + H₂O", coeffs: "2, 1, 1, 2", wrong: ["1, 1, 1, 1", "2, 1, 2, 2", "1, 2, 1, 2"], balanced: "2NaOH + H₂SO₄ → Na₂SO₄ + 2H₂O", marks: 2 },
  { kind: "ba", diff: "medium", skeleton: "Fe + H₂O → Fe₃O₄ + H₂", coeffs: "3, 4, 1, 4", wrong: ["3, 2, 1, 2", "4, 3, 1, 4", "3, 4, 2, 4"], balanced: "3Fe + 4H₂O → Fe₃O₄ + 4H₂", marks: 2 },
  { kind: "ba", diff: "hard", skeleton: "C₃H₈ + O₂ → CO₂ + H₂O", coeffs: "1, 5, 3, 4", wrong: ["1, 3, 3, 4", "2, 5, 6, 4", "1, 5, 4, 4"], balanced: "C₃H₈ + 5O₂ → 3CO₂ + 4H₂O", marks: 3 },
  { kind: "ba", diff: "hard", skeleton: "Fe₂O₃ + Al → Al₂O₃ + Fe", coeffs: "1, 2, 1, 2", wrong: ["1, 1, 1, 1", "2, 2, 2, 2", "1, 3, 1, 2"], balanced: "Fe₂O₃ + 2Al → Al₂O₃ + 2Fe", marks: 3 },
  { kind: "ba", diff: "hard", skeleton: "MnO₂ + HCl → MnCl₂ + Cl₂ + H₂O", coeffs: "1, 4, 1, 1, 2", wrong: ["1, 2, 1, 1, 2", "1, 4, 1, 2, 2", "2, 4, 1, 1, 2"], balanced: "MnO₂ + 4HCl → MnCl₂ + Cl₂ + 2H₂O", marks: 3 },
  { kind: "ba", diff: "hard", skeleton: "NH₃ + O₂ → N₂ + H₂O", coeffs: "4, 3, 2, 6", wrong: ["4, 3, 2, 3", "2, 3, 1, 6", "4, 2, 2, 6"], balanced: "4NH₃ + 3O₂ → 2N₂ + 6H₂O", marks: 3 },
  { kind: "ba", diff: "hard", skeleton: "NaHCO₃ → Na₂CO₃ + H₂O + CO₂", coeffs: "2, 1, 1, 1", wrong: ["1, 1, 1, 1", "2, 2, 1, 1", "2, 1, 2, 1"], balanced: "2NaHCO₃ → Na₂CO₃ + H₂O + CO₂", marks: 3 },
  { kind: "ba", diff: "hard", skeleton: "KClO₃ → KCl + O₂", coeffs: "2, 2, 3", wrong: ["2, 2, 2", "1, 1, 2", "2, 1, 3"], balanced: "2KClO₃ → 2KCl + 3O₂", marks: 3 },
];

// Mole concept — banked (12)
const MOLE_BANK: ItemDef[] = [
  bank("easy", "ws.m.q1", 0, 1), // 6.022 × 10²³ particles
  bank("easy", "ws.m.q2", 0, 1), // SI unit = mole
  bank("easy", "ws.m.q3", 0, 1), // 22.4 L at STP
  bank("easy", "ws.m.q4", 0, 1), // g/mol
  bank("medium", "ws.m.q5", 0, 2), // M(H₂O) ≈ 18 g/mol
  bank("medium", "ws.m.q6", 0, 2), // 18 g water = 1 mol
  bank("medium", "ws.m.q7", 0, 2), // 0.5 × 44 = 22 g
  bank("medium", "ws.m.q8", 3, 2), // 1 mol always = same particles
  bank("hard", "ws.m.q9", 0, 3), // 2 × 6.022e23 = 1.204 × 10²⁴
  bank("hard", "ws.m.q10", 0, 3), // 44.8 / 22.4 = 2 mol
  bank("hard", "ws.m.q11", 0, 3), // 1 g H₂ (0.5 mol) > 1 g O₂ (0.031 mol)
  bank("hard", "ws.m.q12", 0, 3), // 0.5 mol × 12 = 6 g
];

// Mole concept — computed templates (18: 6 molar-mass, 6 moles-in, 6 mass-of)
const MOLE_TPL: ItemDef[] = [
  { kind: "mm", diff: "easy", nameKey: "ws.c.water", formula: "H₂O", marks: 1 },
  { kind: "mm", diff: "easy", nameKey: "ws.c.carbonDioxide", formula: "CO₂", marks: 1 },
  { kind: "mm", diff: "easy", nameKey: "ws.c.sodiumChloride", formula: "NaCl", marks: 1 },
  { kind: "mm", diff: "easy", nameKey: "ws.c.magnesiumOxide", formula: "MgO", marks: 1 },
  { kind: "mm", diff: "easy", nameKey: "ws.c.oxygenGas", formula: "O₂", marks: 1 },
  { kind: "mm", diff: "easy", nameKey: "ws.c.ammonia", formula: "NH₃", marks: 1 },
  { kind: "mi", diff: "medium", nameKey: "ws.c.water", formula: "H₂O", mass: 36, marks: 2 },
  { kind: "mi", diff: "medium", nameKey: "ws.c.carbonDioxide", formula: "CO₂", mass: 44, marks: 2 },
  { kind: "mi", diff: "medium", nameKey: "ws.c.sulfuricAcid", formula: "H₂SO₄", mass: 9.8, marks: 2 },
  { kind: "mi", diff: "medium", nameKey: "ws.c.calciumCarbonate", formula: "CaCO₃", mass: 50, marks: 2 },
  { kind: "mi", diff: "medium", nameKey: "ws.c.glucose", formula: "C₆H₁₂O₆", mass: 90, marks: 2 },
  { kind: "mi", diff: "medium", nameKey: "ws.c.ammonia", formula: "NH₃", mass: 34, marks: 2 },
  { kind: "mo", diff: "hard", nameKey: "ws.c.water", formula: "H₂O", moles: 2, marks: 3 },
  { kind: "mo", diff: "hard", nameKey: "ws.c.carbonDioxide", formula: "CO₂", moles: 0.5, marks: 3 },
  { kind: "mo", diff: "hard", nameKey: "ws.c.sodiumChloride", formula: "NaCl", moles: 3, marks: 3 },
  { kind: "mo", diff: "hard", nameKey: "ws.c.sulfuricAcid", formula: "H₂SO₄", moles: 0.2, marks: 3 },
  { kind: "mo", diff: "hard", nameKey: "ws.c.calciumCarbonate", formula: "CaCO₃", moles: 1.5, marks: 3 },
  { kind: "mo", diff: "hard", nameKey: "ws.c.ammonia", formula: "NH₃", moles: 2.5, marks: 3 },
];

// Acids, bases & pH — banked (12)
const PH_BANK: ItemDef[] = [
  bankOpts("easy", "ws.p.q1", ["ws.ph.opt.acidic", "ws.ph.opt.basic", "ws.ph.opt.neutral", "ws.ph.opt.cannot"], 2, 1), // pH 7 = neutral
  bankOpts("easy", "ws.p.q2", ["ws.ph.opt.acidic", "ws.ph.opt.basic", "ws.ph.opt.neutral", "ws.p.q2.o4"], 1, 1), // red litmus → blue = basic
  bank("easy", "ws.p.q3", 0, 1), // sour = acid
  bankOpts("easy", "ws.p.q4", ["ws.s.lemonJuice", "ws.s.soapSolution", "ws.s.vinegar", "ws.s.diluteHcl"], 1, 1), // soap solution = base
  bank("medium", "ws.p.q5", 0, 2), // acid + base → salt + water
  bank("medium", "ws.p.q6", 0, 2), // antacid neutralises acid
  bank("medium", "ws.p.q7", 0, 2), // pH 7 → 1 = increasingly acidic
  bank("medium", "ws.p.q8", 0, 2), // 0 to 14
  bank("hard", "ws.p.q9", 1, 3), // 0.001 M HCl → pH 3
  bank("hard", "ws.p.q10", 1, 3), // sodium carbonate solution is basic
  bank("hard", "ws.p.q11", 0, 3), // tooth decay below pH 5.5
  bank("hard", "ws.p.q12", 0, 3), // curd = lactic acid
];

// Acids, bases & pH — classification templates (18: 6 acidic / 6 basic / 6 neutral)
const PH_TPL: ItemDef[] = [
  { kind: "ph", diff: "easy", nameKey: "ws.s.diluteHcl", ph: "1", cat: 0, marks: 1 },
  { kind: "ph", diff: "easy", nameKey: "ws.s.lemonJuice", ph: "2", cat: 0, marks: 1 },
  { kind: "ph", diff: "easy", nameKey: "ws.s.vinegar", ph: "3", cat: 0, marks: 1 },
  { kind: "ph", diff: "easy", nameKey: "ws.s.tomatoJuice", ph: "4", cat: 0, marks: 1 },
  { kind: "ph", diff: "easy", nameKey: "ws.s.blackCoffee", ph: "5", cat: 0, marks: 1 },
  { kind: "ph", diff: "easy", nameKey: "ws.s.orangeJuice", ph: "4", cat: 0, marks: 1 },
  { kind: "ph", diff: "medium", nameKey: "ws.s.soapSolution", ph: "10", cat: 1, marks: 2 },
  { kind: "ph", diff: "medium", nameKey: "ws.s.bakingSodaSolution", ph: "9", cat: 1, marks: 2 },
  { kind: "ph", diff: "medium", nameKey: "ws.s.limeWater", ph: "12", cat: 1, marks: 2 },
  { kind: "ph", diff: "medium", nameKey: "ws.s.milkOfMagnesia", ph: "10", cat: 1, marks: 2 },
  { kind: "ph", diff: "medium", nameKey: "ws.s.ammoniaSolution", ph: "11", cat: 1, marks: 2 },
  { kind: "ph", diff: "medium", nameKey: "ws.s.sodiumHydroxideSolution", ph: "14", cat: 1, marks: 2 },
  { kind: "ph", diff: "hard", nameKey: "ws.s.pureWater", ph: "7", cat: 2, marks: 3 },
  { kind: "ph", diff: "hard", nameKey: "ws.s.sugarSolution", ph: "7", cat: 2, marks: 3 },
  { kind: "ph", diff: "hard", nameKey: "ws.s.glucoseSolution", ph: "7", cat: 2, marks: 3 },
  { kind: "ph", diff: "hard", nameKey: "ws.s.commonSaltSolution", ph: "7", cat: 2, marks: 3 },
  { kind: "ph", diff: "hard", nameKey: "ws.s.ethanol", ph: "7", cat: 2, marks: 3 },
  { kind: "ph", diff: "hard", nameKey: "ws.s.potassiumNitrateSolution", ph: "7", cat: 2, marks: 3 },
];

// Periodic table — banked (12)
const PER_BANK: ItemDef[] = [
  bank("easy", "ws.t.q1", 0, 1), // 7 periods
  bank("easy", "ws.t.q2", 0, 1), // 18 groups
  bank("easy", "ws.t.q3", 1, 1), // lightest = hydrogen
  bank("easy", "ws.t.q4", 0, 1), // potassium = K
  bank("medium", "ws.t.q5", 0, 2), // same valence electrons
  bank("medium", "ws.t.q6", 0, 2), // noble gases = group 18
  bank("medium", "ws.t.q7", 0, 2), // halogens = group 17
  bank("medium", "ws.t.q8", 0, 2), // increasing atomic number
  bank("hard", "ws.t.q9", 0, 3), // Moseley
  bank("hard", "ws.t.q10", 0, 3), // iron = transition metal
  bank("hard", "ws.t.q11", 0, 3), // Z=12 (Mg) → group 2
  bank("hard", "ws.t.q12", 0, 3), // Li and Na both group 1
];

// Periodic table — dataset-driven templates (18: 6 atomic number / 6 symbol / 6 name)
const PER_TPL: ItemDef[] = [
  { kind: "az", diff: "easy", z: 8, marks: 1 }, // oxygen
  { kind: "az", diff: "easy", z: 6, marks: 1 }, // carbon
  { kind: "az", diff: "easy", z: 26, marks: 1 }, // iron
  { kind: "az", diff: "easy", z: 20, marks: 1 }, // calcium
  { kind: "az", diff: "easy", z: 30, marks: 1 }, // zinc
  { kind: "az", diff: "easy", z: 11, marks: 1 }, // sodium
  { kind: "sy", diff: "medium", z: 11, wrong: ["Sn", "Nd", "S"], marks: 2 }, // Na
  { kind: "sy", diff: "medium", z: 19, wrong: ["P", "Pt", "Po"], marks: 2 }, // K
  { kind: "sy", diff: "medium", z: 13, wrong: ["Am", "Ar", "Ag"], marks: 2 }, // Al
  { kind: "sy", diff: "medium", z: 17, wrong: ["C", "Cr", "Ca"], marks: 2 }, // Cl
  { kind: "sy", diff: "medium", z: 16, wrong: ["Si", "Sr", "Se"], marks: 2 }, // S
  { kind: "sy", diff: "medium", z: 12, wrong: ["Mn", "Mo", "Ag"], marks: 2 }, // Mg
  { kind: "ns", diff: "hard", z: 79, marks: 3 }, // Au
  { kind: "ns", diff: "hard", z: 29, marks: 3 }, // Cu
  { kind: "ns", diff: "hard", z: 30, marks: 3 }, // Zn
  { kind: "ns", diff: "hard", z: 7, marks: 3 }, // N
  { kind: "ns", diff: "hard", z: 47, marks: 3 }, // Ag
  { kind: "ns", diff: "hard", z: 2, marks: 3 }, // He
];

const BANKS: Record<Exclude<TopicId, "mixed">, Record<Diff, ItemDef[]>> = {
  valency: { easy: [...VAL_BANK.slice(0, 4), ...VAL_TPL.slice(0, 6)], medium: [...VAL_BANK.slice(4, 8), ...VAL_TPL.slice(6, 12)], hard: [...VAL_BANK.slice(8, 12), ...VAL_TPL.slice(12, 18)] },
  balancing: { easy: [...BAL_BANK.slice(0, 4), ...BAL_TPL.slice(0, 6)], medium: [...BAL_BANK.slice(4, 8), ...BAL_TPL.slice(6, 12)], hard: [...BAL_BANK.slice(8, 12), ...BAL_TPL.slice(12, 18)] },
  mole: { easy: [...MOLE_BANK.slice(0, 4), ...MOLE_TPL.slice(0, 6)], medium: [...MOLE_BANK.slice(4, 8), ...MOLE_TPL.slice(6, 12)], hard: [...MOLE_BANK.slice(8, 12), ...MOLE_TPL.slice(12, 18)] },
  ph: { easy: [...PH_BANK.slice(0, 4), ...PH_TPL.slice(0, 6)], medium: [...PH_BANK.slice(4, 8), ...PH_TPL.slice(6, 12)], hard: [...PH_BANK.slice(8, 12), ...PH_TPL.slice(12, 18)] },
  periodic: { easy: [...PER_BANK.slice(0, 4), ...PER_TPL.slice(0, 6)], medium: [...PER_BANK.slice(4, 8), ...PER_TPL.slice(6, 12)], hard: [...PER_BANK.slice(8, 12), ...PER_TPL.slice(12, 18)] },
};

function poolsFor(topic: TopicId): Record<Diff, ItemDef[]> {
  if (topic !== "mixed") return BANKS[topic];
  const merge = (d: Diff): ItemDef[] =>
    (Object.keys(BANKS) as Exclude<TopicId, "mixed">[]).flatMap((k) => BANKS[k][d]);
  return { easy: merge("easy"), medium: merge("medium"), hard: merge("hard") };
}

// ─── Question resolution ─────────────────────────────────────────────────────

function finish(q: string, values: string[], correctValue: string, marks: number, rng: () => number, note?: string): GenQuestion {
  const options = shuffle(values, rng);
  const idx = options.indexOf(correctValue);
  return { q, options, correct: idx === -1 ? 0 : idx, marks, note };
}

function resolveItem(item: ItemDef, rng: () => number, t: TFn): GenQuestion {
  switch (item.kind) {
    case "b": {
      const values = item.opts.map((k) => t(k));
      return finish(t(item.q), values, values[item.correct], item.marks, rng);
    }
    case "fo":
      return finish(
        t("ws.q.formulaOf", { compound: t(item.nameKey) }),
        [item.formula, ...item.wrong],
        item.formula,
        item.marks,
        rng
      );
    case "ba":
      return finish(
        t("ws.q.balance", { equation: item.skeleton }),
        [item.coeffs, ...item.wrong],
        item.coeffs,
        item.marks,
        rng,
        item.balanced
      );
    case "mm": {
      const m = molarMass(item.formula);
      return finish(
        t("ws.q.molarMass", { name: t(item.nameKey), formula: item.formula }),
        [fmt(m), ...numPool(m, [m + 20, m - 20, m * 2, m / 2, m + 10])],
        fmt(m),
        item.marks,
        rng
      );
    }
    case "mi": {
      const m = molarMass(item.formula);
      const correct = item.mass / m;
      return finish(
        t("ws.q.molesIn", { mass: String(item.mass), name: t(item.nameKey), molar: fmt(m) }),
        [fmt(correct), ...numPool(correct, [correct * 2, correct / 2, item.mass * m])],
        fmt(correct),
        item.marks,
        rng
      );
    }
    case "mo": {
      const m = molarMass(item.formula);
      const correct = item.moles * m;
      return finish(
        t("ws.q.massOf", { moles: String(item.moles), name: t(item.nameKey) }),
        [fmt(correct), ...numPool(correct, [m, correct * 2, correct / 2, correct + 10])],
        fmt(correct),
        item.marks,
        rng
      );
    }
    case "ph":
      return {
        q: t("ws.q.phClassify", { solution: t(item.nameKey), ph: item.ph }),
        options: [t("ws.ph.opt.acidic"), t("ws.ph.opt.basic"), t("ws.ph.opt.neutral"), t("ws.ph.opt.cannot")],
        correct: item.cat,
        marks: item.marks,
      };
    case "az": {
      const values = [item.z, item.z - 1, item.z + 1, item.z + 2]
        .filter((n) => n >= 1 && n <= 118)
        .map(String);
      return finish(t("ws.q.atomicNumber", { name: elName(item.z, t) }), values, String(item.z), item.marks, rng);
    }
    case "sy": {
      const el = getElement(item.z);
      const sym = el?.symbol ?? "";
      return finish(t("ws.q.symbolOf", { name: elName(item.z, t) }), [sym, ...item.wrong], sym, item.marks, rng);
    }
    case "ns": {
      const el = getElement(item.z);
      const sym = el?.symbol ?? "";
      const others = shuffle(
        ELEMENT_POOL.filter((z) => z !== item.z),
        rng
      )
        .slice(0, 3)
        .map((z) => elName(z, t));
      const correctName = elName(item.z, t);
      return finish(t("ws.q.nameOfSymbol", { sym }), [correctName, ...others], correctName, item.marks, rng);
    }
    default:
      return { q: "", options: [], correct: 0, marks: 0 };
  }
}

/**
 * Deterministic worksheet generation: the same (seed, topic, difficulty, count)
 * always produces the identical sheet, in any locale, on any machine.
 */
function generateWorksheet(seed: number, topic: TopicId, difficulty: Diff, count: number, t: TFn): GenQuestion[] {
  const rng = mulberry32(seed >>> 0);
  const pools = poolsFor(topic);
  const order: Diff[] =
    difficulty === "easy"
      ? ["easy", "medium", "hard"]
      : difficulty === "hard"
        ? ["hard", "medium", "easy"]
        : ["medium", "easy", "hard"];
  const picked: ItemDef[] = [];
  for (const d of order) {
    picked.push(...shuffle(pools[d], rng));
    if (picked.length >= count) break;
  }
  return picked.slice(0, count).map((item) => resolveItem(item, rng, t));
}

// ─── Printed paper pieces ────────────────────────────────────────────────────

function MarksTable({ questions, offset, t }: { questions: GenQuestion[]; offset: number; t: TFn }) {
  const sum = questions.reduce((acc, q) => acc + q.marks, 0);
  return (
    <table className="ws-marks w-full border-collapse text-xs">
      <tbody>
        <tr>
          <th className="border border-black px-2 py-1 text-left font-bold">{t("ws.paper.colQ")}</th>
          {questions.map((_, i) => (
            <td key={i} className="border border-black px-2 py-1 text-center">
              {offset + i + 1}
            </td>
          ))}
          <th className="border border-black px-2 py-1 text-center font-bold">{t("ws.paper.colTotal")}</th>
        </tr>
        <tr>
          <th className="border border-black px-2 py-1 text-left font-bold">{t("ws.paper.colMarks")}</th>
          {questions.map((q, i) => (
            <td key={i} className="border border-black px-2 py-1 text-center">
              {q.marks}
            </td>
          ))}
          <td className="border border-black px-2 py-1 text-center font-bold">{sum}</td>
        </tr>
        <tr>
          <th className="border border-black px-2 py-1 text-left font-bold">{t("ws.paper.colObtained")}</th>
          {questions.map((_, i) => (
            <td key={i} className="h-7 border border-black px-2" />
          ))}
          <td className="border border-black px-2 py-1" />
        </tr>
      </tbody>
    </table>
  );
}

function QuestionRow({ num, question, t }: { num: number; question: GenQuestion; t: TFn }) {
  return (
    <div className="ws-q py-3">
      <p className="text-sm font-medium leading-relaxed">
        <span className="font-bold">{t("ws.paper.qNum", { num })}</span> {question.q}
        <span className="float-right">[{question.marks}]</span>
      </p>
      <div className="mt-1.5 grid gap-x-8 gap-y-1 pl-5 text-sm sm:grid-cols-2">
        {question.options.map((opt, oi) => (
          <p key={oi}>
            {t(OPT_KEYS[oi])}) {opt}
          </p>
        ))}
      </div>
    </div>
  );
}

function WorksheetPaper({
  title,
  school,
  nameDate,
  questions,
  seed,
  t,
}: {
  title: string;
  school: string;
  nameDate: boolean;
  questions: GenQuestion[];
  seed: number;
  t: TFn;
}) {
  const total = questions.reduce((acc, q) => acc + q.marks, 0);
  const chunks: GenQuestion[][] = [];
  for (let i = 0; i < questions.length; i += 10) chunks.push(questions.slice(i, i + 10));
  return (
    <div className="ws-paper mx-auto w-full max-w-[210mm] rounded-lg bg-white p-5 text-black shadow-lg sm:p-8">
      <div className="text-center">
        <h2 className="text-lg font-bold sm:text-xl">{title}</h2>
        {school.trim() !== "" && <p className="mt-0.5 text-sm">{school}</p>}
      </div>
      <div className="mt-3 flex justify-between text-xs sm:text-sm">
        <span>{t("ws.paper.time")}</span>
        <span className="font-semibold">{t("ws.paper.maxMarks", { marks: total })}</span>
      </div>
      {nameDate && (
        <div className="mt-4 flex gap-4 text-xs sm:text-sm">
          <span className="flex-1">
            {t("ws.paper.name")}{" "}
            <span className="inline-block w-3/5 border-b border-black">&nbsp;</span>
          </span>
          <span className="w-44 shrink-0">
            {t("ws.paper.date")}{" "}
            <span className="inline-block w-20 border-b border-black">&nbsp;</span>
          </span>
        </div>
      )}
      <div className="mt-4 space-y-3">
        {chunks.map((chunk, ci) => (
          <MarksTable key={ci} questions={chunk} offset={ci * 10} t={t} />
        ))}
      </div>
      <p className="mt-4 text-xs">{t("ws.paper.instructions")}</p>
      <div className="mt-1 divide-y divide-neutral-300">
        {questions.map((q, i) => (
          <QuestionRow key={i} num={i + 1} question={q} t={t} />
        ))}
      </div>
      <p className="mt-6 text-center text-xs font-semibold tracking-wide">{t("ws.paper.end")}</p>
      <div className="mt-3 flex justify-between border-t border-black pt-1.5 text-[10px]">
        <span>{t("ws.paper.page", { n: 1 })}</span>
        <span>{t("ws.seed.chip", { seed })}</span>
      </div>
    </div>
  );
}

function KeyPaper({
  title,
  questions,
  seed,
  t,
}: {
  title: string;
  questions: GenQuestion[];
  seed: number;
  t: TFn;
}) {
  return (
    <div id="ws-key-sheet" className="ws-paper mx-auto w-full max-w-[210mm] rounded-lg bg-white p-5 text-black shadow-lg sm:p-8">
      <div className="text-center">
        <h2 className="text-lg font-bold sm:text-xl">{t("ws.key.title")}</h2>
        <p className="mt-0.5 text-sm">{title}</p>
        <p className="mt-1 text-xs italic">{t("ws.key.note")}</p>
      </div>
      <div className="mt-5 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
        {questions.map((q, i) => (
          <div key={i} className="ws-q flex gap-1.5 leading-relaxed">
            <span className="font-bold">{t("ws.paper.qNum", { num: i + 1 })}</span>
            <span>
              <span className="font-bold">{t(OPT_KEYS[q.correct])}</span> — {q.options[q.correct]}
              {q.note && <span className="block text-xs text-neutral-600">{q.note}</span>}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-6 flex justify-between border-t border-black pt-1.5 text-[10px]">
        <span>{t("ws.key.title")}</span>
        <span>{t("ws.seed.chip", { seed })}</span>
      </div>
    </div>
  );
}

// ─── Main component ──────────────────────────────────────────────────────────

export function WorksheetGenerator() {
  const { t } = useI18n();
  const [topic, setTopic] = useState<TopicId>("valency");
  const [difficulty, setDifficulty] = useState<Diff>("easy");
  const [count, setCount] = useState(10);
  const [title, setTitle] = useState("");
  const [school, setSchool] = useState("");
  const [nameDate, setNameDate] = useState(true);
  const [seed, setSeed] = useState<number | null>(null);
  const [showKey, setShowKey] = useState(false);

  // Hydration safety: the random seed is drawn once, after mount, never during render.
  useEffect(() => {
    setTimeout(() => setSeed(1000 + Math.floor(Math.random() * 9000)), 0);
  }, []);

  const questions = useMemo(
    () => (seed === null ? [] : generateWorksheet(seed, topic, difficulty, count, t)),
    [seed, topic, difficulty, count, t]
  );

  const totalMarks = useMemo(() => questions.reduce((acc, q) => acc + q.marks, 0), [questions]);

  const regenerate = () => {
    const next = 1000 + Math.floor(Math.random() * 9000);
    setSeed(next);
    toast.success(t("ws.toast.created", { seed: next }));
  };

  const paperTitle = title.trim() !== "" ? title.trim() : t("ws.title.default");

  return (
    <div className="space-y-6">
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />

      {/* Header */}
      <div className="flex items-center gap-3 print:hidden">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-amber-500/10 ring-1 ring-emerald-400/40">
          <FileText className="h-6 w-6 text-emerald-300" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{t("module.worksheet.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("module.worksheet.desc")}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        {/* Builder form */}
        <aside className="print:hidden">
          <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
            <div className="flex items-center gap-2">
              <Settings2 className="h-5 w-5 text-emerald-300" />
              <h2 className="font-bold">{t("ws.builder")}</h2>
            </div>

            <div className="mt-4 space-y-4">
              {/* Topic */}
              <div className="space-y-1.5">
                <Label htmlFor="ws-topic">{t("ws.topic.label")}</Label>
                <Select value={topic} onValueChange={(v) => setTopic(v as TopicId)}>
                  <SelectTrigger id="ws-topic" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TOPICS.map((tp) => (
                      <SelectItem key={tp.id} value={tp.id}>
                        {t(tp.labelKey)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Difficulty */}
              <div className="space-y-1.5">
                <Label htmlFor="ws-difficulty">{t("ws.difficulty.label")}</Label>
                <Select value={difficulty} onValueChange={(v) => setDifficulty(v as Diff)}>
                  <SelectTrigger id="ws-difficulty" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DIFFS.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {t(d.labelKey)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Question count */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="ws-count">{t("ws.count.label")}</Label>
                  <span className="rounded-md border border-border/60 bg-background/40 px-2 py-0.5 text-xs font-bold">
                    {t("ws.count.value", { n: count })}
                  </span>
                </div>
                <Slider
                  id="ws-count"
                  min={5}
                  max={20}
                  step={1}
                  value={[count]}
                  onValueChange={(v) => setCount(v[0] ?? 10)}
                />
              </div>

              {/* Title + school */}
              <div className="space-y-1.5">
                <Label htmlFor="ws-title">{t("ws.title.label")}</Label>
                <Input
                  id="ws-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t("ws.title.default")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ws-school">{t("ws.school.label")}</Label>
                <Input
                  id="ws-school"
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                  placeholder={t("ws.school.placeholder")}
                />
              </div>

              {/* Name / date lines */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-background/30 px-3 py-2.5">
                <div>
                  <Label htmlFor="ws-namedate">{t("ws.nameDate.label")}</Label>
                  <p className="text-xs text-muted-foreground">{t("ws.nameDate.desc")}</p>
                </div>
                <Switch id="ws-namedate" checked={nameDate} onCheckedChange={setNameDate} />
              </div>

              {/* Seed */}
              <div className="space-y-1.5 rounded-xl border border-primary/30 bg-primary/5 p-3">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="ws-seed">{t("ws.seed.label")}</Label>
                  {seed !== null && (
                    <Badge variant="secondary" className="font-mono">
                      {t("ws.seed.chip", { seed })}
                    </Badge>
                  )}
                </div>
                <div className="flex gap-2">
                  <Input
                    id="ws-seed"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={seed ?? ""}
                    placeholder={t("ws.seed.placeholder")}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (v === "") {
                        setSeed(null);
                        return;
                      }
                      const n = Math.floor(Number(v));
                      setSeed(Number.isFinite(n) && n >= 0 ? n : null);
                    }}
                  />
                  <Button type="button" variant="outline" size="sm" onClick={regenerate} className="shrink-0">
                    <RefreshCw className="h-4 w-4" />
                    {t("ws.btn.regenerate")}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">{t("ws.seed.hint")}</p>
              </div>
            </div>
          </div>
        </aside>

        {/* Preview */}
        <section className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 print:hidden">
            <h2 className="font-bold">{t("ws.preview.title")}</h2>
            <p className="text-xs text-muted-foreground">{t("ws.preview.note")}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Badge variant="outline">{t("ws.summary", { count: questions.length, marks: totalMarks })}</Badge>
            <div className="ml-auto flex gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setShowKey((v) => !v)}>
                <FileText className="h-4 w-4" />
                {showKey ? t("ws.key.hide") : t("ws.key.show")}
              </Button>
              <Button type="button" size="sm" onClick={() => window.print()} disabled={seed === null}>
                <Printer className="h-4 w-4" />
                {t("ws.btn.print")}
              </Button>
            </div>
          </div>

          {seed === null ? (
            <div className="rounded-2xl border border-dashed border-border/60 p-10 text-center text-sm text-muted-foreground print:hidden">
              {t("ws.preview.placeholder")}
            </div>
          ) : (
            <div id="ws-print-root" className="space-y-6">
              <WorksheetPaper
                title={paperTitle}
                school={school}
                nameDate={nameDate}
                questions={questions}
                seed={seed}
                t={t}
              />
              {showKey && <KeyPaper title={paperTitle} questions={questions} seed={seed} t={t} />}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
