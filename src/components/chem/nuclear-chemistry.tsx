"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { cn } from "@/lib/utils";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  Activity,
  ArrowRight,
  Atom,
  Check,
  Info,
  Lightbulb,
  Radiation,
  RotateCcw,
  Ruler,
  Shield,
  ShieldAlert,
  Syringe,
  Timer,
  X,
  Zap,
} from "lucide-react";

// ─── Unicode isotope notation helpers (universal, kept inline) ──────────────

const SUP_DIGITS = ["⁰", "¹", "²", "³", "⁴", "⁵", "⁶", "⁷", "⁸", "⁹"] as const;
const SUB_DIGITS = ["₀", "₁", "₂", "₃", "₄", "₅", "₆", "₇", "₈", "₉"] as const;

function toSup(n: number): string {
  const neg = n < 0;
  const digits = Math.abs(n)
    .toString()
    .split("")
    .map((d) => SUP_DIGITS[Number(d)] ?? "")
    .join("");
  return `${neg ? "⁻" : ""}${digits}`;
}

function toSub(n: number): string {
  const neg = n < 0;
  const digits = Math.abs(n)
    .toString()
    .split("")
    .map((d) => SUB_DIGITS[Number(d)] ?? "")
    .join("");
  return `${neg ? "₋" : ""}${digits}`;
}

/** A/Z notation, e.g. notation(238, 92, "U") → "²³⁸₉₂U" */
function notation(A: number, Z: number, sym: string): string {
  return `${toSup(A)}${toSub(Z)}${sym}`;
}

