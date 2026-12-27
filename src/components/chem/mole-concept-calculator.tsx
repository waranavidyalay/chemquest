"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Boxes,
  GraduationCap,
  Repeat,
  Scale,
} from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ELEMENTS } from "@/lib/chem/elements";
import { cn } from "@/lib/utils";

// ─── Chemistry constants ─────────────────────────────────────────────────────

const AVOGADRO = 6.022e23; // particles per mole
const MOLAR_VOLUME_STP = 22.4; // L/mol at 0 °C, 1 atm
const MOLAR_VOLUME_RTP = 24.0; // L/mol near room temperature / lab conditions
const XP_PER_CORRECT = 15;
const TOLERANCE_PCT = 0.02; // ±2 %
const QUESTIONS_PER_ROUND = 6;

// ─── Formula parsing (supports parentheses + unicode subscripts) ─────────────

const SUBSCRIPTS: Record<string, string> = {
  "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4",
  "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9",
};

const SUPERSCRIPT: Record<string, string> = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
  "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻",
};

interface Token {
  symbol: string;
  count: number;
}

/** Parse a chemical formula into element tokens. Returns null when invalid. */
function parseFormula(raw: string): Token[] | null {
  const src = raw.replace(/[₀-₉]/g, (c) => SUBSCRIPTS[c] ?? "");
  if (!src) return null;
  let pos = 0;

  const readCount = (): number => {
    let num = "";
    while (pos < src.length && src[pos] >= "0" && src[pos] <= "9") {
      num += src[pos];
      pos += 1;
    }
    return num ? parseInt(num, 10) : 1;
  };

  const parseSegment = (): Token[] | null => {
    const out: Token[] = [];
    while (pos < src.length) {
      const ch = src[pos];
      if (ch === ")") {
        pos += 1;
        const mult = readCount();
        return out.map((t) => ({ symbol: t.symbol, count: t.count * mult }));
      }
      if (ch === "(") {
        pos += 1;
        const inner = parseSegment();
        if (!inner) return null;
        out.push(...inner);
        continue;
      }
      if (ch < "A" || ch > "Z") return null;
      let symbol = ch;
      pos += 1;
      while (pos < src.length && src[pos] >= "a" && src[pos] <= "z") {
        symbol += src[pos];
        pos += 1;
      }
      out.push({ symbol, count: readCount() });
    }
    return out;
  };

  const tokens = parseSegment();
  if (!tokens || tokens.length === 0 || pos < src.length) return null;
  return tokens;
}

/** Molar mass of parsed tokens (g/mol) using the ELEMENTS dataset. */
function molarMassFromTokens(tokens: Token[]): number | null {
  let total = 0;
  for (const tk of tokens) {
    const el = ELEMENTS.find((e) => e.symbol === tk.symbol);
    if (!el) return null;
    total += el.mass * tk.count;
  }
  return total;
}

function analyzeFormula(raw: string): { tokens: Token[]; molarMass: number } | null {
  const tokens = parseFormula(raw);
  if (!tokens) return null;
  const molarMass = molarMassFromTokens(tokens);
  if (molarMass === null) return null;
  return { tokens, molarMass };
}

/** Merge repeated element symbols (e.g. CH₃COOH → C:2, H:4, O:2). */
function mergeTokens(tokens: Token[]): Token[] {
  const map = new Map<string, number>();
  for (const tk of tokens) map.set(tk.symbol, (map.get(tk.symbol) ?? 0) + tk.count);
  return Array.from(map, ([symbol, count]) => ({ symbol, count }));
}

// ─── Number formatting ───────────────────────────────────────────────────────

/** Fixed decimals with trailing zeros trimmed ("22.00" → "22"). */
function num(x: number, dp = 4): string {
  if (!Number.isFinite(x)) return "--";
  let s = x.toFixed(dp);
  if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
  return s === "-0" ? "0" : s;
}

/** Pretty scientific notation with unicode superscripts (6.022 × 10²³). */
function sci(x: number): string {
  if (!Number.isFinite(x)) return "--";
  if (x === 0) return "0";
  const [mant, exp] = x.toExponential(3).split("e");
  const e = parseInt(exp, 10);
  const digits = Math.abs(e)
    .toString()
    .split("")
    .map((d) => SUPERSCRIPT[d] ?? d)
    .join("");
  return `${mant} × 10${e < 0 ? "⁻" : ""}${digits}`;
}

/** Machine-parseable notation for editable particle inputs (e.g. 6.0220e+23). */
function particleInput(x: number): string {
  if (!Number.isFinite(x)) return "";
  return Math.abs(x) >= 1e6 ? x.toExponential(4) : num(x, 4);
}

function round(x: number, dp: number): number {
  const f = 10 ** dp;
  return Math.round(x * f) / f;
}

// ─── Compound dataset (molar masses computed from ELEMENTS) ──────────────────

interface Compound {
  formula: string;
  nameKey: string;
}

const COMPOUNDS: Compound[] = [
  { formula: "H₂O", nameKey: "mole.compound.water" },
  { formula: "CO₂", nameKey: "mole.compound.carbonDioxide" },
  { formula: "NaCl", nameKey: "mole.compound.sodiumChloride" },
  { formula: "CaCO₃", nameKey: "mole.compound.calciumCarbonate" },
  { formula: "H₂SO₄", nameKey: "mole.compound.sulphuricAcid" },
  { formula: "NaOH", nameKey: "mole.compound.sodiumHydroxide" },
  { formula: "O₂", nameKey: "mole.compound.oxygen" },
  { formula: "N₂", nameKey: "mole.compound.nitrogen" },
  { formula: "NH₃", nameKey: "mole.compound.ammonia" },
  { formula: "C₆H₁₂O₆", nameKey: "mole.compound.glucose" },
  { formula: "CH₄", nameKey: "mole.compound.methane" },
  { formula: "HCl", nameKey: "mole.compound.hydrogenChloride" },
  { formula: "KMnO₄", nameKey: "mole.compound.potassiumPermanganate" },
  { formula: "CuSO₄", nameKey: "mole.compound.copperSulphate" },
];

const COMPOUND_MASSES: number[] = COMPOUNDS.map((c) => {
  const parsed = analyzeFormula(c.formula);
  return parsed ? parsed.molarMass : NaN;
});

