// Electron configuration helpers — subshell definitions, Aufbau filling order,
// and orbital box notation generation.

export interface Subshell {
  /** e.g. "1s", "2p", "3d", "4f" */
  label: string;
  /** Principal quantum number n (1-7) */
  n: number;
  /** Azimuthal letter */
  letter: "s" | "p" | "d" | "f";
  /** Number of orbitals (s=1, p=3, d=5, f=7) */
  orbitals: number;
  /** Max electrons (2 × orbitals) */
  capacity: number;
  /** Approximate relative energy level (higher = fills later in Aufbau) */
  energy: number;
}

// Aufbau filling order: 1s 2s 2p 3s 3p 4s 3d 4p 5s 4d 5p 6s 4f 5d 6p 7s 5f 6d 7p
const AUFBAU_ORDER: { n: number; letter: "s" | "p" | "d" | "f" }[] = [
  { n: 1, letter: "s" },
  { n: 2, letter: "s" },
  { n: 2, letter: "p" },
  { n: 3, letter: "s" },
  { n: 3, letter: "p" },
  { n: 4, letter: "s" },
  { n: 3, letter: "d" },
  { n: 4, letter: "p" },
  { n: 5, letter: "s" },
  { n: 4, letter: "d" },
  { n: 5, letter: "p" },
  { n: 6, letter: "s" },
  { n: 4, letter: "f" },
  { n: 5, letter: "d" },
  { n: 6, letter: "p" },
  { n: 7, letter: "s" },
  { n: 5, letter: "f" },
  { n: 6, letter: "d" },
  { n: 7, letter: "p" },
];

const ORBITAL_COUNT: Record<"s" | "p" | "d" | "f", number> = {
  s: 1,
  p: 3,
  d: 5,
  f: 7,
};

// Known Aufbau exceptions (Cr, Cu, Nb, Mo, Ru, Rh, Pd, Ag, Pt, Au)
const EXCEPTIONS: Record<number, string> = {
  24: "1s² 2s² 2p⁶ 3s² 3p⁶ 4s¹ 3d⁵",  // Cr — half-filled d
  29: "1s² 2s² 2p⁶ 3s² 3p⁶ 4s¹ 3d¹⁰", // Cu — filled d
  41: "1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d¹⁰ 4p⁶ 5s¹ 4d⁴", // Nb
  42: "1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d¹⁰ 4p⁶ 5s¹ 4d⁵", // Mo
  44: "1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d¹⁰ 4p⁶ 5s¹ 4d⁷", // Ru
  45: "1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d¹⁰ 4p⁶ 5s¹ 4d⁸", // Rh
  46: "1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d¹⁰ 4p⁶ 4d¹⁰",     // Pd — no 5s
  47: "1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d¹⁰ 4p⁶ 5s¹ 4d¹⁰", // Ag
  78: "1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d¹⁰ 4p⁶ 5s² 4d¹⁰ 5p⁶ 6s¹ 4f¹⁴ 5d⁹", // Pt
  79: "1s² 2s² 2p⁶ 3s² 3p⁶ 4s² 3d¹⁰ 4p⁶ 5s² 4d¹⁰ 5p⁶ 6s¹ 4f¹⁴ 5d¹⁰", // Au
};

/** Build the list of all subshells in Aufbau order with metadata. */
export const ALL_SUBSHELLS: Subshell[] = AUFBAU_ORDER.map((s, i) => ({
  label: `${s.n}${s.letter}`,
  n: s.n,
  letter: s.letter,
  orbitals: ORBITAL_COUNT[s.letter],
  capacity: ORBITAL_COUNT[s.letter] * 2,
  energy: i,
}));

/**
 * Distribute `electrons` across subshells following the Aufbau principle.
 * Returns an array of { subshell, electrons } in filling order.
 */
export interface FilledSubshell {
  subshell: Subshell;
  electrons: number;
  /** How many orbitals are actually used (ceil(electrons/2)) */
  usedOrbitals: number;
}

export function fillElectrons(electrons: number): FilledSubshell[] {
  let remaining = Math.max(0, electrons);
  const result: FilledSubshell[] = [];

  for (const sub of ALL_SUBSHELLS) {
    if (remaining <= 0) break;
    const take = Math.min(sub.capacity, remaining);
    result.push({
      subshell: sub,
      electrons: take,
      usedOrbitals: Math.ceil(take / 2),
    });
    remaining -= take;
  }
  return result;
}

