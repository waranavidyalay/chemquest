"use client";

import { useState, useMemo } from "react";
import { ELEMENTS, getElement, valenceElectrons, type ChemElement } from "@/lib/chem/elements";
import { getElementName } from "@/lib/chem/element-i18n";
import { useI18n } from "@/components/providers/i18n-provider";
import { cn } from "@/lib/utils";

// ─── pH Scale Data ──────────────────────────────────────────────────────────

interface pHEntry {
  ph: number;
  name: string;
  formula?: string;
  color: string;
  category: "strong-acid" | "weak-acid" | "neutral" | "weak-base" | "strong-base";
}

const PH_SCALE: pHEntry[] = [
  { ph: 0, name: "Battery Acid", formula: "H₂SO₄", color: "#dc2626", category: "strong-acid" },
  { ph: 1, name: "Stomach Acid", formula: "HCl", color: "#ea580c", category: "strong-acid" },
  { ph: 2, name: "Lemon Juice", formula: "Citric acid", color: "#f59e0b", category: "strong-acid" },
  { ph: 3, name: "Vinegar", formula: "CH₃COOH", color: "#eab308", category: "weak-acid" },
  { ph: 4, name: "Tomato Juice", formula: "", color: "#facc15", category: "weak-acid" },
  { ph: 5, name: "Black Coffee", formula: "", color: "#a3a300", category: "weak-acid" },
  { ph: 6, name: "Milk", formula: "", color: "#84cc16", category: "weak-acid" },
  { ph: 7, name: "Pure Water", formula: "H₂O", color: "#22d3ee", category: "neutral" },
  { ph: 8, name: "Sea Water", formula: "", color: "#06b6d4", category: "weak-base" },
  { ph: 9, name: "Baking Soda", formula: "NaHCO₃", color: "#0891b2", category: "weak-base" },
  { ph: 10, name: "Milk of Magnesia", formula: "Mg(OH)₂", color: "#0e7490", category: "weak-base" },
  { ph: 11, name: "Ammonia", formula: "NH₃", color: "#155e75", category: "weak-base" },
  { ph: 12, name: "Soapy Water", formula: "NaOH", color: "#7c3aed", category: "strong-base" },
  { ph: 13, name: "Bleach", formula: "NaClO", color: "#6d28d9", category: "strong-base" },
  { ph: 14, name: "Drain Cleaner", formula: "NaOH (conc.)", color: "#4c1d95", category: "strong-base" },
];

const INDICATORS: { name: string; colors: { range: string; color: string; label: string }[] }[] = [
  {
    name: "Litmus",
    colors: [
      { range: "0-4.5", color: "#dc2626", label: "Red (acidic)" },
      { range: "4.5-8.3", color: "#a3a300", label: "Purple (transition)" },
      { range: "8.3-14", color: "#2563eb", label: "Blue (basic)" },
    ],
  },
  {
    name: "Phenolphthalein",
    colors: [
      { range: "0-8.2", color: "#1e293b", label: "Colorless (acidic)" },
      { range: "8.2-10", color: "#f59e0b", label: "Pink (transition)" },
      { range: "10-14", color: "#ec4899", label: "Magenta (basic)" },
    ],
  },
  {
    name: "Universal Indicator",
    colors: [
      { range: "0-3", color: "#dc2626", label: "Red (strong acid)" },
      { range: "3-6", color: "#eab308", label: "Yellow (weak acid)" },
      { range: "6-8", color: "#22c55e", label: "Green (neutral)" },
      { range: "8-11", color: "#0891b2", label: "Blue (weak base)" },
      { range: "11-14", color: "#7c3aed", label: "Purple (strong base)" },
    ],
  },
  {
    name: "Bromothymol Blue",
    colors: [
      { range: "0-6", color: "#facc15", label: "Yellow (acidic)" },
      { range: "6-7.6", color: "#84cc16", label: "Green (transition)" },
      { range: "7.6-14", color: "#2563eb", label: "Blue (basic)" },
    ],
  },
];

function getCategoryColor(cat: pHEntry["category"]): string {
  switch (cat) {
    case "strong-acid": return "#dc2626";
    case "weak-acid": return "#eab308";
    case "neutral": return "#22d3ee";
    case "weak-base": return "#06b6d4";
    case "strong-base": return "#7c3aed";
  }
}

function getCategoryLabel(cat: pHEntry["category"]): string {
  switch (cat) {
    case "strong-acid": return "Strong Acid";
    case "weak-acid": return "Weak Acid";
    case "neutral": return "Neutral";
    case "weak-base": return "Weak Base";
    case "strong-base": return "Strong Base";
  }
}

function getIndicatorColor(indicator: string, ph: number): string {
  const ind = INDICATORS.find((i) => i.name === indicator);
  if (!ind) return "#888";
  // Find which range the pH falls into
  for (const c of ind.colors) {
    const [min, max] = c.range.split("-").map(Number);
    if (ph >= min && ph <= max) return c.color;
  }
  return "#888";
}

