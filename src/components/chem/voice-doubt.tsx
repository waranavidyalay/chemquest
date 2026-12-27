"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  AlertTriangle,
  ChevronDown,
  Loader2,
  Mic,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Type,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import type { Locale } from "@/lib/i18n/translations";
import { cn } from "@/lib/utils";

/* ─── Constants ─────────────────────────────────────────────────────────── */

const MAX_SECONDS = 60;
const MAX_TEXT = 2000;
const RECENT_LIMIT = 3;
const PREVIEW_CHARS = 80;
const XP_STORAGE_KEY = "chemquest-voice-xp";
const STAGE_SWITCH_MS = 1800;
const RING_RADIUS = 44;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/** Locale → English language name sent to the AI so it answers in that language. */
const LANGUAGE_NAMES: Record<Locale, string> = {
  en: "English",
  hi: "Hindi",
  mr: "Marathi",
  bn: "Bengali",
  ta: "Tamil",
  te: "Telugu",
  kn: "Kannada",
  ml: "Malayalam",
  gu: "Gujarati",
  pa: "Punjabi",
  or: "Odia",
  as: "Assamese",
  ur: "Urdu",
  sa: "Sanskrit",
  ne: "Nepali",
  mai: "Maithili",
  gom: "Konkani",
  doi: "Dogri",
  brx: "Bodo",
  mni: "Manipuri",
  sd: "Sindhi",
  ks: "Kashmiri",
  sat: "Santali",
  es: "Spanish",
  fr: "French",
};

/* ─── Types ─────────────────────────────────────────────────────────────── */

type VdPhase =
  | "idle"
  | "requesting"
  | "recording"
  | "transcribing"
  | "thinking"
  | "done"
  | "error";

interface SolvePayload {
  audioBase64?: string;
  mimeType?: string;
  text?: string;
}

interface SolveResult {
  transcript: string;
  answer: string;
}

/* ─── Markdown render helpers (same pattern as ai-doubt-solver) ──────────── */

const MD_COMPONENTS = {
  h1: (p: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h1 className="mb-2 mt-3 text-base font-bold text-foreground" {...p} />
  ),
  h2: (p: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h2 className="mb-2 mt-3 text-base font-bold text-foreground" {...p} />
  ),
  h3: (p: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h3 className="mb-1.5 mt-2.5 text-sm font-bold text-foreground" {...p} />
  ),
  p: (p: React.HTMLAttributes<HTMLParagraphElement>) => (
    <p className="mb-2 leading-relaxed" {...p} />
  ),
  ul: (p: React.HTMLAttributes<HTMLUListElement>) => (
    <ul className="mb-2 list-disc space-y-1 pl-5" {...p} />
  ),
  ol: (p: React.HTMLAttributes<HTMLOListElement>) => (
    <ol className="mb-2 list-decimal space-y-1 pl-5" {...p} />
  ),
  li: (p: React.HTMLAttributes<HTMLLIElement>) => <li className="leading-relaxed" {...p} />,
  strong: (p: React.HTMLAttributes<HTMLElement>) => <strong className="font-bold text-foreground" {...p} />,
  em: (p: React.HTMLAttributes<HTMLElement>) => <em className="italic" {...p} />,
  blockquote: (p: React.HTMLAttributes<HTMLElement>) => (
    <blockquote className="mb-2 border-l-2 border-primary/50 pl-3 text-muted-foreground" {...p} />
  ),
  code: (p: React.HTMLAttributes<HTMLElement>) => (
    <code className="rounded bg-muted px-1 py-0.5 text-[0.85em]" {...p} />
  ),
  a: (p: React.HTMLAttributes<HTMLAnchorElement>) => (
    <a className="text-primary underline underline-offset-2" target="_blank" rel="noreferrer" {...p} />
  ),
  table: (p: React.HTMLAttributes<HTMLTableElement>) => (
    <div className="mb-2 max-h-96 overflow-x-auto rounded-lg border border-border/50">
      <table className="w-full text-xs" {...p} />
    </div>
  ),
  th: (p: React.HTMLAttributes<HTMLTableCellElement>) => (
    <th className="border-b border-border/50 bg-muted/50 px-2 py-1.5 text-left font-semibold" {...p} />
  ),
  td: (p: React.HTMLAttributes<HTMLTableCellElement>) => (
    <td className="border-b border-border/30 px-2 py-1.5 align-top" {...p} />
  ),
  hr: () => <hr className="my-3 border-border/40" />,
};

