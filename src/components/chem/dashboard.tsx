"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";
import { useGame, levelProgress, type ViewTab } from "@/store/game";
import { LazyView } from "@/components/chem/lazy-view";
import { useI18n } from "@/components/providers/i18n-provider";
import { signOut, useSession } from "next-auth/react";
import {
  Home, LayoutGrid, Atom, Link2, FlaskConical, Gamepad2,
  TrendingUp, GitCompareArrows, Brain, GalleryVerticalEnd, Medal,
  BookOpen, User, Globe, ChevronLeft, ChevronRight,
  Zap, Sparkles, Flame, Trophy, BotMessageSquare, Check,
  TestTube, Shapes, Scale, Timer, Orbit, Radiation, Boxes,
  Droplets, Calculator, ArrowLeftRight, Grid3x3, Target,
  Puzzle, ArrowUpDown, CalendarDays, FileQuestion, Printer,
  NotebookPen, Camera, Mic,
} from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
// Shell components loaded lazily to reduce dashboard chunk size
const Footer = React.lazy(() => import("@/components/chem/footer").then(m => ({ default: m.Footer })));
const ProgressSync = React.lazy(() => import("@/components/chem/progress-sync").then(m => ({ default: m.ProgressSync })));
const InterstitialHost = React.lazy(() => import("@/components/chem/rewarded-ad").then(m => ({ default: m.InterstitialHost })));

const NAV: { id: ViewTab; key: string; icon: typeof Home }[] = [
  { id: "home", key: "nav.home", icon: Home },
  { id: "elements", key: "nav.elements", icon: LayoutGrid },
  { id: "build", key: "nav.build", icon: Atom },
  { id: "electron-config", key: "nav.electronConfig", icon: Atom },
  { id: "shells", key: "nav.shells", icon: Atom },
  { id: "bonding", key: "nav.bonding", icon: Link2 },
  { id: "alchemy", key: "nav.alchemy", icon: FlaskConical },
  { id: "quiz", key: "nav.quiz", icon: Gamepad2 },
  { id: "gallery", key: "nav.gallery", icon: GalleryVerticalEnd },
  { id: "flashcards", key: "nav.flashcards", icon: Brain },
  { id: "trends", key: "nav.trends", icon: TrendingUp },
  { id: "compare", key: "nav.compare", icon: GitCompareArrows },
  { id: "achievements", key: "nav.achievements", icon: Medal },
  { id: "glossary", key: "nav.glossary", icon: BookOpen },
  { id: "ph-scale", key: "nav.phScale", icon: FlaskConical },
  { id: "organic", key: "nav.organic", icon: Atom },
  { id: "electrochem", key: "nav.electrochem", icon: Zap },
  { id: "safety", key: "nav.safety", icon: FlaskConical },
  { id: "gas-laws", key: "nav.gasLaws", icon: Atom },
  { id: "techniques", key: "nav.techniques", icon: FlaskConical },
  { id: "stoichiometry", key: "nav.stoichiometry", icon: Atom },
  { id: "bond-energy", key: "nav.bondEnergy", icon: Link2 },
  { id: "element-quiz", key: "nav.elementQuiz", icon: Gamepad2 },
  { id: "ai-tutor", key: "nav.aiTutor", icon: BotMessageSquare },
  { id: "titration", key: "nav.titration", icon: FlaskConical },
  { id: "salt-analysis", key: "nav.saltAnalysis", icon: TestTube },
  { id: "vsepr", key: "nav.vsepr", icon: Shapes },
  { id: "equilibrium", key: "nav.equilibrium", icon: Scale },
  { id: "kinetics", key: "nav.kinetics", icon: Timer },
  { id: "orbitals", key: "nav.orbitals", icon: Orbit },
  { id: "nuclear", key: "nav.nuclear", icon: Radiation },
  { id: "mole", key: "nav.mole", icon: Boxes },
  { id: "concentration", key: "nav.concentration", icon: Droplets },
  { id: "molar-mass", key: "nav.molarMass", icon: Calculator },
  { id: "redox", key: "nav.redox", icon: ArrowLeftRight },
  { id: "thermo", key: "nav.thermo", icon: Flame },
  { id: "formula-writer", key: "nav.formulaWriter", icon: Grid3x3 },
  { id: "reaction-predictor", key: "nav.reactionPredictor", icon: Target },
  { id: "nomenclature", key: "nav.nomenclature", icon: BookOpen },
  { id: "crossword", key: "nav.crossword", icon: Puzzle },
  { id: "ec-series", key: "nav.ecSeries", icon: ArrowUpDown },
  { id: "speed-math", key: "nav.speedMath", icon: Zap },
  { id: "daily-chemistry", key: "nav.dailyChemistry", icon: CalendarDays },
  { id: "board-questions", key: "nav.boardQuestions", icon: FileQuestion },
  { id: "worksheet", key: "nav.worksheet", icon: Printer },
  { id: "notes", key: "nav.notes", icon: NotebookPen },
  { id: "photo-doubt", key: "nav.photoDoubt", icon: Camera },
  { id: "voice-doubt", key: "nav.voiceDoubt", icon: Mic },
  { id: "profile", key: "nav.profile", icon: User },
];

