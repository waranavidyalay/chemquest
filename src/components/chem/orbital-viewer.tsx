"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Orbit,
  Layers,
  CircleDot,
  Sparkles,
  CheckCircle2,
  XCircle,
  RotateCcw,
  ChevronRight,
} from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { cn } from "@/lib/utils";

// ─── Quantum chemistry facts (single source of truth) ────────────────────────

const radialNodes = (n: number, l: number) => n - l - 1;
const angularNodes = (l: number) => l;
const subshellCapacity = (l: number) => 2 * (2 * l + 1);
const shellCapacity = (n: number) => 2 * n * n;

const L_LETTERS = ["s", "p", "d", "f"] as const;
const L_ORIGIN_KEYS = ["orb.lname.s", "orb.lname.p", "orb.lname.d", "orb.lname.f"] as const;

type LValue = 0 | 1 | 2 | 3;
type DChoice = "xy" | "yz" | "xz" | "z2" | "x2y2";
type FChoice = "z3" | "xz2" | "yz2" | "xyz" | "zxy2" | "xxy" | "yxx";

// Orbital notation is universal (not translated).
const D_SUFFIX: Record<DChoice, string> = { xy: "xy", yz: "yz", xz: "xz", z2: "z²", x2y2: "x²−y²" };
const F_SUFFIX: Record<FChoice, string> = {
  z3: "z³",
  xz2: "xz²",
  yz2: "yz²",
  xyz: "xyz",
  zxy2: "z(x²−y²)",
  xxy: "x(x²−3y²)",
  yxx: "y(3x²−y²)",
};
const D_LABEL: Record<DChoice, string> = { xy: "dxy", yz: "dyz", xz: "dxz", z2: "dz²", x2y2: "dx²−y²" };
const F_LABEL: Record<FChoice, string> = {
  z3: "fz³",
  xz2: "fxz²",
  yz2: "fyz²",
  xyz: "fxyz",
  zxy2: "fz(x²−y²)",
  xxy: "fx(x²−3y²)",
  yxx: "fy(3x²−y²)",
};

// Textbook real-orbital mapping: m = 0 → dz² / fz³; |m| = 1 → dxz / dyz (f twins
// xz², yz²); |m| = 2 → dxy / dx²−y² (fxyz, fz(x²−y²)); |m| = 3 → the f pair.
const M_TO_D: Record<number, DChoice> = { [-2]: "xy", [-1]: "yz", 0: "z2", 1: "xz", 2: "x2y2" };
const D_TO_M: Record<DChoice, number> = { xy: -2, yz: -1, z2: 0, xz: 1, x2y2: 2 };
const M_TO_F: Record<number, FChoice> = {
  [-3]: "yxx",
  [-2]: "zxy2",
  [-1]: "yz2",
  0: "z3",
  1: "xz2",
  2: "xyz",
  3: "xxy",
};
const F_TO_M: Record<FChoice, number> = { z3: 0, xz2: 1, yz2: -1, xyz: 2, zxy2: -2, xxy: 3, yxx: -3 };

// ─── Seeded PRNG (mulberry32) — hydration-safe electron dot clouds ───────────

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ─── Orbital geometry ────────────────────────────────────────────────────────

const CX = 160;
const CY = 160;
const PLUS_COLOR = "#22d3ee"; // cyan-400
const MINUS_COLOR = "#fb7185"; // rose-400
const NODE_COLOR = "#94a3b8"; // slate-400
const NUCLEUS_COLOR = "#fbbf24"; // amber-400

interface Lobe {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rot: number; // degrees; the rotated +x axis points away from the nucleus
  phase: 1 | -1;
}
interface Ring {
  cx: number;
  cy: number;
  r: number;
  phase: 1 | -1;
}
interface Dot {
  x: number;
  y: number;
  r: number;
  phase: 1 | -1;
}
interface NodeLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}
interface OrbitalView {
  kind: "s" | "lobes";
  radius: number;
  lobes: Lobe[];
  rings: Ring[];
  nodeLines: NodeLine[];
  nodeRings: number[];
  dots: Dot[];
  axisTop: string | null;
  axisRight: string | null;
}

/** Electron dots for an s orbital — density falls off from the nucleus and is
 *  suppressed close to each radial-node ring (n − 1 of them). */
