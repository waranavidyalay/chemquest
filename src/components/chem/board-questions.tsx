"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Filter,
  Lightbulb,
  RotateCcw,
  Search,
  Star,
  Timer,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { cn } from "@/lib/utils";
import { keys as bqEn } from "@/lib/i18n/keys/board-questions";

// ─── Types & data ─────────────────────────────────────────────────────────────

type BqStd = 9 | 10 | 11 | 12;
type BqDifficulty = "easy" | "medium" | "hard";

type BqTopicId =
  | "t-laws"
  | "t-valency"
  | "t-atomic"
  | "t-ions"
  | "t-mole"
  | "t-formula"
  | "t-reactions"
  | "t-rate"
  | "t-acids"
  | "t-metallurgy"
  | "t-carbon"
  | "t-trends"
  | "t-redox"
  | "t-sblock"
  | "t-organic"
  | "t-solid"
  | "t-solutions"
  | "t-ionic"
  | "t-electrochem"
  | "t-kinetics"
  | "t-halogen";

interface BqQuestion {
  id: number;
  std: BqStd;
  topic: BqTopicId;
  difficulty: BqDifficulty;
  marks: 1 | 2;
  correctIndex: 0 | 1 | 2 | 3;
}

interface BqTopicStat {
  topic: BqTopicId;
  got: number;
  total: number;
}

interface BqReviewItem {
  q: BqQuestion;
  chosen: number | null;
}

interface BqExamResult {
  totalMarks: number;
  gotMarks: number;
  correctCount: number;
  percent: number;
  topicStats: BqTopicStat[];
  items: BqReviewItem[];
}

const LETTERS = ["A", "B", "C", "D"] as const;
const XP_PER_CORRECT = 5;
const SECONDS_PER_MARK = 90; // marks × 1.5 min
const BOOKMARK_KEY = "chemquest-bq-bookmarks";

const STD_FILTERS = ["all", 9, 10, 11, 12] as const;
const DIFF_FILTERS = ["all", "easy", "medium", "hard"] as const;

