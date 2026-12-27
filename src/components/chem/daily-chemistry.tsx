"use client";

import { useEffect, useMemo, useState } from "react";
import { Brain, CalendarDays, FlaskConical, Lightbulb } from "lucide-react";
import { toast } from "sonner";
import { useGame } from "@/store/game";
import { useI18n } from "@/components/providers/i18n-provider";
import { getElementOfDay, getDayKey } from "@/lib/chem/daily";
import { CATEGORY_LABELS } from "@/lib/chem/elements";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// ── Capsule data (curated, embedded; rotates by day index) ──────────────────

const DC_XP = 15;
const DC_QUIZ_KEY = "chemquest-daily-quiz"; // stores last answered date (YYYY-MM-DD)
const DAY_MS = 86400000;

interface DailyReaction {
  // Unicode arrows/subscripts shown as-is (formulas are not translated)
  equation: string;
  typeKey: string;
  ctxKey: string;
}

const REACTIONS: DailyReaction[] = [
  { equation: "N₂ + 3H₂ ⇌ 2NH₃", typeKey: "dc.reaction.type.1", ctxKey: "dc.reaction.ctx.1" },
  { equation: "2Al + Fe₂O₃ → 2Fe + Al₂O₃", typeKey: "dc.reaction.type.2", ctxKey: "dc.reaction.ctx.2" },
  { equation: "6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂", typeKey: "dc.reaction.type.3", ctxKey: "dc.reaction.ctx.3" },
  { equation: "C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O", typeKey: "dc.reaction.type.4", ctxKey: "dc.reaction.ctx.4" },
  { equation: "4Fe + 3O₂ → 2Fe₂O₃", typeKey: "dc.reaction.type.5", ctxKey: "dc.reaction.ctx.5" },
  { equation: "HCl + NaOH → NaCl + H₂O", typeKey: "dc.reaction.type.6", ctxKey: "dc.reaction.ctx.6" },
  { equation: "CH₄ + 2O₂ → CO₂ + 2H₂O", typeKey: "dc.reaction.type.7", ctxKey: "dc.reaction.ctx.7" },
  { equation: "CaCO₃ → CaO + CO₂", typeKey: "dc.reaction.type.8", ctxKey: "dc.reaction.ctx.8" },
  { equation: "2H₂O → 2H₂ + O₂", typeKey: "dc.reaction.type.9", ctxKey: "dc.reaction.ctx.9" },
  { equation: "2Mg + O₂ → 2MgO", typeKey: "dc.reaction.type.10", ctxKey: "dc.reaction.ctx.10" },
  { equation: "Fe + CuSO₄ → FeSO₄ + Cu", typeKey: "dc.reaction.type.11", ctxKey: "dc.reaction.ctx.11" },
  { equation: "CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂", typeKey: "dc.reaction.type.12", ctxKey: "dc.reaction.ctx.12" },
  { equation: "2Na + 2H₂O → 2NaOH + H₂", typeKey: "dc.reaction.type.13", ctxKey: "dc.reaction.ctx.13" },
  { equation: "CH₃COOH + C₂H₅OH ⇌ CH₃COOC₂H₅ + H₂O", typeKey: "dc.reaction.type.14", ctxKey: "dc.reaction.ctx.14" },
];

const FACT_KEYS: string[] = Array.from({ length: 14 }, (_, i) => `dc.fact.${i + 1}`);

interface DailyChallenge {
  q: string;
  o: [string, string, string, string];
  correct: 0 | 1 | 2 | 3;
  ex: string;
}

const challengeOf = (n: number, correct: 0 | 1 | 2 | 3): DailyChallenge => ({
  q: `dc.challenge.q${n}`,
  o: [
    `dc.challenge.q${n}.o1`,
    `dc.challenge.q${n}.o2`,
    `dc.challenge.q${n}.o3`,
    `dc.challenge.q${n}.o4`,
  ],
  correct,
  ex: `dc.challenge.q${n}.ex`,
});

const CHALLENGE_POOL: DailyChallenge[] = [
  challengeOf(1, 1),
  challengeOf(2, 2),
  challengeOf(3, 1),
  challengeOf(4, 3),
  challengeOf(5, 0),
  challengeOf(6, 1),
  challengeOf(7, 1),
  challengeOf(8, 2),
  challengeOf(9, 2),
  challengeOf(10, 1),
];

interface DailyQuizRecord {
  date: string; // YYYY-MM-DD of the last answer
  question: number;
  choice: number;
  correct: boolean;
}