function navLabelFor(view: ViewTab): string {
  const item = NAV.find((n) => n.id === view);
  return item ? item.key : "nav.home";
}

// View loaders — each returns a Promise that resolves to the component module
const VIEW_LOADERS: Record<string, () => Promise<any>> = {
  home: () => import("@/components/chem/home"),
  elements: () => import("@/components/chem/periodic-table"),
  build: () => import("@/components/chem/build-an-atom"),
  "electron-config": () => import("@/components/chem/electron-config-explorer"),
  shells: () => import("@/components/chem/shell-structure-explorer"),
  bonding: () => import("@/components/chem/bonding-lab"),
  alchemy: () => import("@/components/chem/reaction-arena"),
  quiz: () => import("@/components/chem/quiz-battle"),
  trends: () => import("@/components/chem/periodic-trends"),
  compare: () => import("@/components/chem/element-compare"),
  flashcards: () => import("@/components/chem/flashcards"),
  gallery: () => import("@/components/chem/molecule-gallery"),
  achievements: () => import("@/components/chem/achievements"),
  glossary: () => import("@/components/chem/glossary-view"),
  "ph-scale": () => import("@/components/chem/ph-scale-explorer"),
  organic: () => import("@/components/chem/organic-explorer"),
  electrochem: () => import("@/components/chem/electrochemistry-explorer"),
  safety: () => import("@/components/chem/lab-safety-guide"),
  "gas-laws": () => import("@/components/chem/gas-laws-explorer"),
  techniques: () => import("@/components/chem/lab-techniques-guide"),
  stoichiometry: () => import("@/components/chem/stoichiometry-calculator"),
  "bond-energy": () => import("@/components/chem/bond-energy-explorer"),
  "element-quiz": () => import("@/components/chem/periodic-table-quiz"),
  "ai-tutor": () => import("@/components/chem/ai-doubt-solver"),
  titration: () => import("@/components/chem/titration-simulator"),
  "salt-analysis": () => import("@/components/chem/salt-analysis-lab"),
  vsepr: () => import("@/components/chem/vsepr-predictor"),
  equilibrium: () => import("@/components/chem/equilibrium-simulator"),
  kinetics: () => import("@/components/chem/kinetics-simulator"),
  orbitals: () => import("@/components/chem/orbital-viewer"),
  nuclear: () => import("@/components/chem/nuclear-chemistry"),
  mole: () => import("@/components/chem/mole-concept-calculator"),
  concentration: () => import("@/components/chem/concentration-lab"),
  "molar-mass": () => import("@/components/chem/molar-mass-calculator"),
  redox: () => import("@/components/chem/redox-trainer"),
  thermo: () => import("@/components/chem/thermo-explorer"),
  "formula-writer": () => import("@/components/chem/formula-writing-trainer"),
  "reaction-predictor": () => import("@/components/chem/reaction-predictor"),
  nomenclature: () => import("@/components/chem/nomenclature-trainer"),
  crossword: () => import("@/components/chem/chem-crossword"),
  "ec-series": () => import("@/components/chem/electrochemical-series-game"),
  "speed-math": () => import("@/components/chem/speed-math"),
  "daily-chemistry": () => import("@/components/chem/daily-chemistry"),
  "board-questions": () => import("@/components/chem/board-questions"),
  worksheet: () => import("@/components/chem/worksheet-generator"),
  notes: () => import("@/components/chem/chapter-notes"),
  "photo-doubt": () => import("@/components/chem/photo-doubt-solver"),
  "voice-doubt": () => import("@/components/chem/voice-doubt"),
  profile: () => import("@/components/chem/profile-view"),
};

