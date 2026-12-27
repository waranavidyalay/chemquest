"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { ELEMENTS, getElement, valenceElectrons } from "@/lib/chem/elements";
import { cn } from "@/lib/utils";

// ─── Shell diagram helpers ──────────────────────────────────────────────────

const SHELL_NAMES = ["K", "L", "M", "N", "O", "P", "Q"];
const SHELL_CAPS = [2, 8, 18, 32, 32, 18, 8];

const SHELL_STROKE = "#67e8f9"; // cyan-300
const ELECTRON_COLOR = "#c084fc"; // violet-400
const NUCLEUS_COLOR = "#fb923c"; // orange-400
const PROTON_COLOR = "#f87171"; // red-400

interface ShellDiagramProps {
  z: number;
  size?: number;
  animated?: boolean;
  showLabels?: boolean;
  rotate?: boolean;
  className?: string;
}

/**
 * A pure-SVG Bohr-Rutherford shell diagram with ROTATING electron shells.
 * Each shell rotates at a different speed (inner faster, outer slower),
 * and electrons are positioned on the shell ring, orbiting the nucleus.
 */
function ShellDiagram({ z, size = 200, animated = false, showLabels = true, rotate = false, className }: ShellDiagramProps) {
  const element = getElement(z);
  const shells = element?.shells ?? [];
  const neutrons = element ? Math.round(element.mass) - z : 0;
  const totalElectrons = z;

  const [visibleElectrons, setVisibleElectrons] = useState(animated ? 0 : totalElectrons);

  useEffect(() => {
    if (!animated) {
      setVisibleElectrons(totalElectrons);
      return;
    }
    setVisibleElectrons(0);
    let count = 0;
    const interval = setInterval(() => {
      count++;
      if (count >= totalElectrons) {
        setVisibleElectrons(totalElectrons);
        clearInterval(interval);
      } else {
        setVisibleElectrons(count);
      }
    }, 80);
    return () => clearInterval(interval);
  }, [z, animated, totalElectrons]);

  const shellData = useMemo(() => {
    const center = size / 2;
    const nucleusR = Math.max(12, size * 0.07);
    const maxRadius = size / 2 - 8;
    const shellGap = shells.length > 0 ? (maxRadius - nucleusR - 10) / shells.length : 0;

    return shells.map((count, i) => {
      const radius = nucleusR + 12 + shellGap * (i + 1);
      const positions = Array.from({ length: count }, (_, j) => {
        const angle = (j / count) * Math.PI * 2 - Math.PI / 2;
        return {
          x: Math.cos(angle) * radius,
          y: Math.sin(angle) * radius,
        };
      });
      // Rotation speed: inner shells faster, outer slower
      const speed = rotate ? Math.max(4, 16 - i * 3) : 0;
      const direction = i % 2 === 0 ? 1 : -1; // alternate direction
      return {
        radius,
        positions,
        count,
        name: SHELL_NAMES[i] || "?",
        capacity: SHELL_CAPS[i] || 0,
        speed: speed * direction,
        duration: `${Math.abs(speed)}s`,
      };
    });
  }, [shells, size, rotate]);

  const visiblePerShell = useMemo(() => {
    let remaining = visibleElectrons;
    return shells.map((count) => {
      const show = Math.min(count, remaining);
      remaining -= show;
      return show;
    });
  }, [visibleElectrons, shells]);

  if (!element) return null;

  const center = size / 2;
  const nucleusR = Math.max(12, size * 0.07);

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className={className}
      style={{ width: "100%", height: "100%" }}
    >
      <defs>
        <radialGradient id={`nuc-grad-${z}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={NUCLEUS_COLOR} stopOpacity={0.95} />
          <stop offset="60%" stopColor={PROTON_COLOR} stopOpacity={0.7} />
          <stop offset="100%" stopColor={NUCLEUS_COLOR} stopOpacity={0.5} />
        </radialGradient>
        <radialGradient id={`elec-grad-${z}`} cx="35%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#fff" stopOpacity={0.8} />
          <stop offset="40%" stopColor={ELECTRON_COLOR} />
          <stop offset="100%" stopColor="#7c3aed" />
        </radialGradient>
      </defs>

      {/* Electron shells (concentric circles) */}
      {shellData.map((s, i) => (
        <circle
          key={`shell-${i}`}
          cx={center}
          cy={center}
          r={s.radius}
          fill="none"
          stroke={SHELL_STROKE}
          strokeWidth={1.5}
          opacity={0.4}
        />
      ))}

      {/* Shell labels (K, L, M...) */}
      {showLabels && shellData.map((s, i) => (
        <text
          key={`label-${i}`}
          x={center + s.radius * 0.71}
          y={center - s.radius * 0.71 - 2}
          fontSize={size * 0.045}
          fill="#67e8f9"
          textAnchor="middle"
          opacity={0.6}
        >
          {s.name}
        </text>
      ))}

      {/* Rotating electron groups — each shell rotates independently */}
      {shellData.map((s, shellIdx) => {
        const visible = visiblePerShell[shellIdx] || 0;
        if (visible === 0) return null;

        return (
          <g
            key={`shell-group-${shellIdx}`}
            style={{
              transformOrigin: `${center}px ${center}px`,
              animation: rotate ? `shell-rotate ${s.duration} linear infinite` : undefined,
              animationDirection: s.speed > 0 ? "normal" : "reverse",
            }}
          >
            {s.positions.slice(0, visible).map((pos, eIdx) => (
              <g key={eIdx}>
                {/* Electron glow */}
                <circle
                  cx={center + pos.x}
                  cy={center + pos.y}
                  r={size * 0.028}
                  fill={ELECTRON_COLOR}
                  opacity={0.3}
                />
                {/* Electron body */}
                <circle
                  cx={center + pos.x}
                  cy={center + pos.y}
                  r={size * 0.02}
                  fill={`url(#elec-grad-${z})`}
                />
              </g>
            ))}
          </g>
        );
      })}

      {/* Nucleus */}
      <circle cx={center} cy={center} r={nucleusR} fill={`url(#nuc-grad-${z})`} />
      <circle cx={center} cy={center} r={nucleusR * 0.8} fill={NUCLEUS_COLOR} opacity={0.3} />

      {/* Nucleus labels */}
      {showLabels && (
        <>
          <text
            x={center}
            y={center - 2}
            fontSize={size * 0.05}
            fill="white"
            textAnchor="middle"
            fontWeight="bold"
          >
            p={z}
          </text>
          <text
            x={center}
            y={center + size * 0.05}
            fontSize={size * 0.045}
            fill="white"
            textAnchor="middle"
            opacity={0.85}
          >
            n={neutrons}
          </text>
        </>
      )}

      {/* CSS keyframes for rotation — injected once per render */}
      <style>{`
        @keyframes shell-rotate {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </svg>
  );
}

// ─── Main Explorer Component ────────────────────────────────────────────────

export function ShellStructureExplorer() {
  const [selectedZ, setSelectedZ] = useState<number | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [filter, setFilter] = useState<"1-20" | "1-36" | "1-54" | "all-118">("1-20");
  const [rotateAll, setRotateAll] = useState(true);
  const [animateDetail, setAnimateDetail] = useState(true);

  const visibleElements = useMemo(() => {
    switch (filter) {
      case "1-20": return ELEMENTS.slice(0, 20);
      case "1-36": return ELEMENTS.slice(0, 36);
      case "1-54": return ELEMENTS.slice(0, 54);
      default: return ELEMENTS;
    }
  }, [filter]);

  const handleSelect = (z: number) => {
    setSelectedZ(z);
    setDetailOpen(true);
  };

  const selectedElement = selectedZ ? getElement(selectedZ) : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/10 ring-1 ring-cyan-400/40">
          <span className="text-2xl">🔵</span>
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Shell Structure Explorer</h1>
          <p className="text-sm text-muted-foreground">
            Interactive Bohr-Rutherford diagrams · electrons orbit the nucleus in real-time
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Show:</span>
          {([
            { id: "1-20", label: "1–20" },
            { id: "1-36", label: "1–36" },
            { id: "1-54", label: "1–54" },
            { id: "all-118", label: "All 118" },
          ] as const).map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                filter === f.id
                  ? "border-cyan-500 bg-cyan-500/15 text-cyan-300"
                  : "border-border/60 bg-card/50 text-muted-foreground hover:text-foreground"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Rotation toggle */}
        <button
          onClick={() => setRotateAll((r) => !r)}
          className={cn(
            "flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
            rotateAll
              ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
              : "border-border/60 bg-card/50 text-muted-foreground"
          )}
        >
          {rotateAll ? "✓" : ""} Orbit Animation
        </button>
      </div>

      {/* Grid of element shell diagrams */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {visibleElements.map((el) => (
          <button
            key={el.z}
            onClick={() => handleSelect(el.z)}
            className="group flex flex-col items-center rounded-xl border border-border/60 bg-card/50 p-3 transition-all hover:border-cyan-500/40 hover:bg-card/70"
          >
            <div className="mb-1 text-center">
              <span className="text-xs font-bold uppercase tracking-wide">{el.name}</span>
            </div>
            <div className="aspect-square w-full max-w-[140px]">
              <ShellDiagram z={el.z} size={140} animated={false} showLabels={false} rotate={rotateAll} />
            </div>
            <div className="mt-2 flex w-full items-center justify-center gap-1 text-[10px]">
              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-bold text-emerald-300">Z={el.z}</span>
              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-bold text-amber-300">
                {Number.isInteger(el.mass) ? el.mass : el.mass.toFixed(1)}
              </span>
              <span className="rounded bg-violet-500/15 px-1.5 py-0.5 font-bold text-violet-300">
                {el.shells.join(",")}
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Detail modal */}
      {detailOpen && selectedElement && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setDetailOpen(false)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border/60 bg-card/95 p-6 shadow-2xl cv-scroll"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setDetailOpen(false)}
              className="absolute right-3 top-3 rounded-full bg-background/60 p-2 text-muted-foreground transition hover:text-foreground"
            >
              ✕
            </button>

            <div className="grid gap-6 md:grid-cols-2">
              {/* Left: large animated + rotating shell diagram */}
              <div className="flex flex-col items-center">
                <div className="aspect-square w-full max-w-[300px]">
                  <ShellDiagram
                    key={`${selectedZ}-${animateDetail}`}
                    z={selectedZ!}
                    size={300}
                    animated={animateDetail}
                    showLabels
                    rotate
                  />
                </div>
                {/* Toggle animation */}
                <button
                  onClick={() => setAnimateDetail((a) => !a)}
                  className="mt-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300 transition hover:bg-cyan-500/20"
                >
                  {animateDetail ? "✓ Fill Animation" : "Fill Animation"}
                </button>
                <div className="mt-2 text-center">
                  <div className="text-4xl font-black" style={{ color: selectedElement.color === "#ffffff" ? "#e5e7eb" : selectedElement.color }}>
                    {selectedElement.symbol}
                  </div>
                  <div className="text-sm text-muted-foreground">{selectedElement.name}</div>
                </div>
              </div>

              {/* Right: details */}
              <div className="space-y-4">
                <div>
                  <h2 className="text-xl font-bold">{selectedElement.name}</h2>
                  <p className="text-sm text-muted-foreground">{selectedElement.summary}</p>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-lg bg-emerald-500/10 p-2 text-center">
                    <div className="text-[10px] uppercase text-emerald-400">Atomic #</div>
                    <div className="text-lg font-bold text-emerald-300">{selectedElement.z}</div>
                  </div>
                  <div className="rounded-lg bg-amber-500/10 p-2 text-center">
                    <div className="text-[10px] uppercase text-amber-400">Mass</div>
                    <div className="text-lg font-bold text-amber-300">{selectedElement.mass}</div>
                  </div>
                  <div className="rounded-lg bg-violet-500/10 p-2 text-center">
                    <div className="text-[10px] uppercase text-violet-400">Valence</div>
                    <div className="text-lg font-bold text-violet-300">{valenceElectrons(selectedElement)}</div>
                  </div>
                </div>

                {/* Shell breakdown */}
                <div>
                  <h3 className="mb-2 text-sm font-bold">Shell Breakdown</h3>
                  <div className="space-y-1.5">
                    {selectedElement.shells.map((count, i) => (
                      <div key={i} className="flex items-center justify-between rounded-md border border-border/40 bg-background/30 px-3 py-1.5">
                        <span className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-cyan-500/15 text-xs font-bold text-cyan-300">
                            {SHELL_NAMES[i] || "?"}
                          </span>
                          <span className="text-xs text-muted-foreground">Shell {i + 1}</span>
                        </span>
                        <span className="text-sm font-bold">
                          <span className="text-violet-300">{count}</span>
                          <span className="text-muted-foreground"> / {SHELL_CAPS[i]} e⁻</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* E.C. notation */}
                <div className="rounded-lg border border-violet-500/30 bg-violet-500/5 p-3">
                  <div className="text-[10px] uppercase tracking-wide text-violet-400">Electronic Configuration</div>
                  <div className="mt-1 font-mono text-lg font-bold text-violet-300">
                    {selectedElement.shells.join(", ")}
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {selectedElement.shells.length} shell{selectedElement.shells.length > 1 ? "s" : ""} · {selectedElement.z} electrons total
                  </div>
                </div>

                {/* Navigation */}
                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() => { setSelectedZ(Math.max(1, selectedZ! - 1)); setAnimateDetail(true); }}
                    disabled={selectedZ === 1}
                    className="flex-1 rounded-lg border border-border/60 bg-background/40 py-2 text-sm font-medium text-muted-foreground transition hover:text-foreground disabled:opacity-30"
                  >
                    ← Prev ({getElement(selectedZ! - 1)?.symbol || "—"})
                  </button>
                  <button
                    onClick={() => { setSelectedZ(Math.min(118, selectedZ! + 1)); setAnimateDetail(true); }}
                    disabled={selectedZ === 118}
                    className="flex-1 rounded-lg border border-border/60 bg-background/40 py-2 text-sm font-medium text-muted-foreground transition hover:text-foreground disabled:opacity-30"
                  >
                    Next ({getElement(selectedZ! + 1)?.symbol || "—"}) →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
