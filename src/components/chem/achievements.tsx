"use client";

import {
  Trophy,
  Flame,
  Sparkles,
  Atom,
  Link2,
  FlaskConical,
  Swords,
  Crown,
  Compass,
  CheckCircle2,
  Lock,
  TrendingUp,
} from "lucide-react";
import { useGame, BADGES, levelProgress } from "@/store/game";
import { useI18n } from "@/components/providers/i18n-provider";
import { Card } from "@/components/ui/card";
import { Badge as UiBadge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const BADGE_ICONS: Record<string, typeof Trophy> = {
  "first-element": Sparkles,
  "octet-master": Atom,
  "bond-forger": Link2,
  "reaction-wizard": FlaskConical,
  "period-explorer": Compass,
  "streak-7": Flame,
  "quiz-duelist": Swords,
  alchemist: Crown,
};

export function AchievementsTimeline() {
  const {
    badges,
    level,
    xp,
    atoms,
    streak,
    elementsDiscovered,
    atomsBuilt,
    moleculesForged,
    reactionsBalanced,
    quizWins,
    unlockedElements,
  } = useGame();
  const { t } = useI18n();
  const earned = new Set(badges);
  const { need, pct } = levelProgress(xp, level);

  const milestones = [
    { label: "Elements unlocked", value: unlockedElements.length, goal: 118, icon: Sparkles, tone: "text-emerald-400" },
    { label: "Atoms built", value: atomsBuilt, goal: 40, icon: Atom, tone: "text-sky-400" },
    { label: "Molecules forged", value: moleculesForged, goal: 101, icon: Link2, tone: "text-violet-400" },
    { label: "Reactions balanced", value: reactionsBalanced, goal: 100, icon: FlaskConical, tone: "text-amber-400" },
    { label: "Quiz wins", value: quizWins, goal: 20, icon: Swords, tone: "text-rose-400" },
    { label: "Day streak", value: streak, goal: 30, icon: Flame, tone: "text-orange-400" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/20 to-primary/20 ring-1 ring-amber-400/40">
          <Trophy className="h-6 w-6 text-amber-300" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Achievements</h1>
          <p className="text-sm text-muted-foreground">
            {badges.length} of {BADGES.length} badges earned · Level {level} alchemist
          </p>
        </div>
      </div>

      {/* Level progress hero */}
      <Card className="overflow-hidden border-border/60 bg-card/60 p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-primary to-emerald-400 text-lg font-black text-primary-foreground">
              {level}
            </div>
            <div>
              <div className="text-sm font-semibold">Level {level}</div>
              <div className="text-xs text-muted-foreground">{xp} / {need} XP to next level</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1">
            <Sparkles className="h-4 w-4 text-amber-400" />
            <span className="text-sm font-bold tabular-nums">{atoms}</span>
            <span className="text-xs text-muted-foreground">Atoms</span>
          </div>
        </div>
        <Progress value={pct} className="mt-4 h-2" />
      </Card>

      {/* Badges timeline */}
      <div>
        <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
          <Trophy className="h-5 w-5 text-violet-400" /> Badge Collection
        </h2>
        <div className="space-y-3">
          {BADGES.map((b, i) => {
            const isEarned = earned.has(b.id);
            const Icon = BADGE_ICONS[b.id] ?? Trophy;
            return (
              <div
                key={b.id}
              >
                <Card
                  className={cn(
                    "flex items-center gap-4 border p-4 transition-colors",
                    isEarned
                      ? "border-amber-400/40 bg-amber-400/5"
                      : "border-border/40 bg-background/30"
                  )}
                >
                  {/* Timeline connector dot */}
                  <div className="relative flex flex-col items-center">
                    <div
                      className={cn(
                        "flex h-11 w-11 items-center justify-center rounded-full",
                        isEarned
                          ? "bg-gradient-to-br from-amber-400/30 to-amber-500/10 text-amber-300 ring-2 ring-amber-400/40"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {isEarned ? <Icon className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
                    </div>
                    {i < BADGES.length - 1 && (
                      <div className={cn("mt-1 h-6 w-0.5", isEarned ? "bg-amber-400/30" : "bg-border/40")} />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className={cn("font-semibold", isEarned ? "text-foreground" : "text-muted-foreground")}>
                        {b.name}
                      </span>
                      {isEarned && (
                        <UiBadge className="gap-1 bg-amber-400/15 text-amber-300 hover:bg-amber-400/15">
                          <CheckCircle2 className="h-3 w-3" /> Earned
                        </UiBadge>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{b.description}</p>
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
      </div>

      {/* Stats milestones */}
      <div>
        <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
          <TrendingUp className="h-5 w-5 text-emerald-400" /> Progress Milestones
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {milestones.map((m, i) => {
            const Icon = m.icon;
            const pctM = Math.min(100, Math.round((m.value / m.goal) * 100));
            const done = m.value >= m.goal;
            return (
              <div
                key={m.label}
              >
                <Card className="border-border/60 bg-card/60 p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon className={cn("h-4 w-4", m.tone)} />
                      <span className="text-xs font-medium text-muted-foreground">{m.label}</span>
                    </div>
                    {done && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                  </div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-2xl font-bold tabular-nums">{m.value}</span>
                    <span className="text-xs text-muted-foreground">/ {m.goal}</span>
                  </div>
                  <Progress value={pctM} className="mt-2 h-1.5" />
                </Card>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
