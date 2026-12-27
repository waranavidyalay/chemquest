"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Activity,
  BookOpen,
  Calculator,
  ChartLine,
  Droplet,
  Droplets,
  FlaskConical,
  GraduationCap,
  Info,
  Palette,
  Play,
  RotateCcw,
  Sigma,
  Square,
  Target,
  Timer,
  Waves,
  Zap,
} from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

// ─── Chemistry constants (25 °C) ─────────────────────────────────────────────

const FLASK_ML = 25.0; // acid volume in the conical flask
const BURETTE_ML = 50.0; // burette capacity
const DROP_ML = 0.05; // one drop
const KW = 1e-14; // ionic product of water
const XP_PERFECT = 40; // stopped within ±0.20 mL of equivalence
const XP_GOOD = 20; // stopped within ±0.50 mL of equivalence
const TOL_PERFECT = 0.2;
const TOL_GOOD = 0.5;

interface Acid {
  id: string;
  formula: string;
  conc: number; // mol/L
  protons: number; // ionisable H+ per molecule
  strong: boolean;
  ka: number | null;
  strengthKey: string;
}

interface Base {
  id: string;
  formula: string;
  conc: number; // mol/L
}

const ACIDS: Acid[] = [
  { id: "hcl", formula: "HCl", conc: 0.1, protons: 1, strong: true, ka: null, strengthKey: "titration.acid.strong" },
  { id: "acetic", formula: "CH₃COOH", conc: 0.1, protons: 1, strong: false, ka: 1.8e-5, strengthKey: "titration.acid.weak" },
  { id: "h2so4", formula: "H₂SO₄", conc: 0.05, protons: 2, strong: true, ka: null, strengthKey: "titration.acid.diprotic" },
];

const BASES: Base[] = [
  { id: "naoh", formula: "NaOH", conc: 0.1 },
  { id: "koh", formula: "KOH", conc: 0.1 },
];

type IndicatorId = "phenolphthalein" | "methyl-orange" | "universal";

interface Indicator {
  id: IndicatorId;
  labelKey: string;
  range: [number, number] | null; // transition range (null = full scale)
  rangeDot: string; // css background for the legend dot
  detectAt: number; // pH at which the colour change is flagged
}

const INDICATORS: Indicator[] = [
  { id: "phenolphthalein", labelKey: "titration.indicator.phenolphthalein", range: [8.2, 10.0], rangeDot: "#ec4899", detectAt: 8.3 },
  { id: "methyl-orange", labelKey: "titration.indicator.methylOrange", range: [3.1, 4.4], rangeDot: "#f97316", detectAt: 3.7 },
  { id: "universal", labelKey: "titration.indicator.universal", range: null, rangeDot: "linear-gradient(90deg,#dc2626,#facc15,#22c55e,#3b82f6,#8b5cf6)", detectAt: 7.0 },
];

// ─── pH engine ───────────────────────────────────────────────────────────────

/** Strong acid vs strong base including water autoionisation (accurate near pH 7). */
function phFromStrongExcess(excessMol: number, totalL: number): number {
  const c = excessMol / totalL; // net strong-acid concentration (negative = excess base)
  if (c >= 0) {
    const h = (c + Math.sqrt(c * c + 4 * KW)) / 2;
    return -Math.log10(h);
  }
  const oh = (-c + Math.sqrt(c * c + 4 * KW)) / 2;
  return 14 + Math.log10(oh);
}

/**
 * Exact [H+] for the weak-acid / strong-base system from the combined charge and
 * mass balance:  h + [Na+] = C_acid·Ka/(h + Ka) + Kw/h   (monotonic in h, so a
 * geometric bisection converges). In the buffer region this reproduces the
 * Henderson–Hasselbalch result pH = pKa + log([A-]/[HA]) (pH = pKa at half
 * neutralisation), while remaining accurate in the pre-buffer region where the
 * buffer approximation breaks down.
 */
function exactWeakAcidH(cAcidTotal: number, cNa: number, ka: number): number {
  const f = (h: number): number => h + cNa - (cAcidTotal * ka) / (h + ka) - KW / h;
  let lo = 1e-16;
  let hi = 1;
  for (let i = 0; i < 200 && hi / lo > 1 + 1e-10; i++) {
    const mid = Math.sqrt(lo * hi); // geometric midpoint keeps log-scale precision
    if (f(mid) > 0) hi = mid;
    else lo = mid;
  }
  return Math.sqrt(lo * hi);
}

