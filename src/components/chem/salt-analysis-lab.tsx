"use client";

import { useMemo, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Droplets,
  Eye,
  Flame,
  FlaskConical,
  RotateCcw,
  ShieldAlert,
  Shuffle,
  TestTube,
  Thermometer,
  Wind,
  XCircle,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { cn } from "@/lib/utils";

// ─── Types ───────────────────────────────────────────────────────────────────

type IonId =
  | "Cu2+" | "Fe2+" | "Fe3+" | "Al3+" | "Zn2+"
  | "NH4+" | "Na+" | "K+" | "Ca2+" | "Pb2+";

type AnionId = "SO4" | "Cl" | "NO3" | "CO3";

type IonOrAnion = IonId | AnionId;

type ColourKey = "blue" | "paleGreen" | "yellowBrown" | "white";

type HeatingKey = "waterOfCryst" | "sublime" | "decrepitate" | "nitrateFumes" | "none";

type TestId =
  | "colour" | "smell" | "heating"
  | "dilHCl" | "limeWater" | "concH2SO4" | "cuH2SO4" | "bacl2" | "agno3"
  | "naoh" | "nh4oh" | "h2s" | "carbonate" | "flame";

type TestGroup = "prelim" | "anion" | "cation";

interface TubeState {
  powder: string | null; // dry salt colour at the bottom
  liquid: string | null; // solution colour (null = dry tube)
  pellet: string | null; // precipitate layer colour
  bubbles: boolean; // effervescence
  fumes: "white" | "brown" | null; // gas rising from the mouth
  flame: string | null; // flame-test colour
}

interface Outcome {
  obs: string; // i18n key of the auto-written observation
  confirms?: IonOrAnion[]; // ions added to the "Confirmed ions" chips
  patch?: Partial<TubeState>; // visual patch applied to the test tube
}

interface SaltDef {
  id: string;
  formula: string;
  colour: ColourKey;
  cation: IonId;
  anion: AnionId;
  heating: HeatingKey;
  distractors: [string, string, string]; // plausible wrong options
  nameKey: string;
  usesKey: string;
  explainKey: string;
  results: Partial<Record<TestId, Outcome>>;
}

interface TestDef {
  id: TestId;
  labelKey: string;
  group: TestGroup;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const XP_AMOUNT = 30;

const POWDER: Record<ColourKey, string> = {
  blue: "#2563eb",
  paleGreen: "#84a98c",
  yellowBrown: "#b45309",
  white: "#dbe3ec",
};

const SOLUTION: Record<ColourKey, string> = {
  blue: "#3b82f6",
  paleGreen: "#9dc08b",
  yellowBrown: "#c98a2c",
  white: "#dbe4ee",
};

const PPT = {
  white: "#f1f5f9",
  paleBlue: "#93c5fd",
  dirtyGreen: "#6b7f3a",
  reddishBrown: "#9a4a24",
  black: "#1f2937",
  deepBlue: "#1e40af",
} as const;

const FLAME = {
  goldenYellow: "#fbbf24",
  paleViolet: "#c4b5fd",
  brickRed: "#dc2626",
  green: "#34d399",
} as const;

const ION_LABELS: Record<IonOrAnion, string> = {
  "Cu2+": "Cu²⁺",
  "Fe2+": "Fe²⁺",
  "Fe3+": "Fe³⁺",
  "Al3+": "Al³⁺",
  "Zn2+": "Zn²⁺",
  "NH4+": "NH₄⁺",
  "Na+": "Na⁺",
  "K+": "K⁺",
  "Ca2+": "Ca²⁺",
  "Pb2+": "Pb²⁺",
  SO4: "SO₄²⁻",
  Cl: "Cl⁻",
  NO3: "NO₃⁻",
  CO3: "CO₃²⁻",
};

const ANION_SET: ReadonlySet<string> = new Set<IonOrAnion>(["SO4", "Cl", "NO3", "CO3"]);

const WET_TESTS: ReadonlySet<TestId> = new Set<TestId>([
  "dilHCl", "limeWater", "concH2SO4", "cuH2SO4", "bacl2", "agno3",
  "naoh", "nh4oh", "h2s", "carbonate",
]);

const TESTS: TestDef[] = [
  { id: "colour", labelKey: "salt.test.colour", group: "prelim" },
  { id: "smell", labelKey: "salt.test.smell", group: "prelim" },
  { id: "heating", labelKey: "salt.test.heating", group: "prelim" },
  { id: "dilHCl", labelKey: "salt.test.dilHCl", group: "anion" },
  { id: "limeWater", labelKey: "salt.test.limeWater", group: "anion" },
  { id: "concH2SO4", labelKey: "salt.test.concH2SO4", group: "anion" },
  { id: "cuH2SO4", labelKey: "salt.test.cuH2SO4", group: "anion" },
  { id: "bacl2", labelKey: "salt.test.bacl2", group: "anion" },
  { id: "agno3", labelKey: "salt.test.agno3", group: "anion" },
  { id: "naoh", labelKey: "salt.test.naoh", group: "cation" },
  { id: "nh4oh", labelKey: "salt.test.nh4oh", group: "cation" },
  { id: "h2s", labelKey: "salt.test.h2s", group: "cation" },
  { id: "carbonate", labelKey: "salt.test.carbonate", group: "cation" },
  { id: "flame", labelKey: "salt.test.flame", group: "cation" },
];

const TEST_GROUPS: { id: TestGroup; titleKey: string; icon: LucideIcon }[] = [
  { id: "prelim", titleKey: "salt.stage.prelim", icon: Eye },
  { id: "anion", titleKey: "salt.stage.anions", icon: TestTube },
  { id: "cation", titleKey: "salt.stage.cations", icon: FlaskConical },
];

const GROUP_ICON: Record<TestGroup, LucideIcon> = {
  prelim: Eye,
  anion: TestTube,
  cation: FlaskConical,
};

const DEFAULT_OUTCOMES: Record<TestId, Outcome> = {
  colour: { obs: "salt.obs.colour.white" },
  smell: { obs: "salt.obs.smell.none" },
  heating: { obs: "salt.obs.heating.none" },
  dilHCl: { obs: "salt.obs.dilHCl.none" },
  limeWater: { obs: "salt.obs.limeWater.clear" },
  concH2SO4: { obs: "salt.obs.concH2SO4.none" },
  cuH2SO4: { obs: "salt.obs.cuH2SO4.none" },
  bacl2: { obs: "salt.obs.bacl2.none" },
  agno3: { obs: "salt.obs.agno3.none" },
  naoh: { obs: "salt.obs.naoh.noPpt" },
  nh4oh: { obs: "salt.obs.nh4oh.noPpt" },
  h2s: { obs: "salt.obs.h2s.none" },
  carbonate: { obs: "salt.obs.carbonate.none" },
  flame: { obs: "salt.obs.flame.none" },
};

const HEATING_OUTCOMES: Record<HeatingKey, Outcome> = {
  waterOfCryst: { obs: "salt.obs.heating.waterOfCryst", patch: { powder: "#e7ebf1" } },
  sublime: { obs: "salt.obs.heating.sublime", patch: { powder: null, fumes: "white" } },
  decrepitate: { obs: "salt.obs.heating.decrepitate" },
  nitrateFumes: { obs: "salt.obs.heating.nitrateFumes", patch: { fumes: "brown" } },
  none: { obs: "salt.obs.heating.none" },
};

// ─── Salt database (board-level chemistry, Std 8–12) ─────────────────────────

const SALTS: SaltDef[] = [
  {
    id: "CuSO4",
    formula: "CuSO₄",
    colour: "blue",
    cation: "Cu2+",
    anion: "SO4",
    heating: "waterOfCryst",
    distractors: ["FeSO4", "ZnSO4", "KNO3"],
    nameKey: "salt.name.cuSO4",
    usesKey: "salt.uses.cuSO4",
    explainKey: "salt.explain.cuSO4",
    results: {
      bacl2: { obs: "salt.obs.bacl2.whitePpt", confirms: ["SO4"], patch: { pellet: PPT.white, liquid: SOLUTION.blue } },
      naoh: { obs: "salt.obs.naoh.paleBluePpt", patch: { pellet: PPT.paleBlue, liquid: PPT.paleBlue } },
      nh4oh: { obs: "salt.obs.nh4oh.deepBlue", confirms: ["Cu2+"], patch: { pellet: PPT.paleBlue, liquid: PPT.deepBlue } },
      h2s: { obs: "salt.obs.h2s.blackCu", confirms: ["Cu2+"], patch: { pellet: PPT.black } },
      flame: { obs: "salt.obs.flame.green", confirms: ["Cu2+"], patch: { flame: FLAME.green } },
    },
  },
  {
    id: "FeSO4",
    formula: "FeSO₄",
    colour: "paleGreen",
    cation: "Fe2+",
    anion: "SO4",
    heating: "waterOfCryst",
    distractors: ["CuSO4", "ZnSO4", "FeCl3"],
    nameKey: "salt.name.feSO4",
    usesKey: "salt.uses.feSO4",
    explainKey: "salt.explain.feSO4",
    results: {
      naoh: { obs: "salt.obs.naoh.dirtyGreenPpt", patch: { pellet: PPT.dirtyGreen, liquid: SOLUTION.paleGreen } },
      nh4oh: { obs: "salt.obs.nh4oh.greenToBrown", confirms: ["Fe2+"], patch: { pellet: PPT.dirtyGreen, liquid: SOLUTION.paleGreen } },
      bacl2: { obs: "salt.obs.bacl2.whitePpt", confirms: ["SO4"], patch: { pellet: PPT.white, liquid: SOLUTION.paleGreen } },
    },
  },
  {
    id: "FeCl3",
    formula: "FeCl₃",
    colour: "yellowBrown",
    cation: "Fe3+",
    anion: "Cl",
    heating: "none",
    distractors: ["FeSO4", "AlCl3", "NaCl"],
    nameKey: "salt.name.feCl3",
    usesKey: "salt.uses.feCl3",
    explainKey: "salt.explain.feCl3",
    results: {
      concH2SO4: { obs: "salt.obs.concH2SO4.cl", patch: { fumes: "white", liquid: SOLUTION.yellowBrown } },
      agno3: { obs: "salt.obs.agno3.whitePpt", confirms: ["Cl"], patch: { pellet: PPT.white, liquid: SOLUTION.yellowBrown } },
      naoh: { obs: "salt.obs.naoh.reddishBrownPpt", patch: { pellet: PPT.reddishBrown, liquid: SOLUTION.yellowBrown } },
      nh4oh: { obs: "salt.obs.nh4oh.reddishBrown", confirms: ["Fe3+"], patch: { pellet: PPT.reddishBrown, liquid: SOLUTION.yellowBrown } },
    },
  },
  {
    id: "AlCl3",
    formula: "AlCl₃",
    colour: "white",
    cation: "Al3+",
    anion: "Cl",
    heating: "none",
    distractors: ["ZnSO4", "NaCl", "FeCl3"],
    nameKey: "salt.name.alCl3",
    usesKey: "salt.uses.alCl3",
    explainKey: "salt.explain.alCl3",
    results: {
      concH2SO4: { obs: "salt.obs.concH2SO4.cl", patch: { fumes: "white", liquid: SOLUTION.white } },
      agno3: { obs: "salt.obs.agno3.whitePpt", confirms: ["Cl"], patch: { pellet: PPT.white, liquid: SOLUTION.white } },
      naoh: { obs: "salt.obs.naoh.whiteGelatinous", patch: { pellet: PPT.white, liquid: SOLUTION.white } },
      nh4oh: { obs: "salt.obs.nh4oh.whiteGelatinous", confirms: ["Al3+"], patch: { pellet: PPT.white, liquid: SOLUTION.white } },
    },
  },
  {
    id: "ZnSO4",
    formula: "ZnSO₄",
    colour: "white",
    cation: "Zn2+",
    anion: "SO4",
    heating: "waterOfCryst",
    distractors: ["CuSO4", "FeSO4", "AlCl3"],
    nameKey: "salt.name.znSO4",
    usesKey: "salt.uses.znSO4",
    explainKey: "salt.explain.znSO4",
    results: {
      naoh: { obs: "salt.obs.naoh.whitePptSoluble", patch: { pellet: PPT.white, liquid: SOLUTION.white } },
      nh4oh: { obs: "salt.obs.nh4oh.whitePptSoluble", patch: { pellet: PPT.white, liquid: SOLUTION.white } },
      h2s: { obs: "salt.obs.h2s.whiteZn", confirms: ["Zn2+"], patch: { pellet: PPT.white, liquid: SOLUTION.white } },
      bacl2: { obs: "salt.obs.bacl2.whitePpt", confirms: ["SO4"], patch: { pellet: PPT.white, liquid: SOLUTION.white } },
    },
  },
  {
    id: "NH4Cl",
    formula: "NH₄Cl",
    colour: "white",
    cation: "NH4+",
    anion: "Cl",
    heating: "sublime",
    distractors: ["NaCl", "AlCl3", "KNO3"],
    nameKey: "salt.name.nh4Cl",
    usesKey: "salt.uses.nh4Cl",
    explainKey: "salt.explain.nh4Cl",
    results: {
      concH2SO4: { obs: "salt.obs.concH2SO4.cl", patch: { fumes: "white", liquid: SOLUTION.white } },
      agno3: { obs: "salt.obs.agno3.whitePpt", confirms: ["Cl"], patch: { pellet: PPT.white, liquid: SOLUTION.white } },
      naoh: { obs: "salt.obs.naoh.nh3", confirms: ["NH4+"], patch: { fumes: "white", liquid: SOLUTION.white } },
    },
  },
  {
    id: "NaCl",
    formula: "NaCl",
    colour: "white",
    cation: "Na+",
    anion: "Cl",
    heating: "decrepitate",
    distractors: ["NH4Cl", "KNO3", "AlCl3"],
    nameKey: "salt.name.naCl",
    usesKey: "salt.uses.naCl",
    explainKey: "salt.explain.naCl",
    results: {
      concH2SO4: { obs: "salt.obs.concH2SO4.cl", patch: { fumes: "white", liquid: SOLUTION.white } },
      agno3: { obs: "salt.obs.agno3.whitePpt", confirms: ["Cl"], patch: { pellet: PPT.white, liquid: SOLUTION.white } },
      flame: { obs: "salt.obs.flame.goldenYellow", confirms: ["Na+"], patch: { flame: FLAME.goldenYellow } },
    },
  },
  {
    id: "KNO3",
    formula: "KNO₃",
    colour: "white",
    cation: "K+",
    anion: "NO3",
    heating: "decrepitate",
    distractors: ["NaCl", "NH4Cl", "PbNO3"],
    nameKey: "salt.name.kno3",
    usesKey: "salt.uses.kno3",
    explainKey: "salt.explain.kno3",
    results: {
      concH2SO4: { obs: "salt.obs.concH2SO4.no3", patch: { fumes: "brown", liquid: SOLUTION.white } },
      cuH2SO4: { obs: "salt.obs.cuH2SO4.brownFumes", confirms: ["NO3"], patch: { fumes: "brown", liquid: PPT.paleBlue } },
      flame: { obs: "salt.obs.flame.paleViolet", confirms: ["K+"], patch: { flame: FLAME.paleViolet } },
    },
  },
  {
    id: "CaCO3",
    formula: "CaCO₃",
    colour: "white",
    cation: "Ca2+",
    anion: "CO3",
    heating: "decrepitate",
    distractors: ["ZnSO4", "PbNO3", "NH4Cl"],
    nameKey: "salt.name.caCO3",
    usesKey: "salt.uses.caCO3",
    explainKey: "salt.explain.caCO3",
    results: {
      dilHCl: { obs: "salt.obs.dilHCl.effervescence", patch: { bubbles: true, liquid: SOLUTION.white } },
      limeWater: { obs: "salt.obs.limeWater.milky", confirms: ["CO3"], patch: { bubbles: false, liquid: "#eef2f5" } },
      concH2SO4: { obs: "salt.obs.concH2SO4.effervescence", patch: { bubbles: true, liquid: SOLUTION.white } },
      carbonate: { obs: "salt.obs.carbonate.whitePpt", confirms: ["Ca2+"], patch: { pellet: PPT.white, liquid: SOLUTION.white } },
      flame: { obs: "salt.obs.flame.brickRed", confirms: ["Ca2+"], patch: { flame: FLAME.brickRed } },
    },
  },
  {
    id: "PbNO3",
    formula: "Pb(NO₃)₂",
    colour: "white",
    cation: "Pb2+",
    anion: "NO3",
    heating: "nitrateFumes",
    distractors: ["KNO3", "CaCO3", "ZnSO4"],
    nameKey: "salt.name.pbNO3",
    usesKey: "salt.uses.pbNO3",
    explainKey: "salt.explain.pbNO3",
    results: {
      dilHCl: { obs: "salt.obs.dilHCl.whitePpt", patch: { pellet: PPT.white, liquid: SOLUTION.white } },
      concH2SO4: { obs: "salt.obs.concH2SO4.no3", patch: { fumes: "brown", liquid: SOLUTION.white } },
      cuH2SO4: { obs: "salt.obs.cuH2SO4.brownFumes", confirms: ["NO3"], patch: { fumes: "brown", liquid: PPT.paleBlue } },
      naoh: { obs: "salt.obs.naoh.whitePptSoluble", patch: { pellet: PPT.white, liquid: SOLUTION.white } },
      nh4oh: { obs: "salt.obs.nh4oh.whitePptInsoluble", patch: { pellet: PPT.white, liquid: SOLUTION.white } },
      h2s: { obs: "salt.obs.h2s.blackPb", confirms: ["Pb2+"], patch: { pellet: PPT.black, liquid: SOLUTION.white } },
    },
  },
];

// ─── Reference-tab data ──────────────────────────────────────────────────────

const REF_GROUPS = [
  { titleKey: "salt.ref.g0.title", bodyKey: "salt.ref.g0.body" },
  { titleKey: "salt.ref.g1.title", bodyKey: "salt.ref.g1.body" },
  { titleKey: "salt.ref.g2.title", bodyKey: "salt.ref.g2.body" },
  { titleKey: "salt.ref.g3.title", bodyKey: "salt.ref.g3.body" },
  { titleKey: "salt.ref.g4.title", bodyKey: "salt.ref.g4.body" },
  { titleKey: "salt.ref.g5.title", bodyKey: "salt.ref.g5.body" },
  { titleKey: "salt.ref.g6.title", bodyKey: "salt.ref.g6.body" },
  { titleKey: "salt.ref.anion.title", bodyKey: "salt.ref.anion.intro" },
] as const;

const ANION_LINES = [
  "salt.ref.anion.carbonate",
  "salt.ref.anion.chloride",
  "salt.ref.anion.sulphate",
  "salt.ref.anion.nitrate",
] as const;

const SAFETY_NOTES: { key: string; icon: LucideIcon }[] = [
  { key: "salt.ref.safety.acids", icon: AlertTriangle },
  { key: "salt.ref.safety.h2s", icon: Wind },
  { key: "salt.ref.safety.lead", icon: ShieldAlert },
  { key: "salt.ref.safety.heating", icon: Thermometer },
  { key: "salt.ref.safety.flame", icon: Flame },
];

// ─── Small scoped CSS for bubbles, fumes and the flame ───────────────────────

const LAB_CSS = `
@keyframes salt-rise { 0% { transform: translateY(0); opacity: .9; } 100% { transform: translateY(-90px); opacity: 0; } }
.salt-bubble { position: absolute; width: 6px; height: 6px; border-radius: 9999px; background: rgba(255,255,255,.85); animation: salt-rise 1.8s linear infinite; }
@keyframes salt-fume { 0% { opacity: 0; transform: translateY(10px) scale(.7); } 35% { opacity: .8; } 100% { opacity: 0; transform: translateY(-36px) scale(1.6); } }
.salt-fume { position: absolute; bottom: 6px; width: 12px; height: 20px; border-radius: 9999px; filter: blur(4px); animation: salt-fume 2.4s ease-out infinite; }
.salt-fume-white { background: #e2e8f0; }
.salt-fume-brown { background: #b45309; }
@keyframes salt-flicker { 0%, 100% { transform: translateX(-50%) scaleY(1); } 50% { transform: translateX(-50%) scaleY(1.18); } }
.salt-flame { position: absolute; bottom: 8px; left: 50%; width: 24px; height: 42px; border-radius: 50% 50% 50% 50% / 62% 62% 38% 38%; filter: blur(1px); animation: salt-flicker .9s ease-in-out infinite; }
`;

// ─── Component ───────────────────────────────────────────────────────────────

export function SaltAnalysisLab() {
  const { t } = useI18n();
  const { addXp } = useGame();

  const [tab, setTab] = useState<"lab" | "reference">("lab");
  const [mode, setMode] = useState<"choose" | "unknown">("choose");
  const [saltId, setSaltId] = useState<string | null>(null);
  const [unknownNo, setUnknownNo] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [performed, setPerformed] = useState<TestId[]>([]);
  const [log, setLog] = useState<{ testId: TestId; obs: string }[]>([]);
  const [confirmed, setConfirmed] = useState<IonOrAnion[]>([]);
  const [tube, setTube] = useState<TubeState | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [result, setResult] = useState<"correct" | "wrong" | null>(null);
  const [xpNote, setXpNote] = useState<"earned" | "already" | null>(null);
  const xpAwarded = useRef<Set<string>>(new Set());

  const salt = useMemo(() => SALTS.find((s) => s.id === saltId) ?? null, [saltId]);

  const optionSalts = useMemo(() => {
    if (!salt) return [];
    const ids = [salt.id, ...salt.distractors];
    const shift = SALTS.findIndex((s) => s.id === salt.id) % ids.length;
    const ordered = ids.slice(shift).concat(ids.slice(0, shift));
    return ordered
      .map((id) => SALTS.find((s) => s.id === id))
      .filter((s): s is SaltDef => Boolean(s));
  }, [salt]);

  const suggested = useMemo(
    () => TESTS.find((test) => !performed.includes(test.id)) ?? null,
    [performed]
  );

  function clearBench() {
    setSaltId(null);
    setTube(null);
    setPerformed([]);
    setLog([]);
    setConfirmed([]);
    setPicked(null);
    setResult(null);
    setXpNote(null);
    setRevealed(false);
  }

  function loadSalt(id: string) {
    const s = SALTS.find((x) => x.id === id);
    if (!s) return;
    setSaltId(id);
    setTube({ powder: POWDER[s.colour], liquid: null, pellet: null, bubbles: false, fumes: null, flame: null });
    setPerformed([]);
    setLog([]);
    setConfirmed([]);
    setPicked(null);
    setResult(null);
    setXpNote(null);
    setRevealed(false);
  }

  function startUnknown() {
    // Random pick is safe here: Math.random() runs in an event handler, never during render.
    const idx = Math.floor(Math.random() * SALTS.length);
    setUnknownNo((n) => n + 1);
    loadSalt(SALTS[idx].id);
  }

  function switchMode(next: "choose" | "unknown") {
    if (mode === next) return;
    setMode(next);
    clearBench();
  }

  function resetBench() {
    if (saltId) loadSalt(saltId);
  }

  function runTest(testId: TestId) {
    if (!salt || performed.includes(testId)) return;

    let outcome: Outcome;
    if (testId === "colour") {
      outcome = { obs: `salt.obs.colour.${salt.colour}` };
    } else if (testId === "heating") {
      outcome = HEATING_OUTCOMES[salt.heating];
    } else if (testId === "smell") {
      outcome = DEFAULT_OUTCOMES.smell;
    } else {
      outcome = salt.results[testId] ?? DEFAULT_OUTCOMES[testId];
    }

    const patch = outcome.patch ?? {};
    const confirms = outcome.confirms ?? [];

    setPerformed((prev) => [...prev, testId]);
    setLog((prev) => [...prev, { testId, obs: outcome.obs }]);
    if (confirms.length > 0) {
      setConfirmed((prev) => {
        const next = [...prev];
        for (const ion of confirms) {
          if (!next.includes(ion)) next.push(ion);
        }
        return next;
      });
    }
    setTube((prev) => {
      if (!prev) return prev;
      const needsLiquid =
        prev.liquid === null && patch.liquid === undefined && WET_TESTS.has(testId);
      const base = needsLiquid ? { ...prev, liquid: SOLUTION[salt.colour] } : prev;
      return { ...base, ...patch };
    });
  }

  function submit(id: string) {
    if (!salt || result === "correct") return;
    setPicked(id);
    if (id === salt.id) {
      setResult("correct");
      setRevealed(true);
      if (!xpAwarded.current.has(salt.id)) {
        xpAwarded.current.add(salt.id);
        addXp(XP_AMOUNT);
        setXpNote("earned");
        toast.success(t("salt.conclusion.correct"), {
          description: t("salt.chip.xp", { xp: XP_AMOUNT }),
        });
      } else {
        setXpNote("already");
      }
    } else {
      setResult("wrong");
    }
  }

  return (
    <div className="space-y-6">
      <style>{LAB_CSS}</style>

      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/10 ring-1 ring-cyan-400/40">
          <FlaskConical className="h-6 w-6 text-cyan-300" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight">{t("salt.heading")}</h1>
          <p className="text-sm text-muted-foreground">{t("salt.lead")}</p>
        </div>
      </div>

      {/* Tab pills */}
      <div className="flex gap-2">
        <button
          onClick={() => setTab("lab")}
          className={cn(
            "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors",
            tab === "lab"
              ? "border-primary bg-primary/15 text-primary"
              : "border-border/60 bg-card/50 text-muted-foreground"
          )}
        >
          <TestTube className="h-4 w-4" />
          {t("salt.tab.lab")}
        </button>
        <button
          onClick={() => setTab("reference")}
          className={cn(
            "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors",
            tab === "reference"
              ? "border-primary bg-primary/15 text-primary"
              : "border-border/60 bg-card/50 text-muted-foreground"
          )}
        >
          <BookOpen className="h-4 w-4" />
          {t("salt.tab.reference")}
        </button>
      </div>

      {tab === "lab" ? (
        <div className="space-y-6">
          {/* Setup */}
          <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
                {t("salt.pick.title")}
              </h2>
              <div className="flex gap-2">
                <button
                  onClick={() => switchMode("choose")}
                  className={cn(
                    "min-h-11 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                    mode === "choose"
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border/60 text-muted-foreground"
                  )}
                >
                  <Eye className="mr-1.5 inline h-3.5 w-3.5" />
                  {t("salt.mode.choose")}
                </button>
                <button
                  onClick={() => switchMode("unknown")}
                  className={cn(
                    "min-h-11 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                    mode === "unknown"
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border/60 text-muted-foreground"
                  )}
                >
                  <Shuffle className="mr-1.5 inline h-3.5 w-3.5" />
                  {t("salt.mode.unknown")}
                </button>
              </div>
            </div>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {mode === "choose" ? t("salt.mode.choose.desc") : t("salt.mode.unknown.desc")}
            </p>

            {mode === "choose" ? (
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {SALTS.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => loadSalt(s.id)}
                    className={cn(
                      "flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 font-mono text-sm transition-colors",
                      saltId === s.id
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border/60 bg-background/40 hover:bg-card/70"
                    )}
                  >
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-white/20"
                      style={{ backgroundColor: POWDER[s.colour] }}
                    />
                    {s.formula}
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-4">
                <button
                  onClick={startUnknown}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-violet-500/40 bg-violet-500/10 px-4 text-sm font-semibold text-violet-300 transition-colors hover:bg-violet-500/20"
                >
                  <Shuffle className="h-4 w-4" />
                  {t("salt.startUnknown")}
                </button>
              </div>
            )}
          </section>

          {!salt || !tube ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border/60 bg-card/40 p-10 text-center">
              <FlaskConical className="h-10 w-10 text-muted-foreground/60" />
              <p className="max-w-sm text-sm text-muted-foreground">{t("salt.emptyHint")}</p>
            </div>
          ) : (
            <>
              {/* Bench */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
                {/* Test tube */}
                <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <TestTube className="h-4 w-4 text-cyan-300" />
                    <h2 className="text-sm font-bold">{t("salt.bench.title")}</h2>
                    <span className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-background/50 px-2.5 py-1 text-xs font-semibold">
                      {mode === "unknown" && !revealed ? (
                        t("salt.unknownSample", { n: unknownNo })
                      ) : (
                        <span className="font-mono">{salt.formula}</span>
                      )}
                    </span>
                  </div>

                  {/* Flame + fumes zone */}
                  <div className="relative mx-auto h-14 w-24">
                    {tube.fumes &&
                      [0, 1, 2].map((i) => (
                        <span
                          key={i}
                          className={cn(
                            "salt-fume",
                            tube.fumes === "brown" ? "salt-fume-brown" : "salt-fume-white"
                          )}
                          style={{ left: `${34 + i * 14}%`, animationDelay: `${i * 0.5}s` }}
                        />
                      ))}
                    {tube.flame && (
                      <div
                        className="salt-flame"
                        style={{
                          background: `radial-gradient(ellipse at 50% 72%, ${tube.flame} 0%, ${tube.flame}66 55%, transparent 78%)`,
                        }}
                      />
                    )}
                  </div>

                  {/* Tube body */}
                  <div className="relative mx-auto h-52 w-16 sm:w-20">
                    <div className="absolute inset-0 overflow-hidden rounded-b-full rounded-t-lg border-2 border-slate-400/50 bg-slate-950/40">
                      {/* graduation marks */}
                      <div className="absolute left-1 top-1/4 h-px w-2.5 bg-slate-400/40" />
                      <div className="absolute left-1 top-2/4 h-px w-2.5 bg-slate-400/40" />
                      <div className="absolute left-1 top-3/4 h-px w-2.5 bg-slate-400/40" />
                      {/* liquid */}
                      <div
                        className="absolute inset-x-0 bottom-0 rounded-b-full transition-all duration-700"
                        style={{
                          height: tube.liquid ? "58%" : "0%",
                          backgroundColor: tube.liquid ?? "transparent",
                          opacity: 0.85,
                        }}
                      />
                      {/* precipitate pellet */}
                      {tube.pellet && (
                        <div
                          className="absolute inset-x-1 bottom-0 h-4 rounded-b-full transition-colors duration-500"
                          style={{ backgroundColor: tube.pellet }}
                        />
                      )}
                      {/* dry powder (hidden once a precipitate forms) */}
                      {tube.powder && !tube.pellet && (
                        <div
                          className="absolute inset-x-1 bottom-0 h-3 rounded-b-full transition-colors duration-500"
                          style={{ backgroundColor: tube.powder }}
                        />
                      )}
                      {/* effervescence bubbles */}
                      {tube.bubbles &&
                        [0, 1, 2, 3, 4].map((i) => (
                          <span
                            key={i}
                            className="salt-bubble"
                            style={{
                              left: `${16 + i * 15}%`,
                              bottom: "12%",
                              animationDelay: `${i * 0.3}s`,
                            }}
                          />
                        ))}
                    </div>
                    {/* rim */}
                    <div className="absolute -top-1.5 inset-x-[-3px] h-2.5 rounded-[50%] border-2 border-slate-400/50 bg-slate-950/50" />
                  </div>

                  {suggested && (
                    <div className="mt-5 rounded-xl border border-primary/30 bg-primary/5 px-3 py-2 text-xs text-muted-foreground">
                      <span className="font-semibold text-primary">
                        {t("salt.bench.suggested", { test: t(suggested.labelKey) })}
                      </span>
                    </div>
                  )}

                  <button
                    onClick={resetBench}
                    className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border/60 bg-background/40 px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-card/70"
                  >
                    <RotateCcw className="h-4 w-4" />
                    {t("salt.reset")}
                  </button>
                </section>

                {/* Reagent shelf */}
                <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
                  <div className="flex items-center gap-2">
                    <Droplets className="h-4 w-4 text-cyan-300" />
                    <h2 className="text-sm font-bold">{t("salt.shelf.title")}</h2>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{t("salt.shelf.hint")}</p>

                  <div className="mt-4 space-y-4">
                    {TEST_GROUPS.map((group) => {
                      const GroupIcon = group.icon;
                      return (
                        <div key={group.id}>
                          <div className="mb-2 flex items-center gap-1.5">
                            <GroupIcon className="h-3.5 w-3.5 text-muted-foreground" />
                            <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                              {t(group.titleKey)}
                            </h3>
                          </div>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {TESTS.filter((test) => test.group === group.id).map((test) => {
                              const done = performed.includes(test.id);
                              return (
                                <button
                                  key={test.id}
                                  onClick={() => runTest(test.id)}
                                  disabled={done}
                                  className={cn(
                                    "flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm transition-colors",
                                    done
                                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                                      : "border-border/60 bg-background/40 hover:bg-card/70"
                                  )}
                                >
                                  {done ? (
                                    <>
                                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                                      <span className="min-w-0 flex-1">{t(test.labelKey)}</span>
                                      <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-emerald-400/80">
                                        {t("salt.done")}
                                      </span>
                                    </>
                                  ) : (
                                    <span className="min-w-0 flex-1">{t(test.labelKey)}</span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <p className="mt-4 rounded-xl border border-border/40 bg-background/30 px-3 py-2 text-xs text-muted-foreground">
                    {t("salt.bench.stagesHint")}
                  </p>
                </section>

                {/* Observation log */}
                <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
                  <h2 className="text-sm font-bold">{t("salt.log.title")}</h2>
                  <div className="mt-3 max-h-96 space-y-2 overflow-y-auto pr-1">
                    {log.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-border/40 px-3 py-6 text-center text-xs text-muted-foreground">
                        {t("salt.log.empty")}
                      </p>
                    ) : (
                      log.map((entry, i) => {
                        const isFlame = entry.testId === "flame";
                        const LogIcon = isFlame ? Flame : GROUP_ICON[
                          TESTS.find((test) => test.id === entry.testId)?.group ?? "prelim"
                        ];
                        return (
                          <motion.div
                            key={`${entry.testId}-${i}`}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.25 }}
                            className="flex gap-3 rounded-xl border border-border/40 bg-background/30 p-3"
                          >
                            <span className="font-mono text-xs font-bold text-muted-foreground">
                              {String(i + 1).padStart(2, "0")}
                            </span>
                            <LogIcon className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300/80" />
                            <p className="min-w-0 flex-1 text-sm leading-relaxed">{t(entry.obs)}</p>
                          </motion.div>
                        );
                      })
                    )}
                  </div>

                  <div className="mt-4 border-t border-border/40 pt-4">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                      {t("salt.confirmed.title")}
                    </h3>
                    {confirmed.length === 0 ? (
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        {t("salt.confirmed.empty")}
                      </p>
                    ) : (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {confirmed.map((ion) => {
                          const isAnion = ANION_SET.has(ion);
                          return (
                            <span
                              key={ion}
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold",
                                isAnion
                                  ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                                  : "border-cyan-500/40 bg-cyan-500/10 text-cyan-300"
                              )}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {ION_LABELS[ion]}
                              <span className="font-medium opacity-75">{t("salt.chip.confirmed")}</span>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>
              </div>

              {/* Conclusion */}
              <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
                <h2 className="text-lg font-bold">{t("salt.conclusion.title")}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{t("salt.conclusion.hint")}</p>

                {result !== "correct" && (
                  <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {optionSalts.map((s) => {
                      const isWrongPick = picked === s.id && result === "wrong";
                      return (
                        <button
                          key={s.id}
                          onClick={() => submit(s.id)}
                          className={cn(
                            "flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 font-mono text-sm transition-colors",
                            isWrongPick
                              ? "border-rose-500/60 bg-rose-500/10 text-rose-300"
                              : "border-border/60 bg-background/40 hover:border-primary/50 hover:bg-card/70"
                          )}
                        >
                          <span className="flex items-center gap-2">
                            <span
                              className="h-3 w-3 shrink-0 rounded-full ring-1 ring-white/20"
                              style={{ backgroundColor: POWDER[s.colour] }}
                            />
                            {s.formula}
                          </span>
                          {isWrongPick && <XCircle className="h-4 w-4 text-rose-400" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                {result === null && (
                  <p className="mt-3 text-xs text-muted-foreground">{t("salt.conclusion.placeholder")}</p>
                )}

                {result === "wrong" && salt && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                    className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/5 p-4"
                  >
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-amber-300">{t("salt.conclusion.wrong")}</p>
                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                          {t(salt.explainKey)}
                        </p>
                        <button
                          onClick={() => {
                            setPicked(null);
                            setResult(null);
                          }}
                          className="mt-3 inline-flex min-h-11 items-center rounded-lg border border-border/60 bg-background/40 px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-card/70"
                        >
                          <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                          {t("salt.conclusion.tryAgain")}
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}

                {result === "correct" && salt && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="mt-4 rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-emerald-500/10 to-cyan-500/5 p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-400" />
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-400/80">
                          {t("salt.conclusion.revealTitle")}
                        </p>
                        <p className="font-mono text-2xl font-black">
                          {salt.formula}{" "}
                          <span className="text-base font-bold text-foreground">{t(salt.nameKey)}</span>
                        </p>
                      </div>
                      {xpNote && (
                        <span className="ml-auto shrink-0 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">
                          {xpNote === "earned"
                            ? t("salt.chip.xp", { xp: XP_AMOUNT })
                            : t("salt.conclusion.xpAlready")}
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-bold text-cyan-300">
                        {t("salt.sample.cation")}: {ION_LABELS[salt.cation]}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-300">
                        {t("salt.sample.anion")}: {ION_LABELS[salt.anion]}
                      </span>
                    </div>

                    <div className="mt-3 rounded-xl border border-border/40 bg-background/30 p-3">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                        {t("salt.conclusion.usesLabel")}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed">{t(salt.usesKey)}</p>
                    </div>
                  </motion.div>
                )}
              </section>
            </>
          )}
        </div>
      ) : (
        /* ── Reference tab ── */
        <div className="space-y-4">
          <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-cyan-300" />
              <h2 className="text-lg font-bold">{t("salt.ref.flowTitle")}</h2>
            </div>
            <p className="mt-1.5 text-sm text-muted-foreground">{t("salt.ref.flowIntro")}</p>

            <Accordion type="single" collapsible className="mt-3">
              {REF_GROUPS.map((group) => (
                <AccordionItem key={group.titleKey} value={group.titleKey}>
                  <AccordionTrigger className="text-sm font-bold">
                    {t(group.titleKey)}
                  </AccordionTrigger>
                  <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                    {t(group.bodyKey)}
                    {group.titleKey === "salt.ref.anion.title" && (
                      <ul className="mt-2 space-y-1.5">
                        {ANION_LINES.map((line) => (
                          <li key={line} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400/80" />
                            <span>{t(line)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6">
            <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
              <div className="flex items-center gap-2">
                <FlaskConical className="h-5 w-5 text-violet-300" />
                <h2 className="text-lg font-bold">{t("salt.ref.whyTitle")}</h2>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {t("salt.ref.whyBody")}
              </p>
            </section>

            <section className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 backdrop-blur sm:p-6">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-amber-400" />
                <h2 className="text-lg font-bold">{t("salt.ref.safetyTitle")}</h2>
              </div>
              <ul className="mt-3 space-y-2.5">
                {SAFETY_NOTES.map((note) => {
                  const NoteIcon = note.icon;
                  return (
                    <li
                      key={note.key}
                      className="flex items-start gap-3 rounded-xl border border-border/40 bg-background/30 p-3"
                    >
                      <NoteIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-400/90" />
                      <span className="min-w-0 flex-1 text-sm leading-relaxed text-muted-foreground">
                        {t(note.key)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