/** 48 curated Maharashtra board style MCQs — text lives in i18n keys (bq.q*). */
const QUESTIONS: readonly BqQuestion[] = [
  // Std 9 — Science
  { id: 1, std: 9, topic: "t-laws", difficulty: "easy", marks: 1, correctIndex: 0 },
  { id: 2, std: 9, topic: "t-laws", difficulty: "easy", marks: 1, correctIndex: 1 },
  { id: 3, std: 9, topic: "t-valency", difficulty: "easy", marks: 1, correctIndex: 2 },
  { id: 4, std: 9, topic: "t-valency", difficulty: "easy", marks: 1, correctIndex: 1 },
  { id: 5, std: 9, topic: "t-atomic", difficulty: "easy", marks: 1, correctIndex: 2 },
  { id: 6, std: 9, topic: "t-atomic", difficulty: "medium", marks: 1, correctIndex: 1 },
  { id: 7, std: 9, topic: "t-ions", difficulty: "easy", marks: 1, correctIndex: 2 },
  { id: 8, std: 9, topic: "t-ions", difficulty: "medium", marks: 1, correctIndex: 1 },
  { id: 9, std: 9, topic: "t-mole", difficulty: "easy", marks: 1, correctIndex: 1 },
  { id: 10, std: 9, topic: "t-mole", difficulty: "medium", marks: 2, correctIndex: 2 },
  { id: 11, std: 9, topic: "t-formula", difficulty: "easy", marks: 1, correctIndex: 3 },
  { id: 12, std: 9, topic: "t-formula", difficulty: "medium", marks: 1, correctIndex: 2 },
  // Std 10 — Science & Technology Part 1
  { id: 13, std: 10, topic: "t-reactions", difficulty: "easy", marks: 1, correctIndex: 0 },
  { id: 14, std: 10, topic: "t-reactions", difficulty: "easy", marks: 1, correctIndex: 1 },
  { id: 15, std: 10, topic: "t-reactions", difficulty: "hard", marks: 2, correctIndex: 1 },
  { id: 16, std: 10, topic: "t-rate", difficulty: "easy", marks: 1, correctIndex: 0 },
  { id: 17, std: 10, topic: "t-rate", difficulty: "easy", marks: 1, correctIndex: 0 },
  { id: 18, std: 10, topic: "t-acids", difficulty: "easy", marks: 1, correctIndex: 1 },
  { id: 19, std: 10, topic: "t-acids", difficulty: "easy", marks: 1, correctIndex: 3 },
  { id: 20, std: 10, topic: "t-acids", difficulty: "easy", marks: 1, correctIndex: 2 },
  { id: 21, std: 10, topic: "t-metallurgy", difficulty: "easy", marks: 1, correctIndex: 2 },
  { id: 22, std: 10, topic: "t-metallurgy", difficulty: "medium", marks: 1, correctIndex: 1 },
  { id: 23, std: 10, topic: "t-carbon", difficulty: "easy", marks: 1, correctIndex: 3 },
  { id: 24, std: 10, topic: "t-carbon", difficulty: "medium", marks: 2, correctIndex: 1 },
  // Std 11 — Chemistry
  { id: 25, std: 11, topic: "t-mole", difficulty: "hard", marks: 2, correctIndex: 1 },
  { id: 26, std: 11, topic: "t-mole", difficulty: "easy", marks: 1, correctIndex: 1 },
  { id: 27, std: 11, topic: "t-mole", difficulty: "medium", marks: 1, correctIndex: 1 },
  { id: 28, std: 11, topic: "t-trends", difficulty: "easy", marks: 1, correctIndex: 1 },
  { id: 29, std: 11, topic: "t-trends", difficulty: "easy", marks: 1, correctIndex: 2 },
  { id: 30, std: 11, topic: "t-trends", difficulty: "hard", marks: 1, correctIndex: 3 },
  { id: 31, std: 11, topic: "t-redox", difficulty: "medium", marks: 1, correctIndex: 1 },
  { id: 32, std: 11, topic: "t-redox", difficulty: "medium", marks: 1, correctIndex: 1 },
  { id: 33, std: 11, topic: "t-sblock", difficulty: "easy", marks: 1, correctIndex: 1 },
  { id: 34, std: 11, topic: "t-sblock", difficulty: "easy", marks: 1, correctIndex: 3 },
  { id: 35, std: 11, topic: "t-organic", difficulty: "easy", marks: 1, correctIndex: 1 },
  { id: 36, std: 11, topic: "t-organic", difficulty: "medium", marks: 1, correctIndex: 1 },
  // Std 12 — Chemistry
  { id: 37, std: 12, topic: "t-solid", difficulty: "easy", marks: 1, correctIndex: 1 },
  { id: 38, std: 12, topic: "t-solid", difficulty: "easy", marks: 1, correctIndex: 1 },
  { id: 39, std: 12, topic: "t-solutions", difficulty: "easy", marks: 1, correctIndex: 3 },
  { id: 40, std: 12, topic: "t-solutions", difficulty: "hard", marks: 1, correctIndex: 3 },
  { id: 41, std: 12, topic: "t-ionic", difficulty: "easy", marks: 1, correctIndex: 2 },
  { id: 42, std: 12, topic: "t-ionic", difficulty: "hard", marks: 2, correctIndex: 1 },
  { id: 43, std: 12, topic: "t-electrochem", difficulty: "medium", marks: 1, correctIndex: 2 },
  { id: 44, std: 12, topic: "t-electrochem", difficulty: "easy", marks: 1, correctIndex: 2 },
  { id: 45, std: 12, topic: "t-kinetics", difficulty: "easy", marks: 1, correctIndex: 1 },
  { id: 46, std: 12, topic: "t-kinetics", difficulty: "easy", marks: 1, correctIndex: 2 },
  { id: 47, std: 12, topic: "t-halogen", difficulty: "medium", marks: 1, correctIndex: 2 },
  { id: 48, std: 12, topic: "t-halogen", difficulty: "medium", marks: 1, correctIndex: 1 },
];

const QUESTION_BY_ID: Map<number, BqQuestion> = new Map(QUESTIONS.map((q) => [q.id, q]));

const DIFF_STYLES: Record<BqDifficulty, string> = {
  easy: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  medium: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  hard: "border-rose-500/40 bg-rose-500/10 text-rose-300",
};

type BqOptionState = "neutral" | "selected" | "correct" | "wrong";

const OPTION_STATE_CLASSES: Record<BqOptionState, string> = {
  neutral: "border-border/60 bg-background/40 hover:border-primary/50 hover:bg-background/70",
  selected: "border-primary/70 bg-primary/10",
  correct: "border-emerald-500/60 bg-emerald-500/10",
  wrong: "border-rose-500/60 bg-rose-500/10",
};

const OPTION_LETTER_CLASSES: Record<BqOptionState, string> = {
  neutral: "border-border/60 text-muted-foreground",
  selected: "border-primary/70 text-primary",
  correct: "border-emerald-500/60 text-emerald-300",
  wrong: "border-rose-500/60 text-rose-300",
};

/** Deterministic clock (mm:ss) — no Date.now() in render. */
function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

// ─── Small building blocks ────────────────────────────────────────────────────