/**
 * Generate orbital box notation: for each subshell, an array of orbitals,
 * each containing 0, 1, or 2 electrons (shown as ↑, ↑↓, or empty).
 * Electrons fill singly first (Hund's rule), then pair.
 */
export interface OrbitalBox {
  subshell: Subshell;
  boxes: { spin: "empty" | "up" | "updown" }[];
}

export function getOrbitalBoxes(electrons: number): OrbitalBox[] {
  const filled = fillElectrons(electrons);
  return filled.map(({ subshell, electrons: e }) => {
    const boxes: { spin: "empty" | "up" | "updown" }[] = [];
    // Initialize all orbitals as empty
    for (let i = 0; i < subshell.orbitals; i++) {
      boxes.push({ spin: "empty" });
    }
    // First pass: fill one electron (up spin) per orbital (Hund's rule)
    let toPlace = e;
    for (let i = 0; i < subshell.orbitals && toPlace > 0; i++) {
      boxes[i] = { spin: "up" };
      toPlace--;
    }
    // Second pass: pair up (add down spin)
    for (let i = 0; i < subshell.orbitals && toPlace > 0; i++) {
      boxes[i] = { spin: "updown" };
      toPlace--;
    }
    return { subshell, boxes };
  });
}

/** Format the electron configuration as a string with Unicode superscripts. */
export function formatConfig(electrons: number): string {
  // Check for known exceptions
  if (EXCEPTIONS[electrons]) return EXCEPTIONS[electrons];

  const filled = fillElectrons(electrons);
  const SUP: Record<string, string> = {
    "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
    "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
  };
  const sup = (n: number) => String(n).split("").map((d) => SUP[d]).join("");
  return filled.map((f) => `${f.subshell.label}${sup(f.electrons)}`).join(" ");
}

/** Get the noble-gas shorthand configuration. */
export function formatNobleGasConfig(electrons: number): string {
  const NOBLE: Record<number, string> = {
    2: "[He]",
    10: "[Ne]",
    18: "[Ar]",
    36: "[Kr]",
    54: "[Xe]",
    86: "[Rn]",
  };
  let core = 0;
  let coreSymbol = "";
  for (const z of [86, 54, 36, 18, 10, 2]) {
    if (electrons > z) {
      core = z;
      coreSymbol = NOBLE[z];
      break;
    }
  }
  if (core === 0) return formatConfig(electrons);

  const remaining = electrons - core;
  const SUP: Record<string, string> = {
    "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
    "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
  };
  const sup = (n: number) => String(n).split("").map((d) => SUP[d]).join("");

  // For exceptions, we need to recompute the valence part
  if (EXCEPTIONS[electrons]) {
    const fullConfig = EXCEPTIONS[electrons];
    // Remove the core part
    const coreConfig = formatConfig(core);
    let valence = fullConfig;
    if (fullConfig.startsWith(coreConfig + " ")) {
      valence = fullConfig.slice(coreConfig.length + 1);
    }
    return `${coreSymbol} ${valence}`;
  }

  const filled = fillElectrons(electrons);
  const coreFilled = fillElectrons(core);
  const valenceShells = filled.slice(coreFilled.length);
  if (valenceShells.length === 0) return coreSymbol;
  return `${coreSymbol} ${valenceShells.map((f) => `${f.subshell.label}${sup(f.electrons)}`).join(" ")}`;
}

/** Get valence electrons (outermost shell). */
export function getValenceCount(electrons: number): number {
  const filled = fillElectrons(electrons);
  if (filled.length === 0) return 0;
  return filled[filled.length - 1].electrons;
}

/** Get the block (s/p/d/f) based on the last-filled subshell. */
export function getBlock(electrons: number): "s" | "p" | "d" | "f" {
  const filled = fillElectrons(electrons);
  if (filled.length === 0) return "s";
  return filled[filled.length - 1].subshell.letter;
}

/** Quantum numbers for a given subshell. */
export function getQuantumNumbers(n: number, letter: "s" | "p" | "d" | "f") {
  const l_map = { s: 0, p: 1, d: 2, f: 3 };
  const l = l_map[letter];
  const m_values: number[] = [];
  for (let i = -l; i <= l; i++) m_values.push(i);
  return {
    n,
    l,
    letter,
    m_values,
    orbitals: 2 * l + 1,
    maxElectrons: 2 * (2 * l + 1),
  };
}
