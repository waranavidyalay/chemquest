"use client";

import {
  Atom,
  Link2,
  FlaskConical,
  Gamepad2,
  LayoutGrid,
  Sparkles,
  Flame,
  Trophy,
  ArrowRight,
  ShieldAlert,
  Zap,
  Brain,
  GalleryVerticalEnd,
  Medal,
  BotMessageSquare,
  TestTube,
  Shapes,
  Scale,
  Timer,
  Orbit,
  Radiation,
  Boxes,
  Droplets,
  Calculator,
  ArrowLeftRight,
  Grid3x3,
  Target,
  BookOpen,
  Puzzle,
  ArrowUpDown,
  CalendarDays,
  FileQuestion,
  Printer,
  NotebookPen,
  Camera,
  Mic,
} from "lucide-react";
import { useGame, BADGES, DAILY_QUESTS, type ViewTab } from "@/store/game";
import { useI18n } from "@/components/providers/i18n-provider";
import { RewardedAdButton } from "@/components/chem/rewarded-ad";
import { getElementOfDay, getQuoteOfDay } from "@/lib/chem/daily";
import { getElementName } from "@/lib/chem/element-i18n";
import { CATEGORY_DOT, CATEGORY_LABELS } from "@/lib/chem/elements";
import { levelProgress } from "@/store/game";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const MODULES: {
  id: ViewTab;
  titleKey: string;
  descKey: string;
  icon: typeof Atom;
  tone: string;
}[] = [
  {
    id: "elements",
    titleKey: "module.elements.title",
    descKey: "module.elements.desc",
    icon: LayoutGrid,
    tone: "from-emerald-500/20 to-teal-500/10 text-emerald-300",
  },
  {
    id: "build",
    titleKey: "module.build.title",
    descKey: "module.build.desc",
    icon: Atom,
    tone: "from-sky-500/20 to-cyan-500/10 text-sky-300",
  },
  {
    id: "bonding",
    titleKey: "module.bonding.title",
    descKey: "module.bonding.desc",
    icon: Link2,
    tone: "from-violet-500/20 to-fuchsia-500/10 text-violet-300",
  },
  {
    id: "alchemy",
    titleKey: "module.alchemy.title",
    descKey: "module.alchemy.desc",
    icon: FlaskConical,
    tone: "from-amber-500/20 to-orange-500/10 text-amber-300",
  },
  {
    id: "quiz",
    titleKey: "module.quiz.title",
    descKey: "module.quiz.desc",
    icon: Gamepad2,
    tone: "from-rose-500/20 to-pink-500/10 text-rose-300",
  },
  {
    id: "trends",
    titleKey: "module.trends.title",
    descKey: "module.trends.desc",
    icon: Zap,
    tone: "from-cyan-500/20 to-teal-500/10 text-cyan-300",
  },
  {
    id: "profile",
    titleKey: "module.profile.title",
    descKey: "module.profile.desc",
    icon: Trophy,
    tone: "from-amber-500/20 to-yellow-500/10 text-amber-300",
  },
  {
    id: "gallery",
    titleKey: "module.gallery.title",
    descKey: "module.gallery.desc",
    icon: GalleryVerticalEnd,
    tone: "from-teal-500/20 to-emerald-500/10 text-teal-300",
  },
  {
    id: "flashcards",
    titleKey: "module.flashcards.title",
    descKey: "module.flashcards.desc",
    icon: Brain,
    tone: "from-violet-500/20 to-fuchsia-500/10 text-violet-300",
  },
  {
    id: "achievements",
    titleKey: "module.achievements.title",
    descKey: "module.achievements.desc",
    icon: Medal,
    tone: "from-amber-500/20 to-orange-500/10 text-amber-300",
  },
  {
    id: "ai-tutor",
    titleKey: "module.aiTutor.title",
    descKey: "module.aiTutor.desc",
    icon: BotMessageSquare,
    tone: "from-violet-500/20 to-indigo-500/10 text-violet-300",
  },
  {
    id: "titration",
    titleKey: "module.titration.title",
    descKey: "module.titration.desc",
    icon: FlaskConical,
    tone: "from-emerald-500/20 to-cyan-500/10 text-emerald-300",
  },
  {
    id: "salt-analysis",
    titleKey: "module.salt-analysis.title",
    descKey: "module.salt-analysis.desc",
    icon: TestTube,
    tone: "from-amber-500/20 to-orange-500/10 text-amber-300",
  },
  {
    id: "vsepr",
    titleKey: "module.vsepr.title",
    descKey: "module.vsepr.desc",
    icon: Shapes,
    tone: "from-sky-500/20 to-blue-500/10 text-sky-300",
  },
  {
    id: "equilibrium",
    titleKey: "module.equilibrium.title",
    descKey: "module.equilibrium.desc",
    icon: Scale,
    tone: "from-teal-500/20 to-emerald-500/10 text-teal-300",
  },
  {
    id: "kinetics",
    titleKey: "module.kinetics.title",
    descKey: "module.kinetics.desc",
    icon: Timer,
    tone: "from-rose-500/20 to-orange-500/10 text-rose-300",
  },
  {
    id: "orbitals",
    titleKey: "module.orbitals.title",
    descKey: "module.orbitals.desc",
    icon: Orbit,
    tone: "from-violet-500/20 to-cyan-500/10 text-violet-300",
  },
  {
    id: "nuclear",
    titleKey: "module.nuclear.title",
    descKey: "module.nuclear.desc",
    icon: Radiation,
    tone: "from-yellow-500/20 to-lime-500/10 text-yellow-300",
  },
  {
    id: "mole",
    titleKey: "module.mole.title",
    descKey: "module.mole.desc",
    icon: Boxes,
    tone: "from-emerald-500/20 to-teal-500/10 text-emerald-300",
  },
  {
    id: "concentration",
    titleKey: "module.concentration.title",
    descKey: "module.concentration.desc",
    icon: Droplets,
    tone: "from-cyan-500/20 to-sky-500/10 text-cyan-300",
  },
  {
    id: "molar-mass",
    titleKey: "module.molar-mass.title",
    descKey: "module.molar-mass.desc",
    icon: Calculator,
    tone: "from-amber-500/20 to-yellow-500/10 text-amber-300",
  },
  {
    id: "redox",
    titleKey: "module.redox.title",
    descKey: "module.redox.desc",
    icon: ArrowLeftRight,
    tone: "from-orange-500/20 to-red-500/10 text-orange-300",
  },
  {
    id: "thermo",
    titleKey: "module.thermo.title",
    descKey: "module.thermo.desc",
    icon: Flame,
    tone: "from-red-500/20 to-orange-500/10 text-red-300",
  },
  {
    id: "formula-writer",
    titleKey: "module.formula-writer.title",
    descKey: "module.formula-writer.desc",
    icon: Grid3x3,
    tone: "from-lime-500/20 to-emerald-500/10 text-lime-300",
  },
  {
    id: "reaction-predictor",
    titleKey: "module.reaction-predictor.title",
    descKey: "module.reaction-predictor.desc",
    icon: Target,
    tone: "from-pink-500/20 to-rose-500/10 text-pink-300",
  },
  {
    id: "nomenclature",
    titleKey: "module.nomenclature.title",
    descKey: "module.nomenclature.desc",
    icon: BookOpen,
    tone: "from-indigo-500/20 to-violet-500/10 text-indigo-300",
  },
  {
    id: "crossword",
    titleKey: "module.crossword.title",
    descKey: "module.crossword.desc",
    icon: Puzzle,
    tone: "from-teal-500/20 to-cyan-500/10 text-teal-300",
  },
  {
    id: "ec-series",
    titleKey: "module.ec-series.title",
    descKey: "module.ec-series.desc",
    icon: ArrowUpDown,
    tone: "from-sky-500/20 to-cyan-500/10 text-sky-300",
  },
  {
    id: "speed-math",
    titleKey: "module.speed-math.title",
    descKey: "module.speed-math.desc",
    icon: Zap,
    tone: "from-yellow-500/20 to-amber-500/10 text-yellow-300",
  },
  {
    id: "daily-chemistry",
    titleKey: "module.daily-chemistry.title",
    descKey: "module.daily-chemistry.desc",
    icon: CalendarDays,
    tone: "from-orange-500/20 to-amber-500/10 text-orange-300",
  },
  {
    id: "board-questions",
    titleKey: "module.board-questions.title",
    descKey: "module.board-questions.desc",
    icon: FileQuestion,
    tone: "from-violet-500/20 to-purple-500/10 text-violet-300",
  },
  {
    id: "worksheet",
    titleKey: "module.worksheet.title",
    descKey: "module.worksheet.desc",
    icon: Printer,
    tone: "from-slate-400/20 to-zinc-400/10 text-slate-300",
  },
  {
    id: "notes",
    titleKey: "module.notes.title",
    descKey: "module.notes.desc",
    icon: NotebookPen,
    tone: "from-emerald-500/20 to-lime-500/10 text-emerald-300",
  },
  {
    id: "photo-doubt",
    titleKey: "module.photo-doubt.title",
    descKey: "module.photo-doubt.desc",
    icon: Camera,
    tone: "from-cyan-500/20 to-teal-500/10 text-cyan-300",
  },
  {
    id: "voice-doubt",
    titleKey: "module.voice-doubt.title",
    descKey: "module.voice-doubt.desc",
    icon: Mic,
    tone: "from-rose-500/20 to-fuchsia-500/10 text-rose-300",
  },
];

