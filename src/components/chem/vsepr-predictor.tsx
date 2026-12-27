"use client";

/**
 * VSEPR Shape Predictor — explore tab + "Predict the shape" quiz.
 *
 * Chemistry data is verified against standard VSEPR tables:
 * steric number = σ bonds + lone pairs on the central atom; class = AXnEm;
 * electron-pair geometry → molecular shape → angles → hybridization → polarity.
 */

import { useId, useMemo, useState } from "react";
import { Atom, Brain, CheckCircle2, RefreshCw, Shapes, XCircle } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { cn } from "@/lib/utils";

// ─── Chemistry types ─────────────────────────────────────────────────────────

type ShapeId =
  | "linear"
  | "trigonal-planar"
  | "tetrahedral"
  | "trigonal-bipyramidal"
  | "octahedral"
  | "bent"
  | "trigonal-pyramidal"
  | "seesaw"
  | "t-shaped"
  | "square-planar"
  | "square-pyramidal";

type ElectronGeometryId =
  | "linear"
  | "trigonal-planar"
  | "tetrahedral"
  | "trigonal-bipyramidal"
  | "octahedral";

interface Molecule {
  id: string;
  formula: string; // display formula with Unicode subscripts (universal)
  name: string; // chemistry nomenclature — kept inline per module rules
  central: string;
  charge: number;
  sigma: number; // σ bonds on the central atom
  lp: number; // lone pairs on the central atom
  vseprClass: string; // AXnEm display string
  eGeom: ElectronGeometryId;
  shape: ShapeId;
  angles: string; // ideal bond angle(s), universal notation
  hyb: string; // hybridization display string
  polar: boolean;
  labels: string[]; // ligand symbols, order matches the projection bonds
  noteKey?: string;
}

// ─── Verified molecule data (20 molecules) ───────────────────────────────────

