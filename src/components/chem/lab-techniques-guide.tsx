"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

// ─── Lab Techniques Data ────────────────────────────────────────────────────

interface LabTechnique {
  id: string;
  name: string;
  icon: string;
  category: "separation" | "analysis" | "preparation";
  description: string;
  steps: string[];
  equipment: string[];
  tips: string[];
  color: string;
}

const TECHNIQUES: LabTechnique[] = [
  {
    id: "distillation",
    name: "Distillation",
    icon: "⚗️",
    category: "separation",
    description: "Separates liquids with different boiling points by heating, condensing, and collecting the vapor.",
    steps: [
      "Pour the mixture into a round-bottom flask.",
      "Add boiling chips to prevent bumping.",
      "Heat the flask gently with a Bunsen burner or hot plate.",
      "The component with the lowest boiling point evaporates first.",
      "Vapor rises into the condenser, where cold water condenses it back to liquid.",
      "Collect the purified liquid (distillate) in a separate flask.",
    ],
    equipment: ["Round-bottom flask", "Condenser", "Thermometer", "Heating mantle", "Receiving flask", "Boiling chips"],
    tips: [
      "Always add boiling chips BEFORE heating — never to a hot liquid.",
      "Keep the condenser water flowing from bottom to top for efficiency.",
      "Monitor the thermometer — temperature jumps indicate a new component boiling.",
    ],
    color: "#06b6d4",
  },
  {
    id: "filtration",
    name: "Filtration",
    icon: "🧊",
    category: "separation",
    description: "Separates solids from liquids by passing the mixture through filter paper.",
    steps: [
      "Fold filter paper into a cone shape.",
      "Place the cone in a funnel, wetting it to seal.",
      "Set the funnel over a collecting flask or beaker.",
      "Pour the mixture slowly into the filter.",
      "The liquid (filtrate) passes through; the solid (residue) stays on the paper.",
      "Wash the residue with a small amount of solvent to remove impurities.",
    ],
    equipment: ["Filter paper", "Funnel", "Beaker/Erlenmeyer flask", "Ring stand", "Stirring rod"],
    tips: [
      "Wet the filter paper before use to create a seal.",
      "Never fill the funnel more than 2/3 full.",
      "Use a stirring rod to guide the liquid down the inside of the funnel.",
    ],
    color: "#22c55e",
  },
  {
    id: "chromatography",
    name: "Chromatography",
    icon: "🌈",
    category: "separation",
    description: "Separates a mixture based on how strongly components stick to a stationary phase vs. dissolve in a mobile phase.",
    steps: [
      "Draw a pencil line near the bottom of the chromatography paper.",
      "Place a small spot of the mixture on the line.",
      "Suspend the paper in a solvent (mobile phase) below the spot line.",
      "The solvent rises by capillary action, carrying components at different rates.",
      "Different components travel different distances — separate spots appear.",
      "Calculate Rf values: distance traveled by spot ÷ distance traveled by solvent.",
    ],
    equipment: ["Chromatography paper", "Solvent (e.g. water or ethanol)", "Beaker with lid", "Capillary tube or toothpick", "Pencil"],
    tips: [
      "Use pencil — ink would also separate and contaminate results.",
      "Don't let the solvent touch the spot initially.",
      "Cover the beaker to keep the solvent vapor saturated.",
    ],
    color: "#a855f7",
  },
  {
    id: "titration",
    name: "Titration",
    icon: "💧",
    category: "analysis",
    description: "Determines the concentration of a solution by reacting it with a standard solution of known concentration.",
    steps: [
      "Fill a burette with the standard solution (titrant) of known concentration.",
      "Pipette a known volume of the unknown solution into a flask.",
      "Add 2-3 drops of indicator (e.g. phenolphthalein).",
      "Slowly add titrant from the burette while swirling the flask.",
      "Stop when the indicator changes color (endpoint).",
      "Record the volume of titrant used. Calculate concentration using C₁V₁ = C₂V₂.",
    ],
    equipment: ["Burette", "Pipette", "Conical flask", "Indicator", "White tile", "Wash bottle"],
    tips: [
      "Rinse the burette with the titrant solution first.",
      "Read the burette at eye level from the bottom of the meniscus.",
      "Add titrant dropwise near the endpoint for precision.",
      "Repeat at least 3 times for concordant results (within 0.1 mL).",
    ],
    color: "#f97316",
  },
  {
    id: "crystallization",
    name: "Crystallization",
    icon: "💎",
    category: "preparation",
    description: "Purifies a solid by dissolving it in hot solvent, then cooling slowly to form pure crystals.",
    steps: [
      "Dissolve the impure solid in the minimum amount of hot solvent.",
      "Filter the hot solution to remove insoluble impurities.",
      "Allow the solution to cool slowly to room temperature.",
      "Pure crystals form as the solution becomes supersaturated.",
      "Filter the crystals using vacuum filtration.",
      "Wash with cold solvent and dry.",
    ],
    equipment: ["Hot plate", "Beaker", "Filter flask", "Buchner funnel", "Vacuum pump", "Ice bath"],
    tips: [
      "Cool slowly for larger, purer crystals.",
      "Use the minimum hot solvent — too much reduces yield.",
      "Scratch the flask side to seed crystal formation if needed.",
    ],
    color: "#3b82f6",
  },
  {
    id: "extraction",
    name: "Solvent Extraction",
    icon: "🫗",
    category: "separation",
    description: "Separates compounds based on their solubility in two immiscible solvents (typically water and organic).",
    steps: [
      "Place the mixture in a separating funnel.",
      "Add an immiscible solvent (e.g. ether to an aqueous mixture).",
      "Stopper and invert the funnel, opening the stopcock to release pressure.",
      "Shake gently several times, venting each time.",
      "Allow layers to separate completely.",
      "Drain the lower layer through the stopcock; pour out the upper layer.",
    ],
    equipment: ["Separating funnel", "Ring stand", "Two solvents", "Beakers", "Venting stopper"],
    tips: [
      "Always vent the funnel after shaking — pressure can build up.",
      "Point the stopcock away from yourself and others when venting.",
      "The denser solvent forms the bottom layer (usually water).",
    ],
    color: "#ec4899",
  },
];