function diskDots(seed: string, count: number, radius: number, nodeRings: number[]): Dot[] {
  const rnd = mulberry32(hashSeed(seed));
  const dots: Dot[] = [];
  let guard = 0;
  while (dots.length < count && guard < count * 40) {
    guard += 1;
    const u = rnd();
    const ang = rnd() * Math.PI * 2;
    const r = radius * Math.pow(u, 1.7); // denser near the nucleus
    if (nodeRings.some((nr) => Math.abs(r - nr) < 6)) continue;
    dots.push({ x: CX + Math.cos(ang) * r, y: CY + Math.sin(ang) * r, r: 1.3 + rnd() * 1.3, phase: 1 });
  }
  return dots;
}

/** Electron dots inside rotated ellipse lobes. Sampling is biased toward the
 *  inner (−x′) tip so the cloud is denser near the nucleus. */
function lobeDots(seed: string, lobes: Lobe[], perLobe: number): Dot[] {
  const rnd = mulberry32(hashSeed(seed));
  const dots: Dot[] = [];
  for (const lobe of lobes) {
    for (let i = 0; i < perLobe; i++) {
      const lx = lobe.rx * (2 * Math.pow(rnd(), 0.7) - 1);
      const bMax = lobe.ry * Math.sqrt(Math.max(0, 1 - (lx / lobe.rx) ** 2));
      const ly = (2 * rnd() - 1) * bMax;
      const c = Math.cos((lobe.rot * Math.PI) / 180);
      const s = Math.sin((lobe.rot * Math.PI) / 180);
      dots.push({
        x: lobe.cx + lx * c - ly * s,
        y: lobe.cy + lx * s + ly * c,
        r: 1.3 + rnd() * 1.2,
        phase: lobe.phase,
      });
    }
  }
  return dots;
}

/** Electron dots on a torus cross-section (annulus between rIn and ring radius). */
function ringDots(seed: string, rings: Ring[], perRing: number, rIn: number): Dot[] {
  const rnd = mulberry32(hashSeed(seed));
  const dots: Dot[] = [];
  for (const ring of rings) {
    for (let i = 0; i < perRing; i++) {
      const ang = rnd() * Math.PI * 2;
      const rad = rIn + 1 + rnd() * Math.max(1, ring.r - rIn - 2);
      dots.push({
        x: ring.cx + Math.cos(ang) * rad,
        y: ring.cy + Math.sin(ang) * rad,
        r: 1.2 + rnd() * 1.2,
        phase: ring.phase,
      });
    }
  }
  return dots;
}

function annulusPath(cx: number, cy: number, rOut: number, rIn: number): string {
  return (
    `M ${cx + rOut} ${cy} A ${rOut} ${rOut} 0 1 0 ${cx - rOut} ${cy} A ${rOut} ${rOut} 0 1 0 ${cx + rOut} ${cy} Z ` +
    `M ${cx + rIn} ${cy} A ${rIn} ${rIn} 0 1 0 ${cx - rIn} ${cy} A ${rIn} ${rIn} 0 1 0 ${cx + rIn} ${cy} Z`
  );
}

/** dz² / fz³ cross-section: two lobes along z plus the torus, nodal cones dashed. */
function lobedDz2(seed: string): OrbitalView {
  const lobes: Lobe[] = [
    { cx: CX, cy: CY - 84, rx: 58, ry: 36, rot: -90, phase: 1 },
    { cx: CX, cy: CY + 84, rx: 58, ry: 36, rot: 90, phase: 1 },
  ];
  const rings: Ring[] = [
    { cx: CX - 60, cy: CY, r: 28, phase: -1 },
    { cx: CX + 60, cy: CY, r: 28, phase: -1 },
  ];
  const nodeLines: NodeLine[] = [
    { x1: CX - 106, y1: CY - 60, x2: CX + 106, y2: CY + 60 },
    { x1: CX - 106, y1: CY + 60, x2: CX + 106, y2: CY - 60 },
  ];
  return {
    kind: "lobes",
    radius: 0,
    lobes,
    rings,
    nodeLines,
    nodeRings: [],
    dots: [...lobeDots(seed, lobes, 30), ...ringDots(`${seed}:rings`, rings, 20, 12)],
    axisTop: "z",
    axisRight: "x",
  };
}

