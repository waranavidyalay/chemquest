"use client";

import { useEffect, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import {
  Atom,
  Link2,
  FlaskConical,
  Swords,
  Sparkles,
  Trophy,
  Flame,
  Zap,
  Crown,
  Globe,
  RotateCcw,
  LogOut,
  ShieldAlert,
  Medal,
  Lock,
  type LucideIcon,
} from "lucide-react";
import { useGame, BADGES, levelProgress } from "@/store/game";
import { useI18n } from "@/components/providers/i18n-provider";
import { Card } from "@/components/ui/card";
import { Badge as UiBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface BoardEntry {
  rank: number;
  name: string;
  level: number;
  xp: number;
  atoms: number;
  streak: number;
  you: boolean;
}

interface StatCardDef {
  label: string;
  value: number;
  icon: LucideIcon;
  tone: string;
  ring: string;
}

export function ProfileView() {
  const { data: session, status } = useSession();
  const {
    xp,
    level,
    atoms,
    unlockedElements,
    badges,
    streak,
    elementsDiscovered,
    atomsBuilt,
    moleculesForged,
    reactionsBalanced,
    quizWins,
    resetProgress,
    setUserId,
  } = useGame();
  const { t, locale, setLocale, locales } = useI18n();

  const [board, setBoard] = useState<BoardEntry[]>([]);
  const [myRank, setMyRank] = useState<number | null>(null);
  const [boardFailed, setBoardFailed] = useState(false);
  // `fetchedKey` tracks which email (or guest marker) we have fetched for.
  // All setState happens inside async callbacks — `loadingBoard` is derived.
  const NOT_FETCHED = "__not_fetched__";
  const [fetchedKey, setFetchedKey] = useState<string>(NOT_FETCHED);

  const email = session?.user?.email;
  const currentKey = email ?? "__guest__";
  const loadingBoard = status === "loading" || fetchedKey !== currentKey;

  const isGuest = status !== "loading" && !session?.user;
  const displayName = session?.user?.name || t("auth.guestMode");
  const initial = (session?.user?.name?.trim()?.[0] || "G").toUpperCase();
  const { need, pct } = levelProgress(xp, level);
  const earned = new Set(badges);

  useEffect(() => {
    if (status === "loading") return;
    let cancelled = false;
    const url = email
      ? `/api/leaderboard?me=${encodeURIComponent(email)}`
      : "/api/leaderboard";
    fetch(url)
      .then(async (r) => {
        if (!r.ok) throw new Error("leaderboard fetch failed");
        const data = await r.json();
        if (cancelled) return;
        setBoard(Array.isArray(data.board) ? data.board : []);
        setMyRank(typeof data.myRank === "number" ? data.myRank : null);
        setBoardFailed(false);
        setFetchedKey(currentKey);
      })
      .catch(() => {
        if (cancelled) return;
        setBoard([]);
        setBoardFailed(true);
        setFetchedKey(currentKey);
      });
    return () => {
      cancelled = true;
    };
  }, [email, status]);

  const statCards: StatCardDef[] = [
    {
      label: "Elements Discovered",
      value: elementsDiscovered,
      icon: Atom,
      tone: "bg-emerald-500/15 text-emerald-300",
      ring: "border-emerald-500/30",
    },
    {
      label: "Atoms Built",
      value: atomsBuilt,
      icon: Sparkles,
      tone: "bg-amber-500/15 text-amber-300",
      ring: "border-amber-500/30",
    },
    {
      label: "Molecules Forged",
      value: moleculesForged,
      icon: Link2,
      tone: "bg-violet-500/15 text-violet-300",
      ring: "border-violet-500/30",
    },
    {
      label: "Reactions Balanced",
      value: reactionsBalanced,
      icon: FlaskConical,
      tone: "bg-rose-500/15 text-rose-300",
      ring: "border-rose-500/30",
    },
    {
      label: "Quiz Wins",
      value: quizWins,
      icon: Swords,
      tone: "bg-cyan-500/15 text-cyan-300",
      ring: "border-cyan-500/30",
    },
  ];

  function handleReset() {
    if (
      !window.confirm(
        "Reset all progress? XP, level, atoms, badges and unlocks will be cleared. This cannot be undone."
      )
    )
      return;
    resetProgress();
    toast.success("Progress reset — your Chem-Verse journey starts anew.");
  }

  function handleSignOut() {
    signOut({ redirect: false });
    setUserId(null);
    toast.success(t("auth.loggedOut"));
  }

  return (
    <div className="space-y-8">
      {/* ===== Hero ===== */}
      <section
        className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 p-6 sm:p-8"
      >
        <div className="pointer-events-none absolute inset-0 opacity-40">
          <div className="absolute -top-20 -left-16 h-72 w-72 rounded-full bg-primary/30 blur-3xl" />
          <div className="absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-amber-400/20 blur-3xl" />
        </div>
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-emerald-700 text-2xl font-black text-primary-foreground shadow-lg sm:h-20 sm:w-20 sm:text-3xl">
              {initial}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-2xl font-bold tracking-tight sm:text-3xl">
                  {displayName}
                </h1>
                {isGuest ? (
                  <UiBadge
                    variant="outline"
                    className="border-amber-400/40 bg-amber-400/10 text-amber-300"
                  >
                    Guest
                  </UiBadge>
                ) : (
                  <UiBadge
                    variant="outline"
                    className="border-primary/40 bg-primary/10 text-primary"
                  >
                    <Crown className="mr-1 h-3 w-3" />
                    {t("common.level")} {level}
                  </UiBadge>
                )}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {isGuest
                  ? t("auth.guestModeDesc")
                  : `Alchemist of the Chem-Verse · ${unlockedElements.length}/118 elements unlocked`}
              </p>
              <div className="mt-3 max-w-md">
                <div className="mb-1 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Zap className="h-3 w-3 text-primary" />
                    {t("hud.xp")} {xp} / {need}
                  </span>
                  <span>{pct}%</span>
                </div>
                <Progress value={pct} className="h-2" />
              </div>
            </div>
          </div>

          {/* Stat pills */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:flex lg:flex-col lg:gap-2">
            <HeroPill
              icon={Sparkles}
              label={t("hud.atoms")}
              value={atoms}
              tone="text-amber-300"
            />
            <HeroPill
              icon={Flame}
              label={t("hud.streak")}
              value={streak}
              tone="text-rose-300"
            />
            <HeroPill
              icon={Trophy}
              label={t("hud.badges")}
              value={`${badges.length}/${BADGES.length}`}
              tone="text-violet-300"
            />
            <HeroPill
              icon={Atom}
              label="Unlocked"
              value={`${unlockedElements.length}/118`}
              tone="text-emerald-300"
            />
          </div>
        </div>
      </section>

      {/* ===== Stats grid ===== */}
      <section>
        <h2 className="mb-3 text-lg font-bold">Achievements</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {statCards.map((s, i) => {
            const Icon = s.icon;
            return (
              <div
                key={s.label}
              >
                <Card
                  className={cn(
                    "gap-0 p-4 backdrop-blur",
                    s.ring
                  )}
                >
                  <div
                    className={cn(
                      "mb-3 flex h-10 w-10 items-center justify-center rounded-lg",
                      s.tone
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="text-2xl font-black tabular-nums sm:text-3xl">
                    {s.value}
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {s.label}
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
      </section>

      {/* ===== Badges + Leaderboard ===== */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Badge collection */}
        <Card className="gap-0 p-5">
          <h3 className="mb-1 flex items-center gap-2 font-bold">
            <Trophy className="h-5 w-5 text-amber-400" />
            {t("home.badgeCollection")}
          </h3>
          <p className="mb-4 text-xs text-muted-foreground">
            {badges.length} {t("home.badgesEarned", { n: BADGES.length })}
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {BADGES.map((b) => {
              const has = earned.has(b.id);
              return (
                <div
                  key={b.id}
                  title={`${b.name} — ${b.description}`}
                  className={cn(
                    "flex cursor-default flex-col items-center gap-1.5 rounded-xl border p-3 text-center transition-colors",
                    has
                      ? "border-amber-400/40 bg-amber-400/10"
                      : "border-border/40 bg-background/30 opacity-60"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-full",
                      has
                        ? "bg-amber-400/20 text-amber-300"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {has ? (
                      <Trophy className="h-4 w-4" />
                    ) : (
                      <Lock className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <span className="text-[10px] font-medium leading-tight">
                    {b.name}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Leaderboard */}
        <Card className="gap-0 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-bold">
              <Medal className="h-5 w-5 text-amber-400" />
              Leaderboard
            </h3>
            {!isGuest && myRank !== null && (
              <UiBadge
                variant="outline"
                className="border-primary/40 bg-primary/10 text-primary"
              >
                {t("common.rank")} #{myRank}
              </UiBadge>
            )}
          </div>

          {isGuest && (
            <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-400/30 bg-amber-400/5 p-3">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <div className="text-xs text-muted-foreground">
                <p className="font-medium text-amber-200">
                  {t("auth.protected")}
                </p>
                <p className="mt-0.5">
                  Top alchemists are shown below — sign in to claim your spot on
                  the global board.
                </p>
              </div>
            </div>
          )}

          {loadingBoard ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-9 w-full" />
              ))}
            </div>
          ) : board.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/60 bg-background/30 px-4 py-10 text-center">
              <Trophy className="mb-2 h-8 w-8 text-amber-400/70" />
              <p className="text-sm font-medium">Be the first alchemist!</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {boardFailed
                  ? "Couldn't reach the leaderboard. Please try again later."
                  : "No players have synced their progress yet. Sign in and play to claim rank #1."}
              </p>
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto cv-scroll pr-1">
              <Table>
                <TableHeader>
                  <TableRow className="border-border/60 hover:bg-transparent">
                    <TableHead className="w-12 text-xs uppercase text-muted-foreground">
                      {t("common.rank")}
                    </TableHead>
                    <TableHead className="text-xs uppercase text-muted-foreground">
                      Name
                    </TableHead>
                    <TableHead className="w-14 text-right text-xs uppercase text-muted-foreground">
                      {t("common.level")}
                    </TableHead>
                    <TableHead className="w-16 text-right text-xs uppercase text-muted-foreground">
                      {t("hud.xp")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {board.map((b) => (
                    <TableRow
                      key={`${b.rank}-${b.name}`}
                      className={cn(
                        "border-border/40",
                        b.you && "bg-primary/10"
                      )}
                    >
                      <TableCell className="font-mono text-sm font-semibold">
                        {b.rank <= 3 ? (
                          <span
                            className={cn(
                              "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs",
                              b.rank === 1 &&
                                "bg-amber-400/20 text-amber-300",
                              b.rank === 2 && "bg-slate-300/20 text-slate-200",
                              b.rank === 3 && "bg-orange-400/20 text-orange-300"
                            )}
                          >
                            {b.rank}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">{b.rank}</span>
                        )}
                      </TableCell>
                      <TableCell className="max-w-[10rem] truncate text-sm font-medium">
                        <div className="flex items-center gap-2">
                          <span className="truncate">{b.name}</span>
                          {b.you && (
                            <UiBadge className="shrink-0 bg-primary text-primary-foreground">
                              You
                            </UiBadge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right text-sm tabular-nums">
                        {b.level}
                      </TableCell>
                      <TableCell className="text-right text-sm tabular-nums text-muted-foreground">
                        {b.xp}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </Card>
      </section>

      {/* ===== Settings ===== */}
      <Card className="gap-0 p-5">
        <h3 className="mb-4 flex items-center gap-2 font-bold">
          <Globe className="h-5 w-5 text-primary" />
          Settings
        </h3>
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-sm font-medium">Language</p>
            <div className="flex flex-wrap gap-2">
              {locales.map((l) => {
                const active = l.code === locale;
                return (
                  <button
                    key={l.code}
                    onClick={() => setLocale(l.code)}
                    aria-pressed={active}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border/60 bg-card/50 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {l.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <Button
              variant="outline"
              onClick={handleReset}
              className="border-rose-500/40 text-rose-300 hover:bg-rose-500/10 hover:text-rose-200"
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              {t("footer.reset")}
            </Button>
            {!isGuest && (
              <Button
                variant="outline"
                onClick={handleSignOut}
                className="border-border/60"
              >
                <LogOut className="mr-2 h-4 w-4" />
                {t("auth.signOut")}
              </Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}

function HeroPill({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  tone: string;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 backdrop-blur lg:min-w-[7.5rem]">
      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <Icon className={cn("h-3.5 w-3.5", tone)} />
        <span>{label}</span>
      </div>
      <div className="mt-0.5 text-lg font-bold tabular-nums">{value}</div>
    </div>
  );
}
