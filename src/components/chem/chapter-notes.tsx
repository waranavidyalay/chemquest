"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { BookOpen, CheckCircle2, Lightbulb, Search } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// ─── Data model ─────────────────────────────────────────────────────────────

type StdNum = 8 | 9 | 10 | 11 | 12;

interface Chapter {
  /** Stable id: i18n keys nt.ch.<id>, nt.c.<id>.p1..pN, .f1..fN, .t1..t3 and localStorage. */
  id: string;
  std: StdNum;
  /** Count of point keys (nt.c.<id>.p1 .. p<points>). */
  points: number;
  /** Count of formula keys (nt.c.<id>.f1 .. f<formulas>). */
  formulas: number;
}

const STD_LIST: readonly StdNum[] = [8, 9, 10, 11, 12];

/** Maharashtra State Board aligned chapters, 4-6 chemistry ones per standard. */
const CHAPTERS: Chapter[] = [
  // Std 8
  { id: "s8a", std: 8, points: 7, formulas: 4 },
  { id: "s8b", std: 8, points: 7, formulas: 4 },
  { id: "s8c", std: 8, points: 7, formulas: 4 },
  { id: "s8d", std: 8, points: 7, formulas: 4 },
  // Std 9
  { id: "s9a", std: 9, points: 7, formulas: 4 },
  { id: "s9b", std: 9, points: 7, formulas: 4 },
  { id: "s9c", std: 9, points: 7, formulas: 4 },
  { id: "s9d", std: 9, points: 7, formulas: 4 },
  // Std 10
  { id: "s10a", std: 10, points: 8, formulas: 4 },
  { id: "s10b", std: 10, points: 8, formulas: 4 },
  { id: "s10c", std: 10, points: 8, formulas: 4 },
  { id: "s10d", std: 10, points: 8, formulas: 4 },
  // Std 11
  { id: "s11a", std: 11, points: 7, formulas: 4 },
  { id: "s11b", std: 11, points: 7, formulas: 4 },
  { id: "s11c", std: 11, points: 7, formulas: 4 },
  { id: "s11d", std: 11, points: 7, formulas: 4 },
  { id: "s11e", std: 11, points: 7, formulas: 4 },
  // Std 12
  { id: "s12a", std: 12, points: 7, formulas: 4 },
  { id: "s12b", std: 12, points: 7, formulas: 4 },
  { id: "s12c", std: 12, points: 8, formulas: 4 },
  { id: "s12d", std: 12, points: 7, formulas: 4 },
  { id: "s12e", std: 12, points: 7, formulas: 4 },
  { id: "s12f", std: 12, points: 7, formulas: 4 },
];

const STORAGE_KEY = "chemquest-notes-revised";
const XP_PER_CHAPTER = 5;
const TOTAL_CHAPTERS = CHAPTERS.length;

// ─── localStorage helpers (hydration safe: effect-time only) ────────────────

function readRevised(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

function persistRevised(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Storage unavailable (private mode) — revision state simply won't persist.
  }
}

// ─── Sub-components ─────────────────────────────────────────────────────────

function ProgressRing({ pct, label }: { pct: number; label: string }) {
  return (
    <svg viewBox="0 0 40 40" className="size-16 -rotate-90" role="img" aria-label={label}>
      <circle cx="20" cy="20" r="16" fill="none" strokeWidth="4" className="stroke-border" />
      <circle
        cx="20"
        cy="20"
        r="16"
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
        className="stroke-emerald-400 transition-[stroke-dasharray] duration-500"
        pathLength={100}
        strokeDasharray={`${pct} ${100 - pct}`}
      />
    </svg>
  );
}

function MarkRevisedRow({
  id,
  done,
  onToggle,
}: {
  id: string;
  done: boolean;
  onToggle: (id: string) => void;
}) {
  const { t } = useI18n();
  return (
    // A div with role="button" keeps keyboard support while avoiding a
    // <button> nested inside the <Checkbox>'s own <button> (invalid HTML).
    <div
      role="button"
      tabIndex={0}
      onClick={() => onToggle(id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onToggle(id);
        }
      }}
      aria-pressed={done}
      className={cn(
        "flex min-h-11 w-full cursor-pointer select-none items-center gap-2.5 rounded-xl border px-3 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/60 sm:w-auto",
        done
          ? "border-emerald-500/40 bg-emerald-500/10"
          : "border-border/50 bg-background/40 hover:border-emerald-400/50"
      )}
    >
      <Checkbox
        checked={done}
        tabIndex={-1}
        aria-hidden="true"
        className="size-5 pointer-events-none"
      />
      <span className={cn("text-sm font-semibold", done ? "text-emerald-400" : "text-muted-foreground")}>
        {done ? t("nt.ui.revised") : t("nt.ui.markRevised")}
      </span>
      {done ? <CheckCircle2 className="size-4 shrink-0 text-emerald-400" aria-hidden="true" /> : null}
    </div>
  );
}

