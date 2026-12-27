"use client";

import { useState, useMemo } from "react";
import { ELEMENTS, getElement } from "@/lib/chem/elements";
import { cn } from "@/lib/utils";

// ─── Bond Energy Data (kJ/mol) ──────────────────────────────────────────────

interface BondData {
  bond: string;
  energy: number; // kJ/mol
  type: "single" | "double" | "triple";
  category: "nonpolar" | "polar" | "ionic";
}

const BOND_ENERGIES: BondData[] = [
  { bond: "C–C", energy: 347, type: "single", category: "nonpolar" },
  { bond: "C=C", energy: 614, type: "double", category: "nonpolar" },
  { bond: "C≡C", energy: 839, type: "triple", category: "nonpolar" },
  { bond: "C–H", energy: 413, type: "single", category: "polar" },
  { bond: "C–O", energy: 358, type: "single", category: "polar" },
  { bond: "C=O", energy: 799, type: "double", category: "polar" },
  { bond: "C–N", energy: 305, type: "single", category: "polar" },
  { bond: "C≡N", energy: 891, type: "triple", category: "polar" },
  { bond: "C–Cl", energy: 339, type: "single", category: "polar" },
  { bond: "C–F", energy: 485, type: "single", category: "polar" },
  { bond: "C–Br", energy: 276, type: "single", category: "polar" },
  { bond: "C–I", energy: 240, type: "single", category: "polar" },
  { bond: "H–H", energy: 436, type: "single", category: "nonpolar" },
  { bond: "O–H", energy: 467, type: "single", category: "polar" },
  { bond: "O=O", energy: 498, type: "double", category: "nonpolar" },
  { bond: "N–H", energy: 391, type: "single", category: "polar" },
  { bond: "N≡N", energy: 941, type: "triple", category: "nonpolar" },
  { bond: "N–N", energy: 163, type: "single", category: "nonpolar" },
  { bond: "H–F", energy: 567, type: "single", category: "polar" },
  { bond: "H–Cl", energy: 431, type: "single", category: "polar" },
  { bond: "H–Br", energy: 366, type: "single", category: "polar" },
  { bond: "H–I", energy: 299, type: "single", category: "polar" },
  { bond: "Cl–Cl", energy: 243, type: "single", category: "nonpolar" },
  { bond: "Br–Br", energy: 193, type: "single", category: "nonpolar" },
  { bond: "F–F", energy: 159, type: "single", category: "nonpolar" },
  { bond: "I–I", energy: 151, type: "single", category: "nonpolar" },
  { bond: "O–O", energy: 146, type: "single", category: "nonpolar" },
  { bond: "S–H", energy: 363, type: "single", category: "polar" },
  { bond: "S=O", energy: 523, type: "double", category: "polar" },
  { bond: "P–H", energy: 322, type: "single", category: "polar" },
  { bond: "Si–O", energy: 452, type: "single", category: "polar" },
];

const CATEGORY_COLORS: Record<BondData["category"], string> = {
  nonpolar: "#94a3b8",
  polar: "#a855f7",
  ionic: "#f43f5e",
};

const CATEGORY_LABELS: Record<BondData["category"], string> = {
  nonpolar: "Nonpolar Covalent",
  polar: "Polar Covalent",
  ionic: "Ionic",
};

const TYPE_LABELS: Record<BondData["type"], string> = {
  single: "Single",
  double: "Double",
  triple: "Triple",
};

// ─── Component ──────────────────────────────────────────────────────────────

