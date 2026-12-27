"use client";

import { useMemo, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";
import {
  Activity,
  Thermometer,
  Waves,
  Droplets,
  Info,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { ELEMENTS, type ChemElement } from "@/lib/chem/elements";
import { useI18n } from "@/components/providers/i18n-provider";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * Defensive accessor for fields that another agent may add to `elements.ts`
 * (meltingPoint / boilingPoint / density / electronConfig / oxidationStates /
 * crystalStructure / commonIsotope). They are OPTIONAL — at runtime they may
 * be undefined. We cast to a richer type and treat any missing value as null.
 */
type RichElement = ChemElement & {
  meltingPoint?: number | null;
  boilingPoint?: number | null;
  density?: number | null;
  electronConfig?: string | null;
  oxidationStates?: string | null;
  crystalStructure?: string | null;
  commonIsotope?: string | null;
};

type TrendKey = "en" | "mp" | "bp" | "density";

interface TrendDef {
  key: TrendKey;
  label: string;
  short: string;
  unit: string;
  icon: LucideIcon;
  explanation: string;
  color: string;
}

const TRENDS: TrendDef[] = [
  {
    key: "en",
    label: "Electronegativity",
    short: "EN",
    unit: "Pauling",
    icon: Activity,
    color: "#10b981",
    explanation:
      "Electronegativity measures how strongly an atom attracts the bonding electrons in a covalent bond. It generally increases across a period (left → right) because the nuclear charge rises while the shell stays the same, and decreases down a group because the valence electrons sit farther from the nucleus. Fluorine (3.98) is the most electronegative element; caesium and francium are the least. Noble gases are omitted because they rarely form covalent bonds.",
  },
  {
    key: "mp",
    label: "Melting Point",
    short: "MP",
    unit: "K",
    icon: Thermometer,
    color: "#f59e0b",
    explanation:
      "Melting point is the temperature at which a solid becomes a liquid. It peaks in the middle of each period for transition metals (strong metallic bonding with many delocalised d-electrons) — tungsten melts at a scorching 3695 K. Across the main-group elements it zig-zags: noble gases and halogens have very low melting points, while network-covalent solids like carbon (diamond) sit very high. Down most groups the melting point gently falls as the metallic bonds weaken.",
  },
  {
    key: "bp",
    label: "Boiling Point",
    short: "BP",
    unit: "K",
    icon: Waves,
    color: "#fb7185",
    explanation:
      "Boiling point tracks melting point closely but spreads over a wider range. Transition metals again dominate the high end (rhenium and tungsten boil above 5800 K) while the noble gases and hydrogen boil just a few kelvin above absolute zero. The gap between melting and boiling (the liquid range) reveals bonding character — small gaps hint at weak van-der-Waals solids, large gaps indicate strong metallic or covalent networks.",
  },
  {
    key: "density",
    label: "Density",
    short: "ρ",
    unit: "g/cm³",
    icon: Droplets,
    color: "#22d3ee",
    explanation:
      "Density is mass per unit volume. It generally rises across a period (atoms shrink as nuclear charge increases) and peaks among the heavy transition metals — osmium and iridium are the densest naturally occurring elements (~22.6 g/cm³). Density then drops sharply for the post-transition and halogen elements before recovering slowly down the next group. The alkali metals are the least dense solids; lithium would even float on water.",
  },
];

function getValue(e: ChemElement, trend: TrendKey): number | null {
  if (trend === "en") return e.electronegativity ?? null;
  const r = e as RichElement;
  if (trend === "mp") return r.meltingPoint ?? null;
  if (trend === "bp") return r.boilingPoint ?? null;
  if (trend === "density") return r.density ?? null;
  return null;
}

/** Three-stop gradient: emerald → amber → rose. t ∈ [0,1]. */
function gradientColor(t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  // stops: 0 -> emerald (16,185,129), 0.5 -> amber (245,158,11), 1 -> rose (244,63,94)
  const stops = [
    [16, 185, 129],
    [245, 158, 11],
    [244, 63, 94],
  ];
  const scaled = clamped * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(scaled));
  const k = scaled - i;
  const a = stops[i];
  const b = stops[i + 1];
  const r = Math.round(a[0] + (b[0] - a[0]) * k);
  const g = Math.round(a[1] + (b[1] - a[1]) * k);
  const bl = Math.round(a[2] + (b[2] - a[2]) * k);
  return `rgb(${r}, ${g}, ${bl})`;
}

interface ChartPoint {
  z: number;
  symbol: string;
  name: string;
  value: number;
}

function CustomTooltip({
  active,
  payload,
  unit,
  label,
}: {
  active?: boolean;
  payload?: Array<{ payload: ChartPoint }>;
  unit: string;
  label: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-lg border border-border/60 bg-card/95 px-3 py-2 shadow-lg backdrop-blur">
      <div className="flex items-center gap-2">
        <span className="text-base font-black text-primary">{p.symbol}</span>
        <span className="text-sm font-medium">{p.name}</span>
        <span className="text-[10px] text-muted-foreground">Z = {p.z}</span>
      </div>
      <div className="mt-1 text-xs">
        <span className="text-muted-foreground">{label}: </span>
        <span className="font-bold text-amber-300">
          {p.value} {unit}
        </span>
      </div>
    </div>
  );
}

export function PeriodicTrends() {
  const { t } = useI18n();
  const [trend, setTrend] = useState<TrendKey>("en");
  const active = TRENDS.find((x) => x.key === trend)!;

  const { chartData, hasData } = useMemo(() => {
    const points: ChartPoint[] = [];
    for (const e of ELEMENTS) {
      const v = getValue(e, trend);
      if (v !== null && v !== undefined && Number.isFinite(v)) {
        points.push({ z: e.z, symbol: e.symbol, name: e.name, value: v });
      }
    }
    return { chartData: points, hasData: points.length > 0 };
  }, [trend]);

  // Normalised 0..1 values for the heatmap (per-trend min/max).
  const heatmap = useMemo(() => {
    if (!hasData) return [];
    const values = chartData.map((p) => p.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const lookup = new Map<number, number>();
    for (const p of chartData) lookup.set(p.z, (p.value - min) / span);
    return ELEMENTS.map((e) => {
      const norm = lookup.has(e.z) ? lookup.get(e.z)! : null;
      return {
        element: e,
        value: getValue(e, trend),
        norm,
      };
    });
  }, [chartData, hasData, trend]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section
        className="rounded-3xl border border-border/60 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/30 p-6 sm:p-8"
      >
        <div className="pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative z-10">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            <TrendingUp className="h-3 w-3" />
            {t("nav.trends")}
          </div>
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
            Periodic <span className="shimmer-text">Trends</span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
            Visualise how elemental properties evolve across the periodic table.
            Switch trends to see the saw-tooth pattern of repeating chemistry
            that gives the table its name.
          </p>
        </div>
      </section>

      {/* Trend selector */}
      <div className="flex flex-wrap gap-2">
        {TRENDS.map((tr) => {
          const Icon = tr.icon;
          const isActive = tr.key === trend;
          return (
            <button
              key={tr.key}
              onClick={() => setTrend(tr.key)}
              aria-pressed={isActive}
              className={cn(
                "flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-all",
                isActive
                  ? "border-primary bg-primary text-primary-foreground shadow"
                  : "border-border/60 bg-card/50 text-muted-foreground hover:text-foreground"
              )}
              style={
                isActive
                  ? { backgroundColor: tr.color, borderColor: tr.color }
                  : undefined
              }
            >
              <Icon className="h-4 w-4" />
              {tr.label}
            </button>
          );
        })}
      </div>

      {/* Chart card */}
      <Card className="gap-0 p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <active.icon
              className="h-5 w-5"
              style={{ color: active.color }}
            />
            {active.label}
            <span className="text-xs font-normal text-muted-foreground">
              vs. atomic number
            </span>
          </h2>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-4 rounded-full"
                style={{ backgroundColor: active.color }}
              />
              {active.label} ({active.unit})
            </span>
            {hasData && (
              <span className="hidden sm:inline">
                {chartData.length} data points
              </span>
            )}
          </div>
        </div>

        {hasData ? (
          <div className="h-[320px] w-full sm:h-[380px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 10, right: 16, left: -8, bottom: 18 }}
              >
                <defs>
                  <linearGradient
                    id="trendFill"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor={active.color}
                      stopOpacity={0.45}
                    />
                    <stop
                      offset="100%"
                      stopColor={active.color}
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.06)"
                />
                <XAxis
                  dataKey="z"
                  stroke="#94a3b8"
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  label={{
                    value: "Atomic Number (Z)",
                    position: "insideBottom",
                    offset: -8,
                    fill: "#94a3b8",
                    fontSize: 11,
                  }}
                  allowDecimals={false}
                />
                <YAxis
                  stroke="#94a3b8"
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  label={{
                    value: `${active.short} (${active.unit})`,
                    angle: -90,
                    position: "insideLeft",
                    offset: 16,
                    fill: "#94a3b8",
                    fontSize: 11,
                    style: { textAnchor: "middle" },
                  }}
                />
                <Tooltip
                  content={
                    <CustomTooltip
                      unit={active.unit}
                      label={active.label}
                    />
                  }
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={active.color}
                  strokeWidth={2}
                  fill="url(#trendFill)"
                  dot={false}
                  activeDot={{
                    r: 5,
                    fill: active.color,
                    stroke: "#0f172a",
                    strokeWidth: 2,
                  }}
                  isAnimationActive
                  animationDuration={600}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-[320px] flex-col items-center justify-center rounded-xl border border-dashed border-border/60 bg-background/30 text-center sm:h-[380px]">
            <div className="mb-3 h-10 w-10 animate-pulse rounded-full bg-primary/20" />
            <p className="text-sm font-medium">{t("common.loading")}</p>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground">
              Enriched property data for this trend is being prepared. Try
              Electronegativity in the meantime — it is always available.
            </p>
          </div>
        )}
      </Card>

      {/* Explanation */}
      <Card className="gap-0 p-5 sm:p-6">
        <h3 className="mb-2 flex items-center gap-2 font-bold">
          <Info className="h-4 w-4 text-primary" />
          About this trend
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {active.explanation}
        </p>
      </Card>

      {/* Heatmap */}
      {hasData && (
        <Card className="gap-0 p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-bold">
              <TrendingUp className="h-4 w-4 text-amber-400" />
              Periodic Heatmap
            </h3>
            <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <span>Low</span>
              <div
                className="h-2 w-32 rounded-full"
                style={{
                  background:
                    "linear-gradient(to right, rgb(16,185,129), rgb(245,158,11), rgb(244,63,94))",
                }}
              />
              <span>High</span>
            </div>
          </div>

          <div className="overflow-x-auto cv-scroll pb-2">
            <div
              className="grid min-w-[760px] gap-1"
              style={{
                gridTemplateColumns: "repeat(18, minmax(0, 1fr))",
                gridTemplateRows: "repeat(10, minmax(0, 1fr))",
              }}
            >
              {heatmap.map(({ element: e, value, norm }) => {
                const bg =
                  norm !== null ? gradientColor(norm) : "rgba(255,255,255,0.04)";
                const title =
                  value !== null
                    ? `${e.symbol} (${e.name}, Z=${e.z}) — ${active.label}: ${value} ${active.unit}`
                    : `${e.symbol} (${e.name}, Z=${e.z}) — no data`;
                return (
                  <div
                    key={e.z}
                    title={title}
                    className={cn(
                      "flex aspect-square w-full flex-col items-center justify-center rounded border text-center transition-transform hover:scale-110 hover:z-10",
                      norm === null
                        ? "border-white/5 bg-white/[0.03]"
                        : "border-white/10"
                    )}
                    style={{
                      gridRow: e.ypos,
                      gridColumn: e.xpos,
                      backgroundColor: norm !== null ? bg : undefined,
                    }}
                  >
                    <span className="text-[8px] leading-none text-foreground/70">
                      {e.z}
                    </span>
                    <span className="text-[10px] font-bold leading-none text-foreground sm:text-xs">
                      {e.symbol}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Each tile is shaded by the selected property&apos;s intensity,
            normalised across all elements with available data. Hover any tile
            for the exact value.
          </p>
        </Card>
      )}
    </div>
  );
}
