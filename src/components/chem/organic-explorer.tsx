"use client";

import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";

// ─── Data ────────────────────────────────────────────────────────────────────

interface FunctionalGroup {
  id: string;
  name: string;
  formula: string;
  suffix: string;
  example: string;
  exampleName: string;
  color: string;
  description: string;
  atoms: { symbol: string; pos: [number, number]; bondTo?: string }[];
  bonds: { a: number; b: number; order: number }[];
}

const FUNCTIONAL_GROUPS: FunctionalGroup[] = [
  {
    id: "alkane",
    name: "Alkane",
    formula: "CₙH₂ₙ₊₂",
    suffix: "-ane",
    example: "CH₄",
    exampleName: "Methane",
    color: "#64748b",
    description: "Single C–C bonds only. Saturated hydrocarbons. The simplest organic compounds.",
    atoms: [
      { symbol: "C", pos: [50, 50] },
      { symbol: "H", pos: [50, 20] },
      { symbol: "H", pos: [80, 65] },
      { symbol: "H", pos: [50, 80] },
      { symbol: "H", pos: [20, 65] },
    ],
    bonds: [
      { a: 0, b: 1, order: 1 }, { a: 0, b: 2, order: 1 }, { a: 0, b: 3, order: 1 }, { a: 0, b: 4, order: 1 },
    ],
  },
  {
    id: "alkene",
    name: "Alkene",
    formula: "CₙH₂ₙ",
    suffix: "-ene",
    example: "C₂H₄",
    exampleName: "Ethylene",
    color: "#22c55e",
    description: "Contains a C=C double bond. Unsaturated hydrocarbons used in plastics.",
    atoms: [
      { symbol: "C", pos: [35, 50] }, { symbol: "C", pos: [65, 50] },
      { symbol: "H", pos: [35, 20] }, { symbol: "H", pos: [65, 20] },
      { symbol: "H", pos: [35, 80] }, { symbol: "H", pos: [65, 80] },
    ],
    bonds: [
      { a: 0, b: 1, order: 2 }, { a: 0, b: 2, order: 1 }, { a: 1, b: 3, order: 1 },
      { a: 0, b: 4, order: 1 }, { a: 1, b: 5, order: 1 },
    ],
  },
  {
    id: "alkyne",
    name: "Alkyne",
    formula: "CₙH₂ₙ₋₂",
    suffix: "-yne",
    example: "C₂H₂",
    exampleName: "Acetylene",
    color: "#eab308",
    description: "Contains a C≡C triple bond. Used in welding torches.",
    atoms: [
      { symbol: "C", pos: [35, 50] }, { symbol: "C", pos: [65, 50] },
      { symbol: "H", pos: [15, 50] }, { symbol: "H", pos: [85, 50] },
    ],
    bonds: [
      { a: 0, b: 1, order: 3 }, { a: 0, b: 2, order: 1 }, { a: 1, b: 3, order: 1 },
    ],
  },
  {
    id: "alcohol",
    name: "Alcohol",
    formula: "R–OH",
    suffix: "-ol",
    example: "CH₃CH₂OH",
    exampleName: "Ethanol",
    color: "#06b6d4",
    description: "Contains an –OH group. Found in drinks, fuels, and sanitizers.",
    atoms: [
      { symbol: "R", pos: [25, 50] }, { symbol: "O", pos: [55, 50] }, { symbol: "H", pos: [80, 50] },
    ],
    bonds: [{ a: 0, b: 1, order: 1 }, { a: 1, b: 2, order: 1 }],
  },
  {
    id: "aldehyde",
    name: "Aldehyde",
    formula: "R–CHO",
    suffix: "-al",
    example: "CH₃CHO",
    exampleName: "Acetaldehyde",
    color: "#f97316",
    description: "Contains a –CHO group with C=O at the chain end. Found in fragrances.",
    atoms: [
      { symbol: "R", pos: [20, 50] }, { symbol: "C", pos: [50, 50] },
      { symbol: "O", pos: [50, 20] }, { symbol: "H", pos: [80, 50] },
    ],
    bonds: [{ a: 0, b: 1, order: 1 }, { a: 1, b: 2, order: 2 }, { a: 1, b: 3, order: 1 }],
  },
  {
    id: "ketone",
    name: "Ketone",
    formula: "R₂C=O",
    suffix: "-one",
    example: "CH₃COCH₃",
    exampleName: "Acetone",
    color: "#a855f7",
    description: "Contains C=O between two carbon groups. Solvents like nail polish remover.",
    atoms: [
      { symbol: "R", pos: [20, 50] }, { symbol: "C", pos: [50, 50] }, { symbol: "R", pos: [80, 50] },
      { symbol: "O", pos: [50, 20] },
    ],
    bonds: [{ a: 0, b: 1, order: 1 }, { a: 1, b: 2, order: 1 }, { a: 1, b: 3, order: 2 }],
  },
  {
    id: "carboxylic",
    name: "Carboxylic Acid",
    formula: "R–COOH",
    suffix: "-oic acid",
    example: "CH₃COOH",
    exampleName: "Acetic acid",
    color: "#ef4444",
    description: "Contains –COOH. Acids like vinegar (acetic acid) and citric acid.",
    atoms: [
      { symbol: "R", pos: [15, 50] }, { symbol: "C", pos: [45, 50] },
      { symbol: "O", pos: [45, 20] }, { symbol: "O", pos: [75, 50] }, { symbol: "H", pos: [90, 50] },
    ],
    bonds: [{ a: 0, b: 1, order: 1 }, { a: 1, b: 2, order: 2 }, { a: 1, b: 3, order: 1 }, { a: 3, b: 4, order: 1 }],
  },
  {
    id: "ester",
    name: "Ester",
    formula: "R–COO–R'",
    suffix: "-oate",
    example: "CH₃COOCH₃",
    exampleName: "Methyl acetate",
    color: "#ec4899",
    description: "Contains –COO– between two carbon groups. Gives fruits their sweet smells.",
    atoms: [
      { symbol: "R", pos: [10, 50] }, { symbol: "C", pos: [35, 50] },
      { symbol: "O", pos: [35, 20] }, { symbol: "O", pos: [65, 50] }, { symbol: "R", pos: [90, 50] },
    ],
    bonds: [{ a: 0, b: 1, order: 1 }, { a: 1, b: 2, order: 2 }, { a: 1, b: 3, order: 1 }, { a: 3, b: 4, order: 1 }],
  },
  {
    id: "amine",
    name: "Amine",
    formula: "R–NH₂",
    suffix: "-amine",
    example: "CH₃NH₂",
    exampleName: "Methylamine",
    color: "#3b82f6",
    description: "Contains –NH₂. Found in amino acids, proteins, and fishy smells.",
    atoms: [
      { symbol: "R", pos: [25, 50] }, { symbol: "N", pos: [55, 50] },
      { symbol: "H", pos: [80, 35] }, { symbol: "H", pos: [80, 65] },
    ],
    bonds: [{ a: 0, b: 1, order: 1 }, { a: 1, b: 2, order: 1 }, { a: 1, b: 3, order: 1 }],
  },
  {
    id: "amide",
    name: "Amide",
    formula: "R–CONH₂",
    suffix: "-amide",
    example: "CH₃CONH₂",
    exampleName: "Acetamide",
    color: "#14b8a6",
    description: "Contains –CONH₂. The peptide bonds that link amino acids in proteins.",
    atoms: [
      { symbol: "R", pos: [10, 50] }, { symbol: "C", pos: [35, 50] },
      { symbol: "O", pos: [35, 20] }, { symbol: "N", pos: [65, 50] },
      { symbol: "H", pos: [85, 35] }, { symbol: "H", pos: [85, 65] },
    ],
    bonds: [{ a: 0, b: 1, order: 1 }, { a: 1, b: 2, order: 2 }, { a: 1, b: 3, order: 1 }, { a: 3, b: 4, order: 1 }, { a: 3, b: 5, order: 1 }],
  },
  {
    id: "ether",
    name: "Ether",
    formula: "R–O–R'",
    suffix: "-oxy- / ether",
    example: "CH₃OCH₃",
    exampleName: "Dimethyl ether",
    color: "#94a3b8",
    description: "Contains C–O–C. Used as solvents and anesthetics (diethyl ether).",
    atoms: [
      { symbol: "R", pos: [20, 50] }, { symbol: "O", pos: [50, 50] }, { symbol: "R", pos: [80, 50] },
    ],
    bonds: [{ a: 0, b: 1, order: 1 }, { a: 1, b: 2, order: 1 }],
  },
  {
    id: "halide",
    name: "Halide",
    formula: "R–X",
    suffix: "-o- + halogen",
    example: "CH₃Cl",
    exampleName: "Chloromethane",
    color: "#84cc16",
    description: "Contains C–X where X = F, Cl, Br, or I. Refrigerants, pesticides, solvents.",
    atoms: [
      { symbol: "R", pos: [30, 50] }, { symbol: "X", pos: [70, 50] },
    ],
    bonds: [{ a: 0, b: 1, order: 1 }],
  },
];