export function HomeView() {
  const { setView, quests, badges, streak, level, unlockedElements } = useGame();
  const { t } = useI18n();
  const collectedBadges = new Set(badges);

  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 p-6 sm:p-10">
        <div className="pointer-events-none absolute inset-0 opacity-40">
          <div className="absolute -top-20 -left-20 h-72 w-72 rounded-full bg-primary/30 blur-3xl" />
          <div className="absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-amber-400/20 blur-3xl" />
          <div className="absolute top-1/3 left-1/2 h-60 w-60 rounded-full bg-violet-500/20 blur-3xl" />
        </div>
        {/* Animated orbiting electrons decoration */}
        <div className="pointer-events-none absolute right-4 top-1/2 hidden -translate-y-1/2 lg:block">
          <OrbitingElectrons />
        </div>
        <div className="relative z-10 max-w-3xl">
          <div
          >
            <Badge variant="outline" className="mb-4 gap-1.5 border-primary/40 bg-primary/10 text-primary">
              <Sparkles className="h-3 w-3" /> {t("home.badge")}
            </Badge>
            <h1 className="text-4xl font-black leading-tight tracking-tight sm:text-5xl md:text-6xl">
              {t("home.title1")} <span className="shimmer-text">{t("home.title2")}</span>
              <br />
              {t("home.title3")}
            </h1>
            <p className="mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
              {t("home.lead")}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button size="lg" onClick={() => setView("elements")} className="group">
                <Atom className="mr-2 h-4 w-4" /> {t("home.cta.explore")}
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
              <Button size="lg" variant="outline" onClick={() => setView("quiz")}>
                <Gamepad2 className="mr-2 h-4 w-4" /> {t("home.cta.quiz")}
              </Button>
              <RewardedAdButton reward={20} />
            </div>
          </div>
        </div>

        {/* Floating stats */}
        <div className="relative z-10 mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:mt-10">
          <HeroStat icon={Atom} label={t("home.elementsUnlocked")} value={`${unlockedElements.length}/118`} />
          <HeroStat icon={Zap} label={t("common.level")} value={`${level}`} />
          <HeroStat icon={Flame} label={t("hud.streak")} value={`${streak}`} />
          <HeroStat icon={Trophy} label={t("hud.badges")} value={`${badges.length}/${BADGES.length}`} />
        </div>
      </section>

      {/* Storyline */}
      <section className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-300">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold">{t("home.quest.title")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("home.quest.body")}
            </p>
          </div>
        </div>
      </section>

      {/* Element of the Day + Quote of the Day */}
      <section className="grid gap-5 lg:grid-cols-2">
        <ElementOfDay />
        <QuoteOfDay />
      </section>

      {/* Module cards */}
      <section>
        <h2 className="mb-4 text-xl font-bold">{t("home.missions")}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m, i) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                onClick={() => setView(m.id)}
                className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card/60 p-5 text-left transition-colors hover:border-primary/50"
              >
                <div
                  className={cn(
                    "mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br",
                    m.tone
                  )}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="font-bold">{t(m.titleKey)}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{t(m.descKey)}</p>
                <div className="mt-3 flex items-center text-sm font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                  {t("home.enter")} <ArrowRight className="ml-1 h-3.5 w-3.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Daily quests + badges */}
      <section className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-border/60 bg-card/50 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-bold">
              <Flame className="h-5 w-5 text-amber-400" /> {t("home.dailyQuests")}
            </h3>
            <span className="text-xs text-muted-foreground">{t("home.resetsDaily")}</span>
          </div>
          <div className="space-y-3">
            {quests.map((q) => (
              <div key={q.id} className="rounded-lg border border-border/50 bg-background/40 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{q.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {q.progress}/{q.goal}
                  </span>
                </div>
                <Progress value={(q.progress / q.goal) * 100} className="mt-2 h-1.5" />
                <div className="mt-1.5 flex items-center gap-2 text-[11px]">
                  <span className="flex items-center gap-1 text-primary">
                    <Zap className="h-3 w-3" /> +{q.reward.xp} XP
                  </span>
                  <span className="flex items-center gap-1 text-amber-400">
                    <Sparkles className="h-3 w-3" /> +{q.reward.atoms} Atoms
                  </span>
                  {q.done && <Badge className="ml-auto text-[10px]">{t("home.done")}</Badge>}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border/60 bg-card/50 p-5">
          <h3 className="mb-4 flex items-center gap-2 font-bold">
            <Trophy className="h-5 w-5 text-violet-400" /> {t("home.badgeCollection")}
          </h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {BADGES.map((b) => {
              const earned = collectedBadges.has(b.id);
              return (
                <div
                  key={b.id}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center transition-colors",
                    earned
                      ? "border-amber-400/40 bg-amber-400/10"
                      : "border-border/40 bg-background/30 opacity-50"
                  )}
                  title={b.description}
                >
                  <div
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-full",
                      earned ? "bg-amber-400/20 text-amber-300" : "bg-muted text-muted-foreground"
                    )}
                  >
                    {earned ? <Trophy className="h-4 w-4" /> : "?"}
                  </div>
                  <span className="text-[10px] font-medium leading-tight">{b.name}</span>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            {badges.length} {t("home.badgesEarned", { n: BADGES.length })}
          </p>
        </div>
      </section>
    </div>
  );
}

function HeroStat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Atom;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-3 backdrop-blur">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon className="h-4 w-4 text-primary" />
        <span className="text-[11px]">{label}</span>
      </div>
      <div className="mt-1 text-xl font-bold tabular-nums">{value}</div>
    </div>
  );
}

