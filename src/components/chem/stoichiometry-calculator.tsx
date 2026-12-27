"use client";

import { useState, useMemo } from "react";
import { ELEMENTS, getElement } from "@/lib/chem/elements";
import { cn } from "@/lib/utils";

// ─── Helper: parse formula for molar mass ──────────────────────────────────

const SUBSCRIPT_MAP: Record<string, number> = {
  "₀": 0, "₁": 1, "₂": 2, "₃": 3, "₄": 4,
  "₅": 5, "₆": 6, "₇": 7, "₈": 8, "₉": 9,
};

function parseFormula(formula: string): { element: string; count: number }[] {
  const tokens: { element: string; count: number }[] = [];
  const regex = /([A-Z][a-z]?)([0-9]*)/g;
  let match;
  while ((match = regex.exec(formula)) !== null) {
    const element = match[1];
    const count = match[2] ? parseInt(match[2], 10) : 1;
    tokens.push({ element, count });
  }
  return tokens;
}

function calculateMolarMass(formula: string): number {
  const tokens = parseFormula(formula);
  let mass = 0;
  for (const t of tokens) {
    const el = ELEMENTS.find((e) => e.symbol === t.element);
    if (!el) return NaN;
    mass += el.mass * t.count;
  }
  return mass;
}

// ─── Component ──────────────────────────────────────────────────────────────