const MOLECULES: Molecule[] = [
  { id: "becl2", formula: "BeCl₂", name: "Beryllium chloride", central: "Be", charge: 0, sigma: 2, lp: 0, vseprClass: "AX₂", eGeom: "linear", shape: "linear", angles: "180°", hyb: "sp", polar: false, labels: ["Cl", "Cl"] },
  { id: "bf3", formula: "BF₃", name: "Boron trifluoride", central: "B", charge: 0, sigma: 3, lp: 0, vseprClass: "AX₃", eGeom: "trigonal-planar", shape: "trigonal-planar", angles: "120°", hyb: "sp²", polar: false, labels: ["F", "F", "F"] },
  { id: "ch4", formula: "CH₄", name: "Methane", central: "C", charge: 0, sigma: 4, lp: 0, vseprClass: "AX₄", eGeom: "tetrahedral", shape: "tetrahedral", angles: "109.5°", hyb: "sp³", polar: false, labels: ["H", "H", "H", "H"] },
  { id: "nh3", formula: "NH₃", name: "Ammonia", central: "N", charge: 0, sigma: 3, lp: 1, vseprClass: "AX₃E", eGeom: "tetrahedral", shape: "trigonal-pyramidal", angles: "107°", hyb: "sp³", polar: true, labels: ["H", "H", "H"], noteKey: "vsepr.note.nh3" },
  { id: "h2o", formula: "H₂O", name: "Water", central: "O", charge: 0, sigma: 2, lp: 2, vseprClass: "AX₂E₂", eGeom: "tetrahedral", shape: "bent", angles: "104.5°", hyb: "sp³", polar: true, labels: ["H", "H"], noteKey: "vsepr.note.h2o" },
  { id: "co2", formula: "CO₂", name: "Carbon dioxide", central: "C", charge: 0, sigma: 2, lp: 0, vseprClass: "AX₂", eGeom: "linear", shape: "linear", angles: "180°", hyb: "sp", polar: false, labels: ["O", "O"], noteKey: "vsepr.note.co2" },
  { id: "so2", formula: "SO₂", name: "Sulfur dioxide", central: "S", charge: 0, sigma: 2, lp: 1, vseprClass: "AX₂E", eGeom: "trigonal-planar", shape: "bent", angles: "≈119°", hyb: "sp²", polar: true, labels: ["O", "O"], noteKey: "vsepr.note.so2" },
  { id: "pcl5", formula: "PCl₅", name: "Phosphorus pentachloride", central: "P", charge: 0, sigma: 5, lp: 0, vseprClass: "AX₅", eGeom: "trigonal-bipyramidal", shape: "trigonal-bipyramidal", angles: "90° / 120° / 180°", hyb: "sp³d", polar: false, labels: ["Cl", "Cl", "Cl", "Cl", "Cl"], noteKey: "vsepr.note.hypervalent" },
  { id: "sf6", formula: "SF₆", name: "Sulfur hexafluoride", central: "S", charge: 0, sigma: 6, lp: 0, vseprClass: "AX₆", eGeom: "octahedral", shape: "octahedral", angles: "90° / 180°", hyb: "sp³d²", polar: false, labels: ["F", "F", "F", "F", "F", "F"], noteKey: "vsepr.note.hypervalent" },
  { id: "sf4", formula: "SF₄", name: "Sulfur tetrafluoride", central: "S", charge: 0, sigma: 4, lp: 1, vseprClass: "AX₄E", eGeom: "trigonal-bipyramidal", shape: "seesaw", angles: "≈102° / ≈173°", hyb: "sp³d", polar: true, labels: ["F", "F", "F", "F"], noteKey: "vsepr.note.hypervalent" },
  { id: "clf3", formula: "ClF₃", name: "Chlorine trifluoride", central: "Cl", charge: 0, sigma: 3, lp: 2, vseprClass: "AX₃E₂", eGeom: "trigonal-bipyramidal", shape: "t-shaped", angles: "≈87.5°", hyb: "sp³d", polar: true, labels: ["F", "F", "F"], noteKey: "vsepr.note.hypervalent" },
  { id: "xef4", formula: "XeF₄", name: "Xenon tetrafluoride", central: "Xe", charge: 0, sigma: 4, lp: 2, vseprClass: "AX₄E₂", eGeom: "octahedral", shape: "square-planar", angles: "90°", hyb: "sp³d²", polar: false, labels: ["F", "F", "F", "F"], noteKey: "vsepr.note.hypervalent" },
  { id: "c2h4", formula: "C₂H₄", name: "Ethene", central: "C", charge: 0, sigma: 3, lp: 0, vseprClass: "AX₃", eGeom: "trigonal-planar", shape: "trigonal-planar", angles: "≈120°", hyb: "sp²", polar: false, labels: ["C", "H", "H"], noteKey: "vsepr.note.c2h4" },
  { id: "c2h2", formula: "C₂H₂", name: "Ethyne", central: "C", charge: 0, sigma: 2, lp: 0, vseprClass: "AX₂", eGeom: "linear", shape: "linear", angles: "180°", hyb: "sp", polar: false, labels: ["H", "C"], noteKey: "vsepr.note.c2h2" },
  { id: "nh4", formula: "NH₄⁺", name: "Ammonium ion", central: "N", charge: 1, sigma: 4, lp: 0, vseprClass: "AX₄", eGeom: "tetrahedral", shape: "tetrahedral", angles: "109.5°", hyb: "sp³", polar: false, labels: ["H", "H", "H", "H"], noteKey: "vsepr.note.nh4" },
  { id: "h3o", formula: "H₃O⁺", name: "Hydronium ion", central: "O", charge: 1, sigma: 3, lp: 1, vseprClass: "AX₃E", eGeom: "tetrahedral", shape: "trigonal-pyramidal", angles: "≈113°", hyb: "sp³", polar: true, labels: ["H", "H", "H"], noteKey: "vsepr.note.h3o" },
  { id: "sf2", formula: "SF₂", name: "Sulfur difluoride", central: "S", charge: 0, sigma: 2, lp: 2, vseprClass: "AX₂E₂", eGeom: "tetrahedral", shape: "bent", angles: "≈98°", hyb: "sp³", polar: true, labels: ["F", "F"], noteKey: "vsepr.note.sf2" },
  { id: "bh3", formula: "BH₃", name: "Borane", central: "B", charge: 0, sigma: 3, lp: 0, vseprClass: "AX₃", eGeom: "trigonal-planar", shape: "trigonal-planar", angles: "120°", hyb: "sp²", polar: false, labels: ["H", "H", "H"] },
  { id: "sih4", formula: "SiH₄", name: "Silane", central: "Si", charge: 0, sigma: 4, lp: 0, vseprClass: "AX₄", eGeom: "tetrahedral", shape: "tetrahedral", angles: "109.5°", hyb: "sp³", polar: false, labels: ["H", "H", "H", "H"] },
  { id: "pf3", formula: "PF₃", name: "Phosphorus trifluoride", central: "P", charge: 0, sigma: 3, lp: 1, vseprClass: "AX₃E", eGeom: "tetrahedral", shape: "trigonal-pyramidal", angles: "≈97°", hyb: "sp³", polar: true, labels: ["F", "F", "F"], noteKey: "vsepr.note.pf3" },
];

const SHAPE_IDS: ShapeId[] = [
  "linear",
  "trigonal-planar",
  "tetrahedral",
  "trigonal-bipyramidal",
  "octahedral",
  "bent",
  "trigonal-pyramidal",
  "seesaw",
  "t-shaped",
  "square-planar",
  "square-pyramidal",
];

// ─── 2-D projection map (pseudo-3D) ──────────────────────────────────────────
// Coordinates are offsets from the central atom in viewBox units (y grows down).
// "wedge" = bond coming toward the viewer, "dash" = bond going away.

type BondStyle = "plain" | "wedge" | "dash";

interface BondPos {
  x: number;
  y: number;
  style: BondStyle;
}

interface LpPos {
  x: number;
  y: number;
  style: BondStyle;
}

interface Projection {
  bonds: BondPos[];
  lps: LpPos[];
}

const LIGAND_R = 62;