/** Points + formula box + exam tips for one chapter (shared by accordion and detail pane). */
function NoteBody({ chapter }: { chapter: Chapter }) {
  const { t } = useI18n();
  const points = Array.from({ length: chapter.points }, (_, i) => t(`nt.c.${chapter.id}.p${i + 1}`));
  const formulas = Array.from({ length: chapter.formulas }, (_, i) => t(`nt.c.${chapter.id}.f${i + 1}`));
  const tips = [1, 2, 3].map((n) => t(`nt.c.${chapter.id}.t${n}`));

  return (
    <div className="space-y-5">
      {/* Key points */}
      <section>
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {t("nt.ui.pointsHeading")}
        </h3>
        <ul className="max-h-96 space-y-2 overflow-y-auto pr-1">
          {points.map((point, i) => (
            <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-foreground/85">
              <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400/80" aria-hidden="true" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Formula box */}
      <section>
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {t("nt.ui.formulaHeading")}
        </h3>
        <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-4">
          <ul className="space-y-1.5">
            {formulas.map((formula, i) => (
              <li key={i} className="font-mono text-sm leading-relaxed text-foreground/90">
                {formula}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Exam tips */}
      <section>
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {t("nt.ui.tipsHeading")}
        </h3>
        <ul className="space-y-2">
          {tips.map((tip, i) => (
            <li
              key={i}
              className="flex gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 text-sm leading-relaxed text-foreground/85"
            >
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-amber-400" aria-hidden="true" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

// ─── Main component ─────────────────────────────────────────────────────────

export function ChapterNotes() {
  const { t } = useI18n();
  const { addXp } = useGame();

  const [std, setStd] = useState<StdNum>(10);
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [revised, setRevised] = useState<string[]>([]);

  // Hydration safe: start unrevised, sync with localStorage after mount.
  useEffect(() => {
    setTimeout(() => setRevised(readRevised()), 0);
  }, []);

  const revisedSet = useMemo(() => new Set(revised), [revised]);

  // Chapters of the selected standard, filtered by translated title.
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHAPTERS.filter(
      (c) => c.std === std && (q === "" || t(`nt.ch.${c.id}`).toLowerCase().includes(q))
    );
  }, [std, query, t]);

  // Active chapter drives both the mobile accordion and the lg detail pane.
  const active = filtered.find((c) => c.id === activeId) ?? filtered[0] ?? null;

  const handleToggle = (id: string) => {
    const wasRevised = revisedSet.has(id);
    const next = wasRevised ? revised.filter((x) => x !== id) : [...revised, id];
    setRevised(next);
    persistRevised(next);
    if (wasRevised) return;
    addXp(XP_PER_CHAPTER);
    toast.success(t("nt.ui.xpToast"));
    const chapter = CHAPTERS.find((c) => c.id === id);
    if (
      chapter &&
      CHAPTERS.filter((c) => c.std === chapter.std).every((c) => next.includes(c.id))
    ) {
      toast.success(t("nt.ui.stdComplete", { std: chapter.std }));
    }
  };

  const revisedCount = revised.length;
  const pct = TOTAL_CHAPTERS === 0 ? 0 : Math.min(100, (revisedCount / TOTAL_CHAPTERS) * 100);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-amber-500/10 ring-1 ring-emerald-400/40">
          <BookOpen className="size-6 text-emerald-300" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight">{t("module.notes.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("module.notes.desc")}</p>
        </div>
      </div>

      {/* Sticky standard tabs */}
      <nav
        aria-label={t("nt.ui.stdLabel")}
        className="sticky top-0 z-20 rounded-2xl border border-border/60 bg-background/85 p-2 backdrop-blur"
      >
        <div className="flex gap-2 overflow-x-auto">
          {STD_LIST.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => {
                setStd(n);
                setActiveId(null);
              }}
              aria-pressed={std === n}
              className={cn(
                "min-h-11 shrink-0 rounded-full border px-5 text-sm font-bold transition-colors",
                std === n
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border/60 bg-card/50 text-muted-foreground hover:text-foreground"
              )}
            >
              {t("nt.ui.stdTab", { std: n })}
            </button>
          ))}
        </div>
      </nav>

      {/* Search */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("nt.ui.searchPlaceholder")}
          aria-label={t("nt.ui.searchLabel")}
          className="h-11 pl-9"
        />
      </div>

      {/* Progress ring card */}
      <div className="flex items-center gap-4 rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur">
        <div className="relative size-16 shrink-0">
          <ProgressRing pct={pct} label={t("nt.ui.revisionProgress")} />
          <div className="absolute inset-0 grid place-items-center text-[11px] font-extrabold tabular-nums">
            {revisedCount}/{TOTAL_CHAPTERS}
          </div>
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold">
            {t("nt.ui.progress", { done: revisedCount, total: TOTAL_CHAPTERS })}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">{t("nt.ui.boardNote")}</p>
        </div>
      </div>

      {/* Empty search state */}
      {filtered.length === 0 ? (
        <div className="flex items-center gap-3 rounded-2xl border border-border/60 bg-card/60 p-6 text-sm text-muted-foreground backdrop-blur">
          <Search className="size-5 shrink-0" aria-hidden="true" />
          <span>{t("nt.ui.noResults", { query })}</span>
        </div>
      ) : (
        <>
          {/* Mobile: accordion master list */}
          <div className="lg:hidden">
            <Accordion
              type="single"
              collapsible={false}
              value={active?.id ?? ""}
              onValueChange={(v) => setActiveId(v === "" ? null : v)}
              className="space-y-3"
            >
              {filtered.map((chapter) => {
                const done = revisedSet.has(chapter.id);
                return (
                  <AccordionItem
                    key={chapter.id}
                    value={chapter.id}
                    className="rounded-2xl border border-border/60 bg-card/60 px-4 backdrop-blur"
                  >
                    <AccordionTrigger className="min-h-11 items-center gap-3 py-4 text-base font-bold hover:no-underline">
                      <span className="flex min-w-0 items-center gap-2">
                        {done ? (
                          <CheckCircle2
                            className="size-4 shrink-0 text-emerald-400"
                            aria-hidden="true"
                          />
                        ) : null}
                        <span className="truncate">{t(`nt.ch.${chapter.id}`)}</span>
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="pb-5">
                      <div className="space-y-4">
                        <MarkRevisedRow id={chapter.id} done={done} onToggle={handleToggle} />
                        <NoteBody chapter={chapter} />
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          </div>

          {/* lg: two-pane master-detail */}
          <div className="hidden gap-4 lg:grid lg:grid-cols-[300px_minmax(0,1fr)]">
            <div className="max-h-[70vh] overflow-y-auto rounded-2xl border border-border/60 bg-card/60 p-2 backdrop-blur">
              <p className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {t("nt.ui.chaptersLabel")}
              </p>
              {filtered.map((chapter) => {
                const done = revisedSet.has(chapter.id);
                return (
                  <button
                    key={chapter.id}
                    type="button"
                    onClick={() => setActiveId(chapter.id)}
                    aria-current={active?.id === chapter.id}
                    className={cn(
                      "flex min-h-11 w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                      active?.id === chapter.id
                        ? "bg-primary/15 font-bold text-primary"
                        : "text-foreground/80 hover:bg-background/60"
                    )}
                  >
                    {done ? (
                      <CheckCircle2
                        className="size-4 shrink-0 text-emerald-400"
                        aria-hidden="true"
                      />
                    ) : (
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-border"
                        aria-hidden="true"
                      />
                    )}
                    <span className="truncate">{t(`nt.ch.${chapter.id}`)}</span>
                  </button>
                );
              })}
            </div>
            <div className="rounded-2xl border border-border/60 bg-card/60 p-6 backdrop-blur">
              {active ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-xl font-extrabold tracking-tight">
                      {t(`nt.ch.${active.id}`)}
                    </h2>
                    <MarkRevisedRow
                      id={active.id}
                      done={revisedSet.has(active.id)}
                      onToggle={handleToggle}
                    />
                  </div>
                  <div className="mt-5">
                    <NoteBody chapter={active} />
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