function buildView(n: number, l: LValue, m: number, d: DChoice, f: FChoice): OrbitalView {
  // s — spherical cloud with n − 1 dashed radial-node rings
  if (l === 0) {
    const radius = 120;
    const nodes = radialNodes(n, 0);
    const nodeRings: number[] = [];
    for (let i = 1; i <= nodes; i++) nodeRings.push((radius * i) / (nodes + 1));
    return {
      kind: "s",
      radius,
      lobes: [],
      rings: [],
      nodeLines: [],
      nodeRings,
      dots: diskDots(`${n}s`, 150, radius - 6, nodeRings),
      axisTop: null,
      axisRight: null,
    };
  }

  // p — dumbbell; m = 0 → pz (vertical), m = ±1 → px / py (horizontal)
  if (l === 1) {
    const vertical = m === 0;
    const lobes: Lobe[] = vertical
      ? [
          { cx: CX, cy: CY - 66, rx: 66, ry: 40, rot: -90, phase: 1 },
          { cx: CX, cy: CY + 66, rx: 66, ry: 40, rot: 90, phase: -1 },
        ]
      : [
          { cx: CX + 66, cy: CY, rx: 66, ry: 40, rot: 0, phase: 1 },
          { cx: CX - 66, cy: CY, rx: 66, ry: 40, rot: 180, phase: -1 },
        ];
    const nodeLines: NodeLine[] = vertical
      ? [{ x1: 24, y1: CY, x2: 296, y2: CY }]
      : [{ x1: CX, y1: 24, x2: CX, y2: 296 }];
    return {
      kind: "lobes",
      radius: 0,
      lobes,
      rings: [],
      nodeLines,
      nodeRings: [],
      dots: lobeDots(`${n}p:${m}`, lobes, 34),
      axisTop: vertical ? "z" : m === 1 ? "y" : "z",
      axisRight: vertical ? "x" : m === 1 ? "x" : "y",
    };
  }

  if (l === 2) {
    if (d === "z2") return lobedDz2(`${n}d:z2`);

    // dx²−y² — lobes along the axes, nodal lines on the diagonals
    if (d === "x2y2") {
      const lobes: Lobe[] = [
        { cx: CX + 72, cy: CY, rx: 62, ry: 28, rot: 0, phase: 1 },
        { cx: CX - 72, cy: CY, rx: 62, ry: 28, rot: 180, phase: 1 },
        { cx: CX, cy: CY - 72, rx: 62, ry: 28, rot: -90, phase: -1 },
        { cx: CX, cy: CY + 72, rx: 62, ry: 28, rot: 90, phase: -1 },
      ];
      return {
        kind: "lobes",
        radius: 0,
        lobes,
        rings: [],
        nodeRings: [],
        nodeLines: [
          { x1: 40, y1: 40, x2: 280, y2: 280 },
          { x1: 40, y1: 280, x2: 280, y2: 40 },
        ],
        dots: lobeDots(`${n}d:x2y2`, lobes, 26),
        axisTop: "y",
        axisRight: "x",
      };
    }

    // dxy | dyz | dxz — diagonal cloverleaf; nodal planes = the two axes shown
    const lobes: Lobe[] = [
      { cx: CX + 62, cy: CY - 62, rx: 62, ry: 28, rot: -45, phase: 1 },
      { cx: CX - 62, cy: CY + 62, rx: 62, ry: 28, rot: -45, phase: 1 },
      { cx: CX - 62, cy: CY - 62, rx: 62, ry: 28, rot: 45, phase: -1 },
      { cx: CX + 62, cy: CY + 62, rx: 62, ry: 28, rot: 45, phase: -1 },
    ];
    return {
      kind: "lobes",
      radius: 0,
      lobes,
      rings: [],
      nodeRings: [],
      nodeLines: [
        { x1: 24, y1: CY, x2: 296, y2: CY },
        { x1: CX, y1: 24, x2: CX, y2: 296 },
      ],
      dots: lobeDots(`${n}d:${d}`, lobes, 26),
      axisTop: d === "xy" ? "y" : "z",
      axisRight: d === "yz" ? "y" : "x",
    };
  }

  // f — simplified: fz³ drawn like dz², the rest as a 6-lobe flower with 3 nodes
  if (f === "z3") return lobedDz2(`${n}f:z3`);

  const offsets: Record<Exclude<FChoice, "z3">, number> = {
    xz2: 0,
    yz2: 30,
    xyz: 45,
    zxy2: 15,
    xxy: 20,
    yxx: 40,
  };
  const off = offsets[f];
  const lobes: Lobe[] = [];
  const nodeLines: NodeLine[] = [];
  for (let k = 0; k < 6; k++) {
    const deg = 60 * k + off;
    const rad = (deg * Math.PI) / 180;
    lobes.push({
      cx: CX + Math.cos(rad) * 66,
      cy: CY + Math.sin(rad) * 66,
      rx: 56,
      ry: 26,
      rot: deg,
      phase: k % 2 === 0 ? 1 : -1,
    });
  }
  for (let j = 0; j < 3; j++) {
    const deg = 30 + 60 * j + off;
    const rad = (deg * Math.PI) / 180;
    const dx = Math.cos(rad) * 108;
    const dy = Math.sin(rad) * 108;
    nodeLines.push({ x1: CX - dx, y1: CY - dy, x2: CX + dx, y2: CY + dy });
  }
  return {
    kind: "lobes",
    radius: 0,
    lobes,
    rings: [],
    nodeLines,
    nodeRings: [],
    dots: lobeDots(`${n}f:${f}`, lobes, 20),
    axisTop: "y",
    axisRight: "x",
  };
}

