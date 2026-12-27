import { create } from "zustand";
import { persist } from "zustand/middleware";

export type BadgeId =
  | "first-element"
  | "octet-master"
  | "bond-forger"
  | "reaction-wizard"
  | "period-explorer"
  | "streak-7"
  | "quiz-duelist"
  | "alchemist";

export interface Badge {
  id: BadgeId;
  name: string;
  description: string;
  icon: string;
}

export const BADGES: Badge[] = [
  { id: "first-element", name: "Spark of Life", description: "Unlock your first element.", icon: "sparkles" },
  { id: "octet-master", name: "Octet Master", description: "Build a stable atom with a full outer shell.", icon: "atom" },
  { id: "bond-forger", name: "Bond Forger", description: "Create your first molecule in the Bonding Lab.", icon: "link" },
  { id: "reaction-wizard", name: "Reaction Wizard", description: "Balance 5 chemical equations.", icon: "flask-conical" },
  { id: "period-explorer", name: "Period Explorer", description: "Unlock every element in a full period.", icon: "compass" },
  { id: "streak-7", name: "Catalyst", description: "Maintain a 7-day learning streak.", icon: "flame" },
  { id: "quiz-duelist", name: "Quiz Duelist", description: "Win a quiz battle against the AI.", icon: "swords" },
  { id: "alchemist", name: "Grand Alchemist", description: "Reach level 10.", icon: "crown" },
];

export interface Quest {
  id: string;
  title: string;
  goal: number;
  progress: number;
  reward: { xp: number; atoms: number };
  done: boolean;
}

export const DAILY_QUESTS: Omit<Quest, "progress" | "done">[] = [
  { id: "q-explore", title: "Discover 3 new elements", goal: 3, reward: { xp: 60, atoms: 30 } },
  { id: "q-build", title: "Build 2 stable atoms", goal: 2, reward: { xp: 80, atoms: 40 } },
  { id: "q-bonds", title: "Forge 2 molecules", goal: 2, reward: { xp: 90, atoms: 45 } },
  { id: "q-balance", title: "Balance 3 reactions", goal: 3, reward: { xp: 120, atoms: 60 } },
];

export type ViewTab =
  | "home"
  | "elements"
  | "build"
  | "bonding"
  | "alchemy"
  | "quiz"
  | "profile"
  | "trends"
  | "compare"
  | "flashcards"
  | "gallery"
  | "achievements"
  | "glossary"
  | "electron-config"
  | "shells"
  | "ph-scale"
  | "organic"
  | "electrochem"
  | "safety"
  | "gas-laws"
  | "techniques"
  | "stoichiometry"
  | "bond-energy"
  | "element-quiz"
  | "ai-tutor"
  | "titration"
  | "salt-analysis"
  | "vsepr"
  | "equilibrium"
  | "kinetics"
  | "orbitals"
  | "nuclear"
  | "mole"
  | "concentration"
  | "molar-mass"
  | "redox"
  | "thermo"
  | "formula-writer"
  | "reaction-predictor"
  | "nomenclature"
  | "crossword"
  | "ec-series"
  | "speed-math"
  | "daily-chemistry"
  | "board-questions"
  | "worksheet"
  | "notes"
  | "photo-doubt"
  | "voice-doubt";

interface GameState {
  xp: number;
  level: number;
  atoms: number;
  unlockedElements: number[];
  badges: BadgeId[];
  streak: number;
  lastVisit: string | null;
  elementsDiscovered: number;
  atomsBuilt: number;
  moleculesForged: number;
  reactionsBalanced: number;
  quizWins: number;
  quests: Quest[];
  activeView: ViewTab;
  userId: string | null;
  setView: (v: ViewTab) => void;
  addXp: (amount: number) => void;
  spendAtoms: (amount: number) => boolean;
  grantAtoms: (amount: number) => void;
  unlockElement: (z: number) => void;
  awardBadge: (b: BadgeId) => void;
  recordDiscovery: () => void;
  recordAtomBuilt: () => void;
  recordMoleculeForged: () => void;
  recordReactionBalanced: () => void;
  recordQuizWin: () => void;
  resetProgress: () => void;
  setUserId: (id: string | null) => void;
  hydrate: (data: SavePayload) => void;
  getSavePayload: () => SavePayload;
}

