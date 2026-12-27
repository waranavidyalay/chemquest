"use client";

import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";

// ─── Standard Reduction Potentials ──────────────────────────────────────────

interface RedoxHalf {
  id: string;
  equation: string;
  potential: number; // volts
  category: "oxidizing" | "reducing";
  electrons: number;
}

const HALF_REACTIONS: RedoxHalf[] = [
  { id: "f2", equation: "F₂ + 2e⁻ → 2F⁻", potential: 2.87, category: "oxidizing", electrons: 2 },
  { id: "o3", equation: "O₃ + 2H⁺ + 2e⁻ → O₂ + H₂O", potential: 2.07, category: "oxidizing", electrons: 2 },
  { id: "h2o2", equation: "H₂O₂ + 2H⁺ + 2e⁻ → 2H₂O", potential: 1.78, category: "oxidizing", electrons: 2 },
  { id: "mno4", equation: "MnO₄⁻ + 8H⁺ + 5e⁻ → Mn²⁺ + 4H₂O", potential: 1.51, category: "oxidizing", electrons: 5 },
  { id: "au", equation: "Au³⁺ + 3e⁻ → Au", potential: 1.50, category: "oxidizing", electrons: 3 },
  { id: "cl2", equation: "Cl₂ + 2e⁻ → 2Cl⁻", potential: 1.36, category: "oxidizing", electrons: 2 },
  { id: "cr2o7", equation: "Cr₂O₇²⁻ + 14H⁺ + 6e⁻ → 2Cr³⁺ + 7H₂O", potential: 1.33, category: "oxidizing", electrons: 6 },
  { id: "o2", equation: "O₂ + 4H⁺ + 4e⁻ → 2H₂O", potential: 1.23, category: "oxidizing", electrons: 4 },
  { id: "br2", equation: "Br₂ + 2e⁻ → 2Br⁻", potential: 1.07, category: "oxidizing", electrons: 2 },
  { id: "ag", equation: "Ag⁺ + e⁻ → Ag", potential: 0.80, category: "oxidizing", electrons: 1 },
  { id: "fe3", equation: "Fe³⁺ + e⁻ → Fe²⁺", potential: 0.77, category: "oxidizing", electrons: 1 },
  { id: "i2", equation: "I₂ + 2e⁻ → 2I⁻", potential: 0.54, category: "oxidizing", electrons: 2 },
  { id: "cu2", equation: "Cu²⁺ + 2e⁻ → Cu", potential: 0.34, category: "oxidizing", electrons: 2 },
  { id: "h", equation: "2H⁺ + 2e⁻ → H₂", potential: 0.00, category: "oxidizing", electrons: 2 },
  { id: "pb2", equation: "Pb²⁺ + 2e⁻ → Pb", potential: -0.13, category: "reducing", electrons: 2 },
  { id: "sn2", equation: "Sn²⁺ + 2e⁻ → Sn", potential: -0.14, category: "reducing", electrons: 2 },
  { id: "ni2", equation: "Ni²⁺ + 2e⁻ → Ni", potential: -0.26, category: "reducing", electrons: 2 },
  { id: "fe2", equation: "Fe²⁺ + 2e⁻ → Fe", potential: -0.44, category: "reducing", electrons: 2 },
  { id: "zn2", equation: "Zn²⁺ + 2e⁻ → Zn", potential: -0.76, category: "reducing", electrons: 2 },
  { id: "al3", equation: "Al³⁺ + 3e⁻ → Al", potential: -1.66, category: "reducing", electrons: 3 },
  { id: "mg2", equation: "Mg²⁺ + 2e⁻ → Mg", potential: -2.37, category: "reducing", electrons: 2 },
  { id: "na", equation: "Na⁺ + e⁻ → Na", potential: -2.71, category: "reducing", electrons: 1 },
  { id: "li", equation: "Li⁺ + e⁻ → Li", potential: -3.04, category: "reducing", electrons: 1 },
];

const CONCEPTS: { icon: string; title: string; body: string }[] = [
  { icon: "⚡", title: "Redox Reactions", body: "Reduction-Oxidation: one species loses electrons (oxidation), another gains them (reduction). OIL RIG — Oxidation Is Loss, Reduction Is Gain." },
  { icon: "🔋", title: "Galvanic Cells", body: "Two half-cells connected by a salt bridge. Spontaneous redox reaction generates electricity. The higher E° is the cathode (reduction), the lower E° is the anode (oxidation)." },
  { icon: "🔌", title: "Electrolytic Cells", body: "Non-spontaneous — requires external voltage. Used in electroplating, water splitting, and aluminum production. The battery forces the reaction." },
  { icon: "📊", title: "Standard Potential (E°)", body: "Measures how easily a species is reduced. Positive E° = strong oxidizer. Negative E° = strong reducer. E°cell = E°cathode − E°anode." },
  { icon: "🔗", title: "Oxidation States", body: "Track electron transfer with oxidation numbers. Free elements = 0, ions = charge, O = −2 (usually), H = +1 (usually). The total must equal the compound charge." },
  { icon: "⚖️", title: "Balancing Redox", body: "Balance electrons lost and gained. In acidic: add H₂O to balance O, H⁺ to balance H. In basic: add OH⁻ last. Ensure electrons cancel." },
];