function ElementOfDay() {
  const { setView } = useGame();
  const { t, locale } = useI18n();
  const el = getElementOfDay();
  const name = getElementName(el.z, locale);
  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-border/60 bg-card/60 p-5"
    >
      <div
        className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-20 blur-2xl"
        style={{ backgroundColor: el.color }}
      />
      <div className="relative z-10">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">
            <Sparkles className="h-4 w-4 text-amber-400" /> {t("home.elementOfDay")}
          </h3>
          <span className={`h-2.5 w-2.5 rounded-full ${CATEGORY_DOT[el.category]}`} />
        </div>
        <div className="flex items-center gap-4">
          <div
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl text-2xl font-black"
            style={{
              backgroundColor: `${el.color}22`,
              color: el.color === "#ffffff" || el.color === "#fff" ? "#e5e7eb" : el.color,
              border: `1px solid ${el.color}55`,
            }}
          >
            {el.symbol}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-lg font-bold leading-tight">{name}</div>
            <div className="text-xs text-muted-foreground">
              #{el.z} · {CATEGORY_LABELS[el.category]} · {el.mass} u
            </div>
            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground/80">{el.summary}</p>
          </div>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="mt-4 w-full"
          onClick={() => setView("elements")}
        >
          {t("home.viewElement")} <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

function QuoteOfDay() {
  const { t } = useI18n();
  const quote = getQuoteOfDay();
  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-violet-500/30 bg-gradient-to-br from-violet-500/10 to-fuchsia-500/5 p-5"
    >
      <div className="pointer-events-none absolute -bottom-8 -right-8 h-32 w-32 rounded-full bg-violet-500/20 blur-2xl" />
      <div className="relative z-10 flex h-full flex-col">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">
          <FlaskConical className="h-4 w-4 text-violet-400" /> {t("home.quoteOfDay")}
        </h3>
        <blockquote className="flex-1">
          <p className="font-serif text-base italic leading-relaxed text-foreground/90">
            “{quote.text}”
          </p>
          <footer className="mt-3 text-xs font-medium text-violet-300">— {quote.author}</footer>
        </blockquote>
      </div>
    </div>
  );
}