export function BondEnergyExplorer() {
  const [filter, setFilter] = useState<"all" | BondData["category"]>("all");
  const [sortBy, setSortBy] = useState<"energy" | "bond">("energy");
  const [search, setSearch] = useState("");

  // Polarity calculator state
  const [elem1, setElem1] = useState("H");
  const [elem2, setElem2] = useState("O");

  const element1 = getElement(ELEMENTS.find((e) => e.symbol === elem1)?.z ?? 0);
  const element2 = getElement(ELEMENTS.find((e) => e.symbol === elem2)?.z ?? 0);

  const enDiff = useMemo(() => {
    if (!element1?.electronegativity || !element2?.electronegativity) return null;
    return Math.abs(element1.electronegativity - element2.electronegativity);
  }, [element1, element2]);

  const bondType = useMemo(() => {
    if (enDiff === null) return null;
    if (enDiff < 0.4) return { type: "nonpolar", label: "Nonpolar Covalent", color: "#94a3b8", percent: (enDiff / 0.4) * 50 };
    if (enDiff < 1.7) return { type: "polar", label: "Polar Covalent", color: "#a855f7", percent: 40 + (enDiff - 0.4) / 1.3 * 35 };
    return { type: "ionic", label: "Ionic", color: "#f43f5e", percent: 75 + Math.min(25, (enDiff - 1.7) * 15) };
  }, [enDiff]);

  const filteredBonds = useMemo(() => {
    let result = BOND_ENERGIES;
    if (filter !== "all") result = result.filter((b) => b.category === filter);
    if (search) {
      const q = search.toLowerCase();
      result = result.filter((b) => b.bond.toLowerCase().includes(q));
    }
    if (sortBy === "energy") result = [...result].sort((a, b) => b.energy - a.energy);
    else result = [...result].sort((a, b) => a.bond.localeCompare(b.bond));
    return result;
  }, [filter, sortBy, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-rose-500/10 ring-1 ring-violet-400/40">
          <span className="text-2xl">🔗</span>
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Bond Energy & Polarity Explorer</h1>
          <p className="text-sm text-muted-foreground">
            Explore bond energies, bond types, and electronegativity-based polarity
          </p>
        </div>
      </div>

      {/* Polarity Calculator */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
        <h2 className="mb-4 text-lg font-bold">⚡ Bond Polarity Calculator</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Select two elements to calculate electronegativity difference and determine bond type.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          {/* Element 1 */}
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-muted-foreground">Element 1</label>
            <select
              value={elem1}
              onChange={(e) => setElem1(e.target.value)}
              className="h-10 w-full rounded-lg border border-border/60 bg-background/40 px-3 text-sm"
            >
              {ELEMENTS.filter((e) => e.electronegativity != null).map((e) => (
                <option key={e.z} value={e.symbol}>
                  {e.symbol} — {e.name} (EN = {e.electronegativity})
                </option>
              ))}
            </select>
          </div>
          {/* Element 2 */}
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-muted-foreground">Element 2</label>
            <select
              value={elem2}
              onChange={(e) => setElem2(e.target.value)}
              className="h-10 w-full rounded-lg border border-border/60 bg-background/40 px-3 text-sm"
            >
              {ELEMENTS.filter((e) => e.electronegativity != null).map((e) => (
                <option key={e.z} value={e.symbol}>
                  {e.symbol} — {e.name} (EN = {e.electronegativity})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Results */}
        {element1 && element2 && enDiff !== null && bondType && (
          <div className="mt-4 space-y-3">
            {/* Bond visualization */}
            <div className="flex items-center justify-center gap-4 rounded-xl border border-border/40 bg-slate-950 p-4">
              <div className="flex flex-col items-center gap-1">
                <div
                  className="flex h-14 w-14 items-center justify-center rounded-full text-2xl font-black"
                  style={{ backgroundColor: `${element1.color}30`, color: element1.color === "#ffffff" ? "#e5e7eb" : element1.color, border: `2px solid ${element1.color}60` }}
                >
                  {element1.symbol}
                </div>
                <span className="text-[10px] text-muted-foreground">EN = {element1.electronegativity}</span>
              </div>

              {/* Bond */}
              <div className="flex flex-col items-center gap-1">
                <div
                  className="h-1 w-16 rounded-full"
                  style={{ backgroundColor: bondType.color }}
                />
                <div
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: bondType.color }}
                />
                <span className="text-[10px] font-bold" style={{ color: bondType.color }}>
                  ΔEN = {enDiff.toFixed(2)}
                </span>
              </div>

              <div className="flex flex-col items-center gap-1">
                <div
                  className="flex h-14 w-14 items-center justify-center rounded-full text-2xl font-black"
                  style={{ backgroundColor: `${element2.color}30`, color: element2.color === "#ffffff" ? "#e5e7eb" : element2.color, border: `2px solid ${element2.color}60` }}
                >
                  {element2.symbol}
                </div>
                <span className="text-[10px] text-muted-foreground">EN = {element2.electronegativity}</span>
              </div>
            </div>

            {/* Polarity scale */}
            <div className="rounded-xl border border-border/40 bg-background/30 p-4">
              <div className="mb-2 flex items-center justify-between text-xs font-bold">
                <span>Bond Type</span>
                <span style={{ color: bondType.color }}>{bondType.label}</span>
              </div>
              {/* Scale bar */}
              <div className="relative h-6 w-full rounded-full overflow-hidden" style={{ background: "linear-gradient(to right, #94a3b8 0%, #a855f7 40%, #f43f5e 75%, #f43f5e 100%)" }}>
                <div
                  className="absolute top-0 h-full w-1 bg-white shadow-lg transition-all"
                  style={{ left: `${bondType.percent}%` }}
                />
              </div>
              <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
                <span>Nonpolar (ΔEN &lt; 0.4)</span>
                <span>Polar (0.4–1.7)</span>
                <span>Ionic (&gt; 1.7)</span>
              </div>
            </div>

            {/* Electron shift indicator */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
                <div className="text-[10px] font-bold uppercase text-amber-400">δ⁻ (partial negative)</div>
                <div className="text-sm font-bold">
                  {enDiff > 0 ? (element1.electronegativity! > element2.electronegativity! ? element1.symbol : element2.symbol) : "—"}
                </div>
                <div className="text-[10px] text-muted-foreground">Pulls electrons more</div>
              </div>
              <div className="rounded-lg border border-sky-500/30 bg-sky-500/5 p-3">
                <div className="text-[10px] font-bold uppercase text-sky-400">δ⁺ (partial positive)</div>
                <div className="text-sm font-bold">
                  {enDiff > 0 ? (element1.electronegativity! > element2.electronegativity! ? element2.symbol : element1.symbol) : "—"}
                </div>
                <div className="text-[10px] text-muted-foreground">Loses electron density</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bond Energy Table */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
        <h2 className="mb-4 text-lg font-bold">📊 Bond Energy Table (kJ/mol)</h2>

        {/* Controls */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {/* Search */}
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search bonds…"
            className="h-9 w-32 rounded-lg border border-border/60 bg-background/40 px-3 text-sm"
          />
          {/* Category filter */}
          {(["all", "nonpolar", "polar", "ionic"] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                filter === cat
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border/60 bg-card/50 text-muted-foreground"
              )}
            >
              {cat === "all" ? "All" : CATEGORY_LABELS[cat]}
            </button>
          ))}
          {/* Sort */}
          <div className="ml-auto flex items-center gap-1 text-xs">
            <span className="text-muted-foreground">Sort:</span>
            <button
              onClick={() => setSortBy("energy")}
              className={cn("rounded px-2 py-0.5", sortBy === "energy" ? "bg-primary/15 text-primary" : "text-muted-foreground")}
            >
              Energy ↓
            </button>
            <button
              onClick={() => setSortBy("bond")}
              className={cn("rounded px-2 py-0.5", sortBy === "bond" ? "bg-primary/15 text-primary" : "text-muted-foreground")}
            >
              A–Z
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto cv-scroll">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/60 text-[11px] uppercase text-muted-foreground">
                <th className="px-3 py-2 text-left font-medium">Bond</th>
                <th className="px-3 py-2 text-right font-medium">Energy (kJ/mol)</th>
                <th className="px-3 py-2 text-center font-medium">Type</th>
                <th className="px-3 py-2 text-center font-medium">Category</th>
                <th className="px-3 py-2 text-left font-medium">Energy Bar</th>
              </tr>
            </thead>
            <tbody>
              {filteredBonds.map((b) => (
                <tr key={b.bond} className="border-b border-border/30 hover:bg-card/40">
                  <td className="px-3 py-2 font-mono font-bold text-sm">{b.bond}</td>
                  <td className="px-3 py-2 text-right tabular-nums font-bold">{b.energy}</td>
                  <td className="px-3 py-2 text-center">
                    <span className="rounded-full px-2 py-0.5 text-[10px] font-medium" style={{ backgroundColor: `${b.type === "triple" ? "#f97316" : b.type === "double" ? "#eab308" : "#22c55e"}20`, color: b.type === "triple" ? "#f97316" : b.type === "double" ? "#eab308" : "#22c55e" }}>
                      {TYPE_LABELS[b.type]}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-center">
                    <span className="rounded-full px-2 py-0.5 text-[10px] font-medium" style={{ backgroundColor: `${CATEGORY_COLORS[b.category]}20`, color: CATEGORY_COLORS[b.category] }}>
                      {CATEGORY_LABELS[b.category]}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <div className="h-2 w-24 rounded-full bg-background/40">
                      <div
                        className="h-2 rounded-full"
                        style={{ width: `${(b.energy / 941) * 100}%`, backgroundColor: CATEGORY_COLORS[b.category] }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">
          {filteredBonds.length} bonds shown · energy values at 25°C · higher energy = stronger bond
        </p>
      </div>

      {/* Concept cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <ConceptCard icon="⚡" title="Electronegativity" body="EN measures how strongly an atom attracts electrons. F is highest (4.0), Cs/Fr lowest (0.7). The difference (ΔEN) determines bond polarity." />
        <ConceptCard icon="🔗" title="Bond Energy" body="Energy required to break a bond. Triple bonds (C≡C: 839) are stronger than double (C=C: 614) which are stronger than single (C–C: 347)." />
        <ConceptCard icon="📊" title="ΔEN Ranges" body="ΔEN < 0.4: nonpolar covalent (equal sharing). 0.4–1.7: polar covalent (unequal sharing). > 1.7: ionic (electron transfer)." />
        <ConceptCard icon="💧" title="Polar Molecules" body="A polar BOND doesn't mean a polar MOLECULE. CO₂ has two polar C=O bonds but is nonpolar because they cancel out (linear shape)." />
        <ConceptCard icon="❄️" title="Bond Length" body="Shorter bonds are stronger. Triple bonds are shortest and strongest. Single bonds are longest and weakest. Bond length ∝ 1/bond energy." />
        <ConceptCard icon="🧲" title="Intermolecular Forces" body="Stronger bond polarity → stronger dipole-dipole and hydrogen bonds. H-bonds (N–H, O–H, F–H) give water its unique properties." />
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