// Map view ID to the named export in each module
const VIEW_EXPORTS: Record<string, string> = {
  home: "HomeView",
  elements: "PeriodicTable",
  build: "BuildAnAtom",
  "electron-config": "ElectronConfigExplorer",
  shells: "ShellStructureExplorer",
  bonding: "BondingLab",
  alchemy: "ReactionArena",
  quiz: "QuizBattle",
  trends: "PeriodicTrends",
  compare: "ElementCompare",
  flashcards: "Flashcards",
  gallery: "MoleculeGallery",
  achievements: "AchievementsTimeline",
  glossary: "GlossaryView",
  "ph-scale": "PhScaleExplorer",
  organic: "OrganicChemistryExplorer",
  electrochem: "ElectrochemistryExplorer",
  safety: "LabSafetyGuide",
  "gas-laws": "GasLawsExplorer",
  techniques: "LabTechniquesGuide",
  stoichiometry: "StoichiometryCalculator",
  "bond-energy": "BondEnergyExplorer",
  "element-quiz": "PeriodicTableQuiz",
  "ai-tutor": "AiDoubtSolver",
  titration: "TitrationSimulator",
  "salt-analysis": "SaltAnalysisLab",
  vsepr: "VseprPredictor",
  equilibrium: "EquilibriumSimulator",
  kinetics: "KineticsSimulator",
  orbitals: "OrbitalViewer",
  nuclear: "NuclearChemistry",
  mole: "MoleConceptCalculator",
  concentration: "ConcentrationLab",
  "molar-mass": "MolarMassCalculator",
  redox: "RedoxTrainer",
  thermo: "ThermoExplorer",
  "formula-writer": "FormulaWritingTrainer",
  "reaction-predictor": "ReactionPredictor",
  nomenclature: "NomenclatureTrainer",
  crossword: "ChemCrossword",
  "ec-series": "ElectrochemicalSeriesGame",
  "speed-math": "SpeedMath",
  "daily-chemistry": "DailyChemistry",
  "board-questions": "BoardQuestions",
  worksheet: "WorksheetGenerator",
  notes: "ChapterNotes",
  "photo-doubt": "PhotoDoubtSolver",
  "voice-doubt": "VoiceDoubt",
  profile: "ProfileView",
};

function Spinner() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </div>
  );
}

