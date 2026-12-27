"use client";

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import {
  BotMessageSquare,
  Send,
  Trash2,
  RotateCcw,
  Lightbulb,
  BookOpen,
  ListChecks,
  Sigma,
  AlertTriangle,
} from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { cn } from "@/lib/utils";

/* ─── Types ─────────────────────────────────────────────────────────────── */

type Mode = "doubt" | "concept" | "quiz" | "formula";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const STORAGE_KEY = "chemquest-ai-tutor-chat";
const MAX_INPUT = 4000;

/* ─── Suggestions per mode ───────────────────────────────────────────────── */

const SUGGESTIONS: Record<Mode, { en: string; hi: string }[]> = {
  doubt: [
    {
      en: "Why is the atomic radius of chlorine smaller than sodium?",
      hi: "क्लोरीन की परमाणु त्रिज्या सोडियम से छोटी क्यों होती है?",
    },
    {
      en: "Why does ice float on water? Explain with hydrogen bonding.",
      hi: "बर्फ पानी पर क्यों तैरती है? हाइड्रोजन बॉन्डिंग से समझाइए।",
    },
    {
      en: "What is the difference between molar mass and molecular mass?",
      hi: "मोलर द्रव्यमान और आण्विक द्रव्यमान में क्या अंतर है?",
    },
    {
      en: "Why is H₂SO₄ a stronger acid than HCl in some contexts?",
      hi: "H₂SO₄ कुछ संदर्भों में HCl से प्रबल अम्ल क्यों है?",
    },
  ],
  concept: [
    {
      en: "Explain the periodic table structure from scratch.",
      hi: "आवर्त सारणी की संरचना शुरुआत से समझाइए।",
    },
    {
      en: "Teach me ionic vs covalent bonding with examples.",
      hi: "आयनिक और सहसंयोजी बंधन उदाहरण के साथ समझाइए।",
    },
    {
      en: "Explain the mole concept and Avogadro's number.",
      hi: "मोल संकल्पना और एवोगाद्रो संख्या समझाइए।",
    },
    {
      en: "Explain pH and the acid-base scale simply.",
      hi: "pH और अम्ल-क्षार स्केल सरल भाषा में समझाइए।",
    },
  ],
  quiz: [
    { en: "Give me 5 questions on chemical bonding.", hi: "रासायनिक बंधन पर 5 प्रश्न दीजिए।" },
    { en: "Quiz me on acids, bases and salts.", hi: "अम्ल, क्षार और लवण पर क्विज़ दीजिए।" },
    { en: "Give me 5 questions on the periodic table.", hi: "आवर्त सारणी पर 5 प्रश्न दीजिए।" },
    { en: "Practice questions on organic chemistry basics.", hi: "कार्बनिक रसायन पर अभ्यास प्रश्न दीजिए।" },
  ],
  formula: [
    {
      en: "Balance: Fe + O₂ → Fe₂O₃",
      hi: "संतुलित करें: Fe + O₂ → Fe₂O₃",
    },
    {
      en: "Find the molar mass of glucose C₆H₁₂O₆ step by step.",
      hi: "ग्लूकोज़ C₆H₁₂O₆ का मोलर द्रव्यमान चरणबद्ध निकालें।",
    },
    {
      en: "How many moles are in 22 g of CO₂?",
      hi: "22 ग्राम CO₂ में कितने मोल होते हैं?",
    },
    {
      en: "Balance: C₃H₈ + O₂ → CO₂ + H₂O",
      hi: "संतुलित करें: C₃H₈ + O₂ → CO₂ + H₂O",
    },
  ],
};

const MODES: { id: Mode; icon: typeof Lightbulb; key: string; descKey: string }[] = [
  { id: "doubt", icon: Lightbulb, key: "aiTutor.mode.doubt", descKey: "aiTutor.mode.doubt.desc" },
  { id: "concept", icon: BookOpen, key: "aiTutor.mode.concept", descKey: "aiTutor.mode.concept.desc" },
  { id: "quiz", icon: ListChecks, key: "aiTutor.mode.quiz", descKey: "aiTutor.mode.quiz.desc" },
  { id: "formula", icon: Sigma, key: "aiTutor.mode.formula", descKey: "aiTutor.mode.formula.desc" },
];

/* ─── Markdown render helpers ────────────────────────────────────────────── */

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

/* ─── Main component ─────────────────────────────────────────────────────── */

