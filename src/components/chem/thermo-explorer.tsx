"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import {
  ArrowDownUp,
  Check,
  Flame,
  Link2,
  Mountain,
  RotateCcw,
  Scale,
} from "lucide-react";
import { toast } from "sonner";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { cn } from "@/lib/utils";

// ─── Constants & data (all enthalpy values are real literature values) ──────

const HESS_XP = 20;
const DH_TOLERANCE = 0.5;

type Mult = 1 | 2 | 3 | 0.5;
const MULTS: Mult[] = [1, 2, 3, 0.5];

const multLabel = (m: Mult) => (m === 0.5 ? "½" : String(m));

const fmtDh = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(1)}`;

interface HessStep {
  equation: string;
  dh: number; // kJ, as written
}

interface HessProblem {
  nameKey: string;
  targetEquation: string;
  targetDh: number; // kJ
  steps: HessStep[];
  explainKey: string;
}

const HESS_PROBLEMS: HessProblem[] = [
  {
    nameKey: "th.hess.p1name",
    targetEquation: "C(s) + O₂(g) → CO₂(g)",
    targetDh: -393.5,
    steps: [
      { equation: "C(s) + ½O₂(g) → CO(g)", dh: -110.5 },
      { equation: "CO(g) + ½O₂(g) → CO₂(g)", dh: -283.0 },
    ],
    explainKey: "th.hess.explain1",
  },
  {
    nameKey: "th.hess.p2name",
    targetEquation: "H₂(g) + ½O₂(g) → H₂O(l)",
    targetDh: -285.8,
    steps: [
      { equation: "H₂(g) + ½O₂(g) → H₂O(g)", dh: -241.8 },
      { equation: "H₂O(l) → H₂O(g)", dh: 44.0 },
    ],
    explainKey: "th.hess.explain2",
  },
  {
    nameKey: "th.hess.p3name",
    targetEquation: "CH₄(g) + 2O₂(g) → CO₂(g) + 2H₂O(l)",
    targetDh: -890.3,
    steps: [
      { equation: "C(s) + 2H₂(g) → CH₄(g)", dh: -74.8 },
      { equation: "H₂(g) + ½O₂(g) → H₂O(l)", dh: -285.8 },
      { equation: "C(s) + O₂(g) → CO₂(g)", dh: -393.5 },
    ],
    explainKey: "th.hess.explain3",
  },
  {
    nameKey: "th.hess.p4name",
    targetEquation: "CS₂(l) + 3O₂(g) → CO₂(g) + 2SO₂(g)",
    targetDh: -1076.8,
    steps: [
      { equation: "C(s) + O₂(g) → CO₂(g)", dh: -393.5 },
      { equation: "S(s) + O₂(g) → SO₂(g)", dh: -296.8 },
      { equation: "C(s) + 2S(s) → CS₂(l)", dh: 89.7 },
    ],
    explainKey: "th.hess.explain4",
  },
  {
    nameKey: "th.hess.p5name",
    targetEquation: "2Al(s) + Fe₂O₃(s) → Al₂O₃(s) + 2Fe(s)",
    targetDh: -851.5,
    steps: [
      { equation: "2Al(s) + 3/2 O₂(g) → Al₂O₃(s)", dh: -1675.7 },
      { equation: "2Fe(s) + 3/2 O₂(g) → Fe₂O₃(s)", dh: -824.2 },
    ],
    explainKey: "th.hess.explain5",
  },
];

interface StepOp {
  reversed: boolean;
  mult: Mult;
}

const freshOp = (): StepOp => ({ reversed: false, mult: 1 });

interface BondDef {
  id: string;
  label: string;
  energy: number; // kJ/mol
}

const BONDS: BondDef[] = [
  { id: "HH", label: "H–H", energy: 436 },
  { id: "ClCl", label: "Cl–Cl", energy: 243 },
  { id: "BrBr", label: "Br–Br", energy: 193 },
  { id: "OO", label: "O=O", energy: 498 },
  { id: "NN", label: "N≡N", energy: 946 },
  { id: "CH", label: "C–H", energy: 414 },
  { id: "CCl", label: "C–Cl", energy: 326 },
  { id: "CO", label: "C=O (CO₂)", energy: 799 },
  { id: "OH", label: "O–H", energy: 464 },
  { id: "NH", label: "N–H", energy: 389 },
  { id: "CC", label: "C–C", energy: 347 },
  { id: "C=C", label: "C=C", energy: 614 },
  { id: "HCl", label: "H–Cl", energy: 431 },
  { id: "HBr", label: "H–Br", energy: 366 },
  { id: "HI", label: "H–I", energy: 299 },
];

const BOND_MAP: Record<string, BondDef> = Object.fromEntries(
  BONDS.map((b) => [b.id, b])
);

interface ReactionBond {
  bondId: string;
  count: number;
}

interface BondReaction {
  equation: string;
  broken: ReactionBond[];
  formed: ReactionBond[];
}

const REACTIONS: BondReaction[] = [
  {
    equation: "H₂ + Cl₂ → 2HCl",
    broken: [
      { bondId: "HH", count: 1 },
      { bondId: "ClCl", count: 1 },
    ],
    formed: [{ bondId: "HCl", count: 2 }],
  },
  {
    equation: "CH₄ + Cl₂ → CH₃Cl + HCl",
    broken: [
      { bondId: "CH", count: 1 },
      { bondId: "ClCl", count: 1 },
    ],
    formed: [
      { bondId: "CCl", count: 1 },
      { bondId: "HCl", count: 1 },
    ],
  },
  {
    equation: "2H₂ + O₂ → 2H₂O",
    broken: [
      { bondId: "HH", count: 2 },
      { bondId: "OO", count: 1 },
    ],
    formed: [{ bondId: "OH", count: 4 }],
  },
  {
    equation: "N₂ + 3H₂ → 2NH₃",
    broken: [
      { bondId: "NN", count: 1 },
      { bondId: "HH", count: 3 },
    ],
    formed: [{ bondId: "NH", count: 6 }],
  },
  {
    equation: "C₂H₄ + H₂ → C₂H₆",
    broken: [
      { bondId: "C=C", count: 1 },
      { bondId: "CH", count: 4 },
      { bondId: "HH", count: 1 },
    ],
    formed: [
      { bondId: "CC", count: 1 },
      { bondId: "CH", count: 6 },
    ],
  },
];

// ─── Small presentational helpers ───────────────────────────────────────────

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
    <div className="flex items-start gap-2">
      <div className="mt-0.5 shrink-0">{icon}</div>
      <div className="min-w-0">
        <h2 className="text-lg font-bold">{title}</h2>
        <p className="text-xs leading-relaxed text-muted-foreground">{desc}</p>
      </div>
    </div>
  );
}

// ─── Main component ─────────────────────────────────────────────────────────

export function ThermoExplorer() {
  const { t } = useI18n();
  const { addXp } = useGame();

  // ── Hess's law state ──
  const [hessIdx, setHessIdx] = useState(0);
  const [ops, setOps] = useState<StepOp[][]>(
    () => HESS_PROBLEMS.map((p) => p.steps.map(freshOp))
  );
  const [solvedIds, setSolvedIds] = useState<number[]>([]);

  const hessProblem = HESS_PROBLEMS[hessIdx];
  const contributions = hessProblem.steps.map(
    (s, i) => s.dh * (ops[hessIdx][i].reversed ? -1 : 1) * ops[hessIdx][i].mult
  );
  const hessTotal = contributions.reduce((a, b) => a + b, 0);
  const hessMatch = Math.abs(hessTotal - hessProblem.targetDh) <= DH_TOLERANCE;

  // Award XP once per solved problem (effect runs client-side only).
  useEffect(() => {
    if (!hessMatch || solvedIds.includes(hessIdx)) return;
    setSolvedIds((prev) => [...prev, hessIdx]);
    addXp(HESS_XP);
    toast.success(t("th.hess.successTitle"), {
      description: t("th.hess.xpToast", { xp: HESS_XP }),
    });
  }, [hessMatch, hessIdx, solvedIds, addXp, t]);

  function updateOp(stepIdx: number, patch: Partial<StepOp>) {
    setOps((prev) =>
      prev.map((row, pi) =>
        pi !== hessIdx
          ? row
          : row.map((op, si) => (si === stepIdx ? { ...op, ...patch } : op))
      )
    );
  }

  function resetHess() {
    setOps((prev) =>
      prev.map((row, pi) =>
        pi === hessIdx ? HESS_PROBLEMS[pi].steps.map(freshOp) : row
      )
    );
  }

  const algebraLines = hessProblem.steps.map((s, i) => {
    const op = ops[hessIdx][i];
    const base = op.reversed ? t("th.hess.opReversed") : t("th.hess.opAsGiven");
    const label = op.mult === 1 ? base : `${base} · ×${multLabel(op.mult)}`;
    return {
      eq: op.reversed ? s.equation.replace("→", "←") : s.equation,
      label,
      value: contributions[i],
    };
  });

  // ── Energy diagram state ──
  const [profileMode, setProfileMode] = useState<"exo" | "endo">("exo");
  const [dh, setDh] = useState(-90);
  const [ea, setEa] = useState(60);
  const [catalyst, setCatalyst] = useState(false);

  const eaCat = Math.round(ea * 0.6);
  const dhColor = dh < 0 ? "#34d399" : dh > 0 ? "#fb7185" : "#94a3b8";
  const caption =
    dh < 0
      ? t("th.diag.captionExo")
      : dh > 0
        ? t("th.diag.captionEndo")
        : t("th.diag.captionZero");

  const geo = useMemo(() => {
    const W = 560;
    const H = 340;
    const PL = 24;
    const PR = 24;
    const PT = 36;
    const PB = 46;
    const PLATEAU = 96;
    const IW = W - PL - PR;
    const xStart = PL + PLATEAU;
    const xEnd = PL + IW - PLATEAU;
    const N = 96;
    const sample = (eaEff: number): number[] => {
      const pts: number[] = [];
      for (let i = 0; i <= N; i++) {
        const f = i / N;
        pts.push(dh * f + (eaEff - dh / 2) * Math.sin(Math.PI * f));
      }
      return pts;
    };
    const catCurve = sample(Math.round(ea * 0.6));
    const solidCurve = sample(ea);
    const flat = catalyst ? solidCurve.concat(catCurve) : solidCurve;
    const eMax = Math.max(...flat, 0, dh);
    const eMin = Math.min(...flat, 0, dh);
    const pad = Math.max((eMax - eMin) * 0.14, 8);
    const top = eMax + pad;
    const bot = eMin - pad;
    const X = (f: number) => xStart + f * (xEnd - xStart);
    const Y = (v: number) => PT + ((top - v) / (top - bot)) * (H - PT - PB);
    const toPath = (pts: number[]) =>
      pts
        .map(
          (v, i) =>
            `${i === 0 ? "M" : "L"} ${X(i / N).toFixed(1)} ${Y(v).toFixed(1)}`
        )
        .join(" ");
    return {
      W, H, PL, PR, PT, PB, PLATEAU, IW, xStart, xEnd, N, X, Y,
      solidPath: toPath(solidCurve),
      catPath: catalyst ? toPath(catCurve) : null,
    };
  }, [dh, ea, catalyst]);

  // ── Bond energy state ──
  const [rxnIdx, setRxnIdx] = useState(0);
  const [countOverrides, setCountOverrides] = useState<
    Record<number, Record<string, number>>
  >({});

  const rxn = REACTIONS[rxnIdx];

  function getEffectiveCount(side: "broken" | "formed", rb: ReactionBond) {
    const key = `${side}:${rb.bondId}`;
    return countOverrides[rxnIdx]?.[key] ?? rb.count;
  }

  function bumpCount(side: "broken" | "formed", bondId: string, delta: number) {
    setCountOverrides((prev) => {
      const cur = prev[rxnIdx] ?? {};
      const key = `${side}:${bondId}`;
      const list = side === "broken" ? rxn.broken : rxn.formed;
      const def = list.find((b) => b.bondId === bondId)?.count ?? 0;
      const next = Math.min(8, Math.max(0, (cur[key] ?? def) + delta));
      return { ...prev, [rxnIdx]: { ...cur, [key]: next } };
    });
  }

  function resetCounts() {
    setCountOverrides((prev) => ({ ...prev, [rxnIdx]: {} }));
  }

  const sumBroken = rxn.broken.reduce(
    (acc, rb) => acc + getEffectiveCount("broken", rb) * (BOND_MAP[rb.bondId]?.energy ?? 0),
    0
  );
  const sumFormed = rxn.formed.reduce(
    (acc, rb) => acc + getEffectiveCount("formed", rb) * (BOND_MAP[rb.bondId]?.energy ?? 0),
    0
  );
  const bondDh = sumBroken - sumFormed;
  const bondExplain =
    bondDh < 0
      ? t("th.bond.explainNeg")
      : bondDh > 0
        ? t("th.bond.explainPos")
        : t("th.bond.explainZero");

  const bondRow = (side: "broken" | "formed", rb: ReactionBond) => {
    const bond = BOND_MAP[rb.bondId];
    if (!bond) return null;
    const count = getEffectiveCount(side, rb);
    return (
      <div
        key={`${side}-${rb.bondId}`}
        className="flex items-center gap-2 rounded-lg border border-border/40 bg-background/30 px-2 py-1.5"
      >
        <span className="w-24 shrink-0 font-mono text-xs font-bold">{bond.label}</span>
        <span className="hidden w-16 shrink-0 text-right font-mono text-[10px] text-muted-foreground sm:block">
          {bond.energy} kJ/mol
        </span>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            aria-label={t("th.bond.decrease")}
            onClick={() => bumpCount(side, rb.bondId, -1)}
            className="flex h-11 w-11 items-center justify-center rounded-md border border-border/60 text-lg font-bold text-muted-foreground transition-colors hover:bg-muted/60"
          >
            −
          </button>
          <span className="w-7 text-center font-mono text-sm font-bold">×{count}</span>
          <button
            type="button"
            aria-label={t("th.bond.increase")}
            onClick={() => bumpCount(side, rb.bondId, 1)}
            className="flex h-11 w-11 items-center justify-center rounded-md border border-border/60 text-lg font-bold text-muted-foreground transition-colors hover:bg-muted/60"
          >
            +
          </button>
        </div>
        <span className="w-12 shrink-0 text-right font-mono text-xs font-bold">
          {count * bond.energy}
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500/20 to-rose-500/10 ring-1 ring-orange-400/40">
          <Flame className="h-6 w-6 text-orange-300" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight">
            {t("module.thermo.title")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("module.thermo.desc")}</p>
        </div>
      </div>

      {/* ── Tabs ──────────────────────────────────────────────────────────── */}
      <Tabs defaultValue="hess" className="space-y-4">
        <TabsList className="grid h-auto w-full grid-cols-3">
          <TabsTrigger value="hess" className="min-h-11 gap-1.5 px-2 text-xs sm:text-sm">
            <ArrowDownUp className="h-4 w-4" />
            {t("th.tab.hess")}
          </TabsTrigger>
          <TabsTrigger value="diagram" className="min-h-11 gap-1.5 px-2 text-xs sm:text-sm">
            <Mountain className="h-4 w-4" />
            {t("th.tab.diagram")}
          </TabsTrigger>
          <TabsTrigger value="bond" className="min-h-11 gap-1.5 px-2 text-xs sm:text-sm">
            <Link2 className="h-4 w-4" />
            {t("th.tab.bond")}
          </TabsTrigger>
        </TabsList>

        {/* ══ Hess's law cycles ════════════════════════════════════════════ */}
        <TabsContent value="hess" className="space-y-4">
          <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <SectionHeader
              icon={<ArrowDownUp className="h-5 w-5 shrink-0 text-orange-300" />}
              title={t("th.hess.title")}
              desc={t("th.hess.desc")}
            />

            {/* Problem picker */}
            <div className="mt-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                {t("th.hess.pickProblem")}
              </p>
              <div className="flex flex-wrap gap-2">
                {HESS_PROBLEMS.map((p, i) => (
                  <button
                    key={p.nameKey}
                    type="button"
                    onClick={() => setHessIdx(i)}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors",
                      hessIdx === i
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border/60 bg-card/50 text-muted-foreground hover:bg-card/80"
                    )}
                  >
                    {solvedIds.includes(i) && (
                      <Check className="h-3.5 w-3.5 text-emerald-300" />
                    )}
                    {t(p.nameKey)}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {t("th.hess.progress", {
                  solved: solvedIds.length,
                  total: HESS_PROBLEMS.length,
                })}
              </p>
            </div>

            {/* Target card */}
            <div className="mt-4 rounded-2xl border border-primary/30 bg-primary/5 p-4">
              <div className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                {t("th.hess.target")}
              </div>
              <div className="mt-1 break-words font-mono text-base font-bold sm:text-lg">
                {hessProblem.targetEquation}
              </div>
              <div className="mt-2 inline-flex items-center gap-2 rounded-lg border border-border/60 bg-background/40 px-3 py-1.5">
                <span className="text-xs text-muted-foreground">{t("th.hess.targetDh")}</span>
                <span className="font-mono text-sm font-bold text-primary">
                  {fmtDh(hessProblem.targetDh)} kJ
                </span>
              </div>
            </div>
          </section>

          {/* Steps */}
          <div className="space-y-2">
            <h3 className="px-1 text-sm font-bold">{t("th.hess.steps")}</h3>
            <div className="grid gap-4 lg:grid-cols-2">
              {hessProblem.steps.map((s, i) => {
                const op = ops[hessIdx][i];
                return (
                  <div
                    key={s.equation}
                    className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur"
                  >
                    <div className="break-words font-mono text-sm font-semibold">
                      {op.reversed ? s.equation.replace("→", "←") : s.equation}
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {t("th.hess.givenDh")}:{" "}
                      <span className="font-mono font-bold">{fmtDh(s.dh)} kJ</span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateOp(i, { reversed: !op.reversed })}
                        className={cn(
                          "inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-colors",
                          op.reversed
                            ? "border-amber-500/50 bg-amber-500/10 text-amber-300"
                            : "border-border/60 bg-background/40 text-muted-foreground hover:bg-muted/60"
                        )}
                      >
                        <ArrowDownUp className="h-4 w-4" />
                        {t("th.hess.reverse")}
                      </button>
                      <div
                        role="group"
                        aria-label={t("th.hess.coeff")}
                        className="flex flex-wrap gap-1.5"
                      >
                        {MULTS.map((m) => (
                          <button
                            key={m}
                            type="button"
                            aria-pressed={op.mult === m}
                            onClick={() => updateOp(i, { mult: m })}
                            className={cn(
                              "min-h-11 min-w-11 rounded-lg border px-2 font-mono text-sm font-bold transition-colors",
                              op.mult === m
                                ? "border-primary bg-primary/15 text-primary"
                                : "border-border/60 bg-background/40 text-muted-foreground hover:bg-muted/60"
                            )}
                          >
                            ×{multLabel(m)}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between rounded-lg border border-border/40 bg-background/30 px-3 py-2">
                      <span className="text-xs text-muted-foreground">
                        {t("th.hess.contribution")}
                      </span>
                      <span
                        className={cn(
                          "font-mono text-sm font-bold",
                          contributions[i] < 0 ? "text-rose-300" : "text-emerald-300"
                        )}
                      >
                        {fmtDh(contributions[i])} kJ
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Running total */}
          <div
            className={cn(
              "rounded-2xl border p-4 backdrop-blur sm:p-5",
              hessMatch
                ? "border-emerald-500/50 bg-emerald-500/10"
                : "border-border/60 bg-card/60"
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  {t("th.hess.total")}
                </div>
                <div className="font-mono text-3xl font-black">
                  {fmtDh(hessTotal)}{" "}
                  <span className="text-base font-bold text-muted-foreground">kJ</span>
                </div>
              </div>
              <div className="text-xs text-muted-foreground">
                <div>
                  {t("th.hess.targetDh")}:{" "}
                  <span className="font-mono font-bold text-foreground">
                    {fmtDh(hessProblem.targetDh)} kJ
                  </span>
                </div>
                <div>{t("th.hess.tolerance")}</div>
              </div>
              <button
                type="button"
                onClick={resetHess}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border/60 bg-background/40 px-3 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted/60"
              >
                <RotateCcw className="h-4 w-4" />
                {t("th.hess.reset")}
              </button>
            </div>
          </div>

          {/* Algebra */}
          <div className="rounded-2xl border border-border/60 bg-slate-950/60 p-4 sm:p-6">
            <h3 className="text-sm font-bold">{t("th.hess.algebra")}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{t("th.hess.algebraHint")}</p>
            <div className="mt-3 space-y-1.5 font-mono text-xs sm:text-sm">
              {algebraLines.map((line, i) => (
                <div
                  key={i}
                  className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5"
                >
                  <span>
                    {line.eq}{" "}
                    <span className="text-muted-foreground">({line.label})</span>
                  </span>
                  <span
                    className={cn(
                      "font-bold",
                      line.value < 0 ? "text-rose-300" : "text-emerald-300"
                    )}
                  >
                    {fmtDh(line.value)}
                  </span>
                </div>
              ))}
              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2 border-t border-border/40 pt-2 font-bold">
                <span>Σ ΔH</span>
                <span className={hessMatch ? "text-emerald-300" : "text-primary"}>
                  {fmtDh(hessTotal)} kJ
                </span>
              </div>
            </div>
          </div>

          {/* Success state */}
          {hessMatch && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-emerald-500/50 bg-emerald-500/10 p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Check className="h-5 w-5 shrink-0 text-emerald-300" />
                <h3 className="text-sm font-bold text-emerald-200">
                  {t("th.hess.successTitle")}
                </h3>
                <span className="ml-auto rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-300">
                  {t("th.hess.solvedBadge")}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {t(hessProblem.explainKey)}
              </p>
            </motion.div>
          )}
        </TabsContent>

        {/* ══ Energy level diagrams ════════════════════════════════════════ */}
        <TabsContent value="diagram" className="space-y-4">
          <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <SectionHeader
              icon={<Mountain className="h-5 w-5 shrink-0 text-orange-300" />}
              title={t("th.diag.title")}
              desc={t("th.diag.desc")}
            />

            {/* Template picker */}
            <div className="mt-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                {t("th.diag.template")}
              </p>
              <div className="flex flex-wrap gap-2">
                {(["exo", "endo"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setProfileMode(m);
                      setDh(m === "exo" ? -90 : 90);
                    }}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors",
                      profileMode === m
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border/60 bg-card/50 text-muted-foreground hover:bg-card/80"
                    )}
                  >
                    {m === "exo" ? (
                      <Flame className="h-4 w-4" />
                    ) : (
                      <Mountain className="h-4 w-4" />
                    )}
                    {t(m === "exo" ? "th.diag.exo" : "th.diag.endo")}
                  </button>
                ))}
              </div>
            </div>

            {/* SVG profile */}
            <div className="mt-4 rounded-2xl border border-border/60 bg-slate-950/60 p-3 sm:p-4">
              <svg
                viewBox={`0 0 ${geo.W} ${geo.H}`}
                role="img"
                aria-label={t("th.diag.chartA11y")}
                className="w-full text-foreground"
              >
                <defs>
                  <marker
                    id="th-arrow"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="7"
                    markerHeight="7"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="#94a3b8" />
                  </marker>
                </defs>

                {/* Reaction coordinate axis */}
                <line
                  x1={geo.PL}
                  y1={geo.H - 22}
                  x2={geo.PL + geo.IW}
                  y2={geo.H - 22}
                  stroke="#94a3b8"
                  strokeOpacity={0.4}
                  markerEnd="url(#th-arrow)"
                />
                <text
                  x={geo.PL + geo.IW / 2}
                  y={geo.H - 5}
                  textAnchor="middle"
                  fontSize={11}
                  fill="#94a3b8"
                >
                  {t("th.diag.axis")}
                </text>

                {/* Reactant level */}
                <line
                  x1={geo.PL}
                  y1={geo.Y(0)}
                  x2={geo.xStart}
                  y2={geo.Y(0)}
                  stroke="#38bdf8"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
                <text
                  x={geo.PL + geo.PLATEAU / 2}
                  y={geo.Y(0) - 8}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight="bold"
                  fill="#38bdf8"
                >
                  {t("th.diag.reactants")}
                </text>

                {/* Product level */}
                <line
                  x1={geo.xEnd}
                  y1={geo.Y(dh)}
                  x2={geo.PL + geo.IW}
                  y2={geo.Y(dh)}
                  stroke={dhColor}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
                <text
                  x={geo.xEnd + geo.PLATEAU / 2}
                  y={geo.Y(dh) + 16}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight="bold"
                  fill={dhColor}
                >
                  {t("th.diag.products")}
                </text>

                {/* Catalyst dashed curve (drawn under the solid curve) */}
                {geo.catPath && (
                  <path
                    d={geo.catPath}
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth={2}
                    strokeDasharray="6 5"
                    opacity={0.9}
                  />
                )}

                {/* Solid curve */}
                <path
                  d={geo.solidPath}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />

                {/* Transition state */}
                <circle cx={geo.X(0.5)} cy={geo.Y(ea)} r={4} fill="#38bdf8" />
                <text
                  x={geo.X(0.5)}
                  y={geo.Y(ea) - 10}
                  textAnchor="middle"
                  fontSize={11}
                  fill="currentColor"
                  fillOpacity={0.75}
                >
                  {t("th.diag.transition")}
                </text>

                {/* Catalyst peak marker */}
                {catalyst && (
                  <text
                    x={geo.X(0.5)}
                    y={geo.Y(eaCat) - 8}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight="bold"
                    fill="#fbbf24"
                  >
                    {t("th.diag.eaCat")}
                  </text>
                )}

                {/* Ea double-headed arrow (above reactant plateau) */}
                <line
                  x1={geo.PL + 60}
                  y1={geo.Y(0)}
                  x2={geo.PL + 60}
                  y2={geo.Y(ea)}
                  stroke="#fbbf24"
                  strokeWidth={2}
                  markerStart="url(#th-arrow)"
                  markerEnd="url(#th-arrow)"
                />
                <text
                  x={geo.PL + 60}
                  y={geo.Y(ea) - 8}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight="bold"
                  fill="#fbbf24"
                >
                  Ea
                </text>

                {/* ΔH arrow between levels (above product plateau zone) */}
                <line
                  x1={geo.xEnd + 66}
                  y1={geo.Y(0)}
                  x2={geo.xEnd + 66}
                  y2={geo.Y(dh)}
                  stroke="#a78bfa"
                  strokeWidth={2}
                  markerStart="url(#th-arrow)"
                  markerEnd="url(#th-arrow)"
                />
                <text
                  x={geo.xEnd + 58}
                  y={(geo.Y(0) + geo.Y(dh)) / 2 + 4}
                  textAnchor="end"
                  fontSize={11}
                  fontWeight="bold"
                  fill="#a78bfa"
                >
                  ΔH
                </text>
              </svg>
            </div>

            {/* Readout chips */}
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-lg border border-border/60 bg-background/40 px-3 py-1.5 font-mono text-xs font-bold">
                ΔH = {fmtDh(dh)} kJ
              </span>
              <span className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 font-mono text-xs font-bold text-amber-300">
                Ea = {ea} kJ
              </span>
              {catalyst && (
                <span className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 font-mono text-xs font-bold text-amber-300">
                  Ea(cat) = {eaCat} kJ
                </span>
              )}
            </div>

            {/* Caption */}
            <p
              className={cn(
                "mt-3 rounded-xl border px-4 py-3 text-sm font-medium leading-relaxed",
                dh < 0
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                  : dh > 0
                    ? "border-rose-500/40 bg-rose-500/10 text-rose-200"
                    : "border-border/60 bg-background/40 text-muted-foreground"
              )}
            >
              {caption}
            </p>

            {/* Sliders */}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    {t("th.diag.dh")}
                  </span>
                  <span className="rounded-md border border-border/60 bg-background/40 px-2 py-0.5 font-mono text-xs font-bold">
                    {fmtDh(dh)} kJ
                  </span>
                </div>
                <Slider
                  min={-200}
                  max={200}
                  step={5}
                  value={[dh]}
                  onValueChange={(v) => setDh(v[0] ?? 0)}
                  aria-label={t("th.diag.dh")}
                />
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    {t("th.diag.ea")}
                  </span>
                  <span className="rounded-md border border-border/60 bg-background/40 px-2 py-0.5 font-mono text-xs font-bold">
                    {ea} kJ
                  </span>
                </div>
                <Slider
                  min={20}
                  max={150}
                  step={1}
                  value={[ea]}
                  onValueChange={(v) => setEa(v[0] ?? 20)}
                  aria-label={t("th.diag.ea")}
                />
              </div>
            </div>

            {/* Catalyst toggle */}
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-background/30 px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold">{t("th.diag.catalyst")}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {t("th.diag.catalystNote")}
                </p>
              </div>
              <Switch
                checked={catalyst}
                onCheckedChange={setCatalyst}
                aria-label={t("th.diag.catalyst")}
              />
            </div>
          </section>
        </TabsContent>

        {/* ══ Bond energy calculator ═══════════════════════════════════════ */}
        <TabsContent value="bond" className="space-y-4">
          <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <SectionHeader
              icon={<Link2 className="h-5 w-5 shrink-0 text-orange-300" />}
              title={t("th.bond.title")}
              desc={t("th.bond.desc")}
            />

            <div className="mt-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-2.5 text-center font-mono text-sm font-bold text-primary">
              {t("th.bond.formula")}
            </div>

            {/* Reaction picker */}
            <div className="mt-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                {t("th.bond.pickReaction")}
              </p>
              <div className="flex flex-wrap gap-2">
                {REACTIONS.map((r, i) => (
                  <button
                    key={r.equation}
                    type="button"
                    onClick={() => setRxnIdx(i)}
                    className={cn(
                      "min-h-11 rounded-full border px-4 py-2 font-mono text-xs font-semibold transition-colors sm:text-sm",
                      rxnIdx === i
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border/60 bg-card/50 text-muted-foreground hover:bg-card/80"
                    )}
                  >
                    {r.equation}
                  </button>
                ))}
              </div>
            </div>

            {/* Broken / formed lists */}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-4">
                <h3 className="text-sm font-bold text-rose-300">{t("th.bond.broken")}</h3>
                <div className="mt-3 space-y-2">{rxn.broken.map((rb) => bondRow("broken", rb))}</div>
                <div className="mt-3 flex items-center justify-between border-t border-rose-500/20 pt-2 text-xs">
                  <span className="text-muted-foreground">{t("th.bond.sumBroken")}</span>
                  <span className="font-mono font-bold text-rose-300">{sumBroken} kJ</span>
                </div>
              </div>
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4">
                <h3 className="text-sm font-bold text-emerald-300">{t("th.bond.formed")}</h3>
                <div className="mt-3 space-y-2">{rxn.formed.map((rb) => bondRow("formed", rb))}</div>
                <div className="mt-3 flex items-center justify-between border-t border-emerald-500/20 pt-2 text-xs">
                  <span className="text-muted-foreground">{t("th.bond.sumFormed")}</span>
                  <span className="font-mono font-bold text-emerald-300">{sumFormed} kJ</span>
                </div>
              </div>
            </div>

            {/* Result */}
            <div className="mt-4 rounded-2xl border border-border/60 bg-slate-950/60 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    {t("th.bond.dh")}
                  </div>
                  <div
                    className={cn(
                      "font-mono text-3xl font-black",
                      bondDh < 0 ? "text-emerald-300" : bondDh > 0 ? "text-rose-300" : "text-foreground"
                    )}
                  >
                    {fmtDh(bondDh)}{" "}
                    <span className="text-base font-bold text-muted-foreground">kJ</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={resetCounts}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border/60 bg-background/40 px-3 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted/60"
                >
                  <RotateCcw className="h-4 w-4" />
                  {t("th.hess.reset")}
                </button>
              </div>
              <p
                className={cn(
                  "mt-3 rounded-xl border px-4 py-3 text-sm font-medium leading-relaxed",
                  bondDh < 0
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                    : bondDh > 0
                      ? "border-rose-500/40 bg-rose-500/10 text-rose-200"
                      : "border-border/60 bg-background/40 text-muted-foreground"
                )}
              >
                {bondExplain}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">{t("th.bond.note")}</p>
            </div>
          </section>

          {/* Bond energy reference table */}
          <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <h3 className="text-sm font-bold">{t("th.bond.tableTitle")}</h3>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {BONDS.map((b) => (
                <div
                  key={b.id}
                  className="rounded-lg border border-border/40 bg-background/30 px-3 py-2 text-center"
                >
                  <div className="font-mono text-sm font-bold">{b.label}</div>
                  <div className="mt-0.5 font-mono text-xs text-muted-foreground">
                    {b.energy} kJ/mol
                  </div>
                </div>
              ))}
            </div>
          </section>
        </TabsContent>
      </Tabs>

      {/* ── Learn cards ────────────────────────────────────────────────────── */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Scale className="h-5 w-5 shrink-0 text-orange-300" />
          {t("th.learn.title")}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500/20 to-rose-500/10 ring-1 ring-orange-400/40">
                <Flame className="h-5 w-5 text-orange-300" />
              </div>
              <h3 className="text-sm font-bold">{t("th.learn.firstLawTitle")}</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {t("th.learn.firstLawBody")}
            </p>
          </div>

          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500/20 to-violet-500/10 ring-1 ring-sky-400/40">
                <ArrowDownUp className="h-5 w-5 text-sky-300" />
              </div>
              <h3 className="text-sm font-bold">{t("th.learn.signTitle")}</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {t("th.learn.signBody")}
            </p>
          </div>

          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-rose-500/10 ring-1 ring-emerald-400/40">
                <Scale className="h-5 w-5 text-emerald-300" />
              </div>
              <h3 className="text-sm font-bold">{t("th.learn.compareTitle")}</h3>
            </div>
            <div className="mt-3 space-y-2">
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs leading-relaxed text-emerald-100">
                {t("th.learn.compareExo")}
              </div>
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs leading-relaxed text-rose-100">
                {t("th.learn.compareEndo")}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/10 ring-1 ring-amber-400/40">
                <Mountain className="h-5 w-5 text-amber-300" />
              </div>
              <h3 className="text-sm font-bold">{t("th.learn.stateTitle")}</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {t("th.learn.stateBody")}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