/* ─── Small helpers ─────────────────────────────────────────────────────── */

/** Blob → raw base64 (data-URL prefix stripped). */
function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("blob_read_failed"));
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      const idx = dataUrl.indexOf(",");
      resolve(idx >= 0 ? dataUrl.slice(idx + 1) : "");
    };
    reader.readAsDataURL(blob);
  });
}

function truncate(text: string, max: number): string {
  return text.length <= max ? text : text.slice(0, max).trimEnd() + "…";
}

/** Decorative waveform placeholder bars (used while transcribing). */
function WaveBars() {
  return (
    <span aria-hidden="true" className="flex h-5 items-center gap-1">
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className="w-1 animate-bounce rounded-full bg-emerald-400/80"
          style={{ height: `${6 + (i % 3) * 5}px`, animationDelay: `${i * 0.12}s` }}
        />
      ))}
    </span>
  );
}

/* ─── Main component ────────────────────────────────────────────────────── */

export function VoiceDoubt() {
  const { t, locale } = useI18n();
  const addXp = useGame((s) => s.addXp);
  const languageName = LANGUAGE_NAMES[locale] ?? locale;

  const [phase, setPhase] = useState<VdPhase>("idle");
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [result, setResult] = useState<SolveResult | null>(null);
  const [recent, setRecent] = useState<SolveResult[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [showFallback, setShowFallback] = useState(false);
  const [fallbackText, setFallbackText] = useState("");
  const [canRetry, setCanRetry] = useState(false);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const tickRef = useRef<number | null>(null);
  const stageTimerRef = useRef<number | null>(null);
  const lastPayloadRef = useRef<SolvePayload | null>(null);
  const mountedRef = useRef(true);

  /* Unmount cleanup: timers, recorder listeners, audio tracks. */
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (tickRef.current !== null) {
        window.clearInterval(tickRef.current);
        tickRef.current = null;
      }
      if (stageTimerRef.current !== null) {
        window.clearTimeout(stageTimerRef.current);
        stageTimerRef.current = null;
      }
      const rec = recorderRef.current;
      if (rec) {
        rec.onstop = null;
        rec.ondataavailable = null;
        rec.onerror = null;
        if (rec.state !== "inactive") rec.stop();
      }
      recorderRef.current = null;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const stopRecording = useCallback(() => {
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") rec.stop();
  }, []);

  /* +10 XP on the first solved voice doubt of the day. */
  const awardXp = useCallback(() => {
    try {
      const today = new Date().toISOString().slice(0, 10);
      if (localStorage.getItem(XP_STORAGE_KEY) === today) return;
      localStorage.setItem(XP_STORAGE_KEY, today);
      addXp(10);
      toast.success(t("vd.xp.toast"));
    } catch {
      /* localStorage unavailable — skip XP quietly */
    }
  }, [addXp, t]);

  /* Core submit: posts audio/text to the API and renders the answer. */
  const submit = useCallback(
    async (payload: SolvePayload) => {
      lastPayloadRef.current = payload;
      setErrorKey(null);
      setResult(null);
      setCanRetry(false);
      setExpandedIndex(null);
      setPhase(payload.audioBase64 ? "transcribing" : "thinking");

      if (payload.audioBase64) {
        // The server transcribes first, then answers; stage the UI accordingly.
        stageTimerRef.current = window.setTimeout(() => {
          setPhase((p) => (p === "transcribing" ? "thinking" : p));
        }, STAGE_SWITCH_MS);
      }

      try {
        const res = await fetch("/api/voice-doubt", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, language: languageName }),
        });

        if (!res.ok) {
          if (res.status === 429) throw new Error("rate_limited");
          if (res.status === 422) throw new Error("transcription");
          if (res.status === 400) throw new Error("invalid");
          throw new Error("network");
        }

        const data = (await res.json()) as { transcript?: string; answer?: string };
        if (!data.transcript || !data.answer) throw new Error("empty");

        const solved: SolveResult = { transcript: data.transcript, answer: data.answer };
        setResult(solved);
        setRecent((prev) => [...prev, solved].slice(-RECENT_LIMIT));
        setPhase("done");
        lastPayloadRef.current = null;
        awardXp();
      } catch (e) {
        setPhase("error");
        setCanRetry(true);
        const code = e instanceof Error ? e.message : "";
        if (code === "rate_limited") setErrorKey("vd.err.rateLimited");
        else if (code === "transcription") {
          setErrorKey("vd.err.transcription");
          setShowFallback(true);
        } else if (code === "invalid") setErrorKey("vd.err.invalid");
        else setErrorKey("vd.err.network");
      } finally {
        if (stageTimerRef.current !== null) {
          window.clearTimeout(stageTimerRef.current);
          stageTimerRef.current = null;
        }
      }
    },
    [languageName, awardXp]
  );

  /* Recorder finished → blob → base64 → submit. */
  const submitAudio = useCallback(
    async (blob: Blob) => {
      let base64 = "";
      try {
        base64 = await blobToBase64(blob);
      } catch {
        setPhase("error");
        setErrorKey("vd.err.network");
        setCanRetry(false);
        return;
      }
      if (!base64) {
        setPhase("error");
        setErrorKey("vd.err.transcription");
        setShowFallback(true);
        setCanRetry(false);
        return;
      }
      await submit({ audioBase64: base64, mimeType: blob.type || undefined });
    },
    [submit]
  );

  /* Request mic permission and start recording. */
  const startRecording = useCallback(async () => {
    setErrorKey(null);
    setResult(null);
    setCanRetry(false);
    setElapsed(0);

    if (
      typeof window === "undefined" ||
      typeof MediaRecorder === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setPhase("error");
      setErrorKey("vd.err.unsupported");
      setShowFallback(true);
      return;
    }

    setPhase("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // mimeType preference: audio/webm → audio/mp4 → browser default.
      let mimeType: string | undefined;
      for (const candidate of ["audio/webm", "audio/mp4"]) {
        if (MediaRecorder.isTypeSupported(candidate)) {
          mimeType = candidate;
          break;
        }
      }
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onerror = () => {
        stopTracks();
        setPhase("error");
        setErrorKey("vd.err.network");
        setCanRetry(false);
      };

      recorder.onstop = () => {
        stopTracks();
        if (!mountedRef.current) {
          chunksRef.current = [];
          return;
        }
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || mimeType || "audio/webm",
        });
        chunksRef.current = [];
        void submitAudio(blob);
      };

      recorder.start();
      setPhase("recording");
    } catch {
      stopTracks();
      setPhase("error");
      setErrorKey("vd.err.permission");
      setShowFallback(true);
    }
  }, [stopTracks, submitAudio]);

  /* Recording tick: 1 s interval, auto-stop at MAX_SECONDS. */
  useEffect(() => {
    if (phase !== "recording") return;
    const id = window.setInterval(() => {
      setElapsed((s) => Math.min(MAX_SECONDS, s + 1));
    }, 1000);
    tickRef.current = id;
    return () => {
      window.clearInterval(id);
      tickRef.current = null;
    };
  }, [phase]);

  useEffect(() => {
    if (phase === "recording" && elapsed >= MAX_SECONDS) stopRecording();
  }, [phase, elapsed, stopRecording]);

  /* Text fallback (permission denied / manual "Type instead"). */
  const submitText = () => {
    const trimmed = fallbackText.trim();
    if (!trimmed) return;
    setFallbackText("");
    void submit({ text: trimmed });
  };

  const onFallbackKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitText();
    }
  };

  const retry = () => {
    const payload = lastPayloadRef.current;
    if (payload) void submit(payload);
  };

  /* ─── Derived UI state ────────────────────────────────────────────────── */

  const busy = phase === "requesting" || phase === "transcribing" || phase === "thinking";
  const recording = phase === "recording";
  const secondsLeft = Math.max(0, MAX_SECONDS - elapsed);
  const remainingRatio = secondsLeft / MAX_SECONDS;
  const canTypeInstead = phase === "idle" || phase === "done" || phase === "error";

  /* ─── Render ──────────────────────────────────────────────────────────── */

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="relative overflow-hidden rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="relative z-10 flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-400 text-white shadow-lg shadow-emerald-500/30">
            <Mic className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-extrabold">{t("module.voice-doubt.title")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{t("module.voice-doubt.desc")}</p>
          </div>
        </div>
      </section>

      {/* Recorder */}
      <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
        <div className="flex flex-col items-center gap-5">
          <p className="max-w-md text-center text-sm text-muted-foreground">
            {t("vd.prompt", { language: languageName })}
          </p>

          {/* Mic button with countdown ring + pulsing halo */}
          <div className="relative flex h-24 w-24 items-center justify-center">
            <svg
              viewBox="0 0 96 96"
              aria-hidden="true"
              className={cn(
                "absolute inset-0 h-full w-full -rotate-90 transition-opacity duration-300",
                recording ? "opacity-100" : "opacity-0"
              )}
            >
              <circle cx="48" cy="48" r={RING_RADIUS} fill="none" strokeWidth="4" className="stroke-border" />
              <circle
                cx="48"
                cy="48"
                r={RING_RADIUS}
                fill="none"
                strokeWidth="4"
                strokeLinecap="round"
                className="stroke-red-400"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={RING_CIRCUMFERENCE * (1 - remainingRatio)}
              />
            </svg>
            {recording && (
              <span aria-hidden="true" className="absolute inset-3 animate-ping rounded-full bg-red-500/40" />
            )}
            <button
              type="button"
              onClick={recording ? stopRecording : startRecording}
              disabled={busy}
              aria-pressed={recording}
              aria-label={t("vd.mic.aria")}
              className={cn(
                "relative z-10 flex h-20 w-20 items-center justify-center rounded-full text-white shadow-xl transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/50",
                recording
                  ? "bg-gradient-to-br from-red-500 to-rose-500 shadow-red-500/30 hover:from-red-600 hover:to-rose-600"
                  : "bg-gradient-to-br from-emerald-500 to-teal-400 shadow-emerald-500/30 hover:from-emerald-600 hover:to-teal-500",
                busy && "cursor-not-allowed opacity-70"
              )}
            >
              {phase === "requesting" ? (
                <Loader2 className="h-8 w-8 animate-spin" />
              ) : recording ? (
                <Square className="h-7 w-7 fill-current" />
              ) : (
                <Mic className="h-8 w-8" />
              )}
            </button>
          </div>

          {/* Status line — distinct icon + text per phase (not colour-only) */}
          <div
            role="status"
            aria-live="polite"
            className="flex min-h-[28px] flex-wrap items-center justify-center gap-2 text-center text-sm"
          >
            {phase === "idle" && (
              <>
                <Mic className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">{t("vd.status.idle")}</span>
              </>
            )}
            {phase === "requesting" && (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                <span>{t("vd.status.requesting")}</span>
              </>
            )}
            {phase === "recording" && (
              <>
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-red-400" />
                <span>{t("vd.status.recording")}</span>
                <span className="tabular-nums text-muted-foreground">
                  {t("vd.countdown", { seconds: secondsLeft })}
                </span>
              </>
            )}
            {phase === "transcribing" && (
              <>
                <WaveBars />
                <span>{t("vd.status.transcribing")}</span>
              </>
            )}
            {phase === "thinking" && (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                <span>{t("vd.status.thinking")}</span>
              </>
            )}
            {phase === "done" && (
              <>
                <Sparkles className="h-4 w-4 text-emerald-400" />
                <span>{t("vd.status.done")}</span>
              </>
            )}
            {phase === "error" && (
              <>
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                <span className="text-amber-300">{errorKey ? t(errorKey) : t("vd.status.error")}</span>
                {canRetry && (
                  <button
                    type="button"
                    onClick={retry}
                    className="ml-1 flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-amber-400/20 px-4 text-xs font-semibold text-amber-200 ring-1 ring-amber-400/40 transition hover:bg-amber-400/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {t("vd.retry")}
                  </button>
                )}
              </>
            )}
          </div>

          {/* Type-instead toggle */}
          {canTypeInstead && !showFallback && (
            <button
              type="button"
              onClick={() => setShowFallback(true)}
              className="flex h-11 items-center gap-1.5 rounded-full border border-border/60 bg-card/60 px-4 text-xs font-medium text-muted-foreground transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <Type className="h-3.5 w-3.5" />
              {t("vd.typeInstead")}
            </button>
          )}
        </div>
      </section>

      {/* Text fallback — shown on permission error / unsupported browser / manual toggle */}
      {showFallback && (
        <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-300">
              <Type className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-bold">{t("vd.typeFallback.title")}</h2>
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">{t("vd.typeFallback.desc")}</p>
          <textarea
            value={fallbackText}
            onChange={(e) => setFallbackText(e.target.value.slice(0, MAX_TEXT))}
            onKeyDown={onFallbackKeyDown}
            placeholder={t("vd.typeFallback.placeholder")}
            rows={3}
            maxLength={MAX_TEXT}
            className="mt-3 min-h-[88px] w-full resize-none rounded-xl border border-border/60 bg-background/70 px-4 py-3 text-sm outline-none transition placeholder:text-muted-foreground/70 focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20"
          />
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="text-[10px] tabular-nums text-muted-foreground/60">
              {fallbackText.length}/{MAX_TEXT}
            </span>
            <button
              type="button"
              onClick={submitText}
              disabled={busy || !fallbackText.trim()}
              className="flex h-11 items-center gap-2 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-400 px-5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/25 transition hover:from-emerald-600 hover:to-teal-500 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <Send className="h-4 w-4" />
              {t("vd.typeFallback.send")}
            </button>
          </div>
        </section>
      )}

      {/* Result: quoted transcript + markdown answer */}
      {result && phase === "done" && (
        <>
          <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t("vd.transcript.label")}
            </p>
            <blockquote className="mt-2 border-l-4 border-emerald-400/60 pl-3 text-sm italic leading-relaxed break-words">
              “{result.transcript}”
            </blockquote>
          </section>

          <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-400 text-white shadow shadow-emerald-500/20">
                <Sparkles className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-bold">{t("vd.answer.label")}</h2>
            </div>
            <div className="mt-3 break-words [&>*:last-child]:mb-0">
              <ReactMarkdown components={MD_COMPONENTS}>{result.answer}</ReactMarkdown>
            </div>
          </section>
        </>
      )}

      {/* Recent doubts (last 3 of this session) */}
      <section className="overflow-hidden rounded-2xl border border-border/60 bg-card/60 backdrop-blur">
        <div className="border-b border-border/60 px-4 py-3">
          <h2 className="text-sm font-bold">{t("vd.recent.title")}</h2>
        </div>
        {recent.length === 0 ? (
          <p className="px-4 py-5 text-center text-xs text-muted-foreground">{t("vd.recent.empty")}</p>
        ) : (
          <div>
            {recent.map((r, i) => {
              const open = expandedIndex === i;
              return (
                <div key={i} className={cn("border-border/60", i > 0 && "border-t")}>
                  <button
                    type="button"
                    onClick={() => setExpandedIndex(open ? null : i)}
                    aria-expanded={open}
                    aria-label={open ? t("vd.recent.collapse") : t("vd.recent.expand")}
                    className="flex min-h-[44px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-background/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    <span className="min-w-0 flex-1 truncate text-sm text-foreground/90">
                      {truncate(r.transcript, PREVIEW_CHARS)}
                    </span>
                    <ChevronDown
                      className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
                    />
                  </button>
                  {open && (
                    <div className="space-y-3 px-4 pb-4">
                      <blockquote className="border-l-4 border-emerald-400/60 pl-3 text-xs italic leading-relaxed text-muted-foreground break-words">
                        “{r.transcript}”
                      </blockquote>
                      <div className="break-words text-sm [&>*:last-child]:mb-0">
                        <ReactMarkdown components={MD_COMPONENTS}>{r.answer}</ReactMarkdown>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