const CATEGORIES: { id: LabTechnique["category"]; label: string; icon: string }[] = [
  { id: "separation", label: "Separation", icon: "🧹" },
  { id: "analysis", label: "Analysis", icon: "🔬" },
  { id: "preparation", label: "Preparation", icon: "⚗️" },
];

// ─── Component ──────────────────────────────────────────────────────────────

export function LabTechniquesGuide() {
  const [activeId, setActiveId] = useState(TECHNIQUES[0].id);
  const [filter, setFilter] = useState<LabTechnique["category"] | "all">("all");

  const filtered = filter === "all" ? TECHNIQUES : TECHNIQUES.filter((t) => t.category === filter);
  const active = TECHNIQUES.find((t) => t.id === activeId)!;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/10 ring-1 ring-cyan-400/40">
          <span className="text-2xl">🔬</span>
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Lab Techniques Guide</h1>
          <p className="text-sm text-muted-foreground">
            Step-by-step guides for essential chemistry lab techniques
          </p>
        </div>
      </div>

      {/* Category filter */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilter("all")}
          className={cn(
            "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
            filter === "all" ? "border-primary bg-primary/15 text-primary" : "border-border/60 bg-card/50 text-muted-foreground"
          )}
        >
          All ({TECHNIQUES.length})
        </button>
        {CATEGORIES.map((cat) => {
          const count = TECHNIQUES.filter((t) => t.category === cat.id).length;
          return (
            <button
              key={cat.id}
              onClick={() => setFilter(cat.id)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                filter === cat.id ? "border-primary bg-primary/15 text-primary" : "border-border/60 bg-card/50 text-muted-foreground"
              )}
            >
              {cat.icon} {cat.label} ({count})
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* LEFT: technique list */}
        <div className="space-y-2">
          {filtered.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveId(t.id)}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all",
                activeId === t.id ? "border-primary bg-primary/10" : "border-border/40 bg-background/30"
              )}
              style={activeId === t.id ? { borderColor: t.color } : undefined}
            >
              <span className="text-2xl">{t.icon}</span>
              <div>
                <div className="text-sm font-bold" style={{ color: activeId === t.id ? t.color : undefined }}>{t.name}</div>
                <div className="text-[10px] text-muted-foreground">{t.category}</div>
              </div>
            </button>
          ))}
        </div>

        {/* RIGHT: technique detail */}
        <div className="space-y-4">
          {/* Description card */}
          <div className="rounded-2xl border border-border/60 bg-card/60 p-5" style={{ borderColor: `${active.color}40` }}>
            <div className="flex items-center gap-3">
              <span className="text-4xl">{active.icon}</span>
              <div>
                <h2 className="text-xl font-bold" style={{ color: active.color }}>{active.name}</h2>
                <p className="text-sm text-muted-foreground">{active.description}</p>
              </div>
            </div>
          </div>

          {/* Steps */}
          <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
            <h3 className="mb-3 flex items-center gap-2 text-base font-bold">
              📝 Step-by-Step Procedure
            </h3>
            <div className="space-y-2">
              {active.steps.map((step, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                    style={{ backgroundColor: `${active.color}20`, color: active.color }}
                  >
                    {i + 1}
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">{step}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Equipment + Tips */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-border/60 bg-card/50 p-4">
              <h3 className="mb-2 text-sm font-bold">🔧 Equipment Needed</h3>
              <div className="flex flex-wrap gap-1.5">
                {active.equipment.map((eq) => (
                  <span key={eq} className="rounded-full border border-border/40 bg-background/40 px-2.5 py-0.5 text-xs font-medium">
                    {eq}
                  </span>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
              <h3 className="mb-2 text-sm font-bold text-amber-400">💡 Pro Tips</h3>
              <ul className="space-y-1.5">
                {active.tips.map((tip, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                    <span className="text-amber-400">▸</span>
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
