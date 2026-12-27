"use client";

// ChemQuest — Lewis Dot Structure diagram (Task ID: 16).
//
// Renders the classic Lewis (electron-dot) notation for any element:
// the element symbol centered, with valence electrons shown as small
// amber dots placed on the four sides (top/right/bottom/left).
//
// Standard convention:
//   1. Place one dot per side, sweeping clockwise (top → right → bottom → left)
//      until every side has one (Hund-style "singles first").
//   2. Once all four sides have a dot, pair them up — second dot per side,
//      again sweeping in the same order.
//   Max 8 dots (octet). Noble gases use the actual last-shell count from
//   `shells` (He = 2, Ne/Ar/Kr/Xe/Rn/Og = 8).
//
// Pure SVG (no canvas / no 3D) so it renders instantly inside dialogs.

import { getElement, valenceElectrons } from "@/lib/chem/elements";

const DOT_COLOR = "#fbbf24"; // amber-400
const DOT_RADIUS = 4.2;

// Two fixed slots per side. Slot 0 sits closer to the SVG edge; slot 1 sits
// between the edge and the central symbol. When only one dot is rendered it
// always uses slot 0 (the prominent edge position); the pair uses both slots.
const SIDE_POSITIONS: { x: number; y: number }[][] = [
  // top
  [
    { x: 50, y: 12 },
    { x: 50, y: 22 },
  ],
  // right
  [
    { x: 88, y: 50 },
    { x: 78, y: 50 },
  ],
  // bottom
  [
    { x: 50, y: 88 },
    { x: 50, y: 78 },
  ],
  // left
  [
    { x: 12, y: 50 },
    { x: 22, y: 50 },
  ],
];

/**
 * Distribute `valence` electrons around the 4 sides (top, right, bottom, left)
 * using standard Lewis notation — singles first, then pairs.
 *
 * Returns a 4-tuple of dot-counts per side, each ∈ {0, 1, 2}.
 */
function dotSides(valence: number): [number, number, number, number] {
  const v = Math.max(0, Math.min(8, valence));
  const sides: [number, number, number, number] = [0, 0, 0, 0];
  // First pass: one dot per side, top → right → bottom → left.
  for (let i = 0; i < 4 && i < v; i++) sides[i] = 1;
  // Second pass: pair up — second dot on each side in the same order.
  const remaining = Math.max(0, v - 4);
  for (let i = 0; i < 4 && i < remaining; i++) sides[i] = 2;
  return sides;
}

export interface LewisDotProps {
  /** Atomic number (Z) of the element to render. */
  z: number;
  /** Rendered size in pixels for the square SVG. Default 120. */
  size?: number;
  /** Optional className applied to the root <svg>. */
  className?: string;
}

export function LewisDot({ z, size = 120, className }: LewisDotProps) {
  const element = getElement(z);
  if (!element) return null;

  const valence = valenceElectrons(element);
  const sides = dotSides(valence);

  const dots: { cx: number; cy: number; key: string }[] = [];
  sides.forEach((count, sideIdx) => {
    for (let d = 0; d < count && d < 2; d++) {
      const pos = SIDE_POSITIONS[sideIdx][d];
      dots.push({ cx: pos.x, cy: pos.y, key: `${sideIdx}-${d}` });
    }
  });

  return (
    <svg
      role="img"
      aria-label={`Lewis dot structure of ${element.name}: ${valence} valence electron${valence === 1 ? "" : "s"}`}
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={`shrink-0 text-foreground ${className ?? ""}`}
    >
      <title>{`Lewis dot structure of ${element.name}`}</title>
      {/* Faint guide square — gives the diagram a "frame" without overpowering. */}
      <rect
        x={6}
        y={6}
        width={88}
        height={88}
        rx={10}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.08}
        strokeWidth={1}
      />
      {dots.map(({ cx, cy, key }) => (
        <circle key={key} cx={cx} cy={cy} r={DOT_RADIUS} fill={DOT_COLOR} />
      ))}
      <text
        x={50}
        y={50}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={34}
        fontWeight={800}
        fill="currentColor"
        style={{ fontFamily: "var(--font-sans, system-ui, sans-serif)" }}
      >
        {element.symbol}
      </text>
    </svg>
  );
}

export default LewisDot;