export interface SavePayload {
  level: number;
  xp: number;
  atoms: number;
  streak: number;
  unlockedElements: number[];
  badges: BadgeId[];
  quests: Quest[];
  counters: {
    elementsDiscovered: number;
    atomsBuilt: number;
    moleculesForged: number;
    reactionsBalanced: number;
    quizWins: number;
  };
  lastVisit: string | null;
}

const xpForLevel = (level: number) => 100 + (level - 1) * 60;

function bumpLevel(state: GameState): Partial<GameState> {
  let { xp, level, atoms } = state;
  let leveled = false;
  while (xp >= xpForLevel(level)) {
    xp -= xpForLevel(level);
    level += 1;
    atoms += 50;
    leveled = true;
  }
  const patch: Partial<GameState> = { xp, level, atoms };
  if (leveled && level >= 10 && !state.badges.includes("alchemist")) {
    patch.badges = [...state.badges, "alchemist"];
  }
  return patch;
}

function touchStreak(state: GameState): Partial<GameState> {
  const today = new Date().toISOString().slice(0, 10);
  if (state.lastVisit === today) return {};
  let streak = 1;
  if (state.lastVisit) {
    const last = new Date(state.lastVisit + "T00:00:00");
    const diff = Math.round((Date.now() - last.getTime()) / 86400000);
    if (diff === 1) streak = state.streak + 1;
    else if (diff === 0) streak = state.streak;
    else streak = 1;
  }
  const patch: Partial<GameState> = { lastVisit: today, streak };
  if (streak >= 7 && !state.badges.includes("streak-7")) {
    patch.badges = [...state.badges, "streak-7"];
  }
  return patch;
}

const initialQuests = (): Quest[] =>
  DAILY_QUESTS.map((q) => ({ ...q, progress: 0, done: false }));

const freshState = () => ({
  xp: 0,
  level: 1,
  atoms: 50,
  unlockedElements: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as number[],
  badges: [] as BadgeId[],
  streak: 1,
  lastVisit: new Date().toISOString().slice(0, 10),
  elementsDiscovered: 0,
  atomsBuilt: 0,
  moleculesForged: 0,
  reactionsBalanced: 0,
  quizWins: 0,
  quests: initialQuests(),
  activeView: "home" as ViewTab,
  userId: null as string | null,
});

