"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Thermometer, Timer, TrendingUp, Zap } from "lucide-react";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { cn } from "@/lib/utils";

// ─── Chemistry constants & helpers ──────────────────────────────────────────

type Order = 0 | 1 | 2;

const GAS_R = 8.314; // J·mol⁻¹·K⁻¹
const PRE_EXP = 1e9; // normalised pre-exponential factor A, s⁻¹
const LN_2 = Math.LN2;
const XP_PER_CORRECT = 15;
const QUIZ_PER_ROUND = 5;

function kUnit(order: number): string {
  switch (order) {
    case 0: return "M·s⁻¹";
    case 1: return "s⁻¹";
    case 2: return "M⁻¹·s⁻¹";
    case 3: return "M⁻²·s⁻¹";
    case 4: return "M⁻³·s⁻¹";
    default: return "M⁻⁴·s⁻¹";
  }
}

/** Analytic integrated rate laws: 0th → [A]₀−kt, 1st → [A]₀e^(−kt), 2nd → [A]₀/(1+[A]₀kt). */
function concAt(order: Order, a0: number, k: number, t: number): number {
  if (order === 0) return Math.max(0, a0 - k * t);
  if (order === 1) return a0 * Math.exp(-k * t);
  return a0 / (1 + a0 * k * t);
}

/** t½: 0th → [A]₀/2k, 1st → ln2/k, 2nd → 1/(k·[A]₀). */
function halfLife(order: Order, a0: number, k: number): number {
  if (order === 0) return a0 / (2 * k);
  if (order === 1) return LN_2 / k;
  return 1 / (k * a0);
}

/** Time to 90% completion, i.e. [A] = 0.1·[A]₀. */
function t90(order: Order, a0: number, k: number): number {
  if (order === 0) return (0.9 * a0) / k;
  if (order === 1) return Math.log(10) / k;
  return 9 / (k * a0);
}

/** n-th successive half-life (n = 1, 2, 3 …). */
function nthHalf(order: Order, a0: number, k: number, n: number): number {
  if (order === 0) return a0 / (Math.pow(2, n) * k);
  if (order === 1) return LN_2 / k;
  return Math.pow(2, n - 1) / (k * a0);
}

/** Arrhenius equation with normalised A = 1e9 s⁻¹: k = A·e^(−Ea/RT). */
function arrheniusK(eaKJ: number, tempK: number): number {
  return PRE_EXP * Math.exp(-(eaKJ * 1000) / (GAS_R * tempK));
}

/** k(T+10)/k(T) — the classic "10 °C rise" factor. */
function tenDegreeRatio(eaKJ: number, tempK: number): number {
  return Math.exp(((eaKJ * 1000) / GAS_R) * (1 / tempK - 1 / (tempK + 10)));
}

const HALF_FORMULAS: Record<Order, string> = {
  0: "t½ = [A]₀ / 2k",
  1: "t½ = ln 2 / k",
  2: "t½ = 1 / (k·[A]₀)",
};

// ─── Number formatting ──────────────────────────────────────────────────────

const SUP_CHARS: Record<string, string> = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
  "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻",
};

function toSuper(n: number): string {
  return String(n)
    .split("")
    .map((c) => SUP_CHARS[c] ?? c)
    .join("");
}

function fmtSci(v: number): string {
  if (v === 0) return "0";
  const e = Math.floor(Math.log10(Math.abs(v)));
  const m = v / Math.pow(10, e);
  return `${m.toFixed(2)} × 10${toSuper(e)}`;
}

function fmtVal(v: number): string {
  const a = Math.abs(v);
  if (a !== 0 && (a < 0.01 || a >= 10000)) return fmtSci(v);
  return String(parseFloat(v.toPrecision(3)));
}

function fmtTick(t: number, max: number): string {
  const dec = max < 1 ? 2 : max < 10 ? 1 : 0;
  return t.toFixed(dec);
}

// ─── Quiz model (generated in effects/handlers only — hydration-safe) ───────

interface RateRow {
  cA: number;
  cB: number;
  rate: number;
}

interface QuizOption {
  order: number;
  k: number;
}

interface QuizQuestion {
  rows: RateRow[];
  cA0: number;
  cB0: number;
  rate1: number;
  xA: number;
  xB: number;
  orderA: number;
  orderB: number;
  total: number;
  k: number;
  options: QuizOption[];
  correctIndex: number;
}

