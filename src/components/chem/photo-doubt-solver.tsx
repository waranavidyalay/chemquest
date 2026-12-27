"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  AlertTriangle,
  Camera,
  ChevronDown,
  ImagePlus,
  Lightbulb,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/i18n/translations";

/* ─── Constants ──────────────────────────────────────────────────────────── */

const XP_STORAGE_KEY = "chemquest-photo-xp";
const XP_PER_FIRST_SOLVE = 10;
const MAX_DIMENSION = 1400;
const JPEG_QUALITY = 0.85;
/** Client-side guard: reject dataURLs larger than 4 MB (server allows 4.5 MB). */
const MAX_DATA_URL_CHARS = 4 * 1024 * 1024;
const MAX_NOTE = 500;
const MAX_RECENT = 3;

/** Locale code → language name sent to the tutor ("Answer in Marathi"). */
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

const LANGUAGE_OPTIONS: { value: string; label: string }[] = (
  Object.entries(LANGUAGE_NAMES) as [Locale, string][]
).map(([value, label]) => ({ value, label }));

/* ─── Types ──────────────────────────────────────────────────────────────── */

interface RecentDoubt {
  id: number;
  image: string;
  answer: string;
  note?: string;
}

type DoubtErrorCode =
  | "noImage"
  | "notImage"
  | "tooBig"
  | "invalid"
  | "rateLimited"
  | "server"
  | "network";

interface DoubtError {
  code: DoubtErrorCode;
  retryAfterSec?: number;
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

/* ─── Client-side downscale ──────────────────────────────────────────────── */

/**
 * Reads an image File → decodes it → draws it onto a canvas scaled so the
 * longest side is at most MAX_DIMENSION px → exports a JPEG dataURL.
 * Works for plain (EXIF-less) JPEGs and PNGs; canvas exports re-encode the
 * pixels as-is, so no EXIF orientation parsing is needed.
 */
function downscaleImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read_failed"));
    reader.onload = () => {
      const src = typeof reader.result === "string" ? reader.result : "";
      if (!src) {
        reject(new Error("read_failed"));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error("decode_failed"));
      img.onload = () => {
        try {
          const width = img.naturalWidth || 1;
          const height = img.naturalHeight || 1;
          const scale = Math.min(1, MAX_DIMENSION / Math.max(width, height));
          const w = Math.max(1, Math.round(width * scale));
          const h = Math.max(1, Math.round(height * scale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("canvas_failed"));
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/jpeg", JPEG_QUALITY));
        } catch {
          reject(new Error("canvas_failed"));
        }
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

/* ─── Main component ─────────────────────────────────────────────────────── */

export function PhotoDoubtSolver() {
  const { t, locale } = useI18n();
  const addXp = useGame((s) => s.addXp);

  const [image, setImage] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [language, setLanguage] = useState<string>(() => LANGUAGE_NAMES[locale]);
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [recent, setRecent] = useState<RecentDoubt[]>([]);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [error, setError] = useState<DoubtError | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  /* Keep the answer language in sync with the platform locale. */
  useEffect(() => {
    setLanguage(LANGUAGE_NAMES[locale]);
  }, [locale]);

  /* +10 XP once per calendar day, awarded after a successful solve. */
  const awardDailyXp = useCallback(() => {
    const today = new Date().toISOString().slice(0, 10);
    try {
      if (localStorage.getItem(XP_STORAGE_KEY) === today) return;
      localStorage.setItem(XP_STORAGE_KEY, today);
    } catch {
      return;
    }
    addXp(XP_PER_FIRST_SOLVE);
    toast.success(t("pd.xp.toast"), {
      icon: <Sparkles className="h-4 w-4 text-emerald-400" />,
    });
  }, [addXp, t]);

  /* Handle a picked/dropped file: validate, downscale, store preview. */
  const handleFile = useCallback(async (file: File | undefined | null) => {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError({ code: "notImage" });
      return;
    }
    try {
      const dataUrl = await downscaleImage(file);
      if (dataUrl.length > MAX_DATA_URL_CHARS) {
        setError({ code: "tooBig" });
        return;
      }
      setImage(dataUrl);
    } catch {
      setError({ code: "invalid" });
    }
  }, []);

  const removeImage = useCallback(() => {
    setImage(null);
    setAnswer(null);
    setError(null);
    setDragActive(false);
  }, []);

  const solve = useCallback(async () => {
    if (busy) return;
    if (!image) {
      setError({ code: "noImage" });
      return;
    }
    setError(null);
    setBusy(true);
    const submittedNote = note.trim();
    try {
      const res = await fetch("/api/photo-doubt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image,
          note: submittedNote || undefined,
          language,
        }),
      });

      if (res.status === 429) {
        const retryAfterSec = Number(res.headers.get("Retry-After")) || 60;
        setError({ code: "rateLimited", retryAfterSec });
        return;
      }
      if (res.status === 400) {
        setError({ code: "invalid" });
        return;
      }
      if (!res.ok) {
        setError({ code: "server" });
        return;
      }

      const data = (await res.json()) as { answer?: string };
      if (!data.answer) {
        setError({ code: "server" });
        return;
      }

      setAnswer(data.answer);
      setRecent((prev) =>
        [
          { id: Date.now(), image, answer: data.answer as string, note: submittedNote || undefined },
          ...prev,
        ].slice(0, MAX_RECENT)
      );
      awardDailyXp();
    } catch {
      setError({ code: "network" });
    } finally {
      setBusy(false);
    }
  }, [busy, image, note, language, awardDailyXp]);