function progressQuest(quests: Quest[], id: string, by = 1): Quest[] {
  return quests.map((q) => {
    if (q.id !== id || q.done) return q;
    const progress = Math.min(q.goal, q.progress + by);
    return { ...q, progress, done: progress >= q.goal };
  });
}

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      ...freshState(),
      setView: (v) => set({ activeView: v }),
      addXp: (amount) =>
        set((s) => {
          const streakPatch = touchStreak(s);
          const next = { ...s, ...streakPatch, xp: s.xp + amount };
          const levelPatch = bumpLevel(next);
          return { ...streakPatch, ...levelPatch };
        }),
      grantAtoms: (amount) => set((s) => ({ atoms: s.atoms + amount })),
      spendAtoms: (amount) => {
        if (get().atoms < amount) return false;
        set((s) => ({ atoms: s.atoms - amount }));
        return true;
      },
      unlockElement: (z) =>
        set((s) => {
          if (s.unlockedElements.includes(z)) return {};
          const unlockedElements = [...s.unlockedElements, z];
          let badges = s.badges;
          if (!badges.includes("first-element")) {
            badges = [...badges, "first-element"];
          }
          const periodComplete = (period: number, zs: number[]) => {
            const ranges: Record<number, [number, number]> = {
              1: [1, 2],
              2: [3, 10],
              3: [11, 18],
              4: [19, 36],
              5: [37, 54],
              6: [55, 86],
              7: [87, 118],
            };
            const [a, b] = ranges[period];
            for (let i = a; i <= b; i++) if (!zs.includes(i)) return false;
            return true;
          };
          for (let p = 1; p <= 7; p++) {
            if (periodComplete(p, unlockedElements) && !badges.includes("period-explorer")) {
              badges = [...badges, "period-explorer"];
              break;
            }
          }
          return { unlockedElements, badges, atoms: s.atoms + 5 };
        }),
      awardBadge: (b) =>
        set((s) => (s.badges.includes(b) ? {} : { badges: [...s.badges, b], atoms: s.atoms + 25 })),
      recordDiscovery: () =>
        set((s) => ({
          elementsDiscovered: s.elementsDiscovered + 1,
          quests: progressQuest(s.quests, "q-explore"),
        })),
      recordAtomBuilt: () =>
        set((s) => {
          const quests = progressQuest(s.quests, "q-build");
          const badges: BadgeId[] = s.badges.includes("octet-master") ? s.badges : [...s.badges, "octet-master" as BadgeId];
          return { atomsBuilt: s.atomsBuilt + 1, quests, badges };
        }),
      recordMoleculeForged: () =>
        set((s) => {
          const quests = progressQuest(s.quests, "q-bonds");
          const badges: BadgeId[] = s.badges.includes("bond-forger") ? s.badges : [...s.badges, "bond-forger" as BadgeId];
          return { moleculesForged: s.moleculesForged + 1, quests, badges };
        }),
      recordReactionBalanced: () =>
        set((s) => {
          const quests = progressQuest(s.quests, "q-balance");
          const badges: BadgeId[] =
            s.reactionsBalanced + 1 >= 5 && !s.badges.includes("reaction-wizard")
              ? [...s.badges, "reaction-wizard" as BadgeId]
              : s.badges;
          return { reactionsBalanced: s.reactionsBalanced + 1, quests, badges };
        }),
      recordQuizWin: () =>
        set((s) => {
          const badges: BadgeId[] = s.badges.includes("quiz-duelist") ? s.badges : [...s.badges, "quiz-duelist" as BadgeId];
          return { quizWins: s.quizWins + 1, badges };
        }),
      resetProgress: () => set((s) => ({ ...freshState(), userId: s.userId })),
      setUserId: (id) => set({ userId: id }),
      hydrate: (data) =>
        set((s) => ({
          level: data.level ?? s.level,
          xp: data.xp ?? s.xp,
          atoms: data.atoms ?? s.atoms,
          streak: data.streak ?? s.streak,
          unlockedElements: data.unlockedElements ?? s.unlockedElements,
          badges: data.badges ?? s.badges,
          quests: data.quests ?? s.quests,
          lastVisit: data.lastVisit ?? s.lastVisit,
          elementsDiscovered: data.counters?.elementsDiscovered ?? s.elementsDiscovered,
          atomsBuilt: data.counters?.atomsBuilt ?? s.atomsBuilt,
          moleculesForged: data.counters?.moleculesForged ?? s.moleculesForged,
          reactionsBalanced: data.counters?.reactionsBalanced ?? s.reactionsBalanced,
          quizWins: data.counters?.quizWins ?? s.quizWins,
        })),
      getSavePayload: () => {
        const s = get();
        return {
          level: s.level,
          xp: s.xp,
          atoms: s.atoms,
          streak: s.streak,
          unlockedElements: s.unlockedElements,
          badges: s.badges,
          quests: s.quests,
          counters: {
            elementsDiscovered: s.elementsDiscovered,
            atomsBuilt: s.atomsBuilt,
            moleculesForged: s.moleculesForged,
            reactionsBalanced: s.reactionsBalanced,
            quizWins: s.quizWins,
          },
          lastVisit: s.lastVisit,
        };
      },
    }),
    {
      name: "chemquest-save",
      partialize: (s) => ({
        xp: s.xp,
        level: s.level,
        atoms: s.atoms,
        unlockedElements: s.unlockedElements,
        badges: s.badges,
        streak: s.streak,
        lastVisit: s.lastVisit,
        elementsDiscovered: s.elementsDiscovered,
        atomsBuilt: s.atomsBuilt,
        moleculesForged: s.moleculesForged,
        reactionsBalanced: s.reactionsBalanced,
        quizWins: s.quizWins,
        quests: s.quests,
        userId: s.userId,
      }),
    }
  )
);

export const levelProgress = (xp: number, level: number) => {
  const need = xpForLevel(level);
  return { need, pct: Math.min(100, Math.round((xp / need) * 100)) };
};