function kPool(total: number): number[] {
  switch (Math.min(total, 4)) {
    case 0: return [0.002, 0.003, 0.004, 0.005];
    case 1: return [0.02, 0.03, 0.05, 0.08];
    case 2: return [0.1, 0.2, 0.4, 0.5];
    case 3: return [0.5, 1, 2, 4];
    default: return [2, 4, 5, 10];
  }
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)] as T;
}

function shuffle<T>(arr: readonly T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = out[i] as T;
    out[i] = out[j] as T;
    out[j] = tmp;
  }
  return out;
}

/**
 * Builds one initial-rates problem: rate = k[A]^a[B]^b, three experiments where
 * [A] and [B] are multiplied by clean factors so orders come out as integers.
 */
function makeQuestion(): QuizQuestion {
  let orderA = pick([0, 1, 2] as const);
  const orderB = pick([0, 1, 2] as const);
  if (orderA === 0 && orderB === 0) orderA = 1;
  const xA = pick([2, 3] as const);
  const xB = pick([2, 3] as const);
  const cA0 = pick([0.1, 0.2] as const);
  const cB0 = pick([0.1, 0.2] as const);
  const total = orderA + orderB;
  const k = pick(kPool(total));
  const rateOf = (a: number, b: number) => k * Math.pow(a, orderA) * Math.pow(b, orderB);

  const rows: RateRow[] = [
    { cA: cA0, cB: cB0, rate: rateOf(cA0, cB0) },
    { cA: cA0 * xA, cB: cB0, rate: rateOf(cA0 * xA, cB0) },
    { cA: cA0, cB: cB0 * xB, rate: rateOf(cA0, cB0 * xB) },
  ];

  // Distractors: off-by-one orders and doubled/halved rate constants.
  const sig = (o: number, kk: number) => `${o}|${kk}`;
  const pool = shuffle<QuizOption>([
    { order: total + 1, k },
    ...(total > 0 ? [{ order: total - 1, k }] : []),
    { order: total, k: k * 2 },
    { order: total, k: k / 2 },
    ...(total > 0 ? [{ order: total - 1, k: k * 2 }] : []),
    { order: total + 1, k: k / 2 },
  ]);
  const seen = new Set<string>([sig(total, k)]);
  const distractors: QuizOption[] = [];
  for (const opt of pool) {
    const s = sig(opt.order, opt.k);
    if (!seen.has(s)) {
      seen.add(s);
      distractors.push(opt);
    }
    if (distractors.length === 3) break;
  }
  let mult = 10;
  while (distractors.length < 3) {
    const opt: QuizOption = { order: total + 1, k: k * mult };
    if (!seen.has(sig(opt.order, opt.k))) {
      seen.add(sig(opt.order, opt.k));
      distractors.push(opt);
    }
    mult *= 10;
  }
  const options = shuffle<QuizOption>([...distractors, { order: total, k }]);
  return {
    rows,
    cA0,
    cB0,
    rate1: rows[0].rate,
    xA,
    xB,
    orderA,
    orderB,
    total,
    k,
    options,
    correctIndex: options.findIndex((o) => o.order === total && o.k === k),
  };
}

// ─── Small presentational helpers ───────────────────────────────────────────

interface SliderBlockProps {
  label: string;
  symbol?: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  minLabel: string;
  maxLabel: string;
  accent: string;
  onChange: (v: number) => void;
}

function SliderBlock({
  label,
  symbol,
  value,
  display,
  min,
  max,
  step,
  minLabel,
  maxLabel,
  accent,
  onChange,
}: SliderBlockProps) {
  return (
    <div className="rounded-xl border border-border/40 bg-background/30 p-3">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <label className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
          {label}
          {symbol ? <span className="ml-1 font-mono normal-case text-foreground">{symbol}</span> : null}
        </label>
        <span className="font-mono text-sm font-bold" style={{ color: accent }}>{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 h-11 w-full cursor-pointer"
        style={{ accentColor: accent }}
      />
      <div className="flex justify-between font-mono text-[10px] text-muted-foreground">
        <span>{minLabel}</span>
        <span>{maxLabel}</span>
      </div>
    </div>
  );
}

interface RealCardProps {
  tag: string;
  tagClass: string;
  title: string;
  desc: string;
  icon: ReactNode;
  tileClass: string;
}

function RealCard({ tag, tagClass, title, desc, icon, tileClass }: RealCardProps) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur">
      <div className="flex items-center justify-between gap-2">
        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ring-1", tileClass)}>
          {icon}
        </div>
        <span className={cn("rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide", tagClass)}>
          {tag}
        </span>
      </div>
      <h3 className="mt-2 text-sm font-bold">{title}</h3>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{desc}</p>
    </div>
  );
}

