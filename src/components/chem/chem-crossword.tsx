"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { CheckCircle2, Clock, Grid3x3, Lightbulb } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { cn } from "@/lib/utils";

// ─── Puzzle definition ─────────────────────────────────────────────────────────
// One hand-designed 10x10 grid, 12 Latin-script chemistry terms, 12 verified
// crossings (0-indexed rows/cols). No unintended adjacent letter runs.
//
//   ·  ·  G  ·  ·  ·  ·  ·  ·  ·
//   ·  ·  A  T  O  M  ·  ·  ·  ·
//   ·  ·  S  ·  ·  O  X  I  D  E
//   ·  ·  ·  ·  ·  L  ·  O  ·  ·
//   ·  ·  ·  ·  N  E  O  N  ·  ·
//   ·  ·  ·  ·  ·  ·  R  ·  ·  ·
//   ·  ·  ·  B  A  S  E  ·  ·  ·
//   ·  ·  ·  O  ·  A  ·  ·  ·  ·
//   ·  ·  ·  N  ·  L  I  M  E  ·
//   A  C  I  D  ·  T  ·  ·  ·  ·

const SIZE = 10;
const XP_REWARD = 30;
const CELL_SIZE = "clamp(22px, 7.3vw, 40px)";

type Dir = "across" | "down";

interface WordDef {
  id: string;
  answer: string;
  row: number;
  col: number;
  dir: Dir;
}

const WORDS: WordDef[] = [
  { id: "gas", answer: "GAS", row: 0, col: 2, dir: "down" },
  { id: "atom", answer: "ATOM", row: 1, col: 2, dir: "across" },
  { id: "mole", answer: "MOLE", row: 1, col: 5, dir: "down" },
  { id: "oxide", answer: "OXIDE", row: 2, col: 5, dir: "across" },
  { id: "ion", answer: "ION", row: 2, col: 7, dir: "down" },
  { id: "neon", answer: "NEON", row: 4, col: 4, dir: "across" },
  { id: "ore", answer: "ORE", row: 4, col: 6, dir: "down" },
  { id: "base", answer: "BASE", row: 6, col: 3, dir: "across" },
  { id: "bond", answer: "BOND", row: 6, col: 3, dir: "down" },
  { id: "salt", answer: "SALT", row: 6, col: 5, dir: "down" },
  { id: "lime", answer: "LIME", row: 8, col: 5, dir: "across" },
  { id: "acid", answer: "ACID", row: 9, col: 0, dir: "across" },
];

interface CellMeta {
  num: number;
  across: number; // index into WORDS, -1 when none
  down: number;
}

/** Crossword numbering: scan row-major, a cell is numbered when any word starts there. */
function computeNumbers(words: WordDef[]): number[] {
  const nums = new Array<number>(SIZE * SIZE).fill(0);
  let n = 0;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (words.some((w) => w.row === r && w.col === c)) nums[r * SIZE + c] = ++n;
    }
  }
  return nums;
}

const NUMS = computeNumbers(WORDS);

function wordCells(w: WordDef): number[] {
  const step = w.dir === "across" ? 1 : SIZE;
  return Array.from({ length: w.answer.length }, (_, k) => w.row * SIZE + w.col + k * step);
}

const WORD_CELLS: number[][] = WORDS.map(wordCells);
const WORD_NUMS: number[] = WORDS.map((w) => NUMS[w.row * SIZE + w.col]);

const CELLS: (CellMeta | null)[] = (() => {
  const cells: (CellMeta | null)[] = new Array<CellMeta | null>(SIZE * SIZE).fill(null);
  WORDS.forEach((w, wi) => {
    WORD_CELLS[wi].forEach((idx) => {
      const meta = cells[idx] ?? { num: NUMS[idx], across: -1, down: -1 };
      if (w.dir === "across") meta.across = wi;
      else meta.down = wi;
      cells[idx] = meta;
    });
  });
  return cells;
})();

const SOLUTIONS: string[] = (() => {
  const sol = new Array<string>(SIZE * SIZE).fill("");
  WORDS.forEach((w, wi) => {
    WORD_CELLS[wi].forEach((idx, k) => {
      sol[idx] = w.answer[k];
    });
  });
  return sol;
})();

// ─── Component ─────────────────────────────────────────────────────────────────

