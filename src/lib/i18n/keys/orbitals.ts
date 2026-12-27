// English strings for the "orbitals" module.
// Auto-translated into all locales by scripts/generate-translations.ts.
// Add every user-visible string of the module here (prefix: "orbitals.").
export const keys: Record<string, string> = {
  "nav.orbitals": "Orbitals",
  "module.orbitals.title": "Orbital Viewer",
  "module.orbitals.desc": "Visualise s, p, d and f orbitals with quantum numbers n, l and m explained simply, using clean 2D cross-sections and 3D-style views.",

  // ── Section headings ──────────────────────────────────────────────────────
  "orb.section.controls.title": "Build an orbital",
  "orb.section.controls.desc": "Choose n, l and m — the viewer draws the orbital and counts its nodes.",
  "orb.section.viewer.title": "2D cross-section",
  "orb.section.meanings.title": "What each quantum number means",
  "orb.section.rules.title": "Rules for filling orbitals",
  "orb.section.table.title": "Electron capacity of shells (n = 1 to 4)",
  "orb.section.quiz.title": "Quantum quick quiz",

  // ── Quantum number selectors ──────────────────────────────────────────────
  "orb.n.label": "Principal quantum number n",
  "orb.n.hint": "Which shell? Bigger n means a bigger cloud with higher energy.",
  "orb.l.label": "Azimuthal quantum number l",
  "orb.l.hint": "Which subshell shape? l runs from 0 to n − 1.",
  "orb.m.label": "Magnetic quantum number m",
  "orb.m.hint": "Which orientation? m runs from −l to +l, one value per orbital.",

  // ── Readouts ──────────────────────────────────────────────────────────────
  "orb.readout.designation": "Orbital",
  "orb.readout.radial": "Radial nodes",
  "orb.readout.angular": "Angular nodes",
  "orb.readout.electrons": "Max electrons",
  "orb.readout.shape": "Shape",
  "orb.readout.radialFormula": "n − l − 1",
  "orb.readout.angularFormula": "l",
  "orb.readout.electronsFormula": "2(2l + 1)",

  // ── Shape names ───────────────────────────────────────────────────────────
  "orb.shape.spherical": "Spherical",
  "orb.shape.dumbbell": "Dumbbell",
  "orb.shape.clover": "Cloverleaf",
  "orb.shape.complex": "Complex multi-lobe",

  // ── Historical origin of the letters s, p, d, f ───────────────────────────
  "orb.lname.s": "sharp",
  "orb.lname.p": "principal",
  "orb.lname.d": "diffuse",
  "orb.lname.f": "fundamental",

  // ── Subshell chip rows ────────────────────────────────────────────────────
  "orb.chips.d.label": "Pick a d orbital",
  "orb.chips.f.label": "Pick an f orbital",
  "orb.chips.hint": "Picking m also selects the matching orbital.",

  // ── Viewer legend ─────────────────────────────────────────────────────────
  "orb.legend.plus": "Phase +",
  "orb.legend.minus": "Phase −",
  "orb.legend.node": "Nodal line — no electron density",
  "orb.viewer.aria": "Orbital shape cross-section diagram",

  // ── Quantum number meaning cards ──────────────────────────────────────────
  "orb.card.n.title": "n — principal",
  "orb.card.n.body": "Fixes the shell: the size and main energy of the electron cloud. Values 1, 2, 3…",
  "orb.card.n.aid": "Memory aid: n = Neighbourhood — which floor of the atom the electron lives on.",
  "orb.card.l.title": "l — azimuthal",
  "orb.card.l.body": "Fixes the subshell shape: 0 = s, 1 = p, 2 = d, 3 = f, with values up to n − 1.",
  "orb.card.l.aid": "Memory aid: l = Looks — the shape of the cloud.",
  "orb.card.m.title": "m — magnetic",
  "orb.card.m.body": "Fixes the orientation: one value from −l to +l for every orbital in the subshell.",
  "orb.card.m.aid": "Memory aid: m = Magnet — a magnetic field tells the orientations apart.",
  "orb.card.s.title": "s — spin",
  "orb.card.s.body": "Fixes the spin: +1/2 or −1/2. An orbital holds two electrons at most, with opposite spins.",
  "orb.card.s.aid": "Memory aid: s = Spin — think of the up and down arrows in orbital diagrams.",

  // ── Filling rules ─────────────────────────────────────────────────────────
  "orb.rule.pauli.title": "Pauli exclusion principle",
  "orb.rule.pauli.body": "No two electrons in an atom share all four quantum numbers — each orbital holds at most two electrons with opposite spins.",
  "orb.rule.hund.title": "Hund's rule",
  "orb.rule.hund.body": "Electrons fill the empty orbitals of a subshell singly, with parallel spins, before any pairing begins.",
  "orb.rule.aufbau.title": "Aufbau principle",
  "orb.rule.aufbau.body": "Orbitals fill from lowest energy first: 1s → 2s → 2p → 3s → 3p → 4s → 3d → 4p…",

  // ── Capacity table ────────────────────────────────────────────────────────
  "orb.table.shell": "Shell (n)",
  "orb.table.subshells": "Subshells",
  "orb.table.orbitals": "Orbitals (n²)",
  "orb.table.electrons": "Max electrons (2n²)",
  "orb.table.pattern": "The 2, 8, 18, 32 pattern comes from 2n².",

  // ── Quiz ──────────────────────────────────────────────────────────────────
  "orb.quiz.desc": "Six questions from real quantum rules — +10 XP for every correct answer.",
  "orb.quiz.progress": "Question {n} of 6",
  "orb.quiz.correct": "Correct! +10 XP",
  "orb.quiz.wrong": "Not quite — the right answer is highlighted.",
  "orb.quiz.next": "Next question",
  "orb.quiz.finish": "See result",
  "orb.quiz.restart": "Restart quiz",
  "orb.quiz.done": "Quiz complete",
  "orb.quiz.score": "You scored {score} out of 6.",
  "orb.quiz.q1": "How many radial nodes does a 4s orbital have?",
  "orb.quiz.q2": "How many orbitals belong to the d subshell?",
  "orb.quiz.q3": "What is the maximum number of electrons in a 3d subshell?",
  "orb.quiz.q4": "How many angular nodes does any p orbital have?",
  "orb.quiz.q5": "Which quantum number fixes the orientation of an orbital?",
  "orb.quiz.q6": "What is the maximum number of electrons in shell n = 3?",
  "orb.quiz.e1": "Radial nodes = n − l − 1 = 4 − 0 − 1 = 3. An s orbital always has n − 1 radial nodes.",
  "orb.quiz.e2": "A subshell holds 2l + 1 orbitals; for d (l = 2) that is 5 — one for each m from −2 to +2.",
  "orb.quiz.e3": "Subshell capacity = 2(2l + 1) = 2 × 5 = 10 electrons for any d subshell, including 3d.",
  "orb.quiz.e4": "Angular nodes = l. Every p orbital (l = 1) has exactly one nodal plane.",
  "orb.quiz.e5": "The magnetic number m runs from −l to +l and fixes which direction an orbital points.",
  "orb.quiz.e6": "Shell capacity = 2n² = 2 × 9 = 18: 3s² (2) + 3p⁶ (6) + 3d¹⁰ (10) = 18 electrons.",

  // ── d orbital descriptions ────────────────────────────────────────────────
  "orb.d.desc.xy": "dxy — four lobes between the x and y axes; the xz and yz planes are nodal.",
  "orb.d.desc.yz": "dyz — four lobes between the y and z axes; the xy and xz planes are nodal.",
  "orb.d.desc.xz": "dxz — four lobes between the x and z axes; the xy and yz planes are nodal.",
  "orb.d.desc.z2": "dz² — two lobes along z plus a doughnut-shaped torus in the xy plane; it has two nodal cones.",
  "orb.d.desc.x2y2": "dx²−y² — four lobes along the x and y axes; the nodal planes cut between them at 45°.",

  // ── f orbital descriptions (simplified views) ────────────────────────────
  "orb.f.desc.z3": "fz³ — two lobes along z with a torus around the middle, like dz² but with an extra radial node.",
  "orb.f.desc.xz2": "fxz² — lobes along the x and z directions, sliced by two nodal planes.",
  "orb.f.desc.yz2": "fyz² — lobes along the y and z directions, sliced by two nodal planes.",
  "orb.f.desc.xyz": "fxyz — lobes in all eight octants between the x, y and z axes.",
  "orb.f.desc.zxy2": "fz(x²−y²) — six lobes combining dz² and dx²−y² character, with a nodal cone.",
  "orb.f.desc.xxy": "fx(x²−3y²) — six lobes lying in the xy plane, arranged like a flower.",
  "orb.f.desc.yxx": "fy(3x²−y²) — six lobes in the xy plane, rotated 90° from fx(x²−3y²).",
  "orb.f.note": "Simplified views — real f orbitals have three angular nodes and seven orientations, all built from the same lobe-and-node idea.",
};
