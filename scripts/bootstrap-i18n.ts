/**
 * Bootstrap: create empty locale JSONs for new Indian languages and
 * stub key fragments for all 24 new feature modules (nav + module labels).
 * Run with: bun scripts/bootstrap-i18n.ts
 */
import { writeFileSync } from "fs";

const LOCALE_DIR = "src/lib/i18n/locales";
const KEYS_DIR = "src/lib/i18n/keys";

const newLocales = [
  "bn", "ta", "te", "kn", "ml", "gu", "pa", "or", "as", "ur", "sa", "ne",
  "mai", "gom", "doi", "brx", "mni", "sd", "ks", "sat",
];
for (const code of newLocales) {
  writeFileSync(`${LOCALE_DIR}/${code}.json`, "{}\n");
}

interface FeatureSpec {
  id: string;
  navLabel: string;
  title: string;
  desc: string;
}

const FEATURES: FeatureSpec[] = [
  {
    id: "titration",
    navLabel: "Titration Lab",
    title: "Titration Simulator",
    desc: "Run a full acid-base titration virtually — pick the acid, base and indicator, add titrant drop by drop, and watch the pH curve and colour change in real time.",
  },
  {
    id: "salt-analysis",
    navLabel: "Salt Analysis",
    title: "Salt Analysis Virtual Lab",
    desc: "Identify unknown salts step by step — preliminary tests, group reagents and confirmatory tests for cations and anions, exactly like a real practical exam.",
  },
  {
    id: "vsepr",
    navLabel: "VSEPR Shapes",
    title: "VSEPR Shape Predictor",
    desc: "Pick a molecule and predict its shape, bond angle and hybridization using VSEPR theory — with a clear visual model of every geometry.",
  },
  {
    id: "equilibrium",
    navLabel: "Equilibrium",
    title: "Equilibrium Simulator",
    desc: "Interactive Le Chatelier simulator — change concentration, temperature or pressure and watch a reversible reaction shift to restore equilibrium.",
  },
  {
    id: "kinetics",
    navLabel: "Kinetics",
    title: "Kinetics Simulator",
    desc: "Explore reaction rates — order of reaction, rate constants, half-life and concentration-vs-time curves you can manipulate live.",
  },
  {
    id: "orbitals",
    navLabel: "Orbitals",
    title: "Orbital Viewer",
    desc: "Visualise s, p, d and f orbitals with quantum numbers n, l and m explained simply, using clean 2D cross-sections and 3D-style views.",
  },
  {
    id: "nuclear",
    navLabel: "Nuclear Chemistry",
    title: "Nuclear Chemistry Explorer",
    desc: "Alpha, beta and gamma decay simulators, half-life experiments with decay curves, and an isotope explorer.",
  },
  {
    id: "mole",
    navLabel: "Mole Concept",
    title: "Mole Concept Calculator",
    desc: "Master the mole — convert between mass, moles, particles and volume of gases with clear step-by-step solutions.",
  },
  {
    id: "concentration",
    navLabel: "Concentration",
    title: "Solution Concentration Lab",
    desc: "Molarity, molality, normality and dilution (M1V1 = M2V2) calculators with worked steps and everyday solution examples.",
  },
  {
    id: "molar-mass",
    navLabel: "Molar Mass",
    title: "Molar Mass & Composition",
    desc: "Type any formula to get molar mass, percentage composition and a full element-by-element breakdown instantly.",
  },
  {
    id: "redox",
    navLabel: "Redox Trainer",
    title: "Redox & Oxidation Number Trainer",
    desc: "Learn oxidation numbers interactively, then practise balancing redox reactions using the ion-electron method.",
  },
  {
    id: "thermo",
    navLabel: "Thermodynamics",
    title: "Thermodynamics Explorer",
    desc: "Enthalpy, Hess's law cycles and bond-energy calculations with interactive energy-level diagrams.",
  },
  {
    id: "formula-writer",
    navLabel: "Formula Trainer",
    title: "Formula Writing Trainer",
    desc: "Write chemical formulas with the criss-cross method — drag valencies, build ionic compounds and master common radicals.",
  },
  {
    id: "reaction-predictor",
    navLabel: "Predict Products",
    title: "Reaction Predictor Game",
    desc: "Given the reactants, predict the products — displacement, decomposition, neutralisation and more, with instant feedback.",
  },
  {
    id: "nomenclature",
    navLabel: "Nomenclature",
    title: "IUPAC Nomenclature Trainer",
    desc: "Practise IUPAC naming — convert between names and formulas for ionic compounds and organic molecules.",
  },
  {
    id: "crossword",
    navLabel: "Crossword",
    title: "Chemistry Crossword",
    desc: "Solve a chemistry crossword built from element symbols and lab terms, with clues in your own language.",
  },
  {
    id: "ec-series",
    navLabel: "EC Series",
    title: "Electrochemical Series Game",
    desc: "Rank metals by reactivity in a drag-and-drop game and predict which displacement reactions will actually happen.",
  },
  {
    id: "speed-math",
    navLabel: "Speed Round",
    title: "Speed Round: Chemistry",
    desc: "60-second rapid-fire rounds — molar mass, valency and formula challenges to sharpen your chemistry reflexes.",
  },
  {
    id: "daily-chemistry",
    navLabel: "Daily Chemistry",
    title: "Daily Chemistry",
    desc: "A fresh chemistry capsule every day — element of the day, a reaction story, and a chemistry-in-daily-life fact.",
  },
  {
    id: "board-questions",
    navLabel: "Board Qs",
    title: "Board Question Bank",
    desc: "Maharashtra board style practice questions, chapter-wise for Std 9-12, with answers and mark schemes.",
  },
  {
    id: "worksheet",
    navLabel: "Worksheet",
    title: "Worksheet Generator",
    desc: "Teachers: pick a topic and difficulty to generate a printable MCQ worksheet with an answer key in minutes.",
  },
  {
    id: "notes",
    navLabel: "Chapter Notes",
    title: "Chapter Notes",
    desc: "Concise chapter-wise revision notes for Std 8-12 — definitions, formulas and quick summaries before exams.",
  },
  {
    id: "photo-doubt",
    navLabel: "Photo Doubt",
    title: "Photo Doubt Solver",
    desc: "Click a photo of any textbook question or handwritten problem and let the AI tutor solve and explain it step by step.",
  },
  {
    id: "voice-doubt",
    navLabel: "Voice Doubt",
    title: "Voice Doubt Solver",
    desc: "Speak your doubt in Marathi, Hindi or any language — the AI listens, transcribes and explains the chemistry back to you.",
  },
];

for (const f of FEATURES) {
  const exportName = "keys";
  const file = `// English strings for the "${f.id}" module.
// Auto-translated into all locales by scripts/generate-translations.ts.
// Add every user-visible string of the module here (prefix: "${f.id}.").
export const ${exportName}: Record<string, string> = {
  "nav.${f.id.replace(/-([a-z])/g, (_, c) => c.toUpperCase())}": ${JSON.stringify(f.navLabel)},
  "module.${f.id}.title": ${JSON.stringify(f.title)},
  "module.${f.id}.desc": ${JSON.stringify(f.desc)},
};
`;
  writeFileSync(`${KEYS_DIR}/${f.id}.ts`, file);
}

console.log(`Created ${newLocales.length} locale stubs and ${FEATURES.length} key fragments.`);
