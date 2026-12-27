"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

// ─── Data ────────────────────────────────────────────────────────────────────

interface HazardSymbol {
  id: string;
  name: string;
  symbol: string;
  color: string;
  description: string;
  examples: string[];
}

const HAZARD_SYMBOLS: HazardSymbol[] = [
  { id: "ghs01", name: "Explosive", symbol: "💥", color: "#dc2626", description: "May explode if exposed to heat, fire, shock, or friction.", examples: ["TNT", "Dynamite", "Organic peroxides", "Ammonium nitrate"] },
  { id: "ghs02", name: "Flammable", symbol: "🔥", color: "#f97316", description: "Catches fire easily if exposed to heat, sparks, or flames.", examples: ["Ethanol", "Gasoline", "Acetone", "Hydrogen gas"] },
  { id: "ghs03", name: "Oxidizing", symbol: "⭕", color: "#eab308", description: "May cause or intensify a fire by releasing oxygen.", examples: ["KMnO₄", "H₂O₂ (conc.)", "Ozone", "Nitrous oxide"] },
  { id: "ghs04", name: "Compressed Gas", symbol: "🔵", color: "#3b82f6", description: "Gas under pressure — may explode if heated. May cause frostbite.", examples: ["Propane", "CO₂ cylinders", "Helium tanks", "Nitrogen"] },
  { id: "ghs05", name: "Corrosive", symbol: "🧪", color: "#f59e0b", description: "Destroys living tissue on contact. Corrodes metals.", examples: ["HCl (conc.)", "NaOH", "H₂SO₄", "Bromine"] },
  { id: "ghs06", name: "Toxic", symbol: "☠️", color: "#7c3aed", description: "May be fatal if swallowed, inhaled, or absorbed through skin.", examples: ["HCN", "CO", "HgCl₂", "Arsenic compounds"] },
  { id: "ghs07", name: "Harmful", symbol: "⚠️", color: "#eab308", description: "May cause irritation or harm with short exposure.", examples: ["Dilute acids", "Ammonia solution", "Some solvents"] },
  { id: "ghs08", name: "Health Hazard", symbol: "❤️", color: "#ec4899", description: "May cause serious long-term health effects (cancer, organ damage).", examples: ["Benzene", "Asbestos", "Carbon tetrachloride", "Formaldehyde"] },
  { id: "ghs09", name: "Environmental", symbol: "🌊", color: "#06b6d4", description: "Toxic to aquatic life — may cause long-term environmental damage.", examples: ["Heavy metals", "Pesticides", "Oil spills", "CFCs"] },
];

interface SafetyRule {
  id: string;
  category: "ppe" | "handling" | "emergency" | "behavior";
  rule: string;
  detail: string;
}