function getProjection(shape: ShapeId, lp: number): Projection {
  switch (shape) {
    case "linear":
      return {
        bonds: [
          { x: -LIGAND_R, y: 0, style: "plain" },
          { x: LIGAND_R, y: 0, style: "plain" },
        ],
        lps: [],
      };
    case "trigonal-planar":
      return {
        bonds: [
          { x: 0, y: -LIGAND_R, style: "plain" },
          { x: -0.87 * LIGAND_R, y: 0.5 * LIGAND_R, style: "plain" },
          { x: 0.87 * LIGAND_R, y: 0.5 * LIGAND_R, style: "plain" },
        ],
        lps: [],
      };
    case "tetrahedral":
      return {
        bonds: [
          { x: 0, y: -LIGAND_R, style: "plain" },
          { x: -0.78 * LIGAND_R, y: 0.5 * LIGAND_R, style: "plain" },
          { x: 0.78 * LIGAND_R, y: 0.5 * LIGAND_R, style: "wedge" },
          { x: 0.72 * LIGAND_R, y: -0.52 * LIGAND_R, style: "dash" },
        ],
        lps: [],
      };
    case "trigonal-bipyramidal":
      // Axial = left/right (collinear); equatorial = top, front (wedge), back (dash).
      return {
        bonds: [
          { x: -LIGAND_R, y: 0, style: "plain" },
          { x: LIGAND_R, y: 0, style: "plain" },
          { x: 0, y: -LIGAND_R, style: "plain" },
          { x: 0.55 * LIGAND_R, y: 0.45 * LIGAND_R, style: "wedge" },
          { x: 0.55 * LIGAND_R, y: -0.45 * LIGAND_R, style: "dash" },
        ],
        lps: [],
      };
    case "octahedral":
      return {
        bonds: [
          { x: 0, y: -LIGAND_R, style: "plain" },
          { x: 0, y: LIGAND_R, style: "plain" },
          { x: -LIGAND_R, y: 0, style: "plain" },
          { x: LIGAND_R, y: 0, style: "plain" },
          { x: 0.5 * LIGAND_R, y: 0.5 * LIGAND_R, style: "wedge" },
          { x: -0.5 * LIGAND_R, y: -0.5 * LIGAND_R, style: "dash" },
        ],
        lps: [],
      };
    case "bent":
      return lp >= 2
        ? {
            // AX2E2 (H2O): lone pairs occupy the remaining tetrahedral directions.
            bonds: [
              { x: -0.68 * LIGAND_R, y: 0.62 * LIGAND_R, style: "plain" },
              { x: 0.68 * LIGAND_R, y: 0.62 * LIGAND_R, style: "plain" },
            ],
            lps: [
              { x: -0.45 * LIGAND_R, y: -0.5 * LIGAND_R, style: "wedge" },
              { x: 0.45 * LIGAND_R, y: -0.5 * LIGAND_R, style: "dash" },
            ],
          }
        : {
            // AX2E (SO2): single lone pair opposite the bonds.
            bonds: [
              { x: -0.68 * LIGAND_R, y: 0.62 * LIGAND_R, style: "plain" },
              { x: 0.68 * LIGAND_R, y: 0.62 * LIGAND_R, style: "plain" },
            ],
            lps: [{ x: 0, y: -0.55 * LIGAND_R, style: "plain" }],
          };
    case "trigonal-pyramidal":
      // Pyramid seen slightly from above: two back legs + one front leg, LP on top.
      return {
        bonds: [
          { x: -0.75 * LIGAND_R, y: 0.4 * LIGAND_R, style: "plain" },
          { x: 0.75 * LIGAND_R, y: 0.4 * LIGAND_R, style: "plain" },
          { x: 0, y: 0.78 * LIGAND_R, style: "wedge" },
        ],
        lps: [{ x: 0, y: -0.55 * LIGAND_R, style: "plain" }],
      };
    case "seesaw":
      // AX4E: LP takes an equatorial slot (back) of the trigonal bipyramid.
      return {
        bonds: [
          { x: -LIGAND_R, y: 0, style: "plain" },
          { x: LIGAND_R, y: 0, style: "plain" },
          { x: 0, y: -LIGAND_R, style: "plain" },
          { x: 0.55 * LIGAND_R, y: 0.45 * LIGAND_R, style: "wedge" },
        ],
        lps: [{ x: 0.55 * LIGAND_R, y: -0.45 * LIGAND_R, style: "dash" }],
      };
    case "t-shaped":
      // AX3E2: both LPs equatorial; bonds = 2 axial + 1 equatorial → upright T.
      return {
        bonds: [
          { x: -LIGAND_R, y: 0, style: "plain" },
          { x: LIGAND_R, y: 0, style: "plain" },
          { x: 0, y: -LIGAND_R, style: "plain" },
        ],
        lps: [
          { x: 0.55 * LIGAND_R, y: 0.45 * LIGAND_R, style: "wedge" },
          { x: 0.55 * LIGAND_R, y: -0.45 * LIGAND_R, style: "dash" },
        ],
      };
    case "square-planar":
      // AX4E2: square of bonds in plane, trans LPs front/back.
      return {
        bonds: [
          { x: 0, y: -LIGAND_R, style: "plain" },
          { x: 0, y: LIGAND_R, style: "plain" },
          { x: -LIGAND_R, y: 0, style: "plain" },
          { x: LIGAND_R, y: 0, style: "plain" },
        ],
        lps: [
          { x: 0.5 * LIGAND_R, y: 0.5 * LIGAND_R, style: "wedge" },
          { x: -0.5 * LIGAND_R, y: -0.5 * LIGAND_R, style: "dash" },
        ],
      };
    case "square-pyramidal":
      // AX6E: square base in perspective + apex bond, LP trans to the apex.
      return {
        bonds: [
          { x: 0, y: -LIGAND_R, style: "plain" },
          { x: -LIGAND_R, y: 0, style: "plain" },
          { x: LIGAND_R, y: 0, style: "plain" },
          { x: 0.5 * LIGAND_R, y: 0.5 * LIGAND_R, style: "wedge" },
          { x: -0.5 * LIGAND_R, y: -0.5 * LIGAND_R, style: "dash" },
        ],
        lps: [{ x: 0, y: 0.55 * LIGAND_R, style: "plain" }],
      };
    default:
      return {
        bonds: [
          { x: -LIGAND_R, y: 0, style: "plain" },
          { x: LIGAND_R, y: 0, style: "plain" },
        ],
        lps: [],
      };
  }
}

