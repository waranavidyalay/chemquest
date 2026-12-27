"use client";

// Equilibrium Simulator (Le Chatelier) — N₂(g) + 3H₂(g) ⇌ 2NH₃(g), ΔH = −92 kJ/mol.
//
// Model:
//   Kc(T) = Kc0 · exp(ΔH/R · (1/T0 − 1/T))   (van 't Hoff, Kc0 = 0.5 at 500 K)
//   rf = kf·[N₂]·[H₂]³,  rr = kr·[NH₃]²,  Kc = kf/kr (kr = 1.5, kf = Kc·kr)
//   Integration in the single extent variable ξ (d[N₂] = −dξ, d[H₂] = −3dξ,
//   d[NH₃] = +2dξ) with adaptive Euler steps capped by: λ = −d(rf−rr)/dξ
//   (stability, λ·dt ≤ 0.3), 3% of the extent span (positivity/smoothness) and
//   half the remaining gap to the exact equilibrium extent (monotone, no
//   overshoot). Precomputed deterministically on every input change — no
//   Math.random(), no Date.now() → hydration safe.

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  FlaskConical,
  Gauge,
  GraduationCap,
  Info,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  Scale,
  Thermometer,
  ThermometerSnowflake,
  ThermometerSun,
  TrendingDown,
  TrendingUp,
  Zap,
  type LucideIcon,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { Slider } from "@/components/ui/slider";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { cn } from "@/lib/utils";

// ─── Types ──────────────────────────────────────────────────────────────────

interface Conc {
  n2: number;
  h2: number;
  nh3: number;
}

interface SeriesPoint {
  t: number;
  n2: number;
  h2: number;
  nh3: number;
}

type SpeciesKey = keyof Conc;

type StressKey =
  | "addN2"
  | "addH2"
  | "removeNH3"
  | "incT"
  | "decT"
  | "incP"
  | "decP"
  | "reset"
  | "slider"
  | "sliderT"
  | "sliderV";

type Direction = "fwd" | "rev" | "eq";
type Tone = Direction;

interface BannerCtx {
  seq: number;
  key: StressKey;
  temp?: number;
  volume?: number;
  k0?: number;
  factor?: number;
}

// ─── Model constants ────────────────────────────────────────────────────────

const R_GAS = 8.314; // J·mol⁻¹·K⁻¹ (van 't Hoff)
const DH_J = -92_000; // ΔH = −92 kJ/mol (exothermic)
const T_REF = 500; // K — reference temperature
const KC_REF = 0.5; // Kc at T_REF
const K_R = 1.5; // reverse rate constant kr (model time units)
const R_ATM = 0.08206; // L·atm·mol⁻¹·K⁻¹ (ideal-gas pressure estimate)
const CONC_MAX = 2; // M — slider / stress ceiling
const CONC_STEP = 0.05;
const TEMP_MIN = 300; // K
const TEMP_MAX = 1000; // K
const VOLUME_MIN = 1; // L
const VOLUME_MAX = 10; // L
// Equilibrium mixture at 500 K (Q = 0.4996 ≈ Kc = 0.5) — the default state is
// already at equilibrium, so stresses produce clean relaxation curves.
const DEFAULT_CONC: Conc = { n2: 0.615, h2: 1.245, nh3: 0.77 };
const DEFAULT_TEMP = 500;
const DEFAULT_VOLUME = 2;
const XP_PER_STRESS = 10;
const XP_SESSION_LIMIT = 3;

// ─── Chemistry & numerics ───────────────────────────────────────────────────

function kcAt(temp: number): number {
  return KC_REF * Math.exp((DH_J / R_GAS) * (1 / T_REF - 1 / temp));
}

// Q = [NH₃]² / ([N₂][H₂]³) with graceful handling of zero reactants.
function quotient(c: Conc): number {
  const den = c.n2 * c.h2 ** 3;
  if (den <= 0) return c.nh3 > 0 ? Number.POSITIVE_INFINITY : Number.NaN;
  return (c.nh3 * c.nh3) / den;
}

// Extent-of-reaction bounds (per litre): forward limited by N₂ or H₂,
// backward limited by NH₃.
function extentBounds(c: Conc): { lo: number; hi: number } {
  return { lo: -c.nh3 / 2, hi: Math.min(c.n2, c.h2 / 3) };
}