function isDailyQuizRecord(v: unknown): v is DailyQuizRecord {
  if (typeof v !== "object" || v === null) return false;
  const r = v as Partial<DailyQuizRecord>;
  return (
    typeof r.date === "string" &&
    typeof r.question === "number" &&
    typeof r.choice === "number" &&
    r.choice >= 0 &&
    r.choice <= 3 &&
    typeof r.correct === "boolean"
  );
}

// ── Component ────────────────────────────────────────────────────────────────

export function DailyChemistry() {
  const { addXp, streak, setView } = useGame();
  const { t, locale } = useI18n();

  // Hydration-safe day index (same approach as the daily content elsewhere):
  // SSR and the first client render both use the epoch placeholder (day 0);
  // the real current date is applied after mount via useEffect.
  const [today, setToday] = useState<Date>(() => new Date(0));
  const [record, setRecord] = useState<DailyQuizRecord | null>(null);

  useEffect(() => {
    setTimeout(() => setToday(new Date()), 0);
    try {
      const raw = window.localStorage.getItem(DC_QUIZ_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (isDailyQuizRecord(parsed)) setTimeout(() => setRecord(parsed), 0);
      }
    } catch {
      // localStorage unavailable (private mode) — treat as unanswered
    }
  }, []);

  const dayIndex = useMemo(() => Math.floor(today.getTime() / DAY_MS), [today]);
  const todayKey = useMemo(() => getDayKey(today), [today]);
  const dateLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(locale, {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(today);
    } catch {
      return today.toISOString().slice(0, 10);
    }
  }, [locale, today]);

  const element = useMemo(() => getElementOfDay(today), [today]);
  const reaction = useMemo(() => REACTIONS[dayIndex % REACTIONS.length], [dayIndex]);
  const factKey = useMemo(() => FACT_KEYS[dayIndex % FACT_KEYS.length], [dayIndex]);
  const challenge = useMemo(
    () => CHALLENGE_POOL[dayIndex % CHALLENGE_POOL.length],
    [dayIndex]
  );

  const completed = record !== null && record.date === todayKey;

  const streakCopy = useMemo(() => {
    if (streak <= 1) return t("dc.streak.one", { n: streak });
    if (streak <= 6) return t("dc.streak.some", { n: streak });
    return t("dc.streak.many", { n: streak });
  }, [streak, t]);

  const handleAnswer = (choice: number) => {
    if (completed) return;
    const rec: DailyQuizRecord = {
      date: todayKey,
      question: dayIndex % CHALLENGE_POOL.length,
      choice,
      correct: choice === challenge.correct,
    };
    try {
      window.localStorage.setItem(DC_QUIZ_KEY, JSON.stringify(rec));
    } catch {
      // storage write failed — in-memory state still prevents double XP
    }
    setRecord(rec);
    addXp(DC_XP);
    toast.success(t("dc.challenge.xpToast", { n: DC_XP }));
  };

  return (
    <div className="min-w-0 space-y-6">
      {/* Header + streak nudge */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/25 to-orange-500/10 text-amber-300">
              <CalendarDays className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-extrabold tracking-tight">{t("dc.title")}</h1>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                <span>{dayIndex === 0 ? t("dc.date") : dateLabel}</span>
              </p>
            </div>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{t("dc.lead")}</p>
        </div>
        <div className="w-full shrink-0 rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/10 to-orange-500/5 p-4 sm:w-60">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-200">
            <CalendarDays className="h-4 w-4" /> {t("dc.streak.title")}
          </div>
          <div className="mt-1 text-3xl font-black tabular-nums text-amber-300">{streak}</div>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{streakCopy}</p>
        </div>
      </header>

      {/* Capsule sections */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-2 lg:gap-6">
        {/* a. Element of the day */}
        <section className="relative min-w-0 overflow-hidden rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
          <div
            className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-20 blur-2xl"
            style={{ backgroundColor: element.color }}
          />
          <div className="relative z-10 min-w-0">
            <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">
              <FlaskConical className="h-4 w-4 text-sky-400" /> {t("dc.element.title")}
            </h3>
            <div className="mt-4 flex items-center gap-4">
              <div
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl text-2xl font-black"
                style={{
                  backgroundColor: `${element.color}22`,
                  color: element.color === "#ffffff" || element.color === "#fff" ? "#e5e7eb" : element.color,
                  border: `1px solid ${element.color}55`,
                }}
              >
                {element.symbol}
              </div>
              <div className="min-w-0">
                <div className="text-lg font-bold leading-tight">{element.name}</div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  {t("dc.element.atomicNo")}: {element.z} · {CATEGORY_LABELS[element.category]}
                </div>
              </div>
            </div>
            <p className="mt-4 rounded-xl border border-border/50 bg-background/40 p-3 text-sm leading-relaxed text-foreground/90">
              <span className="font-semibold text-primary">{t("dc.element.funUse")}: </span>
              {element.uses}
            </p>
            <Button variant="link" className="mt-2 h-11 w-full" onClick={() => setView("elements")}>
              {t("dc.element.open")}
            </Button>
          </div>
        </section>

        {/* b. Reaction of the day */}
        <section className="min-w-0 rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
          <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">
            <FlaskConical className="h-4 w-4 text-violet-400" /> {t("dc.reaction.title")}
          </h3>
          <div
            dir="ltr"
            className="mt-4 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 rounded-xl border border-border/50 bg-background/40 px-3 py-4 font-mono text-base sm:text-lg"
          >
            {reaction.equation.split(" ").map((tok, i) => (
              <span key={`${tok}-${i}`} className="whitespace-nowrap">
                {tok}
              </span>
            ))}
          </div>
          <div className="mt-3">
            <span className="inline-block rounded-full border border-violet-500/40 bg-violet-500/10 px-2.5 py-1 text-xs font-medium text-violet-300">
              {t("dc.reaction.typeLabel")}: {t(reaction.typeKey)}
            </span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            <span className="font-semibold text-foreground/80">{t("dc.reaction.contextLabel")}: </span>
            {t(reaction.ctxKey)}
          </p>
        </section>

        {/* c. Chemistry in daily life */}
        <section className="min-w-0 rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
          <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">
            <Lightbulb className="h-4 w-4 text-amber-400" /> {t("dc.fact.title")}
          </h3>
          <p className="mt-4 border-l-2 border-amber-500/40 pl-3 text-sm leading-relaxed text-foreground/90">
            {t(factKey)}
          </p>
        </section>

        {/* d. Daily challenge */}
        <section className="min-w-0 rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">
              <Brain className="h-4 w-4 text-violet-400" /> {t("dc.challenge.title")}
            </h3>
            {completed && (
              <span className="shrink-0 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                {t("dc.challenge.doneTitle")}
              </span>
            )}
          </div>
          <p className="mt-4 text-base font-bold leading-snug">{t(challenge.q)}</p>
          {!completed && (
            <p className="mt-1 text-xs text-muted-foreground">{t("dc.challenge.sub", { n: DC_XP })}</p>
          )}
          <div className="mt-4 grid gap-2">
            {challenge.o.map((optKey, i) => {
              const isCorrect = i === challenge.correct;
              const isPicked = completed && record !== null && record.choice === i;
              return (
                <button
                  key={optKey}
                  type="button"
                  onClick={() => handleAnswer(i)}
                  disabled={completed}
                  className={cn(
                    "min-h-[44px] w-full rounded-xl border px-4 py-2.5 text-left text-sm font-medium transition-colors",
                    completed
                      ? isCorrect
                        ? "border-emerald-500/60 bg-emerald-500/10 text-emerald-200"
                        : isPicked
                          ? "border-rose-500/60 bg-rose-500/10 text-rose-200"
                          : "border-border/40 bg-background/30 text-muted-foreground"
                      : "border-border/60 bg-background/40 text-foreground hover:border-primary/50 hover:bg-primary/5"
                  )}
                >
                  {t(optKey)}
                </button>
              );
            })}
          </div>
          {completed && record && (
            <div
              className={cn(
                "mt-4 rounded-xl border p-3",
                record.correct
                  ? "border-emerald-500/40 bg-emerald-500/10"
                  : "border-rose-500/40 bg-rose-500/10"
              )}
            >
              <p
                className={cn(
                  "text-sm font-semibold",
                  record.correct ? "text-emerald-200" : "text-rose-200"
                )}
              >
                {record.correct ? t("dc.challenge.correctMsg") : t("dc.challenge.wrongMsg")}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                <span className="font-semibold">{t("dc.challenge.why")}: </span>
                {t(challenge.ex)}
              </p>
            </div>
          )}
          {completed && (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarDays className="h-3.5 w-3.5 shrink-0" /> {t("dc.challenge.newTomorrow")}
            </p>
          )}
        </section>
      </div>

      {/* Rotates-at-midnight hint */}
      <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <CalendarDays className="h-3.5 w-3.5 shrink-0" /> {t("dc.hint.newCapsule")}
      </p>
    </div>
  );
}