export function ChemCrossword() {
  const { t } = useI18n();
  const { addXp } = useGame();

  const [entries, setEntries] = useState<string[]>(() => new Array<string>(SIZE * SIZE).fill(""));
  const [active, setActive] = useState<{ cell: number; dir: Dir } | null>(null);
  const [marks, setMarks] = useState<Record<number, "ok" | "bad">>({});
  const [revealed, setRevealed] = useState<string[]>([]);
  const [started, setStarted] = useState(false);
  const [seconds, setSeconds] = useState(0);

  const inputRefs = useRef<(HTMLInputElement | null)[]>(new Array<HTMLInputElement | null>(SIZE * SIZE).fill(null));
  const awardedRef = useRef(false);
  const usedRevealRef = useRef(false);

  const solved = useMemo(
    () => WORDS.map((_, i) => WORD_CELLS[i].every((idx) => entries[idx] === SOLUTIONS[idx])),
    [entries]
  );
  const solvedCount = solved.filter(Boolean).length;
  const complete = solvedCount === WORDS.length;

  const activeWordIdx = useMemo(() => {
    if (!active) return -1;
    const meta = CELLS[active.cell];
    if (!meta) return -1;
    const preferred = active.dir === "across" ? meta.across : meta.down;
    if (preferred >= 0) return preferred;
    return active.dir === "across" ? meta.down : meta.across;
  }, [active]);

  const activeCellSet = useMemo(() => {
    const set = new Set<number>();
    if (activeWordIdx >= 0) for (const idx of WORD_CELLS[activeWordIdx]) set.add(idx);
    return set;
  }, [activeWordIdx]);

  // Timer ticks only after the first input and stops once the puzzle is complete.
  useEffect(() => {
    if (!started || complete) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [started, complete]);

  // Award XP once per completed solve (skipped when answers were revealed).
  useEffect(() => {
    if (!complete || awardedRef.current) return;
    awardedRef.current = true;
    if (!usedRevealRef.current) addXp(XP_REWARD);
  }, [complete, addXp]);

  // Keep focus (and the caret over the full cell content) on the selected cell.
  useEffect(() => {
    if (!active) return;
    const el = inputRefs.current[active.cell];
    if (!el) return;
    el.focus({ preventScroll: true });
    try {
      el.setSelectionRange(0, el.value.length);
    } catch {}
  }, [active]);

  const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  const clearMarks = (idxs: number[]) => {
    setMarks((prev) => {
      if (!idxs.some((i) => i in prev)) return prev;
      const next = { ...prev };
      for (const i of idxs) delete next[i];
      return next;
    });
  };

  const setCellLetter = (idx: number, ch: string) => {
    setEntries((prev) => {
      const next = [...prev];
      next[idx] = ch;
      return next;
    });
    clearMarks([idx]);
  };

  /** Click/tap: select the cell; tapping the active cell again switches direction.
   *  Fresh selections prefer the direction whose word is not yet solved. */
  const selectCell = (cell: number, allowToggle: boolean) => {
    const meta = CELLS[cell];
    if (!meta) return;
    const hasAcross = meta.across >= 0;
    const hasDown = meta.down >= 0;
    let dir: Dir;
    if (allowToggle && active?.cell === cell && hasAcross && hasDown) {
      dir = active.dir === "across" ? "down" : "across";
    } else if (active?.cell === cell) {
      dir = active.dir;
    } else if (hasAcross && hasDown) {
      dir = !solved[meta.across] ? "across" : !solved[meta.down] ? "down" : "across";
    } else {
      dir = hasAcross ? "across" : "down";
    }
    setActive({ cell, dir });
  };

  const advanceFrom = (cell: number) => {
    if (activeWordIdx < 0 || !active) return;
    const cellsOfWord = WORD_CELLS[activeWordIdx];
    const pos = cellsOfWord.indexOf(cell);
    if (pos >= 0 && pos < cellsOfWord.length - 1) {
      setActive({ cell: cellsOfWord[pos + 1], dir: active.dir });
    }
  };

  // Desktop path: letters are intercepted on keydown so caret quirks never matter.
  const handleKeyDown = (cell: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key.length === 1 && /[a-zA-Z]/.test(e.key)) {
      e.preventDefault();
      if (!started) setStarted(true);
      setCellLetter(cell, e.key.toUpperCase());
      advanceFrom(cell);
      return;
    }
    if (e.key === "Backspace") {
      e.preventDefault();
      if (entries[cell]) {
        setCellLetter(cell, "");
        return;
      }
      if (activeWordIdx >= 0 && active) {
        const cellsOfWord = WORD_CELLS[activeWordIdx];
        const pos = cellsOfWord.indexOf(cell);
        if (pos > 0) {
          const prev = cellsOfWord[pos - 1];
          setCellLetter(prev, "");
          setActive({ cell: prev, dir: active.dir });
        }
      }
      return;
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const dr = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
      const dc = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
      let r = Math.floor(cell / SIZE) + dr;
      let c = (cell % SIZE) + dc;
      while (r >= 0 && r < SIZE && c >= 0 && c < SIZE) {
        const idx = r * SIZE + c;
        const meta = CELLS[idx];
        if (meta) {
          const dir: Dir =
            dr === 0 ? (meta.across >= 0 ? "across" : "down") : meta.down >= 0 ? "down" : "across";
          setActive({ cell: idx, dir });
          return;
        }
        r += dr;
        c += dc;
      }
    }
  };

  // Mobile path: virtual keyboards deliver letters through onChange.
  const typeLetter = (cell: number, raw: string) => {
    const ch = raw.replace(/[^A-Za-z]/g, "").slice(-1).toUpperCase();
    if (!started) setStarted(true);
    setCellLetter(cell, ch);
    if (ch) advanceFrom(cell);
  };

  const runCheck = () => {
    const filled: number[] = [];
    entries.forEach((v, i) => {
      if (v) filled.push(i);
    });
    if (filled.length === 0) {
      toast.info(t("cw.check.empty"));
      return;
    }
    let wrong = 0;
    const next: Record<number, "ok" | "bad"> = {};
    for (const i of filled) {
      const ok = entries[i] === SOLUTIONS[i];
      next[i] = ok ? "ok" : "bad";
      if (!ok) wrong++;
    }
    setMarks(next);
    if (wrong === 0) toast.success(t("cw.check.perfect"));
    else toast.error(t("cw.check.wrong", { count: wrong }));
  };

  const revealWord = () => {
    let wi = activeWordIdx;
    if (wi < 0 || solved[wi]) wi = WORDS.findIndex((_, i) => !solved[i]);
    if (wi < 0) return;
    const word = WORDS[wi];
    const cellsOfWord = WORD_CELLS[wi];
    setEntries((prev) => {
      const next = [...prev];
      cellsOfWord.forEach((idx, k) => {
        next[idx] = word.answer[k];
      });
      return next;
    });
    clearMarks(cellsOfWord);
    setRevealed((prev) => (prev.includes(word.id) ? prev : [...prev, word.id]));
    usedRevealRef.current = true;
    setActive({ cell: cellsOfWord[0], dir: word.dir });
    toast.info(t("cw.revealHint"));
  };

  const resetGame = () => {
    setEntries(new Array<string>(SIZE * SIZE).fill(""));
    setMarks({});
    setRevealed([]);
    setActive(null);
    setStarted(false);
    setSeconds(0);
    awardedRef.current = false;
    usedRevealRef.current = false;
  };

  const clueList = (dir: Dir) =>
    WORDS.map((w, i) => ({ w, i, num: WORD_NUMS[i] }))
      .filter((x) => x.w.dir === dir)
      .sort((a, b) => a.num - b.num)
      .map(({ w, i, num }) => {
        const isSolved = solved[i];
        const isRevealed = revealed.includes(w.id);
        return (
          <button
            key={w.id}
            type="button"
            onClick={() => setActive({ cell: WORD_CELLS[i][0], dir: w.dir })}
            className={cn(
              "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors",
              activeWordIdx === i ? "bg-primary/15" : "hover:bg-background/60",
              isSolved && "text-muted-foreground"
            )}
          >
            <span className="w-5 shrink-0 text-right text-xs font-bold tabular-nums text-muted-foreground">
              {num}
            </span>
            <span className={cn("min-w-0 flex-1 truncate", isSolved && "line-through decoration-1")}>
              {t(`cw.clue.${w.id}`)}
            </span>
            {isRevealed && (
              <span className="shrink-0 rounded border border-amber-500/40 bg-amber-500/10 px-1 py-0.5 text-[10px] font-bold text-amber-400">
                {t("cw.revealed")}
              </span>
            )}
            {isSolved && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />}
          </button>
        );
      });

  return (
    <div className="space-y-6">
      {/* Completion celebration */}
      {complete && (
        <section className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-6 text-center backdrop-blur">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
          <h2 className="mt-2 text-xl font-extrabold tracking-tight">{t("cw.done.title")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("cw.done.desc", { time: fmtTime(seconds) })}</p>
          {revealed.length > 0 ? (
            <p className="mt-2 text-xs text-amber-400">{t("cw.done.noxp")}</p>
          ) : (
            <p className="mt-3 inline-block rounded-full border border-emerald-500/40 bg-emerald-500/15 px-4 py-1 text-sm font-bold text-emerald-300">
              {t("cw.done.xp", { xp: XP_REWARD })}
            </p>
          )}
          <div className="mt-4">
            <button
              type="button"
              onClick={resetGame}
              className="rounded-full border border-primary bg-primary/15 px-6 py-2 text-sm font-bold text-primary transition-colors hover:bg-primary/25"
            >
              {t("cw.again")}
            </button>
          </div>
        </section>
      )}

      {/* Header */}
      <header className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500/20 to-violet-500/10 ring-1 ring-sky-400/40">
          <Grid3x3 className="h-6 w-6 text-sky-400" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight">{t("module.crossword.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("module.crossword.desc")}</p>
        </div>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[auto,1fr] lg:gap-6">
        {/* Grid card */}
        <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-lg border border-border/60 bg-background/40 px-3 py-1.5 text-sm font-bold">
              <Clock className="h-4 w-4 text-sky-400" />
              <span className="tabular-nums">{fmtTime(seconds)}</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-lg border border-border/60 bg-background/40 px-3 py-1.5 text-sm font-bold">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span className="tabular-nums">{t("cw.progress", { solved: solvedCount, total: WORDS.length })}</span>
            </div>
            <div className="ml-auto flex gap-2">
              <button
                type="button"
                onClick={revealWord}
                disabled={complete}
                className="flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm font-medium text-amber-400 transition-colors hover:bg-amber-500/20 disabled:opacity-40 sm:px-4"
              >
                <Lightbulb className="h-4 w-4" />
                {t("cw.reveal")}
              </button>
              <button
                type="button"
                onClick={runCheck}
                disabled={complete}
                className="flex items-center gap-1.5 rounded-full border border-primary bg-primary/15 px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/25 disabled:opacity-40 sm:px-4"
              >
                <CheckCircle2 className="h-4 w-4" />
                {t("cw.check")}
              </button>
            </div>
          </div>

          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-background/60">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-500"
              style={{ width: `${(solvedCount / WORDS.length) * 100}%` }}
            />
          </div>

          <div className="mx-auto mt-4 grid gap-[2px]" style={{ gridTemplateColumns: `repeat(${SIZE}, ${CELL_SIZE})` }}>
            {Array.from({ length: SIZE * SIZE }, (_, idx) => {
              const meta = CELLS[idx];
              if (!meta) {
                return <div key={idx} aria-hidden className="rounded-[4px]" style={{ width: CELL_SIZE, height: CELL_SIZE }} />;
              }
              const mark = marks[idx];
              const isActiveCell = active?.cell === idx;
              return (
                <div
                  key={idx}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectCell(idx, true);
                  }}
                  className={cn(
                    "relative rounded-[4px] border transition-colors",
                    isActiveCell
                      ? "border-primary bg-primary/20"
                      : activeCellSet.has(idx)
                        ? "border-primary/50 bg-primary/10"
                        : "border-border/70 bg-background/60",
                    mark === "ok" && "border-emerald-500/60 bg-emerald-500/10",
                    mark === "bad" && "border-rose-500/60 bg-rose-500/15",
                    complete && "border-emerald-500/40"
                  )}
                  style={{ width: CELL_SIZE, height: CELL_SIZE }}
                >
                  {meta.num > 0 && (
                    <span
                      className="pointer-events-none absolute left-[2px] top-[1px] font-bold leading-none text-muted-foreground"
                      style={{ fontSize: "clamp(7px, 1.8vw, 9px)" }}
                    >
                      {meta.num}
                    </span>
                  )}
                  <input
                    ref={(el) => {
                      inputRefs.current[idx] = el;
                    }}
                    value={entries[idx]}
                    onChange={(e) => typeLetter(idx, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(idx, e)}
                    onFocus={() => {
                      if (active?.cell !== idx) selectCell(idx, false);
                    }}
                    maxLength={1}
                    inputMode="text"
                    autoCapitalize="characters"
                    autoComplete="off"
                    spellCheck={false}
                    className="h-full w-full bg-transparent text-center font-bold uppercase caret-transparent outline-none"
                    style={{ fontSize: "clamp(11px, 3.3vw, 17px)" }}
                  />
                </div>
              );
            })}
          </div>

          <p className="mt-3 flex items-start gap-1.5 text-xs text-muted-foreground">
            <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {t("cw.hint")}
          </p>
        </section>

        {/* Clue panel */}
        <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <Grid3x3 className="h-5 w-5 text-sky-400" />
            {t("cw.clues")}
          </h2>
          <div className="mt-3 max-h-96 space-y-4 overflow-y-auto pr-1">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-sky-400">{t("cw.across")}</h3>
              <div className="mt-1.5 space-y-0.5">{clueList("across")}</div>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-violet-400">{t("cw.down")}</h3>
              <div className="mt-1.5 space-y-0.5">{clueList("down")}</div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