// Exact equilibrium extent via bisection — Q(ξ) is strictly increasing on
// [lo, hi] with Q(lo) = 0 and Q(hi) = +∞, so the root is unique.
function equilibriumExtent(c: Conc, kc: number): number {
  const { lo, hi } = extentBounds(c);
  if (hi - lo < 1e-9) return lo;
  const q = (x: number): number => {
    const den = (c.n2 - x) * (c.h2 - 3 * x) ** 3;
    if (den <= 0) return Number.POSITIVE_INFINITY;
    return (c.nh3 + 2 * x) ** 2 / den;
  };
  let a = lo;
  let b = hi;
  for (let i = 0; i < 90; i++) {
    const m = (a + b) / 2;
    if (q(m) < kc) a = m;
    else b = m;
  }
  return (a + b) / 2;
}

// Deterministic kinetic relaxation from the (perturbed) mixture to equilibrium.
function simulate(c: Conc, temp: number): SeriesPoint[] {
  const kc = kcAt(temp);
  const kf = kc * K_R;
  const kr = K_R;
  const { lo, hi } = extentBounds(c);
  const span = Math.max(hi - lo, 1e-9);
  const xiEq = equilibriumExtent(c, kc);
  // Convergence tolerance: 1e-6 of the span, but tightened near boundary-hugging
  // equilibria so the final state lands close enough for Q ≈ Kc to hold there too.
  const dEq = Math.min(Math.abs(xiEq), Math.abs(hi - xiEq), Math.abs(xiEq - lo));
  const convX = Math.min(1e-6 * span, Math.max(1e-12, 1e-3 * dEq));
  const concAt = (x: number): Conc => ({
    n2: c.n2 - x,
    h2: c.h2 - 3 * x,
    nh3: c.nh3 + 2 * x,
  });

  const pts: SeriesPoint[] = [{ t: 0, n2: c.n2, h2: c.h2, nh3: c.nh3 }];
  let x = 0;
  let t = 0;
  const MAX_STEPS = 600;
  for (let i = 0; i < MAX_STEPS; i++) {
    const gap = Math.abs(xiEq - x);
    if (gap <= convX) break; // converged on the exact equilibrium extent
    const cur = concAt(x);
    const rf = kf * cur.n2 * cur.h2 ** 3;
    const rr = kr * cur.nh3 ** 2;
    const net = rf - rr;
    if (Math.abs(net) < 1e-14) break;
    // λ = −d(rf − rr)/dξ — used to keep explicit Euler stable and aperiodic.
    const lam =
      kf * (cur.h2 ** 3 + 9 * cur.n2 * cur.h2 * cur.h2) + 4 * kr * cur.nh3;
    const dt = Math.min(
      25,
      0.3 / Math.max(lam, 1e-12),
      (0.03 * span) / (Math.abs(net) + 1e-300),
      // never step past the target extent → monotone, artifact-free relaxation
      (0.5 * gap) / (Math.abs(net) + 1e-300)
    );
    x = Math.min(hi, Math.max(lo, x + net * dt));
    t += dt;
    const next = concAt(x);
    pts.push({ t, n2: next.n2, h2: next.h2, nh3: next.nh3 });
  }
  if (pts.length === 1) pts.push({ t: 0.04, n2: c.n2, h2: c.h2, nh3: c.nh3 });
  return pts;
}

// ─── Formatting helpers ─────────────────────────────────────────────────────

const SUP: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
  "-": "⁻",
};

function supDigits(s: string): string {
  return s.replace(/[0-9-]/g, (d) => SUP[d] ?? d);
}

// Compact numeric formatting — unicode scientific notation when far from 1.
function fmtSci(v: number): string {
  if (Number.isNaN(v)) return "—";
  if (!Number.isFinite(v)) return v > 0 ? "∞" : "−∞";
  const a = Math.abs(v);
  if (a === 0) return "0";
  if (a >= 1e4 || a < 1e-2) {
    const [m, e] = v.toExponential(2).split("e");
    return `${m}×10${supDigits(e.replace("+", ""))}`;
  }
  return String(Number(v.toPrecision(4)));
}

function fmtFixed(v: number, d = 3): string {
  if (!Number.isFinite(v)) return Number.isNaN(v) ? "—" : v > 0 ? "∞" : "−∞";
  if (Math.abs(v) < 0.5 * 10 ** -d) return (0).toFixed(d);
  return v.toFixed(d);
}

function fmtSigned(v: number, d = 3): string {
  return `${v >= 0 ? "+" : "-"}${fmtFixed(Math.abs(v), d)}`;
}

function fmtTime(v: number): string {
  if (v === 0) return "0";
  if (v >= 0.01) return String(Number(v.toPrecision(3)));
  return fmtSci(v);
}