function getIndicatorLabel(indicator: string, ph: number): string {
  const ind = INDICATORS.find((i) => i.name === indicator);
  if (!ind) return "";
  for (const c of ind.colors) {
    const [min, max] = c.range.split("-").map(Number);
    if (ph >= min && ph <= max) return c.label;
  }
  return "";
}

// ─── Component ──────────────────────────────────────────────────────────────

export function PhScaleExplorer() {
  const { t, locale } = useI18n();
  const [ph, setPh] = useState(7);
  const [selectedIndicator, setSelectedIndicator] = useState("Universal Indicator");

  const currentEntry = PH_SCALE.find((e) => e.ph === Math.round(ph)) ?? PH_SCALE[7];
  const category = currentEntry.category;
  const isAcid = ph < 7;
  const isNeutral = ph === 7;
  const isBase = ph > 7;

  // Calculate H⁺ and OH⁻ concentrations
  const hPlus = Math.pow(10, -ph);
  const ohMinus = Math.pow(10, -(14 - ph));

  const formatConcentration = (conc: number): string => {
    if (conc >= 1) return `${conc.toFixed(2)} M`;
    if (conc >= 0.01) return `${conc.toFixed(4)} M`;
    return `${conc.toExponential(2)} M`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500/20 to-violet-500/10 ring-1 ring-rose-400/40">
          <span className="text-2xl">🧪</span>
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">pH Scale Explorer</h1>
          <p className="text-sm text-muted-foreground">
            Drag the slider to explore acids, bases, and indicators
          </p>
        </div>
      </div>

      {/* pH slider + display */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="text-sm font-bold text-muted-foreground">Current pH</div>
            <div className="text-5xl font-black tabular-nums" style={{ color: currentEntry.color }}>
              {ph.toFixed(1)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm font-bold text-muted-foreground">Classification</div>
            <div className="text-lg font-bold" style={{ color: getCategoryColor(category) }}>
              {getCategoryLabel(category)}
            </div>
            <div className="text-sm text-muted-foreground">{currentEntry.name}</div>
            {currentEntry.formula && (
              <div className="font-mono text-xs text-muted-foreground">{currentEntry.formula}</div>
            )}
          </div>
        </div>

        {/* pH scale bar */}
        <div className="relative mb-4">
          <div
            className="h-12 w-full rounded-lg"
            style={{
              background: "linear-gradient(to right, #dc2626, #ea580c, #f59e0b, #eab308, #facc15, #84cc16, #22c55e, #22d3ee, #06b6d4, #0891b2, #0e7490, #7c3aed, #4c1d95)",
            }}
          />
          {/* pH marker */}
          <div
            className="absolute top-0 h-12 w-1 -translate-x-1/2 rounded-full border-2 border-white bg-white shadow-lg"
            style={{ left: `${(ph / 14) * 100}%` }}
          />
          {/* pH labels */}
          <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
            <span>0</span>
            <span>2</span>
            <span>4</span>
            <span>6</span>
            <span>7</span>
            <span>8</span>
            <span>10</span>
            <span>12</span>
            <span>14</span>
          </div>
        </div>

        {/* Slider */}
        <input
          type="range"
          min={0}
          max={14}
          step={0.1}
          value={ph}
          onChange={(e) => setPh(Number(e.target.value))}
          className="w-full accent-primary"
        />
        <div className="mt-1 flex justify-between text-[10px] font-medium text-muted-foreground">
          <span className="text-rose-400">← Strong Acid</span>
          <span className="text-cyan-400">Neutral</span>
          <span className="text-violet-400">Strong Base →</span>
        </div>
      </div>

      {/* H⁺ / OH⁻ concentration */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border/60 bg-card/50 p-4">
          <div className="text-xs font-bold uppercase text-rose-400">H⁺ concentration</div>
          <div className="mt-1 font-mono text-lg font-bold text-rose-300">{formatConcentration(hPlus)}</div>
          <div className="text-[10px] text-muted-foreground">[H⁺] = 10⁻ᵖᴴ = 10⁻{ph.toFixed(1)}</div>
        </div>
        <div className="rounded-xl border border-border/60 bg-card/50 p-4">
          <div className="text-xs font-bold uppercase text-cyan-400">OH⁻ concentration</div>
          <div className="mt-1 font-mono text-lg font-bold text-cyan-300">{formatConcentration(ohMinus)}</div>
          <div className="text-[10px] text-muted-foreground">[OH⁻] = 10⁻⁽¹⁴⁻ᵖᴴ⁾ = 10⁻{(14 - ph).toFixed(1)}</div>
        </div>
      </div>

      {/* Indicator test tube */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
        <h2 className="mb-4 text-lg font-bold">Indicator Test Tube</h2>
        <div className="flex flex-wrap gap-2">
          {INDICATORS.map((ind) => (
            <button
              key={ind.name}
              onClick={() => setSelectedIndicator(ind.name)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                selectedIndicator === ind.name
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border/60 bg-card/50 text-muted-foreground hover:text-foreground"
              )}
            >
              {ind.name}
            </button>
          ))}
        </div>

        {/* Test tube visualization */}
        <div className="mt-4 flex items-center gap-6">
          {/* Test tube */}
          <div className="relative h-48 w-16">
            <div className="absolute inset-x-0 top-0 h-3 rounded-t-full border-2 border-b-0 border-border/60" />
            <div
              className="absolute inset-x-0 top-3 bottom-0 rounded-b-full border-2 border-t-0 border-border/60 transition-colors duration-300"
              style={{
                backgroundColor: getIndicatorColor(selectedIndicator, ph),
                opacity: 0.8,
              }}
            />
            {/* Bubbles for acid/base */}
            {ph < 4 && (
              <>
                <div className="absolute left-3 top-8 h-2 w-2 rounded-full bg-white/30 animate-float-y" />
                <div className="absolute left-8 top-12 h-1.5 w-1.5 rounded-full bg-white/30 animate-float-y" style={{ animationDelay: "0.5s" }} />
                <div className="absolute left-4 top-16 h-1 w-1 rounded-full bg-white/30 animate-float-y" style={{ animationDelay: "1s" }} />
              </>
            )}
          </div>

          {/* Indicator info */}
          <div className="flex-1">
            <div className="text-sm font-bold">{selectedIndicator}</div>
            <div className="mt-1 text-2xl font-bold" style={{ color: getIndicatorColor(selectedIndicator, ph) }}>
              {getIndicatorLabel(selectedIndicator, ph)}
            </div>

            {/* Color range chart */}
            <div className="mt-3 space-y-1.5">
              {INDICATORS.find((i) => i.name === selectedIndicator)?.colors.map((c, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="h-4 w-4 rounded border border-border/40" style={{ backgroundColor: c.color }} />
                  <span className="text-xs text-muted-foreground">pH {c.range}</span>
                  <span className="text-xs font-medium">{c.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Common substances */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
        <h2 className="mb-4 text-lg font-bold">Common Substances on the pH Scale</h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {PH_SCALE.map((entry) => (
            <button
              key={entry.ph}
              onClick={() => setPh(entry.ph)}
              className={cn(
                "flex items-center gap-3 rounded-lg border p-3 text-left transition-all hover:scale-[1.02]",
                Math.round(ph) === entry.ph
                  ? "border-primary bg-primary/10"
                  : "border-border/40 bg-background/30 hover:border-border/60"
              )}
            >
              <div className="h-8 w-8 shrink-0 rounded-full" style={{ backgroundColor: entry.color }} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold">{entry.name}</div>
                <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                  <span>pH {entry.ph}</span>
                  {entry.formula && <span className="font-mono">{entry.formula}</span>}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Key concepts */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <ConceptCard
          icon="⚗️"
          title="What is pH?"
          body="pH measures the concentration of H⁺ (hydrogen) ions in a solution. The scale runs 0–14: pH < 7 is acidic, pH = 7 is neutral, pH > 7 is basic (alkaline)."
        />
        <ConceptCard
          icon="🔢"
          title="Logarithmic Scale"
          body="Each pH unit is 10× different. pH 3 has 10× more H⁺ than pH 4, and 100× more than pH 5. A shift from pH 7 to pH 4 means 1,000× more acidic!"
        />
        <ConceptCard
          icon="💧"
          title="Water Auto-Ionization"
          body="In pure water: [H⁺] × [OH⁻] = 10⁻¹⁴. Adding acid increases H⁺ and decreases OH⁻. Adding base does the reverse. The product always equals 10⁻¹⁴ at 25°C."
        />
        <ConceptCard
          icon="🌈"
          title="Indicators"
          body="Indicators change color at specific pH ranges. Universal indicator shows a rainbow of colors. Litmus turns red in acid, blue in base. Phenolphthalein is colorless in acid, pink in base."
        />
        <ConceptCard
          icon="⚡"
          title="Strong vs Weak"
          body="Strong acids (HCl, H₂SO₄) fully dissociate in water. Weak acids (acetic acid in vinegar) only partially dissociate. Strong bases (NaOH) fully dissociate. Weak bases (NH₃) partially react."
        />
        <ConceptCard
          icon="🧂"
          title="Neutralization"
          body="When an acid meets a base: HCl + NaOH → NaCl + H₂O. The products are always a salt and water. The pH moves toward 7 (neutral)."
        />
      </div>
    </div>
  );
}

function ConceptCard({ icon, title, body }: { icon: string; title: string; body: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-card/50 p-4">
      <div className="mb-2 text-2xl">{icon}</div>
      <h3 className="text-sm font-bold">{title}</h3>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{body}</p>
    </div>
  );
}