// ─── SVG geometry renderer ───────────────────────────────────────────────────

const CX = 100;
const CY = 100;
const CENTRAL_R = 15;
const LIGAND_CIRCLE_R = 11;

function GeometrySvg({
  shape,
  lp,
  central,
  labels,
  charge = 0,
  className,
}: {
  shape: ShapeId;
  lp: number;
  central: string;
  labels?: string[];
  charge?: number;
  className?: string;
}) {
  const rawId = useId();
  const gradId = `vsepr-atom-${rawId.replace(/[^a-zA-Z0-9-]/g, "")}`;
  const { bonds, lps } = useMemo(() => getProjection(shape, lp), [shape, lp]);

  return (
    <svg viewBox="0 0 200 200" className={cn("h-auto w-full", className)} role="img" aria-label={central}>
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </radialGradient>
      </defs>

      {/* Bonds */}
      {bonds.map((b, i) => {
        const len = Math.hypot(b.x, b.y);
        const ux = b.x / len;
        const uy = b.y / len;
        const sx = CX + ux * CENTRAL_R;
        const sy = CY + uy * CENTRAL_R;
        const ex = CX + b.x - ux * LIGAND_CIRCLE_R;
        const ey = CY + b.y - uy * LIGAND_CIRCLE_R;
        if (b.style === "wedge") {
          const px = -uy;
          const py = ux;
          const pts = [
            `${sx + px * 1.8},${sy + py * 1.8}`,
            `${ex + px * 7},${ey + py * 7}`,
            `${ex - px * 7},${ey - py * 7}`,
            `${sx - px * 1.8},${sy - py * 1.8}`,
          ].join(" ");
          return <polygon key={`bond-${i}`} points={pts} fill="#94a3b8" />;
        }
        if (b.style === "dash") {
          return (
            <line
              key={`bond-${i}`}
              x1={sx}
              y1={sy}
              x2={ex}
              y2={ey}
              stroke="#94a3b8"
              strokeWidth={2.4}
              strokeDasharray="7 5"
              strokeLinecap="round"
              opacity={0.85}
            />
          );
        }
        return (
          <line key={`bond-${i}`} x1={sx} y1={sy} x2={ex} y2={ey} stroke="#94a3b8" strokeWidth={2.6} strokeLinecap="round" />
        );
      })}

      {/* Lone pairs (paired dots) */}
      {lps.map((p, i) => {
        const len = Math.hypot(p.x, p.y);
        const ux = p.x / len;
        const uy = p.y / len;
        const sx = CX + ux * (CENTRAL_R + 1);
        const sy = CY + uy * (CENTRAL_R + 1);
        const ex = CX + p.x;
        const ey = CY + p.y;
        const px = -uy;
        const py = ux;
        return (
          <g key={`lp-${i}`} opacity={p.style === "dash" ? 0.8 : 1}>
            {p.style === "wedge" ? (
              <polygon
                points={`${sx + px * 1.2},${sy + py * 1.2} ${ex + px * 4.5},${ey + py * 4.5} ${ex - px * 4.5},${ey - py * 4.5} ${sx - px * 1.2},${sy - py * 1.2}`}
                fill="#a78bfa"
                opacity={0.65}
              />
            ) : p.style === "dash" ? (
              <line x1={sx} y1={sy} x2={ex} y2={ey} stroke="#a78bfa" strokeWidth={2} strokeDasharray="4 3.5" />
            ) : (
              <line x1={sx} y1={sy} x2={ex} y2={ey} stroke="#a78bfa" strokeWidth={2} />
            )}
            <circle cx={ex + px * 4.6} cy={ey + py * 4.6} r={3.4} fill="#c4b5fd" />
            <circle cx={ex - px * 4.6} cy={ey - py * 4.6} r={3.4} fill="#c4b5fd" />
          </g>
        );
      })}

      {/* Ligand atoms */}
      {bonds.map((b, i) => (
        <g key={`ligand-${i}`} opacity={b.style === "dash" ? 0.8 : 1}>
          <circle
            cx={CX + b.x}
            cy={CY + b.y}
            r={b.style === "wedge" ? 11.5 : b.style === "dash" ? 10 : 11}
            fill="#1e293b"
            stroke={b.style === "wedge" ? "#94a3b8" : "#64748b"}
            strokeWidth={1.5}
          />
          <text x={CX + b.x} y={CY + b.y + 3.5} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#e2e8f0">
            {labels?.[i] ?? "X"}
          </text>
        </g>
      ))}

      {/* Central atom (+ charge badge for cations) */}
      <circle cx={CX} cy={CY} r={CENTRAL_R} fill={`url(#${gradId})`} stroke="#f59e0b" strokeWidth={1.5} />
      <text x={CX} y={CY + 4.5} textAnchor="middle" fontSize={13} fontWeight={800} fill="#422006">
        {central}
      </text>
      {charge > 0 && (
        <g>
          <circle cx={CX + 14} cy={CY - 14} r={6.5} fill="#22c55e" stroke="#0f172a" strokeWidth={1.2} />
          <text x={CX + 14} y={CY - 11.2} textAnchor="middle" fontSize={9} fontWeight={800} fill="#052e16">
            +
          </text>
        </g>
      )}
    </svg>
  );
}