// ─── SVG renderer ────────────────────────────────────────────────────────────

function OrbitalSvg({ view, ariaLabel }: { view: OrbitalView; ariaLabel: string }) {
  return (
    <svg
      viewBox="0 0 320 320"
      className="mx-auto h-auto w-full max-w-[320px]"
      role="img"
      aria-label={ariaLabel}
    >
      {/* nucleus */}
      <circle cx={CX} cy={CY} r={11} fill={NUCLEUS_COLOR} opacity={0.22} />
      <circle cx={CX} cy={CY} r={5} fill={NUCLEUS_COLOR} />

      {/* s cloud outline */}
      {view.kind === "s" && (
        <>
          <circle cx={CX} cy={CY} r={view.radius} fill={PLUS_COLOR} opacity={0.08} />
          <circle cx={CX} cy={CY} r={view.radius} fill="none" stroke={PLUS_COLOR} strokeOpacity={0.55} strokeWidth={1.5} />
        </>
      )}

      {/* lobes with phase shading */}
      {view.lobes.map((lo, i) => (
        <ellipse
          key={`lobe-${i}`}
          cx={lo.cx}
          cy={lo.cy}
          rx={lo.rx}
          ry={lo.ry}
          transform={`rotate(${lo.rot} ${lo.cx} ${lo.cy})`}
          fill={lo.phase === 1 ? PLUS_COLOR : MINUS_COLOR}
          fillOpacity={0.18}
          stroke={lo.phase === 1 ? PLUS_COLOR : MINUS_COLOR}
          strokeOpacity={0.85}
          strokeWidth={1.5}
        />
      ))}

      {/* torus cross-sections (dz² / fz³) */}
      {view.rings.map((rg, i) => (
        <path
          key={`ring-${i}`}
          d={annulusPath(rg.cx, rg.cy, rg.r, 12)}
          fillRule="evenodd"
          fill={rg.phase === 1 ? PLUS_COLOR : MINUS_COLOR}
          fillOpacity={0.18}
          stroke={rg.phase === 1 ? PLUS_COLOR : MINUS_COLOR}
          strokeOpacity={0.85}
          strokeWidth={1.5}
        />
      ))}

      {/* seeded electron dot cloud */}
      {view.dots.map((d, i) => (
        <circle key={`dot-${i}`} cx={d.x} cy={d.y} r={d.r} fill={d.phase === 1 ? PLUS_COLOR : MINUS_COLOR} opacity={0.75} />
      ))}

      {/* nodal lines (drawn above the cloud) */}
      {view.nodeLines.map((nl, i) => (
        <line
          key={`nl-${i}`}
          x1={nl.x1}
          y1={nl.y1}
          x2={nl.x2}
          y2={nl.y2}
          stroke={NODE_COLOR}
          strokeWidth={1.5}
          strokeDasharray="6 6"
          opacity={0.85}
        />
      ))}

      {/* radial node rings for s orbitals */}
      {view.nodeRings.map((r, i) => (
        <circle key={`nring-${i}`} cx={CX} cy={CY} r={r} fill="none" stroke={NODE_COLOR} strokeWidth={1.5} strokeDasharray="6 6" opacity={0.85} />
      ))}

      {/* axis labels (universal symbols) */}
      {view.axisTop && (
        <text x={CX} y={18} textAnchor="middle" fontSize={13} fontStyle="italic" fill={NODE_COLOR}>
          {view.axisTop}
        </text>
      )}
      {view.axisRight && (
        <text x={300} y={CY + 4} textAnchor="middle" fontSize={13} fontStyle="italic" fill={NODE_COLOR}>
          {view.axisRight}
        </text>
      )}
    </svg>
  );
}