// ─── Main component ─────────────────────────────────────────────────────────

export function KineticsSimulator() {
  const { t } = useI18n();
  const { addXp } = useGame();

  // Concentration–time simulator
  const [order, setOrder] = useState<Order>(1);
  const [a0, setA0] = useState(1);
  const [k, setK] = useState(0.3);

  // Arrhenius
  const [ea, setEa] = useState(50);
  const [temp, setTemp] = useState(298);

  // Quiz — questions are generated inside useEffect only (no Math.random during render)
  const [round, setRound] = useState(0);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [selected, setSelected] = useState<(number | null)[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    setTimeout(() => {
      setQuestions(Array.from({ length: QUIZ_PER_ROUND }, () => makeQuestion()));
      setSelected(Array.from({ length: QUIZ_PER_ROUND }, () => null as number | null));
      setQIndex(0);
      setScore(0);
      setFinished(false);
    }, 0);
  }, [round]);

  // Chart geometry ([A] vs t), recomputed analytically for the current inputs
  const chart = useMemo(() => {
    const W = 560;
    const H = 320;
    const PL = 50;
    const PR = 14;
    const PT = 26;
    const PB = 42;
    const IW = W - PL - PR;
    const IH = H - PT - PB;
    const tH = halfLife(order, a0, k);
    const xMax = tH * 3.2;
    const x = (tt: number) => PL + (tt / xMax) * IW;
    const y = (aa: number) => PT + (1 - aa / a0) * IH;
    const N = 160;
    const pts: string[] = [];
    for (let i = 0; i <= N; i++) {
      const tt = (i / N) * xMax;
      pts.push(`${x(tt).toFixed(1)},${y(concAt(order, a0, k, tt)).toFixed(1)}`);
    }
    const line = `M ${pts.join(" L ")}`;
    const area = `M ${x(0).toFixed(1)},${y(0).toFixed(1)} L ${pts.join(" L ")} Z`;
    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => {
      const aa = f * a0;
      return { value: aa, yy: y(aa), label: aa.toFixed(2) };
    });
    const xTicks = [0, 1, 2, 3, 4, 5].map((i) => {
      const tt = (i / 5) * xMax;
      return { xx: x(tt), label: fmtTick(tt, xMax) };
    });
    const markers = [
      { tt: tH, color: "#f59e0b", label: "t½" },
      { tt: 2 * tH, color: "#a78bfa", label: "2×t½" },
      { tt: 3 * tH, color: "#fb7185", label: "3×t½" },
    ];
    return { W, H, PL, PR, PT, PB, IW, IH, line, area, yTicks, xTicks, markers, x };
  }, [order, a0, k]);

  // Arrhenius plot geometry (ln k vs 1/T — straight line, slope −Ea/R)
  const plot = useMemo(() => {
    const W = 560;
    const H = 250;
    const PL = 52;
    const PR = 16;
    const PT = 22;
    const PB = 40;
    const IW = W - PL - PR;
    const IH = H - PT - PB;
    const lnk = (tt: number) => Math.log(PRE_EXP) - (ea * 1000) / (GAS_R * tt);
    const invTLo = 1 / 400;
    const invTHi = 1 / 250;
    const yTop = lnk(400);
    const yBot = lnk(250);
    const px = (iv: number) => PL + ((iv - invTLo) / (invTHi - invTLo)) * IW;
    const py = (v: number) => PT + ((yTop - v) / (yTop - yBot)) * IH;
    const line = `M ${px(invTLo).toFixed(1)},${py(yTop).toFixed(1)} L ${px(invTHi).toFixed(1)},${py(yBot).toFixed(1)}`;
    const xTicks = [250, 300, 350, 400].map((tt) => ({
      xx: px(1 / tt),
      label: (1 / tt).toFixed(4),
    }));
    const yTicks = [0, 1, 2, 3].map((i) => {
      const v = yBot + ((yTop - yBot) * i) / 3;
      return { yy: py(v), label: v.toFixed(1) };
    });
    return { W, H, PL, PR, PT, PB, IW, IH, line, xTicks, yTicks, ptX: px(1 / temp), ptY: py(lnk(temp)) };
  }, [ea, temp]);

  const tHalf = halfLife(order, a0, k);
  const t90v = t90(order, a0, k);
  const kT = arrheniusK(ea, temp);
  const k298 = arrheniusK(ea, 298);
  const ratio298 = kT / k298;
  const ratio10 = tenDegreeRatio(ea, temp);

  const current = questions[qIndex];

  function handleSelect(optIdx: number) {
    const q = questions[qIndex];
    if (!q || selected[qIndex] !== null) return;
    const next = [...selected];
    next[qIndex] = optIdx;
    setSelected(next);
    if (optIdx === q.correctIndex) {
      setScore((s) => s + 1);
      addXp(XP_PER_CORRECT);
      toast.success(t("kin.quiz.correct"), {
        description: t("kin.quiz.xpToast", { xp: XP_PER_CORRECT }),
      });
    }
  }

  const orderName = (o: Order) =>
    o === 0 ? t("kin.sim.order0") : o === 1 ? t("kin.sim.order1") : t("kin.sim.order2");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-amber-500/10 ring-1 ring-cyan-400/40">
          <Timer className="h-6 w-6 text-cyan-300" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight">{t("module.kinetics.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("module.kinetics.desc")}</p>
        </div>
      </div>

      {/* ── Concentration–time simulator ─────────────────────────────────── */}
      <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 shrink-0 text-cyan-300" />
          <div className="min-w-0">
            <h2 className="text-lg font-bold">{t("kin.sim.title")}</h2>
            <p className="text-xs text-muted-foreground">{t("kin.sim.desc")}</p>
          </div>
        </div>

        {/* Order selector */}
        <div className="mt-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("kin.sim.order")}</p>
          <div className="flex flex-wrap gap-2">
            {([0, 1, 2] as Order[]).map((o) => (
              <button
                key={o}
                onClick={() => setOrder(o)}
                className={cn(
                  "min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors",
                  order === o
                    ? "border-primary bg-primary/15 text-primary"
                    : "border-border/60 bg-card/50 text-muted-foreground hover:bg-card/70"
                )}
              >
                {orderName(o)}
              </button>
            ))}
          </div>
        </div>

        {/* Sliders */}
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <SliderBlock
            label={t("kin.sim.initialConc")}
            symbol="[A]₀"
            value={a0}
            display={`${a0.toFixed(2)} M`}
            min={0.1}
            max={2}
            step={0.05}
            minLabel="0.10"
            maxLabel="2.00"
            accent="#22d3ee"
            onChange={setA0}
          />
          <SliderBlock
            label={t("kin.sim.rateConst")}
            symbol="k"
            value={k}
            display={`${k.toFixed(2)} ${kUnit(order)}`}
            min={0.01}
            max={1}
            step={0.01}
            minLabel="0.01"
            maxLabel="1.00"
            accent="#f59e0b"
            onChange={setK}
          />
        </div>

        {/* Integrated rate law + half-life formula */}
        <div className="mt-4 rounded-xl border border-border/60 bg-slate-950 p-4 font-mono text-sm text-muted-foreground">
          <div className="font-sans text-[10px] font-bold uppercase tracking-wide">{t("kin.sim.integrated")}</div>
          {order === 0 && (
            <>
              <div className="mt-1 text-cyan-300">[A] = [A]₀ − k·t · t_end = [A]₀/k = {fmtVal(a0 / k)} s</div>
              <div className="mt-0.5 text-amber-300">{HALF_FORMULAS[0]}</div>
            </>
          )}
          {order === 1 && (
            <>
              <div className="mt-1 text-cyan-300">[A] = [A]₀ · e^(−k·t)</div>
              <div className="mt-0.5 text-amber-300">{HALF_FORMULAS[1]} = {fmtVal(LN_2 / k)} s</div>
            </>
          )}
          {order === 2 && (
            <>
              <div className="mt-1 text-cyan-300">[A] = [A]₀ / (1 + [A]₀·k·t)</div>
              <div className="mt-0.5 text-amber-300">{HALF_FORMULAS[2]}</div>
            </>
          )}
        </div>

        {/* [A] vs t chart */}
        <div className="mt-4 overflow-hidden rounded-xl border border-border/40 bg-slate-950 p-2">
          <svg viewBox={`0 0 ${chart.W} ${chart.H}`} className="h-auto w-full" role="img" aria-label={t("kin.sim.chartA11y")}>
            <defs>
              <linearGradient id="kinArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
              </linearGradient>
            </defs>
            {chart.yTicks.map((yt) => (
              <g key={`y-${yt.label}`}>
                <line
                  x1={chart.PL}
                  x2={chart.W - chart.PR}
                  y1={yt.yy}
                  y2={yt.yy}
                  stroke="#334155"
                  strokeOpacity="0.5"
                  strokeDasharray={yt.value === 0 ? undefined : "3 4"}
                />
                <text x={chart.PL - 6} y={yt.yy + 3} textAnchor="end" fontSize="10" fill="#94a3b8">{yt.label}</text>
              </g>
            ))}
            {chart.xTicks.map((xt, i) => (
              <g key={`x-${i}`}>
                <line x1={xt.xx} x2={xt.xx} y1={chart.PT} y2={chart.PT + chart.IH} stroke="#1e293b" strokeOpacity="0.8" />
                <text x={xt.xx} y={chart.H - chart.PB + 16} textAnchor="middle" fontSize="10" fill="#94a3b8">{xt.label}</text>
              </g>
            ))}
            <line x1={chart.PL} x2={chart.PL} y1={chart.PT} y2={chart.PT + chart.IH} stroke="#475569" />
            <line x1={chart.PL} x2={chart.W - chart.PR} y1={chart.PT + chart.IH} y2={chart.PT + chart.IH} stroke="#475569" />
            <path d={chart.area} fill="url(#kinArea)" />
            <path d={chart.line} fill="none" stroke="#22d3ee" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            {chart.markers.map((m) => (
              <g key={m.label}>
                <line
                  x1={chart.x(m.tt)}
                  x2={chart.x(m.tt)}
                  y1={chart.PT}
                  y2={chart.PT + chart.IH}
                  stroke={m.color}
                  strokeOpacity="0.9"
                  strokeDasharray="5 4"
                />
                <text x={chart.x(m.tt)} y={chart.PT - 8} textAnchor="middle" fontSize="11" fill={m.color}>{m.label}</text>
              </g>
            ))}
            <text x={chart.PL} y={12} fontSize="11" fill="#94a3b8">[A] (M)</text>
            <text x={chart.W - chart.PR} y={chart.H - 6} textAnchor="end" fontSize="11" fill="#94a3b8">t (s)</text>
          </svg>
        </div>

        {/* Legend */}
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-6 rounded-full bg-cyan-400" />
            <span className="font-mono">[A] vs t</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0 w-6 border-t-2 border-dashed border-amber-500" />
            <span className="font-mono">t½</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0 w-6 border-t-2 border-dashed border-violet-400" />
            <span className="font-mono">2×t½</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0 w-6 border-t-2 border-dashed border-rose-400" />
            <span className="font-mono">3×t½</span>
          </span>
        </div>

        {/* Summary readout */}
        <div className="mt-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("kin.sim.summary")}</p>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-xl border border-border/40 bg-background/30 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{t("kin.sim.summaryOrder")}</p>
              <p className="mt-1 font-mono text-lg font-bold text-cyan-300">{order}</p>
              <p className="text-xs text-muted-foreground">{orderName(order)}</p>
            </div>
            <div className="rounded-xl border border-border/40 bg-background/30 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{t("kin.sim.rateConst")}</p>
              <p className="mt-1 font-mono text-lg font-bold text-amber-300">{fmtVal(k)}</p>
              <p className="text-xs text-muted-foreground">{kUnit(order)}</p>
            </div>
            <div className="rounded-xl border border-border/40 bg-background/30 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{t("kin.sim.summaryHalf")}</p>
              <p className="mt-1 font-mono text-lg font-bold text-violet-300">{fmtVal(tHalf)} s</p>
              <p className="text-xs text-muted-foreground">{t("kin.half.halving2")} → {fmtVal(nthHalf(order, a0, k, 2))} s</p>
            </div>
            <div className="rounded-xl border border-border/40 bg-background/30 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{t("kin.sim.summaryT90")}</p>
              <p className="mt-1 font-mono text-lg font-bold text-rose-300">{fmtVal(t90v)} s</p>
              <p className="text-xs text-muted-foreground">[A] = 0.1·[A]₀</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Half-life explorer ───────────────────────────────────────────── */}
      <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
        <div className="flex items-center gap-2">
          <Timer className="h-5 w-5 shrink-0 text-amber-300" />
          <div className="min-w-0">
            <h2 className="text-lg font-bold">{t("kin.half.title")}</h2>
            <p className="text-xs text-muted-foreground">{t("kin.half.desc")}</p>
          </div>
        </div>

        <div className="mt-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("kin.half.colOrder")}</TableHead>
                <TableHead>{t("kin.half.colFormula")}</TableHead>
                <TableHead>{t("kin.half.colBehaviour")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {([0, 1, 2] as Order[]).map((o) => (
                <TableRow key={o} className={cn(order === o && "bg-primary/5")}>
                  <TableCell className="font-semibold">{orderName(o)}</TableCell>
                  <TableCell><span className="font-mono text-xs text-amber-300">{HALF_FORMULAS[o]}</span></TableCell>
                  <TableCell className="max-w-[240px] whitespace-normal text-xs text-muted-foreground">
                    {t(`kin.half.behaviour${o}`)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Successive half-lives with the current settings */}
        <p className="mt-4 text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("kin.half.successive")}</p>
        <div className="mt-2 grid gap-3 sm:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                {n === 1 ? t("kin.half.halving1") : n === 2 ? t("kin.half.halving2") : t("kin.half.halving3")}
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-amber-300">{fmtVal(nthHalf(order, a0, k, n))} s</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Temperature effect (Arrhenius) ───────────────────────────────── */}
      <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
        <div className="flex items-center gap-2">
          <Thermometer className="h-5 w-5 shrink-0 text-rose-300" />
          <div className="min-w-0">
            <h2 className="text-lg font-bold">{t("kin.arr.title")}</h2>
            <p className="text-xs text-muted-foreground">{t("kin.arr.desc")}</p>
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <SliderBlock
            label={t("kin.arr.ea")}
            symbol="Ea"
            value={ea}
            display={`${ea} kJ·mol⁻¹`}
            min={20}
            max={100}
            step={1}
            minLabel="20"
            maxLabel="100"
            accent="#fb7185"
            onChange={setEa}
          />
          <SliderBlock
            label={t("kin.arr.temp")}
            symbol="T"
            value={temp}
            display={`${temp} K`}
            min={250}
            max={400}
            step={1}
            minLabel="250"
            maxLabel="400"
            accent="#a78bfa"
            onChange={setTemp}
          />
        </div>

        {/* Readouts */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{t("kin.arr.kAtT")}</p>
            <p className="mt-1 font-mono text-lg font-bold text-rose-300">{fmtSci(kT)}</p>
            <p className="text-xs text-muted-foreground">s⁻¹ · T = {temp} K</p>
          </div>
          <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{t("kin.arr.k298")}</p>
            <p className="mt-1 font-mono text-lg font-bold text-cyan-300">{fmtSci(k298)}</p>
            <p className="text-xs text-muted-foreground">s⁻¹ · T = 298 K</p>
          </div>
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{t("kin.arr.ratio")}</p>
            <p className="mt-1 font-mono text-lg font-bold text-amber-300">×{fmtVal(ratio298)}</p>
            <p className="text-xs text-muted-foreground">e^(−Ea/R·(1/T − 1/298))</p>
          </div>
        </div>

        {/* Rule of thumb */}
        <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
          <h3 className="text-sm font-bold text-amber-300">{t("kin.arr.ruleTitle")}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("kin.arr.ruleBody", { t1: temp, t2: temp + 10, ratio: fmtVal(ratio10) })}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{t("kin.arr.ruleNote")}</p>
        </div>

        {/* Arrhenius plot */}
        <div className="mt-4">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("kin.arr.plotTitle")}</p>
          <div className="mt-2 overflow-hidden rounded-xl border border-border/40 bg-slate-950 p-2">
            <svg viewBox={`0 0 ${plot.W} ${plot.H}`} className="h-auto w-full" role="img" aria-label={t("kin.arr.plotTitle")}>
              {plot.yTicks.map((yt, i) => (
                <g key={`pl-y-${i}`}>
                  <line x1={plot.PL} x2={plot.W - plot.PR} y1={yt.yy} y2={yt.yy} stroke="#334155" strokeOpacity="0.5" strokeDasharray="3 4" />
                  <text x={plot.PL - 6} y={yt.yy + 3} textAnchor="end" fontSize="10" fill="#94a3b8">{yt.label}</text>
                </g>
              ))}
              {plot.xTicks.map((xt, i) => (
                <g key={`pl-x-${i}`}>
                  <line x1={xt.xx} x2={xt.xx} y1={plot.PT} y2={plot.PT + plot.IH} stroke="#1e293b" strokeOpacity="0.8" />
                  <text x={xt.xx} y={plot.H - plot.PB + 16} textAnchor="middle" fontSize="10" fill="#94a3b8">{xt.label}</text>
                </g>
              ))}
              <line x1={plot.PL} x2={plot.PL} y1={plot.PT} y2={plot.PT + plot.IH} stroke="#475569" />
              <line x1={plot.PL} x2={plot.W - plot.PR} y1={plot.PT + plot.IH} y2={plot.PT + plot.IH} stroke="#475569" />
              <path d={plot.line} fill="none" stroke="#22d3ee" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx={plot.ptX} cy={plot.ptY} r="5" fill="#f59e0b" stroke="#fde68a" strokeWidth="1.5" />
              <text
                x={temp > 325 ? plot.ptX - 10 : plot.ptX + 10}
                y={plot.ptY - 8}
                textAnchor={temp > 325 ? "end" : "start"}
                fontSize="11"
                fill="#fbbf24"
              >
                {t("kin.arr.youAreHere")} · {temp} K
              </text>
              <text x={plot.PL} y={12} fontSize="11" fill="#94a3b8">ln k</text>
              <text x={plot.W - plot.PR} y={plot.H - 6} textAnchor="end" fontSize="11" fill="#94a3b8">1/T (K⁻¹)</text>
            </svg>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>{t("kin.arr.plotDesc")}</span>
            <span className="font-mono text-amber-300">slope −Ea/R = −{(ea * 1000 / GAS_R).toFixed(0)} K</span>
          </div>
        </div>
      </section>

      {/* ── Rate-law practice quiz ───────────────────────────────────────── */}
      <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 shrink-0 text-amber-300" />
            <div className="min-w-0">
              <h2 className="text-lg font-bold">{t("kin.quiz.title")}</h2>
              <p className="text-xs text-muted-foreground">{t("kin.quiz.desc")}</p>
            </div>
          </div>
          {questions.length > 0 && !finished && (
            <span className="rounded-full border border-border/60 bg-card/50 px-3 py-1 text-xs font-semibold text-muted-foreground">
              {t("kin.quiz.questionN", { n: qIndex + 1, total: QUIZ_PER_ROUND })}
            </span>
          )}
        </div>

        {questions.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">{t("kin.quiz.loading")}</p>
        ) : finished ? (
          <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-6 text-center">
            <p className="text-xl font-extrabold text-emerald-300">{t("kin.quiz.finishTitle")}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("kin.quiz.scoreLine", { score, total: QUIZ_PER_ROUND, xp: score * XP_PER_CORRECT })}
            </p>
            <button
              onClick={() => setRound((r) => r + 1)}
              className="mt-4 min-h-11 rounded-full border border-primary bg-primary/15 px-6 text-sm font-bold text-primary transition-colors hover:bg-primary/25"
            >
              {t("kin.quiz.newRound")}
            </button>
          </div>
        ) : current ? (
          <div className="mt-4 space-y-4">
            {/* Progress dots */}
            <div className="flex items-center gap-1.5">
              {Array.from({ length: QUIZ_PER_ROUND }).map((_, i) => (
                <span
                  key={i}
                  className={cn(
                    "h-2 w-6 rounded-full transition-colors",
                    i === qIndex ? "bg-primary" : selected[i] !== null ? "bg-emerald-500/60" : "bg-muted"
                  )}
                />
              ))}
            </div>

            {/* Initial-rates data */}
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("kin.quiz.dataTitle")}</p>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("kin.quiz.colExp")}</TableHead>
                    <TableHead><span className="font-mono">[A]</span> (M)</TableHead>
                    <TableHead><span className="font-mono">[B]</span> (M)</TableHead>
                    <TableHead>
                      {t("kin.quiz.colRate")} <span className="font-mono text-[10px] text-muted-foreground">(M·s⁻¹)</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {current.rows.map((row, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-semibold">{i + 1}</TableCell>
                      <TableCell className="font-mono">{row.cA.toFixed(2)}</TableCell>
                      <TableCell className="font-mono">{row.cB.toFixed(2)}</TableCell>
                      <TableCell className="font-mono text-cyan-300">{fmtSci(row.rate)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <p className="text-sm font-medium">{t("kin.quiz.prompt")}</p>

            {/* Options */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {current.options.map((opt, i) => {
                const picked = selected[qIndex] === i;
                const isCorrect = i === current.correctIndex;
                const answered = selected[qIndex] !== null;
                return (
                  <button
                    key={i}
                    onClick={() => handleSelect(i)}
                    disabled={answered}
                    className={cn(
                      "min-h-11 rounded-xl border px-4 py-2 text-left text-sm font-semibold transition-colors",
                      !answered && "border-border/60 bg-card/50 hover:border-primary/60 hover:bg-primary/10",
                      answered && isCorrect && "border-emerald-500/60 bg-emerald-500/10 text-emerald-300",
                      answered && picked && !isCorrect && "border-rose-500/60 bg-rose-500/10 text-rose-300",
                      answered && !picked && !isCorrect && "border-border/40 bg-card/30 text-muted-foreground/60"
                    )}
                  >
                    {t("kin.quiz.optLabel", { order: opt.order, k: fmtVal(opt.k), unit: kUnit(opt.order) })}
                  </button>
                );
              })}
            </div>

            {/* Instant feedback with worked reasoning */}
            {selected[qIndex] !== null && current.correctIndex >= 0 && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className={cn(
                  "rounded-xl border p-4",
                  selected[qIndex] === current.correctIndex
                    ? "border-emerald-500/40 bg-emerald-500/5"
                    : "border-rose-500/40 bg-rose-500/5"
                )}
              >
                <p
                  className={cn(
                    "text-sm font-bold",
                    selected[qIndex] === current.correctIndex ? "text-emerald-300" : "text-rose-300"
                  )}
                >
                  {selected[qIndex] === current.correctIndex ? t("kin.quiz.correct") : t("kin.quiz.wrong")}
                </p>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-muted-foreground">
                  <li>
                    • {t("kin.quiz.reasonA", {
                      e1: 1,
                      e2: 2,
                      xA: current.xA,
                      rf: Math.pow(current.xA, current.orderA),
                      order: current.orderA,
                    })}
                  </li>
                  <li>
                    • {t("kin.quiz.reasonB", {
                      e1: 1,
                      e3: 3,
                      xB: current.xB,
                      rf: Math.pow(current.xB, current.orderB),
                      order: current.orderB,
                    })}
                  </li>
                  <li>
                    • {t("kin.quiz.reasonC", {
                      a: current.orderA,
                      b: current.orderB,
                      total: current.total,
                      rate1: fmtSci(current.rate1),
                      cA: current.cA0.toFixed(2),
                      cB: current.cB0.toFixed(2),
                      k: fmtVal(current.k),
                      unit: kUnit(current.total),
                    })}
                  </li>
                </ul>
              </motion.div>
            )}

            {/* Next */}
            <div className="flex justify-end">
              <button
                onClick={() => (qIndex < QUIZ_PER_ROUND - 1 ? setQIndex((i) => i + 1) : setFinished(true))}
                disabled={selected[qIndex] === null}
                className="min-h-11 rounded-full border border-primary bg-primary/15 px-6 text-sm font-bold text-primary transition-colors enabled:hover:bg-primary/25 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {t("kin.quiz.next")}
              </button>
            </div>
          </div>
        ) : null}
      </section>

      {/* ── Real-world rates ─────────────────────────────────────────────── */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <TrendingUp className="h-5 w-5 text-cyan-300" />
          {t("kin.real.title")}
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <RealCard
            tag={t("kin.real.slowTag")}
            tagClass="border-slate-500/40 bg-slate-500/10 text-slate-300"
            title={t("kin.real.slowTitle")}
            desc={t("kin.real.slowDesc")}
            icon={<Timer className="h-5 w-5 text-slate-300" />}
            tileClass="from-slate-500/20 to-slate-700/10 ring-slate-400/40"
          />
          <RealCard
            tag={t("kin.real.modTag")}
            tagClass="border-amber-500/40 bg-amber-500/10 text-amber-300"
            title={t("kin.real.modTitle")}
            desc={t("kin.real.modDesc")}
            icon={<TrendingUp className="h-5 w-5 text-amber-300" />}
            tileClass="from-amber-500/20 to-orange-500/10 ring-amber-400/40"
          />
          <RealCard
            tag={t("kin.real.fastTag")}
            tagClass="border-rose-500/40 bg-rose-500/10 text-rose-300"
            title={t("kin.real.fastTitle")}
            desc={t("kin.real.fastDesc")}
            icon={<Zap className="h-5 w-5 text-rose-300" />}
            tileClass="from-rose-500/20 to-red-500/10 ring-rose-400/40"
          />
        </div>

        {/* Catalyst note */}
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 sm:p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 ring-1 ring-emerald-400/40">
            <Zap className="h-5 w-5 text-emerald-300" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-emerald-300">{t("kin.real.catTitle")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t("kin.real.catDesc")}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