// ─── Small presentational helpers ────────────────────────────────────────────

function LegendGlyph({ kind, label }: { kind: "central" | "bond" | "lp" | "wedge" | "dash"; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
      <svg width="18" height="12" viewBox="0 0 18 12" aria-hidden="true">
        {kind === "central" && <circle cx="9" cy="6" r="5" fill="#f59e0b" />}
        {kind === "bond" && <line x1="2" y1="6" x2="16" y2="6" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />}
        {kind === "lp" && (
          <>
            <circle cx="6.5" cy="6" r="2.6" fill="#c4b5fd" />
            <circle cx="11.5" cy="6" r="2.6" fill="#c4b5fd" />
          </>
        )}
        {kind === "wedge" && <polygon points="3,5.5 15,1.5 15,10.5" fill="#94a3b8" />}
        {kind === "dash" && <line x1="2" y1="6" x2="16" y2="6" stroke="#94a3b8" strokeWidth="2.2" strokeDasharray="3 2.4" strokeLinecap="round" />}
      </svg>
      {label}
    </span>
  );
}

function StatTile({
  label,
  value,
  sub,
  mono,
  accent,
}: {
  label: string;
  value: string;
  sub?: string;
  mono?: boolean;
  accent?: "violet" | "cyan" | "rose" | "emerald";
}) {
  return (
    <div
      className={cn(
        "rounded-xl border p-3",
        accent === "violet" && "border-violet-500/40 bg-violet-500/5",
        accent === "cyan" && "border-cyan-500/40 bg-cyan-500/5",
        accent === "rose" && "border-rose-500/40 bg-rose-500/5",
        accent === "emerald" && "border-emerald-500/40 bg-emerald-500/5",
        !accent && "border-border/60 bg-card/40"
      )}
    >
      <div className="text-[10px] font-bold uppercase leading-tight tracking-wide text-muted-foreground">{label}</div>
      <div className={cn("mt-1 text-lg font-extrabold leading-tight", mono && "font-mono")}>{value}</div>
      {sub && <div className="mt-0.5 text-[10px] leading-tight text-muted-foreground">{sub}</div>}
    </div>
  );
}

function RepulsionRow({ label, width, color }: { label: string; width: string; color: string }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 h-1.5 w-full rounded-full bg-muted">
        <div className={cn("h-full rounded-full", color)} style={{ width }} />
      </div>
    </div>
  );
}

function DeviationRow({ formula, text }: { formula: string; text: string }) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 shrink-0 rounded-md border border-border/40 bg-background/40 px-2 py-0.5 font-mono text-xs font-bold">{formula}</span>
      <span className="text-xs leading-relaxed text-muted-foreground">{text}</span>
    </div>
  );
}

// ─── Quiz helpers ────────────────────────────────────────────────────────────

const QUIZ_LENGTH = 8;
const QUIZ_XP = 10;

interface QuizQuestion {
  mol: Molecule;
  options: ShapeId[];
  answer: ShapeId;
}

type QuizPhase = "idle" | "playing" | "feedback" | "done";

function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ─── Main component ──────────────────────────────────────────────────────────

