// English strings for the "molar-mass" module.
// Auto-translated into all locales by scripts/generate-translations.ts.
// Add every user-visible string of the module here (prefix: "molar-mass.").
export const keys: Record<string, string> = {
  "nav.molarMass": "Molar Mass",
  "module.molar-mass.title": "Molar Mass & Composition",
  "module.molar-mass.desc": "Type any formula to get molar mass, percentage composition and a full element-by-element breakdown instantly.",

  // ── Tabs ────────────────────────────────────────────────────────────────────
  "mm.tab.calculator": "Calculator",
  "mm.tab.practice": "Estimate Game",

  // ── Formula input ───────────────────────────────────────────────────────────
  "mm.input.label": "Chemical formula",
  "mm.input.placeholder": "e.g. H2O, Ca(OH)2, CuSO4·5H2O",
  "mm.input.hint": "Supports parentheses, brackets, hydrate dots and Unicode subscripts — results update as you type.",

  // ── Error states ────────────────────────────────────────────────────────────
  "mm.error.empty": "Enter a chemical formula to see its molar mass.",
  "mm.error.unknown": "{symbol} is not a valid element symbol.",
  "mm.error.unbalanced": "Unbalanced parentheses — every ( or [ needs a matching ) or ].",
  "mm.error.syntax": "Unexpected character “{char}” — use element symbols, digits, ( ), [ ] and hydrate dots.",

  // ── Results ─────────────────────────────────────────────────────────────────
  "mm.results.title": "Molar mass",
  "mm.atomSummary": "{breakdown} = {total} atoms per formula unit",

  // ── Classification chips ────────────────────────────────────────────────────
  "mm.chip.element": "Element",
  "mm.chip.hydratedSalt": "Hydrated salt",
  "mm.chip.hydrate": "Hydrate",
  "mm.chip.organic": "Organic compound",
  "mm.chip.acid": "Acid",
  "mm.chip.ionic": "Ionic compound",
  "mm.chip.molecular": "Molecular compound",

  // ── Quick formulas & recent history ─────────────────────────────────────────
  "mm.chips.quick": "Quick formulas",
  "mm.chips.recent": "Recent",
  "mm.chips.recentEmpty": "Formulas you submit will appear here.",

  // ── Percentage composition bar ──────────────────────────────────────────────
  "mm.bar.title": "Percentage composition",
  "mm.bar.hint": "Each colour is one element's share of the total mass.",

  // ── Breakdown table ─────────────────────────────────────────────────────────
  "mm.breakdown.title": "Element breakdown",
  "mm.table.element": "Element",
  "mm.table.name": "Name",
  "mm.table.count": "Count",
  "mm.table.atomicMass": "Atomic mass",
  "mm.table.subtotal": "Subtotal",
  "mm.table.massPct": "Mass %",

  // ── Practice: estimate the molar mass ───────────────────────────────────────
  "mm.practice.title": "Estimate the molar mass",
  "mm.practice.desc": "Six random compounds per round — guess each molar mass within ±0.5 g/mol and earn 10 XP for every correct answer.",
  "mm.practice.start": "Start round",
  "mm.practice.restart": "Play again",
  "mm.practice.question": "Question {index} of {total}",
  "mm.practice.scoreLine": "Score {score}/{total}",
  "mm.practice.guessLabel": "Your estimate",
  "mm.practice.inputPlaceholder": "e.g. 44.01",
  "mm.practice.submit": "Check answer",
  "mm.practice.next": "Next compound",
  "mm.practice.correct": "Correct — {formula} has a molar mass of {mass} g/mol.",
  "mm.practice.incorrect": "Not quite — {formula} has a molar mass of {mass} g/mol (you were off by {diff}).",
  "mm.practice.tolerance": "Any answer within ±0.5 g/mol counts as correct.",
  "mm.practice.breakdown": "Actual breakdown",
  "mm.practice.doneTitle": "Round complete",
  "mm.practice.doneScore": "You answered {score} of {total} correctly and earned {xp} XP.",
  "mm.practice.xpToast": "+{xp} XP — well estimated!",
};
