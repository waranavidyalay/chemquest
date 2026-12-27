"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Swords,
  Brain,
  Zap,
  Clock,
  Trophy,
  RotateCcw,
  Check,
  X,
  Flame,
  Bot,
  User,
  Sparkles,
  ChevronRight,
  ChevronDown,
  BookOpen,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { useGame } from "@/store/game";
import { toast } from "sonner";
import { QUIZ_QUESTIONS, type QuizQuestion } from "@/lib/chem/quiz";

/* ============================================================
 * Quiz Battle — Module E (PvP / AI chemistry trivia duel)
 * Player vs "Dr. Entropy" across 5 questions.
 *
 * Enhancements (Task 14):
 *  - Topic filter pills on setup screen (stacks with difficulty)
 *  - Streak bonus (+25 every 3-in-a-row) with flying "+25 STREAK!" animation
 *  - Progress dots alongside the progress bar
 *  - Collapsible "Review All Questions" explanations library on result screen
 *  - Dr. Entropy speech-bubble taunts (rotating, 1.5s flash)
 *  - "Rematch (same topic)" quick-replay button
 * ========================================================== */

type Phase = "setup" | "battle" | "result";
type Difficulty = 1 | 2 | 3;
type QStage = "answering" | "revealing" | "done";
type TopicFilter = "all" | QuizQuestion["topic"];

const DIFF_CONFIG: Record<Difficulty, { label: string; aiPct: number; blurb: string }> = {
  1: { label: "Easy", aiPct: 0.55, blurb: "Dr. Entropy is warming up — ~55% accuracy." },
  2: { label: "Medium", aiPct: 0.7, blurb: "Dr. Entropy is focused — ~70% accuracy." },
  3: { label: "Hard", aiPct: 0.82, blurb: "Dr. Entropy is ruthless — ~82% accuracy." },
};

const QUESTION_TIME = 15;
const HP_MAX = 100;
const HP_LOSS = 18;
const BASE_POINTS = 100;
const TIME_BONUS_MAX = 80;
const STREAK_BONUS = 25;
const STREAK_EVERY = 3;

const TOPIC_FILTERS: { id: TopicFilter; label: string; activeStyle: string }[] = [
  { id: "all", label: "All", activeStyle: "border-amber-500/50 bg-amber-500/15 text-amber-200" },
  { id: "elements", label: "Elements", activeStyle: "border-emerald-500/50 bg-emerald-500/15 text-emerald-200" },
  { id: "atoms", label: "Atoms", activeStyle: "border-amber-500/50 bg-amber-500/15 text-amber-200" },
  { id: "bonds", label: "Bonds", activeStyle: "border-violet-500/50 bg-violet-500/15 text-violet-200" },
  { id: "reactions", label: "Reactions", activeStyle: "border-rose-500/50 bg-rose-500/15 text-rose-200" },
];

const TOPIC_STYLE: Record<QuizQuestion["topic"], string> = {
  elements: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
  atoms: "bg-amber-500/15 text-amber-300 border-amber-500/40",
  bonds: "bg-violet-500/15 text-violet-300 border-violet-500/40",
  reactions: "bg-rose-500/15 text-rose-300 border-rose-500/40",
};

/* Dr. Entropy's rotating taunts. Picked by outcome category. */
const AI_TAUNTS: Record<
  "aiCorrect" | "aiWrong" | "playerWrong" | "playerCorrect",
  string[]
> = {
  aiCorrect: ["Too easy, alchemist!", "Predictable.", "My circuits approve."],
  aiWrong: ["Impossible!", "Anomaly detected!", "Recalibrating..."],
  playerWrong: ["Entropy wins this round.", "Chaos prevails.", "As expected."],
  playerCorrect: ["Lucky guess.", "Hmph. A fluke.", "Beginner's luck."],
};