export function VseprPredictor() {
  const { t } = useI18n();
  const { addXp } = useGame();

  const [tab, setTab] = useState<"explore" | "quiz">("explore");
  const [molId, setMolId] = useState<string>("nh3");

  const [quizPhase, setQuizPhase] = useState<QuizPhase>("idle");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [selected, setSelected] = useState<ShapeId | null>(null);
  const [score, setScore] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);

  const mol = MOLECULES.find((m) => m.id === molId) ?? MOLECULES[0];
  const currentQ = questions[qIndex];

  const startRound = () => {
    const picked = shuffle(MOLECULES).slice(0, QUIZ_LENGTH);
    const qs: QuizQuestion[] = picked.map((m) => {
      const distractors = shuffle(SHAPE_IDS.filter((s) => s !== m.shape)).slice(0, 3);
      return { mol: m, options: shuffle([m.shape, ...distractors]), answer: m.shape };
    });
    setQuestions(qs);
    setQIndex(0);
    setScore(0);
    setXpEarned(0);
    setSelected(null);
    setQuizPhase("playing");
  };

  const answer = (opt: ShapeId) => {
    if (!currentQ || selected !== null) return;
    setSelected(opt);
    if (opt === currentQ.answer) {
      setScore((s) => s + 1);
      setXpEarned((x) => x + QUIZ_XP);
      addXp(QUIZ_XP);
      toast.success(t("vsepr.quiz.correct"), { description: t("vsepr.quiz.xpToast", { xp: QUIZ_XP }) });
    }
    setQuizPhase("feedback");
  };

  const nextQuestion = () => {
    if (qIndex + 1 >= questions.length) {
      setQuizPhase("done");
      return;
    }
    setQIndex((i) => i + 1);
    setSelected(null);
    setQuizPhase("playing");
  };

  const pillBase = "inline-flex min-h-[44px] items-center gap-2 rounded-full border px-5 text-sm font-semibold transition-colors";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/25 to-fuchsia-500/10 ring-1 ring-violet-400/40">
          <Atom className="size-6 text-violet-300" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{t("module.vsepr.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("module.vsepr.desc")}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setTab("explore")}
          className={cn(
            pillBase,
            tab === "explore" ? "border-primary bg-primary/15 text-primary" : "border-border/60 bg-card/50 text-muted-foreground hover:bg-card/70"
          )}
        >
          <Shapes className="size-4" />
          {t("vsepr.tab.explore")}
        </button>
        <button
          onClick={() => setTab("quiz")}
          className={cn(
            pillBase,
            tab === "quiz" ? "border-primary bg-primary/15 text-primary" : "border-border/60 bg-card/50 text-muted-foreground hover:bg-card/70"
          )}
        >
          <Brain className="size-4" />
          {t("vsepr.tab.quiz")}
        </button>
      </div>

      {/* ── Explore tab ─────────────────────────────────────────────────────── */}
      {tab === "explore" && (
        <div className="space-y-4">
          {/* Molecule picker */}
          <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
            <div className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("vsepr.pickMolecule")}</div>
            <p className="mb-3 mt-1 text-xs text-muted-foreground/80">{t("vsepr.pickHint")}</p>
            <div className="flex flex-wrap gap-2">
              {MOLECULES.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMolId(m.id)}
                  className={cn(
                    "flex min-h-[44px] flex-col items-start justify-center rounded-xl border px-3 py-1.5 transition-colors",
                    m.id === molId ? "border-primary bg-primary/15" : "border-border/60 bg-card/40 hover:bg-card/70"
                  )}
                >
                  <span className={cn("font-mono text-sm font-bold", m.id === molId ? "text-primary" : "text-foreground")}>{m.formula}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{m.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Model + data */}
          <div className="grid gap-4 lg:grid-cols-5">
            {/* SVG model */}
            <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur lg:col-span-2">
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <span className="font-mono text-2xl font-black">{mol.formula}</span>
                <span className="text-right text-xs text-muted-foreground">{mol.name}</span>
              </div>
              <motion.div key={mol.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
                <GeometrySvg shape={mol.shape} lp={mol.lp} central={mol.central} labels={mol.labels} charge={mol.charge} />
              </motion.div>
              <p className="mt-1 text-center text-[11px] leading-tight text-muted-foreground/80">{t("vsepr.visual.hint")}</p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-border/40 pt-3">
                <LegendGlyph kind="central" label={t("vsepr.legend.central")} />
                <LegendGlyph kind="bond" label={t("vsepr.legend.bondPair")} />
                <LegendGlyph kind="lp" label={t("vsepr.legend.lonePair")} />
                <LegendGlyph kind="wedge" label={t("vsepr.legend.wedge")} />
                <LegendGlyph kind="dash" label={t("vsepr.legend.dash")} />
              </div>
            </div>

            {/* Data tiles */}
            <div className="space-y-3 lg:col-span-3">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <StatTile
                  label={t("vsepr.stericNumber")}
                  value={String(mol.sigma + mol.lp)}
                  sub={t("vsepr.stericCalc", { bonds: mol.sigma, lp: mol.lp })}
                  accent="violet"
                />
                <StatTile label={t("vsepr.sigmaBonds")} value={String(mol.sigma)} />
                <StatTile label={t("vsepr.lonePairs")} value={String(mol.lp)} />
                <StatTile label={t("vsepr.vseprClass")} value={mol.vseprClass} mono />
                <StatTile label={t("vsepr.electronGeometry")} value={t(`vsepr.eg.${mol.eGeom}`)} />
                <StatTile label={t("vsepr.molecularShape")} value={t(`vsepr.shape.${mol.shape}`)} accent="cyan" />
                <StatTile label={t("vsepr.bondAngles")} value={mol.angles} mono />
                <StatTile label={t("vsepr.hybridization")} value={mol.hyb} mono />
                <StatTile label={t("vsepr.polarity")} value={mol.polar ? t("vsepr.polar") : t("vsepr.nonpolar")} accent={mol.polar ? "rose" : "emerald"} />
              </div>

              {/* Polarity explanation */}
              <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur">
                <div className="mb-1.5 flex items-center gap-2">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-xs font-bold ring-1",
                      mol.polar ? "bg-rose-500/15 text-rose-300 ring-rose-400/40" : "bg-emerald-500/15 text-emerald-300 ring-emerald-400/40"
                    )}
                  >
                    {mol.polar ? t("vsepr.polar") : t("vsepr.nonpolar")}
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("vsepr.polarity")}</span>
                </div>
                <p className="text-sm text-muted-foreground">{t(`vsepr.why.${mol.id}`)}</p>
              </div>

              {/* Chemistry note */}
              {mol.noteKey && (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4">
                  <p className="text-sm leading-relaxed text-amber-200/90">{t(mol.noteKey)}</p>
                </div>
              )}
            </div>
          </div>

          {/* Theory + deviations */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-border/60 bg-card/60 p-5 backdrop-blur">
              <h3 className="text-sm font-bold text-violet-300">{t("vsepr.theory.title")}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("vsepr.theory.p1")}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("vsepr.theory.p2")}</p>
              <div className="mt-3 rounded-xl border border-border/40 bg-background/40 p-3">
                <div className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{t("vsepr.repulsion.title")}</div>
                <div className="mt-2 space-y-2">
                  <RepulsionRow label={t("vsepr.repulsion.lp_lp")} width="100%" color="bg-rose-400/70" />
                  <RepulsionRow label={t("vsepr.repulsion.lp_bp")} width="66%" color="bg-amber-400/60" />
                  <RepulsionRow label={t("vsepr.repulsion.bp_bp")} width="33%" color="bg-slate-400/50" />
                </div>
                <div className="mt-2.5 text-center font-mono text-xs text-muted-foreground">LP–LP &gt; LP–BP &gt; BP–BP</div>
              </div>
            </div>

            <div className="rounded-2xl border border-border/60 bg-card/60 p-5 backdrop-blur">
              <h3 className="text-sm font-bold text-cyan-300">{t("vsepr.deviation.title")}</h3>
              <div className="mt-3 space-y-3">
                <DeviationRow formula="NH₃" text={t("vsepr.deviation.nh3")} />
                <DeviationRow formula="H₂O" text={t("vsepr.deviation.h2o")} />
                <DeviationRow formula="PF₃" text={t("vsepr.deviation.pf3")} />
                <DeviationRow formula="SF₄" text={t("vsepr.deviation.sf4")} />
              </div>
            </div>
          </div>

          {/* Shape gallery */}
          <div className="rounded-2xl border border-border/60 bg-card/60 p-5 backdrop-blur">
            <h3 className="text-sm font-bold">{t("vsepr.gallery.title")}</h3>
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
              {SHAPE_IDS.map((s) => (
                <div key={s} className="flex flex-col items-center rounded-xl border border-border/40 bg-background/30 p-2">
                  <GeometrySvg shape={s} lp={2} central="A" className="max-w-[96px]" />
                  <span className="mt-1 text-center text-[10px] leading-tight text-muted-foreground">{t(`vsepr.shape.${s}`)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Quiz tab ────────────────────────────────────────────────────────── */}
      {tab === "quiz" && (
        <div className="space-y-4">
          {quizPhase === "idle" && (
            <div className="rounded-2xl border border-border/60 bg-card/60 p-6 text-center backdrop-blur">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-500/25 to-violet-500/10 ring-1 ring-fuchsia-400/40">
                <Brain className="size-7 text-fuchsia-300" />
              </div>
              <h2 className="mt-3 text-xl font-extrabold">{t("vsepr.quiz.title")}</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">{t("vsepr.quiz.intro")}</p>
              <div className="mt-3 flex justify-center">
                <span className="rounded-full border border-amber-400/40 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">
                  {t("vsepr.quiz.xpToast", { xp: QUIZ_XP })}
                </span>
              </div>
              <button
                onClick={startRound}
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-6 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Brain className="size-4" />
                {t("vsepr.quiz.start")}
              </button>
            </div>
          )}

          {currentQ && (quizPhase === "playing" || quizPhase === "feedback") && (
            <div className="space-y-4">
              {/* Progress */}
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-muted-foreground">{t("vsepr.quiz.question", { n: qIndex + 1, total: questions.length })}</span>
                <span className="rounded-full border border-emerald-400/40 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-300">
                  {t("vsepr.quiz.scoreLabel")}: {score}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${((qIndex + 1) / questions.length) * 100}%` }} />
              </div>

              {/* Molecule panel */}
              <motion.div
                key={currentQ.mol.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="rounded-2xl border border-border/60 bg-slate-950 p-6 text-center"
              >
                <div className="font-mono text-4xl font-black tracking-tight">{currentQ.mol.formula}</div>
                <div className="mt-1 text-xs text-muted-foreground">{currentQ.mol.name}</div>
                <p className="mt-3 text-sm font-medium">{t("vsepr.quiz.prompt", { formula: currentQ.mol.formula })}</p>
              </motion.div>

              {/* Options */}
              <div className="grid gap-2.5 sm:grid-cols-2">
                {currentQ.options.map((opt) => {
                  const isCorrect = opt === currentQ.answer;
                  const isPicked = opt === selected;
                  return (
                    <button
                      key={opt}
                      onClick={() => answer(opt)}
                      disabled={selected !== null}
                      className={cn(
                        "flex min-h-[52px] items-center justify-between gap-2 rounded-xl border px-4 text-left text-sm font-semibold transition-colors",
                        selected === null && "border-border/60 bg-card/50 hover:bg-card/80",
                        selected !== null && isCorrect && "border-emerald-500/60 bg-emerald-500/10 text-emerald-300",
                        selected !== null && isPicked && !isCorrect && "border-rose-500/60 bg-rose-500/10 text-rose-300",
                        selected !== null && !isCorrect && !isPicked && "border-border/40 bg-card/30 text-muted-foreground opacity-60"
                      )}
                    >
                      <span>{t(`vsepr.shape.${opt}`)}</span>
                      {selected !== null && isCorrect && <CheckCircle2 className="size-5 shrink-0 text-emerald-400" />}
                      {selected !== null && isPicked && !isCorrect && <XCircle className="size-5 shrink-0 text-rose-400" />}
                    </button>
                  );
                })}
              </div>

              {/* Instant feedback */}
              {quizPhase === "feedback" && selected !== null && (
                <div
                  className={cn(
                    "rounded-2xl border p-4",
                    selected === currentQ.answer ? "border-emerald-500/40 bg-emerald-500/5" : "border-rose-500/40 bg-rose-500/5"
                  )}
                >
                  <div className="flex items-center gap-2">
                    {selected === currentQ.answer ? (
                      <CheckCircle2 className="size-5 shrink-0 text-emerald-400" />
                    ) : (
                      <XCircle className="size-5 shrink-0 text-rose-400" />
                    )}
                    <span className={cn("text-sm font-extrabold", selected === currentQ.answer ? "text-emerald-300" : "text-rose-300")}>
                      {selected === currentQ.answer ? t("vsepr.quiz.correct") : t("vsepr.quiz.wrong")}
                    </span>
                    {selected === currentQ.answer && (
                      <span className="ml-auto shrink-0 rounded-full border border-amber-400/40 bg-amber-500/10 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                        {t("vsepr.quiz.xpToast", { xp: QUIZ_XP })}
                      </span>
                    )}
                  </div>
                  {selected !== currentQ.answer && (
                    <p className="mt-2 text-sm">
                      <span className="text-muted-foreground">{t("vsepr.quiz.answerWas")} </span>
                      <span className="font-bold text-emerald-300">{t(`vsepr.shape.${currentQ.answer}`)}</span>
                    </p>
                  )}
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {t("vsepr.quiz.explain", {
                      formula: currentQ.mol.formula,
                      shape: t(`vsepr.shape.${currentQ.mol.shape}`),
                      vseprClass: currentQ.mol.vseprClass,
                      bonds: currentQ.mol.sigma,
                      lp: currentQ.mol.lp,
                      central: currentQ.mol.central,
                      sn: currentQ.mol.sigma + currentQ.mol.lp,
                      eg: t(`vsepr.eg.${currentQ.mol.eGeom}`),
                    })}
                  </p>
                  <button
                    onClick={nextQuestion}
                    className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 sm:w-auto"
                  >
                    {qIndex + 1 >= questions.length ? t("vsepr.quiz.finish") : t("vsepr.quiz.next")}
                  </button>
                </div>
              )}
            </div>
          )}

          {quizPhase === "done" && (
            <div className="rounded-2xl border border-border/60 bg-card/60 p-6 text-center backdrop-blur">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/25 to-teal-500/10 ring-1 ring-emerald-400/40">
                <CheckCircle2 className="size-7 text-emerald-300" />
              </div>
              <h2 className="mt-3 text-xl font-extrabold">{t("vsepr.quiz.resultTitle")}</h2>
              <div className="mt-2 font-mono text-5xl font-black tracking-tight">
                {score}
                <span className="text-muted-foreground">/{questions.length}</span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{t("vsepr.quiz.resultScore", { score, total: questions.length })}</p>
              <p className="mt-3 text-sm font-bold">
                {score === questions.length ? t("vsepr.quiz.resultPerfect") : score >= 6 ? t("vsepr.quiz.resultGood") : t("vsepr.quiz.resultOk")}
              </p>
              <p className="mt-2 text-sm font-bold text-amber-300">{t("vsepr.quiz.xpEarned", { xp: xpEarned })}</p>
              <button
                onClick={startRound}
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-6 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <RefreshCw className="size-4" />
                {t("vsepr.quiz.retry")}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