export function AiDoubtSolver() {
  const { t, locale } = useI18n();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<Mode>("doubt");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [lastFailed, setLastFailed] = useState<ChatMessage[] | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  /* Load saved chat */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { messages?: ChatMessage[] };
        if (Array.isArray(parsed.messages)) {
          setMessages(
            parsed.messages
              .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
              .slice(-40)
          );
        }
      }
    } catch {}
    setHydrated(true);
  }, []);

  /* Persist chat */
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ messages: messages.slice(-40) }));
    } catch {}
  }, [messages, hydrated]);

  /* Auto-scroll to newest message */
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, busy]);

  const send = useCallback(
    async (text: string, historyOverride?: ChatMessage[]) => {
      const trimmed = text.trim();
      if (!trimmed || busy) return;

      setError(null);
      setLastFailed(null);
      setInput("");

      const history = historyOverride ?? messages;
      const next: ChatMessage[] = [...history, { role: "user", content: trimmed }];
      setMessages(next);
      setBusy(true);

      try {
        const res = await fetch("/api/ai-tutor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode,
            language: locale === "hi" ? "Hindi" : locale === "en" ? "English" : locale,
            messages: next.map((m) => ({ role: m.role, content: m.content })),
          }),
        });

        if (!res.ok) {
          if (res.status === 429) throw new Error("rate_limited");
          if (res.status === 400) throw new Error("invalid");
          throw new Error("network");
        }
        const data = (await res.json()) as { reply?: string };
        if (!data.reply) throw new Error("empty");
        setMessages((cur) => [...cur, { role: "assistant", content: data.reply as string }]);
        requestAnimationFrame(() => inputRef.current?.focus());
      } catch (e) {
        setLastFailed(history);
        // Roll back the optimistic user message on failure
        setMessages(history);
        const code = e instanceof Error ? e.message : "";
        if (code === "rate_limited") setError("aiTutor.err.rateLimited");
        else if (code === "invalid") setError("aiTutor.err.invalid");
        else setError("aiTutor.err.network");
      } finally {
        setBusy(false);
      }
    },
    [busy, messages, mode, locale]
  );

  const clearChat = () => {
    setMessages([]);
    setError(null);
    setLastFailed(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  };

  const retry = () => {
    if (!lastFailed) return;
    const lastUser = [...lastFailed].reverse().find((m) => m.role === "user");
    if (lastUser) send(lastUser.content, lastFailed);
  };

  const suggestions = useMemo(() => {
    const list = SUGGESTIONS[mode];
    return list.map((s) => (locale === "hi" ? s.hi : s.en));
  }, [mode, locale]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="relative overflow-hidden rounded-2xl border border-violet-500/30 bg-gradient-to-br from-violet-500/10 via-indigo-500/5 to-transparent p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="relative z-10 flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-400 text-white shadow-lg shadow-violet-500/30">
            <BotMessageSquare className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold sm:text-2xl">{t("module.aiTutor.title")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{t("aiTutor.lead")}</p>
          </div>
          {messages.length > 0 && (
            <button
              onClick={clearChat}
              className="flex shrink-0 items-center gap-1.5 rounded-full border border-border/60 bg-card/70 px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground"
              title={t("aiTutor.clear")}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t("aiTutor.clear")}</span>
            </button>
          )}
        </div>
      </section>

      {/* Mode selector */}
      <section>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {MODES.map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                title={t(m.descKey)}
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-xl border px-3 py-2.5 text-center transition-all",
                  active
                    ? "border-violet-500/60 bg-violet-500/15 text-foreground shadow-md shadow-violet-500/10"
                    : "border-border/50 bg-card/50 text-muted-foreground hover:border-violet-500/30 hover:text-foreground"
                )}
              >
                <Icon className={cn("h-4.5 w-4.5 sm:h-5 sm:w-5", active ? "text-violet-400" : "")} />
                <span className="text-xs font-semibold leading-tight">{t(m.key)}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-center text-[11px] text-muted-foreground">{t(MODES.find((m) => m.id === mode)!.descKey)}</p>
      </section>

      {/* Chat area */}
      <section className="flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-card/50">
        <div ref={scrollRef} className="cv-scroll max-h-[480px] min-h-[320px] space-y-4 overflow-y-auto p-4 sm:p-5">
          {messages.length === 0 && !busy ? (
            <div className="flex flex-col items-center justify-center gap-4 py-10 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/20 to-indigo-400/10">
                <BotMessageSquare className="h-7 w-7 text-violet-400" />
              </div>
              <div className="max-w-md">
                <p className="font-semibold">{t("aiTutor.welcome")}</p>
                <p className="mt-1 text-sm text-muted-foreground">{t("aiTutor.welcomeSub")}</p>
              </div>
              <div className="flex max-w-xl flex-wrap items-center justify-center gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="rounded-full border border-border/50 bg-background/60 px-3.5 py-2 text-xs font-medium text-muted-foreground transition hover:border-violet-500/40 hover:text-foreground"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((m, i) => (
                <div key={i} className={cn("flex gap-3", m.role === "user" ? "justify-end" : "justify-start")}>
                  {m.role === "assistant" && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-400 text-white shadow shadow-violet-500/20">
                      <BotMessageSquare className="h-4 w-4" />
                    </div>
                  )}
                  <div
                    className={cn(
                      "max-w-[85%] rounded-2xl px-4 py-3 text-sm sm:max-w-[75%]",
                      m.role === "user"
                        ? "rounded-br-md bg-primary text-primary-foreground shadow-md shadow-primary/20"
                        : "rounded-bl-md border border-border/50 bg-background/70 text-foreground/90"
                    )}
                  >
                    {m.role === "assistant" ? (
                      <div className="[&>*:last-child]:mb-0">
                        <ReactMarkdown components={MD_COMPONENTS}>{m.content}</ReactMarkdown>
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                    )}
                  </div>
                </div>
              ))}

              {busy && (
                <div className="flex gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-400 text-white">
                    <BotMessageSquare className="h-4 w-4" />
                  </div>
                  <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-border/50 bg-background/70 px-4 py-3.5">
                    <span className="ai-dot h-2 w-2 rounded-full bg-violet-400" />
                    <span className="ai-dot h-2 w-2 rounded-full bg-violet-400 [animation-delay:0.2s]" />
                    <span className="ai-dot h-2 w-2 rounded-full bg-violet-400 [animation-delay:0.4s]" />
                    <span className="ml-1.5 text-xs text-muted-foreground">{t("aiTutor.thinking")}</span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Error bar */}
        {error && (
          <div className="flex items-center justify-between gap-3 border-t border-amber-400/30 bg-amber-400/10 px-4 py-2.5">
            <div className="flex items-center gap-2 text-xs text-amber-300">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{t(error)}</span>
            </div>
            {lastFailed && (
              <button
                onClick={retry}
                className="flex shrink-0 items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1.5 text-xs font-semibold text-amber-200 ring-1 ring-amber-400/40 transition hover:bg-amber-400/30"
              >
                <RotateCcw className="h-3.5 w-3.5" /> {t("aiTutor.retry")}
              </button>
            )}
          </div>
        )}

        {/* Input */}
        <div className="border-t border-border/60 bg-background/40 p-3 sm:p-4">
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value.slice(0, MAX_INPUT))}
              onKeyDown={onKeyDown}
              placeholder={t("aiTutor.placeholder")}
              rows={1}
              className="max-h-32 min-h-[44px] flex-1 resize-none rounded-xl border border-border/60 bg-card/70 px-4 py-2.5 text-sm outline-none transition placeholder:text-muted-foreground/70 focus:border-violet-500/50 focus:ring-2 focus:ring-violet-500/20"
            />
            <button
              onClick={() => send(input)}
              disabled={busy || !input.trim()}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-500 text-white shadow-lg shadow-violet-500/25 transition hover:from-violet-600 hover:to-indigo-600 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label={t("aiTutor.send")}
            >
              <Send className="h-4.5 w-4.5" />
            </button>
          </div>
          <div className="mt-1.5 flex items-center justify-between px-1">
            <p className="text-[10px] text-muted-foreground">{t("aiTutor.hint")}</p>
            <p className={cn("text-[10px] tabular-nums", input.length > MAX_INPUT * 0.9 ? "text-amber-400" : "text-muted-foreground/60")}>
              {input.length}/{MAX_INPUT}
            </p>
          </div>
        </div>
      </section>

      {/* Teacher / student tip */}
      <section className="rounded-2xl border border-border/60 bg-card/40 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-300">
            <Lightbulb className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="text-sm font-bold">{t("aiTutor.tip.title")}</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t("aiTutor.tip.body")}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