// ─── Component ──────────────────────────────────────────────────────────────

export function ElectrochemistryExplorer() {
  const [anodeId, setAnodeId] = useState("zn2");
  const [cathodeId, setCathodeId] = useState("cu2");

  const anode = HALF_REACTIONS.find((h) => h.id === anodeId)!;
  const cathode = HALF_REACTIONS.find((h) => h.id === cathodeId)!;

  const cellPotential = useMemo(() => {
    return cathode.potential - anode.potential;
  }, [anode, cathode]);

  const isSpontaneous = cellPotential > 0;
  const n = Math.min(anode.electrons, cathode.electrons);
  const deltaG = -n * 96485 * cellPotential / 1000; // kJ/mol

  const sortedByPotential = useMemo(() => {
    return [...HALF_REACTIONS].sort((a, b) => b.potential - a.potential);
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/20 to-rose-500/10 ring-1 ring-amber-400/40">
          <span className="text-2xl">⚡</span>
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Electrochemistry Explorer</h1>
          <p className="text-sm text-muted-foreground">
            Build galvanic cells, explore standard reduction potentials, and learn redox
          </p>
        </div>
      </div>

      {/* Galvanic Cell Builder */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
        <h2 className="mb-4 text-lg font-bold">🔋 Galvanic Cell Builder</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Select the anode (oxidation) and cathode (reduction) half-reactions. The cell potential is calculated automatically.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          {/* Anode */}
          <div>
            <label className="mb-2 block text-xs font-bold uppercase text-rose-400">
              ⬆ Anode (Oxidation)
            </label>
            <select
              value={anodeId}
              onChange={(e) => setAnodeId(e.target.value)}
              className="h-10 w-full rounded-lg border border-border/60 bg-background/40 px-3 text-sm"
            >
              {HALF_REACTIONS.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.equation} (E° = {h.potential > 0 ? "+" : ""}{h.potential}V)
                </option>
              ))}
            </select>
          </div>

          {/* Cathode */}
          <div>
            <label className="mb-2 block text-xs font-bold uppercase text-cyan-400">
              ⬇ Cathode (Reduction)
            </label>
            <select
              value={cathodeId}
              onChange={(e) => setCathodeId(e.target.value)}
              className="h-10 w-full rounded-lg border border-border/60 bg-background/40 px-3 text-sm"
            >
              {HALF_REACTIONS.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.equation} (E° = {h.potential > 0 ? "+" : ""}{h.potential}V)
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Results */}
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className={cn(
            "rounded-xl border p-4 text-center",
            isSpontaneous
              ? "border-emerald-500/30 bg-emerald-500/5"
              : "border-rose-500/30 bg-rose-500/5"
          )}>
            <div className="text-[10px] font-bold uppercase text-muted-foreground">Cell Potential</div>
            <div className={cn(
              "text-3xl font-black tabular-nums",
              isSpontaneous ? "text-emerald-400" : "text-rose-400"
            )}>
              {cellPotential > 0 ? "+" : ""}{cellPotential.toFixed(2)} V
            </div>
          </div>
          <div className={cn(
            "rounded-xl border p-4 text-center",
            isSpontaneous
              ? "border-emerald-500/30 bg-emerald-500/5"
              : "border-rose-500/30 bg-rose-500/5"
          )}>
            <div className="text-[10px] font-bold uppercase text-muted-foreground">Spontaneity</div>
            <div className={cn(
              "text-xl font-bold",
              isSpontaneous ? "text-emerald-400" : "text-rose-400"
            )}>
              {isSpontaneous ? "✓ Spontaneous" : "✗ Non-spontaneous"}
            </div>
          </div>
          <div className="rounded-xl border border-border/60 bg-background/40 p-4 text-center">
            <div className="text-[10px] font-bold uppercase text-muted-foreground">ΔG (Gibbs Free Energy)</div>
            <div className="text-xl font-bold tabular-nums text-amber-400">
              {deltaG > 0 ? "+" : ""}{deltaG.toFixed(0)} kJ/mol
            </div>
          </div>
        </div>

        {/* Half-reaction display */}
        <div className="mt-4 rounded-xl border border-border/60 bg-slate-950 p-4">
          <div className="space-y-2 font-mono text-sm">
            <div className="text-cyan-400">
              Cathode (reduction): {cathode.equation}
            </div>
            <div className="text-rose-400">
              Anode (oxidation): {anode.equation.replace("→", "←")}
            </div>
            <div className="border-t border-border/40 pt-2 text-foreground">
              Overall: {cathode.equation.split(" + ")[0]}... || ...{anode.equation.split(" → ")[1]}
            </div>
            <div className="text-xs text-muted-foreground">
              E°cell = E°cathode − E°anode = ({cathode.potential > 0 ? "+" : ""}{cathode.potential}) − ({anode.potential > 0 ? "+" : ""}{anode.potential}) = {cellPotential > 0 ? "+" : ""}{cellPotential.toFixed(2)} V
            </div>
            <div className="text-xs text-muted-foreground">
              ΔG = −nFE° = −({n})(96,485)({cellPotential.toFixed(2)}) = {deltaG > 0 ? "+" : ""}{deltaG.toFixed(0)} kJ/mol
            </div>
          </div>
        </div>
      </div>

      {/* Standard Reduction Potential Table */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
        <h2 className="mb-4 text-lg font-bold">📊 Standard Reduction Potentials (25°C, 1M)</h2>
        <div className="overflow-x-auto cv-scroll">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/60 text-[11px] uppercase text-muted-foreground">
                <th className="px-3 py-2 text-left font-medium">Half-Reaction</th>
                <th className="px-3 py-2 text-right font-medium">E° (V)</th>
                <th className="px-3 py-2 text-center font-medium">Type</th>
              </tr>
            </thead>
            <tbody>
              {sortedByPotential.map((h) => (
                <tr
                  key={h.id}
                  className={cn(
                    "border-b border-border/30 hover:bg-card/40",
                    h.id === anodeId && "bg-rose-500/10",
                    h.id === cathodeId && "bg-cyan-500/10"
                  )}
                >
                  <td className="px-3 py-2 font-mono text-xs">
                    {h.equation}
                    {h.id === anodeId && <span className="ml-2 text-rose-400">← Anode</span>}
                    {h.id === cathodeId && <span className="ml-2 text-cyan-400">← Cathode</span>}
                  </td>
                  <td className={cn(
                    "px-3 py-2 text-right font-bold tabular-nums",
                    h.potential > 0 ? "text-emerald-400" : "text-amber-400"
                  )}>
                    {h.potential > 0 ? "+" : ""}{h.potential.toFixed(2)}
                  </td>
                  <td className="px-3 py-2 text-center">
                    <span className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-bold",
                      h.category === "oxidizing"
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-amber-500/15 text-amber-300"
                    )}>
                      {h.category === "oxidizing" ? "Oxidizer" : "Reducer"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex items-center gap-4 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-rose-500/30" /> Selected as Anode
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-cyan-500/30" /> Selected as Cathode
          </span>
          <span>Higher E° → stronger oxidizer (cathode)</span>
          <span>Lower E° → stronger reducer (anode)</span>
        </div>
      </div>

      {/* OIL RIG visualization */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-5">
          <div className="text-3xl">⬆️</div>
          <h3 className="mt-2 text-lg font-bold text-rose-300">Oxidation</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            <span className="font-bold text-rose-400">OIL</span> — Oxidation Is Loss (of electrons)
          </p>
          <div className="mt-3 font-mono text-sm">
            <div className="text-rose-300">Zn → Zn²⁺ + 2e⁻</div>
            <div className="text-xs text-muted-foreground">Zinc loses 2 electrons</div>
          </div>
        </div>
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-5">
          <div className="text-3xl">⬇️</div>
          <h3 className="mt-2 text-lg font-bold text-cyan-300">Reduction</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            <span className="font-bold text-cyan-400">RIG</span> — Reduction Is Gain (of electrons)
          </p>
          <div className="mt-3 font-mono text-sm">
            <div className="text-cyan-300">Cu²⁺ + 2e⁻ → Cu</div>
            <div className="text-xs text-muted-foreground">Copper gains 2 electrons</div>
          </div>
        </div>
      </div>

      {/* Concept cards */}
      <div>
        <h2 className="mb-4 text-lg font-bold">Key Electrochemistry Concepts</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CONCEPTS.map((c) => (
            <div key={c.title} className="rounded-xl border border-border/60 bg-card/50 p-4">
              <div className="mb-2 text-2xl">{c.icon}</div>
              <h3 className="text-sm font-bold">{c.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{c.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