const ORGO_CONCEPTS: { icon: string; title: string; body: string }[] = [
  { icon: "🔗", title: "Catenation", body: "Carbon atoms bond to each other, forming chains, rings, and branches. This unique property creates the vast diversity of organic compounds." },
  { icon: "📐", title: "IUPAC Naming", body: "Organic compounds are named systematically: find the longest chain, number the carbons, identify functional groups, and combine with prefixes/suffixes." },
  { icon: "🔄", title: "Isomerism", body: "Same molecular formula, different structure. Butane and isobutane (both C₄H₁₀) have different properties despite having the same atoms." },
  { icon: "🧬", title: "Polymerization", body: "Small molecules (monomers) join to form long chains (polymers). Ethylene → polyethylene; amino acids → proteins." },
  { icon: "⚗️", title: "Reactions", body: "Key reactions: combustion (burning), substitution (replacing H), addition (breaking C=C), esterification (acid + alcohol), fermentation." },
  { icon: "🌱", title: "Biochemistry", body: "Organic chemistry is the basis of life: DNA, proteins, carbohydrates, lipids — all built from carbon skeletons with functional groups." },
];

// ─── Component ──────────────────────────────────────────────────────────────

export function OrganicChemistryExplorer() {
  const [selectedId, setSelectedId] = useState(FUNCTIONAL_GROUPS[0].id);
  const [search, setSearch] = useState("");

  const selected = FUNCTIONAL_GROUPS.find((g) => g.id === selectedId) ?? FUNCTIONAL_GROUPS[0];

  const filtered = useMemo(() => {
    if (!search.trim()) return FUNCTIONAL_GROUPS;
    const q = search.toLowerCase();
    return FUNCTIONAL_GROUPS.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.formula.toLowerCase().includes(q) ||
        g.suffix.toLowerCase().includes(q) ||
        g.exampleName.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q)
    );
  }, [search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-amber-500/10 ring-1 ring-emerald-400/40">
          <span className="text-2xl">🧬</span>
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Organic Chemistry Explorer</h1>
          <p className="text-sm text-muted-foreground">
            Explore functional groups, their structures, and real-world examples
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search functional groups…"
          className="h-10 w-full rounded-lg border border-border/60 bg-background/40 pl-4 pr-4 text-sm"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        {/* LEFT: functional group list */}
        <div className="space-y-2">
          {filtered.map((g) => (
            <button
              key={g.id}
              onClick={() => setSelectedId(g.id)}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all",
                selectedId === g.id
                  ? "border-primary bg-primary/10"
                  : "border-border/40 bg-background/30 hover:border-border/60"
              )}
            >
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                style={{ backgroundColor: `${g.color}20`, color: g.color, border: `1px solid ${g.color}40` }}
              >
                {g.suffix}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold">{g.name}</div>
                <div className="text-xs text-muted-foreground">
                  {g.formula} · e.g. {g.exampleName}
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* RIGHT: detail panel */}
        <div className="space-y-4">
          {/* Structure diagram */}
          <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold">{selected.name}</h2>
              <span
                className="rounded-full px-3 py-1 text-xs font-bold"
                style={{ backgroundColor: `${selected.color}20`, color: selected.color, border: `1px solid ${selected.color}40` }}
              >
                {selected.suffix}
              </span>
            </div>

            {/* SVG structure */}
            <div className="relative mx-auto h-48 w-full max-w-[300px]">
              <svg viewBox="0 0 100 100" className="h-full w-full">
                {/* Bonds */}
                {selected.bonds.map((bond, i) => {
                  const a = selected.atoms[bond.a];
                  const b = selected.atoms[bond.b];
                  if (!a || !b) return null;
                  return (
                    <g key={i}>
                      {Array.from({ length: bond.order }).map((_, j) => {
                        const offset = (j - (bond.order - 1) / 2) * 3;
                        const dx = b.pos[0] - a.pos[0];
                        const dy = b.pos[1] - a.pos[1];
                        const len = Math.sqrt(dx * dx + dy * dy) || 1;
                        const px = -dy / len * offset;
                        const py = dx / len * offset;
                        return (
                          <line
                            key={j}
                            x1={a.pos[0] + px}
                            y1={a.pos[1] + py}
                            x2={b.pos[0] + px}
                            y2={b.pos[1] + py}
                            stroke="#64748b"
                            strokeWidth={0.8}
                          />
                        );
                      })}
                    </g>
                  );
                })}
                {/* Atoms */}
                {selected.atoms.map((atom, i) => (
                  <g key={i}>
                    <circle
                      cx={atom.pos[0]}
                      cy={atom.pos[1]}
                      r={6}
                      fill={getAtomColor(atom.symbol)}
                      stroke="white"
                      strokeWidth={0.5}
                    />
                    <text
                      x={atom.pos[0]}
                      y={atom.pos[1] + 2}
                      textAnchor="middle"
                      fontSize={5}
                      fontWeight="bold"
                      fill="white"
                    >
                      {atom.symbol}
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            {/* Info */}
            <div className="mt-4 space-y-3">
              <div className="rounded-lg border border-border/40 bg-background/30 p-3">
                <div className="text-[10px] font-bold uppercase text-muted-foreground">General Formula</div>
                <div className="mt-0.5 font-mono text-lg font-bold" style={{ color: selected.color }}>{selected.formula}</div>
              </div>
              <div className="rounded-lg border border-border/40 bg-background/30 p-3">
                <div className="text-[10px] font-bold uppercase text-muted-foreground">Naming Suffix</div>
                <div className="mt-0.5 text-sm font-bold">{selected.suffix}</div>
              </div>
              <div className="rounded-lg border border-border/40 bg-background/30 p-3">
                <div className="text-[10px] font-bold uppercase text-muted-foreground">Example</div>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="font-mono text-sm font-bold">{selected.example}</span>
                  <span className="text-xs text-muted-foreground">= {selected.exampleName}</span>
                </div>
              </div>
              <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
                <div className="text-[10px] font-bold uppercase text-amber-400">Description</div>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{selected.description}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Concept cards */}
      <div>
        <h2 className="mb-4 text-lg font-bold">Key Organic Chemistry Concepts</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ORGO_CONCEPTS.map((c) => (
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

function getAtomColor(symbol: string): string {
  switch (symbol) {
    case "C": return "#475569";
    case "H": return "#e2e8f0";
    case "O": return "#ef4444";
    case "N": return "#3b82f6";
    case "R": return "#7c3aed";
    case "X": return "#84cc16";
    default: return "#64748b";
  }
}