function BqBadges({ q, marks = true }: { q: BqQuestion; marks?: boolean }) {
  const { t } = useI18n();
  return (
    <>
      <span className="rounded-md border border-violet-500/40 bg-violet-500/10 px-2 py-0.5 text-[11px] font-bold text-violet-300">
        {t("bq.badge.std", { n: q.std })}
      </span>
      <span className="rounded-md border border-sky-500/40 bg-sky-500/10 px-2 py-0.5 text-[11px] font-bold text-sky-300">
        {t(`bq.topic.${q.topic}`)}
      </span>
      <span className={cn("rounded-md border px-2 py-0.5 text-[11px] font-bold", DIFF_STYLES[q.difficulty])}>
        {t(`bq.diff.${q.difficulty}`)}
      </span>
      {marks && (
        <span className="ml-auto rounded-md border border-border/60 bg-background/40 px-2 py-0.5 text-[11px] font-bold text-muted-foreground">
          {q.marks === 1 ? t("bq.badge.marks1") : t("bq.badge.marks2")}
        </span>
      )}
    </>
  );
}

function BqBookmarkButton({
  qid,
  bookmarks,
  onToggle,
}: {
  qid: number;
  bookmarks: Set<number>;
  onToggle: (qid: number) => void;
}) {
  const { t } = useI18n();
  const active = bookmarks.has(qid);
  return (
    <button
      type="button"
      onClick={() => onToggle(qid)}
      aria-pressed={active}
      aria-label={active ? t("bq.a11y.bookmarkRemove") : t("bq.a11y.bookmarkAdd")}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border/60 bg-background/40 transition-colors hover:bg-background/70"
    >
      <Star className={cn("h-5 w-5", active ? "fill-amber-400 text-amber-400" : "text-muted-foreground")} />
    </button>
  );
}

function BqOptionButton({
  qid,
  index,
  state,
  onSelect,
}: {
  qid: number;
  index: number;
  state: BqOptionState;
  onSelect?: () => void;
}) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex min-h-11 w-full items-center gap-3 rounded-xl border px-3 py-2 text-left text-sm transition-colors sm:px-4",
        OPTION_STATE_CLASSES[state]
      )}
    >
      <span
        className={cn(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-black",
          OPTION_LETTER_CLASSES[state]
        )}
      >
        {LETTERS[index]}
      </span>
      <span className="min-w-0 flex-1 leading-snug">{t(`bq.q${qid}.o${index + 1}`)}</span>
      {state === "correct" && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />}
      {state === "wrong" && <XCircle className="h-5 w-5 shrink-0 text-rose-400" />}
    </button>
  );
}

function BqExplanation({ qid }: { qid: number }) {
  const { t } = useI18n();
  return (
    <div className="flex gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 sm:p-4">
      <Lightbulb className="h-5 w-5 shrink-0 text-amber-300" />
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wide text-amber-300">{t("bq.explanation")}</p>
        <p className="mt-1 text-sm leading-relaxed text-foreground/90">{t(`bq.q${qid}.e`)}</p>
      </div>
    </div>
  );
}