/** Weak acid HA (Ka) vs strong base: buffer (Henderson–Hasselbalch), hydrolysis and excess zones. */
function phFromWeakAcid(molAcid: number, molBaseAdded: number, totalL: number, ka: number): number {
  const excessOh = molBaseAdded - molAcid;
  if (excessOh > 1e-12) {
    // post-equivalence: excess strong base dominates
    const c = excessOh / totalL;
    const oh = (c + Math.sqrt(c * c + 4 * KW)) / 2;
    return 14 + Math.log10(oh);
  }
  const nA = Math.min(molBaseAdded, molAcid); // mol of conjugate base A-
  const nHA = molAcid - nA; // mol of undissociated HA
  if (nHA <= 1e-12) {
    // equivalence: only A- present, hydrolysis with Kb = Kw / Ka
    const kb = KW / ka;
    const cA = nA / totalL;
    const oh = (-kb + Math.sqrt(kb * kb + 4 * kb * cA)) / 2;
    return 14 + Math.log10(Math.max(oh, 1e-14));
  }
  // buffer region (A-/HA pair, Henderson–Hasselbalch behaviour) and the pure
  // acid start: solved exactly from charge + mass balance
  const h = exactWeakAcidH(molAcid / totalL, molBaseAdded / totalL, ka);
  return -Math.log10(h);
}

function computePh(acid: Acid, base: Base, addedMl: number): number {
  const totalL = (FLASK_ML + addedMl) / 1000;
  const molAcid = (acid.conc * FLASK_ML) / 1000;
  const molBaseAdded = (base.conc * addedMl) / 1000;
  let ph: number;
  if (acid.strong) {
    // H2SO4 diprotic stoichiometry: 2 mol OH- per mol acid
    ph = phFromStrongExcess(molAcid * acid.protons - molBaseAdded, totalL);
  } else {
    ph = phFromWeakAcid(molAcid, molBaseAdded, totalL, acid.ka ?? 1.8e-5);
  }
  return Math.min(14, Math.max(0, ph));
}

// ─── Indicator colours ───────────────────────────────────────────────────────

interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

const COLORLESS: Rgba = { r: 226, g: 232, b: 240, a: 0.16 };
const PINK: Rgba = { r: 236, g: 72, b: 153, a: 0.9 };
const RED: Rgba = { r: 220, g: 38, b: 38, a: 0.9 };
const YELLOW: Rgba = { r: 250, g: 204, b: 21, a: 0.9 };

function hexToRgba(hex: string, a = 0.9): Rgba {
  const n = parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a };
}