// ─── Card data ───────────────────────────────────────────────────────────────

interface MeaningCard {
  id: string;
  Icon: LucideIcon;
  titleKey: string;
  bodyKey: string;
  aidKey: string;
}

const MEANING_CARDS: MeaningCard[] = [
  { id: "n", Icon: Layers, titleKey: "orb.card.n.title", bodyKey: "orb.card.n.body", aidKey: "orb.card.n.aid" },
  { id: "l", Icon: Orbit, titleKey: "orb.card.l.title", bodyKey: "orb.card.l.body", aidKey: "orb.card.l.aid" },
  { id: "m", Icon: CircleDot, titleKey: "orb.card.m.title", bodyKey: "orb.card.m.body", aidKey: "orb.card.m.aid" },
  { id: "s", Icon: Sparkles, titleKey: "orb.card.s.title", bodyKey: "orb.card.s.body", aidKey: "orb.card.s.aid" },
];

interface RuleCard {
  id: string;
  Icon: LucideIcon;
  titleKey: string;
  bodyKey: string;
  accent: "rose" | "amber" | "emerald";
}

const RULE_CARDS: RuleCard[] = [
  { id: "pauli", Icon: CircleDot, titleKey: "orb.rule.pauli.title", bodyKey: "orb.rule.pauli.body", accent: "rose" },
  { id: "hund", Icon: Sparkles, titleKey: "orb.rule.hund.title", bodyKey: "orb.rule.hund.body", accent: "amber" },
  { id: "aufbau", Icon: Layers, titleKey: "orb.rule.aufbau.title", bodyKey: "orb.rule.aufbau.body", accent: "emerald" },
];

const RULE_ACCENTS: Record<RuleCard["accent"], string> = {
  rose: "from-rose-500/20 to-rose-500/5 ring-rose-400/40 text-rose-300",
  amber: "from-amber-500/20 to-amber-500/5 ring-amber-400/40 text-amber-300",
  emerald: "from-emerald-500/20 to-emerald-500/5 ring-emerald-400/40 text-emerald-300",
};

// ─── Quiz (answers generated from the real rules above) ──────────────────────

interface QuizQ {
  qKey: string;
  options: string[];
  answer: number;
  explainKey: string;
}

function buildQuiz(): QuizQ[] {
  const at = (opts: string[], val: string) => opts.indexOf(val);
  const q1v = String(radialNodes(4, 0)); // 4s → 3 radial nodes
  const q2v = String(2 * 2 + 1); // d subshell → 5 orbitals
  const q3v = String(subshellCapacity(2)); // 3d → 10 electrons
  const q4v = String(angularNodes(1)); // p → 1 angular node
  const q6v = String(shellCapacity(3)); // n = 3 → 18 electrons
  const q1 = ["1", q1v, "0", "4"];
  const q2 = ["3", q2v, "7", "1"];
  const q3 = ["6", "2", q3v, "14"];
  const q4 = ["2", q4v, "0", "3"];
  const q5 = ["n", "l", "m", "s"];
  const q6 = ["32", q6v, "2", "8"];
  return [
    { qKey: "orb.quiz.q1", options: q1, answer: at(q1, q1v), explainKey: "orb.quiz.e1" },
    { qKey: "orb.quiz.q2", options: q2, answer: at(q2, q2v), explainKey: "orb.quiz.e2" },
    { qKey: "orb.quiz.q3", options: q3, answer: at(q3, q3v), explainKey: "orb.quiz.e3" },
    { qKey: "orb.quiz.q4", options: q4, answer: at(q4, q4v), explainKey: "orb.quiz.e4" },
    { qKey: "orb.quiz.q5", options: q5, answer: at(q5, "m"), explainKey: "orb.quiz.e5" },
    { qKey: "orb.quiz.q6", options: q6, answer: at(q6, q6v), explainKey: "orb.quiz.e6" },
  ];
}

const QUIZ: QuizQ[] = buildQuiz();

// ─── Component ───────────────────────────────────────────────────────────────

