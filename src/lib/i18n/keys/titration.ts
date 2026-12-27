// English strings for the "titration" module.
// Auto-translated into all locales by scripts/generate-translations.ts.
// Add every user-visible string of the module here (prefix: "titration.").
export const keys: Record<string, string> = {
  "nav.titration": "Titration Lab",
  "module.titration.title": "Titration Simulator",
  "module.titration.desc": "Run a full acid-base titration virtually — pick the acid, base and indicator, add titrant drop by drop, and watch the pH curve and colour change in real time.",

  // ── Setup ────────────────────────────────────────────────────────────────
  "titration.setup.title": "Experiment Setup",
  "titration.setup.desc": "The flask holds 25.00 mL of acid; the burette holds up to 50.00 mL of base. Changing the acid or base resets the run.",
  "titration.setup.acid": "Acid (flask, 25.00 mL)",
  "titration.setup.base": "Base (burette, 50.00 mL)",
  "titration.setup.indicator": "Indicator",
  "titration.acid.strong": "Strong acid",
  "titration.acid.weak": "Weak acid",
  "titration.acid.diprotic": "Strong diprotic acid",
  "titration.base.strong": "Strong base",
  "titration.indicator.phenolphthalein": "Phenolphthalein",
  "titration.indicator.methylOrange": "Methyl Orange",
  "titration.indicator.universal": "Universal Indicator",
  "titration.indicator.range": "Transition range",
  "titration.indicator.fullScale": "Full pH scale",

  // ── Controls ─────────────────────────────────────────────────────────────
  "titration.control.title": "Controls",
  "titration.control.start": "Start",
  "titration.control.stop": "Stop",
  "titration.control.addDrop": "Add drop",
  "titration.control.addMl": "Add 1.00 mL",
  "titration.control.reset": "Reset",
  "titration.control.dropRate": "Auto drip rate",
  "titration.control.dropsPerSec": "drops/s",

  // ── Live readouts ────────────────────────────────────────────────────────
  "titration.readout.title": "Live Readouts",
  "titration.readout.volume": "Volume added",
  "titration.readout.solution": "Solution",
  "titration.readout.equiv": "Equivalence volume",
  "titration.readout.acidMoles": "Acid H+ equivalents",
  "titration.class.acidic": "Acidic",
  "titration.class.neutral": "Neutral",
  "titration.class.basic": "Basic",

  // ── Status & feedback ────────────────────────────────────────────────────
  "titration.status.idle": "Ready — press Start, then add titrant",
  "titration.status.running": "Titration running — watch the flask",
  "titration.status.stopped": "Stopped at {volume} mL — reset to run again",
  "titration.status.endpoint": "End point reached — note the volume",
  "titration.status.empty": "Burette empty — 50.00 mL used",
  "titration.toast.endpoint": "End point reached — note the volume now!",
  "titration.toast.perfect": "Perfect titration! Stopped {diff} mL from the equivalence point (+{xp} XP)",
  "titration.toast.good": "Good titration! Stopped {diff} mL from the equivalence point (+{xp} XP)",
  "titration.toast.miss": "Stopped {diff} mL from the equivalence point — no XP. Reset and try again!",

  // ── Apparatus ────────────────────────────────────────────────────────────
  "titration.lab.apparatus": "Apparatus",
  "titration.lab.burette": "Burette",
  "titration.lab.flask": "Conical flask",

  // ── Tabs ─────────────────────────────────────────────────────────────────
  "titration.tab.lab": "Lab",
  "titration.tab.curve": "pH Curve",
  "titration.tab.guide": "Guide",

  // ── pH Curve tab ─────────────────────────────────────────────────────────
  "titration.curve.title": "pH vs Volume of Base Added",
  "titration.curve.xaxis": "Volume of base added (mL)",
  "titration.curve.equivalence": "Equivalence point",
  "titration.curve.explain.title": "Why the curve looks like this",
  "titration.curve.explain.initial": "Flat start: the flask is dominated by excess acid, so each mL of base barely moves the pH.",
  "titration.curve.explain.buffer": "Buffer region (weak acids): once roughly 10-90% of the acid is neutralised, the HA/A- pair resists pH change and the curve is nearly flat — pH = pKa exactly at half-equivalence.",
  "titration.curve.explain.jump": "Steep jump: near the equivalence point one drop swings the pH by several units. This vertical cliff makes the end point easy to spot.",
  "titration.curve.explain.post": "Post-equivalence: excess OH- from the burette takes over and the curve flattens again at high pH.",
  "titration.curve.weakNote": "Weak acid + strong base: the equivalence point sits above 7 (about 8.7 for 0.1 M ethanoic acid) because the salt hydrolyses. Strong acid + strong base: the jump is centred exactly at pH 7.",

  // ── Guide tab ────────────────────────────────────────────────────────────
  "titration.guide.title": "How Acid-Base Titration Works",
  "titration.guide.intro": "Titration finds an unknown concentration by adding a titrant of exactly known concentration until the reaction is just complete. The equivalence point is the exact stoichiometric amount; the end point is where the indicator changes colour. A good titration makes the two coincide.",
  "titration.guide.steps.title": "The Procedure",
  "titration.guide.step1": "Rinse and fill the burette with the base to the 0.00 mL mark; record the starting reading.",
  "titration.guide.step2": "Pipette exactly 25.00 mL of acid into a clean conical flask and add 2-3 drops of indicator.",
  "titration.guide.step3": "Release base slowly while swirling the flask — faster at the start, slower as the colour lingers.",
  "titration.guide.step4": "Near the end, add drop by drop; stop at the first permanent colour change and read the burette.",
  "titration.guide.formula.title": "The Working Formula",
  "titration.guide.formula.body": "At the equivalence point, moles of H+ supplied by the acid equal moles of OH- supplied by the base — classically written as N₁V₁ = N₂V₂ for acid vs base. Rearranged for the molar quantities used in this lab:",
  "titration.guide.indicator.title": "Choosing the Indicator",
  "titration.guide.indicator.rule1": "Strong acid + strong base: equivalence at pH 7 with a huge jump — universal indicator, methyl orange or phenolphthalein all work.",
  "titration.guide.indicator.rule2": "Weak acid + strong base: equivalence above pH 7 (near 8.7) — phenolphthalein (8.2-10.0) is correct; methyl orange changes far too early.",
  "titration.guide.indicator.rule3": "Strong acid + weak base: equivalence below pH 7 — methyl orange (3.1-4.4) is the right choice.",
  "titration.guide.indicator.rule4": "Weak acid + weak base: no sharp pH jump exists, so no simple indicator gives a sharp end point.",
  "titration.guide.example.title": "Worked Example",
  "titration.guide.example.intro": "Find the volume of 0.1 M NaOH that neutralises 25.00 mL of 0.1 M HCl:",
  "titration.guide.example.diprotic": "Diprotic check: 0.05 M H₂SO₄ supplies 2 × 0.05 = 0.1 M of H+, so it also needs exactly 25.00 mL of 0.1 M base — same stoichiometry, half the concentration.",
  "titration.guide.example.outro": "In this simulator every acid-base pair has an equivalence volume of exactly 25.00 mL — stop within 0.20 mL of it to earn full XP.",
};