function BqEmpty() {
  const { t } = useI18n();
  return (
    <div className="rounded-2xl border border-dashed border-border/60 bg-card/40 p-8 text-center">
      <Filter className="mx-auto h-8 w-8 text-muted-foreground" />
      <h3 className="mt-2 text-base font-bold">{t("bq.empty.title")}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{t("bq.empty.body")}</p>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function BoardQuestions() {
  const { t } = useI18n();
  const { addXp } = useGame();

  // Filters
  const [stdFilter, setStdFilter] = useState<BqStd | "all">("all");
  const [topicFilter, setTopicFilter] = useState<BqTopicId | "all">("all");
  const [diffFilter, setDiffFilter] = useState<BqDifficulty | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [bookmarks, setBookmarks] = useState<Set<number>>(() => new Set());

  // Practice mode
  const [practiceIndex, setPracticeIndex] = useState(0);
  const [practiceSelected, setPracticeSelected] = useState<Record<number, number>>({});
  const [practiceChecked, setPracticeChecked] = useState<Record<number, boolean>>({});

  // Exam mode
  const [examPhase, setExamPhase] = useState<"intro" | "active" | "results">("intro");
  const [examQids, setExamQids] = useState<number[]>([]);
  const [examAnswers, setExamAnswers] = useState<Record<number, number>>({});
  const [examTime, setExamTime] = useState<number | null>(null);
  const [examResult, setExamResult] = useState<BqExamResult | null>(null);
  const xpAwardedRef = useRef(false);

  // Load persisted bookmarks after mount (hydration-safe).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(BOOKMARK_KEY);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;
      // Deferred to an async callback so no setState runs synchronously in the effect pass.
      setTimeout(
        () => setBookmarks(new Set(parsed.filter((n): n is number => typeof n === "number"))),
        0
      );
    } catch {}
  }, []);

  const persistBookmarks = (next: Set<number>) => {
    try {
      localStorage.setItem(BOOKMARK_KEY, JSON.stringify(Array.from(next)));
    } catch {}
  };

  const toggleBookmark = useCallback(
    (qid: number) => {
      const next = new Set(bookmarks);
      if (next.has(qid)) {
        next.delete(qid);
        toast.info(t("bq.toast.bmOff"));
      } else {
        next.add(qid);
        toast.info(t("bq.toast.bmOn"));
      }
      setBookmarks(next);
      persistBookmarks(next);
    },
    [bookmarks, t]
  );

  // ── Filtering ───────────────────────────────────────────────────────────────

  // Search runs against the English source text (noted in the UI).
  const matchesSearch = useCallback(
    (q: BqQuestion, term: string): boolean => {
      if (term === "") return true;
      const text = [
        bqEn[`bq.q${q.id}`],
        bqEn[`bq.q${q.id}.o1`],
        bqEn[`bq.q${q.id}.o2`],
        bqEn[`bq.q${q.id}.o3`],
        bqEn[`bq.q${q.id}.o4`],
      ]
        .join(" ")
        .toLowerCase();
      return text.includes(term);
    },
    []
  );

  const filtered = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    return QUESTIONS.filter((q) => {
      if (stdFilter !== "all" && q.std !== stdFilter) return false;
      if (topicFilter !== "all" && q.topic !== topicFilter) return false;
      if (diffFilter !== "all" && q.difficulty !== diffFilter) return false;
      if (bookmarkedOnly && !bookmarks.has(q.id)) return false;
      return matchesSearch(q, term);
    });
  }, [stdFilter, topicFilter, diffFilter, bookmarkedOnly, bookmarks, searchQuery, matchesSearch]);

  // Topics available within the current (topic-agnostic) filter set.
  const availableTopics = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    const ids: BqTopicId[] = [];
    for (const q of QUESTIONS) {
      if (stdFilter !== "all" && q.std !== stdFilter) continue;
      if (diffFilter !== "all" && q.difficulty !== diffFilter) continue;
      if (bookmarkedOnly && !bookmarks.has(q.id)) continue;
      if (!matchesSearch(q, term)) continue;
      if (!ids.includes(q.topic)) ids.push(q.topic);
    }
    return ids;
  }, [stdFilter, diffFilter, bookmarkedOnly, bookmarks, searchQuery, matchesSearch]);

  // Reset the topic filter when it is no longer part of the filtered set.
  useEffect(() => {
    if (topicFilter !== "all" && !availableTopics.includes(topicFilter)) {
      setTimeout(() => setTopicFilter("all"), 0);
    }
  }, [availableTopics, topicFilter]);

  const filteredMarks = useMemo(() => filtered.reduce((sum, q) => sum + q.marks, 0), [filtered]);
  const examMinutes = Math.max(1, Math.round((filteredMarks * SECONDS_PER_MARK) / 60));

  // Reset practice position when the filter set changes.
  useEffect(() => {
    setTimeout(() => setPracticeIndex(0), 0);
  }, [stdFilter, topicFilter, diffFilter, bookmarkedOnly, searchQuery]);

  // ── Practice mode ───────────────────────────────────────────────────────────

  const practicePos = Math.min(practiceIndex, Math.max(0, filtered.length - 1));
  const currentQ = filtered.length > 0 ? (filtered[practicePos] ?? null) : null;
  const isChecked = currentQ ? (practiceChecked[currentQ.id] ?? false) : false;
  const selectedOpt = currentQ ? (practiceSelected[currentQ.id] ?? null) : null;
  const isCorrect = currentQ ? selectedOpt === currentQ.correctIndex : false;
  const practicePct = filtered.length > 0 ? Math.round(((practicePos + 1) / filtered.length) * 100) : 0;

  const practiceCorrectCount = useMemo(
    () =>
      filtered.filter(
        (q) => (practiceChecked[q.id] ?? false) && (practiceSelected[q.id] ?? -1) === q.correctIndex
      ).length,
    [filtered, practiceChecked, practiceSelected]
  );

  const restartPractice = () => {
    setPracticeIndex(0);
    setPracticeSelected({});
    setPracticeChecked({});
  };

  // ── Exam mode ───────────────────────────────────────────────────────────────

  const examTotalMarks = useMemo(
    () => examQids.reduce((sum, id) => sum + (QUESTION_BY_ID.get(id)?.marks ?? 0), 0),
    [examQids]
  );
  const examAnsweredCount = Object.values(examAnswers).length;

  const startExam = () => {
    if (filtered.length === 0) {
      toast.error(t("bq.exam.empty"));
      return;
    }
    setExamQids(filtered.map((q) => q.id));
    setExamAnswers({});
    setExamResult(null);
    xpAwardedRef.current = false;
    setExamTime(filteredMarks * SECONDS_PER_MARK);
    setExamPhase("active");
  };

  const retakeExam = () => {
    setExamPhase("intro");
    setExamQids([]);
    setExamAnswers({});
    setExamTime(null);
    setExamResult(null);
  };

  const submitExam = useCallback(
    (auto: boolean) => {
      if (xpAwardedRef.current) return;
      xpAwardedRef.current = true;
      if (auto) toast.warning(t("bq.exam.timeUpToast"));

      const items: BqReviewItem[] = [];
      for (const id of examQids) {
        const q = QUESTION_BY_ID.get(id);
        if (q) items.push({ q, chosen: examAnswers[id] ?? null });
      }
      const gotMarks = items.reduce((s, it) => s + (it.chosen === it.q.correctIndex ? it.q.marks : 0), 0);
      const totalMarks = items.reduce((s, it) => s + it.q.marks, 0);
      const correctCount = items.filter((it) => it.chosen === it.q.correctIndex).length;
      const percent = totalMarks > 0 ? Math.round((gotMarks / totalMarks) * 100) : 0;

      const statMap = new Map<BqTopicId, BqTopicStat>();
      for (const it of items) {
        const stat = statMap.get(it.q.topic) ?? { topic: it.q.topic, got: 0, total: 0 };
        stat.total += it.q.marks;
        if (it.chosen === it.q.correctIndex) stat.got += it.q.marks;
        statMap.set(it.q.topic, stat);
      }

      setExamResult({
        totalMarks,
        gotMarks,
        correctCount,
        percent,
        topicStats: Array.from(statMap.values()),
        items,
      });
      setExamPhase("results");

      const xp = correctCount * XP_PER_CORRECT;
      addXp(xp);
      toast.success(t("bq.exam.submittedToast", { xp }));
    },
    [examAnswers, examQids, addXp, t]
  );

  // Soft countdown — auto-submit when time runs out.
  useEffect(() => {
    if (examPhase !== "active") return;
    const id = window.setInterval(() => {
      setExamTime((s) => (s === null ? s : Math.max(0, s - 1)));
    }, 1000);
    return () => window.clearInterval(id);
  }, [examPhase]);

  useEffect(() => {
    if (examPhase === "active" && examTime === 0) setTimeout(() => submitExam(true), 0);
  }, [examPhase, examTime, submitExam]);

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-3 sm:items-center">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-cyan-500/10 ring-1 ring-violet-400/40">
          <BookOpen className="h-6 w-6 text-violet-300" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight">{t("module.board-questions.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("bq.header.lead")}</p>
        </div>
      </div>

      {/* Filters */}
      <section
        aria-label={t("bq.filters.title")}
        className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Filter className="h-4 w-4 text-violet-300" />
            {t("bq.filters.title")}
          </div>
          <span className="rounded-full border border-border/60 bg-background/40 px-3 py-1 text-xs text-muted-foreground">
            {t("bq.filters.count", { shown: filtered.length, total: QUESTIONS.length })}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Standard */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
              {t("bq.filters.std")}
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {STD_FILTERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStdFilter(s)}
                  className={cn(
                    "min-h-11 min-w-0 rounded-xl border px-1 text-xs font-bold transition-colors",
                    stdFilter === s
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border/60 bg-background/40 text-muted-foreground hover:bg-background/70"
                  )}
                >
                  {s === "all" ? t("bq.filters.stdAll") : t("bq.badge.std", { n: s })}
                </button>
              ))}
            </div>
          </div>

          {/* Topic */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
              {t("bq.filters.topic")}
            </label>
            <Select value={topicFilter} onValueChange={(v) => setTopicFilter(v as BqTopicId | "all")}>
              <SelectTrigger className="h-11 w-full" aria-label={t("bq.filters.topic")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("bq.topic.all")}</SelectItem>
                {availableTopics.map((tid) => (
                  <SelectItem key={tid} value={tid}>
                    {t(`bq.topic.${tid}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Difficulty */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
              {t("bq.filters.difficulty")}
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {DIFF_FILTERS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDiffFilter(d)}
                  className={cn(
                    "min-h-11 min-w-0 rounded-xl border px-1 text-xs font-bold transition-colors",
                    diffFilter === d
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border/60 bg-background/40 text-muted-foreground hover:bg-background/70"
                  )}
                >
                  {t(`bq.diff.${d}`)}
                </button>
              ))}
            </div>
          </div>

          {/* Search + bookmark toggle */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
              {t("bq.filters.search")}
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("bq.filters.searchPlaceholder")}
                className="h-11 pl-9"
              />
            </div>
            <button
              type="button"
              onClick={() => setBookmarkedOnly((v) => !v)}
              aria-pressed={bookmarkedOnly}
              className={cn(
                "flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium transition-colors",
                bookmarkedOnly
                  ? "border-amber-500/60 bg-amber-500/10 text-amber-300"
                  : "border-border/60 bg-background/40 text-muted-foreground hover:bg-background/70"
              )}
            >
              <Star className={cn("h-4 w-4", bookmarkedOnly && "fill-amber-400 text-amber-400")} />
              {t("bq.filters.bookmarkedOnly")}
            </button>
            <p className="text-[11px] leading-snug text-muted-foreground">{t("bq.filters.searchNote")}</p>
          </div>
        </div>
      </section>

      {/* Mode tabs */}
      <Tabs defaultValue="practice">
        <TabsList className="grid h-auto w-full grid-cols-2 rounded-xl p-1">
          <TabsTrigger value="practice" className="min-h-11 gap-2 rounded-lg py-1.5">
            <BookOpen className="h-4 w-4 shrink-0" />
            <span className="flex min-w-0 flex-col items-start leading-tight">
              <span className="text-sm font-bold">{t("bq.tab.practice")}</span>
              <span className="hidden truncate text-[10px] font-normal text-muted-foreground sm:block">
                {t("bq.tab.practiceHint")}
              </span>
            </span>
          </TabsTrigger>
          <TabsTrigger value="exam" className="min-h-11 gap-2 rounded-lg py-1.5">
            <ClipboardList className="h-4 w-4 shrink-0" />
            <span className="flex min-w-0 flex-col items-start leading-tight">
              <span className="text-sm font-bold">{t("bq.tab.exam")}</span>
              <span className="hidden truncate text-[10px] font-normal text-muted-foreground sm:block">
                {t("bq.tab.examHint")}
              </span>
            </span>
          </TabsTrigger>
        </TabsList>

        {/* ── Practice ──────────────────────────────────────────────────────── */}
        <TabsContent value="practice" className="mt-4">
          {filtered.length === 0 ? (
            <BqEmpty />
          ) : (
            <div className="space-y-4">
              {/* Progress bar */}
              <div className="flex items-center gap-3">
                <Progress
                  value={practicePct}
                  className="h-2 flex-1"
                  aria-label={t("bq.practice.progress", { n: practicePos + 1, total: filtered.length })}
                />
                <span className="whitespace-nowrap text-xs font-medium text-muted-foreground">
                  {t("bq.practice.progress", { n: practicePos + 1, total: filtered.length })}
                </span>
              </div>

              {currentQ && (
                <motion.div
                  key={currentQ.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      <BqBadges q={currentQ} />
                    </div>
                    <BqBookmarkButton qid={currentQ.id} bookmarks={bookmarks} onToggle={toggleBookmark} />
                  </div>
                  <p className="mt-3 text-base font-semibold leading-relaxed sm:text-lg">
                    {t(`bq.q${currentQ.id}`)}
                  </p>
                  <div className="mt-4 grid gap-2">
                    {LETTERS.map((_, i) => {
                      let state: BqOptionState = "neutral";
                      if (!isChecked) {
                        state = selectedOpt === i ? "selected" : "neutral";
                      } else if (currentQ.correctIndex === i) {
                        state = "correct";
                      } else if (selectedOpt === i) {
                        state = "wrong";
                      }
                      return (
                        <BqOptionButton
                          key={i}
                          qid={currentQ.id}
                          index={i}
                          state={state}
                          onSelect={() =>
                            setPracticeSelected((prev) => ({ ...prev, [currentQ.id]: i }))
                          }
                        />
                      );
                    })}
                  </div>

                  {isChecked && (
                    <div className="mt-4 space-y-3">
                      <div
                        className={cn(
                          "flex flex-wrap items-center gap-2 rounded-xl border p-3 text-sm font-bold",
                          isCorrect
                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                            : "border-rose-500/40 bg-rose-500/10 text-rose-300"
                        )}
                      >
                        {isCorrect ? (
                          <CheckCircle2 className="h-5 w-5 shrink-0" />
                        ) : (
                          <XCircle className="h-5 w-5 shrink-0" />
                        )}
                        <span>{isCorrect ? t("bq.practice.correct") : t("bq.practice.wrong")}</span>
                        {!isCorrect && (
                          <span className="text-foreground">
                            {t(`bq.q${currentQ.id}.o${currentQ.correctIndex + 1}`)}
                          </span>
                        )}
                      </div>
                      <BqExplanation qid={currentQ.id} />
                    </div>
                  )}
                </motion.div>
              )}

              {/* Navigation */}
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  className="min-h-11"
                  onClick={() => setPracticeIndex((i) => Math.max(0, i - 1))}
                  disabled={practicePos === 0}
                >
                  <ChevronLeft className="h-4 w-4" />
                  {t("bq.practice.prev")}
                </Button>
                {!isChecked ? (
                  <Button
                    className="min-h-11 flex-1"
                    onClick={() =>
                      currentQ && setPracticeChecked((prev) => ({ ...prev, [currentQ.id]: true }))
                    }
                    disabled={selectedOpt === null}
                  >
                    {t("bq.practice.check")}
                  </Button>
                ) : (
                  practicePos < filtered.length - 1 && (
                    <Button
                      className="min-h-11 flex-1"
                      onClick={() => setPracticeIndex((i) => Math.min(filtered.length - 1, i + 1))}
                    >
                      {t("bq.practice.next")}
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  )
                )}
                {selectedOpt === null && !isChecked && (
                  <p className="w-full text-xs text-muted-foreground">{t("bq.practice.checkHint")}</p>
                )}
              </div>

              {/* Set complete */}
              {isChecked && currentQ && practicePos === filtered.length - 1 && (
                <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/5 p-4 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-lg font-bold text-emerald-300">{t("bq.practice.doneTitle")}</h3>
                      <p className="text-sm text-muted-foreground">
                        {t("bq.practice.doneBody", { total: filtered.length })}
                      </p>
                      <p className="mt-1 text-sm font-semibold">
                        {t("bq.practice.doneScore", { c: practiceCorrectCount, total: filtered.length })}
                      </p>
                    </div>
                    <Button variant="outline" className="min-h-11" onClick={restartPractice}>
                      <RotateCcw className="h-4 w-4" />
                      {t("bq.practice.restart")}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </TabsContent>

        {/* ── Exam ────────────────────────────────────────────────────────────── */}
        <TabsContent value="exam" className="mt-4">
          {examPhase === "intro" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-border/60 bg-card/60 p-6 text-center backdrop-blur sm:p-8">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500/20 to-rose-500/10 ring-1 ring-amber-400/40">
                  <ClipboardList className="h-6 w-6 text-amber-300" />
                </div>
                <h2 className="mt-3 text-xl font-bold">{t("bq.exam.intro.title")}</h2>
                <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                  {t("bq.exam.intro.body", { n: filtered.length, marks: filteredMarks, mins: examMinutes })}
                </p>
                <Button className="mt-4 min-h-11" onClick={startExam} disabled={filtered.length === 0}>
                  {t("bq.exam.start")}
                </Button>
              </div>
              {filtered.length === 0 && <BqEmpty />}
            </div>
          )}

          {examPhase === "active" && (
            <div className="space-y-4">
              {/* Sticky status bar */}
              <div className="sticky top-2 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-border/60 bg-card/90 px-3 py-2.5 backdrop-blur sm:gap-3 sm:px-4">
                <span
                  aria-label={t("bq.exam.timerLabel")}
                  className={cn(
                    "flex min-h-9 items-center gap-1.5 rounded-full border px-3 font-mono text-sm font-bold",
                    (examTime ?? 0) <= 60
                      ? "border-rose-500/50 bg-rose-500/10 text-rose-300"
                      : "border-amber-500/40 bg-amber-500/10 text-amber-300"
                  )}
                >
                  <Timer className="h-4 w-4" />
                  {formatClock(examTime ?? 0)}
                </span>
                <span className="rounded-full border border-border/60 bg-background/40 px-3 py-1.5 text-xs font-semibold text-muted-foreground">
                  {t("bq.exam.marksLabel")}: {examTotalMarks}
                </span>
                <span className="rounded-full border border-border/60 bg-background/40 px-3 py-1.5 text-xs font-semibold text-muted-foreground">
                  {t("bq.exam.answered", { n: examAnsweredCount, total: examQids.length })}
                </span>
                <Button className="ml-auto min-h-11" onClick={() => submitExam(false)}>
                  {t("bq.exam.submit")}
                </Button>
              </div>

              {examQids.map((id, i) => {
                const q = QUESTION_BY_ID.get(id);
                if (!q) return null;
                const chosen = examAnswers[id] ?? null;
                return (
                  <div
                    key={id}
                    className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-primary/15 px-2 py-0.5 text-[11px] font-black text-primary">
                          {t("bq.exam.qNum", { n: i + 1 })}
                        </span>
                        <BqBadges q={q} />
                      </div>
                      <BqBookmarkButton qid={id} bookmarks={bookmarks} onToggle={toggleBookmark} />
                    </div>
                    <p className="mt-3 text-base font-semibold leading-relaxed">{t(`bq.q${q.id}`)}</p>
                    <div className="mt-4 grid gap-2">
                      {LETTERS.map((_, optIdx) => (
                        <BqOptionButton
                          key={optIdx}
                          qid={q.id}
                          index={optIdx}
                          state={chosen === optIdx ? "selected" : "neutral"}
                          onSelect={() => setExamAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {examPhase === "results" && examResult && (
            <div className="space-y-4">
              {/* Score sheet */}
              <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
                <h2 className="text-lg font-bold">{t("bq.exam.resultsTitle")}</h2>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-primary/40 bg-primary/5 p-4 text-center">
                    <div className="text-2xl font-black text-primary">
                      {examResult.gotMarks} / {examResult.totalMarks}
                    </div>
                    <div className="mt-1 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                      {t("bq.exam.scoreMarks")}
                    </div>
                  </div>
                  <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-4 text-center">
                    <div className="text-2xl font-black text-emerald-300">{examResult.percent}%</div>
                    <div className="mt-1 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                      {t("bq.exam.scorePercent")}
                    </div>
                  </div>
                  <div className="rounded-xl border border-sky-500/40 bg-sky-500/5 p-4 text-center">
                    <div className="text-2xl font-black text-sky-300">
                      {examResult.correctCount} / {examResult.items.length}
                    </div>
                    <div className="mt-1 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                      {t("bq.exam.scoreCorrect")}
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-sm font-bold text-amber-300">
                    {t("bq.exam.xpEarned", { n: examResult.correctCount * XP_PER_CORRECT })}
                  </span>
                  <Button variant="outline" className="min-h-11" onClick={retakeExam}>
                    <RotateCcw className="h-4 w-4" />
                    {t("bq.exam.retake")}
                  </Button>
                </div>
              </div>

              {/* Per-topic breakdown */}
              <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
                <h3 className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                  {t("bq.exam.byTopic")}
                </h3>
                <div className="mt-3 space-y-3">
                  {examResult.topicStats.map((stat) => (
                    <div key={stat.topic}>
                      <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                        <span className="min-w-0 truncate font-semibold">
                          {t(`bq.topic.${stat.topic}`)}
                        </span>
                        <span className="shrink-0 font-mono text-muted-foreground">
                          {t("bq.exam.topicStat", { got: stat.got, total: stat.total })}
                        </span>
                      </div>
                      <Progress
                        value={stat.total > 0 ? Math.round((stat.got / stat.total) * 100) : 0}
                        className="h-2"
                        aria-label={t(`bq.topic.${stat.topic}`)}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Full review */}
              <div className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
                <h3 className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                  {t("bq.exam.review")}
                </h3>
                <div className="mt-3 max-h-96 space-y-3 overflow-y-auto pr-1">
                  {examResult.items.map((it) => {
                    const right = it.chosen === it.q.correctIndex;
                    const statusCls =
                      it.chosen === null
                        ? "border-border/60 bg-background/40 text-muted-foreground"
                        : right
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                          : "border-rose-500/40 bg-rose-500/10 text-rose-300";
                    const statusText =
                      it.chosen === null
                        ? t("bq.exam.notAnswered")
                        : right
                          ? t("bq.exam.statusCorrect")
                          : t("bq.exam.statusWrong");
                    return (
                      <div
                        key={it.q.id}
                        className="rounded-xl border border-border/60 bg-background/30 p-3 sm:p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                            <BqBadges q={it.q} marks={false} />
                          </div>
                          <span
                            className={cn(
                              "shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-bold",
                              statusCls
                            )}
                          >
                            {statusText}
                          </span>
                        </div>
                        <p className="mt-2 text-sm font-semibold leading-relaxed">
                          {t(`bq.q${it.q.id}`)}
                        </p>
                        <div className="mt-2 space-y-1 text-xs">
                          <p
                            className={cn(
                              it.chosen === null
                                ? "text-muted-foreground"
                                : right
                                  ? "text-emerald-300"
                                  : "text-rose-300"
                            )}
                          >
                            {it.chosen === null
                              ? t("bq.exam.notAnswered")
                              : t("bq.exam.yourAnswer", {
                                  opt: t(`bq.q${it.q.id}.o${it.chosen + 1}`),
                                })}
                          </p>
                          <p className="font-semibold text-emerald-300">
                            {t("bq.exam.rightAnswer", {
                              opt: t(`bq.q${it.q.id}.o${it.q.correctIndex + 1}`),
                            })}
                          </p>
                        </div>
                        <div className="mt-2">
                          <BqExplanation qid={it.q.id} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