// ─── Static UI metadata ─────────────────────────────────────────────────────

const SPECIES: { key: SpeciesKey; formula: string; color: string }[] = [
  { key: "n2", formula: "N₂", color: "#60a5fa" },
  { key: "h2", formula: "H₂", color: "#fbbf24" },
  { key: "nh3", formula: "NH₃", color: "#34d399" },
];

const STOICH: Record<SpeciesKey, number> = { n2: -1, h2: -3, nh3: 2 };

const TONE_STYLES: Record<Tone, { box: string; icon: string; iconComp: LucideIcon }> = {
  fwd: { box: "border-sky-500/40 bg-sky-500/10", icon: "text-sky-400", iconComp: TrendingUp },
  rev: { box: "border-rose-500/40 bg-rose-500/10", icon: "text-rose-400", iconComp: TrendingDown },
  eq: { box: "border-border/60 bg-card/40", icon: "text-sky-400", iconComp: Scale },
};

const STATUS: Record<Direction, { cls: string; icon: LucideIcon; key: string }> = {
  eq: { cls: "border-emerald-500/50 bg-emerald-500/10 text-emerald-300", icon: CheckCircle2, key: "eq.qk.status.eq" },
  fwd: { cls: "border-sky-500/50 bg-sky-500/10 text-sky-300", icon: TrendingUp, key: "eq.qk.status.fwd" },
  rev: { cls: "border-rose-500/50 bg-rose-500/10 text-rose-300", icon: TrendingDown, key: "eq.qk.status.rev" },
};

const EFFECT_CARDS: { icon: LucideIcon; cls: string; titleKey: string; bodyKey: string }[] = [
  { icon: FlaskConical, cls: "border-sky-500/30 bg-sky-500/5", titleKey: "eq.learn.concTitle", bodyKey: "eq.learn.conc" },
  { icon: Thermometer, cls: "border-amber-500/30 bg-amber-500/5", titleKey: "eq.learn.tempTitle", bodyKey: "eq.learn.temp" },
  { icon: Gauge, cls: "border-violet-500/30 bg-violet-500/5", titleKey: "eq.learn.pressureTitle", bodyKey: "eq.learn.pressure" },
  { icon: Zap, cls: "border-emerald-500/30 bg-emerald-500/5", titleKey: "eq.learn.catalystTitle", bodyKey: "eq.learn.catalyst" },
];

const EXAMPLE_CARDS: { n: string; titleKey: string; bodyKey: string }[] = [
  { n: "1", titleKey: "eq.learn.ex1Title", bodyKey: "eq.learn.ex1" },
  { n: "2", titleKey: "eq.learn.ex2Title", bodyKey: "eq.learn.ex2" },
];

// ─── Component ──────────────────────────────────────────────────────────────