function pickTaunt(list: string[]): string {
  return list[Math.floor(Math.random() * list.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Pick 5 questions filtered by BOTH topic (optional) and difficulty.
 * Falls back gracefully:
 *   - topic-only pool if topic+difficulty combo has < 5
 *   - all questions if no pool has >= 5 (shouldn't happen with 40-q dataset)
 */
function buildQuestions(difficulty: Difficulty, topic: TopicFilter): QuizQuestion[] {
  let pool = QUIZ_QUESTIONS;
  if (topic !== "all") {
    const byTopic = QUIZ_QUESTIONS.filter((q) => q.topic === topic);
    if (byTopic.length > 0) pool = byTopic;
  }
  const byDiff = pool.filter((q) => q.difficulty === difficulty);
  const finalPool = byDiff.length >= 5 ? byDiff : pool;
  // Shuffle
  const shuffled = [...finalPool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, 5);
}

function pickWrongIndex(q: QuizQuestion): number {
  const wrong = [0, 1, 2, 3].filter((i) => i !== q.answer);
  return wrong[Math.floor(Math.random() * wrong.length)];
}

/** Flame color intensifies amber → orange → rose as streak grows. */
function streakFlameColor(streak: number): string {
  if (streak >= 6) return "text-rose-400";
  if (streak >= 3) return "text-orange-400";
  return "text-amber-400";
}

/** Badge background matches the flame intensity tier. */
function streakFlameBg(streak: number): string {
  if (streak >= 6) return "bg-rose-500/15 text-rose-200";
  if (streak >= 3) return "bg-orange-500/15 text-orange-200";
  return "bg-amber-500/15 text-amber-200";
}

interface RoundResult {
  question: QuizQuestion;
  playerAnswer: number | null;
  aiAnswer: number | null;
  playerCorrect: boolean;
  aiCorrect: boolean;
  playerPoints: number;
  aiPoints: number;
}

interface FlyPoints {
  id: number;
  target: "player" | "ai";
  amount: number;
}

interface FlyStreak {
  id: number;
}

export function QuizBattle() {
  const { addXp, grantAtoms, recordQuizWin } = useGame();

  const [phase, setPhase] = useState<Phase>("setup");
  const [difficulty, setDifficulty] = useState<Difficulty>(2);
  const [topic, setTopic] = useState<TopicFilter>("all");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [stage, setStage] = useState<QStage>("answering");
  const [playerAnswer, setPlayerAnswer] = useState<number | null>(null);
  const [aiAnswer, setAiAnswer] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIME);
  const [playerScore, setPlayerScore] = useState(0);
  const [aiScore, setAiScore] = useState(0);
  const [playerHP, setPlayerHP] = useState(HP_MAX);
  const [aiHP, setAiHP] = useState(HP_MAX);
  const [playerStreak, setPlayerStreak] = useState(0);
  const [aiStreak, setAiStreak] = useState(0);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [flyPoints, setFlyPoints] = useState<FlyPoints | null>(null);
  const [flyStreak, setFlyStreak] = useState<FlyStreak | null>(null);
  const [aiTaunt, setAiTaunt] = useState<string | null>(null);
  const [showVS, setShowVS] = useState(false);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const aiTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flyIdRef = useRef(0);
  const stageRef = useRef(stage);
  const timeLeftRef = useRef(QUESTION_TIME);
  const rewardedRef = useRef(false);
  const playerStreakRef = useRef(0);
  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  const currentQ = questions[idx];

  const clearTimers = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (aiTimeoutRef.current) {
      clearTimeout(aiTimeoutRef.current);
      aiTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  /* ---- Per-question countdown timer (also handles timeout) ----
     Uses a ref mirror of timeLeft so the interval callback can decide
     when to fire the timeout transition without calling setState in
     the effect body or inside a setState updater. */
  useEffect(() => {
    if (phase !== "battle" || stage !== "answering") return;
    timeLeftRef.current = QUESTION_TIME;
    timerRef.current = setInterval(() => {
      const next = timeLeftRef.current - 1;
      timeLeftRef.current = next;
      setTimeLeft(next);
      if (next <= 0) {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        // Player ran out of time — lock as no-answer and reveal.
        setPlayerAnswer(null);
        setStage("revealing");
      }
    }, 1000);
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [phase, stage, idx]);

  const answerPlayer = useCallback((i: number) => {
    if (stageRef.current !== "answering") return;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setPlayerAnswer(i);
    setStage("revealing");
  }, []);

  /* ---- AI answers after a short random delay during reveal ----
     Also computes the player's streak bonus (+25 every 3-in-a-row)
     and selects a Dr. Entropy taunt based on the outcome. */
  useEffect(() => {
    if (phase !== "battle" || stage !== "revealing") return;
    if (!currentQ) return;
    const cfg = DIFF_CONFIG[difficulty];
    const delay = 800 + Math.random() * 1700; // 0.8s – 2.5s

    aiTimeoutRef.current = setTimeout(() => {
      const aiCorrect = Math.random() < cfg.aiPct;
      const aiAns = aiCorrect ? currentQ.answer : pickWrongIndex(currentQ);
      const playerCorrect = playerAnswer === currentQ.answer;

      let playerPoints = 0;
      if (playerCorrect) {
        const bonus = Math.round((timeLeft / QUESTION_TIME) * TIME_BONUS_MAX);
        playerPoints = BASE_POINTS + bonus;
      }
      const aiPoints = aiCorrect ? BASE_POINTS : 0;

      // Streak tracking — use a ref mirror so the closure always sees
      // the latest streak without re-triggering this effect.
      const newPlayerStreak = playerCorrect ? playerStreakRef.current + 1 : 0;
      playerStreakRef.current = newPlayerStreak;
      const streakBonus =
        playerCorrect &&
        newPlayerStreak >= STREAK_EVERY &&
        newPlayerStreak % STREAK_EVERY === 0
          ? STREAK_BONUS
          : 0;

      if (playerPoints > 0) {
        setPlayerScore((s) => s + playerPoints);
        flyIdRef.current += 1;
        setFlyPoints({ id: flyIdRef.current, target: "player", amount: playerPoints });
      }
      if (streakBonus > 0) {
        setPlayerScore((s) => s + streakBonus);
        flyIdRef.current += 1;
        setFlyStreak({ id: flyIdRef.current });
      }
      if (aiPoints > 0) {
        setAiScore((s) => s + aiPoints);
        flyIdRef.current += 1;
        setFlyPoints({ id: flyIdRef.current, target: "ai", amount: aiPoints });
      }
      if (!playerCorrect) setPlayerHP((h) => Math.max(0, h - HP_LOSS));
      if (!aiCorrect) setAiHP((h) => Math.max(0, h - HP_LOSS));
      setPlayerStreak(newPlayerStreak);
      setAiStreak((s) => (aiCorrect ? s + 1 : 0));
      setAiAnswer(aiAns);
      setResults((r) => [
        ...r,
        {
          question: currentQ,
          playerAnswer,
          aiAnswer: aiAns,
          playerCorrect,
          aiCorrect,
          playerPoints: playerPoints + streakBonus,
          aiPoints,
        },
      ]);

      // Pick Dr. Entropy taunt (4 mutually-exclusive outcome buckets).
      let taunt: string;
      if (aiCorrect && !playerCorrect) taunt = pickTaunt(AI_TAUNTS.aiCorrect);
      else if (!aiCorrect && playerCorrect) taunt = pickTaunt(AI_TAUNTS.aiWrong);
      else if (!playerCorrect) taunt = pickTaunt(AI_TAUNTS.playerWrong);
      else taunt = pickTaunt(AI_TAUNTS.playerCorrect);
      setAiTaunt(taunt);

      setStage("done");
    }, delay);

    return () => {
      if (aiTimeoutRef.current) {
        clearTimeout(aiTimeoutRef.current);
        aiTimeoutRef.current = null;
      }
    };
  }, [phase, stage, idx, currentQ, difficulty, playerAnswer, timeLeft]);

  /* ---- Clear fly-points after the animation ---- */
  useEffect(() => {
    if (!flyPoints) return;
    const t = setTimeout(() => setFlyPoints(null), 1200);
    return () => clearTimeout(t);
  }, [flyPoints]);

  /* ---- Clear streak-bonus fly after the animation ---- */
  useEffect(() => {
    if (!flyStreak) return;
    const t = setTimeout(() => setFlyStreak(null), 1400);
    return () => clearTimeout(t);
  }, [flyStreak]);

  /* ---- Clear AI taunt bubble after a brief 1.5s flash ---- */
  useEffect(() => {
    if (!aiTaunt) return;
    const t = setTimeout(() => setAiTaunt(null), 1500);
    return () => clearTimeout(t);
  }, [aiTaunt]);

  const nextQuestion = useCallback(() => {
    if (idx + 1 >= questions.length) {
      setPhase("result");
    } else {
      setIdx((i) => i + 1);
      setPlayerAnswer(null);
      setAiAnswer(null);
      setTimeLeft(QUESTION_TIME);
      setStage("answering");
    }
  }, [idx, questions.length]);

  /* ---- Award rewards on result (fires once via ref guard) ---- */
  useEffect(() => {
    if (phase !== "result") return;
    if (rewardedRef.current) return;
    rewardedRef.current = true;
    const playerWon = playerScore > aiScore;
    const draw = playerScore === aiScore;
    if (playerWon) {
      recordQuizWin();
      addXp(80);
      grantAtoms(40);
      toast.success("Victory! You bested Dr. Entropy", {
        description: `+80 XP · +40 Atoms · Final ${playerScore} vs ${aiScore}`,
      });
    } else if (draw) {
      toast("Draw! A perfectly balanced duel.", {
        description: `Both scored ${playerScore}. Rematch to break the tie.`,
      });
    } else {
      toast("Defeated by Dr. Entropy — try again!", {
        description: `Final ${playerScore} vs ${aiScore}. Study up and redeem yourself.`,
      });
    }
  }, [phase, playerScore, aiScore, recordQuizWin, addXp, grantAtoms]);

  const beginDuel = useCallback(
    (diff: Difficulty, top: TopicFilter) => {
      clearTimers();
      const qs = buildQuestions(diff, top);
      setQuestions(qs);
      setDifficulty(diff);
      setTopic(top);
      setIdx(0);
      setStage("answering");
      setPlayerAnswer(null);
      setAiAnswer(null);
      setTimeLeft(QUESTION_TIME);
      setPlayerScore(0);
      setAiScore(0);
      setPlayerHP(HP_MAX);
      setAiHP(HP_MAX);
      setPlayerStreak(0);
      setAiStreak(0);
      setResults([]);
      setFlyPoints(null);
      setFlyStreak(null);
      setAiTaunt(null);
      playerStreakRef.current = 0;
      rewardedRef.current = false;
      setShowVS(true);
      setPhase("battle");
      window.setTimeout(() => setShowVS(false), 1400);
    },
    [clearTimers]
  );

  const rematch = useCallback(() => {
    beginDuel(difficulty, topic);
  }, [beginDuel, difficulty, topic]);

  const backToSetup = useCallback(() => {
    clearTimers();
    rewardedRef.current = false;
    setPhase("setup");
  }, [clearTimers]);

  /* ===================== SETUP SCREEN ===================== */
  if (phase === "setup") {
    return (
      <SetupScreen
        difficulty={difficulty}
        setDifficulty={setDifficulty}
        topic={topic}
        setTopic={setTopic}
        onBegin={beginDuel}
      />
    );
  }

  /* ===================== RESULT SCREEN ===================== */
  if (phase === "result") {
    return (
      <ResultScreen
        playerScore={playerScore}
        aiScore={aiScore}
        results={results}
        topic={topic}
        onRematch={rematch}
        onSetup={backToSetup}
      />
    );
  }

  /* ===================== BATTLE SCREEN ===================== */
  if (!currentQ) return null;
  const cfg = DIFF_CONFIG[difficulty];

  const playerStatus =
    stage !== "answering"
      ? playerAnswer === currentQ.answer
        ? "correct"
        : playerAnswer === null
        ? "timeout"
        : "wrong"
      : null;
  const aiStatus =
    stage === "done"
      ? aiAnswer === currentQ.answer
        ? "correct"
        : "wrong"
      : null;

  const battleProgress =
    ((idx + (stage === "done" ? 1 : 0)) / questions.length) * 100;

  return (
    <div className="relative space-y-5">
      {showVS && <VSSplash />}

      {/* Progress header — bar + per-question dots */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm">
            <Swords className="h-4 w-4 text-rose-400" />
            <span className="font-semibold">
              Question {idx + 1} of {questions.length}
            </span>
          </div>
          <Badge
            variant="outline"
            className="border-amber-500/40 bg-amber-500/10 text-amber-300"
          >
            {cfg.label} · AI {Math.round(cfg.aiPct * 100)}%
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Progress value={battleProgress} className="h-2 flex-1" />
          <div className="flex shrink-0 gap-1.5">
            {questions.map((_, i) => {
              const answered = i < idx || (i === idx && stage === "done");
              const current = i === idx && stage !== "done";
              return (
                <span
                  key={i}
                  className={cn(
                    "h-2 w-2 rounded-full transition-colors",
                    answered
                      ? "bg-emerald-500"
                      : current
                      ? "bg-amber-400 ring-2 ring-amber-400/30"
                      : "bg-muted"
                  )}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Contenders head-to-head */}
      <div className="grid gap-3 sm:grid-cols-2">
        <ContenderPanel
          name="You"
          role="Duelist"
          icon={User}
          tone="emerald"
          score={playerScore}
          hp={playerHP}
          streak={playerStreak}
          flyPoints={flyPoints && flyPoints.target === "player" ? flyPoints : null}
          flyStreak={flyStreak}
          thinking={stage === "answering"}
          status={playerStatus}
        />
        <ContenderPanel
          name="Dr. Entropy"
          role="AI Nemesis"
          icon={Bot}
          tone="rose"
          score={aiScore}
          hp={aiHP}
          streak={aiStreak}
          flyPoints={flyPoints && flyPoints.target === "ai" ? flyPoints : null}
          thinking={stage === "revealing"}
          status={aiStatus}
          taunt={aiTaunt}
        />
      </div>

      {/* Question card */}
      <Card className="relative overflow-hidden border-border/60 bg-card/60 p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <TopicBadge topic={currentQ.topic} />
          <TimerRing
            seconds={timeLeft}
            total={QUESTION_TIME}
            active={stage === "answering"}
          />
        </div>

        <h3 className="text-lg font-bold leading-snug sm:text-xl">
          {currentQ.q}
        </h3>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {currentQ.options.map((opt, i) => {
            const isPlayer = playerAnswer === i;
            const isAI = stage === "done" && aiAnswer === i;
            const isCorrect = currentQ.answer === i;

            let style =
              "border-border/60 bg-background/40 hover:border-primary/50 hover:bg-primary/5";
            if (stage !== "answering") {
              if (isCorrect)
                style =
                  "border-emerald-500/60 bg-emerald-500/15 text-emerald-100";
              else if (isPlayer)
                style = "border-rose-500/60 bg-rose-500/15 text-rose-100";
              else if (isAI)
                style = "border-rose-500/40 bg-rose-500/10 text-rose-200/80";
              else style = "border-border/40 bg-background/20 opacity-60";
            }

            return (
              <button
                key={i}
                disabled={stage !== "answering"}
                onClick={() => answerPlayer(i)}
                className={cn(
                  "relative flex min-h-[52px] items-center gap-3 rounded-xl border p-3 text-left text-sm font-medium transition-colors",
                  style
                )}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-background/60 text-xs font-bold">
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="flex-1">{opt}</span>
                {stage !== "answering" && isCorrect && (
                  <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                )}
                {stage !== "answering" && isPlayer && !isCorrect && (
                  <X className="h-4 w-4 shrink-0 text-rose-400" />
                )}
              </button>
            );
          })}
        </div>

        {/* Explanation */}
        
          {stage !== "answering" && (
            <div
              className="mt-4 overflow-hidden"
            >
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                  <Brain className="h-3.5 w-3.5" /> Explanation
                </div>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {currentQ.explain}
                </p>
              </div>
            </div>
          )}
        

        {/* Next / Results button */}
        
          {stage === "done" && (
            <div
              className="mt-4 flex justify-end"
            >
              <Button onClick={nextQuestion} size="lg">
                {idx + 1 >= questions.length ? "See Results" : "Next Question"}
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          )}
        
      </Card>
    </div>
  );
}

/* ============================================================
 * Sub-components
 * ========================================================== */

function TopicBadge({ topic }: { topic: QuizQuestion["topic"] }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize",
        TOPIC_STYLE[topic]
      )}
    >
      <Sparkles className="h-3 w-3" /> {topic}
    </span>
  );
}

function ContenderPanel({
  name,
  role,
  icon: Icon,
  tone,
  score,
  hp,
  streak,
  flyPoints,
  flyStreak,
  thinking,
  status,
  taunt,
}: {
  name: string;
  role: string;
  icon: typeof User;
  tone: "emerald" | "rose";
  score: number;
  hp: number;
  streak: number;
  flyPoints: FlyPoints | null;
  flyStreak?: FlyStreak | null;
  thinking: boolean;
  status: "correct" | "wrong" | "timeout" | null;
  taunt?: string | null;
}) {
  const toneClasses =
    tone === "emerald"
      ? {
          ring: "border-emerald-500/40",
          avatar: "bg-emerald-500/15 text-emerald-300",
          bar: "bg-emerald-500",
          text: "text-emerald-300",
        }
      : {
          ring: "border-rose-500/40",
          avatar: "bg-rose-500/15 text-rose-300",
          bar: "bg-rose-500",
          text: "text-rose-300",
        };

  const flameColor = streakFlameColor(streak);

  return (
    <Card
      className={cn(
        "relative overflow-visible border bg-card/60 p-4",
        toneClasses.ring
      )}
    >
      <div className="flex items-center gap-3">
        {/* Avatar + (optional) AI speech-bubble taunt */}
        <div className="relative shrink-0">
          <div
            className={cn(
              "flex h-12 w-12 items-center justify-center rounded-xl",
              toneClasses.avatar
            )}
          >
            <Icon className="h-6 w-6" />
          </div>
          
            {tone === "rose" && taunt && (
              <div
                key={taunt}
                className="absolute bottom-full left-1/2 z-30 mb-1 w-max max-w-[180px] -translate-x-1/2 rounded-xl border border-rose-500/50 bg-rose-950/95 px-2.5 py-1.5 text-center text-[11px] font-medium text-rose-100 shadow-lg"
              >
                {/* pointer triangle */}
                <span className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-b border-r border-rose-500/50 bg-rose-950/95" />
                <span className="relative">{taunt}</span>
              </div>
            )}
          
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate font-bold">{name}</span>
            {streak >= 1 && (
              <span
                className={cn(
                  "flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                  streakFlameBg(streak)
                )}
              >
                <Flame className={cn("h-3 w-3", flameColor)} /> Streak: {streak}
              </span>
            )}
            {thinking && (
              <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
                thinking…
              </span>
            )}
            {status === "correct" && (
              <Check className="h-4 w-4 text-emerald-400" />
            )}
            {status === "wrong" && <X className="h-4 w-4 text-rose-400" />}
            {status === "timeout" && (
              <Clock className="h-4 w-4 text-amber-400" />
            )}
          </div>
          <div className="text-[11px] text-muted-foreground">{role}</div>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
            Score
          </div>
          <div
            className={cn(
              "text-2xl font-black tabular-nums",
              toneClasses.text
            )}
          >
            {score}
          </div>
        </div>
      </div>

      {/* HP bar */}
      <div className="mt-3">
        <div className="mb-1 flex items-center justify-between text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <Zap className="h-3 w-3" /> HP
          </span>
          <span className="tabular-nums">
            {hp}/{HP_MAX}
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-background/60">
          <div
            className={cn("h-full rounded-full", toneClasses.bar)}
            style={{ width: `${(hp / HP_MAX) * 100}%` }}
          />
        </div>
      </div>

      {/* Flying points */}
      
        {flyPoints && (
          <div
            key={flyPoints.id}
            className={cn(
              "pointer-events-none absolute right-4 top-2 z-20 text-lg font-black drop-shadow",
              toneClasses.text
            )}
          >
            +{flyPoints.amount}
          </div>
        )}
      

      {tone === "emerald" && flyStreak && (
            <div
              key={flyStreak.id}
              className="pointer-events-none absolute right-4 top-9 z-20 flex items-center gap-1 rounded-full border border-orange-500/50 bg-orange-500/25 px-2 py-0.5 text-xs font-black text-orange-100 drop-shadow"
            >
              <Flame className="h-3 w-3" /> +{STREAK_BONUS} STREAK!
            </div>
      )}
    </Card>
  );
}

function TimerRing({
  seconds,
  total,
  active,
}: {
  seconds: number;
  total: number;
  active: boolean;
}) {
  const pct = (seconds / total) * 100;
  const danger = seconds <= 5;
  return (
    <div className="flex items-center gap-2">
      <div className="relative h-10 w-10">
        <svg className="h-10 w-10 -rotate-90" viewBox="0 0 36 36">
          <circle
            cx="18"
            cy="18"
            r="15.9"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            className="text-background/60"
          />
          <circle
            cx="18"
            cy="18"
            r="15.9"
            fill="none"
            strokeWidth="3"
            strokeLinecap="round"
            stroke="currentColor"
            className={cn(danger ? "text-rose-400" : "text-amber-400")}
            strokeDasharray="100"
          />
        </svg>
        <div
          className={cn(
            "absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums",
            danger ? "text-rose-400" : "text-amber-300",
            !active && "opacity-50"
          )}
        >
          {seconds}
        </div>
      </div>
      <span className="hidden items-center gap-1 text-xs text-muted-foreground sm:flex">
        <Clock className="h-3.5 w-3.5" /> Timer
      </span>
    </div>
  );
}

function VSSplash() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
    >
      <div
        className="text-6xl font-black tracking-tighter text-amber-300 drop-shadow-[0_0_20px_rgba(251,191,36,0.6)] sm:text-8xl"
      >
        VS
      </div>
    </div>
  );
}

/* ===================== SETUP SCREEN ===================== */

function SetupScreen({
  difficulty,
  setDifficulty,
  topic,
  setTopic,
  onBegin,
}: {
  difficulty: Difficulty;
  setDifficulty: (d: Difficulty) => void;
  topic: TopicFilter;
  setTopic: (t: TopicFilter) => void;
  onBegin: (d: Difficulty, t: TopicFilter) => void;
}) {
  const diffs: Difficulty[] = [1, 2, 3];

  return (
    <div className="space-y-6">
      {/* Hero / VS */}
      <Card className="relative overflow-hidden border-border/60 bg-gradient-to-br from-slate-900 via-slate-900 to-rose-950/30 p-6 sm:p-10">
        <div className="pointer-events-none absolute inset-0 opacity-40">
          <div className="absolute -top-20 left-1/4 h-64 w-64 rounded-full bg-emerald-500/30 blur-3xl" />
          <div className="absolute -bottom-24 right-1/4 h-72 w-72 rounded-full bg-rose-500/30 blur-3xl" />
        </div>
        <div className="relative z-10">
          <Badge
            variant="outline"
            className="mb-4 gap-1.5 border-rose-500/40 bg-rose-500/10 text-rose-300"
          >
            <Swords className="h-3 w-3" /> Module E · PvP Trivia Duel
          </Badge>
          <h2 className="text-3xl font-black tracking-tight sm:text-4xl md:text-5xl">
            Quiz Battle
          </h2>
          <p className="mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
            Race the AI nemesis{" "}
            <span className="font-semibold text-rose-300">Dr. Entropy</span>{" "}
            through 5 chemistry questions. Fastest correct answer wins the
            round — but the AI gets sharper with every difficulty tier. Win to
            earn XP, Atoms, and the{" "}
            <span className="font-semibold text-amber-300">Quiz Duelist</span>{" "}
            badge.
          </p>

          {/* VS heads */}
          <div className="mt-6 flex items-center justify-center gap-4 sm:gap-8">
            <AvatarHead icon={User} name="You" sub="Duelist" tone="emerald" />
            <div
              className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-amber-400/50 bg-amber-500/15 text-amber-300"
            >
              <span className="text-xl font-black">VS</span>
            </div>
            <AvatarHead
              icon={Bot}
              name="Dr. Entropy"
              sub="AI Nemesis"
              tone="rose"
            />
          </div>
        </div>
      </Card>

      {/* Rules */}
      <Card className="border-border/60 bg-card/60 p-5 sm:p-6">
        <h3 className="mb-3 flex items-center gap-2 font-bold">
          <Brain className="h-5 w-5 text-amber-400" /> Rules of Engagement
        </h3>
        <ul className="grid gap-2 sm:grid-cols-2">
          <Rule icon={Swords} text="5 chemistry questions per duel." />
          <Rule icon={Clock} text="15 seconds per question — be quick!" />
          <Rule
            icon={Zap}
            text="Correct answer = +100 pts + time bonus (up to +80)."
          />
          <Rule
            icon={Flame}
            text={`Every ${STREAK_EVERY}-in-a-row streak grants +${STREAK_BONUS} bonus pts.`}
          />
          <Rule icon={Trophy} text="Highest score after 5 rounds wins." />
          <Rule
            icon={Flame}
            text="Wrong answer costs 18 HP — hit 0 and you're out."
          />
          <Rule icon={Brain} text="AI accuracy scales: 55% → 70% → 82%." />
        </ul>
      </Card>

      {/* Topic filter — stacks with difficulty */}
      <Card className="border-border/60 bg-card/60 p-5 sm:p-6">
        <h3 className="mb-1 flex items-center gap-2 font-bold">
          <Sparkles className="h-5 w-5 text-amber-400" /> Choose Topic
        </h3>
        <p className="mb-3 text-xs text-muted-foreground">
          Filters the question pool. Stacks with the difficulty tier below —
          e.g. pick <span className="font-semibold text-violet-300">Bonds</span>{" "}
          + <span className="font-semibold text-rose-300">Hard</span> for a
          tough duel.
        </p>
        <div className="flex flex-wrap gap-2">
          {TOPIC_FILTERS.map((t) => {
            const active = topic === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTopic(t.id)}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-sm font-semibold transition-all",
                  active
                    ? t.activeStyle
                    : "border-border/50 bg-background/30 text-muted-foreground hover:border-border hover:text-foreground"
                )}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Difficulty selector */}
      <Card className="border-border/60 bg-card/60 p-5 sm:p-6">
        <h3 className="mb-3 flex items-center gap-2 font-bold">
          <Sparkles className="h-5 w-5 text-amber-400" /> Choose Difficulty
        </h3>
        <div className="grid gap-3 sm:grid-cols-3">
          {diffs.map((d) => {
            const cfg = DIFF_CONFIG[d];
            const active = difficulty === d;
            const accent =
              d === 1
                ? "emerald"
                : d === 2
                ? "amber"
                : "rose";
            const activeBorder =
              accent === "emerald"
                ? "border-emerald-500/60 bg-emerald-500/10"
                : accent === "amber"
                ? "border-amber-500/60 bg-amber-500/10"
                : "border-rose-500/60 bg-rose-500/10";
            const activeText =
              accent === "emerald"
                ? "text-emerald-300"
                : accent === "amber"
                ? "text-amber-300"
                : "text-rose-300";
            const activeBar =
              accent === "emerald"
                ? "bg-emerald-500"
                : accent === "amber"
                ? "bg-amber-500"
                : "bg-rose-500";

            return (
              <button
                key={d}
                onClick={() => setDifficulty(d)}
                className={cn(
                  "rounded-xl border p-4 text-left transition-all",
                  active
                    ? activeBorder
                    : "border-border/50 bg-background/30 hover:border-border"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold">{cfg.label}</span>
                  <span
                    className={cn(
                      "text-xs font-semibold tabular-nums",
                      active ? activeText : "text-muted-foreground"
                    )}
                  >
                    AI {Math.round(cfg.aiPct * 100)}%
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {cfg.blurb}
                </p>
                <div className="mt-2 flex gap-1">
                  {[1, 2, 3].map((i) => (
                    <span
                      key={i}
                      className={cn(
                        "h-1.5 flex-1 rounded-full",
                        i <= d ? activeBar : "bg-muted"
                      )}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        <Button
          size="lg"
          className="mt-5 w-full sm:w-auto"
          onClick={() => onBegin(difficulty, topic)}
        >
          <Swords className="mr-2 h-4 w-4" /> Begin Duel
        </Button>
      </Card>
    </div>
  );
}

function AvatarHead({
  icon: Icon,
  name,
  sub,
  tone,
}: {
  icon: typeof User;
  name: string;
  sub: string;
  tone: "emerald" | "rose";
}) {
  const cls =
    tone === "emerald"
      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
      : "bg-rose-500/15 text-rose-300 border-rose-500/40";
  return (
    <div
      className="flex flex-col items-center gap-1.5"
    >
      <div
        className={cn(
          "flex h-16 w-16 items-center justify-center rounded-2xl border-2 sm:h-20 sm:w-20",
          cls
        )}
      >
        <Icon className="h-8 w-8 sm:h-10 sm:w-10" />
      </div>
      <div className="text-center">
        <div className="text-sm font-bold">{name}</div>
        <div className="text-[10px] text-muted-foreground">{sub}</div>
      </div>
    </div>
  );
}

function Rule({ icon: Icon, text }: { icon: typeof Swords; text: string }) {
  return (
    <li className="flex items-start gap-2 text-sm text-muted-foreground">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
      <span>{text}</span>
    </li>
  );
}

/* ===================== RESULT SCREEN ===================== */

function ResultScreen({
  playerScore,
  aiScore,
  results,
  topic,
  onRematch,
  onSetup,
}: {
  playerScore: number;
  aiScore: number;
  results: RoundResult[];
  topic: TopicFilter;
  onRematch: () => void;
  onSetup: () => void;
}) {
  const [reviewOpen, setReviewOpen] = useState(false);
  const won = playerScore > aiScore;
  const draw = playerScore === aiScore;
  const title = won ? "Victory" : draw ? "Stalemate" : "Defeat";
  const titleColor = won
    ? "text-emerald-300"
    : draw
    ? "text-amber-300"
    : "text-rose-300";
  const TitleIcon = won ? Trophy : draw ? Sparkles : X;
  const heroBorder = won
    ? "border-emerald-500/40 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40"
    : draw
    ? "border-amber-500/40 bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/30"
    : "border-rose-500/40 bg-gradient-to-br from-slate-900 via-slate-900 to-rose-950/40";
  const heroGlow = won
    ? "bg-emerald-500/30"
    : draw
    ? "bg-amber-500/30"
    : "bg-rose-500/30";
  const iconWrap = won
    ? "bg-emerald-500/15 text-emerald-300"
    : draw
    ? "bg-amber-500/15 text-amber-300"
    : "bg-rose-500/15 text-rose-300";

  const playerCorrect = results.filter((r) => r.playerCorrect).length;
  const aiCorrect = results.filter((r) => r.aiCorrect).length;

  const topicLabel =
    topic === "all"
      ? "All Topics"
      : topic.charAt(0).toUpperCase() + topic.slice(1);

  return (
    <div className="space-y-5">
      {/* Result hero */}
      <Card
        className={cn(
          "relative overflow-hidden border p-6 sm:p-10",
          heroBorder
        )}
      >
        <div className="pointer-events-none absolute inset-0 opacity-40">
          <div
            className={cn(
              "absolute -top-20 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full blur-3xl",
              heroGlow
            )}
          />
        </div>
        <div className="relative z-10 flex flex-col items-center text-center">
          <div
            className={cn(
              "mb-3 flex h-16 w-16 items-center justify-center rounded-2xl",
              iconWrap
            )}
          >
            <TitleIcon className="h-8 w-8" />
          </div>
          <h2
            className={cn(
              "text-4xl font-black tracking-tight sm:text-5xl",
              titleColor
            )}
          >
            {title}
          </h2>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            {won
              ? "You bested Dr. Entropy in the trivia duel. The Chem-Verse hums with order restored."
              : draw
              ? "A perfectly balanced duel — neither side could break the other."
              : "Dr. Entropy prevailed this round. Study the explanations and try again."}
          </p>

          {/* Score showdown */}
          <div className="mt-6 flex w-full max-w-md items-center justify-center gap-4">
            <ScoreBlock
              label="You"
              value={playerScore}
              tone="emerald"
              correct={playerCorrect}
              total={results.length}
            />
            <div className="text-2xl font-black text-muted-foreground">vs</div>
            <ScoreBlock
              label="Dr. Entropy"
              value={aiScore}
              tone="rose"
              correct={aiCorrect}
              total={results.length}
            />
          </div>

          {won && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <Badge className="border-emerald-500/40 bg-emerald-500/10 text-emerald-300">
                <Zap className="mr-1 h-3 w-3" /> +80 XP
              </Badge>
              <Badge className="border-amber-500/40 bg-amber-500/10 text-amber-300">
                <Sparkles className="mr-1 h-3 w-3" /> +40 Atoms
              </Badge>
              <Badge className="border-violet-500/40 bg-violet-500/10 text-violet-300">
                <Trophy className="mr-1 h-3 w-3" /> Quiz Duelist
              </Badge>
            </div>
          )}
        </div>
      </Card>

      {/* Breakdown */}
      <Card className="border-border/60 bg-card/60 p-5 sm:p-6">
        <h3 className="mb-3 flex items-center gap-2 font-bold">
          <Brain className="h-5 w-5 text-amber-400" /> Round Breakdown
        </h3>
        <div className="space-y-2">
          {results.map((r, i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-lg border border-border/50 bg-background/30 p-3"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-background/60 text-xs font-bold">
                {i + 1}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">
                  {r.question.q}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                  <TopicBadge topic={r.question.topic} />
                  <span className="text-muted-foreground">
                    Answer: {r.question.options[r.question.answer]}
                  </span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-3 text-xs">
                <div className="flex flex-col items-center">
                  {r.playerCorrect ? (
                    <Check className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <X className="h-4 w-4 text-rose-400" />
                  )}
                  <span className="text-emerald-300 tabular-nums">
                    +{r.playerPoints}
                  </span>
                </div>
                <div className="flex flex-col items-center">
                  {r.aiCorrect ? (
                    <Check className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <X className="h-4 w-4 text-rose-400" />
                  )}
                  <span className="text-rose-300 tabular-nums">
                    +{r.aiPoints}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Review All Questions — collapsible explanations library */}
      <Card className="border-border/60 bg-card/60 p-5 sm:p-6">
        <button
          type="button"
          onClick={() => setReviewOpen((v) => !v)}
          className="flex w-full items-center justify-between gap-2 text-left"
          aria-expanded={reviewOpen}
        >
          <h3 className="flex items-center gap-2 font-bold">
            <BookOpen className="h-5 w-5 text-amber-400" /> Review All Questions
            <Badge
              variant="outline"
              className="ml-1 border-border/60 text-[10px] font-medium text-muted-foreground"
            >
              {results.length}
            </Badge>
          </h3>
          <div
            className="text-muted-foreground"
          >
            <ChevronDown className="h-5 w-5" />
          </div>
        </button>
        
          {reviewOpen && (
            <div
              className="overflow-hidden"
            >
              <div className="mt-3 max-h-96 space-y-3 overflow-y-auto pr-1">
                {results.map((r, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-border/50 bg-background/30 p-3"
                  >
                    <div className="flex items-start gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-background/60 text-[11px] font-bold">
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <TopicBadge topic={r.question.topic} />
                          <span className="text-[10px] text-muted-foreground">
                            Difficulty {r.question.difficulty}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm font-semibold leading-snug">
                          {r.question.q}
                        </p>
                        <div className="mt-2 space-y-1 text-xs">
                          <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/5 px-2 py-1 text-emerald-200">
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                            <span className="font-semibold">Correct:</span>
                            <span>{r.question.options[r.question.answer]}</span>
                          </div>
                          <div
                            className={cn(
                              "flex flex-wrap items-center gap-1.5 rounded-md border px-2 py-1",
                              r.playerCorrect
                                ? "border-emerald-500/30 bg-emerald-500/5 text-emerald-200"
                                : "border-rose-500/30 bg-rose-500/5 text-rose-200"
                            )}
                          >
                            {r.playerCorrect ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <X className="h-3.5 w-3.5 text-rose-400" />
                            )}
                            <span className="font-semibold">Your answer:</span>
                            <span>
                              {r.playerAnswer === null
                                ? "— (no answer)"
                                : r.question.options[r.playerAnswer]}
                            </span>
                          </div>
                        </div>
                        <div className="mt-2 rounded-md border border-amber-500/30 bg-amber-500/5 px-2 py-1.5">
                          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                            <Brain className="h-3 w-3" /> Explanation
                          </div>
                          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                            {r.question.explain}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        
      </Card>

      {/* Actions */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button size="lg" className="flex-1" onClick={onRematch}>
          <RotateCcw className="mr-2 h-4 w-4" /> Rematch ({topicLabel})
        </Button>
        <Button
          size="lg"
          variant="outline"
          className="flex-1"
          onClick={onSetup}
        >
          <Swords className="mr-2 h-4 w-4" /> Change Difficulty / Topic
        </Button>
      </div>
    </div>
  );
}

function ScoreBlock({
  label,
  value,
  tone,
  correct,
  total,
}: {
  label: string;
  value: number;
  tone: "emerald" | "rose";
  correct: number;
  total: number;
}) {
  const cls = tone === "emerald" ? "text-emerald-300" : "text-rose-300";
  return (
    <div className="flex-1 rounded-xl border border-border/50 bg-background/30 p-4">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={cn("text-3xl font-black tabular-nums sm:text-4xl", cls)}>
        {value}
      </div>
      <div className="mt-1 text-[11px] text-muted-foreground">
        {correct}/{total} correct
      </div>
    </div>
  );
}