export function OrbitalViewer() {
  const { t } = useI18n();
  const { addXp } = useGame();

  const [n, setN] = useState(2);
  const [l, setL] = useState<LValue>(1);
  const [m, setM] = useState(0);
  const [dChoice, setDChoice] = useState<DChoice>("z2");
  const [fChoice, setFChoice] = useState<FChoice>("z3");

  const handleN = (val: number) => {
    setN(val);
    setL(Math.min(l, val - 1) as LValue);
    setM(0);
    setDChoice("z2");
    setFChoice("z3");
  };

  const handleL = (val: LValue) => {
    setL(val);
    setM(0);
    setDChoice("z2");
    setFChoice("z3");
  };

  const handleM = (val: number) => {
    setM(val);
    if (l === 2) setDChoice(M_TO_D[val]);
    if (l === 3) setFChoice(M_TO_F[val]);
  };

  const handleD = (val: DChoice) => {
    setDChoice(val);
    setM(D_TO_M[val]);
  };

  const handleF = (val: FChoice) => {
    setFChoice(val);
    setM(F_TO_M[val]);
  };

  const letter = L_LETTERS[l];
  const suffix =
    l === 0
      ? ""
      : l === 1
        ? m === 0
          ? "z"
          : m === 1
            ? "x"
            : "y"
        : l === 2
          ? D_SUFFIX[dChoice]
          : F_SUFFIX[fChoice];
  const shapeKey =
    l === 0
      ? "orb.shape.spherical"
      : l === 1
        ? "orb.shape.dumbbell"
        : l === 2
          ? "orb.shape.clover"
          : "orb.shape.complex";
  const radial = radialNodes(n, l);
  const angular = angularNodes(l);
  const capacity = subshellCapacity(l);

  // Hydration-safe: seeded PRNG, recomputed only when the orbital changes.
  const view = useMemo(() => buildView(n, l, m, dChoice, fChoice), [n, l, m, dChoice, fChoice]);

  // Quiz state (XP granted at most once per question, even after restarts)
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const xpGranted = useRef<Set<number>>(new Set());
  const q = QUIZ[Math.min(qIdx, QUIZ.length - 1)];
  const answered = picked !== null;
  const quizDone = qIdx >= QUIZ.length;

  const pickOption = (i: number) => {
    if (answered) return;
    setPicked(i);
    if (i === q.answer) {
      setScore((s) => s + 1);
      if (!xpGranted.current.has(qIdx)) {
        xpGranted.current.add(qIdx);
        addXp(10);
      }
    }
  };

  const nextQuestion = () => {
    setPicked(null);
    setQIdx((i) => i + 1);
  };

  const restartQuiz = () => {
    setQIdx(0);
    setPicked(null);
    setScore(0);
  };

  const chipCls = (active: boolean) =>
    cn(
      "flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border px-3 text-sm font-bold transition-colors",
      active
        ? "border-primary bg-primary/15 text-primary"
        : "border-border/60 bg-background/40 text-muted-foreground hover:bg-background/70"
    );

  const readouts: { label: string; value: ReactNode; formula: string }[] = [
    {
      label: t("orb.readout.designation"),
      value: (
        <span className="font-mono">
          {n}
          {letter}
          {suffix && <span className="italic text-cyan-300">{suffix}</span>}
        </span>
      ),
      formula: "",
    },
    { label: t("orb.readout.radial"), value: radial, formula: t("orb.readout.radialFormula") },
    { label: t("orb.readout.angular"), value: angular, formula: t("orb.readout.angularFormula") },
    { label: t("orb.readout.electrons"), value: capacity, formula: t("orb.readout.electronsFormula") },
    { label: t("orb.readout.shape"), value: t(shapeKey), formula: "" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/10 ring-1 ring-cyan-400/40">
          <Orbit className="h-6 w-6 text-cyan-300" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight">{t("module.orbitals.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("module.orbitals.desc")}</p>
        </div>
      </div>

      {/* Selector + Viewer */}
      <div className="grid gap-4 lg:grid-cols-5">
        {/* Quantum number selectors */}
        <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6 lg:col-span-2">
          <h2 className="text-base font-bold">{t("orb.section.controls.title")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("orb.section.controls.desc")}</p>

          <div className="mt-5">
            <div className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("orb.n.label")}</div>
            <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
              {[1, 2, 3, 4, 5, 6].map((v) => (
                <button key={v} type="button" onClick={() => handleN(v)} className={chipCls(n === v)}>
                  {v}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">{t("orb.n.hint")}</p>
          </div>

          <div className="mt-5">
            <div className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("orb.l.label")}</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[0, 1, 2, 3]
                .filter((v) => v < n)
                .map((v) => {
                  const lv = v as LValue;
                  return (
                    <button
                      key={v}
                      type="button"
                      onClick={() => handleL(lv)}
                      title={t(L_ORIGIN_KEYS[lv])}
                      className={chipCls(l === lv)}
                    >
                      <span className="flex flex-col items-center leading-tight">
                        <span>{L_LETTERS[lv]}</span>
                        <span className="text-[9px] font-medium opacity-70">{t(L_ORIGIN_KEYS[lv])}</span>
                      </span>
                    </button>
                  );
                })}
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">{t("orb.l.hint")}</p>
          </div>

          <div className="mt-5">
            <div className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("orb.m.label")}</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {Array.from({ length: 2 * l + 1 }, (_, i) => i - l).map((v) => (
                <button key={v} type="button" onClick={() => handleM(v)} className={chipCls(m === v)}>
                  {v < 0 ? `\u2212${-v}` : v}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">{t("orb.m.hint")}</p>
          </div>

          <div className="mt-5 rounded-xl border border-border/40 bg-background/40 px-3 py-2.5 text-center font-mono text-sm font-bold text-cyan-200">
            n = {n} · l = {l} · m = {m}
          </div>
        </section>

        {/* Viewer */}
        <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6 lg:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
              {t("orb.section.viewer.title")}
            </h2>
            <span className="rounded-full border border-cyan-400/40 bg-cyan-400/10 px-3 py-1 font-mono text-sm font-bold text-cyan-200">
              {n}
              {letter}
              {suffix && <span className="italic">{suffix}</span>}
            </span>
          </div>

          {l === 2 && (
            <div className="mt-4">
              <div className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                {t("orb.chips.d.label")}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {(Object.keys(D_LABEL) as DChoice[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => handleD(k)}
                    className={cn(chipCls(dChoice === k), "font-mono")}
                  >
                    {D_LABEL[k]}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{t("orb.chips.hint")}</p>
              <p className="mt-1 text-xs text-muted-foreground">{t(`orb.d.desc.${dChoice}`)}</p>
            </div>
          )}

          {l === 3 && (
            <div className="mt-4">
              <div className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                {t("orb.chips.f.label")}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {(Object.keys(F_LABEL) as FChoice[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => handleF(k)}
                    className={cn(chipCls(fChoice === k), "font-mono")}
                  >
                    {F_LABEL[k]}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{t("orb.chips.hint")}</p>
              <p className="mt-1 text-xs text-muted-foreground">{t(`orb.f.desc.${fChoice}`)}</p>
              <p className="mt-1 text-xs italic text-muted-foreground/80">{t("orb.f.note")}</p>
            </div>
          )}

          <div className="mt-4">
            <OrbitalSvg view={view} ariaLabel={t("orb.viewer.aria")} />
          </div>

          {/* Phase legend */}
          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: PLUS_COLOR, opacity: 0.5 }} />
              {t("orb.legend.plus")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: MINUS_COLOR, opacity: 0.5 }} />
              {t("orb.legend.minus")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <svg width="18" height="4" aria-hidden="true">
                <line x1="0" y1="2" x2="18" y2="2" stroke={NODE_COLOR} strokeWidth="1.5" strokeDasharray="4 3" />
              </svg>
              {t("orb.legend.node")}
            </span>
          </div>

          {/* Readouts */}
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {readouts.map((r, i) => (
              <div key={i} className="rounded-xl border border-border/40 bg-background/40 p-3">
                <div className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{r.label}</div>
                <div className="mt-1 truncate text-xl font-black text-foreground">{r.value}</div>
                {r.formula && <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">{r.formula}</div>}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Quantum number meaning cards */}
      <section>
        <h2 className="text-lg font-bold">{t("orb.section.meanings.title")}</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MEANING_CARDS.map((c) => (
            <div key={c.id} className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500/20 to-violet-500/10 ring-1 ring-cyan-400/40">
                  <c.Icon className="h-5 w-5 text-cyan-300" />
                </div>
                <h3 className="text-sm font-bold">{t(c.titleKey)}</h3>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">{t(c.bodyKey)}</p>
              <p className="mt-2.5 border-l-2 border-cyan-400/40 pl-2.5 text-xs italic leading-relaxed text-muted-foreground">
                {t(c.aidKey)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Filling rules */}
      <section>
        <h2 className="text-lg font-bold">{t("orb.section.rules.title")}</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          {RULE_CARDS.map((c) => (
            <div key={c.id} className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur">
              <div className="flex items-center gap-2">
                <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ring-1", RULE_ACCENTS[c.accent])}>
                  <c.Icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-bold">{t(c.titleKey)}</h3>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">{t(c.bodyKey)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Electron capacity reference table */}
      <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
        <h2 className="text-lg font-bold">{t("orb.section.table.title")}</h2>
        <div className="mt-4 overflow-hidden rounded-xl border border-border/40">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-background/60 text-[10px] uppercase tracking-wide text-muted-foreground sm:text-xs">
              <tr>
                <th className="px-2.5 py-2.5 sm:px-3">{t("orb.table.shell")}</th>
                <th className="px-2.5 py-2.5 sm:px-3">{t("orb.table.subshells")}</th>
                <th className="px-2.5 py-2.5 sm:px-3">{t("orb.table.orbitals")}</th>
                <th className="px-2.5 py-2.5 sm:px-3">{t("orb.table.electrons")}</th>
              </tr>
            </thead>
            <tbody>
              {[1, 2, 3, 4].map((row) => (
                <tr key={row} className="border-t border-border/40">
                  <td className="px-2.5 py-2.5 font-mono font-bold text-cyan-300 sm:px-3">n = {row}</td>
                  <td className="px-2.5 py-2.5 sm:px-3">
                    <div className="flex flex-wrap gap-1">
                      {Array.from({ length: row }, (_, i) => (
                        <span
                          key={i}
                          className="rounded border border-border/40 bg-background/40 px-1.5 py-0.5 font-mono text-[10px] sm:text-xs"
                        >
                          {row}
                          {L_LETTERS[i]}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-2.5 py-2.5 font-mono sm:px-3">{row * row}</td>
                  <td className="px-2.5 py-2.5 font-mono font-bold text-amber-300 sm:px-3">{shellCapacity(row)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{t("orb.table.pattern")}</p>
      </section>

      {/* Quiz */}
      <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
        <h2 className="text-lg font-bold">{t("orb.section.quiz.title")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("orb.quiz.desc")}</p>

        {!quizDone ? (
          <div className="mt-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                {t("orb.quiz.progress", { n: qIdx + 1 })}
              </span>
              <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                +10 XP
              </span>
            </div>
            <p className="mt-2 text-base font-bold">{t(q.qKey)}</p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {q.options.map((opt, i) => {
                const isCorrect = i === q.answer;
                const isPicked = i === picked;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={answered}
                    onClick={() => pickOption(i)}
                    className={cn(
                      "flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-left text-sm font-semibold transition-colors",
                      !answered && "border-border/60 bg-background/40 hover:bg-background/70",
                      answered && isCorrect && "border-emerald-400/60 bg-emerald-400/10 text-emerald-200",
                      answered && isPicked && !isCorrect && "border-rose-400/60 bg-rose-400/10 text-rose-200",
                      answered && !isCorrect && !isPicked && "border-border/40 bg-background/20 text-muted-foreground opacity-60"
                    )}
                  >
                    <span>{opt}</span>
                    {answered && isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                    {answered && isPicked && !isCorrect && <XCircle className="h-4 w-4 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {answered && (
              <div
                className={cn(
                  "mt-4 rounded-xl border p-3.5",
                  picked === q.answer ? "border-emerald-400/40 bg-emerald-400/5" : "border-rose-400/40 bg-rose-400/5"
                )}
              >
                <div
                  className={cn(
                    "flex items-center gap-2 text-sm font-bold",
                    picked === q.answer ? "text-emerald-300" : "text-rose-300"
                  )}
                >
                  {picked === q.answer ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <XCircle className="h-4 w-4 shrink-0" />}
                  {picked === q.answer ? t("orb.quiz.correct") : t("orb.quiz.wrong")}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{t(q.explainKey)}</p>
                <button
                  type="button"
                  onClick={nextQuestion}
                  className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-primary bg-primary/15 px-4 text-sm font-bold text-primary hover:bg-primary/25"
                >
                  {qIdx === QUIZ.length - 1 ? t("orb.quiz.finish") : t("orb.quiz.next")}
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-cyan-400/40 bg-cyan-400/5 p-6 text-center">
            <Sparkles className="mx-auto h-8 w-8 text-cyan-300" />
            <p className="mt-2 text-lg font-extrabold">{t("orb.quiz.done")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("orb.quiz.score", { score })}</p>
            <button
              type="button"
              onClick={restartQuiz}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border/60 bg-background/40 px-4 text-sm font-bold text-foreground hover:bg-background/70"
            >
              <RotateCcw className="h-4 w-4" />
              {t("orb.quiz.restart")}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
