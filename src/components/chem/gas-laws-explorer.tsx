"use client";

import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";

// ─── Gas Law Data ────────────────────────────────────────────────────────────

interface GasLawConcept {
  id: string;
  name: string;
  formula: string;
  description: string;
  variables: string;
  example: string;
  color: string;
}

const GAS_LAWS: GasLawConcept[] = [
  {
    id: "boyle",
    name: "Boyle's Law",
    formula: "P₁V₁ = P₂V₂",
    description: "At constant temperature, pressure and volume are inversely proportional. Squeeze a balloon and the pressure inside increases.",
    variables: "P = pressure, V = volume (T constant)",
    example: "A balloon has 2 L at 1 atm. If you squeeze it to 1 L, the pressure doubles to 2 atm.",
    color: "#06b6d4",
  },
  {
    id: "charles",
    name: "Charles's Law",
    formula: "V₁/T₁ = V₂/T₂",
    description: "At constant pressure, volume is directly proportional to temperature (in Kelvin). Heat a gas and it expands.",
    variables: "V = volume, T = temperature in K (P constant)",
    example: "A balloon has 1 L at 300 K. Heat it to 600 K and it doubles to 2 L.",
    color: "#f97316",
  },
  {
    id: "avogadro",
    name: "Avogadro's Law",
    formula: "V₁/n₁ = V₂/n₂",
    description: "At constant temperature and pressure, volume is directly proportional to the number of moles. More gas = more volume.",
    variables: "V = volume, n = moles (T, P constant)",
    example: "1 mole of gas occupies 22.4 L at STP. 2 moles occupy 44.8 L.",
    color: "#22c55e",
  },
  {
    id: "gay-lussac",
    name: "Gay-Lussac's Law",
    formula: "P₁/T₁ = P₂/T₂",
    description: "At constant volume, pressure is directly proportional to temperature. Heat a sealed container and pressure rises.",
    variables: "P = pressure, T = temperature in K (V constant)",
    example: "A pressure cooker at 300 K and 1 atm. Heat to 400 K and pressure rises to 1.33 atm.",
    color: "#a855f7",
  },
  {
    id: "ideal",
    name: "Ideal Gas Law",
    formula: "PV = nRT",
    description: "The master equation combining all gas laws. Relates pressure, volume, moles, and temperature with the gas constant R.",
    variables: "P = pressure (atm), V = volume (L), n = moles, R = 0.0821 L·atm/(mol·K), T = Kelvin",
    example: "How many moles in 22.4 L at 273 K and 1 atm? n = PV/RT = (1)(22.4)/(0.0821)(273) = 1 mol.",
    color: "#ef4444",
  },
  {
    id: "combined",
    name: "Combined Gas Law",
    formula: "P₁V₁/T₁ = P₂V₂/T₂",
    description: "Boyle's + Charles's + Gay-Lussac's combined. Use when pressure, volume, AND temperature all change.",
    variables: "P, V, T (all changing, n constant)",
    example: "1 L at 1 atm, 300 K → compress to 0.5 L, heat to 400 K: P₂ = P₁V₁T₂/(T₁V₂) = 2.67 atm.",
    color: "#eab308",
  },
];

const GAS_CONSTANTS: { value: string; unit: string; name: string }[] = [
  { value: "0.08206", unit: "L·atm/(mol·K)", name: "R (gas constant)" },
  { value: "8.314", unit: "J/(mol·K)", name: "R (SI units)" },
  { value: "62.36", unit: "L·mmHg/(mol·K)", name: "R (mmHg)" },
  { value: "22.4", unit: "L/mol", name: "Molar volume at STP" },
  { value: "273.15", unit: "K", name: "0°C in Kelvin" },
  { value: "6.022×10²³", unit: "/mol", name: "Avogadro's number" },
];

// ─── Component ──────────────────────────────────────────────────────────────

