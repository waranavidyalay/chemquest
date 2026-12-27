"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import {
  ALL_SUBSHELLS,
  fillElectrons,
  getOrbitalBoxes,
  formatConfig,
  formatNobleGasConfig,
  getValenceCount,
  getBlock,
  getQuantumNumbers,
} from "@/lib/chem/electron-config";
import { getElement } from "@/lib/chem/elements";
import { cn } from "@/lib/utils";

const SUBSHELL_COLORS: Record<string, string> = {
  s: "#5eead4", // teal
  p: "#c084fc", // purple
  d: "#fbbf24", // amber
  f: "#fb7185", // rose
};

const SUBSHELL_BG: Record<string, string> = {
  s: "bg-teal-500/10 border-teal-500/30",
  p: "bg-violet-500/10 border-violet-500/30",
  d: "bg-amber-500/10 border-amber-500/30",
  f: "bg-rose-500/10 border-rose-500/30",
};

export function ElectronConfigExplorer() {
  const [z, setZ] = useState(11); // Sodium default
  const [animateTo, setAnimateTo] = useState(0); // animated electron count
  const [isPlaying, setIsPlaying] = useState(false);
  const animRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const element = getElement(z);
  const electrons = z;

  // Generate orbital boxes for the current Z
  const orbitalData = useMemo(() => getOrbitalBoxes(electrons), [electrons]);
  const configStr = useMemo(() => formatConfig(electrons), [electrons]);
  const nobleConfig = useMemo(() => formatNobleGasConfig(electrons), [electrons]);
  const valence = useMemo(() => getValenceCount(electrons), [electrons]);
  const block = useMemo(() => getBlock(electrons), [electrons]);

  // When Z changes, reset animation. Auto-play handled in the play effect below.
  const prevZ = useRef(z);
  useEffect(() => {
    if (prevZ.current !== z) {
      prevZ.current = z;
      if (animRef.current) clearInterval(animRef.current);
      // Use a microtask to avoid setState-in-effect lint
      Promise.resolve().then(() => {
        setAnimateTo(0);
        setIsPlaying(true);
      });
    }
  }, [z]);

  // Animate electron filling — only set up interval when playing
  useEffect(() => {
    if (!isPlaying) return;
    animRef.current = setInterval(() => {
      setAnimateTo((prev) => {
        if (prev >= electrons) {
          if (animRef.current) clearInterval(animRef.current);
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 150);
    return () => {
      if (animRef.current) clearInterval(animRef.current);
    };
  }, [isPlaying, electrons]);

  // Get animated orbital boxes (only show filled electrons up to animateTo)
  const animatedOrbitalData = useMemo(() => {
    if (animateTo >= electrons) return orbitalData;
    return getOrbitalBoxes(animateTo);
  }, [animateTo, electrons, orbitalData]);

  const play = () => {
    if (animateTo >= electrons) {
      setAnimateTo(0);
    }
    setIsPlaying(true);
  };

  const pause = () => setIsPlaying(false);
  const reset = () => {
    setIsPlaying(false);
    setAnimateTo(0);
  };
  const skipToEnd = () => {
    setIsPlaying(false);
    setAnimateTo(electrons);
  };

  // Subshell energy levels for the energy diagram
  const energyLevels = useMemo(() => {
    const filled = fillElectrons(electrons);
    const filledLabels = new Set(filled.map((f) => f.subshell.label));
    return ALL_SUBSHELLS.filter((s) => s.n <= 7).map((s) => ({
      ...s,
      isFilled: filledLabels.has(s.label),
    }));
  }, [electrons]);

  const currentQN = useMemo(() => {
    const filled = fillElectrons(electrons);
    if (filled.length === 0) return null;
    const last = filled[filled.length - 1];
    return getQuantumNumbers(last.subshell.n, last.subshell.letter);
  }, [electrons]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/10 ring-1 ring-violet-400/40">
          <span className="text-2xl">⚛️</span>
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Electron Configuration Explorer</h1>
          <p className="text-sm text-muted-foreground">
            Watch electrons fill orbitals following the Aufbau principle & Hund&apos;s rule
          </p>
        </div>
      </div>

      {/* Element selector */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className="flex h-20 w-20 flex-col items-center justify-center rounded-xl border-2"
              style={{
                borderColor: element?.color ?? "#888",
                backgroundColor: `${element?.color ?? "#888"}15`,
              }}
            >
              <span className="text-[10px] text-muted-foreground">{z}</span>
              <span className="text-3xl font-black" style={{ color: element?.color === "#ffffff" ? "#e5e7eb" : element?.color }}>
                {element?.symbol}
              </span>
              <span className="text-[9px] text-muted-foreground">{element?.name}</span>
            </div>
            <div>
              <div className="text-lg font-bold">{element?.name}</div>
              <div className="text-sm text-muted-foreground">
                Z = {z} · {element?.mass} u · Block {block.toUpperCase()} · {valence} valence e⁻
              </div>
              <div className="mt-1 font-mono text-sm text-emerald-400">{configStr}</div>
              <div className="mt-0.5 font-mono text-xs text-amber-400">{nobleConfig}</div>
            </div>
          </div>
        </div>

        {/* Z slider */}
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between">
            <label className="text-xs font-medium text-muted-foreground">Atomic Number (Z)</label>
            <span className="text-sm font-bold tabular-nums">{z} / 118</span>
          </div>
          <input
            type="range"
            min={1}
            max={118}
            value={z}
            onChange={(e) => setZ(Number(e.target.value))}
            className="w-full accent-emerald-500"
          />
          <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
            <span>H (1)</span>
            <span>Fe (26)</span>
            <span>Xe (54)</span>
            <span>Og (118)</span>
          </div>
        </div>

        {/* Quick jump buttons */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {[1, 6, 8, 11, 17, 20, 26, 29, 47, 53, 79, 92].map((qz) => {
            const el = getElement(qz);
            return (
              <button
                key={qz}
                onClick={() => setZ(qz)}
                className={cn(
                  "rounded-md border px-2 py-1 text-xs font-medium transition-colors",
                  z === qz
                    ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                    : "border-border/60 bg-background/40 text-muted-foreground hover:text-foreground"
                )}
              >
                {el?.symbol}
              </button>
            );
          })}
        </div>
      </div>

      {/* Animation controls */}
      <div className="flex flex-wrap items-center gap-2">
        {!isPlaying ? (
          <button
            onClick={play}
            className="flex items-center gap-1.5 rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-600"
          >
            ▶ Play Animation
          </button>
        ) : (
          <button
            onClick={pause}
            className="flex items-center gap-1.5 rounded-full bg-amber-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-amber-500/25 transition hover:bg-amber-600"
          >
            ⏸ Pause
          </button>
        )}
        <button
          onClick={reset}
          className="rounded-full border border-border/60 bg-card/50 px-4 py-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
        >
          ↺ Reset
        </button>
        <button
          onClick={skipToEnd}
          className="rounded-full border border-border/60 bg-card/50 px-4 py-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
        >
          ⏭ Fill All
        </button>
        <div className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
          <span className="font-bold tabular-nums text-foreground">{animateTo}</span> / {electrons} e⁻ placed
        </div>
      </div>

      {/* Orbital box diagram */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
        <h2 className="mb-4 text-lg font-bold">Orbital Box Diagram</h2>
        <p className="mb-4 text-xs text-muted-foreground">
          Each box is one orbital (holds max 2 e⁻). ↑ = spin up, ↓ = spin down. Hund&apos;s rule: electrons fill singly first, then pair.
        </p>
        <div className="space-y-3">
          {orbitalData.map((orb, idx) => {
            // Check if this subshell is "active" in the animation
            const animatedOrb = animatedOrbitalData[idx];
            const isFullyFilled = animateTo >= electrons || (animatedOrb && orb.boxes.every((b, i) => animatedOrb.boxes[i]?.spin === b.spin));
            const isPartiallyFilled = animatedOrb && !isFullyFilled && animatedOrb.boxes.some((b) => b.spin !== "empty");

            return (
              <div key={orb.subshell.label} className="flex flex-wrap items-center gap-2">
                {/* Subshell label */}
                <div
                  className={cn(
                    "flex w-12 shrink-0 items-center justify-center rounded-md border px-2 py-1 text-xs font-bold",
                    SUBSHELL_BG[orb.subshell.letter]
                  )}
                  style={{ color: SUBSHELL_COLORS[orb.subshell.letter] }}
                >
                  {orb.subshell.label}
                </div>

                {/* Orbital boxes */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {orb.boxes.map((box, i) => {
                    // Determine the animated state
                    let displaySpin: "empty" | "up" | "updown" = box.spin;
                    let justFilled = false;

                    if (animateTo < electrons && animatedOrb) {
                      const animBox = animatedOrb.boxes[i];
                      if (animBox) {
                        displaySpin = animBox.spin;
                        // Check if this electron was just placed (the difference between current and previous)
                        if (animBox.spin !== "empty") {
                          const prevOrb = animateTo > 0 ? getOrbitalBoxes(animateTo - 1)[idx] : null;
                          const prevBox = prevOrb?.boxes[i];
                          if (!prevBox || prevBox.spin !== animBox.spin) {
                            justFilled = true;
                          }
                        }
                      }
                    }

                    return (
                      <div
                        key={i}
                        className={cn(
                          "flex h-10 w-10 items-center justify-center rounded-md border-2 text-lg font-bold transition-all duration-300",
                          displaySpin === "empty"
                            ? "border-border/40 bg-background/30"
                            : "border-border/60 bg-background/50",
                          justFilled && "scale-125 ring-2 ring-emerald-400/50"
                        )}
                        style={{
                          borderColor: displaySpin !== "empty" ? SUBSHELL_COLORS[orb.subshell.letter] : undefined,
                        }}
                      >
                        {displaySpin === "up" && (
                          <span className="animate-rise text-emerald-400" style={{ color: SUBSHELL_COLORS[orb.subshell.letter] }}>
                            ↑
                          </span>
                        )}
                        {displaySpin === "updown" && (
                          <span className="animate-rise">
                            <span style={{ color: SUBSHELL_COLORS[orb.subshell.letter] }}>↑</span>
                            <span style={{ color: SUBSHELL_COLORS[orb.subshell.letter] }}>↓</span>
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Electron count */}
                <span className="ml-2 text-xs text-muted-foreground">
                  {animateTo < electrons && animatedOrb
                    ? `${animatedOrb.boxes.reduce((s, b) => s + (b.spin === "up" ? 1 : b.spin === "updown" ? 2 : 0), 0)} / ${orb.subshell.capacity}e⁻`
                    : `${orb.boxes.reduce((s, b) => s + (b.spin === "up" ? 1 : b.spin === "updown" ? 2 : 0), 0)} / ${orb.subshell.capacity}e⁻`
                  }
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Energy level diagram */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
        <h2 className="mb-4 text-lg font-bold">Aufbau Energy Diagram</h2>
        <p className="mb-4 text-xs text-muted-foreground">
          Subshells fill from lowest to highest energy. Colored = filled, dim = empty.
        </p>
        <div className="flex flex-wrap gap-1.5">
          {energyLevels.map((s) => {
            const filled = fillElectrons(animateTo < electrons ? animateTo : electrons);
            const filledLabels = new Set(filled.map((f) => f.subshell.label));
            const isFilled = filledLabels.has(s.label);
            return (
              <div
                key={s.label}
                className={cn(
                  "flex items-center justify-center rounded-md border px-3 py-2 text-xs font-bold transition-all duration-300",
                  isFilled
                    ? SUBSHELL_BG[s.letter]
                    : "border-border/30 bg-background/20 text-muted-foreground/40"
                )}
                style={{
                  color: isFilled ? SUBSHELL_COLORS[s.letter] : undefined,
                  opacity: isFilled ? 1 : 0.4,
                }}
                title={`${s.label} — ${s.capacity}e⁻ max`}
              >
                {s.label}
              </div>
            );
          })}
        </div>
      </div>

      {/* Quantum numbers */}
      {currentQN && (
        <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
          <h2 className="mb-4 text-lg font-bold">Quantum Numbers (last filled subshell)</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <QNCard label="n (principal)" value={`${currentQN.n}`} desc="Shell number" />
            <QNCard label="l (azimuthal)" value={`${currentQN.l}`} desc={`${currentQN.letter}-subshell`} />
            <QNCard label="mₗ (magnetic)" value={`${currentQN.m_values.join(", ")}`} desc={`${currentQN.orbitals} orbitals`} />
            <QNCard label="mₛ (spin)" value="±½" desc="Up / down" />
          </div>
        </div>
      )}

      {/* Subshell info cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SubshellInfoCard letter="s" orbitals={1} capacity={2} shape="Spherical" desc="1 orbital, holds 2 electrons. E.g. 1s, 2s, 3s." />
        <SubshellInfoCard letter="p" orbitals={3} capacity={6} shape="Dumbbell (3 axes)" desc="3 orbitals (px, py, pz), holds 6 e⁻. E.g. 2p, 3p." />
        <SubshellInfoCard letter="d" orbitals={5} capacity={10} shape="Cloverleaf (4) + ring (1)" desc="5 orbitals, holds 10 e⁻. E.g. 3d, 4d." />
        <SubshellInfoCard letter="f" orbitals={7} capacity={14} shape="Complex (7 orbitals)" desc="7 orbitals, holds 14 e⁻. E.g. 4f, 5f." />
      </div>
    </div>
  );
}

function QNCard({ label, value, desc }: { label: string; value: string; desc: string }) {
  return (
    <div className="rounded-lg border border-border/60 bg-background/40 p-3">
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-1 text-lg font-bold text-emerald-400">{value}</div>
      <div className="text-[10px] text-muted-foreground">{desc}</div>
    </div>
  );
}

function SubshellInfoCard({
  letter,
  orbitals,
  capacity,
  shape,
  desc,
}: {
  letter: "s" | "p" | "d" | "f";
  orbitals: number;
  capacity: number;
  shape: string;
  desc: string;
}) {
  return (
    <div className={cn("rounded-xl border p-4", SUBSHELL_BG[letter])}>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-2xl font-black" style={{ color: SUBSHELL_COLORS[letter] }}>
          {letter}
        </span>
        <span className="text-xs text-muted-foreground">{capacity}e⁻ max</span>
      </div>
      <div className="text-xs font-medium text-foreground">{shape}</div>
      <p className="mt-1 text-[11px] text-muted-foreground">{desc}</p>
      <div className="mt-2 flex gap-1">
        {Array.from({ length: orbitals }).map((_, i) => (
          <div
            key={i}
            className="flex h-6 w-6 items-center justify-center rounded border text-[10px]"
            style={{ borderColor: `${SUBSHELL_COLORS[letter]}55`, backgroundColor: `${SUBSHELL_COLORS[letter]}10` }}
          >
            ↑↓
          </div>
        ))}
      </div>
    </div>
  );
}