const SAFETY_RULES: SafetyRule[] = [
  { id: "r1", category: "ppe", rule: "Always wear safety goggles", detail: "Protects eyes from chemical splashes, glass fragments, and fumes. Must be worn at ALL times in the lab." },
  { id: "r2", category: "ppe", rule: "Wear a lab coat or apron", detail: "Protects clothing and skin from spills. Should be made of flame-resistant cotton or synthetic material." },
  { id: "r3", category: "ppe", rule: "Wear closed-toe shoes", detail: "No sandals or open shoes. If you drop a chemical, your feet need protection." },
  { id: "r4", category: "ppe", rule: "Tie back long hair", detail: "Long hair can catch fire near Bunsen burners or dip into chemicals. Always tie it back." },
  { id: "r5", category: "handling", rule: "Never taste chemicals", detail: "Even 'safe' chemicals can be contaminated. Never put anything from the lab in your mouth." },
  { id: "r6", category: "handling", rule: "Waft, don't sniff", detail: "To smell a chemical, gently wave your hand over it toward your nose. Never hold your nose directly over the container." },
  { id: "r7", category: "handling", rule: "Add acid to water", detail: "Always add concentrated acid TO water, never water to acid. 'Do as you oughta — add acid to watah.' Adding water to acid causes violent splashing." },
  { id: "r8", category: "handling", rule: "Never mix unknown chemicals", detail: "Mixing the wrong chemicals can produce toxic gases, explosions, or violent reactions." },
  { id: "r9", category: "handling", rule: "Use the fume hood", detail: "Work with toxic, volatile, or smelly chemicals under a fume hood. It vents dangerous fumes away from you." },
  { id: "r10", category: "handling", rule: "Clean up spills immediately", detail: "Know where the spill kit is. For acid spills, neutralize with baking soda. For base spills, use a weak acid." },
  { id: "r11", category: "emergency", rule: "Know where safety equipment is", detail: "Locate: fire extinguisher, eyewash station, safety shower, first aid kit, and fire blanket BEFORE starting work." },
  { id: "r12", category: "emergency", rule: "Eyewash: 15 minutes", detail: "If a chemical gets in your eyes, flush with water at the eyewash station for AT LEAST 15 minutes. Keep your eyes open." },
  { id: "r13", category: "emergency", rule: "Safety shower for large spills", detail: "If a chemical spills on your body or clothing, use the safety shower immediately. Remove contaminated clothing." },
  { id: "r14", category: "emergency", rule: "Report ALL accidents", detail: "No matter how small — tell your teacher or lab supervisor immediately. Minor issues can become major if untreated." },
  { id: "r15", category: "behavior", rule: "No horseplay in the lab", detail: "Running, pushing, or playing around can cause serious accidents. The lab is a serious workplace." },
  { id: "r16", category: "behavior", rule: "No food or drink", detail: "Eating, drinking, or chewing gum in the lab can lead to accidental chemical ingestion. Keep food outside." },
  { id: "r17", category: "behavior", rule: "Wash hands before leaving", detail: "Always wash your hands with soap and water before leaving the lab — even if you wore gloves." },
  { id: "r18", category: "behavior", rule: "Read instructions first", detail: "Always read the procedure before starting. Understand what you're doing and why before touching any equipment." },
];

const CATEGORIES: { id: SafetyRule["category"]; label: string; icon: string; color: string }[] = [
  { id: "ppe", label: "Personal Protection", icon: "🦺", color: "#22c55e" },
  { id: "handling", label: "Chemical Handling", icon: "🧪", color: "#f59e0b" },
  { id: "emergency", label: "Emergency", icon: "🚨", color: "#ef4444" },
  { id: "behavior", label: "Lab Behavior", icon: "📋", color: "#3b82f6" },
];

// ─── Component ──────────────────────────────────────────────────────────────