export function StoichiometryCalculator() {
  const [formula, setFormula] = useState("H₂O");
  const [grams, setGrams] = useState(18.015);
  const [moles, setMoles] = useState(1);
  const [particles, setParticles] = useState(6.022e23);
  const [activeTab, setActiveTab] = useState<"converter" | "limiting">("converter");

  // Limiting reagent state
  const [reactant1Formula, setReactant1Formula] = useState("H₂");
  const [reactant1Grams, setReactant1Grams] = useState(10);
  const [reactant1Coeff, setReactant1Coeff] = useState(2);
  const [reactant2Formula, setReactant2Formula] = useState("O₂");
  const [reactant2Grams, setReactant2Grams] = useState(20);
  const [reactant2Coeff, setReactant2Coeff] = useState(1);

  const AVOGADRO = 6.022e23;

  // Parse formula and calculate molar mass
  const parsedFormula = useMemo(() => {
    // Replace Unicode subscripts with regular digits
    const clean = formula.replace(/[₀-₉]/g, (c) => String(SUBSCRIPT_MAP[c] ?? 0));
    const tokens = parseFormula(clean);
    const molarMass = calculateMolarMass(clean);
    return { tokens, molarMass, valid: !isNaN(molarMass) && tokens.length > 0 };
  }, [formula]);

  // Conversions
  const conversions = useMemo(() => {
    if (!parsedFormula.valid) return null;
    const mm = parsedFormula.molarMass;
    const fromGrams = {
      moles: grams / mm,
      particles: (grams / mm) * AVOGADRO,
    };
    const fromMoles = {
      grams: moles * mm,
      particles: moles * AVOGADRO,
    };
    const fromParticles = {
      moles: particles / AVOGADRO,
      grams: (particles / AVOGADRO) * mm,
    };
    return { fromGrams, fromMoles, fromParticles, mm };
  }, [parsedFormula, grams, moles, particles]);

  // Limiting reagent calculation
  const limitingResult = useMemo(() => {
    const mm1 = calculateMolarMass(reactant1Formula.replace(/[₀-₉]/g, (c) => String(SUBSCRIPT_MAP[c] ?? 0)));
    const mm2 = calculateMolarMass(reactant2Formula.replace(/[₀-₉]/g, (c) => String(SUBSCRIPT_MAP[c] ?? 0)));
    if (isNaN(mm1) || isNaN(mm2)) return null;

    const mol1 = reactant1Grams / mm1;
    const mol2 = reactant2Grams / mm2;

    // Divide by stoichiometric coefficient to find limiting
    const ratio1 = mol1 / reactant1Coeff;
    const ratio2 = mol2 / reactant2Coeff;

    const is1Limiting = ratio1 < ratio2;
    const limitingReagent = is1Limiting ? reactant1Formula : reactant2Formula;
    const excessReagent = is1Limiting ? reactant2Formula : reactant1Formula;
    const limitingRatio = Math.min(ratio1, ratio2);
    const excessRatio = Math.max(ratio1, ratio2);
    const excessRemaining = (excessRatio - limitingRatio) * (is1Limiting ? reactant2Coeff : reactant1Coeff) * (is1Limiting ? mm2 : mm1);

    return {
      mm1, mm2, mol1, mol2, ratio1, ratio2,
      limitingReagent, excessReagent, excessRemaining,
      is1Limiting,
    };
  }, [reactant1Formula, reactant1Grams, reactant1Coeff, reactant2Formula, reactant2Grams, reactant2Coeff]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-amber-500/10 ring-1 ring-emerald-400/40">
          <span className="text-2xl">⚖️</span>
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Stoichiometry Calculator</h1>
          <p className="text-sm text-muted-foreground">
            Convert between grams, moles, and particles · find the limiting reagent
          </p>
        </div>
      </div>

      {/* Tab selector */}
      <div className="flex gap-2">
        <button
          onClick={() => setActiveTab("converter")}
          className={cn(
            "rounded-full border px-4 py-2 text-sm font-medium transition-colors",
            activeTab === "converter"
              ? "border-primary bg-primary/15 text-primary"
              : "border-border/60 bg-card/50 text-muted-foreground"
          )}
        >
          ⚖️ Mole Converter
        </button>
        <button
          onClick={() => setActiveTab("limiting")}
          className={cn(
            "rounded-full border px-4 py-2 text-sm font-medium transition-colors",
            activeTab === "limiting"
              ? "border-primary bg-primary/15 text-primary"
              : "border-border/60 bg-card/50 text-muted-foreground"
          )}
        >
          🧪 Limiting Reagent
        </button>
      </div>

      {/* Mole Converter */}
      {activeTab === "converter" && (
        <div className="space-y-4">
          {/* Formula input */}
          <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
            <label className="mb-2 block text-xs font-bold uppercase text-muted-foreground">Chemical Formula</label>
            <input
              type="text"
              value={formula}
              onChange={(e) => setFormula(e.target.value)}
              placeholder="e.g. H₂O, NaCl, C₆H₁₂O₆"
              className="h-12 w-full rounded-lg border border-border/60 bg-background/40 px-4 font-mono text-lg"
            />
            {parsedFormula.valid && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {parsedFormula.tokens.map((t, i) => {
                  const el = getElement(ELEMENTS.find((e) => e.symbol === t.element)?.z ?? 0);
                  return (
                    <span key={i} className="rounded-lg border border-border/40 bg-background/40 px-2 py-0.5 text-xs font-mono">
                      {t.element}₍{t.count}₎ {el?.mass.toFixed(2)}
                    </span>
                  );
                })}
                <span className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-0.5 text-sm font-bold text-emerald-300">
                  Molar Mass = {parsedFormula.molarMass.toFixed(3)} g/mol
                </span>
              </div>
            )}
            {!parsedFormula.valid && formula && (
              <p className="mt-2 text-xs text-rose-400">Invalid formula — check element symbols.</p>
            )}

            {/* Quick formulas */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {["H₂O", "NaCl", "CO₂", "C₆H₁₂O₆", "H₂SO₄", "Ca(OH)₂", "CH₄", "C₂H₅OH"].map((f) => (
                <button
                  key={f}
                  onClick={() => setFormula(f)}
                  className="rounded-md border border-border/40 bg-card/40 px-2 py-1 font-mono text-xs hover:bg-card/70"
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Three-way converter */}
          {conversions && (
            <div className="grid gap-4 sm:grid-cols-3">
              {/* Grams */}
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5">
                <h3 className="mb-2 text-sm font-bold text-amber-400">⚖️ Grams (mass)</h3>
                <input
                  type="number"
                  value={grams}
                  onChange={(e) => {
                    setGrams(Number(e.target.value));
                    if (conversions) {
                      setMoles(Number(e.target.value) / conversions.mm);
                      setParticles((Number(e.target.value) / conversions.mm) * AVOGADRO);
                    }
                  }}
                  className="h-12 w-full rounded-lg border border-border/60 bg-background/40 px-3 font-mono text-lg font-bold"
                />
                <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                  <div>= <span className="font-mono font-bold text-amber-300">{conversions.fromGrams.moles.toFixed(4)}</span> mol</div>
                  <div>= <span className="font-mono font-bold text-amber-300">{conversions.fromGrams.particles.toExponential(3)}</span> particles</div>
                </div>
              </div>

              {/* Moles */}
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5">
                <h3 className="mb-2 text-sm font-bold text-emerald-400">🔢 Moles (n)</h3>
                <input
                  type="number"
                  value={moles}
                  onChange={(e) => {
                    setMoles(Number(e.target.value));
                    if (conversions) {
                      setGrams(Number(e.target.value) * conversions.mm);
                      setParticles(Number(e.target.value) * AVOGADRO);
                    }
                  }}
                  className="h-12 w-full rounded-lg border border-border/60 bg-background/40 px-3 font-mono text-lg font-bold"
                />
                <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                  <div>= <span className="font-mono font-bold text-emerald-300">{conversions.fromMoles.grams.toFixed(3)}</span> g</div>
                  <div>= <span className="font-mono font-bold text-emerald-300">{conversions.fromMoles.particles.toExponential(3)}</span> particles</div>
                </div>
              </div>

              {/* Particles */}
              <div className="rounded-2xl border border-violet-500/30 bg-violet-500/5 p-5">
                <h3 className="mb-2 text-sm font-bold text-violet-400">⚛️ Particles (molecules)</h3>
                <input
                  type="number"
                  value={particles}
                  onChange={(e) => {
                    setParticles(Number(e.target.value));
                    if (conversions) {
                      setMoles(Number(e.target.value) / AVOGADRO);
                      setGrams((Number(e.target.value) / AVOGADRO) * conversions.mm);
                    }
                  }}
                  className="h-12 w-full rounded-lg border border-border/60 bg-background/40 px-3 font-mono text-lg font-bold"
                />
                <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                  <div>= <span className="font-mono font-bold text-violet-300">{conversions.fromParticles.moles.toExponential(3)}</span> mol</div>
                  <div>= <span className="font-mono font-bold text-violet-300">{conversions.fromParticles.grams.toFixed(3)}</span> g</div>
                </div>
              </div>
            </div>
          )}

          {/* Formula explanation */}
          {conversions && (
            <div className="rounded-xl border border-border/60 bg-slate-950 p-4">
              <div className="font-mono text-sm text-muted-foreground">
                <div className="text-foreground">Conversion formulas:</div>
                <div className="mt-1">moles = mass (g) ÷ molar mass (g/mol) = {grams.toFixed(2)} ÷ {conversions.mm.toFixed(3)} = {(grams / conversions.mm).toFixed(4)} mol</div>
                <div>particles = moles × Avogadro's number = {(grams / conversions.mm).toFixed(4)} × 6.022×10²³ = {((grams / conversions.mm) * AVOGADRO).toExponential(3)}</div>
                <div>mass (g) = moles × molar mass = {moles.toFixed(4)} × {conversions.mm.toFixed(3)} = {(moles * conversions.mm).toFixed(3)} g</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Limiting Reagent Calculator */}
      {activeTab === "limiting" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
            <p className="mb-4 text-sm text-muted-foreground">
              Enter two reactants with their masses and stoichiometric coefficients from the balanced equation.
              The calculator determines which is the limiting reagent and how much excess remains.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              {/* Reactant 1 */}
              <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-4">
                <h3 className="mb-2 text-sm font-bold text-rose-400">Reactant 1</h3>
                <div className="space-y-2">
                  <div>
                    <label className="text-[10px] uppercase text-muted-foreground">Formula</label>
                    <input
                      type="text"
                      value={reactant1Formula}
                      onChange={(e) => setReactant1Formula(e.target.value)}
                      className="h-9 w-full rounded-md border border-border/60 bg-background/40 px-2 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-muted-foreground">Mass (g)</label>
                    <input
                      type="number"
                      value={reactant1Grams}
                      onChange={(e) => setReactant1Grams(Number(e.target.value))}
                      className="h-9 w-full rounded-md border border-border/60 bg-background/40 px-2 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-muted-foreground">Coefficient</label>
                    <input
                      type="number"
                      value={reactant1Coeff}
                      onChange={(e) => setReactant1Coeff(Number(e.target.value))}
                      className="h-9 w-full rounded-md border border-border/60 bg-background/40 px-2 font-mono text-sm"
                    />
                  </div>
                  {limitingResult && (
                    <div className="text-xs text-muted-foreground">
                      Molar mass: {limitingResult.mm1.toFixed(2)} g/mol → {limitingResult.mol1.toFixed(4)} mol → ratio: {limitingResult.ratio1.toFixed(4)}
                    </div>
                  )}
                </div>
              </div>

              {/* Reactant 2 */}
              <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4">
                <h3 className="mb-2 text-sm font-bold text-cyan-400">Reactant 2</h3>
                <div className="space-y-2">
                  <div>
                    <label className="text-[10px] uppercase text-muted-foreground">Formula</label>
                    <input
                      type="text"
                      value={reactant2Formula}
                      onChange={(e) => setReactant2Formula(e.target.value)}
                      className="h-9 w-full rounded-md border border-border/60 bg-background/40 px-2 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-muted-foreground">Mass (g)</label>
                    <input
                      type="number"
                      value={reactant2Grams}
                      onChange={(e) => setReactant2Grams(Number(e.target.value))}
                      className="h-9 w-full rounded-md border border-border/60 bg-background/40 px-2 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-muted-foreground">Coefficient</label>
                    <input
                      type="number"
                      value={reactant2Coeff}
                      onChange={(e) => setReactant2Coeff(Number(e.target.value))}
                      className="h-9 w-full rounded-md border border-border/60 bg-background/40 px-2 font-mono text-sm"
                    />
                  </div>
                  {limitingResult && (
                    <div className="text-xs text-muted-foreground">
                      Molar mass: {limitingResult.mm2.toFixed(2)} g/mol → {limitingResult.mol2.toFixed(4)} mol → ratio: {limitingResult.ratio2.toFixed(4)}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Quick example buttons */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              <button
                onClick={() => { setReactant1Formula("H₂"); setReactant1Grams(10); setReactant1Coeff(2); setReactant2Formula("O₂"); setReactant2Grams(20); setReactant2Coeff(1); }}
                className="rounded-md border border-border/40 bg-card/40 px-2 py-1 text-xs"
              >
                2H₂ + O₂ (10g H₂, 20g O₂)
              </button>
              <button
                onClick={() => { setReactant1Formula("Fe"); setReactant1Grams(50); setReactant1Coeff(4); setReactant2Formula("O₂"); setReactant2Grams(20); setReactant2Coeff(3); }}
                className="rounded-md border border-border/40 bg-card/40 px-2 py-1 text-xs"
              >
                4Fe + 3O₂ (50g Fe, 20g O₂)
              </button>
              <button
                onClick={() => { setReactant1Formula("CH₄"); setReactant1Grams(16); setReactant1Coeff(1); setReactant2Formula("O₂"); setReactant2Grams(64); setReactant2Coeff(2); }}
                className="rounded-md border border-border/40 bg-card/40 px-2 py-1 text-xs"
              >
                CH₄ + 2O₂ (16g CH₄, 64g O₂)
              </button>
            </div>
          </div>

          {/* Results */}
          {limitingResult && (
            <div className="space-y-4">
              {/* Limiting reagent result */}
              <div className="rounded-2xl border p-5" style={{
                borderColor: `${limitingResult.is1Limiting ? "#f43f5e" : "#06b6d4"}40`,
                backgroundColor: `${limitingResult.is1Limiting ? "#f43f5e" : "#06b6d4"}08`,
              }}>
                <div className="flex items-center gap-3">
                  <div className="text-4xl">{limitingResult.is1Limiting ? "🔴" : "🔵"}</div>
                  <div>
                    <div className="text-xs font-bold uppercase text-muted-foreground">Limiting Reagent</div>
                    <div className="text-2xl font-black" style={{ color: limitingResult.is1Limiting ? "#f43f5e" : "#06b6d4" }}>
                      {limitingResult.limitingReagent}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      This reactant runs out first and determines the maximum product.
                    </div>
                  </div>
                </div>

                {/* Excess info */}
                <div className="mt-4 rounded-xl border border-border/40 bg-background/30 p-3">
                  <div className="text-xs font-bold uppercase text-muted-foreground">Excess Reagent</div>
                  <div className="text-lg font-bold text-foreground">{limitingResult.excessReagent}</div>
                  <div className="text-sm text-muted-foreground">
                    Remaining after reaction: <span className="font-mono font-bold text-amber-300">{limitingResult.excessRemaining.toFixed(2)} g</span>
                  </div>
                </div>
              </div>

              {/* Calculation breakdown */}
              <div className="rounded-xl border border-border/60 bg-slate-950 p-4">
                <div className="font-mono text-sm text-muted-foreground">
                  <div className="text-foreground font-bold mb-2">How it's calculated:</div>
                  <div>1. Convert mass to moles:</div>
                  <div className="ml-4">{reactant1Formula}: {reactant1Grams}g ÷ {limitingResult.mm1.toFixed(2)} = {limitingResult.mol1.toFixed(4)} mol</div>
                  <div className="ml-4">{reactant2Formula}: {reactant2Grams}g ÷ {limitingResult.mm2.toFixed(2)} = {limitingResult.mol2.toFixed(4)} mol</div>
                  <div className="mt-2">2. Divide by stoichiometric coefficient:</div>
                  <div className="ml-4">{reactant1Formula}: {limitingResult.mol1.toFixed(4)} ÷ {reactant1Coeff} = {limitingResult.ratio1.toFixed(4)}</div>
                  <div className="ml-4">{reactant2Formula}: {limitingResult.mol2.toFixed(4)} ÷ {reactant2Coeff} = {limitingResult.ratio2.toFixed(4)}</div>
                  <div className="mt-2">3. Lower ratio = limiting reagent:</div>
                  <div className="ml-4 text-primary">
                    {limitingResult.ratio1 < limitingResult.ratio2
                      ? `${reactant1Formula} (${limitingResult.ratio1.toFixed(4)}) < ${reactant2Formula} (${limitingResult.ratio2.toFixed(4)})`
                      : `${reactant2Formula} (${limitingResult.ratio2.toFixed(4)}) < ${reactant1Formula} (${limitingResult.ratio1.toFixed(4)})`
                    }
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Reference cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border/60 bg-card/50 p-4">
          <div className="text-2xl">📐</div>
          <h3 className="mt-1 text-sm font-bold">Avogadro's Number</h3>
          <p className="text-xs text-muted-foreground">6.022 × 10²³ particles per mole</p>
        </div>
        <div className="rounded-xl border border-border/60 bg-card/50 p-4">
          <div className="text-2xl">⚖️</div>
          <h3 className="mt-1 text-sm font-bold">Molar Mass</h3>
          <p className="text-xs text-muted-foreground">Sum of all atomic masses in g/mol</p>
        </div>
        <div className="rounded-xl border border-border/60 bg-card/50 p-4">
          <div className="text-2xl">🧪</div>
          <h3 className="mt-1 text-sm font-bold">Limiting Reagent</h3>
          <p className="text-xs text-muted-foreground">The reactant that runs out first — determines max product</p>
        </div>
        <div className="rounded-xl border border-border/60 bg-card/50 p-4">
          <div className="text-2xl">📊</div>
          <h3 className="mt-1 text-sm font-bold">Percent Yield</h3>
          <p className="text-xs text-muted-foreground">Actual yield ÷ theoretical yield × 100%</p>
        </div>
      </div>
    </div>
  );
}