export function EquilibriumSimulator() {
  const { t } = useI18n();
  const { addXp } = useGame();

  const [tab, setTab] = useState<"simulator" | "learn">("simulator");
  const [conc, setConc] = useState<Conc>(DEFAULT_CONC);
  const [temp, setTemp] = useState(DEFAULT_TEMP);
  const [volume, setVolume] = useState(DEFAULT_VOLUME);
  const [bannerCtx, setBannerCtx] = useState<BannerCtx | null>(null);
  const [xpCount, setXpCount] = useState(0);

  // ── Derived chemistry (all deterministic from inputs) ──
  const kc = useMemo(() => kcAt(temp), [temp]);
  const q0 = useMemo(() => quotient(conc), [conc]);
  const bounds = useMemo(() => extentBounds(conc), [conc]);
  const span = bounds.hi - bounds.lo;
  const xiEq = useMemo(() => equilibriumExtent(conc, kc), [conc, kc]);
  const eqConc = useMemo<Conc>(
    () => ({ n2: conc.n2 - xiEq, h2: conc.h2 - 3 * xiEq, nh3: conc.nh3 + 2 * xiEq }),
    [conc, xiEq]
  );
  const sim = useMemo(() => simulate(conc, temp), [conc, temp]);
  const tEnd = sim.length > 0 ? sim[sim.length - 1].t : 0;
  const pressure = useMemo(
    () => (conc.n2 + conc.h2 + conc.nh3) * R_ATM * temp,
    [conc, temp]
  );

  const direction = useMemo<Direction>(() => {
    if (span < 1e-9) return "eq"; // no extent change possible → trivially at rest
    if (Number.isNaN(q0)) return "eq";
    const rel = Math.abs(q0 - kc) / kc;
    if (rel < 0.05) return "eq";
    return q0 < kc ? "fwd" : "rev";
  }, [q0, kc, span]);

  const logQK = useMemo(() => {
    if (Number.isNaN(q0)) return Number.NaN;
    if (q0 <= 0) return Number.NEGATIVE_INFINITY;
    return Math.log10(q0 / kc);
  }, [q0, kc]);

  const needlePct = useMemo(() => {
    if (Number.isNaN(logQK)) return 50;
    if (!Number.isFinite(logQK)) return logQK > 0 ? 100 : 0;
    const cl = Math.max(-3, Math.min(3, logQK));
    return 50 + (cl / 3) * 50;
  }, [logQK]);

  const logQKStr = useMemo(() => {
    if (Number.isNaN(logQK)) return "—";
    if (!Number.isFinite(logQK)) return logQK > 0 ? "+∞" : "−∞";
    const mag = fmtFixed(Math.abs(logQK), 2);
    const sign = mag === "0.00" ? "" : logQK > 0 ? "+" : "-";
    return `${sign}${mag}`;
  }, [logQK]);

  const yDomain = useMemo<[number, number]>(() => {
    let lo = Number.POSITIVE_INFINITY;
    let hi = Number.NEGATIVE_INFINITY;
    for (const p of sim) {
      lo = Math.min(lo, p.n2, p.h2, p.nh3);
      hi = Math.max(hi, p.n2, p.h2, p.nh3);
    }
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1];
    const range = Math.max(hi - lo, 0.1);
    const pad = range * 0.18;
    return [
      Math.max(0, Math.floor((lo - pad) * 20) / 20),
      Math.ceil((hi + pad) * 20) / 20,
    ];
  }, [sim]);

  // ── Explanation banner (locale-reactive, built from the captured stress) ──
  const bannerInfo = useMemo<{ tone: Tone; text: string } | null>(() => {
    if (!bannerCtx) return null;
    switch (bannerCtx.key) {
      case "addN2":
        return { tone: "fwd", text: t("eq.banner.addN2") };
      case "addH2":
        return { tone: "fwd", text: t("eq.banner.addH2") };
      case "removeNH3":
        return { tone: "fwd", text: t("eq.banner.removeNH3") };
      case "incT":
        return {
          tone: "rev",
          text: t("eq.banner.incT", {
            t: bannerCtx.temp ?? temp,
            k0: fmtSci(bannerCtx.k0 ?? KC_REF),
            k1: fmtSci(kc),
          }),
        };
      case "decT":
        return {
          tone: "fwd",
          text: t("eq.banner.decT", {
            t: bannerCtx.temp ?? temp,
            k0: fmtSci(bannerCtx.k0 ?? KC_REF),
            k1: fmtSci(kc),
          }),
        };
      case "incP":
        return { tone: "fwd", text: t("eq.banner.incP", { v: bannerCtx.volume ?? volume }) };
      case "decP":
        return { tone: "rev", text: t("eq.banner.decP", { v: bannerCtx.volume ?? volume }) };
      case "reset":
        return { tone: "eq", text: t("eq.banner.reset") };
      case "slider":
        return { tone: "eq", text: t("eq.banner.slider") };
      case "sliderT":
        return { tone: "eq", text: t("eq.banner.sliderT", { t: temp, kc: fmtSci(kc) }) };
      case "sliderV":
        return {
          tone: "eq",
          text: t("eq.banner.sliderV", {
            v: volume,
            factor: String(Number((bannerCtx.factor ?? 1).toFixed(2))),
          }),
        };
      default:
        return null;
    }
  }, [bannerCtx, t, temp, volume, kc]);

  // ── Handlers ──
  const registerXp = () => {
    if (xpCount < XP_SESSION_LIMIT) {
      addXp(XP_PER_STRESS);
      setXpCount((c) => c + 1);
    }
  };

  const applyConcStress = (
    sp: SpeciesKey,
    delta: number,
    bannerKey: "addN2" | "addH2" | "removeNH3"
  ) => {
    const cur = conc[sp];
    if (delta > 0 && cur >= CONC_MAX) {
      toast.info(t("eq.toast.concCap"));
      return;
    }
    if (delta < 0 && cur <= 0) {
      toast.info(t("eq.toast.zero"));
      return;
    }
    setConc({ ...conc, [sp]: Math.min(CONC_MAX, Math.max(0, cur + delta)) });
    registerXp();
    setBannerCtx({ seq: (bannerCtx?.seq ?? 0) + 1, key: bannerKey });
  };

  const applyTempStress = (delta: number) => {
    const next = temp + delta;
    if (next > TEMP_MAX) {
      toast.info(t("eq.toast.tMax"));
      return;
    }
    if (next < TEMP_MIN) {
      toast.info(t("eq.toast.tMin"));
      return;
    }
    registerXp();
    setBannerCtx({
      seq: (bannerCtx?.seq ?? 0) + 1,
      key: delta > 0 ? "incT" : "decT",
      temp: next,
      k0: kc,
    });
    setTemp(next);
  };

  // Pressure stress = volume change with inverse concentration rescale.
  const applyPressureStress = (delta: number) => {
    const next = volume + delta;
    if (next < VOLUME_MIN) {
      toast.info(t("eq.toast.vMin"));
      return;
    }
    if (next > VOLUME_MAX) {
      toast.info(t("eq.toast.vMax"));
      return;
    }
    const f = volume / next;
    registerXp();
    setBannerCtx({
      seq: (bannerCtx?.seq ?? 0) + 1,
      key: delta < 0 ? "incP" : "decP",
      volume: next,
      factor: f,
    });
    setConc({ n2: conc.n2 * f, h2: conc.h2 * f, nh3: conc.nh3 * f });
    setVolume(next);
  };

  const resetExperiment = () => {
    setConc(DEFAULT_CONC);
    setTemp(DEFAULT_TEMP);
    setVolume(DEFAULT_VOLUME);
    setBannerCtx({ seq: (bannerCtx?.seq ?? 0) + 1, key: "reset" });
  };

  const onConcSlider = (sp: SpeciesKey) => (vals: number[]) => {
    const v = vals[0];
    if (typeof v !== "number") return;
    setConc({ ...conc, [sp]: v });
    setBannerCtx({ seq: (bannerCtx?.seq ?? 0) + 1, key: "slider" });
  };

  const onTempSlider = (vals: number[]) => {
    const v = vals[0];
    if (typeof v !== "number") return;
    setTemp(v);
    setBannerCtx({ seq: (bannerCtx?.seq ?? 0) + 1, key: "sliderT" });
  };

  const onVolumeSlider = (vals: number[]) => {
    const v = vals[0];
    if (typeof v !== "number") return;
    const f = volume / v;
    setConc({ n2: conc.n2 * f, h2: conc.h2 * f, nh3: conc.nh3 * f });
    setVolume(v);
    setBannerCtx({ seq: (bannerCtx?.seq ?? 0) + 1, key: "sliderV", factor: f });
  };

  // ── Stress buttons ──
  const stressButtons: { label: string; icon: LucideIcon; onClick: () => void }[] = [
    { label: t("eq.stress.addN2"), icon: Plus, onClick: () => applyConcStress("n2", 0.25, "addN2") },
    { label: t("eq.stress.addH2"), icon: Plus, onClick: () => applyConcStress("h2", 0.25, "addH2") },
    { label: t("eq.stress.removeNH3"), icon: Minus, onClick: () => applyConcStress("nh3", -0.25, "removeNH3") },
    { label: t("eq.stress.incT"), icon: ThermometerSun, onClick: () => applyTempStress(50) },
    { label: t("eq.stress.decT"), icon: ThermometerSnowflake, onClick: () => applyTempStress(-50) },
    { label: t("eq.stress.incP"), icon: Minimize2, onClick: () => applyPressureStress(-1) },
    { label: t("eq.stress.decP"), icon: Maximize2, onClick: () => applyPressureStress(1) },
  ];

  // ── Small render helpers ──
  const bannerTone = bannerInfo?.tone ?? "eq";
  const BannerIcon = TONE_STYLES[bannerTone].iconComp;
  const status = STATUS[direction];
  const needleX = 8 + (304 * needlePct) / 100;
  const needleColor =
    direction === "fwd" ? "#38bdf8" : direction === "rev" ? "#fb7185" : "#e2e8f0";

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex items-start gap-3 sm:items-center">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500/20 to-emerald-500/10 ring-1 ring-sky-400/40">
          <Scale className="h-6 w-6 text-sky-300" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight">{t("module.equilibrium.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("module.equilibrium.desc")}</p>
        </div>
      </header>

      {/* Tab pills */}
      <div className="flex gap-2">
        <button
          onClick={() => setTab("simulator")}
          className={cn(
            "flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors",
            tab === "simulator"
              ? "border-primary bg-primary/15 text-primary"
              : "border-border/60 bg-card/50 text-muted-foreground hover:bg-card/70"
          )}
        >
          <FlaskConical className="h-4 w-4" />
          {t("eq.tab.simulator")}
        </button>
        <button
          onClick={() => setTab("learn")}
          className={cn(
            "flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors",
            tab === "learn"
              ? "border-primary bg-primary/15 text-primary"
              : "border-border/60 bg-card/50 text-muted-foreground hover:bg-card/70"
          )}
        >
          <GraduationCap className="h-4 w-4" />
          {t("eq.tab.learn")}
        </button>
      </div>

      {tab === "simulator" ? (
        <div className="space-y-4">
          {/* Reaction identity */}
          <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="font-mono text-lg font-bold tracking-tight sm:text-xl">
                  N₂(g) + 3 H₂(g) <span className="px-1 text-muted-foreground">⇌</span> 2 NH₃(g)
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 font-semibold text-amber-300">
                    {t("eq.reaction.exothermic")} · ΔH = −92 kJ/mol
                  </span>
                  <span className="text-muted-foreground">{t("eq.reaction.reversible")}</span>
                </div>
              </div>
              <div className="shrink-0 rounded-xl border border-border/40 bg-background/30 px-3 py-2">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("eq.reaction.kcLabel")}
                </div>
                <div className="font-mono text-xs text-muted-foreground">Kc = [NH₃]² / ([N₂]·[H₂]³)</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-sky-300">
                  {t("eq.qk.k", { t: temp })} = {fmtSci(kc)}
                </div>
              </div>
            </div>
          </section>

          {/* Controls + relaxation chart */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
              <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">
                <FlaskConical className="h-4 w-4 text-sky-400" />
                {t("eq.controls.title")}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">{t("eq.controls.hint")}</p>

              <div className="mt-3 space-y-2.5">
                {SPECIES.map((sp) => (
                  <div key={sp.key} className="rounded-xl border border-border/40 bg-background/30 p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2 text-sm font-semibold">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: sp.color }} />
                        <span className="font-mono">{sp.formula}</span>
                        <span className="truncate text-xs font-normal text-muted-foreground">
                          {t(`eq.species.${sp.key}`)}
                        </span>
                      </span>
                      <span className="shrink-0 rounded-md bg-card/80 px-2 py-0.5 font-mono text-xs">
                        {fmtFixed(conc[sp.key], 2)} M
                      </span>
                    </div>
                    <Slider
                      value={[conc[sp.key]]}
                      min={0}
                      max={CONC_MAX}
                      step={CONC_STEP}
                      aria-label={t(`eq.species.${sp.key}`)}
                      onValueChange={onConcSlider(sp.key)}
                    />
                  </div>
                ))}

                <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      <Thermometer className="h-4 w-4 text-amber-400" />
                      {t("eq.slider.temp")}
                    </span>
                    <span className="shrink-0 rounded-md bg-card/80 px-2 py-0.5 font-mono text-xs">{temp} K</span>
                  </div>
                  <Slider
                    value={[temp]}
                    min={TEMP_MIN}
                    max={TEMP_MAX}
                    step={10}
                    aria-label={t("eq.slider.temp")}
                    onValueChange={onTempSlider}
                  />
                </div>

                <div className="rounded-xl border border-violet-500/30 bg-violet-500/5 p-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      <Gauge className="h-4 w-4 text-violet-400" />
                      {t("eq.slider.volume")}
                    </span>
                    <span className="shrink-0 rounded-md bg-card/80 px-2 py-0.5 font-mono text-xs">{volume} L</span>
                  </div>
                  <Slider
                    value={[volume]}
                    min={VOLUME_MIN}
                    max={VOLUME_MAX}
                    step={0.5}
                    aria-label={t("eq.slider.volume")}
                    onValueChange={onVolumeSlider}
                  />
                </div>

                <div className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      <Gauge className="h-4 w-4 text-sky-400" />
                      {t("eq.controls.pressure")}
                    </span>
                    <span className="shrink-0 rounded-md bg-card/80 px-2 py-0.5 font-mono text-xs">
                      ≈ {Math.round(pressure)} atm
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">{t("eq.controls.pressureNote")}</p>
                </div>

                <button
                  onClick={resetExperiment}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-border/60 bg-card/50 text-sm font-semibold text-muted-foreground transition-colors hover:bg-card/80"
                >
                  <RotateCcw className="h-4 w-4" />
                  {t("eq.controls.reset")}
                </button>
              </div>
            </section>

            <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5 lg:col-span-2">
              <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">
                <TrendingUp className="h-4 w-4 text-emerald-400" />
                {t("eq.chart.title")}
              </h2>
              <div className="mt-3 h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={sim} margin={{ top: 6, right: 8, bottom: 0, left: -8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis
                      dataKey="t"
                      type="number"
                      domain={[0, tEnd]}
                      tickCount={5}
                      tickFormatter={fmtTime}
                      tick={{ fontSize: 10, fill: "#94a3b8" }}
                      stroke="#475569"
                    />
                    <YAxis
                      domain={yDomain}
                      tickFormatter={(v: number) => fmtFixed(v, 2)}
                      tick={{ fontSize: 10, fill: "#94a3b8" }}
                      stroke="#475569"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 12,
                        fontSize: 12,
                      }}
                      labelStyle={{ color: "hsl(var(--muted-foreground))" }}
                      labelFormatter={(tv: number) => `t = ${fmtTime(Number(tv))}`}
                      formatter={(value) => fmtFixed(Number(value), 3)}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    {SPECIES.map((sp) => (
                      <Line
                        key={sp.key}
                        type="monotone"
                        dataKey={sp.key}
                        name={sp.formula}
                        stroke={sp.color}
                        strokeWidth={2.5}
                        dot={false}
                        isAnimationActive={false}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-1 text-center text-[11px] text-muted-foreground">{t("eq.chart.x")} →</p>
              <p className="mt-1 text-[11px] text-muted-foreground">{t("eq.chart.zoomNote")}</p>
            </section>
          </div>

          {/* Stress buttons + Q/K indicator */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
              <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">
                <Zap className="h-4 w-4 text-amber-400" />
                {t("eq.stress.title")}
              </h2>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {stressButtons.map((b) => (
                  <button
                    key={b.label}
                    onClick={b.onClick}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-border/60 bg-background/40 px-2 text-xs font-semibold transition-colors hover:border-primary/60 hover:bg-primary/10 hover:text-primary"
                  >
                    <b.icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{b.label}</span>
                  </button>
                ))}
              </div>

              <div className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <Zap className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                {t("eq.xp.note", { count: xpCount })}
              </div>

              {bannerInfo ? (
                <motion.div
                  key={`banner-${bannerCtx?.key}-${bannerCtx?.seq ?? 0}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className={cn(
                    "mt-3 flex items-start gap-3 rounded-xl border p-3",
                    TONE_STYLES[bannerInfo.tone].box
                  )}
                >
                  <BannerIcon className={cn("mt-0.5 h-4 w-4 shrink-0", TONE_STYLES[bannerInfo.tone].icon)} />
                  <p className="text-sm">{bannerInfo.text}</p>
                </motion.div>
              ) : (
                <div className="mt-3 flex items-start gap-3 rounded-xl border border-border/60 bg-card/40 p-3">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                  <p className="text-sm text-muted-foreground">{t("eq.stress.hint")}</p>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
              <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">
                <Scale className="h-4 w-4 text-sky-400" />
                {t("eq.qk.title")}
              </h2>

              <div className="mt-3 flex items-center justify-between text-[11px] font-semibold">
                <span className="text-sky-400">{t("eq.qk.zoneFwd")}</span>
                <span className="text-rose-400">{t("eq.qk.zoneRev")}</span>
              </div>

              {/* log₁₀(Q/Kc) indicator bar: −3 (strong forward) … +3 (strong reverse) */}
              <svg viewBox="0 0 320 64" className="mt-1 w-full" aria-hidden="true">
                <defs>
                  <linearGradient id="eqQkGradient" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#38bdf8" />
                    <stop offset="50%" stopColor="#475569" />
                    <stop offset="100%" stopColor="#fb7185" />
                  </linearGradient>
                </defs>
                <rect x="8" y="30" width="304" height="12" rx="6" fill="url(#eqQkGradient)" opacity="0.85" />
                {[0, 1, 2, 3, 4, 5, 6].map((i) => {
                  const x = 8 + (304 * i) / 6;
                  return (
                    <g key={i}>
                      <line x1={x} y1="44" x2={x} y2="50" stroke="#64748b" strokeWidth="1" />
                      <text x={x} y="61" textAnchor="middle" fontSize="9" fill="#94a3b8">
                        {i - 3}
                      </text>
                    </g>
                  );
                })}
                <polygon
                  points={`${needleX - 6},18 ${needleX + 6},18 ${needleX},30`}
                  fill={needleColor}
                  stroke="#0f172a"
                  strokeWidth="1"
                />
              </svg>

              <div className="mt-2 grid grid-cols-3 gap-2">
                <div className="rounded-lg border border-border/40 bg-background/30 p-2 text-center">
                  <div className="text-[10px] uppercase leading-tight tracking-wide text-muted-foreground">
                    {t("eq.qk.q")}
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold">{fmtSci(q0)}</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-background/30 p-2 text-center">
                  <div className="text-[10px] uppercase leading-tight tracking-wide text-muted-foreground">
                    {t("eq.qk.k", { t: temp })}
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold text-sky-300">{fmtSci(kc)}</div>
                </div>
                <div className="rounded-lg border border-border/40 bg-background/30 p-2 text-center">
                  <div className="text-[10px] uppercase leading-tight tracking-wide text-muted-foreground">
                    log₁₀(Q/Kc)
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold">{logQKStr}</div>
                </div>
              </div>

              <p className="mt-3 text-sm text-muted-foreground">
                {direction === "fwd"
                  ? t("eq.qk.dirFwd")
                  : direction === "rev"
                    ? t("eq.qk.dirRev")
                    : t("eq.qk.dirEq")}
              </p>

              <div className="mt-3">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold",
                    status.cls
                  )}
                >
                  <status.icon className="h-3.5 w-3.5" />
                  {t(status.key)}
                </span>
              </div>
            </section>
          </div>

          {/* Equilibrium readout table */}
          <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">
                <FlaskConical className="h-4 w-4 text-emerald-400" />
                {t("eq.table.title")}
              </h2>
              <span className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 font-mono text-xs font-bold text-sky-300">
                {t("eq.table.kc", { t: temp, kc: fmtSci(kc) })}
              </span>
            </div>
            <div className="mt-3 overflow-hidden rounded-xl border border-border/40">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-background/40 text-[11px] uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-semibold">{t("eq.table.species")}</th>
                    <th className="px-2 py-2 text-right font-semibold">{t("eq.table.start")}</th>
                    <th className="px-2 py-2 text-right font-semibold">{t("eq.table.change")}</th>
                    <th className="px-3 py-2 text-right font-semibold">{t("eq.table.eq")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40 font-mono">
                  {SPECIES.map((sp) => {
                    const start = conc[sp.key];
                    const change = STOICH[sp.key] * xiEq;
                    return (
                      <tr key={sp.key}>
                        <td className="px-3 py-2">
                          <span className="flex items-center gap-2">
                            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: sp.color }} />
                            <span className="font-bold">{sp.formula}</span>
                            <span className="hidden font-sans text-muted-foreground sm:inline">
                              {t(`eq.species.${sp.key}`)}
                            </span>
                          </span>
                        </td>
                        <td className="px-2 py-2 text-right">{fmtFixed(start)}</td>
                        <td className="px-2 py-2 text-right text-muted-foreground">{fmtSigned(change)}</td>
                        <td className="px-3 py-2 text-right font-bold text-emerald-300">
                          {fmtFixed(eqConc[sp.key])}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[11px] text-muted-foreground">{t("eq.table.note")}</p>
          </section>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Le Chatelier principle */}
          <section className="rounded-2xl border border-sky-500/40 bg-sky-500/5 p-4 backdrop-blur sm:p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500/20 to-emerald-500/10 ring-1 ring-sky-400/40">
                <Scale className="h-5 w-5 text-sky-300" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-extrabold">{t("eq.learn.principleTitle")}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{t("eq.learn.principle")}</p>
              </div>
            </div>
          </section>

          {/* Effect cards */}
          <div className="grid gap-4 sm:grid-cols-2">
            {EFFECT_CARDS.map((card) => (
              <div key={card.titleKey} className={cn("rounded-2xl border p-4 backdrop-blur sm:p-5", card.cls)}>
                <div className="flex items-center gap-2">
                  <card.icon className="h-5 w-5 shrink-0" />
                  <h3 className="text-sm font-extrabold">{t(card.titleKey)}</h3>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{t(card.bodyKey)}</p>
              </div>
            ))}
          </div>

          {/* Worked examples */}
          <section>
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">
              <GraduationCap className="h-4 w-4 text-emerald-400" />
              {t("eq.learn.examplesTitle")}
            </h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              {EXAMPLE_CARDS.map((ex) => (
                <div key={ex.titleKey} className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 backdrop-blur sm:p-5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/10 font-mono text-xs font-bold text-emerald-300">
                      {ex.n}
                    </span>
                    <h3 className="text-sm font-extrabold">{t(ex.titleKey)}</h3>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{t(ex.bodyKey)}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
