"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { ELEMENTS, getElement, CATEGORY_DOT, CATEGORY_LABELS, valenceElectrons, type ChemElement } from "@/lib/chem/elements";
import { useGame } from "@/store/game";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// ─── Game Types ─────────────────────────────────────────────────────────────

type QuestionType =
  | "symbol-to-name"
  | "name-to-symbol"
  | "symbol-to-number"
  | "symbol-to-category"
  | "symbol-to-valence";

interface Question {
  type: QuestionType;
  element: ChemElement;
  prompt: string;
  options: string[];
  answer: number;
}

type GamePhase = "menu" | "playing" | "result";

const QUESTION_TYPES: { id: QuestionType; label: string; desc: string; icon: string }[] = [
  { id: "symbol-to-name", label: "Symbol → Name", desc: "See the symbol, pick the element name", icon: "🔤" },
  { id: "name-to-symbol", label: "Name → Symbol", desc: "See the name, pick the chemical symbol", icon: "⚛️" },
  { id: "symbol-to-number", label: "Symbol → Atomic #", desc: "See the symbol, pick the atomic number", icon: "🔢" },
  { id: "symbol-to-category", label: "Symbol → Category", desc: "See the symbol, pick the element category", icon: "🏷️" },
  { id: "symbol-to-valence", label: "Symbol → Valence", desc: "See the symbol, pick the valence electrons", icon: "⚡" },
];

const GAME_DURATION = 60; // seconds

// ─── Component ──────────────────────────────────────────────────────────────

