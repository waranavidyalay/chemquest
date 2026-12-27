// English strings for the "vsepr" module.
// Auto-translated into all locales by scripts/generate-translations.ts.
// Add every user-visible string of the module here (prefix: "vsepr.").
export const keys: Record<string, string> = {
  "nav.vsepr": "VSEPR Shapes",
  "module.vsepr.title": "VSEPR Shape Predictor",
  "module.vsepr.desc": "Pick a molecule and predict its shape, bond angle and hybridization using VSEPR theory — with a clear visual model of every geometry.",

  // ── Tabs ────────────────────────────────────────────────────────────────────
  "vsepr.tab.explore": "Explore Shapes",
  "vsepr.tab.quiz": "Predict the Shape",

  // ── Molecule picker ─────────────────────────────────────────────────────────
  "vsepr.pickMolecule": "Choose a molecule",
  "vsepr.pickHint": "Tap a chip — the model, data cards and notes update instantly.",

  // ── Data tiles ──────────────────────────────────────────────────────────────
  "vsepr.stericNumber": "Steric number",
  "vsepr.stericCalc": "= {bonds} σ bonds + {lp} lone pairs",
  "vsepr.sigmaBonds": "σ bonds",
  "vsepr.lonePairs": "Lone pairs on central atom",
  "vsepr.vseprClass": "VSEPR class",
  "vsepr.electronGeometry": "Electron-pair geometry",
  "vsepr.molecularShape": "Molecular shape",
  "vsepr.bondAngles": "Ideal bond angle(s)",
  "vsepr.hybridization": "Hybridization",
  "vsepr.polarity": "Polarity",
  "vsepr.polar": "Polar",
  "vsepr.nonpolar": "Non-polar",

  // ── Visual model & legend ───────────────────────────────────────────────────
  "vsepr.visual.hint": "Solid — in the plane of the paper · wedge — coming toward you · dashed — going away from you",
  "vsepr.legend.central": "Central atom",
  "vsepr.legend.bondPair": "Bond pair",
  "vsepr.legend.lonePair": "Lone pair",
  "vsepr.legend.wedge": "Wedge — toward you",
  "vsepr.legend.dash": "Dashed — away from you",

  // ── Molecular shape names ───────────────────────────────────────────────────
  "vsepr.shape.linear": "Linear",
  "vsepr.shape.trigonal-planar": "Trigonal planar",
  "vsepr.shape.tetrahedral": "Tetrahedral",
  "vsepr.shape.trigonal-bipyramidal": "Trigonal bipyramidal",
  "vsepr.shape.octahedral": "Octahedral",
  "vsepr.shape.bent": "Bent (V-shaped)",
  "vsepr.shape.trigonal-pyramidal": "Trigonal pyramidal",
  "vsepr.shape.seesaw": "Seesaw",
  "vsepr.shape.t-shaped": "T-shaped",
  "vsepr.shape.square-planar": "Square planar",
  "vsepr.shape.square-pyramidal": "Square pyramidal",

  // ── Electron-pair geometry names ────────────────────────────────────────────
  "vsepr.eg.linear": "Linear",
  "vsepr.eg.trigonal-planar": "Trigonal planar",
  "vsepr.eg.tetrahedral": "Tetrahedral",
  "vsepr.eg.trigonal-bipyramidal": "Trigonal bipyramidal",
  "vsepr.eg.octahedral": "Octahedral",

  // ── Polarity explanations (one per molecule) ────────────────────────────────
  "vsepr.why.becl2": "Linear and perfectly symmetric — the two Be–Cl dipoles are equal and opposite and cancel out.",
  "vsepr.why.bf3": "Trigonal planar and symmetric — the three equal B–F dipoles sum to zero.",
  "vsepr.why.ch4": "Tetrahedral symmetry — the four identical C–H dipoles cancel.",
  "vsepr.why.nh3": "Trigonal pyramidal and asymmetric — the three N–H dipoles and the lone pair leave a net dipole toward N.",
  "vsepr.why.h2o": "Bent shape — the two strong O–H dipoles do not cancel, giving water its large net dipole.",
  "vsepr.why.co2": "Linear and symmetric — the two C=O dipoles are equal and opposite and cancel.",
  "vsepr.why.so2": "Bent with a lone pair on S — the two S=O dipoles do not cancel, so a net dipole remains.",
  "vsepr.why.pcl5": "Trigonal bipyramidal symmetry — the five P–Cl dipoles cancel overall.",
  "vsepr.why.sf6": "Perfect octahedral symmetry — all six S–F dipoles cancel.",
  "vsepr.why.sf4": "Seesaw shape — the lone pair breaks the symmetry, so the S–F dipoles leave a net dipole.",
  "vsepr.why.clf3": "T-shaped and asymmetric — the two lone pairs leave a net dipole toward Cl.",
  "vsepr.why.xef4": "Square planar — the four Xe–F dipoles cancel and the two lone pairs point opposite each other.",
  "vsepr.why.c2h4": "Planar and symmetric around each carbon — the small C–H dipoles cancel and the C=C bond is non-polar.",
  "vsepr.why.c2h2": "Linear and symmetric around each carbon — all bond dipoles lie along the axis and cancel.",
  "vsepr.why.nh4": "Perfect tetrahedral symmetry — the four N–H dipoles cancel even though the ion carries a +1 charge.",
  "vsepr.why.h3o": "Trigonal pyramidal and asymmetric — the three O–H dipoles and the lone pair leave a net dipole.",
  "vsepr.why.sf2": "Bent shape — the two S–F dipoles do not cancel.",
  "vsepr.why.bh3": "Trigonal planar and symmetric — the three B–H dipoles sum to zero (and B–H bonds are barely polar anyway).",
  "vsepr.why.sih4": "Tetrahedral symmetry — the four Si–H dipoles cancel.",
  "vsepr.why.pf3": "Trigonal pyramidal and asymmetric — the three P–F dipoles do not cancel, so PF₃ is polar with a small net dipole.",

  // ── Per-molecule chemistry notes ────────────────────────────────────────────
  "vsepr.note.co2": "Each C=O double bond counts as ONE electron domain in VSEPR — 2 σ bonds + 0 lone pairs gives steric number 2.",
  "vsepr.note.so2": "The S=O bonds count as one domain each — 2 σ bonds + 1 lone pair gives steric number 3.",
  "vsepr.note.c2h4": "The shape is quoted around each carbon: the C=C double bond is one domain, so every carbon is AX₃ with steric number 3.",
  "vsepr.note.c2h2": "The shape is quoted around each carbon: the C≡C triple bond is one domain, so every carbon is AX₂ with steric number 2.",
  "vsepr.note.nh4": "Ammonium is an ion: N donates its lone pair to H⁺, so it ends with 4 σ bonds and 0 lone pairs.",
  "vsepr.note.h3o": "Hydronium is an ion: the lone pair of H₂O bonds H⁺, leaving O with 3 σ bonds + 1 lone pair — and the angle opens to ≈113°.",
  "vsepr.note.hypervalent": "P, S, Cl and Xe are period-3 elements or heavier with an expanded octet — they can hold 5 or 6 electron domains.",
  "vsepr.note.nh3": "One lone pair repels bond pairs more strongly than bond pairs repel each other, compressing the angle from 109.5° to 107°.",
  "vsepr.note.h2o": "Two lone pairs squeeze the angle from 109.5° to 104.5° — more lone pairs, more compression.",
  "vsepr.note.pf3": "Electronegative F atoms pull the bonding pairs away from P, so the lone pair dominates and the angle falls to ≈97° — far below NH₃'s 107°.",
  "vsepr.note.sf2": "Two lone pairs, plus F pulling the bonding pairs away from S, compress the F–S–F angle to ≈98°.",

  // ── Theory explainer card ───────────────────────────────────────────────────
  "vsepr.theory.title": "VSEPR theory in 30 seconds",
  "vsepr.theory.p1": "Electron pairs around a central atom — bond pairs and lone pairs — are all negatively charged, so they repel one another. The molecule adopts the arrangement that keeps these repulsions to a minimum: the domains spread out as far apart as possible.",
  "vsepr.theory.p2": "Lone pairs sit closer to the central atom than bond pairs, so they repel more strongly and squeeze the bond angles below their ideal values.",
  "vsepr.repulsion.title": "Repulsion order (strongest first)",
  "vsepr.repulsion.lp_lp": "Lone pair – lone pair (LP–LP)",
  "vsepr.repulsion.lp_bp": "Lone pair – bond pair (LP–BP)",
  "vsepr.repulsion.bp_bp": "Bond pair – bond pair (BP–BP)",

  // ── Bond-angle deviation card ───────────────────────────────────────────────
  "vsepr.deviation.title": "Real bond angles deviate from the ideal",
  "vsepr.deviation.nh3": "Ideal 109.5° → actual 107°. The lone pair on N squeezes the H–N–H angle.",
  "vsepr.deviation.h2o": "Ideal 109.5° → actual 104.5°. Two lone pairs push the H–O–H angle down even further.",
  "vsepr.deviation.pf3": "Ideal 109.5° → actual ≈97°. Fluorine pulls the P–F bond pairs away from P, so bond-pair repulsion drops sharply.",
  "vsepr.deviation.sf4": "Ideal 90°/120° → actual ≈173° (axial) and ≈102° (equatorial). The lone pair displaces every bond from its ideal position.",

  // ── Shape gallery ───────────────────────────────────────────────────────────
  "vsepr.gallery.title": "All 11 molecular shapes at a glance",

  // ── Quiz ────────────────────────────────────────────────────────────────────
  "vsepr.quiz.title": "Predict the shape",
  "vsepr.quiz.intro": "We show a molecule — you predict its molecular shape. 8 questions per round with instant feedback and a full explanation after every answer.",
  "vsepr.quiz.start": "Start round",
  "vsepr.quiz.question": "Question {n} of {total}",
  "vsepr.quiz.scoreLabel": "Score",
  "vsepr.quiz.prompt": "What is the molecular shape of {formula}?",
  "vsepr.quiz.correct": "Correct!",
  "vsepr.quiz.wrong": "Not quite",
  "vsepr.quiz.answerWas": "Correct answer:",
  "vsepr.quiz.xpToast": "+{xp} XP",
  "vsepr.quiz.explain": "{formula} is {shape} — VSEPR class {vseprClass}: {bonds} σ bonds + {lp} lone pairs on the {central} atom give a steric number of {sn} ({eg} electron geometry).",
  "vsepr.quiz.next": "Next question",
  "vsepr.quiz.finish": "See results",
  "vsepr.quiz.resultTitle": "Round complete",
  "vsepr.quiz.resultScore": "You scored {score} out of {total}",
  "vsepr.quiz.resultPerfect": "Perfect round — VSEPR master!",
  "vsepr.quiz.resultGood": "Great job — keep it up!",
  "vsepr.quiz.resultOk": "Good start — review the shapes above and try again.",
  "vsepr.quiz.xpEarned": "XP earned this round: {xp}",
  "vsepr.quiz.retry": "Play again",
};
