"use client";

import { useMemo, useState } from "react";
import { Search, Filter, X, Clock, Zap } from "lucide-react";
import { ELEMENTS, CATEGORY_LABELS, type ElementCategory } from "@/lib/chem/elements";
import { ElementTile } from "./element-tile";
import { ElementDetail } from "./element-detail";
import { useGame } from "@/store/game";
import { useI18n } from "@/components/providers/i18n-provider";
import { getElementName } from "@/lib/chem/element-i18n";
import type { ChemElement } from "@/lib/chem/elements";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type FilterKey =
  | "all"
  | "metals"
  | "nonmetals"
  | "noble"
  | "halogen"
  | "reactive"
  | "precious"
  | "lanthanide";

const FILTER_KEYS: FilterKey[] = [
  "all",
  "metals",
  "nonmetals",
  "halogen",
  "noble",
  "reactive",
  "precious",
  "lanthanide",
];

const FILTER_LABEL_KEY: Record<FilterKey, string> = {
  all: "pt.all",
  metals: "pt.metals",
  nonmetals: "pt.nonmetals",
  halogen: "pt.halogens",
  noble: "pt.noble",
  reactive: "pt.reactive",
  precious: "pt.precious",
  lanthanide: "pt.rareEarths",
};

const PRECIOUS = new Set(["Au", "Ag", "Pt", "Pd", "Rh", "Ir", "Os", "Ru"]);
const REACTIVE = new Set(["F", "Fr", "Cs", "Na", "K", "Cl", "Br", "Rb", "Ra"]);

function matches(el: ChemElement, f: FilterKey): boolean {
  switch (f) {
    case "all":
      return true;
    case "metals":
      return ["alkali", "alkaline", "transition", "post", "lanthanide", "actinide"].includes(
        el.category
      );
    case "nonmetals":
      return ["nonmetal", "metalloid"].includes(el.category);
    case "halogen":
      return el.category === "halogen";
    case "noble":
      return el.category === "noble";
    case "reactive":
      return REACTIVE.has(el.symbol);
    case "precious":
      return PRECIOUS.has(el.symbol);
    case "lanthanide":
      return el.category === "lanthanide" || el.category === "actinide";
  }
}

const LEGEND: ElementCategory[] = [
  "alkali",
  "alkaline",
  "transition",
  "post",
  "metalloid",
  "nonmetal",
  "halogen",
  "noble",
  "lanthanide",
  "actinide",
];

const RECENT_KEY = "chemquest-recent-elements";
const MAX_RECENT = 6;

export function PeriodicTable() {
  const { unlockedElements } = useGame();
  const { t, locale } = useI18n();
  const [active, setActive] = useState<FilterKey>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<ChemElement | null>(null);
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState<number[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      if (raw) return JSON.parse(raw).slice(0, MAX_RECENT);
    } catch {}
    return [];
  });

  const unlocked = new Set(unlockedElements);
  const filtered = useMemo(() => {
    if (!query.trim()) return ELEMENTS;
    const q = query.trim().toLowerCase();
    return ELEMENTS.filter((e) => {
      const name = getElementName(e.z, locale).toLowerCase();
      return name.includes(q) || e.symbol.toLowerCase() === q || String(e.z) === q;
    });
  }, [query, locale]);

  const filterSet = useMemo(() => {
    return new Set(ELEMENTS.filter((e) => matches(e, active)).map((e) => e.z));
  }, [active]);

  const handleSelect = (el: ChemElement) => {
    setSelected(el);
    setOpen(true);
    // Track recently viewed (only unlocked, dedupe, most-recent-first)
    if (unlocked.has(el.z)) {
      setRecent((prev) => {
        const next = [el.z, ...prev.filter((z) => z !== el.z)].slice(0, MAX_RECENT);
        try {
          localStorage.setItem(RECENT_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
    }
  };

  const quickJump = (z: number) => {
    const el = ELEMENTS.find((e) => e.z === z);
    if (el) handleSelect(el);
  };

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <Filter className="mr-1 h-4 w-4 text-muted-foreground" />
          {FILTER_KEYS.map((key) => (
            <button
              key={key}
              onClick={() => setActive(key)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                active === key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border/60 bg-card/50 text-muted-foreground hover:text-foreground"
              )}
            >
              {t(FILTER_LABEL_KEY[key])}
            </button>
          ))}
        </div>
        <div className="relative w-full lg:w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("pt.searchPlaceholder")}
            className="pl-9 pr-9"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Recently viewed quick-jump */}
      {recent.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            <Clock className="h-3 w-3" /> {t("pt.recentlyViewed")}
          </span>
          {recent.map((z) => {
            const el = ELEMENTS.find((e) => e.z === z);
            if (!el) return null;
            return (
              <button
                key={z}
                onClick={() => quickJump(z)}
                className="flex items-center gap-1 rounded-full border border-border/60 bg-card/50 px-2 py-0.5 text-[11px] font-medium transition-colors hover:border-primary/50 hover:text-primary"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: el.color === "#ffffff" ? "#cbd5e1" : el.color }}
                />
                {el.symbol}
              </button>
            );
          })}
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-x-3 gap-y-1.5">
        {LEGEND.map((c) => (
          <span key={c} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span className={cn("h-2.5 w-2.5 rounded-full", `cat-dot-${c}`)} />
            {CATEGORY_LABELS[c]}
          </span>
        ))}
      </div>

      {/* Table */}
      <div
        className="overflow-x-auto cv-scroll pb-2"
      >
        <div
          className="grid min-w-[760px] gap-1"
          style={{
            gridTemplateColumns: "repeat(18, minmax(0, 1fr))",
            gridTemplateRows: "repeat(10, minmax(0, 1fr))",
          }}
        >
          {ELEMENTS.map((el) => {
            const isUnlocked = unlocked.has(el.z);
            const inFilter = filterSet.has(el.z);
            const inSearch = filtered.some((f) => f.z === el.z);
            return (
              <ElementTile
                key={el.z}
                element={el}
                unlocked={isUnlocked}
                onClick={() => handleSelect(el)}
                dimmed={!inFilter || (!inSearch && !!query.trim())}
              />
            );
          })}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        {t("pt.summary", { n: unlockedElements.length })}
      </p>

      <ElementDetail element={selected} open={open} onOpenChange={setOpen} />
    </div>
  );
}