export function PeriodicTableQuiz() {
  const { addXp, grantAtoms } = useGame();
  const [phase, setPhase] = useState<GamePhase>("menu");
  const [questionTypes, setQuestionTypes] = useState<QuestionType[]>(["symbol-to-name"]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [selected, setSelected] = useState<number | null>(null);
  const [wrongAnswers, setWrongAnswers] = useState<{ q: Question; picked: number }[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rewardedRef = useRef(false);

  const currentQuestion = questions[currentQ];

  // Generate a question
  const generateQuestion = useCallback((types: QuestionType[]): Question => {
    const type = types[Math.floor(Math.random() * types.length)];
    const element = ELEMENTS[Math.floor(Math.random() * ELEMENTS.length)];

    // Pick 3 wrong options
    const wrongs: ChemElement[] = [];
    while (wrongs.length < 3) {
      const w = ELEMENTS[Math.floor(Math.random() * ELEMENTS.length)];
      if (w.z !== element.z && !wrongs.some((x) => x.z === w.z)) wrongs.push(w);
    }

    let prompt = "";
    let correctAnswer = "";
    let options: string[] = [];

    switch (type) {
      case "symbol-to-name":
        prompt = `What element has the symbol "${element.symbol}"?`;
        correctAnswer = element.name;
        options = [correctAnswer, ...wrongs.map((w) => w.name)];
        break;
      case "name-to-symbol":
        prompt = `What is the chemical symbol for "${element.name}"?`;
        correctAnswer = element.symbol;
        options = [correctAnswer, ...wrongs.map((w) => w.symbol)];
        break;
      case "symbol-to-number":
        prompt = `What is the atomic number of "${element.symbol}" (${element.name})?`;
        correctAnswer = String(element.z);
        options = [correctAnswer, ...wrongs.map((w) => String(w.z))];
        break;
      case "symbol-to-category":
        prompt = `"${element.symbol}" (${element.name}) belongs to which category?`;
        correctAnswer = CATEGORY_LABELS[element.category];
        // Get unique wrong categories
        const cats = new Set([correctAnswer]);
        const wrongCats = Object.values(CATEGORY_LABELS).filter((c) => !cats.has(c));
        const shuffled = wrongCats.sort(() => Math.random() - 0.5).slice(0, 3);
        options = [correctAnswer, ...shuffled];
        break;
      case "symbol-to-valence":
        prompt = `How many valence electrons does "${element.symbol}" (${element.name}) have?`;
        correctAnswer = String(valenceElectrons(element));
        options = [correctAnswer, ...wrongs.map((w) => String(valenceElectrons(w)))];
        break;
    }

    // Deduplicate and pad if needed
    const unique = Array.from(new Set(options));
    while (unique.length < 4) {
      // For category questions, might have fewer unique options
      unique.push("None of the above");
    }

    // Shuffle
    const shuffled = unique.sort(() => Math.random() - 0.5);
    const answer = shuffled.indexOf(correctAnswer);

    return { type, element, prompt, options: shuffled.slice(0, 4), answer };
  }, []);

  // Start game
  const startGame = useCallback(() => {
    const qs = Array.from({ length: 50 }, () => generateQuestion(questionTypes));
    setQuestions(qs);
    setCurrentQ(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setTimeLeft(GAME_DURATION);
    setSelected(null);
    setWrongAnswers([]);
    rewardedRef.current = false;
    setPhase("playing");
  }, [questionTypes, generateQuestion]);

  // Timer
  useEffect(() => {
    if (phase !== "playing") return;
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setPhase("result");
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [phase]);

  // Award rewards on game end
  useEffect(() => {
    if (phase === "result" && !rewardedRef.current) {
      rewardedRef.current = true;
      addXp(score * 5);
      grantAtoms(score * 2);
      toast.success(`Game Over! Score: ${score}`, {
        description: `+${score * 5} XP · +${score * 2} Atoms · Best streak: ${bestStreak}`,
      });
    }
  }, [phase, score, bestStreak, addXp, grantAtoms]);

  // Handle answer
  const handleAnswer = (idx: number) => {
    if (selected !== null || !currentQuestion) return;
    setSelected(idx);
    const correct = idx === currentQuestion.answer;
    if (correct) {
      setScore((s) => s + 10 + streak * 2);
      setStreak((s) => {
        const ns = s + 1;
        setBestStreak((b) => Math.max(b, ns));
        return ns;
      });
    } else {
      setStreak(0);
      setWrongAnswers((w) => [...w, { q: currentQuestion, picked: idx }]);
    }
    // Auto-advance after 800ms
    setTimeout(() => {
      setSelected(null);
      setCurrentQ((q) => (q + 1 < questions.length ? q + 1 : 0));
    }, 800);
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  const accuracy = score > 0 ? Math.round((score / (currentQ * 10 + 10)) * 100) : 0;

  // ─── Render ───────────────────────────────────────────────────────────────

  // Menu
  if (phase === "menu") {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500/20 to-amber-500/10 ring-1 ring-rose-400/40">
            <span className="text-2xl">🎯</span>
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">Periodic Table Quiz</h1>
            <p className="text-sm text-muted-foreground">
              Fast-paced element identification game · 60 seconds · earn XP and Atoms
            </p>
          </div>
        </div>

        {/* Question type selector */}
        <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
          <h2 className="mb-3 text-lg font-bold">Select Question Types</h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {QUESTION_TYPES.map((qt) => {
              const active = questionTypes.includes(qt.id);
              return (
                <button
                  key={qt.id}
                  onClick={() => {
                    setQuestionTypes((prev) =>
                      active ? prev.filter((t) => t !== qt.id) : [...prev, qt.id]
                    );
                  }}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border p-3 text-left transition-all",
                    active
                      ? "border-primary bg-primary/10"
                      : "border-border/40 bg-background/30 hover:border-border/60"
                  )}
                >
                  <span className="text-2xl">{qt.icon}</span>
                  <div>
                    <div className="text-sm font-bold">{qt.label}</div>
                    <div className="text-[10px] text-muted-foreground">{qt.desc}</div>
                  </div>
                  <span className={cn("ml-auto text-lg", active ? "text-primary" : "text-muted-foreground")}>
                    {active ? "✓" : "+"}
                  </span>
                </button>
              );
            })}
          </div>
          {questionTypes.length === 0 && (
            <p className="mt-2 text-xs text-rose-400">Select at least one question type!</p>
          )}
        </div>

        {/* Start button */}
        <button
          onClick={startGame}
          disabled={questionTypes.length === 0}
          className="w-full rounded-xl bg-primary py-4 text-lg font-bold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:bg-primary/90 disabled:opacity-40"
        >
          🎮 Start Game
        </button>

        {/* Game rules */}
        <div className="grid gap-3 sm:grid-cols-3">
          <RuleCard icon="⏱️" title="60 Seconds" body="Answer as many as you can before time runs out!" />
          <RuleCard icon="🔥" title="Streak Bonus" body="Correct answers in a row earn bonus points (+2 per streak)" />
          <RuleCard icon="🏆" title="Earn Rewards" body="10 XP + 2 Atoms per correct answer" />
        </div>
      </div>
    );
  }

  // Playing
  if (phase === "playing" && currentQuestion) {
    const progressPct = (timeLeft / GAME_DURATION) * 100;
    return (
      <div className="space-y-4">
        {/* HUD */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="rounded-full border border-border/60 bg-card/70 px-4 py-1.5 text-2xl font-black tabular-nums">
              {score}
            </div>
            {streak > 1 && (
              <div className="flex items-center gap-1 rounded-full border border-orange-500/40 bg-orange-500/15 px-3 py-1.5 text-sm font-bold text-orange-300">
                🔥 {streak}
              </div>
            )}
          </div>
          <div className={cn(
            "rounded-full border px-4 py-1.5 font-mono text-xl font-bold tabular-nums",
            timeLeft <= 10
              ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
              : "border-border/60 bg-card/70"
          )}>
            {formatTime(timeLeft)}
          </div>
        </div>

        {/* Timer bar */}
        <div className="h-2 w-full rounded-full bg-background/40">
          <div
            className={cn(
              "h-2 rounded-full transition-all duration-1000",
              timeLeft <= 10 ? "bg-rose-500" : timeLeft <= 20 ? "bg-amber-500" : "bg-primary"
            )}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Question card */}
        <div className="rounded-2xl border border-border/60 bg-card/60 p-6">
          {/* Element display */}
          <div className="mb-4 flex items-center justify-center">
            <div
              className="flex h-24 w-24 flex-col items-center justify-center rounded-2xl border-2"
              style={{
                borderColor: `${currentQuestion.element.color}60`,
                backgroundColor: `${currentQuestion.element.color}15`,
              }}
            >
              <span className="text-3xl font-black" style={{ color: currentQuestion.element.color === "#ffffff" ? "#e5e7eb" : currentQuestion.element.color }}>
                {currentQuestion.element.symbol}
              </span>
              <span className="text-[10px] text-muted-foreground">#{currentQuestion.element.z}</span>
            </div>
          </div>

          {/* Question text */}
          <p className="text-center text-lg font-bold">{currentQuestion.prompt}</p>

          {/* Options */}
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {currentQuestion.options.map((opt, i) => (
              <button
                key={i}
                onClick={() => handleAnswer(i)}
                disabled={selected !== null}
                className={cn(
                  "flex min-h-[48px] items-center rounded-xl border p-3 text-left text-sm font-medium transition-colors",
                  selected === null
                    ? "border-border/60 bg-card/50 hover:bg-card/70"
                    : i === currentQuestion.answer
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                      : selected === i
                        ? "border-rose-500/40 bg-rose-500/10 text-rose-300"
                        : "border-border/40 bg-background/30 opacity-50"
                )}
              >
                <span className="mr-2 font-mono text-xs text-muted-foreground">{String.fromCharCode(65 + i)}.</span>
                {opt}
                {selected !== null && i === currentQuestion.answer && <span className="ml-auto">✓</span>}
                {selected === i && i !== currentQuestion.answer && <span className="ml-auto">✗</span>}
              </button>
            ))}
          </div>
        </div>

        {/* Progress */}
        <div className="text-center text-xs text-muted-foreground">
          Question {currentQ + 1} · {score} points · {streak} streak
        </div>
      </div>
    );
  }

  // Result
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border/60 bg-card/60 p-8 text-center">
        <div className="text-5xl">{score >= 200 ? "🏆" : score >= 100 ? "🎉" : score >= 50 ? "👍" : "📚"}</div>
        <h2 className="mt-3 text-3xl font-black">Game Over!</h2>
        <div className="mt-4 grid grid-cols-3 gap-4">
          <div>
            <div className="text-3xl font-black text-primary">{score}</div>
            <div className="text-xs text-muted-foreground">Score</div>
          </div>
          <div>
            <div className="text-3xl font-black text-amber-400">{bestStreak}</div>
            <div className="text-xs text-muted-foreground">Best Streak</div>
          </div>
          <div>
            <div className="text-3xl font-black text-violet-400">{wrongAnswers.length}</div>
            <div className="text-xs text-muted-foreground">Missed</div>
          </div>
        </div>
        <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
          <div className="text-sm font-bold text-amber-300">Rewards Earned</div>
          <div className="text-sm text-muted-foreground">
            +{score * 5} XP · +{score * 2} Atoms
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <button
            onClick={startGame}
            className="flex-1 rounded-xl bg-primary py-3 font-bold text-primary-foreground shadow-lg shadow-primary/25"
          >
            🎮 Play Again
          </button>
          <button
            onClick={() => setPhase("menu")}
            className="flex-1 rounded-xl border border-border/60 bg-card/50 py-3 font-bold"
          >
            ⚙️ Change Settings
          </button>
        </div>
      </div>

      {/* Review wrong answers */}
      {wrongAnswers.length > 0 && (
        <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
          <h3 className="mb-3 text-base font-bold">📖 Review Missed Questions</h3>
          <div className="max-h-64 space-y-2 overflow-y-auto cv-scroll">
            {wrongAnswers.slice(0, 10).map((w, i) => (
              <div key={i} className="rounded-lg border border-border/40 bg-background/30 p-3">
                <div className="text-sm font-medium">{w.q.prompt}</div>
                <div className="mt-1 flex items-center gap-2 text-xs">
                  <span className="text-emerald-400">✓ {w.q.options[w.q.answer]}</span>
                  <span className="text-muted-foreground">· you picked:</span>
                  <span className="text-rose-400">{w.q.options[w.picked]}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function RuleCard({ icon, title, body }: { icon: string; title: string; body: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-card/50 p-4 text-center">
      <div className="text-3xl">{icon}</div>
      <h3 className="mt-1 text-sm font-bold">{title}</h3>
      <p className="mt-0.5 text-xs text-muted-foreground">{body}</p>
    </div>
  );
}