export function LabSafetyGuide() {
  const [activeCategory, setActiveCategory] = useState<SafetyRule["category"] | "all">("all");
  const [selectedHazard, setSelectedHazard] = useState<HazardSymbol | null>(null);

  const filteredRules = activeCategory === "all"
    ? SAFETY_RULES
    : SAFETY_RULES.filter((r) => r.category === activeCategory);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500/20 to-amber-500/10 ring-1 ring-rose-400/40">
          <span className="text-2xl">🦺</span>
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Lab Safety Guide</h1>
          <p className="text-sm text-muted-foreground">
            Learn hazard symbols, safety rules, and emergency procedures
          </p>
        </div>
      </div>

      {/* Hazard Symbols Grid */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
        <h2 className="mb-4 text-lg font-bold">⚠️ GHS Hazard Symbols (Globally Harmonized System)</h2>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
          {HAZARD_SYMBOLS.map((h) => (
            <button
              key={h.id}
              onClick={() => setSelectedHazard(selectedHazard?.id === h.id ? null : h)}
              className={cn(
                "flex flex-col items-center gap-1 rounded-xl border p-3 text-center transition-all",
                selectedHazard?.id === h.id
                  ? "border-primary bg-primary/10 scale-105"
                  : "border-border/40 bg-background/30 hover:border-border/60"
              )}
              style={selectedHazard?.id === h.id ? { borderColor: h.color, backgroundColor: `${h.color}15` } : undefined}
            >
              <div className="text-3xl">{h.symbol}</div>
              <div className="text-[10px] font-bold" style={{ color: h.color }}>{h.name}</div>
            </button>
          ))}
        </div>

        {/* Selected hazard detail */}
        {selectedHazard && (
          <div className="mt-4 rounded-xl border p-4" style={{ borderColor: `${selectedHazard.color}40`, backgroundColor: `${selectedHazard.color}08` }}>
            <div className="flex items-center gap-3">
              <span className="text-4xl">{selectedHazard.symbol}</span>
              <div>
                <h3 className="text-lg font-bold" style={{ color: selectedHazard.color }}>{selectedHazard.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{selectedHazard.description}</p>
              </div>
            </div>
            <div className="mt-3">
              <div className="text-[10px] font-bold uppercase text-muted-foreground">Examples</div>
              <div className="mt-1 flex flex-wrap gap-2">
                {selectedHazard.examples.map((ex) => (
                  <span key={ex} className="rounded-full border border-border/40 bg-card/40 px-2.5 py-0.5 text-xs font-mono font-medium">
                    {ex}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Safety Rules */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
        <h2 className="mb-4 text-lg font-bold">📋 Lab Safety Rules</h2>

        {/* Category filter */}
        <div className="mb-4 flex flex-wrap gap-2">
          <button
            onClick={() => setActiveCategory("all")}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              activeCategory === "all"
                ? "border-primary bg-primary/15 text-primary"
                : "border-border/60 bg-card/50 text-muted-foreground"
            )}
          >
            All Rules ({SAFETY_RULES.length})
          </button>
          {CATEGORIES.map((cat) => {
            const count = SAFETY_RULES.filter((r) => r.category === cat.id).length;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  activeCategory === cat.id
                    ? "border-primary bg-primary/15 text-primary"
                    : "border-border/60 bg-card/50 text-muted-foreground"
                )}
              >
                {cat.icon} {cat.label} ({count})
              </button>
            );
          })}
        </div>

        {/* Rules list */}
        <div className="grid gap-3 sm:grid-cols-2">
          {filteredRules.map((r) => {
            const cat = CATEGORIES.find((c) => c.id === r.category);
            return (
              <div
                key={r.id}
                className="flex items-start gap-3 rounded-xl border border-border/40 bg-background/30 p-3"
              >
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-lg"
                  style={{ backgroundColor: `${cat?.color}15` }}
                >
                  {cat?.icon}
                </div>
                <div>
                  <div className="text-sm font-bold">{r.rule}</div>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{r.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Emergency Equipment */}
      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-5">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
          <span className="text-2xl">🚨</span> Emergency Equipment — Know Where They Are
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { icon: "🧯", name: "Fire Extinguisher", desc: "Class B for liquids, Class C for electrical" },
            { icon: "👁️", name: "Eyewash Station", desc: "Flush eyes for 15+ minutes" },
            { icon: "🚿", name: "Safety Shower", desc: "Full body flush for chemical spills" },
            { icon: "🩹", name: "First Aid Kit", desc: "Bandages, burn gel, gauze" },
            { icon: "🔥", name: "Fire Blanket", desc: "Smother clothing fires" },
          ].map((item) => (
            <div key={item.name} className="rounded-xl border border-border/40 bg-card/40 p-3 text-center">
              <div className="text-3xl">{item.icon}</div>
              <div className="mt-1 text-sm font-bold">{item.name}</div>
              <div className="text-[10px] text-muted-foreground">{item.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick quiz */}
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5">
        <h2 className="mb-4 text-lg font-bold">💡 Quick Safety Quiz</h2>
        <SafetyQuiz />
      </div>
    </div>
  );
}

function SafetyQuiz() {
  const questions = [
    {
      q: "If a chemical splashes in your eye, how long should you rinse at the eyewash station?",
      options: ["1 minute", "5 minutes", "15 minutes", "Until it stops stinging"],
      answer: 2,
      explain: "Always rinse for AT LEAST 15 minutes to fully flush out the chemical.",
    },
    {
      q: "When diluting an acid, you should always:",
      options: ["Add water to acid", "Add acid to water", "Mix them simultaneously", "It doesn't matter"],
      answer: 1,
      explain: "Always add acid TO water. Adding water to concentrated acid causes violent splashing.",
    },
    {
      q: "Which GHS symbol indicates a flammable substance?",
      options: ["💥", "🔥", "☠️", "🌊"],
      answer: 1,
      explain: "The flame symbol (🔥) indicates flammable substances like ethanol or gasoline.",
    },
    {
      q: "What should you do before starting any experiment?",
      options: ["Start immediately", "Read the instructions", "Ask a friend", "Put on perfume"],
      answer: 1,
      explain: "Always read the procedure first to understand what you're doing and what hazards exist.",
    },
    {
      q: "Where should you work with toxic or smelly chemicals?",
      options: ["At your desk", "Near a window", "In the fume hood", "In the hallway"],
      answer: 2,
      explain: "Always use the fume hood to vent dangerous fumes away from you.",
    },
  ];

  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const q = questions[current];

  const handleAnswer = (idx: number) => {
    if (selected !== null) return;
    setSelected(idx);
    if (idx === q.answer) setScore((s) => s + 1);
  };

  const next = () => {
    if (current + 1 >= questions.length) {
      setFinished(true);
    } else {
      setCurrent((c) => c + 1);
      setSelected(null);
    }
  };

  if (finished) {
    return (
      <div className="text-center">
        <div className="text-4xl">{score === questions.length ? "🏆" : score >= questions.length / 2 ? "👍" : "📚"}</div>
        <div className="mt-2 text-2xl font-bold">
          {score} / {questions.length} correct
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {score === questions.length
            ? "Perfect! You're ready for the lab."
            : score >= questions.length / 2
              ? "Good job! Review the rules you missed."
              : "Keep studying the safety rules!"}
        </p>
        <button
          onClick={() => {
            setCurrent(0);
            setSelected(null);
            setScore(0);
            setFinished(false);
          }}
          className="mt-4 rounded-full border border-border/60 bg-card/50 px-6 py-2 text-sm font-medium"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
        <span>Question {current + 1} of {questions.length}</span>
        <span>Score: {score}</span>
      </div>
      <div className="mb-4 text-sm font-bold">{q.q}</div>
      <div className="space-y-2">
        {q.options.map((opt, i) => (
          <button
            key={i}
            onClick={() => handleAnswer(i)}
            disabled={selected !== null}
            className={cn(
              "flex w-full items-center gap-2 rounded-lg border p-3 text-left text-sm transition-colors",
              selected === null
                ? "border-border/60 bg-card/50 hover:bg-card/70"
                : i === q.answer
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  : selected === i
                    ? "border-rose-500/40 bg-rose-500/10 text-rose-300"
                    : "border-border/40 bg-background/30 opacity-50"
            )}
          >
            <span className="font-mono text-xs">{String.fromCharCode(65 + i)}.</span>
            {opt}
            {selected !== null && i === q.answer && <span className="ml-auto">✓</span>}
            {selected === i && i !== q.answer && <span className="ml-auto">✗</span>}
          </button>
        ))}
      </div>
      {selected !== null && (
        <div className="mt-3">
          <p className="text-xs text-muted-foreground">{q.explain}</p>
          <button
            onClick={next}
            className="mt-3 rounded-full bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground"
          >
            {current + 1 >= questions.length ? "See Results" : "Next Question →"}
          </button>
        </div>
      )}
    </div>
  );
}