function OrbitingElectrons() {
  // A decorative animated atom (nucleus + 3 orbiting electron rings)
  // Pure CSS animation — lightweight, no canvas.
  const rings = [
    { size: 220, duration: "8s", tilt: "rotate(0deg)" },
    { size: 160, duration: "6s", tilt: "rotate(60deg)" },
    { size: 100, duration: "4s", tilt: "rotate(-50deg)" },
  ];
  return (
    <div className="relative h-[260px] w-[260px] opacity-60">
      {/* Nucleus glow */}
      <div className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-primary to-amber-300 blur-md" />
      <div className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary" />
      {/* Orbit rings + electrons */}
      {rings.map((r, i) => (
        <div
          key={i}
          className="absolute left-1/2 top-1/2 rounded-full border border-primary/20"
          style={{
            width: r.size,
            height: r.size,
            transform: `translate(-50%, -50%) ${r.tilt}`,
          }}
        >
          <div
            className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-amber-300 shadow-[0_0_8px_2px_rgba(251,191,36,0.6)]"
            style={{
              animation: `orbit-spin ${r.duration} linear infinite`,
              transformOrigin: `0px ${r.size / 2}px`,
            }}
          />
        </div>
      ))}
      <style jsx>{`
        @keyframes orbit-spin {
          from { transform: rotate(0deg) translateX(0); }
          to { transform: rotate(360deg) translateX(0); }
        }
      `}</style>
    </div>
  );
}