function rgbaCss(c: Rgba): string {
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${Number(c.a.toFixed(3))})`;
}

function mixRgba(a: Rgba, b: Rgba, t: number): string {
  const k = Math.min(1, Math.max(0, t));
  return rgbaCss({
    r: Math.round(a.r + (b.r - a.r) * k),
    g: Math.round(a.g + (b.g - a.g) * k),
    b: Math.round(a.b + (b.b - a.b) * k),
    a: a.a + (b.a - a.a) * k,
  });
}

const UNIVERSAL_STOPS: { ph: number; c: Rgba }[] = [
  { ph: 0, c: hexToRgba("#dc2626") },
  { ph: 3, c: hexToRgba("#f97316") },
  { ph: 5, c: hexToRgba("#facc15") },
  { ph: 7, c: hexToRgba("#22c55e") },
  { ph: 9, c: hexToRgba("#3b82f6") },
  { ph: 11, c: hexToRgba("#6366f1") },
  { ph: 13, c: hexToRgba("#8b5cf6") },
  { ph: 14, c: hexToRgba("#7c3aed") },
];

function universalColor(ph: number): string {
  if (ph <= UNIVERSAL_STOPS[0].ph) return rgbaCss(UNIVERSAL_STOPS[0].c);
  for (let i = 1; i < UNIVERSAL_STOPS.length; i++) {
    if (ph <= UNIVERSAL_STOPS[i].ph) {
      const lo = UNIVERSAL_STOPS[i - 1];
      const hi = UNIVERSAL_STOPS[i];
      return mixRgba(lo.c, hi.c, (ph - lo.ph) / (hi.ph - lo.ph));
    }
  }
  return rgbaCss(UNIVERSAL_STOPS[UNIVERSAL_STOPS.length - 1].c);
}

/** Flask solution colour for the selected indicator at the current pH. */
function solutionColor(indicator: IndicatorId, ph: number): string {
  if (indicator === "phenolphthalein") {
    if (ph <= 8.2) return rgbaCss(COLORLESS);
    if (ph >= 10.0) return rgbaCss(PINK);
    return mixRgba(COLORLESS, PINK, (ph - 8.2) / 1.8);
  }
  if (indicator === "methyl-orange") {
    if (ph <= 3.1) return rgbaCss(RED);
    if (ph >= 4.4) return rgbaCss(YELLOW);
    return mixRgba(RED, YELLOW, (ph - 3.1) / 1.3);
  }
  return universalColor(ph);
}

// ─── Small helpers ───────────────────────────────────────────────────────────

const SUPERSCRIPT: Record<string, string> = {
  "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
  "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
};

function fmtSci(x: number): string {
  const [mantissa, exp] = x.toExponential(1).split("e");
  const digits = String(parseInt(exp, 10))
    .split("")
    .map((d) => SUPERSCRIPT[d] ?? d)
    .join("");
  return `${mantissa}×10${digits}`;
}

interface CurvePoint {
  v: number;
  ph: number;
}

// ─── pH curve chart (hand-rolled SVG) ────────────────────────────────────────

function CurveChart({
  points,
  equivVolume,
  showEquiv,
  xLabel,
  equivLabel,
}: {
  points: CurvePoint[];
  equivVolume: number;
  showEquiv: boolean;
  xLabel: string;
  equivLabel: string;
}) {
  const W = 560;
  const H = 330;
  const pad = { l: 46, r: 14, t: 20, b: 44 };
  const x = (v: number) => pad.l + (Math.min(BURETTE_ML, Math.max(0, v)) / BURETTE_ML) * (W - pad.l - pad.r);
  const y = (ph: number) => pad.t + (1 - Math.min(14, Math.max(0, ph)) / 14) * (H - pad.t - pad.b);

  const pts = points.filter((p) => Number.isFinite(p.ph));
  const path = pts
    .map((p, i) => `${i === 0 ? "M" : "L"}${x(p.v).toFixed(1)},${y(p.ph).toFixed(1)}`)
    .join(" ");
  const last = pts[pts.length - 1];

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`${xLabel}, pH 0-14`}
      className="h-auto w-full rounded-xl border border-border/40 bg-slate-950/60"
    >
      {/* horizontal gridlines every 2 pH units */}
      {[0, 2, 4, 6, 8, 10, 12, 14].map((ph) => (
        <g key={`gy-${ph}`}>
          <line
            x1={pad.l}
            x2={W - pad.r}
            y1={y(ph)}
            y2={y(ph)}
            stroke="currentColor"
            className="text-border/40"
            strokeDasharray={ph === 7 ? "4 3" : undefined}
          />
          <text x={pad.l - 7} y={y(ph) + 3} textAnchor="end" fontSize="10" className="fill-muted-foreground">
            {ph}
          </text>
        </g>
      ))}
      {/* vertical gridlines every 10 mL */}
      {[0, 10, 20, 30, 40, 50].map((v) => (
        <g key={`gx-${v}`}>
          <line x1={x(v)} x2={x(v)} y1={pad.t} y2={H - pad.b} stroke="currentColor" className="text-border/40" />
          <text x={x(v)} y={H - pad.b + 14} textAnchor="middle" fontSize="10" className="fill-muted-foreground">
            {v}
          </text>
        </g>
      ))}
      {/* axes */}
      <line x1={pad.l} x2={pad.l} y1={pad.t} y2={H - pad.b} stroke="currentColor" className="text-border" />
      <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} stroke="currentColor" className="text-border" />
      <text x={12} y={pad.t + 4} fontSize="11" fontWeight="700" className="fill-muted-foreground">
        pH
      </text>
      <text x={(pad.l + W - pad.r) / 2} y={H - 6} textAnchor="middle" fontSize="10" className="fill-muted-foreground">
        {xLabel}
      </text>
      {/* equivalence marker (revealed after the end point / stop) */}
      {showEquiv && (
        <g>
          <line
            x1={x(equivVolume)}
            x2={x(equivVolume)}
            y1={pad.t}
            y2={H - pad.b}
            stroke="#f59e0b"
            strokeWidth="1.5"
            strokeDasharray="5 4"
          />
          <text x={x(equivVolume)} y={pad.t - 6} textAnchor="middle" fontSize="10" className="fill-amber-400">
            {equivLabel}
          </text>
        </g>
      )}
      {/* recorded titration curve */}
      {path && <path d={path} fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
      {last && <circle cx={x(last.v)} cy={y(last.ph)} r="4" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="1.5" />}
    </svg>
  );
}

// ─── Main component ──────────────────────────────────────────────────────────

type Status = "idle" | "running" | "endpoint" | "stopped" | "empty";

const STATUS_STYLES: Record<Status, string> = {
  idle: "border-border/60 bg-card/40 text-muted-foreground",
  running: "border-sky-400/40 bg-sky-500/10 text-sky-200",
  endpoint: "border-amber-400/50 bg-amber-500/10 text-amber-200",
  stopped: "border-violet-400/40 bg-violet-500/10 text-violet-200",
  empty: "border-amber-400/40 bg-amber-500/10 text-amber-200",
};

const CLASS_STYLES: Record<string, string> = {
  acidic: "border-rose-400/40 bg-rose-500/15 text-rose-200",
  neutral: "border-emerald-400/40 bg-emerald-500/15 text-emerald-200",
  basic: "border-violet-400/40 bg-violet-500/15 text-violet-200",
};

export function TitrationSimulator() {
  const { t } = useI18n();
  const { addXp } = useGame();

  // ── state ──
  const [acidId, setAcidId] = useState("hcl");
  const [baseId, setBaseId] = useState("naoh");
  const [indicatorId, setIndicatorId] = useState<IndicatorId>("phenolphthalein");
  const [running, setRunning] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [endpointFlag, setEndpointFlag] = useState(false);
  const [xpAwarded, setXpAwarded] = useState(false);
  const [volume, setVolume] = useState(0); // mL of base dispensed
  const [points, setPoints] = useState<CurvePoint[]>([]);
  const [dropRate, setDropRate] = useState(2); // drops per second
  const [dropKey, setDropKey] = useState(0); // re-triggers the falling-drop animation
  const prevVolume = useRef(0);

  const acid = useMemo(() => ACIDS.find((a) => a.id === acidId) ?? ACIDS[0], [acidId]);
  const base = useMemo(() => BASES.find((b) => b.id === baseId) ?? BASES[0], [baseId]);
  const indicator = useMemo(() => INDICATORS.find((i) => i.id === indicatorId) ?? INDICATORS[0], [indicatorId]);

  const ph = useMemo(() => computePh(acid, base, volume), [acid, base, volume]);
  const solColor = solutionColor(indicator.id, ph);
  const equivVolume = useMemo(
    () => (acid.conc * FLASK_ML * acid.protons) / base.conc, // mL
    [acid, base]
  );
  const acidMmol = acid.conc * FLASK_ML * acid.protons; // mmol of H+ equivalents
  const empty = volume >= BURETTE_ML - 1e-9;
  const revealEquiv = endpointFlag || stopped;
  const classification = ph < 6.995 ? "acidic" : ph > 7.005 ? "basic" : "neutral";

  // ── run management ──
  const resetRun = useCallback((nextAcid: Acid, nextBase: Base) => {
    setRunning(false);
    setStopped(false);
    setEndpointFlag(false);
    setXpAwarded(false);
    setVolume(0);
    prevVolume.current = 0;
    setPoints([{ v: 0, ph: computePh(nextAcid, nextBase, 0) }]);
  }, []);

  const addVolume = useCallback((mL: number) => {
    setVolume((v) => Math.min(BURETTE_ML, v + mL));
  }, []);

  const handleStop = useCallback(() => {
    setRunning(false);
    setStopped(true);
    if (!xpAwarded && volume > 0) {
      const diff = Math.abs(volume - equivVolume);
      const diffStr = diff.toFixed(2);
      if (diff <= TOL_PERFECT + 1e-9) {
        addXp(XP_PERFECT);
        setXpAwarded(true);
        toast.success(t("titration.toast.perfect", { xp: XP_PERFECT, diff: diffStr }));
      } else if (diff <= TOL_GOOD + 1e-9) {
        addXp(XP_GOOD);
        setXpAwarded(true);
        toast.success(t("titration.toast.good", { xp: XP_GOOD, diff: diffStr }));
      } else {
        toast.info(t("titration.toast.miss", { diff: diffStr }));
      }
    }
  }, [addXp, equivVolume, t, volume, xpAwarded]);

  // record a curve point whenever the dispensed volume changes
  useEffect(() => {
    setTimeout(() => {
      setPoints((prev) => {
        const last = prev[prev.length - 1];
        if (last && Math.abs(last.v - volume) < 1e-9) return prev;
        return [...prev, { v: volume, ph: computePh(acid, base, volume) }];
      });
      if (volume > prevVolume.current + 1e-9) setDropKey((k) => k + 1);
      prevVolume.current = volume;
    }, 0);
  }, [volume, acid, base]);

  // auto-drip while running
  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => addVolume(DROP_ML), 1000 / dropRate);
    return () => clearInterval(interval);
  }, [running, dropRate, addVolume]);

  // end-point detection: flag once the indicator colour change is visible
  useEffect(() => {
    if (!endpointFlag && volume > 0 && ph >= indicator.detectAt) {
      setTimeout(() => {
        setEndpointFlag(true);
        toast.info(t("titration.toast.endpoint"));
      }, 0);
    }
  }, [endpointFlag, volume, ph, indicator, t]);

  // burette ran dry -> stop the run automatically
  useEffect(() => {
    if (running && empty) {
      setTimeout(() => {
        setRunning(false);
        setStopped(true);
        toast.info(t("titration.status.empty"));
      }, 0);
    }
  }, [running, empty, t]);

  const selectAcid = (id: string) => {
    if (id === acidId) return;
    const next = ACIDS.find((a) => a.id === id) ?? ACIDS[0];
    setAcidId(id);
    resetRun(next, base);
  };
  const selectBase = (id: string) => {
    if (id === baseId) return;
    const next = BASES.find((b) => b.id === id) ?? BASES[0];
    setBaseId(id);
    resetRun(acid, next);
  };

  const status: Status = empty
    ? "empty"
    : running
      ? endpointFlag
        ? "endpoint"
        : "running"
      : volume > 0
        ? "stopped"
        : "idle";

  const statusText =
    status === "empty"
      ? t("titration.status.empty")
      : status === "endpoint"
        ? t("titration.status.endpoint")
        : status === "running"
          ? t("titration.status.running")
          : status === "stopped"
            ? t("titration.status.stopped", { volume: volume.toFixed(2) })
            : t("titration.status.idle");

  const classKey =
    classification === "acidic"
      ? "titration.class.acidic"
      : classification === "basic"
        ? "titration.class.basic"
        : "titration.class.neutral";

  const buretteTicks = [5, 10, 15, 20, 25, 30, 35, 40, 45];
  const buretteLabels = [0, 10, 20, 30, 40, 50];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500/20 to-sky-500/10 ring-1 ring-fuchsia-400/40">
          <FlaskConical className="h-6 w-6 text-fuchsia-300" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight">{t("module.titration.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("module.titration.desc")}</p>
        </div>
      </div>

      <Tabs defaultValue="lab" className="gap-4">
        <TabsList className="h-11 w-full justify-start sm:w-auto">
          <TabsTrigger value="lab" className="px-4">
            {t("titration.tab.lab")}
          </TabsTrigger>
          <TabsTrigger value="curve" className="px-4">
            {t("titration.tab.curve")}
          </TabsTrigger>
          <TabsTrigger value="guide" className="px-4">
            {t("titration.tab.guide")}
          </TabsTrigger>
        </TabsList>

        {/* ── LAB ─────────────────────────────────────────────────────────── */}
        <TabsContent value="lab" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Setup */}
            <div className="space-y-4">
              <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {t("titration.setup.title")}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">{t("titration.setup.desc")}</p>

                <label className="mt-4 block text-[10px] font-bold uppercase text-muted-foreground">
                  {t("titration.setup.acid")}
                </label>
                <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {ACIDS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      disabled={running}
                      onClick={() => selectAcid(a.id)}
                      className={cn(
                        "flex min-h-11 flex-col items-start justify-center gap-0.5 rounded-xl border px-3 py-2 text-left transition-colors disabled:opacity-50",
                        acidId === a.id
                          ? "border-rose-400/60 bg-rose-500/10"
                          : "border-border/60 bg-card/40 hover:bg-card/70"
                      )}
                    >
                      <span className="font-mono text-sm font-bold">{a.formula}</span>
                      <span className="text-[10px] leading-tight text-muted-foreground">{t(a.strengthKey)}</span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {a.conc.toFixed(2)} M{!a.strong && a.ka ? ` · Ka = ${fmtSci(a.ka)}` : ""}
                      </span>
                    </button>
                  ))}
                </div>

                <label className="mt-4 block text-[10px] font-bold uppercase text-muted-foreground">
                  {t("titration.setup.base")}
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {BASES.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      disabled={running}
                      onClick={() => selectBase(b.id)}
                      className={cn(
                        "flex min-h-11 flex-col items-start justify-center gap-0.5 rounded-xl border px-3 py-2 text-left transition-colors disabled:opacity-50",
                        baseId === b.id
                          ? "border-sky-400/60 bg-sky-500/10"
                          : "border-border/60 bg-card/40 hover:bg-card/70"
                      )}
                    >
                      <span className="font-mono text-sm font-bold">{b.formula}</span>
                      <span className="text-[10px] leading-tight text-muted-foreground">{t("titration.base.strong")}</span>
                      <span className="font-mono text-[10px] text-muted-foreground">{b.conc.toFixed(2)} M</span>
                    </button>
                  ))}
                </div>

                <label className="mt-4 block text-[10px] font-bold uppercase text-muted-foreground">
                  {t("titration.setup.indicator")}
                </label>
                <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {INDICATORS.map((ind) => (
                    <button
                      key={ind.id}
                      type="button"
                      onClick={() => setIndicatorId(ind.id)}
                      className={cn(
                        "flex min-h-11 flex-col items-start justify-center gap-1 rounded-xl border px-3 py-2 text-left transition-colors",
                        indicatorId === ind.id
                          ? "border-fuchsia-400/60 bg-fuchsia-500/10"
                          : "border-border/60 bg-card/40 hover:bg-card/70"
                      )}
                    >
                      <span className="flex items-center gap-1.5 text-xs font-bold leading-tight">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: ind.rangeDot }} />
                        {t(ind.labelKey)}
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {ind.range
                          ? `${t("titration.indicator.range")} ${ind.range[0].toFixed(1)} – ${ind.range[1].toFixed(1)}`
                          : t("titration.indicator.fullScale")}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Apparatus */}
            <div className="space-y-4">
              <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
                <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <FlaskConical className="h-3.5 w-3.5" />
                  {t("titration.lab.apparatus")}
                </h2>

                <div className="mt-3 flex flex-col items-center">
                  {/* Burette */}
                  <div className="flex items-stretch">
                    <div className="relative h-60 w-7 rounded-t-lg rounded-b-md border-2 border-sky-300/40 bg-sky-950/50">
                      {buretteTicks.map((m) => (
                        <div
                          key={m}
                          className="absolute left-0 h-px w-2 bg-sky-300/30"
                          style={{ bottom: `${(m / BURETTE_ML) * 100}%` }}
                        />
                      ))}
                      {buretteLabels.slice(1, -1).map((m) => (
                        <div
                          key={m}
                          className="absolute left-0 h-px w-3.5 bg-sky-300/50"
                          style={{ bottom: `${((50 - m) / 50) * 100}%` }}
                        />
                      ))}
                      {/* titrant (bottom-anchored; the level drops as base is dispensed) */}
                      <div
                        className="absolute inset-x-0 bottom-0 transition-[height] duration-300 ease-out"
                        style={{
                          height: `${((BURETTE_ML - volume) / BURETTE_ML) * 100}%`,
                          background: "linear-gradient(180deg, rgba(56,189,248,0.45), rgba(14,165,233,0.25))",
                        }}
                      >
                        <div className="absolute inset-x-0 top-0 h-1 rounded-full bg-sky-200/60" />
                      </div>
                    </div>
                    <div className="relative h-60 w-6">
                      {buretteLabels.map((m) => (
                        <span
                          key={m}
                          className="absolute right-0 -translate-y-1/2 font-mono text-[9px] text-muted-foreground"
                          style={{ bottom: `${((50 - m) / 50) * 100}%` }}
                        >
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>
                  {/* Stopcock + tip + falling drop */}
                  <div className="h-3 w-6 rounded-b bg-sky-300/50" />
                  <div className="relative flex h-8 w-8 items-start justify-center">
                    <div className="h-5 w-[3px] rounded-full bg-sky-300/50" />
                    {dropKey > 0 && (
                      <motion.span
                        key={dropKey}
                        initial={{ y: -4, opacity: 0.9, scale: 1 }}
                        animate={{ y: 20, opacity: 0, scale: 0.5 }}
                        transition={{ duration: 0.45, ease: "easeIn" }}
                        className="absolute top-2 h-2 w-2 rounded-full bg-sky-300"
                      />
                    )}
                  </div>
                  {/* Conical flask */}
                  <div className="relative h-44 w-40 overflow-hidden rounded-b-[2rem] border-x-2 border-b-2 border-sky-200/40 bg-slate-950/60">
                    <div
                      className="absolute inset-x-0 bottom-0 transition-[height] duration-300 ease-out"
                      style={{
                        height: `${Math.min(100, ((FLASK_ML + volume) / (FLASK_ML + BURETTE_ML)) * 100)}%`,
                        backgroundColor: solColor,
                      }}
                    >
                      <div className="absolute inset-x-0 top-0 h-1 bg-white/25" />
                    </div>
                    <div className="absolute inset-x-0 top-2 flex justify-center">
                      <span className="rounded-md bg-slate-950/70 px-2 py-0.5 font-mono text-xs text-sky-200">
                        pH {ph.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <span>
                    {t("titration.lab.burette")}: {(BURETTE_ML - volume).toFixed(2)} mL
                  </span>
                  <span>
                    {t("titration.lab.flask")}: {(FLASK_ML + volume).toFixed(2)} mL
                  </span>
                </div>
              </div>
            </div>

            {/* Controls + readouts */}
            <div className="space-y-4">
              <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {t("titration.control.title")}
                </h2>

                <div
                  className={cn(
                    "mt-3 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium",
                    STATUS_STYLES[status]
                  )}
                >
                  {status === "endpoint" ? (
                    <Target className="h-4 w-4 shrink-0" />
                  ) : status === "running" || status === "empty" ? (
                    <Activity className="h-4 w-4 shrink-0" />
                  ) : (
                    <Info className="h-4 w-4 shrink-0" />
                  )}
                  <span>{statusText}</span>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {running ? (
                    <Button onClick={handleStop} variant="destructive" className="min-h-11 min-w-11 flex-1">
                      <Square />
                      {t("titration.control.stop")}
                    </Button>
                  ) : (
                    <Button onClick={() => { setStopped(false); setRunning(true); }} disabled={empty} className="min-h-11 min-w-11 flex-1">
                      <Play />
                      {t("titration.control.start")}
                    </Button>
                  )}
                  <Button onClick={() => addVolume(DROP_ML)} disabled={empty} variant="outline" className="min-h-11 min-w-11 flex-1">
                    <Droplet />
                    {t("titration.control.addDrop")}
                  </Button>
                  <Button onClick={() => addVolume(1)} disabled={empty} variant="outline" className="min-h-11 min-w-11 flex-1">
                    <Droplets />
                    {t("titration.control.addMl")}
                  </Button>
                  <Button
                    onClick={() => resetRun(acid, base)}
                    variant="ghost"
                    className="min-h-11 min-w-11 flex-1"
                  >
                    <RotateCcw />
                    {t("titration.control.reset")}
                  </Button>
                </div>

                <div className="mt-4">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-bold text-muted-foreground">
                      <Timer className="h-3.5 w-3.5" />
                      {t("titration.control.dropRate")}
                    </span>
                    <span className="font-mono text-sky-300">
                      {dropRate} {t("titration.control.dropsPerSec")}
                    </span>
                  </div>
                  <Slider min={1} max={10} step={1} value={[dropRate]} onValueChange={(v) => setDropRate(v[0] ?? 2)} />
                </div>
              </div>

              <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
                <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <Activity className="h-3.5 w-3.5" />
                  {t("titration.readout.title")}
                </h2>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-border/50 bg-background/40 p-3">
                    <div className="text-[10px] uppercase text-muted-foreground">{t("titration.readout.volume")}</div>
                    <div className="mt-1 font-mono text-lg font-bold text-sky-300">{volume.toFixed(2)} mL</div>
                  </div>
                  <div className="rounded-xl border border-border/50 bg-background/40 p-3">
                    <div className="text-[10px] uppercase text-muted-foreground">pH</div>
                    <div className="mt-1 font-mono text-lg font-bold text-emerald-300">{ph.toFixed(2)}</div>
                  </div>
                  <div className="rounded-xl border border-border/50 bg-background/40 p-3">
                    <div className="text-[10px] uppercase text-muted-foreground">{t("titration.readout.solution")}</div>
                    <div className="mt-1">
                      <span className={cn("inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-bold", CLASS_STYLES[classification])}>
                        {t(classKey)}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-border/50 bg-background/40 p-3">
                    <div className="text-[10px] uppercase text-muted-foreground">{t("titration.readout.acidMoles")}</div>
                    <div className="mt-1 font-mono text-lg font-bold text-amber-300">{acidMmol.toFixed(2)} mmol</div>
                  </div>
                  <div className="col-span-2 flex items-center justify-between rounded-xl border border-border/50 bg-background/40 p-3">
                    <div>
                      <div className="text-[10px] uppercase text-muted-foreground">{t("titration.readout.equiv")}</div>
                      <div className="mt-0.5 font-mono text-base font-bold text-amber-300">
                        {revealEquiv ? `${equivVolume.toFixed(2)} mL` : "— · —"}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="h-5 w-5 rounded-md border border-white/20" style={{ background: solColor }} />
                      <span className="text-xs font-medium text-muted-foreground">{t(indicator.labelKey)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* ── pH CURVE ────────────────────────────────────────────────────── */}
        <TabsContent value="curve" className="space-y-4">
          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold">
              <ChartLine className="h-4 w-4 text-sky-300" />
              {t("titration.curve.title")}
            </h2>
            <div className="mt-3">
              <CurveChart
                points={points}
                equivVolume={equivVolume}
                showEquiv={revealEquiv}
                xLabel={t("titration.curve.xaxis")}
                equivLabel={t("titration.curve.equivalence")}
              />
            </div>
          </div>

          <h3 className="text-sm font-bold text-muted-foreground">{t("titration.curve.explain.title")}</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-sky-500/30 bg-sky-500/5 p-4">
              <Activity className="h-5 w-5 text-sky-400" />
              <h4 className="mt-2 text-sm font-bold">{t("titration.curve.explain.initial")}</h4>
            </div>
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4">
              <FlaskConical className="h-5 w-5 text-emerald-400" />
              <h4 className="mt-2 text-sm font-bold">{t("titration.curve.explain.buffer")}</h4>
            </div>
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4">
              <Zap className="h-5 w-5 text-amber-400" />
              <h4 className="mt-2 text-sm font-bold">{t("titration.curve.explain.jump")}</h4>
            </div>
            <div className="rounded-2xl border border-violet-500/30 bg-violet-500/5 p-4">
              <Waves className="h-5 w-5 text-violet-400" />
              <h4 className="mt-2 text-sm font-bold">{t("titration.curve.explain.post")}</h4>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <p className="text-sm text-amber-100">{t("titration.curve.weakNote")}</p>
          </div>
        </TabsContent>

        {/* ── GUIDE ───────────────────────────────────────────────────────── */}
        <TabsContent value="guide" className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:flex-row sm:p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-sky-500/10 ring-1 ring-emerald-400/40">
              <GraduationCap className="h-5 w-5 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold">{t("titration.guide.title")}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{t("titration.guide.intro")}</p>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* Procedure */}
            <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
              <h3 className="flex items-center gap-2 text-sm font-bold">
                <BookOpen className="h-4 w-4 text-sky-300" />
                {t("titration.guide.steps.title")}
              </h3>
              <ol className="mt-3 space-y-3">
                {["titration.guide.step1", "titration.guide.step2", "titration.guide.step3", "titration.guide.step4"].map(
                  (key, i) => (
                    <li key={key} className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-sky-400/40 bg-sky-500/15 font-mono text-xs font-bold text-sky-300">
                        {i + 1}
                      </span>
                      <span className="text-sm text-muted-foreground">{t(key)}</span>
                    </li>
                  )
                )}
              </ol>
            </div>

            {/* Working formula */}
            <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
              <h3 className="flex items-center gap-2 text-sm font-bold">
                <Sigma className="h-4 w-4 text-emerald-300" />
                {t("titration.guide.formula.title")}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">{t("titration.guide.formula.body")}</p>
              <div className="mt-3 rounded-xl border border-border/60 bg-slate-950 p-3 font-mono text-xs leading-relaxed text-muted-foreground">
                <div className="text-foreground">N₁V₁ = N₂V₂</div>
                <div className="mt-1">V(base) = (C(acid) × V(acid) × n) ÷ C(base)</div>
              </div>
            </div>

            {/* Indicator rules */}
            <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
              <h3 className="flex items-center gap-2 text-sm font-bold">
                <Palette className="h-4 w-4 text-fuchsia-300" />
                {t("titration.guide.indicator.title")}
              </h3>
              <ul className="mt-3 space-y-2.5">
                {[
                  { key: "titration.guide.indicator.rule1", dot: "linear-gradient(90deg,#dc2626,#facc15,#22c55e,#3b82f6,#8b5cf6)" },
                  { key: "titration.guide.indicator.rule2", dot: "#ec4899" },
                  { key: "titration.guide.indicator.rule3", dot: "#f97316" },
                  { key: "titration.guide.indicator.rule4", dot: "#64748b" },
                ].map((rule) => (
                  <li key={rule.key} className="flex items-start gap-2.5">
                    <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: rule.dot }} />
                    <span className="text-sm text-muted-foreground">{t(rule.key)}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Worked example */}
            <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
              <h3 className="flex items-center gap-2 text-sm font-bold">
                <Calculator className="h-4 w-4 text-amber-300" />
                {t("titration.guide.example.title")}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">{t("titration.guide.example.intro")}</p>
              <div className="mt-3 rounded-xl border border-border/60 bg-slate-950 p-3 font-mono text-xs leading-relaxed text-muted-foreground">
                <div className="text-foreground">HCl + NaOH → NaCl + H₂O</div>
                <div className="mt-1">n(HCl) = 0.1 M × 0.02500 L = 2.5 × 10⁻³ mol</div>
                <div>n(NaOH) = n(HCl) = 2.5 × 10⁻³ mol</div>
                <div>V(NaOH) = 2.5 × 10⁻³ mol ÷ 0.1 mol/L = 25.00 mL</div>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{t("titration.guide.example.diprotic")}</p>
              <p className="mt-2 text-sm font-medium text-amber-200">{t("titration.guide.example.outro")}</p>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
