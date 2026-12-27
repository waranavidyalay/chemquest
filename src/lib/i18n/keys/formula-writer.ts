// English strings for the "formula-writer" module.
// Auto-translated into all locales by scripts/generate-translations.ts.
// Add every user-visible string of the module here (prefix: "formula-writer.").
export const keys: Record<string, string> = {
  // ── Pre-existing nav / module keys (do not remove) ──
  "nav.formulaWriter": "Formula Trainer",
  "module.formula-writer.title": "Formula Writing Trainer",
  "module.formula-writer.desc": "Write chemical formulas with the criss-cross method — drag valencies, build ionic compounds and master common radicals.",

  // ── Tabs ──
  "fw.tab.play": "Play",
  "fw.tab.reference": "Reference",

  // ── Level select ──
  "fw.chooseLevel": "Choose a level",
  "fw.chooseLevelLead": "Ten compounds per level — score at least 7 out of 10 to unlock the next one.",
  "fw.level": "Level {n}",
  "fw.levelName.1": "Monovalent ions",
  "fw.levelName.2": "Multivalent ions",
  "fw.levelName.3": "Polyatomic and Stock names",
  "fw.levelDesc.1": "Charges of 1 only — sodium, potassium, hydrogen and silver with the halides.",
  "fw.levelDesc.2": "Adds 2+ and 3+ ions — magnesium, calcium, zinc, aluminium, oxide and sulfide.",
  "fw.levelDesc.3": "Polyatomic radicals plus copper and iron with Stock names like iron(III) sulfate.",
  "fw.best": "Best: {score}/10",
  "fw.locked": "Score 7/10 in Level {prev} to unlock",
  "fw.startLevel": "Start level",

  // ── In-game HUD ──
  "fw.back": "Levels",
  "fw.question": "Question {n} of {total}",
  "fw.score": "Score",
  "fw.streak": "Streak",
  "fw.crissCross": "Criss-cross",
  "fw.mode": "Mode",
  "fw.mode.assemble": "Assemble",
  "fw.mode.mcq": "Multiple choice",
  "fw.modeHint.assemble": "Tap each ion's charge, watch the criss-cross, then tap the simplified subscripts.",
  "fw.modeHint.mcq": "Four formulas are given — only one is written correctly.",
  "fw.writeFormula": "Write the formula for",

  // ── Assemble flow ──
  "fw.cation": "Cation",
  "fw.anion": "Anion",
  "fw.pickCharge": "Tap the charge of each ion",
  "fw.pickSubscript": "Now tap the subscript of each ion — divide both by the GCD if they share a factor",
  "fw.subscriptOf": "Subscript",
  "fw.crossed": "Criss-cross gives {n}",
  "fw.yourFormula": "Your formula",
  "fw.confirm": "Check answer",

  // ── Feedback ──
  "fw.correct": "Correct!",
  "fw.incorrect": "Not quite",
  "fw.wrongCharges": "One charge is off — check the valency of both ions.",
  "fw.wrongSubscripts": "Charges were right — simplify by the GCD and drop subscripts of 1.",
  "fw.answerWas": "Correct formula",
  "fw.explainCross": "{cation} + {anion} → criss-cross → {formula}",
  "fw.explainSimplify": "Raw cross {raw} — both divide by {g} → simplified subscripts {subs}",
  "fw.explainPlain": "Raw cross {raw} — GCD is 1, so the subscripts stay {subs}",
  "fw.next": "Next question",
  "fw.toast.xp": "Correct · {formula} · +10 XP",

  // ── Multiple choice ──
  "fw.pickFormula": "Pick the correct formula",

  // ── Level result ──
  "fw.levelComplete": "Level {n} complete",
  "fw.levelPassed": "{score}/10 — Level {next} unlocked!",
  "fw.levelFailed": "{score}/10 — you need 7 to unlock the next level. Try again!",
  "fw.retryLevel": "Retry level",
  "fw.nextLevel": "Go to level {n}",
  "fw.allDone": "All three levels mastered — replay any level to keep sharpening your skills.",

  // ── Session stats ──
  "fw.statsTitle": "This session",
  "fw.stat.answered": "Answered",
  "fw.stat.correct": "Correct",
  "fw.stat.accuracy": "Accuracy",
  "fw.stat.bestStreak": "Best streak",

  // ── Reference: criss-cross rules ──
  "fw.ref.rulesTitle": "The criss-cross method",
  "fw.ref.rule.1": "Write the cation on the left and the anion on the right, each with its charge.",
  "fw.ref.rule.2": "The compound must be neutral — total positive charge must cancel total negative charge.",
  "fw.ref.rule.3": "Criss-cross: the charge number of each ion becomes the subscript of the other ion.",
  "fw.ref.rule.4": "Simplify: if both subscripts share a common factor, divide both (Mg²⁺ + O²⁻ → Mg₂O₂ → MgO).",
  "fw.ref.rule.5": "Drop subscripts of 1 and bracket polyatomic ions when their subscript is above 1 — (NH₄)₃PO₄.",

  // ── Reference: valency table ──
  "fw.ref.valencyTitle": "Valency table — common ions",
  "fw.ref.valencyLead": "Cations on the left, anions on the right. Iron and copper show variable valency — the Stock name in brackets gives the charge.",
  "fw.ref.cations": "Cations",
  "fw.ref.anions": "Anions",

  // ── Reference: polyatomic memory aids ──
  "fw.ref.polyTitle": "Polyatomic memory aids",
  "fw.mem.nh4": "The only common polyatomic cation — treat it like a metal ion.",
  "fw.mem.oh": "Oxygen + hydrogen with one minus; Ca(OH)₂ needs brackets.",
  "fw.mem.no3": "One nitrogen, three oxygens, one minus.",
  "fw.mem.hco3": "Sodium salt NaHCO₃ is baking soda.",
  "fw.mem.co3so4": "Carbonate has 3 oxygens, sulfate has 4 — both carry two minuses.",
  "fw.mem.po4": "Four oxygens, three minuses — the heaviest common charge.",

  // ── Reference: worked examples ──
  "fw.ref.workedTitle": "Worked examples",
  "fw.ex.nacl": "Na⁺ + Cl⁻ → cross 1 & 1 → NaCl — no subscripts needed.",
  "fw.ex.cacl2": "Ca²⁺ + Cl⁻ → Cl takes 2, Ca keeps 1 → CaCl₂.",
  "fw.ex.al2o3": "Al³⁺ + O²⁻ → cross 2 & 3 → Al₂O₃ — GCD is 1, nothing to simplify.",
  "fw.ex.nh4so4": "NH₄⁺ + SO₄²⁻ → cross 2 & 1 → (NH₄)₂SO₄ — brackets hold the radical together.",
  "fw.ex.fe2co3": "Fe³⁺ + CO₃²⁻ → cross 2 & 3 → Fe₂(CO₃)₃ — simplify only when both divide by the same number.",

  // ── Ion names (translated) ──
  "fw.ion.na": "sodium",
  "fw.ion.k": "potassium",
  "fw.ion.h": "hydrogen",
  "fw.ion.ag": "silver",
  "fw.ion.mg": "magnesium",
  "fw.ion.ca": "calcium",
  "fw.ion.zn": "zinc",
  "fw.ion.al": "aluminium",
  "fw.ion.cu1": "copper(I)",
  "fw.ion.cu2": "copper(II)",
  "fw.ion.fe2": "iron(II)",
  "fw.ion.fe3": "iron(III)",
  "fw.ion.nh4": "ammonium",
  "fw.ion.cl": "chloride",
  "fw.ion.br": "bromide",
  "fw.ion.i": "iodide",
  "fw.ion.f": "fluoride",
  "fw.ion.o": "oxide",
  "fw.ion.s": "sulfide",
  "fw.ion.oh": "hydroxide",
  "fw.ion.no3": "nitrate",
  "fw.ion.hco3": "hydrogencarbonate",
  "fw.ion.co3": "carbonate",
  "fw.ion.so4": "sulfate",
  "fw.ion.po4": "phosphate",
  "fw.ion.ch3coo": "ethanoate",
};