const CUSTOM_VALUE = "custom";

// ─── Practice problem generation (Math.random in effects/handlers only) ──────

type PracticeType = "massToMoles" | "molesToParticles" | "particlesToMass" | "volumeToMoles";

interface PracticeQuestion {
  type: PracticeType;
  compoundIndex: number;
  mass: number; // g (2 dp)
  moles: number; // mol
  particles23: number; // particles expressed in 10²³ units (3 dp)
  volume: number; // L at STP (1 dp)
  answer: number; // canonical correct answer
  unit: string; // "mol" | "particles" | "g"
}

const PRACTICE_TYPES: PracticeType[] = [
  "massToMoles",
  "molesToParticles",
  "particlesToMass",
  "volumeToMoles",
];

const NICE_MOL = [0.5, 1, 1.5, 2, 2.5, 3];
const SMALL_MOL = [0.1, 0.2, 0.25, 0.5, 1, 1.5, 2];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeQuestion(type: PracticeType): PracticeQuestion {
  const compoundIndex = Math.floor(Math.random() * COMPOUNDS.length);
  const molarMass = COMPOUND_MASSES[compoundIndex];
  const base = {
    type,
    compoundIndex,
    mass: 0,
    moles: 0,
    particles23: 0,
    volume: 0,
    answer: 0,
    unit: "mol",
  };
  if (type === "massToMoles") {
    const moles = pick(SMALL_MOL);
    const mass = round(moles * molarMass, 2);
    return { ...base, mass, moles, answer: mass / molarMass, unit: "mol" };
  }
  if (type === "molesToParticles") {
    const moles = pick(NICE_MOL);
    return { ...base, moles, answer: moles * AVOGADRO, unit: "particles" };
  }
  if (type === "particlesToMass") {
    const moles = pick(NICE_MOL);
    const particles23 = round(moles * 6.022, 3);
    const recovered = particles23 / 6.022;
    return { ...base, moles, particles23, answer: recovered * molarMass, unit: "g" };
  }
  const moles = pick([0.25, 0.5, 1, 1.5, 2, 2.5, 3]);
  const volume = round(moles * MOLAR_VOLUME_STP, 1);
  return { ...base, moles, volume, answer: volume / MOLAR_VOLUME_STP, unit: "mol" };
}

function makeRound(): PracticeQuestion[] {
  const first = shuffle(PRACTICE_TYPES);
  const extra = shuffle(PRACTICE_TYPES).slice(0, QUESTIONS_PER_ROUND - first.length);
  return [...first, ...extra].map(makeQuestion);
}

// ─── Shared building blocks ──────────────────────────────────────────────────

interface StepRow {
  label: string;
  content: ReactNode;
}

const TILE_CLS =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-violet-500/10 ring-1 ring-emerald-400/40";

const CHIP_CLS =
  "inline-flex min-h-[44px] items-center rounded-lg border border-border/40 bg-background/40 px-3 py-1 font-mono text-xs text-foreground/80 transition-colors hover:bg-background/70 hover:text-foreground";

const SEGMENT_CLS = "min-h-[44px] rounded-lg px-3 text-xs font-semibold transition-colors sm:text-sm";

const CARD_CLS = "rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6";

function SectionHeader({
  icon,
  title,
  desc,
}: {
  icon: ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className={TILE_CLS}>{icon}</div>
      <div className="min-w-0">
        <h2 className="text-base font-bold sm:text-lg">{title}</h2>
        <p className="text-sm text-muted-foreground">{desc}</p>
      </div>
    </div>
  );
}