function groupNum(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function trimNum(n: number): string {
  return String(parseFloat(n.toFixed(2)));
}

/** Deterministic scientific formatting, e.g. 4.9e-12 → "4.9 × 10⁻¹²" */
function sciSup(x: number): string {
  if (x === 0) return "0";
  const exp = Math.floor(Math.log10(Math.abs(x)));
  const mant = trimNum(parseFloat((x / Math.pow(10, exp)).toFixed(2)));
  return `${mant} × 10${toSup(exp)}`;
}

function fmtQty(x: number): string {
  if (x === 0) return "0";
  if (x >= 100000 || x < 0.01) return sciSup(x);
  const rounded = Math.round(x * 100) / 100;
  const [int, dec] = rounded.toString().split(".");
  return dec ? `${groupNum(Number(int))}.${dec}` : groupNum(Number(int));
}

function fmtActivity(a: number): string {
  if (a === 0) return "0";
  if (a >= 1000) return sciSup(a);
  if (a >= 0.01) return trimNum(a);
  return sciSup(a);
}

// ─── Decay physics data ─────────────────────────────────────────────────────

type EmissionId = "alpha" | "beta" | "positron" | "gamma";

interface EmissionMeta {
  id: EmissionId;
  /** universal particle notation */
  particle: string;
  /** change applied to the parent (A, Z) */
  dA: number;
  dZ: number;
  /** A/Z carried away by the emitted particle (conservation ledger) */
  eA: number;
  eZ: number;
  labelKey: string;
  whyKey: string;
}

const EMISSIONS: EmissionMeta[] = [
  { id: "alpha", particle: "⁴₂He", dA: -4, dZ: -2, eA: 4, eZ: 2, labelKey: "nuc.builder.emAlpha", whyKey: "nuc.builder.whyAlpha" },
  { id: "beta", particle: "⁰₋₁e", dA: 0, dZ: 1, eA: 0, eZ: -1, labelKey: "nuc.builder.emBeta", whyKey: "nuc.builder.whyBeta" },
  { id: "positron", particle: "⁰₊₁e", dA: 0, dZ: -1, eA: 0, eZ: 1, labelKey: "nuc.builder.emPositron", whyKey: "nuc.builder.whyPositron" },
  { id: "gamma", particle: "γ", dA: 0, dZ: 0, eA: 0, eZ: 0, labelKey: "nuc.builder.emGamma", whyKey: "nuc.builder.whyGamma" },
];

function emissionById(id: EmissionId): EmissionMeta {
  return EMISSIONS.find((e) => e.id === id) ?? EMISSIONS[0];
}

interface SimIsotope {
  id: string;
  nameKey: string;
  notation: string;
  /** half-life in years (canonical, for activity maths) */
  hlYears: number;
  /** display value + universal unit */
  hlValue: number;
  hlUnit: string;
  hlDisplay: string;
  /** universal decay-mode symbol */
  mode: string;
  color: string;
}

const SECONDS_PER_YEAR = 365.25 * 24 * 3600;

const ISOTOPES: SimIsotope[] = [
  { id: "c14", nameKey: "nuc.iso.c14", notation: notation(14, 6, "C"), hlYears: 5730, hlValue: 5730, hlUnit: "y", hlDisplay: "5730 y", mode: "β⁻", color: "#f97316" },
  { id: "i131", nameKey: "nuc.iso.i131", notation: notation(131, 53, "I"), hlYears: 8.02 / 365.25, hlValue: 8.02, hlUnit: "d", hlDisplay: "8.02 d", mode: "β⁻", color: "#a78bfa" },
  { id: "ra226", nameKey: "nuc.iso.ra226", notation: notation(226, 88, "Ra"), hlYears: 1600, hlValue: 1600, hlUnit: "y", hlDisplay: "1600 y", mode: "α", color: "#38bdf8" },
  { id: "u238", nameKey: "nuc.iso.u238", notation: notation(238, 92, "U"), hlYears: 4.47e9, hlValue: 4.47e9, hlUnit: "y", hlDisplay: "4.47 × 10⁹ y", mode: "α", color: "#4ade80" },
  { id: "co60", nameKey: "nuc.iso.co60", notation: notation(60, 27, "Co"), hlYears: 5.27, hlValue: 5.27, hlUnit: "y", hlDisplay: "5.27 y", mode: "β⁻", color: "#f472b6" },
  { id: "tc99m", nameKey: "nuc.iso.tc99m", notation: notation(99, 43, "Tc"), hlYears: 6.01 / (365.25 * 24), hlValue: 6.01, hlUnit: "h", hlDisplay: "6.01 h", mode: "γ", color: "#facc15" },
];

// ─── Decay type cards ───────────────────────────────────────────────────────

interface DecayType {
  id: "alpha" | "beta" | "gamma";
  nameKey: string;
  descKey: string;
  stopKey: string;
  particleKey: string;
  /** universal balanced example equation */
  example: string;
  /** universal ΔA/ΔZ notation */
  change: string;
  /** 0 = paper blocks, 1 = aluminium blocks, 2 = lead blocks */
  blockedAt: number;
  particle: string;
  color: string;
}

const DECAY_TYPES: DecayType[] = [
  {
    id: "alpha",
    nameKey: "nuc.types.alpha",
    descKey: "nuc.types.alphaDesc",
    stopKey: "nuc.types.alphaStop",
    particleKey: "nuc.types.alphaParticle",
    example: "²³⁸₉₂U → ²³⁴₉₀Th + ⁴₂He",
    change: "ΔA = −4 · ΔZ = −2",
    blockedAt: 0,
    particle: "⁴₂He",
    color: "#fb7185",
  },
  {
    id: "beta",
    nameKey: "nuc.types.beta",
    descKey: "nuc.types.betaDesc",
    stopKey: "nuc.types.betaStop",
    particleKey: "nuc.types.betaParticle",
    example: "¹⁴₆C → ¹⁴₇N + ⁰₋₁e",
    change: "ΔA = 0 · ΔZ = +1",
    blockedAt: 1,
    particle: "e⁻",
    color: "#38bdf8",
  },
  {
    id: "gamma",
    nameKey: "nuc.types.gamma",
    descKey: "nuc.types.gammaDesc",
    stopKey: "nuc.types.gammaStop",
    particleKey: "nuc.types.gammaParticle",
    example: "⁹⁹ᵐ₄₃Tc → ⁹⁹₄₃Tc + γ",
    change: "ΔA = 0 · ΔZ = 0",
    blockedAt: 2,
    particle: "γ",
    color: "#facc15",
  },
];

// ─── Decay curve geometry (module-level, fully deterministic) ───────────────

const W = 560;
const H = 280;
const PL = 46;
const PR = 16;
const PT = 16;
const PB = 36;
const Y_TICKS = [0, 0.25, 0.5, 0.75, 1];

const mapX = (t: number) => PL + (t / 6) * (W - PL - PR);
const mapY = (f: number) => PT + (1 - f) * (H - PT - PB);

const CURVE_PATH = Array.from({ length: 61 }, (_, i) => {
  const t = i * 0.1;
  const f = Math.pow(0.5, t);
  return `${i === 0 ? "M" : "L"}${mapX(t).toFixed(2)},${mapY(f).toFixed(2)}`;
}).join(" ");

const CURVE_FILL = `${CURVE_PATH} L${mapX(6).toFixed(2)},${mapY(0).toFixed(2)} L${mapX(0).toFixed(2)},${mapY(0).toFixed(2)} Z`;

// ─── Equation builder data ──────────────────────────────────────────────────

interface ParentNucleus {
  id: string;
  label: string;
  A: number;
  Z: number;
  sym: string;
}

const PARENTS: ParentNucleus[] = [
  { id: "u238", label: "U-238", A: 238, Z: 92, sym: "U" },
  { id: "th234", label: "Th-234", A: 234, Z: 90, sym: "Th" },
  { id: "ra226", label: "Ra-226", A: 226, Z: 88, sym: "Ra" },
  { id: "c14", label: "C-14", A: 14, Z: 6, sym: "C" },
  { id: "n13", label: "N-13", A: 13, Z: 7, sym: "N" },
];

const Z_SYMBOLS: Record<number, string> = {
  4: "Be", 5: "B", 6: "C", 7: "N", 8: "O",
  86: "Rn", 87: "Fr", 88: "Ra", 89: "Ac", 90: "Th", 91: "Pa", 92: "U", 93: "Np",
};

/** Real, verifiable decay steps from the spec. */
const KNOWN_DECAYS = new Set([
  "u238:alpha",
  "th234:beta",
  "ra226:alpha",
  "c14:beta",
  "n13:positron",
]);

interface BuilderStep {
  pA: number;
  pZ: number;
  pSym: string;
  dA: number;
  dZ: number;
  dSym: string;
  emission: EmissionId;
}

// ─── Quiz data ──────────────────────────────────────────────────────────────

const OPT_LETTERS = ["a", "b", "c", "d"] as const;
type OptLetter = (typeof OPT_LETTERS)[number];

interface QuizQuestion {
  key: string;
  correct: OptLetter;
  whyKey: string;
}

const QUIZ: QuizQuestion[] = [
  { key: "nuc.quiz.q1", correct: "c", whyKey: "nuc.quiz.q1.why" },
  { key: "nuc.quiz.q2", correct: "b", whyKey: "nuc.quiz.q2.why" },
  { key: "nuc.quiz.q3", correct: "a", whyKey: "nuc.quiz.q3.why" },
  { key: "nuc.quiz.q4", correct: "b", whyKey: "nuc.quiz.q4.why" },
  { key: "nuc.quiz.q5", correct: "d", whyKey: "nuc.quiz.q5.why" },
  { key: "nuc.quiz.q6", correct: "a", whyKey: "nuc.quiz.q6.why" },
];

// ─── Carbon dating eras ─────────────────────────────────────────────────────

const ERAS: { max: number; key: string }[] = [
  { max: 200, key: "nuc.date.era.modern" },
  { max: 1500, key: "nuc.date.era.medieval" },
  { max: 5000, key: "nuc.date.era.ancient" },
  { max: 11000, key: "nuc.date.era.neolithic" },
  { max: 25000, key: "nuc.date.era.ice" },
  { max: 50000, key: "nuc.date.era.palaeolithic" },
];

// ─── Tab 1: Decay simulator ─────────────────────────────────────────────────

const GRID_DOTS = 400; // 20 × 20, rendered deterministically by index

function SimulatorTab() {
  const { t } = useI18n();
  const [isoId, setIsoId] = useState("c14");
  const [logN0, setLogN0] = useState(4);
  const [halfLives, setHalfLives] = useState(2);

  const iso = ISOTOPES.find((i) => i.id === isoId) ?? ISOTOPES[0];
  const n0 = Math.round(Math.pow(10, logN0));
  const fraction = Math.pow(0.5, halfLives);
  const nRemaining = n0 * fraction;
  const nDecayed = n0 - nRemaining;
  const lambdaPerSec = Math.LN2 / (iso.hlYears * SECONDS_PER_YEAR);
  const activity = lambdaPerSec * nRemaining;
  const elapsedValue = iso.hlValue * halfLives;
  const aliveDots = Math.min(GRID_DOTS, Math.max(0, Math.round(GRID_DOTS * fraction)));

  return (
    <div className="space-y-4">
      {/* Isotope picker + facts */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
        <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-muted-foreground">
          {t("nuc.sim.pickIsotope")}
        </label>
        <Select value={isoId} onValueChange={setIsoId}>
          <SelectTrigger className="h-11 w-full sm:w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ISOTOPES.map((i) => (
              <SelectItem key={i.id} value={i.id}>
                <span className="font-mono font-bold" style={{ color: i.color }}>{i.notation}</span>
                <span className="text-muted-foreground">· {t(i.nameKey)}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="rounded-lg border border-border/60 bg-background/40 px-3 py-1.5 font-mono text-sm font-bold" style={{ color: iso.color }}>
            {iso.notation}
          </span>
          <span className="rounded-lg border border-border/60 bg-background/40 px-3 py-1.5 text-xs font-semibold">
            {t("nuc.sim.halfLife")}: <span className="font-mono font-bold">{iso.hlDisplay}</span>
          </span>
          <span className="rounded-lg border border-border/60 bg-background/40 px-3 py-1.5 text-xs font-semibold">
            {t("nuc.sim.decayMode")}: <span className="font-mono font-bold">{iso.mode}</span>
          </span>
        </div>

        {/* Sliders */}
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("nuc.sim.initial")}</label>
              <span className="font-mono text-sm font-bold">{groupNum(n0)}</span>
            </div>
            <Slider
              value={[logN0]}
              min={3}
              max={6}
              step={0.05}
              onValueChange={(v) => {
                const val = v[0];
                if (typeof val === "number") setLogN0(val);
              }}
              className="mt-3"
            />
            <div className="mt-1.5 flex justify-between font-mono text-[10px] text-muted-foreground">
              <span>10³</span><span>10⁴</span><span>10⁵</span><span>10⁶</span>
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("nuc.sim.elapsed")}</label>
              <span className="truncate font-mono text-xs font-bold sm:text-sm">
                {t("nuc.sim.elapsedValue", { n: halfLives.toFixed(1), tm: `${fmtQty(elapsedValue)} ${iso.hlUnit}` })}
              </span>
            </div>
            <Slider
              value={[halfLives]}
              min={0}
              max={6}
              step={0.1}
              onValueChange={(v) => {
                const val = v[0];
                if (typeof val === "number") setHalfLives(val);
              }}
              className="mt-3"
            />
            <div className="mt-1.5 flex justify-between font-mono text-[10px] text-muted-foreground">
              <span>0</span><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span>
            </div>
          </div>
        </div>
      </div>

      {/* Readouts */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-400">
            <Atom className="size-4" />{t("nuc.sim.remaining")}
          </div>
          <div className="mt-1 font-mono text-2xl font-black text-emerald-300">{groupNum(Math.round(nRemaining))}</div>
          <div className="mt-1 text-xs text-muted-foreground">{t("nuc.sim.fraction", { pct: (fraction * 100).toFixed(1) })}</div>
        </div>
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-rose-400">
            <Radiation className="size-4" />{t("nuc.sim.decayed")}
          </div>
          <div className="mt-1 font-mono text-2xl font-black text-rose-300">{groupNum(Math.round(nDecayed))}</div>
          <div className="mt-1 text-xs text-muted-foreground">{t("nuc.sim.fraction", { pct: (100 - fraction * 100).toFixed(1) })}</div>
        </div>
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-amber-400">
            <Activity className="size-4" />{t("nuc.sim.activity")}
          </div>
          <div className="mt-1 font-mono text-2xl font-black text-amber-300">{fmtActivity(activity)} Bq</div>
          <div className="mt-1 text-xs text-muted-foreground">A = λ·N</div>
        </div>
      </div>

      {/* Decay curve */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
        <h3 className="text-sm font-bold">{t("nuc.sim.curveTitle")}</h3>
        <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 h-auto w-full" role="img" aria-label={t("nuc.sim.curveTitle")}>
          <defs>
            <linearGradient id="nuc-decay-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={iso.color} stopOpacity={0.3} />
              <stop offset="100%" stopColor={iso.color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          {Y_TICKS.map((f) => (
            <line
              key={f}
              x1={PL}
              x2={W - PR}
              y1={mapY(f)}
              y2={mapY(f)}
              stroke="currentColor"
              strokeOpacity={f === 0 ? 0.35 : 0.12}
              strokeDasharray={f === 0 ? undefined : "4 4"}
              className="text-muted-foreground"
            />
          ))}
          {Y_TICKS.map((f) => (
            <text key={`yl-${f}`} x={PL - 8} y={mapY(f) + 3} textAnchor="end" fontSize="10" className="fill-muted-foreground">
              {f * 100}%
            </text>
          ))}
          {[1, 2, 3, 4, 5, 6].map((k) => (
            <g key={`hl-${k}`}>
              <line x1={mapX(k)} x2={mapX(k)} y1={PT} y2={H - PB} stroke="currentColor" strokeOpacity={0.15} strokeDasharray="3 4" className="text-muted-foreground" />
              <circle cx={mapX(k)} cy={mapY(Math.pow(0.5, k))} r={3} fill={iso.color} />
            </g>
          ))}
          {[0, 1, 2, 3, 4, 5, 6].map((k) => (
            <text key={`xl-${k}`} x={mapX(k)} y={H - PB + 14} textAnchor="middle" fontSize="10" className="fill-muted-foreground">
              {k}{k === 1 ? " t½" : ""}
            </text>
          ))}
          <text x={(PL + W - PR) / 2} y={H - 4} textAnchor="middle" fontSize="10" className="fill-muted-foreground">
            {t("nuc.sim.xAxis")}
          </text>
          <text
            x={12}
            y={PT + (H - PT - PB) / 2}
            textAnchor="middle"
            fontSize="10"
            className="fill-muted-foreground"
            transform={`rotate(-90 12 ${PT + (H - PT - PB) / 2})`}
          >
            {t("nuc.sim.yAxis")}
          </text>
          <path d={CURVE_FILL} fill="url(#nuc-decay-fill)" />
          <path d={CURVE_PATH} fill="none" stroke={iso.color} strokeWidth={2.5} strokeLinecap="round" />
          <line x1={mapX(halfLives)} x2={mapX(halfLives)} y1={mapY(fraction)} y2={H - PB} stroke={iso.color} strokeOpacity={0.5} strokeDasharray="2 3" />
          <circle cx={mapX(halfLives)} cy={mapY(fraction)} r={5} fill={iso.color} stroke="currentColor" strokeWidth={2} className="text-background" />
          <text x={mapX(halfLives)} y={mapY(fraction) - 10} textAnchor="middle" fontSize="10" fontWeight="700" fill={iso.color}>
            {(fraction * 100).toFixed(1)}%
          </text>
        </svg>
      </div>

      {/* Nuclei grid */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold">{t("nuc.sim.gridTitle")}</h3>
          <span className="font-mono text-xs text-muted-foreground">{t("nuc.sim.gridHint", { alive: aliveDots })}</span>
        </div>
        <div className="rounded-xl bg-background/40 p-3">
          <div className="grid gap-1" style={{ gridTemplateColumns: "repeat(20, minmax(0, 1fr))" }}>
            {Array.from({ length: GRID_DOTS }, (_, i) => (
              <span
                key={i}
                className={cn("aspect-square w-full rounded-full transition-colors duration-300", i < aliveDots ? "" : "bg-muted-foreground/20")}
                style={i < aliveDots ? { backgroundColor: iso.color, boxShadow: `0 0 4px ${iso.color}66` } : undefined}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Formula note */}
      <div className="flex items-start gap-2 rounded-xl border border-border/60 bg-slate-950/60 p-3 font-mono text-xs text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-sky-400" />
        <span dir="ltr">{t("nuc.sim.formulaNote")}</span>
      </div>
    </div>
  );
}

// ─── Penetration SVG (paper / aluminium / lead) ─────────────────────────────

function PenetrationSvg({ blockedAt, color }: { blockedAt: number; color: string }) {
  const { t } = useI18n();
  const layers = [
    { x: 88, w: 12, label: t("nuc.types.paper"), fill: "#fbbf24", fo: 0.28 },
    { x: 150, w: 16, label: t("nuc.types.aluminium"), fill: "#94a3b8", fo: 0.3 },
    { x: 224, w: 34, label: t("nuc.types.lead"), fill: "#64748b", fo: 0.45 },
  ];
  const stopX = [86, 148, 222][blockedAt] ?? 296;
  const markX = [94, 158, 241][blockedAt] ?? 296;
  return (
    <svg viewBox="0 0 300 120" className="h-auto w-full" role="img" aria-hidden="true">
      <circle cx={20} cy={52} r={13} fill={color} fillOpacity={0.25} />
      <circle cx={20} cy={52} r={8} fill={color} />
      {layers.map((l) => (
        <rect key={l.label} x={l.x} y={13} width={l.w} height={78} rx={3} fill={l.fill} fillOpacity={l.fo} stroke={l.fill} strokeOpacity={0.5} />
      ))}
      <line x1={30} y1={52} x2={stopX} y2={52} stroke={color} strokeWidth={2.5} strokeLinecap="round" />
      <polygon points={`${stopX},52 ${stopX - 7},47.5 ${stopX - 7},56.5`} fill={color} />
      {layers.map((l, i) =>
        i < blockedAt ? (
          <g key={`ok-${l.label}`} stroke="#34d399" strokeWidth={2.5} strokeLinecap="round" fill="none">
            <path d={`M ${l.x + l.w / 2 - 5} 30 l 4 5 l 7 -11`} />
          </g>
        ) : null
      )}
      <g stroke="#fb7185" strokeWidth={3} strokeLinecap="round">
        <line x1={markX - 6} y1={46} x2={markX + 6} y2={58} />
        <line x1={markX - 6} y1={58} x2={markX + 6} y2={46} />
      </g>
      {layers.map((l) => (
        <text key={`lb-${l.label}`} x={l.x + l.w / 2} y={106} textAnchor="middle" fontSize="10" className="fill-muted-foreground">
          {l.label}
        </text>
      ))}
    </svg>
  );
}

// ─── Tab 2: Decay type cards ────────────────────────────────────────────────

function TypesTab() {
  const { t } = useI18n();
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-extrabold">{t("nuc.types.title")}</h2>
        <p className="text-sm text-muted-foreground">{t("nuc.types.subtitle")}</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {DECAY_TYPES.map((dt) => (
          <div
            key={dt.id}
            className="rounded-2xl border p-5"
            style={{ borderColor: `${dt.color}44`, background: `linear-gradient(160deg, ${dt.color}14, transparent 60%)` }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-extrabold" style={{ color: dt.color }}>{t(dt.nameKey)}</h3>
              <span className="rounded-lg border px-2 py-0.5 font-mono text-xs" style={{ borderColor: `${dt.color}55`, color: dt.color }}>
                {dt.change}
              </span>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{t(dt.descKey)}</p>
            <div className="mt-3 rounded-xl border border-border/60 bg-slate-950/60 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{t("nuc.types.example")}</div>
              <div className="mt-1 font-mono text-base font-bold text-foreground" dir="ltr">{dt.example}</div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span className="font-bold uppercase tracking-wide">{t("nuc.types.emitted")}</span>
              <span className="rounded border border-border/60 bg-background/40 px-1.5 py-0.5 font-mono font-bold text-foreground" dir="ltr">{dt.particle}</span>
              <span>{t(dt.particleKey)}</span>
            </div>
            <div className="mt-4">
              <div className="mb-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{t("nuc.types.penTest")}</div>
              <PenetrationSvg blockedAt={dt.blockedAt} color={dt.color} />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[t("nuc.types.paper"), t("nuc.types.aluminium"), t("nuc.types.lead")].map((label, i) => (
                  <span
                    key={label}
                    className={cn(
                      "flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold",
                      i < dt.blockedAt
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                        : "border-rose-500/40 bg-rose-500/10 text-rose-300"
                    )}
                  >
                    {i < dt.blockedAt ? <Check className="size-3" /> : <X className="size-3" />}
                    {label} · {i < dt.blockedAt ? t("nuc.types.passes") : t("nuc.types.blocked")}
                  </span>
                ))}
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold" style={{ color: dt.color }}>
                <ShieldAlert className="size-3.5 shrink-0" />
                {t(dt.stopKey)}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Tab 3: Decay equation builder ──────────────────────────────────────────

function BuilderTab() {
  const { t } = useI18n();
  const [parent, setParent] = useState<ParentNucleus>(PARENTS[0]);
  const [emission, setEmission] = useState<EmissionId | null>(null);
  const [history, setHistory] = useState<BuilderStep[]>([]);

  const meta = emission ? emissionById(emission) : null;
  const daughter = meta
    ? { A: parent.A + meta.dA, Z: parent.Z + meta.dZ, sym: Z_SYMBOLS[parent.Z + meta.dZ] ?? "?" }
    : null;
  const conserved = meta !== null && daughter !== null
    ? parent.A === daughter.A + meta.eA && parent.Z === daughter.Z + meta.eZ
    : false;
  const isKnown = meta ? KNOWN_DECAYS.has(`${parent.id}:${meta.id}`) : false;
  const canChain = daughter !== null && Z_SYMBOLS[daughter.Z] !== undefined;

  const parentOptions = PARENTS.some((p) => p.id === parent.id) ? PARENTS : [parent, ...PARENTS];

  function chainStep() {
    if (!meta || !daughter || !canChain) return;
    setHistory((h) => [
      ...h,
      { pA: parent.A, pZ: parent.Z, pSym: parent.sym, dA: daughter.A, dZ: daughter.Z, dSym: daughter.sym, emission: meta.id },
    ]);
    setParent({ id: `d-${daughter.A}-${daughter.Z}`, label: `${daughter.sym}-${daughter.A}`, A: daughter.A, Z: daughter.Z, sym: daughter.sym });
    setEmission(null);
  }

  function reset() {
    setParent(PARENTS[0]);
    setEmission(null);
    setHistory([]);
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-extrabold">{t("nuc.builder.title")}</h2>
        <p className="text-sm text-muted-foreground">{t("nuc.builder.subtitle")}</p>
      </div>

      <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("nuc.builder.parent")}</label>
            <Select value={parent.id} onValueChange={(v) => { const p = parentOptions.find((x) => x.id === v); if (p) setParent(p); }}>
              <SelectTrigger className="h-11 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {parentOptions.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    <span className="font-mono font-bold">{p.label}</span>
                    <span className="font-mono text-muted-foreground">· {notation(p.A, p.Z, p.sym)}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("nuc.builder.emission")}</label>
            <Select value={emission ?? undefined} onValueChange={(v) => setEmission(v as EmissionId)}>
              <SelectTrigger className="h-11 w-full">
                <SelectValue placeholder={t("nuc.builder.emission")} />
              </SelectTrigger>
              <SelectContent>
                {EMISSIONS.map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    <span className="font-mono font-bold">{t(e.labelKey)}</span>
                    <span className="font-mono text-muted-foreground" dir="ltr">· {e.particle}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {meta && daughter ? (
        <motion.div
          key={`${parent.id}-${meta.id}-${history.length}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <div className="rounded-2xl border border-border/60 bg-slate-950/70 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("nuc.builder.equation")}</span>
              {isKnown && (
                <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  {t("nuc.builder.known")}
                </span>
              )}
            </div>
            <div className="mt-2 font-mono text-xl font-bold tracking-wide text-foreground sm:text-2xl" dir="ltr">
              {notation(parent.A, parent.Z, parent.sym)} <span className="text-muted-foreground">→</span>{" "}
              {notation(daughter.A, daughter.Z, daughter.sym)} <span className="text-muted-foreground">+</span> {meta.particle}
            </div>
            <div
              className={cn(
                "mt-3 flex items-center gap-2 text-xs font-semibold",
                conserved ? "text-emerald-300" : "text-rose-300"
              )}
            >
              {conserved ? <Check className="size-4 shrink-0" /> : <X className="size-4 shrink-0" />}
              <span dir="ltr">
                {conserved
                  ? t("nuc.builder.conserved", { pa: parent.A, da: daughter.A, ea: meta.eA, pz: parent.Z, dz: daughter.Z, ez: meta.eZ })
                  : t("nuc.builder.conservedFail")}
              </span>
            </div>
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-amber-400" />
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-amber-400">{t("nuc.builder.why")}</div>
                <p className="text-sm text-muted-foreground">{t(meta.whyKey)}</p>
              </div>
            </div>
          </div>
        </motion.div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border/60 p-6 text-center text-sm text-muted-foreground">
          {t("nuc.builder.emissionHint")}
        </div>
      )}

      {meta && daughter && (
        <div className="flex flex-wrap gap-2">
          <Button className="h-11" onClick={chainStep} disabled={!canChain}>
            {t("nuc.builder.chain", { d: `${daughter.sym}-${daughter.A}` })}
            <ArrowRight className="size-4" />
          </Button>
          <Button className="h-11" variant="outline" onClick={reset}>
            <RotateCcw className="size-4" />
            {t("nuc.builder.reset")}
          </Button>
        </div>
      )}

      {history.length > 0 && (
        <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
          <h3 className="text-sm font-bold">{t("nuc.builder.chainTitle")}</h3>
          <ol className="mt-3 space-y-2">
            {history.map((s, i) => {
              const m = emissionById(s.emission);
              return (
                <li key={i} className="rounded-xl border border-border/40 bg-background/40 p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                    {t("nuc.builder.stepN", { n: i + 1 })}
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold text-foreground" dir="ltr">
                    {notation(s.pA, s.pZ, s.pSym)} → {notation(s.dA, s.dZ, s.dSym)} + {m.particle}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">{t(m.whyKey)}</div>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}

// ─── Tab 4: Carbon dating ───────────────────────────────────────────────────

function DatingTab() {
  const { t } = useI18n();
  const [pct, setPct] = useState(50);

  const halfLives = Math.log2(100 / pct);
  const age = 5730 * halfLives;
  const beyond = age > 50000;
  const era = ERAS.find((e) => age <= e.max);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-extrabold">{t("nuc.date.title")}</h2>
        <p className="text-sm text-muted-foreground">{t("nuc.date.subtitle")}</p>
      </div>

      <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("nuc.date.remaining")}</label>
          <span className="font-mono text-sm font-bold">{trimNum(pct)}%</span>
        </div>
        <Slider
          value={[pct]}
          min={0.1}
          max={100}
          step={0.1}
          onValueChange={(v) => {
            const val = v[0];
            if (typeof val === "number") setPct(val);
          }}
          className="mt-3"
        />
        <div className="mt-1.5 flex justify-between font-mono text-[10px] text-muted-foreground">
          <span>0.1%</span><span>100%</span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-sky-500/30 bg-sky-500/5 p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-sky-400">
            <Timer className="size-4" />{t("nuc.date.age")}
          </div>
          {beyond ? (
            <>
              <div className="mt-1 text-2xl font-black text-sky-300">{t("nuc.date.beyondTitle")}</div>
              <p className="mt-2 text-sm text-muted-foreground">{t("nuc.date.beyond")}</p>
            </>
          ) : (
            <>
              <div className="mt-1 font-mono text-3xl font-black text-sky-300">
                {fmtQty(age)} <span className="text-base font-bold">{t("nuc.date.years")}</span>
              </div>
              <div className="mt-1 text-xs text-muted-foreground">{t("nuc.date.halfLives", { n: halfLives.toFixed(1) })}</div>
            </>
          )}
        </div>

        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5">
          <div className="text-xs font-bold uppercase tracking-wide text-amber-400">{t("nuc.date.eraTitle")}</div>
          {!beyond && era && <p className="mt-2 text-sm font-semibold text-foreground">{t(era.key)}</p>}
          <div className="mt-3 rounded-xl bg-slate-950/60 p-3 font-mono text-xs text-muted-foreground" dir="ltr">
            <div>{t("nuc.date.formula", { p: trimNum(pct) })}</div>
            <div className="mt-1">{t("nuc.date.ratio", { r: (100 / pct).toFixed(1) })}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Tab 5: Half-life challenge quiz ────────────────────────────────────────

function QuizTab() {
  const { t } = useI18n();
  const { addXp } = useGame();
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, OptLetter>>({});

  const done = qIndex >= QUIZ.length;
  const q = QUIZ[Math.min(qIndex, QUIZ.length - 1)];
  const chosen = answers[qIndex];
  const answered = chosen !== undefined;
  const score = QUIZ.reduce((n, qq, i) => (answers[i] === qq.correct ? n + 1 : n), 0);

  function choose(opt: OptLetter) {
    if (answers[qIndex] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [qIndex]: opt }));
    if (opt === q.correct) addXp(10);
  }

  function restart() {
    setQIndex(0);
    setAnswers({});
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/25 to-fuchsia-500/10 ring-1 ring-violet-400/40">
          <Zap className="size-5 text-violet-300" />
        </div>
        <div>
          <h2 className="text-lg font-extrabold">{t("nuc.quiz.title")}</h2>
          <p className="text-xs text-muted-foreground">{t("nuc.quiz.subtitle")}</p>
        </div>
      </div>

      {done ? (
        <div className="rounded-2xl border border-border/60 bg-card/60 p-6 text-center backdrop-blur">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/25 to-fuchsia-500/10 ring-1 ring-violet-400/40">
            <Zap className="size-7 text-violet-300" />
          </div>
          <div className="mt-3 text-3xl font-black">{t("nuc.quiz.score", { s: score, t: QUIZ.length })}</div>
          <p className="mt-1 text-sm text-muted-foreground">
            {score === QUIZ.length ? t("nuc.quiz.perfect") : t("nuc.quiz.good")}
          </p>
          <Button className="mt-4 h-11" variant="outline" onClick={restart}>
            <RotateCcw className="size-4" />
            {t("nuc.quiz.restart")}
          </Button>
        </div>
      ) : (
        <>
          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-muted-foreground">
              <span>{t("nuc.quiz.progress", { n: qIndex + 1, t: QUIZ.length })}</span>
              <span className="font-mono">{score}/{QUIZ.length}</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-violet-500 transition-all duration-300"
                style={{ width: `${((qIndex + (answered ? 1 : 0)) / QUIZ.length) * 100}%` }}
              />
            </div>
            <h3 className="mt-4 text-lg font-bold leading-snug">{t(q.key)}</h3>
            <div className="mt-4 grid gap-2">
              {OPT_LETTERS.map((o) => {
                const isCorrect = o === q.correct;
                const isChosen = chosen === o;
                return (
                  <button
                    key={o}
                    type="button"
                    disabled={answered}
                    onClick={() => choose(o)}
                    className={cn(
                      "flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors",
                      !answered && "border-border/60 bg-card/40 hover:bg-card/70",
                      answered && isCorrect && "border-emerald-500/60 bg-emerald-500/15 text-emerald-200",
                      answered && isChosen && !isCorrect && "border-rose-500/60 bg-rose-500/15 text-rose-200",
                      answered && !isCorrect && !isChosen && "border-border/40 bg-card/20 opacity-50"
                    )}
                  >
                    <span>{t(`${q.key}.${o}`)}</span>
                    {answered && isCorrect && <Check className="size-4 shrink-0" />}
                    {answered && isChosen && !isCorrect && <X className="size-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {answered && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className={cn(
                "flex items-start gap-2 rounded-2xl border p-4",
                chosen === q.correct ? "border-emerald-500/40 bg-emerald-500/5" : "border-rose-500/40 bg-rose-500/5"
              )}
            >
              {chosen === q.correct ? (
                <Check className="mt-0.5 size-4 shrink-0 text-emerald-400" />
              ) : (
                <X className="mt-0.5 size-4 shrink-0 text-rose-400" />
              )}
              <div>
                <div className={cn("text-sm font-bold", chosen === q.correct ? "text-emerald-300" : "text-rose-300")}>
                  {chosen === q.correct ? t("nuc.quiz.correct") : t("nuc.quiz.wrong")}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  <span className="font-semibold text-amber-300">{t("nuc.quiz.whyLabel")}</span> {t(q.whyKey)}
                </p>
              </div>
            </motion.div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">{t("nuc.quiz.xpNote")}</p>
            <Button className="h-11 min-w-32" onClick={() => setQIndex((i) => i + 1)} disabled={!answered}>
              {qIndex === QUIZ.length - 1 ? t("nuc.quiz.finish") : t("nuc.quiz.next")}
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Tab 6: Uses & safety ───────────────────────────────────────────────────

function UsesTab() {
  const { t } = useI18n();
  const uses = [
    {
      icon: Syringe,
      titleKey: "nuc.uses.tracers",
      descKey: "nuc.uses.tracersDesc",
      tags: ["Tc-99m · 6.01 h", "I-131 · 8.02 d"],
      cls: "border-emerald-500/30 bg-emerald-500/5",
      iconCls: "text-emerald-400",
    },
    {
      icon: Timer,
      titleKey: "nuc.uses.dating",
      descKey: "nuc.uses.datingDesc",
      tags: ["C-14 · 5730 y"],
      cls: "border-amber-500/30 bg-amber-500/5",
      iconCls: "text-amber-400",
    },
    {
      icon: Radiation,
      titleKey: "nuc.uses.radio",
      descKey: "nuc.uses.radioDesc",
      tags: ["Co-60 · 5.27 y"],
      cls: "border-rose-500/30 bg-rose-500/5",
      iconCls: "text-rose-400",
    },
  ];
  const rules = [
    { icon: Shield, titleKey: "nuc.safety.shielding", descKey: "nuc.safety.shieldingDesc" },
    { icon: Timer, titleKey: "nuc.safety.time", descKey: "nuc.safety.timeDesc" },
    { icon: Ruler, titleKey: "nuc.safety.distance", descKey: "nuc.safety.distanceDesc" },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-extrabold">{t("nuc.uses.title")}</h2>
        <p className="text-sm text-muted-foreground">{t("nuc.uses.subtitle")}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {uses.map((u) => {
          const Icon = u.icon;
          return (
            <div key={u.titleKey} className={cn("rounded-2xl border p-5", u.cls)}>
              <div className="flex items-center gap-2">
                <Icon className={cn("size-5", u.iconCls)} />
                <h3 className="font-bold text-foreground">{t(u.titleKey)}</h3>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{t(u.descKey)}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {u.tags.map((tag) => (
                  <span key={tag} className="rounded-md border border-border/60 bg-background/40 px-2 py-0.5 font-mono text-xs font-bold" dir="ltr">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/25 to-rose-500/10 ring-1 ring-amber-400/40">
            <ShieldAlert className="size-5 text-amber-300" />
          </div>
          <div>
            <h3 className="font-bold">{t("nuc.safety.title")}</h3>
            <p className="text-xs text-muted-foreground">{t("nuc.safety.subtitle")}</p>
          </div>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {rules.map((r) => {
            const Icon = r.icon;
            return (
              <div key={r.titleKey} className="rounded-xl border border-border/40 bg-background/40 p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <Icon className="size-4 shrink-0 text-sky-400" />
                  {t(r.titleKey)}
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">{t(r.descKey)}</p>
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
          <Lightbulb className="mt-0.5 size-4 shrink-0 text-amber-400" />
          <p className="text-xs text-muted-foreground">{t("nuc.safety.note")}</p>
        </div>
      </div>
    </div>
  );
}

// ─── Module root ────────────────────────────────────────────────────────────

const TABS = [
  { id: "simulator", labelKey: "nuc.tab.simulator", icon: Activity },
  { id: "types", labelKey: "nuc.tab.types", icon: Radiation },
  { id: "builder", labelKey: "nuc.tab.builder", icon: Atom },
  { id: "dating", labelKey: "nuc.tab.dating", icon: Timer },
  { id: "quiz", labelKey: "nuc.tab.quiz", icon: Zap },
  { id: "uses", labelKey: "nuc.tab.uses", icon: ShieldAlert },
] as const;

export function NuclearChemistry() {
  const { t } = useI18n();
  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500/25 to-violet-500/10 ring-1 ring-rose-400/40">
          <Radiation className="size-6 text-rose-300" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight">{t("module.nuclear.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("nuc.lead")}</p>
        </div>
      </header>

      <Tabs defaultValue="simulator" className="gap-4">
        <TabsList className="h-auto w-full grid-cols-3 gap-1 sm:flex sm:w-fit">
          {TABS.map((tb) => {
            const Icon = tb.icon;
            return (
              <TabsTrigger key={tb.id} value={tb.id} className="min-h-11 w-full gap-1.5 px-2 text-xs sm:w-auto sm:px-3 sm:text-sm">
                <Icon className="size-4" />
                {t(tb.labelKey)}
              </TabsTrigger>
            );
          })}
        </TabsList>
        <TabsContent value="simulator" className="mt-2">
          <SimulatorTab />
        </TabsContent>
        <TabsContent value="types" className="mt-2">
          <TypesTab />
        </TabsContent>
        <TabsContent value="builder" className="mt-2">
          <BuilderTab />
        </TabsContent>
        <TabsContent value="dating" className="mt-2">
          <DatingTab />
        </TabsContent>
        <TabsContent value="quiz" className="mt-2">
          <QuizTab />
        </TabsContent>
        <TabsContent value="uses" className="mt-2">
          <UsesTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