export default function Dashboard() {
  const { activeView, setView, level, xp, atoms, streak, badges } = useGame();
  const { t, locale, setLocale, locales } = useI18n();
  const { data: session } = useSession();
  const { need, pct } = levelProgress(xp, level);
  const localeLabel = locales.find((l) => l.code === locale)?.label ?? "EN";
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const update = () => {
      setCanLeft(el.scrollLeft > 4);
      setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    return () => el.removeEventListener("scroll", update);
  }, []);

  const scrollBy = (dir: 1 | -1) => {
    scrollerRef.current?.scrollBy({ left: dir * 200, behavior: "smooth" });
  };

  const loader = VIEW_LOADERS[activeView];
  const exportName = VIEW_EXPORTS[activeView];

  return (
    <div className="flex min-h-screen flex-col">
      <React.Suspense fallback={null}><ProgressSync /><InterstitialHost /></React.Suspense>

      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary via-emerald-400 to-amber-300 shadow-lg shadow-primary/30">
                <Atom className="h-6 w-6 text-primary-foreground" />
              </div>
              <div className="leading-tight">
                <div className="font-extrabold tracking-tight text-base">Chem<span className="text-primary">Quest</span></div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{t("app.tagline")}</div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <div className="flex items-center gap-2 rounded-full border border-border/60 bg-card/70 px-3 py-1.5 backdrop-blur">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-primary to-emerald-400 text-xs font-bold text-primary-foreground">{level}</div>
                <div className="hidden md:block w-28">
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground"><span>{t("hud.level")} {level}</span><span>{xp}/{need} {t("hud.xp")}</span></div>
                  <Progress value={pct} className="h-1.5" />
                </div>
              </div>
              <div className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card/70 px-3 py-1.5 backdrop-blur"><Zap className="h-4 w-4 text-primary" /><span className="text-sm font-semibold tabular-nums">{xp}</span></div>
              <div className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card/70 px-3 py-1.5 backdrop-blur"><Sparkles className="h-4 w-4 text-amber-400" /><span className="text-sm font-semibold tabular-nums">{atoms}</span></div>
              <div className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card/70 px-3 py-1.5 backdrop-blur"><Flame className="h-4 w-4 text-rose-400" /><span className="text-sm font-semibold tabular-nums">{streak}</span></div>
              <div className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card/70 px-3 py-1.5 backdrop-blur"><Trophy className="h-4 w-4 text-violet-400" /><span className="text-sm font-semibold tabular-nums">{badges.length}</span></div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card/70 px-3 py-1.5 backdrop-blur text-xs font-semibold text-foreground transition-colors hover:bg-secondary/70" aria-label="Change language">
                    <Globe className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="max-w-[5rem] truncate">{localeLabel}</span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="max-h-[320px] overflow-y-auto">
                  <DropdownMenuLabel>{t("nav.language")}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {locales.map((l) => (
                    <DropdownMenuItem key={l.code} onClick={() => setLocale(l.code)} className="flex items-center justify-between gap-6">
                      <span>{l.label}</span>
                      {locale === l.code ? <Check className="h-4 w-4 text-primary" /> : <span className="text-[10px] uppercase text-muted-foreground">{l.code}</span>}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              {session?.user ? (
                <button onClick={() => signOut()} className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card/70 px-3 py-1.5 backdrop-blur text-xs font-medium text-muted-foreground hover:text-foreground">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-primary to-emerald-400 text-[10px] font-bold text-primary-foreground">{session.user.name?.[0] || "?"}</div>
                  <span className="hidden sm:inline">{session.user.name?.split(" ")[0]}</span>
                </button>
              ) : null}
            </div>
          </div>
          <div className="relative flex items-center gap-1">
            <button type="button" onClick={() => scrollBy(-1)} className={cn("z-10 hidden sm:flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border/60 bg-card/80 backdrop-blur transition-all", canLeft ? "opacity-100" : "pointer-events-none opacity-0")}><ChevronLeft className="h-4 w-4" /></button>
            <div className="relative flex-1 overflow-hidden">
              <nav ref={scrollerRef} className="flex items-center gap-1 overflow-x-auto cv-scroll pb-1 scroll-smooth">
                {NAV.map((item) => {
                  const Icon = item.icon;
                  const active = activeView === item.id;
                  return (
                    <button key={item.id} onClick={() => setView(item.id)} aria-label={t(item.key)} aria-current={active ? "page" : undefined} className={cn("flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition-all whitespace-nowrap", active ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25" : "text-muted-foreground hover:text-foreground hover:bg-secondary/70")}>
                      <Icon className="h-4 w-4 shrink-0" /><span className="hidden sm:inline">{t(item.key)}</span>
                    </button>
                  );
                })}
              </nav>
              <div className={cn("pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-background to-transparent transition-opacity", canLeft ? "opacity-100" : "opacity-0")} />
              <div className={cn("pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-background to-transparent transition-opacity", canRight ? "opacity-100" : "opacity-0")} />
            </div>
            <button type="button" onClick={() => scrollBy(1)} className={cn("z-10 hidden sm:flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border/60 bg-card/80 backdrop-blur transition-all", canRight ? "opacity-100" : "pointer-events-none opacity-0")}><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <div key={activeView} className="animate-rise">
          <LazyView
            importFn={loader}
            exportName={exportName}
            viewName={t(navLabelFor(activeView))}
          />
        </div>
      </main>

      <React.Suspense fallback={null}><Footer /></React.Suspense>
    </div>
  );
}