function SolutionSteps({ rows }: { rows: StepRow[] }) {
  const { t } = useI18n();
  return (
    <div className="rounded-xl border border-border/60 bg-slate-950/70 p-4">
      <p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-cyan-300">
        <Repeat className="h-4 w-4 shrink-0" aria-hidden="true" />
        {t("mole.steps.title")}
      </p>
      <div className="space-y-2.5">
        {rows.map((row) => (
          <div
            key={row.label}
            className="grid grid-cols-[92px_1fr] items-start gap-x-3 sm:grid-cols-[118px_1fr]"
          >
            <span className="w-fit rounded-md border border-border/40 bg-background/50 px-2 py-1 text-[10px] font-bold uppercase leading-tight text-muted-foreground">
              {row.label}
            </span>
            <div className="min-w-0 break-words font-mono text-[13px] leading-relaxed text-foreground/90">
              {row.content}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ArrowChip({ dir, label }: { dir: "up" | "down" | "left" | "right"; label: string }) {
  const Icon =
    dir === "up" ? ArrowUp : dir === "down" ? ArrowDown : dir === "left" ? ArrowLeft : ArrowRight;
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-border/50 bg-background/60 px-2 py-1 font-mono text-[10px] text-muted-foreground">
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}

function MapBox({ label, unit, className }: { label: string; unit: string; className?: string }) {
  return (
    <div
      className={cn(
        "flex min-h-[64px] flex-col items-center justify-center rounded-xl border px-3 py-3 text-center",
        className
      )}
    >
      <span className="text-sm font-bold">{label}</span>
      <span className="font-mono text-xs text-muted-foreground">{unit}</span>
    </div>
  );
}

// ─── Main component ──────────────────────────────────────────────────────────

type ConvField = "mass" | "moles" | "particles";
type GasField = "volume" | "moles" | "mass";

export function MoleConceptCalculator() {
  const { t } = useI18n();
  const { addXp } = useGame();

  // ── Tool 1: mass ⇄ moles ⇄ particles ──
  const [compoundSel, setCompoundSel] = useState("0");
  const [convCustomMass, setConvCustomMass] = useState("");
  const [convField, setConvField] = useState<ConvField>("moles");
  const [convValue, setConvValue] = useState("1");

  const convCompound =
    compoundSel === CUSTOM_VALUE ? null : COMPOUNDS[Number(compoundSel)] ?? COMPOUNDS[0];
  const convParsed = useMemo(
    () => (convCompound ? analyzeFormula(convCompound.formula) : null),
    [convCompound]
  );
  const convMerged = convParsed ? mergeTokens(convParsed.tokens) : [];
  const convMolarMass = convCompound && convParsed ? convParsed.molarMass : parseFloat(convCustomMass);
  const convValid = Number.isFinite(convMolarMass) && convMolarMass > 0;

  const conv = useMemo(() => {
    if (!convValid) return null;
    const raw = parseFloat(convValue);
    if (!Number.isFinite(raw)) return null;
    const moles =
      convField === "moles" ? raw : convField === "mass" ? raw / convMolarMass : raw / AVOGADRO;
    return { moles, mass: moles * convMolarMass, particles: moles * AVOGADRO };
  }, [convValid, convValue, convField, convMolarMass]);

  const convShown = {
    mass: convField === "mass" ? convValue : conv ? num(conv.mass, 4) : "",
    moles: convField === "moles" ? convValue : conv ? num(conv.moles, 6) : "",
    particles: convField === "particles" ? convValue : conv ? particleInput(conv.particles) : "",
  };

  const handleConvInput = (field: ConvField, value: string) => {
    setConvField(field);
    setConvValue(value);
  };

  const onConvCompoundChange = (value: string) => {
    setCompoundSel(value);
    if (value !== CUSTOM_VALUE) {
      setConvField("moles");
      setConvValue("1");
    }
  };

  // ── Tool 2: gas volumes ──
  const [gasCompoundSel, setGasCompoundSel] = useState("1");
  const [gasCustomMass, setGasCustomMass] = useState("");
  const [rtp, setRtp] = useState(false);
  const [gasField, setGasField] = useState<GasField>("moles");
  const [gasValue, setGasValue] = useState("1");

  const molarVolume = rtp ? MOLAR_VOLUME_RTP : MOLAR_VOLUME_STP;
  const gasCompound =
    gasCompoundSel === CUSTOM_VALUE ? null : COMPOUNDS[Number(gasCompoundSel)] ?? COMPOUNDS[0];
  const gasMolarMass =
    gasCompound ? COMPOUND_MASSES[Number(gasCompoundSel)] || NaN : parseFloat(gasCustomMass);
  const gasValid = Number.isFinite(gasMolarMass) && gasMolarMass > 0;

  const gas = useMemo(() => {
    if (!gasValid) return null;
    const raw = parseFloat(gasValue);
    if (!Number.isFinite(raw)) return null;
    const moles =
      gasField === "moles" ? raw : gasField === "volume" ? raw / molarVolume : raw / gasMolarMass;
    return { moles, volume: moles * molarVolume, mass: moles * gasMolarMass };
  }, [gasValid, gasValue, gasField, gasMolarMass, molarVolume]);

  const gasShown = {
    moles: gasField === "moles" ? gasValue : gas ? num(gas.moles, 6) : "",
    volume: gasField === "volume" ? gasValue : gas ? num(gas.volume, 4) : "",
    mass: gasField === "mass" ? gasValue : gas ? num(gas.mass, 4) : "",
  };

  const handleGasInput = (field: GasField, value: string) => {
    setGasField(field);
    setGasValue(value);
  };

  const onGasCompoundChange = (value: string) => {
    setGasCompoundSel(value);
    if (value !== CUSTOM_VALUE) {
      setGasField("moles");
      setGasValue("1");
    }
  };

  // ── Tool 3: atom counter ──
  const [counterFormula, setCounterFormula] = useState("H₂O");
  const [counterAmount, setCounterAmount] = useState("2");
  const [counterMode, setCounterMode] = useState<"moles" | "particles">("moles");

  const counterParsed = useMemo(() => analyzeFormula(counterFormula), [counterFormula]);
  const counterMerged = counterParsed ? mergeTokens(counterParsed.tokens) : [];
  const counterAmt = parseFloat(counterAmount);
  const counterN = counterMode === "moles" ? counterAmt : counterAmt / AVOGADRO;
  const counterRows = counterMerged.map((tk) => {
    const molAtoms = counterN * tk.count;
    return { ...tk, molAtoms, atoms: molAtoms * AVOGADRO };
  });
  const counterTotalPerUnit = counterMerged.reduce((sum, tk) => sum + tk.count, 0);
  const counterFirst = counterMerged[0];
  const counterFirstAtoms = counterRows[0];

  // ── Tool 4: practice ──
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [userInput, setUserInput] = useState("");
  const [result, setResult] = useState<null | "correct" | "wrong">(null);
  const [score, setScore] = useState(0);
  const [roundKey, setRoundKey] = useState(0);

  useEffect(() => {
    setTimeout(() => setQuestions(makeRound()), 0);
  }, []);

  const question = questions[qIndex];
  const finished = questions.length > 0 && result !== null && qIndex === questions.length - 1;

  const startRound = () => {
    setQuestions(makeRound());
    setQIndex(0);
    setUserInput("");
    setResult(null);
    setScore(0);
    setRoundKey((k) => k + 1);
  };

  const checkAnswer = () => {
    if (!question || result !== null) return;
    const trimmed = userInput.trim();
    if (!trimmed) return;
    const guess = Number(trimmed);
    if (!Number.isFinite(guess)) return;
    const ok = Math.abs(guess - question.answer) <= TOLERANCE_PCT * Math.abs(question.answer);
    setResult(ok ? "correct" : "wrong");
    if (ok) {
      setScore((s) => s + 1);
      addXp(XP_PER_CORRECT);
      toast.success(t("mole.practice.xpToast"));
    }
  };

  const goNext = () => {
    if (qIndex >= questions.length - 1) return;
    setQIndex((i) => i + 1);
    setUserInput("");
    setResult(null);
  };

  const questionText = (q: PracticeQuestion): string => {
    const name = t(COMPOUNDS[q.compoundIndex].nameKey);
    if (q.type === "massToMoles") return t("mole.practice.q.massToMoles", { mass: num(q.mass, 2), name });
    if (q.type === "molesToParticles")
      return t("mole.practice.q.molesToParticles", { moles: num(q.moles, 2), name });
    if (q.type === "particlesToMass")
      return t("mole.practice.q.particlesToMass", { particles: `${num(q.particles23, 3)} × 10²³`, name });
    return t("mole.practice.q.volumeToMoles", { volume: num(q.volume, 1) });
  };

  const answerText = (q: PracticeQuestion): string => {
    if (q.unit === "particles") return sci(q.answer);
    if (q.unit === "g") return num(q.answer, 2);
    return num(q.answer, 6);
  };

  const practiceSolution = (q: PracticeQuestion): StepRow[] => {
    const name = t(COMPOUNDS[q.compoundIndex].nameKey);
    const mm = COMPOUND_MASSES[q.compoundIndex];
    if (q.type === "massToMoles") {
      return [
        { label: t("mole.steps.given"), content: t("mole.practice.given.mass", { mass: num(q.mass, 2), name, molar: num(mm, 3) }) },
        { label: t("mole.steps.formula"), content: "n = m ÷ M" },
        { label: t("mole.steps.substitute"), content: <>n = {num(q.mass, 2)} ÷ {num(mm, 3)} = {num(q.answer, 6)} mol</> },
        { label: t("mole.steps.result"), content: <>n = {num(q.answer, 6)} mol</> },
      ];
    }
    if (q.type === "molesToParticles") {
      return [
        { label: t("mole.steps.given"), content: t("mole.practice.given.moles", { moles: num(q.moles, 2), name }) },
        { label: t("mole.steps.formula"), content: "N = n × Nₐ" },
        { label: t("mole.steps.substitute"), content: <>N = {num(q.moles, 2)} × {sci(AVOGADRO)} = {sci(q.answer)}</> },
        { label: t("mole.steps.result"), content: <>N = {sci(q.answer)} particles</> },
      ];
    }
    if (q.type === "particlesToMass") {
      const recovered = q.particles23 / 6.022;
      return [
        { label: t("mole.steps.given"), content: t("mole.practice.given.particles", { particles: `${num(q.particles23, 3)} × 10²³`, name, molar: num(mm, 3) }) },
        { label: t("mole.steps.formula"), content: <>n = N ÷ Nₐ ;  m = n × M</> },
        {
          label: t("mole.steps.substitute"),
          content: (
            <>
              n = {num(q.particles23, 3)} × 10²³ ÷ {sci(AVOGADRO)} = {num(recovered, 6)} mol
              <br />
              m = {num(recovered, 6)} × {num(mm, 3)} = {num(q.answer, 2)} g
            </>
          ),
        },
        { label: t("mole.steps.result"), content: <>m = {num(q.answer, 2)} g</> },
      ];
    }
    return [
      { label: t("mole.steps.given"), content: t("mole.practice.given.volume", { volume: num(q.volume, 1) }) },
      { label: t("mole.steps.formula"), content: "n = V ÷ Vₘ" },
      { label: t("mole.steps.substitute"), content: <>n = {num(q.volume, 1)} L ÷ 22.4 L/mol = {num(q.answer, 6)} mol</> },
      { label: t("mole.steps.result"), content: <>n = {num(q.answer, 6)} mol</> },
    ];
  };

  // ── Step rows for the three calculators (recomputed live) ──
  const convMLabel = convCompound ? `M(${convCompound.formula}) = ${num(convMolarMass, 3)} g/mol` : `M = ${num(convMolarMass, 3)} g/mol`;
  const convRows: StepRow[] | null =
    conv && convValid
      ? convField === "mass"
        ? [
            { label: t("mole.steps.given"), content: <>m = {num(conv.mass, 4)} g<br />{convMLabel}</> },
            { label: t("mole.steps.formula"), content: "n = m ÷ M" },
            { label: t("mole.steps.substitute"), content: <>n = {num(conv.mass, 4)} ÷ {num(convMolarMass, 3)} = {num(conv.moles, 6)} mol</> },
            { label: t("mole.steps.result"), content: <>n = {num(conv.moles, 6)} mol<br />N = n × Nₐ = {sci(conv.particles)} particles</> },
          ]
        : convField === "moles"
          ? [
              { label: t("mole.steps.given"), content: <>n = {num(conv.moles, 6)} mol<br />{convMLabel}</> },
              { label: t("mole.steps.formula"), content: "m = n × M ;  N = n × Nₐ" },
              { label: t("mole.steps.substitute"), content: <>m = {num(conv.moles, 6)} × {num(convMolarMass, 3)} = {num(conv.mass, 4)} g<br />N = {num(conv.moles, 6)} × {sci(AVOGADRO)} = {sci(conv.particles)}</> },
              { label: t("mole.steps.result"), content: <>m = {num(conv.mass, 4)} g<br />N = {sci(conv.particles)} particles</> },
            ]
          : [
              { label: t("mole.steps.given"), content: <>N = {sci(conv.particles)} particles<br />{convMLabel}</> },
              { label: t("mole.steps.formula"), content: "n = N ÷ Nₐ" },
              { label: t("mole.steps.substitute"), content: <>n = {sci(conv.particles)} ÷ {sci(AVOGADRO)} = {num(conv.moles, 6)} mol</> },
              { label: t("mole.steps.result"), content: <>n = {num(conv.moles, 6)} mol<br />m = n × M = {num(conv.mass, 4)} g</> },
            ]
      : null;

  const gasMLabel = gasCompound ? `M(${gasCompound.formula}) = ${num(gasMolarMass, 3)} g/mol` : `M = ${num(gasMolarMass, 3)} g/mol`;
  const gasRows: StepRow[] | null =
    gas && gasValid
      ? gasField === "moles"
        ? [
            { label: t("mole.steps.given"), content: <>n = {num(gas.moles, 6)} mol<br />{gasMLabel}<br />Vₘ = {num(molarVolume, 1)} L/mol</> },
            { label: t("mole.steps.formula"), content: "V = n × Vₘ ;  m = n × M" },
            { label: t("mole.steps.substitute"), content: <>V = {num(gas.moles, 6)} × {num(molarVolume, 1)} = {num(gas.volume, 4)} L<br />m = {num(gas.moles, 6)} × {num(gasMolarMass, 3)} = {num(gas.mass, 4)} g</> },
            { label: t("mole.steps.result"), content: <>V = {num(gas.volume, 4)} L · m = {num(gas.mass, 4)} g</> },
          ]
        : gasField === "volume"
          ? [
              { label: t("mole.steps.given"), content: <>V = {num(gas.volume, 4)} L<br />Vₘ = {num(molarVolume, 1)} L/mol</> },
              { label: t("mole.steps.formula"), content: "n = V ÷ Vₘ ;  m = n × M" },
              { label: t("mole.steps.substitute"), content: <>n = {num(gas.volume, 4)} ÷ {num(molarVolume, 1)} = {num(gas.moles, 6)} mol<br />m = {num(gas.moles, 6)} × {num(gasMolarMass, 3)} = {num(gas.mass, 4)} g</> },
              { label: t("mole.steps.result"), content: <>n = {num(gas.moles, 6)} mol · m = {num(gas.mass, 4)} g</> },
            ]
          : [
              { label: t("mole.steps.given"), content: <>m = {num(gas.mass, 4)} g<br />{gasMLabel}<br />Vₘ = {num(molarVolume, 1)} L/mol</> },
              { label: t("mole.steps.formula"), content: "n = m ÷ M ;  V = n × Vₘ" },
              { label: t("mole.steps.substitute"), content: <>n = {num(gas.mass, 4)} ÷ {num(gasMolarMass, 3)} = {num(gas.moles, 6)} mol<br />V = {num(gas.moles, 6)} × {num(molarVolume, 1)} = {num(gas.volume, 4)} L</> },
              { label: t("mole.steps.result"), content: <>n = {num(gas.moles, 6)} mol · V = {num(gas.volume, 4)} L</> },
            ]
      : null;

  const counterRowsBuilt: StepRow[] | null =
    counterParsed && counterFirst && counterFirstAtoms
      ? [
          {
            label: t("mole.steps.given"),
            content: (
              <>
                {counterParsed.molarMass > 0 ? `${counterFormula} · M = ${num(counterParsed.molarMass, 3)} g/mol` : counterFormula}
                <br />
                {counterMode === "moles"
                  ? <>n = {num(counterAmt, 6)} mol</>
                  : <>N = {sci(counterAmt)} particles → n = N ÷ Nₐ = {num(counterN, 6)} mol</>}
              </>
            ),
          },
          {
            label: t("mole.steps.formula"),
            content: <>N(E) = n × a × Nₐ · a = {t("mole.counter.col.perUnit")}</>,
          },
          {
            label: t("mole.steps.substitute"),
            content: (
              <>
                N({counterFirst.symbol}) = {num(counterN, 6)} × {counterFirst.count} × {sci(AVOGADRO)} = {sci(counterFirstAtoms.atoms)}
              </>
            ),
          },
          {
            label: t("mole.steps.result"),
            content: (
              <>
                {counterFirst.symbol}: n = {num(counterFirstAtoms.molAtoms, 6)} mol · N = {sci(counterFirstAtoms.atoms)}
              </>
            ),
          },
        ]
      : null;

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex items-start gap-3 sm:items-center">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-violet-500/10 ring-1 ring-emerald-400/40">
          <Scale className="h-6 w-6 text-emerald-300" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight">{t("module.mole.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("module.mole.desc")}</p>
        </div>
      </div>

      <Tabs defaultValue="converter">
        <TabsList className="grid h-auto w-full grid-cols-3 gap-1 rounded-xl bg-muted/60 p-1 sm:grid-cols-5">
          <TabsTrigger value="converter" className="min-h-[44px] gap-1.5 whitespace-normal px-2 text-xs leading-tight sm:text-sm">
            <Scale className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t("mole.tab.converter")}
          </TabsTrigger>
          <TabsTrigger value="gas" className="min-h-[44px] gap-1.5 whitespace-normal px-2 text-xs leading-tight sm:text-sm">
            <Repeat className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t("mole.tab.gas")}
          </TabsTrigger>
          <TabsTrigger value="counter" className="min-h-[44px] gap-1.5 whitespace-normal px-2 text-xs leading-tight sm:text-sm">
            <Boxes className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t("mole.tab.counter")}
          </TabsTrigger>
          <TabsTrigger value="practice" className="min-h-[44px] gap-1.5 whitespace-normal px-2 text-xs leading-tight sm:text-sm">
            <GraduationCap className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t("mole.tab.practice")}
          </TabsTrigger>
          <TabsTrigger value="learn" className="min-h-[44px] gap-1.5 whitespace-normal px-2 text-xs leading-tight sm:text-sm">
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t("mole.tab.learn")}
          </TabsTrigger>
        </TabsList>

        {/* ── Tool 1: Mass-Mole-Particles converter ── */}
        <TabsContent value="converter" className="mt-4 space-y-4">
          <section className={CARD_CLS}>
            <SectionHeader
              icon={<Scale className="h-5 w-5 text-emerald-300" aria-hidden="true" />}
              title={t("mole.conv.heading")}
              desc={t("mole.conv.desc")}
            />

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div className="space-y-3">
                <div>
                  <label htmlFor="mole-conv-compound" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    {t("mole.compound.label")}
                  </label>
                  <Select value={compoundSel} onValueChange={onConvCompoundChange}>
                    <SelectTrigger id="mole-conv-compound" className="h-11 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {COMPOUNDS.map((c, i) => (
                        <SelectItem key={c.formula} value={String(i)}>
                          <span className="font-mono">{c.formula}</span>
                          <span className="text-muted-foreground"> · {t(c.nameKey)}</span>
                        </SelectItem>
                      ))}
                      <SelectItem value={CUSTOM_VALUE}>{t("mole.compound.custom")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {convCompound ? (
                  <div>
                    <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                      {t("mole.conv.molarMass.label")}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {convMerged.map((tk) => {
                        const el = ELEMENTS.find((e) => e.symbol === tk.symbol);
                        if (!el) return null;
                        return (
                          <span
                            key={tk.symbol}
                            className="rounded-md border border-border/40 bg-background/40 px-2 py-1 font-mono text-xs"
                          >
                            {tk.symbol}
                            {tk.count > 1 ? tk.count : ""} = {num(el.mass * tk.count, 3)}
                          </span>
                        );
                      })}
                      <span className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-300">
                        {convMLabel}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="mole-conv-custom" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted-foreground">
                      {t("mole.conv.molarMass.label")}
                    </label>
                    <Input
                      id="mole-conv-custom"
                      type="text"
                      inputMode="decimal"
                      value={convCustomMass}
                      onChange={(e) => setConvCustomMass(e.target.value)}
                      placeholder="46.07"
                      className="h-11 font-mono"
                    />
                    <p className="mt-1.5 text-xs text-muted-foreground">{t("mole.conv.molarMass.hint")}</p>
                  </div>
                )}
              </div>

              <div>
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  {t("mole.chips.examples")}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {COMPOUNDS.map((c, i) => (
                    <button
                      key={c.formula}
                      type="button"
                      onClick={() => onConvCompoundChange(String(i))}
                      className={cn(CHIP_CLS, compoundSel === String(i) && "border-emerald-500/50 bg-emerald-500/10 text-emerald-300")}
                    >
                      {c.formula}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {convValid && conv ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
                  <label htmlFor="mole-conv-mass" className="text-xs font-bold text-amber-400">
                    {t("mole.conv.mass.label")}
                  </label>
                  <Input
                    id="mole-conv-mass"
                    type="text"
                    inputMode="decimal"
                    value={convShown.mass}
                    onChange={(e) => handleConvInput("mass", e.target.value)}
                    placeholder="0"
                    className="mt-1.5 h-11 font-mono"
                  />
                  <p className="mt-2 font-mono text-xs text-muted-foreground">
                    {t("mole.units.mass")}: {num(conv.mass * 1000, 2)} mg · {num(conv.mass / 1000, 6)} kg
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
                  <label htmlFor="mole-conv-moles" className="text-xs font-bold text-emerald-400">
                    {t("mole.conv.moles.label")}
                  </label>
                  <Input
                    id="mole-conv-moles"
                    type="text"
                    inputMode="decimal"
                    value={convShown.moles}
                    onChange={(e) => handleConvInput("moles", e.target.value)}
                    placeholder="0"
                    className="mt-1.5 h-11 font-mono"
                  />
                </div>

                <div className="rounded-xl border border-violet-500/30 bg-violet-500/5 p-4">
                  <label htmlFor="mole-conv-particles" className="text-xs font-bold text-violet-400">
                    {t("mole.conv.particles.label")}
                  </label>
                  <Input
                    id="mole-conv-particles"
                    type="text"
                    inputMode="decimal"
                    value={convShown.particles}
                    onChange={(e) => handleConvInput("particles", e.target.value)}
                    placeholder="6.022e23"
                    className="mt-1.5 h-11 font-mono"
                  />
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-rose-400">{t("mole.conv.invalid")}</p>
            )}

            {convRows && (
              <div className="mt-4 space-y-3">
                <SolutionSteps rows={convRows} />
                <p className="text-xs text-muted-foreground">
                  <span className="font-mono">Nₐ = {sci(AVOGADRO)}</span> — {t("mole.conv.avogadro.note")}
                </p>
              </div>
            )}
          </section>
        </TabsContent>

        {/* ── Tool 2: Gas volumes ── */}
        <TabsContent value="gas" className="mt-4 space-y-4">
          <section className={CARD_CLS}>
            <SectionHeader
              icon={<Repeat className="h-5 w-5 text-cyan-300" aria-hidden="true" />}
              title={t("mole.gas.heading")}
              desc={t("mole.gas.desc")}
            />

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div className="space-y-3">
                <div>
                  <label htmlFor="mole-gas-compound" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    {t("mole.compound.label")}
                  </label>
                  <Select value={gasCompoundSel} onValueChange={onGasCompoundChange}>
                    <SelectTrigger id="mole-gas-compound" className="h-11 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {COMPOUNDS.map((c, i) => (
                        <SelectItem key={c.formula} value={String(i)}>
                          <span className="font-mono">{c.formula}</span>
                          <span className="text-muted-foreground"> · {t(c.nameKey)}</span>
                        </SelectItem>
                      ))}
                      <SelectItem value={CUSTOM_VALUE}>{t("mole.compound.custom")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {gasCompound ? (
                  <span className="inline-block rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-bold text-emerald-300">
                    {gasMLabel}
                  </span>
                ) : (
                  <div>
                    <label htmlFor="mole-gas-custom" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted-foreground">
                      {t("mole.conv.molarMass.label")}
                    </label>
                    <Input
                      id="mole-gas-custom"
                      type="text"
                      inputMode="decimal"
                      value={gasCustomMass}
                      onChange={(e) => setGasCustomMass(e.target.value)}
                      placeholder="44.01"
                      className="h-11 font-mono"
                    />
                    <p className="mt-1.5 text-xs text-muted-foreground">{t("mole.conv.molarMass.hint")}</p>
                  </div>
                )}
              </div>

              <div>
                <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  {t("mole.gas.condition")}
                </p>
                <div className="grid grid-cols-2 gap-1 rounded-xl border border-border/60 bg-muted/50 p-1">
                  <button
                    type="button"
                    onClick={() => setRtp(false)}
                    aria-pressed={!rtp}
                    className={cn(SEGMENT_CLS, !rtp ? "bg-background text-foreground shadow-sm" : "text-muted-foreground")}
                  >
                    {t("mole.gas.stp")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRtp(true)}
                    aria-pressed={rtp}
                    className={cn(SEGMENT_CLS, rtp ? "bg-background text-foreground shadow-sm" : "text-muted-foreground")}
                  >
                    {t("mole.gas.rtp")}
                  </button>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">{t("mole.gas.molarVolume.note")}</p>
              </div>
            </div>

            {gasValid && gas ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
                  <label htmlFor="mole-gas-moles" className="text-xs font-bold text-emerald-400">
                    {t("mole.gas.moles.label")}
                  </label>
                  <Input
                    id="mole-gas-moles"
                    type="text"
                    inputMode="decimal"
                    value={gasShown.moles}
                    onChange={(e) => handleGasInput("moles", e.target.value)}
                    placeholder="0"
                    className="mt-1.5 h-11 font-mono"
                  />
                </div>

                <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-4">
                  <label htmlFor="mole-gas-volume" className="text-xs font-bold text-cyan-400">
                    {t("mole.gas.volume.label")}
                  </label>
                  <Input
                    id="mole-gas-volume"
                    type="text"
                    inputMode="decimal"
                    value={gasShown.volume}
                    onChange={(e) => handleGasInput("volume", e.target.value)}
                    placeholder="0"
                    className="mt-1.5 h-11 font-mono"
                  />
                  <p className="mt-2 font-mono text-xs text-muted-foreground">
                    {t("mole.units.volume")}: {num(gas.volume * 1000, 2)} mL
                  </p>
                </div>

                <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
                  <label htmlFor="mole-gas-mass" className="text-xs font-bold text-amber-400">
                    {t("mole.gas.mass.label")}
                  </label>
                  <Input
                    id="mole-gas-mass"
                    type="text"
                    inputMode="decimal"
                    value={gasShown.mass}
                    onChange={(e) => handleGasInput("mass", e.target.value)}
                    placeholder="0"
                    className="mt-1.5 h-11 font-mono"
                  />
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-rose-400">{t("mole.conv.invalid")}</p>
            )}

            {gasRows && (
              <div className="mt-4">
                <SolutionSteps rows={gasRows} />
              </div>
            )}
          </section>
        </TabsContent>

        {/* ── Tool 3: Atom counter ── */}
        <TabsContent value="counter" className="mt-4 space-y-4">
          <section className={CARD_CLS}>
            <SectionHeader
              icon={<Boxes className="h-5 w-5 text-violet-300" aria-hidden="true" />}
              title={t("mole.counter.heading")}
              desc={t("mole.counter.desc")}
            />

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div className="space-y-3">
                <div>
                  <label htmlFor="mole-counter-formula" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    {t("mole.counter.formula.label")}
                  </label>
                  <Input
                    id="mole-counter-formula"
                    type="text"
                    value={counterFormula}
                    onChange={(e) => setCounterFormula(e.target.value)}
                    placeholder="H₂O"
                    className="h-11 font-mono text-lg"
                  />
                  {counterFormula.trim() !== "" && !counterParsed && (
                    <p className="mt-1.5 text-xs text-rose-400">{t("mole.counter.invalid")}</p>
                  )}
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    {t("mole.chips.examples")}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {["H₂O", "CO₂", "Ca(OH)₂", "C₆H₁₂O₆", "H₂SO₄", "NH₃", "CuSO₄"].map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setCounterFormula(f)}
                        className={cn(CHIP_CLS, counterFormula === f && "border-violet-500/50 bg-violet-500/10 text-violet-300")}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-xs italic text-muted-foreground">{t("mole.counter.note")}</p>
              </div>

              <div className="space-y-3">
                <div>
                  <label htmlFor="mole-counter-amount" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    {t("mole.counter.amount.label")}
                  </label>
                  <div className="grid grid-cols-2 gap-1 rounded-xl border border-border/60 bg-muted/50 p-1">
                    <button
                      type="button"
                      onClick={() => setCounterMode("moles")}
                      aria-pressed={counterMode === "moles"}
                      className={cn(SEGMENT_CLS, counterMode === "moles" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground")}
                    >
                      {t("mole.counter.mode.moles")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCounterMode("particles")}
                      aria-pressed={counterMode === "particles"}
                      className={cn(SEGMENT_CLS, counterMode === "particles" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground")}
                    >
                      {t("mole.counter.mode.particles")}
                    </button>
                  </div>
                  <Input
                    id="mole-counter-amount"
                    type="text"
                    inputMode="decimal"
                    value={counterAmount}
                    onChange={(e) => setCounterAmount(e.target.value)}
                    placeholder="2"
                    className="mt-2 h-11 font-mono"
                  />
                  <p className="mt-1.5 font-mono text-xs text-muted-foreground">
                    {counterMode === "moles" ? "mol" : "particles"}
                  </p>
                </div>
              </div>
            </div>

            {counterParsed && counterRows.length > 0 && (
              <div className="mt-5 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  {counterRows.map((row) => (
                    <div key={row.symbol} className="rounded-xl border border-border/50 bg-background/40 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-lg font-bold">{row.symbol}</span>
                        <span className="rounded-md border border-border/40 bg-card/60 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                          ×{row.count}
                        </span>
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <div>
                          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                            {t("mole.counter.col.moles")}
                          </p>
                          <p className="break-words font-mono text-sm font-bold text-emerald-300">
                            {num(row.molAtoms, 6)} mol
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                            {t("mole.counter.col.atoms")}
                          </p>
                          <p className="break-words font-mono text-sm font-bold text-violet-300">{sci(row.atoms)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3">
                  <p className="text-xs font-bold uppercase tracking-wide text-emerald-300">
                    {t("mole.counter.total")}
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                        {t("mole.counter.col.perUnit")}
                      </p>
                      <p className="font-mono text-sm font-bold">{counterTotalPerUnit}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                        {t("mole.counter.col.moles")}
                      </p>
                      <p className="break-words font-mono text-sm font-bold text-emerald-300">
                        {num(counterN * counterTotalPerUnit, 6)} mol
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                        {t("mole.counter.col.atoms")}
                      </p>
                      <p className="break-words font-mono text-sm font-bold text-violet-300">
                        {sci(counterN * counterTotalPerUnit * AVOGADRO)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {counterRowsBuilt && (
              <div className="mt-4">
                <SolutionSteps rows={counterRowsBuilt} />
              </div>
            )}
          </section>
        </TabsContent>

        {/* ── Tool 4: Practice ── */}
        <TabsContent value="practice" className="mt-4 space-y-4">
          <section className={CARD_CLS}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <SectionHeader
                icon={<GraduationCap className="h-5 w-5 text-amber-300" aria-hidden="true" />}
                title={t("mole.practice.heading")}
                desc={t("mole.practice.desc")}
              />
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-300">
                  {t("mole.practice.score")}: {score}/{questions.length || QUESTIONS_PER_ROUND}
                </span>
                {question && (
                  <span className="rounded-full border border-border/60 bg-background/40 px-3 py-1.5 text-xs text-muted-foreground">
                    {t("mole.practice.progress", { current: qIndex + 1, total: questions.length })}
                  </span>
                )}
              </div>
            </div>

            {question && !finished && (
              <motion.div
                key={`${roundKey}-${qIndex}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="mt-5 rounded-xl border border-border/60 bg-background/40 p-4"
              >
                <span className="inline-block rounded-full border border-violet-500/40 bg-violet-500/10 px-3 py-1 text-xs font-bold text-violet-300">
                  {t(`mole.practice.type.${question.type}`)}
                </span>
                <p className="mt-2.5 text-base font-semibold leading-relaxed">{questionText(question)}</p>

                <label htmlFor="mole-practice-answer" className="mt-4 block text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  {t("mole.practice.answer.label")}
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <Input
                    id="mole-practice-answer"
                    type="text"
                    inputMode="decimal"
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") checkAnswer();
                    }}
                    placeholder="0"
                    className="h-11 flex-1 font-mono"
                  />
                  <span className="rounded-lg border border-border/60 bg-background/50 px-3 py-2.5 font-mono text-sm text-muted-foreground">
                    {question.unit}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">{t("mole.practice.answer.hint")}</p>

                {result === "correct" && (
                  <p className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm font-bold text-emerald-300">
                    {t("mole.practice.correct")}
                  </p>
                )}
                {result === "wrong" && (
                  <p className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                    <span className="font-bold">{t("mole.practice.correctAnswer")}:</span>{" "}
                    <span className="font-mono">
                      {answerText(question)} {question.unit}
                    </span>
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  {!result && (
                    <Button
                      onClick={checkAnswer}
                      disabled={userInput.trim() === ""}
                      className="min-h-[44px] flex-1 sm:flex-none"
                    >
                      {t("mole.practice.check")}
                    </Button>
                  )}
                  {result && !finished && (
                    <>
                      <Button onClick={goNext} className="min-h-[44px] flex-1 sm:flex-none">
                        {t("mole.practice.next")}
                      </Button>
                      <Button variant="outline" onClick={startRound} className="min-h-[44px] flex-1 sm:flex-none">
                        {t("mole.practice.newRound")}
                      </Button>
                    </>
                  )}
                </div>

                {result && (
                  <div className="mt-4">
                    <SolutionSteps rows={practiceSolution(question)} />
                  </div>
                )}
              </motion.div>
            )}

            {finished && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="mt-5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-center sm:p-6"
              >
                <GraduationCap className="mx-auto h-8 w-8 text-emerald-300" aria-hidden="true" />
                <p className="mt-2 text-sm font-bold text-emerald-300">
                  {score === QUESTIONS_PER_ROUND
                    ? t("mole.practice.roundPerfect")
                    : t("mole.practice.roundComplete", { score, total: questions.length })}
                </p>
                <Button onClick={startRound} className="mt-4 min-h-[44px] w-full sm:w-auto">
                  {t("mole.practice.newRound")}
                </Button>
              </motion.div>
            )}
          </section>
        </TabsContent>

        {/* ── Learn ── */}
        <TabsContent value="learn" className="mt-4 space-y-4">
          <div className="flex items-center gap-3">
            <div className={TILE_CLS}>
              <BookOpen className="h-5 w-5 text-emerald-300" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-bold">{t("mole.learn.heading")}</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <section className={cn(CARD_CLS, "sm:p-5")}>
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                <h3 className="text-sm font-bold">{t("mole.learn.def.title")}</h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("mole.learn.def.body")}</p>
            </section>

            <section className={cn(CARD_CLS, "sm:p-5")}>
              <div className="flex items-center gap-2">
                <Boxes className="h-4 w-4 shrink-0 text-violet-300" aria-hidden="true" />
                <h3 className="text-sm font-bold">{t("mole.learn.avogadro.title")}</h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("mole.learn.avogadro.body")}</p>
              <div className="mt-3 rounded-xl border border-violet-500/30 bg-violet-500/10 p-3 text-center">
                <p className="text-2xl font-black text-violet-300">{sci(AVOGADRO)}</p>
                <p className="font-mono text-[10px] text-muted-foreground">Nₐ</p>
              </div>
            </section>

            <section className={cn(CARD_CLS, "sm:p-5")}>
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                <h3 className="text-sm font-bold">{t("mole.learn.molarMass.title")}</h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("mole.learn.molarMass.body")}</p>
              <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-amber-300">
                  {t("mole.learn.molarMass.example")}
                </p>
                <p className="mt-1 break-words font-mono text-xs text-foreground/90">
                  M(H₂O) = (2 × 1.008) + 15.999 = 18.015 g/mol
                </p>
              </div>
            </section>

            <section className={cn(CARD_CLS, "sm:p-5")}>
              <div className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 shrink-0 text-sky-300" aria-hidden="true" />
                <h3 className="text-sm font-bold">{t("mole.learn.tip.title")}</h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("mole.learn.tip.body")}</p>
            </section>
          </div>

          <section className={CARD_CLS}>
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-emerald-500/10 ring-1 ring-cyan-400/40">
                <Repeat className="h-5 w-5 text-cyan-300" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold sm:text-lg">{t("mole.learn.map.title")}</h3>
                <p className="text-sm text-muted-foreground">{t("mole.learn.map.desc")}</p>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[1fr_auto_1fr_auto_1fr]">
                <MapBox label={t("mole.learn.map.mass")} unit="g" className="border-amber-500/40 bg-amber-500/10" />
                <div className="flex items-center justify-center gap-1.5">
                  <ArrowChip dir="right" label="÷ M" />
                  <ArrowChip dir="left" label="× M" />
                </div>
                <MapBox label={t("mole.learn.map.moles")} unit="mol" className="border-emerald-500/40 bg-emerald-500/10" />
                <div className="flex items-center justify-center gap-1.5">
                  <ArrowChip dir="right" label="× Nₐ" />
                  <ArrowChip dir="left" label="÷ Nₐ" />
                </div>
                <MapBox label={t("mole.learn.map.particles")} unit="particles" className="border-violet-500/40 bg-violet-500/10" />
              </div>

              <div className="flex items-center justify-center gap-1.5">
                <ArrowChip dir="down" label="× Vₘ" />
                <ArrowChip dir="up" label="÷ Vₘ" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3">
                <div className="sm:col-start-2">
                  <MapBox label={t("mole.learn.map.volume")} unit="L" className="border-cyan-500/40 bg-cyan-500/10" />
                </div>
              </div>

              <p className="text-center font-mono text-[10px] text-muted-foreground">
                M = g/mol · Nₐ = {sci(AVOGADRO)} · Vₘ = 22.4 L/mol (STP) · 24.0 L/mol (RTP)
              </p>
            </div>
          </section>
        </TabsContent>
      </Tabs>
    </div>
  );
}