export function GasLawsExplorer() {
  const [activeLaw, setActiveLaw] = useState("ideal");
  const law = GAS_LAWS.find((l) => l.id === activeLaw)!;

  // Interactive simulator state
  const [pressure, setPressure] = useState(1.0); // atm
  const [volume, setVolume] = useState(22.4); // L
  const [temperature, setTemperature] = useState(273); // K
  const [moles, setMoles] = useState(1.0); // mol

  const R = 0.0821;

  // Calculate moles from PV=nRT
  const calculatedMoles = useMemo(() => {
    return (pressure * volume) / (R * temperature);
  }, [pressure, volume, temperature]);

  // Gas molecule visualization (particle count based on moles)
  const particleCount = Math.min(Math.round(moles * 10), 50);

  // Volume visualization (balloon size)
  const balloonSize = useMemo(() => {
    // Scale volume to 30-200px range
    return Math.max(30, Math.min(200, volume * 3));
  }, [volume]);

  // Temperature color (blue=cold, red=hot)
  const tempColor = useMemo(() => {
    if (temperature < 200) return "#3b82f6"; // very cold
    if (temperature < 300) return "#06b6d4"; // cold
    if (temperature < 400) return "#22c55e"; // room temp
    if (temperature < 600) return "#eab308"; // warm
    if (temperature < 1000) return "#f97316"; // hot
    return "#ef4444"; // very hot
  }, [temperature]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-orange-500/10 ring-1 ring-cyan-400/40">
          <span className="text-2xl">🎈</span>
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Gas Laws Explorer</h1>
          <p className="text-sm text-muted-foreground">
            Interactive gas law simulations — explore Boyle's, Charles's, and the Ideal Gas Law
          </p>
        </div>
      </div>

      {/* Law selector */}
      <div className="flex flex-wrap gap-2">
        {GAS_LAWS.map((l) => (
          <button
            key={l.id}
            onClick={() => setActiveLaw(l.id)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              activeLaw === l.id
                ? "border-primary bg-primary/15 text-primary"
                : "border-border/60 bg-card/50 text-muted-foreground"
            )}
            style={activeLaw === l.id ? { borderColor: l.color, color: l.color } : undefined}
          >
            {l.name}
          </button>
        ))}
      </div>

      {/* Active law info */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-5" style={{ borderColor: `${law.color}40` }}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold" style={{ color: law.color }}>{law.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{law.description}</p>
          </div>
          <div className="rounded-xl border-2 px-4 py-2" style={{ borderColor: law.color, backgroundColor: `${law.color}10` }}>
            <span className="font-mono text-xl font-bold" style={{ color: law.color }}>{law.formula}</span>
          </div>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-border/40 bg-background/30 p-3">
            <div className="text-[10px] font-bold uppercase text-muted-foreground">Variables</div>
            <div className="mt-0.5 text-sm">{law.variables}</div>
          </div>
          <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
            <div className="text-[10px] font-bold uppercase text-amber-400">Example</div>
            <div className="mt-0.5 text-sm text-muted-foreground">{law.example}</div>
          </div>
        </div>
      </div>

      {/* Interactive Simulator */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
        <h2 className="mb-4 text-lg font-bold">🎈 Interactive Gas Simulator (PV = nRT)</h2>

        <div className="grid gap-6 lg:grid-cols-[1fr_1.5fr]">
          {/* LEFT: Visualization */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-border/40 bg-gradient-to-br from-slate-900 to-slate-950 p-4">
            {/* Balloon */}
            <div
              className="rounded-full border-2 transition-all duration-300"
              style={{
                width: `${balloonSize}px`,
                height: `${balloonSize}px`,
                borderColor: tempColor,
                backgroundColor: `${tempColor}15`,
                boxShadow: `0 0 ${balloonSize / 4}px ${tempColor}40`,
              }}
            >
              {/* Gas particles */}
              <div className="relative h-full w-full overflow-hidden rounded-full">
                {Array.from({ length: particleCount }).map((_, i) => {
                  const angle = (i / particleCount) * Math.PI * 2;
                  const r = (balloonSize / 2) * 0.6;
                  return (
                    <div
                      key={i}
                      className="absolute h-1.5 w-1.5 rounded-full animate-float-y"
                      style={{
                        left: `${50 + Math.cos(angle) * r * 0.5}%`,
                        top: `${50 + Math.sin(angle) * r * 0.5}%`,
                        backgroundColor: tempColor,
                        animationDelay: `${i * 0.1}s`,
                        animationDuration: `${2 + (i % 3)}s`,
                      }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Status */}
            <div className="mt-4 text-center">
              <div className="text-2xl font-black tabular-nums" style={{ color: tempColor }}>
                {temperature} K ({(temperature - 273.15).toFixed(0)}°C)
              </div>
              <div className="text-sm text-muted-foreground">
                {pressure.toFixed(2)} atm · {volume.toFixed(1)} L · {moles.toFixed(2)} mol
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                n = PV/RT = {calculatedMoles.toFixed(3)} mol
              </div>
            </div>
          </div>

          {/* RIGHT: Controls */}
          <div className="space-y-4">
            {/* Pressure slider */}
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-bold uppercase text-cyan-400">Pressure (P)</label>
                <span className="font-mono text-sm font-bold">{pressure.toFixed(2)} atm</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="10"
                step="0.05"
                value={pressure}
                onChange={(e) => setPressure(Number(e.target.value))}
                className="w-full accent-cyan-500"
              />
              <div className="flex justify-between text-[10px] text-muted-foreground">
                <span>0.1 atm</span><span>10 atm</span>
              </div>
            </div>

            {/* Volume slider */}
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-bold uppercase text-emerald-400">Volume (V)</label>
                <span className="font-mono text-sm font-bold">{volume.toFixed(1)} L</span>
              </div>
              <input
                type="range"
                min="1"
                max="100"
                step="0.5"
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
              <div className="flex justify-between text-[10px] text-muted-foreground">
                <span>1 L</span><span>100 L</span>
              </div>
            </div>

            {/* Temperature slider */}
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-bold uppercase text-orange-400">Temperature (T)</label>
                <span className="font-mono text-sm font-bold">{temperature} K</span>
              </div>
              <input
                type="range"
                min="50"
                max="1500"
                step="1"
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="w-full accent-orange-500"
              />
              <div className="flex justify-between text-[10px] text-muted-foreground">
                <span>50 K</span><span>1500 K</span>
              </div>
            </div>

            {/* Moles slider */}
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-bold uppercase text-violet-400">Moles (n)</label>
                <span className="font-mono text-sm font-bold">{moles.toFixed(2)} mol</span>
              </div>
              <input
                type="range"
                min="0.01"
                max="5"
                step="0.01"
                value={moles}
                onChange={(e) => setMoles(Number(e.target.value))}
                className="w-full accent-violet-500"
              />
              <div className="flex justify-between text-[10px] text-muted-foreground">
                <span>0.01 mol</span><span>5 mol</span>
              </div>
            </div>

            {/* Quick presets */}
            <div className="flex flex-wrap gap-2">
              <button onClick={() => { setPressure(1); setVolume(22.4); setTemperature(273); setMoles(1); }} className="rounded-full border border-border/60 bg-card/50 px-3 py-1 text-xs font-medium">
                🌡️ STP (1 atm, 273 K)
              </button>
              <button onClick={() => { setPressure(1); setVolume(24.5); setTemperature(298); setMoles(1); }} className="rounded-full border border-border/60 bg-card/50 px-3 py-1 text-xs font-medium">
                🏠 Room (25°C, 1 atm)
              </button>
              <button onClick={() => { setPressure(5); setVolume(10); setTemperature(500); setMoles(1.2); }} className="rounded-full border border-border/60 bg-card/50 px-3 py-1 text-xs font-medium">
                🔥 Hot (500 K, 5 atm)
              </button>
              <button onClick={() => { setPressure(0.5); setVolume(50); setTemperature(100); setMoles(1.1); }} className="rounded-full border border-border/60 bg-card/50 px-3 py-1 text-xs font-medium">
                ❄️ Cold (100 K, 0.5 atm)
              </button>
            </div>

            {/* Live calculation */}
            <div className="rounded-xl border border-border/60 bg-slate-950 p-4">
              <div className="font-mono text-sm">
                <div className="text-foreground">PV = nRT</div>
                <div className="text-muted-foreground">
                  ({pressure.toFixed(2)})({volume.toFixed(1)}) = (n)({R})({temperature})
                </div>
                <div className="mt-1 border-t border-border/40 pt-1 text-foreground">
                  n = {calculatedMoles.toFixed(4)} mol
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {Math.abs(calculatedMoles - moles) < 0.01 ? "✓ Consistent!" : `Set n = ${calculatedMoles.toFixed(2)} to balance`}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Gas Constants Reference */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
        <h2 className="mb-4 text-lg font-bold">📐 Gas Constants & Reference Values</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GAS_CONSTANTS.map((c) => (
            <div key={c.name} className="rounded-xl border border-border/40 bg-background/30 p-3">
              <div className="text-[10px] font-bold uppercase text-muted-foreground">{c.name}</div>
              <div className="mt-0.5 font-mono text-lg font-bold text-primary">{c.value}</div>
              <div className="text-xs text-muted-foreground">{c.unit}</div>
            </div>
          ))}
        </div>
      </div>

      {/* All Gas Laws Overview */}
      <div>
        <h2 className="mb-4 text-lg font-bold">📚 All Gas Laws</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GAS_LAWS.map((l) => (
            <button
              key={l.id}
              onClick={() => setActiveLaw(l.id)}
              className="rounded-xl border border-border/40 bg-card/50 p-4 text-left transition-all hover:scale-[1.02]"
              style={{ borderColor: activeLaw === l.id ? l.color : undefined }}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold" style={{ color: l.color }}>{l.name}</h3>
                <span className="font-mono text-xs font-bold" style={{ color: l.color }}>{l.formula}</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{l.description}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