  const errorText = useMemo(() => {
    if (!error) return "";
    switch (error.code) {
      case "rateLimited":
        return t("pd.err.retryIn", { seconds: error.retryAfterSec ?? 60 });
      case "noImage":
        return t("pd.err.noImage");
      case "notImage":
        return t("pd.err.notImage");
      case "tooBig":
        return t("pd.err.tooBig");
      case "invalid":
        return t("pd.err.invalid");
      case "server":
        return t("pd.err.server");
      case "network":
        return t("pd.err.network");
    }
  }, [error, t]);

  const onDragOver = (e: React.DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setDragActive(true);
  };
  const onDragLeave = (e: React.DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setDragActive(false);
  };
  const onDrop = (e: React.DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setDragActive(false);
    void handleFile(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="relative overflow-hidden rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-transparent p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="relative z-10 flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-400 text-white shadow-lg shadow-emerald-500/30">
            <Camera className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-extrabold sm:text-2xl">{t("module.photo-doubt.title")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{t("pd.lead")}</p>
          </div>
        </div>
      </section>

      {/* Capture / preview + form */}
      <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        {image ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <img
              src={image}
              alt={t("pd.preview.aria")}
              className="h-44 w-full max-w-full rounded-xl border border-border/50 bg-background/50 object-contain sm:w-56"
            />
            <div className="flex min-w-0 flex-1 flex-col items-stretch gap-2 sm:items-start">
              <p className="text-xs font-medium text-muted-foreground">{t("pd.preview.aria")}</p>
              <button
                type="button"
                onClick={removeImage}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-border/60 bg-background/60 px-4 text-sm font-semibold text-muted-foreground transition hover:border-red-500/40 hover:text-red-400 sm:justify-start"
              >
                <Trash2 className="h-4 w-4" />
                {t("pd.preview.remove")}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            aria-label={t("pd.dropzone.aria")}
            className={cn(
              "flex min-h-[160px] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-10 text-center transition",
              dragActive
                ? "border-emerald-500/70 bg-emerald-500/10"
                : "border-border/70 bg-background/40 hover:border-emerald-500/40"
            )}
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <ImagePlus className="h-6 w-6" />
            </span>
            <span className="text-sm font-semibold">{t("pd.dropzone.title")}</span>
            <span className="text-xs text-muted-foreground">{t("pd.dropzone.hint")}</span>
          </button>
        )}

        {/* Note + language + submit */}
        <div className="mt-5 grid gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">{t("pd.note.label")}</span>
            <textarea
              value={note}
              rows={2}
              maxLength={MAX_NOTE}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t("pd.note.placeholder")}
              className="min-h-[44px] resize-none rounded-xl border border-border/60 bg-card/70 px-4 py-2.5 text-sm outline-none transition placeholder:text-muted-foreground/70 focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">{t("pd.language.label")}</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="h-11 rounded-xl border border-border/60 bg-card/70 px-3 text-sm outline-none transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20"
              >
                {LANGUAGE_OPTIONS.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => void solve()}
              disabled={busy}
              className="flex h-11 min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 px-5 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 transition hover:from-emerald-600 hover:to-teal-600 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
            >
              {busy ? <Loader2 className="h-4.5 w-4.5 animate-spin" /> : <Send className="h-4.5 w-4.5" />}
              {busy ? t("pd.submitting") : t("pd.submit")}
            </button>
          </div>
        </div>
      </section>

