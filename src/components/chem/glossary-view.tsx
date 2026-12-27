"use client";

// ChemQuest — Chemistry Glossary view (Task ID: 16).
//
// A searchable glossary of ~45 core chemistry terms. Lets learners find
// definitions quickly by typing a search term or filtering by category.
//
// Visual style: dark Chem-Verse (slate + emerald primary + amber accent),
// CSS staggered entrance, shadcn Card / Input, lucide icons.
//
// The glossary *content* (terms + definitions) is intentionally English —
// they are scientific vocabulary shared across languages. Only the view
// "chrome" (header title, search placeholder, no-results, category labels)
// goes through useI18n().t() so the surrounding UI translates per locale.

import { useMemo, useState } from "react";
import { BookOpen, Search, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/providers/i18n-provider";
import { GLOSSARY, type GlossaryEntry, type GlossaryCategory } from "@/lib/chem/glossary";

type Filter = "all" | GlossaryCategory;

const FILTERS: { id: Filter; label: string; tone: string }[] = [
  { id: "all", label: "All", tone: "from-primary/20 to-emerald-500/10 text-primary border-primary/40" },
  { id: "atom", label: "Atom", tone: "from-emerald-500/20 to-teal-500/10 text-emerald-300 border-emerald-400/40" },
  { id: "bond", label: "Bond", tone: "from-violet-500/20 to-fuchsia-500/10 text-violet-300 border-violet-400/40" },
  { id: "reaction", label: "Reaction", tone: "from-amber-500/20 to-orange-500/10 text-amber-300 border-amber-400/40" },
  { id: "property", label: "Property", tone: "from-rose-500/20 to-pink-500/10 text-rose-300 border-rose-400/40" },
  { id: "state", label: "State", tone: "from-cyan-500/20 to-sky-500/10 text-cyan-300 border-cyan-400/40" },
];

const CATEGORY_TONE: Record<GlossaryCategory, string> = {
  atom: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
  bond: "bg-violet-500/15 text-violet-300 border-violet-400/30",
  reaction: "bg-amber-500/15 text-amber-300 border-amber-400/30",
  property: "bg-rose-500/15 text-rose-300 border-rose-400/30",
  state: "bg-cyan-500/15 text-cyan-300 border-cyan-400/30",
};

export function GlossaryView() {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Filter>("all");
  const terms = GLOSSARY;

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const searched = q
      ? terms.filter(
          (e) =>
            e.term.toLowerCase().includes(q) ||
            e.definition.toLowerCase().includes(q)
        )
      : terms;
    if (category === "all") return searched;
    return searched.filter((e) => e.category === category);
  }, [query, category, terms]);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = {
      all: terms.length,
      atom: 0,
      bond: 0,
      reaction: 0,
      property: 0,
      state: 0,
    };
    for (const e of terms) c[e.category] += 1;
    return c;
  }, [terms]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div
        className="relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 p-5 sm:p-6"
      >
        <div className="pointer-events-none absolute -top-16 -right-10 h-44 w-44 rounded-full bg-primary/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-amber-400/15 blur-3xl" />
        <div className="relative z-10 flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/25 to-amber-400/20 ring-1 ring-primary/40">
            <BookOpen className="h-6 w-6 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              {t("module.glossary.title")}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("module.glossary.desc")}
            </p>
            <div className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Sparkles className="h-3 w-3 text-amber-400" />
              <span>
                {terms.length} terms · {counts.atom} atom · {counts.bond} bond ·{" "}
                {counts.reaction} reaction · {counts.property} property · {counts.state} state
              </span>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="relative z-10 mt-5">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("glossary.search")}
            aria-label={t("glossary.search")}
            className="h-11 rounded-xl border-border/60 bg-background/60 pl-10 text-sm shadow-inner focus-visible:ring-1 focus-visible:ring-primary"
          />
        </div>
      </div>

      {/* Category filter pills */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const active = category === f.id;
          const count = counts[f.id];
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setCategory(f.id)}
              aria-pressed={active}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all",
                active
                  ? cn("bg-gradient-to-br shadow-sm", f.tone)
                  : "border-border/60 bg-card/60 text-muted-foreground hover:text-foreground hover:bg-secondary/70"
              )}
            >
              {f.label}
              <span
                className={cn(
                  "rounded-full px-1.5 text-[10px] tabular-nums",
                  active ? "bg-background/30" : "bg-background/40"
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Results */}
      {results.length === 0 ? (
        <Card className="flex flex-col items-center justify-center gap-2 border-dashed border-border/60 bg-card/40 p-12 text-center">
          <Search className="h-8 w-8 text-muted-foreground/60" />
          <p className="text-sm text-muted-foreground">{t("glossary.noResults")}</p>
          <p className="text-xs text-muted-foreground/70">
            “{query}” · {category}
          </p>
        </Card>
      ) : (
        <div
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          {results.map((entry) => (
            <div
              key={entry.term}
            >
              <Card
                className={cn(
                  "group h-full border-border/60 bg-card/60 p-4 transition-colors hover:border-primary/40"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold leading-tight text-foreground">
                    {entry.term}
                  </h3>
                  <span
                    className={cn(
                      "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                      CATEGORY_TONE[entry.category]
                    )}
                  >
                    {entry.category}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {entry.definition}
                </p>
              </Card>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default GlossaryView;