      {/* Error bar */}
      {error && errorText && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2 text-xs text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorText}</span>
          </div>
          {image && (
            <button
              type="button"
              onClick={() => void solve()}
              disabled={busy}
              className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full bg-amber-400/20 px-4 text-xs font-semibold text-amber-200 ring-1 ring-amber-400/40 transition hover:bg-amber-400/30 disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" /> {t("pd.retry")}
            </button>
          )}
        </section>
      )}

      {/* Skeleton shimmer while solving */}
      {busy && (
        <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6" aria-live="polite" aria-busy="true">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-400" />
            {t("pd.skeleton.thinking")}
          </div>
          <div className="mt-4 space-y-3">
            <div className="h-3 w-3/4 animate-pulse rounded bg-muted" />
            <div className="h-3 w-full animate-pulse rounded bg-muted" />
            <div className="h-3 w-5/6 animate-pulse rounded bg-muted" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
            <div className="h-3 w-full animate-pulse rounded bg-muted" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
          </div>
        </section>
      )}

      {/* Current answer */}
      {!busy && answer && (
        <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-400 text-white shadow shadow-emerald-500/20">
              <Sparkles className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-bold">{t("pd.answer.title")}</h2>
          </div>
          <div className="mt-3 text-sm text-foreground/90 [&>*:last-child]:mb-0">
            <ReactMarkdown components={MD_COMPONENTS}>{answer}</ReactMarkdown>
          </div>
        </section>
      )}

      {/* Recent doubts (session state only) */}
      {recent.length > 0 && (
        <section className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur sm:p-5">
          <h2 className="text-sm font-bold">{t("pd.recent.title")}</h2>
          <ul className="mt-3 space-y-2">
            {recent.map((r) => {
              const expanded = expandedId === r.id;
              return (
                <li key={r.id} className="rounded-xl border border-border/50 bg-background/40">
                  <div className="flex items-start gap-3 p-3">
                    <img
                      src={r.image}
                      alt={t("pd.preview.aria")}
                      className="h-12 w-12 shrink-0 rounded-lg border border-border/50 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      {expanded ? (
                        <div className="text-xs text-foreground/90 [&>*:last-child]:mb-0">
                          <ReactMarkdown components={MD_COMPONENTS}>{r.answer}</ReactMarkdown>
                        </div>
                      ) : (
                        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{r.answer}</p>
                      )}
                      {r.note && (
                        <p className="mt-1 truncate text-[11px] italic text-muted-foreground">{r.note}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : r.id)}
                      aria-expanded={expanded}
                      aria-label={expanded ? t("pd.recent.hide") : t("pd.recent.show")}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    >
                      <ChevronDown className={cn("h-4 w-4 transition-transform", expanded && "rotate-180")} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Tip */}
      <section className="rounded-2xl border border-border/60 bg-card/40 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-300">
            <Lightbulb className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold">{t("pd.tip.title")}</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t("pd.tip.body")}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
