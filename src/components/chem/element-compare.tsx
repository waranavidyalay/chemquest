"use client";

import { useMemo, useState } from "react";
import { GitCompareArrows, Search, X, Lock, Plus } from "lucide-react";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useGame } from "@/store/game";
import {
  ELEMENTS,
  getElement,
  CATEGORY_LABELS,
  CATEGORY_DOT,
  valenceElectrons,
  type ChemElement,
} from "@/lib/chem/elements";
import { cn } from "@/lib/utils";

const MAX_COMPARE = 3;

interface Preset {
  id: string;
  title: string;
  zs: number[];
  tone: string;
}

// Quick-compare presets. Each lists three classic elements; the picker fills
// only the unlocked ones and greys the rest with a Lock icon.
const PRESETS: Preset[] = [
  { id: "alkali", title: "Alkali metals: Li · Na · K", zs: [3, 11, 19], tone: "text-rose-300" },
  { id: "halogens", title: "Halogens: F · Cl · Br", zs: [9, 17, 35], tone: "text-amber-300" },
  { id: "noble", title: "Noble gases: He · Ne · Ar", zs: [2, 10, 18], tone: "text-violet-300" },
  { id: "alkaline", title: "Alkaline earth: Be · Mg · Ca", zs: [4, 12, 20], tone: "text-amber-300" },
  { id: "cn", title: "Life elements: C · N · O", zs: [6, 7, 8], tone: "text-emerald-300" },
  { id: "coinage", title: "Coinage metals: Cu · Ag · Au", zs: [29, 47, 79], tone: "text-amber-300" },
  { id: "ferrous", title: "Ferrous trio: Fe · Co · Ni", zs: [26, 27, 28], tone: "text-sky-300" },
  { id: "pnictogens", title: "Pnictogens: N · P · As", zs: [7, 15, 33], tone: "text-violet-300" },
  { id: "chalcogens", title: "Chalcogens: O · S · Se", zs: [8, 16, 34], tone: "text-amber-300" },
  { id: "boron", title: "Boron group: B · Al · Ga", zs: [5, 13, 31], tone: "text-emerald-300" },
  { id: "reactive-metals", title: "Reactive metals: Na · K · Ca", zs: [11, 19, 20], tone: "text-rose-300" },
  { id: "heavy-noble", title: "Heavy noble: Kr · Xe · Rn", zs: [36, 54, 86], tone: "text-violet-300" },
  { id: "period1", title: "Period 1: H · He", zs: [1, 2], tone: "text-violet-300" },
  { id: "period2", title: "Period 2: Li · C · Ne", zs: [3, 6, 10], tone: "text-emerald-300" },
  { id: "period3", title: "Period 3: Na · Si · Ar", zs: [11, 14, 18], tone: "text-amber-300" },
  { id: "period4", title: "Period 4: K · Fe · Kr", zs: [19, 26, 36], tone: "text-sky-300" },
  { id: "period5", title: "Period 5: Rb · Ag · Xe", zs: [37, 47, 54], tone: "text-rose-300" },
  { id: "period6", title: "Period 6: Cs · Au · Rn", zs: [55, 79, 86], tone: "text-amber-300" },
  { id: "period7", title: "Period 7: Fr · U · Og", zs: [87, 92, 118], tone: "text-violet-300" },
  { id: "group1", title: "Group 1 full: Li · Na · K · Rb", zs: [3, 11, 19, 37], tone: "text-rose-300" },
  { id: "group2", title: "Group 2 full: Be · Mg · Ca · Sr", zs: [4, 12, 20, 38], tone: "text-amber-300" },
  { id: "group17", title: "Group 17 full: F · Cl · Br · I", zs: [9, 17, 35, 53], tone: "text-amber-300" },
  { id: "group18", title: "Group 18 full: He · Ne · Ar · Kr", zs: [2, 10, 18, 36], tone: "text-violet-300" },
  { id: "first-row-tm", title: "1st-row TM: Sc · Ti · V · Cr · Mn", zs: [21, 22, 23, 24, 25], tone: "text-sky-300" },
  { id: "second-row-tm", title: "2nd-row TM: Y · Zr · Mo · Pd · Ag", zs: [39, 40, 42, 46, 47], tone: "text-sky-300" },
  { id: "third-row-tm", title: "3rd-row TM: La · W · Pt · Au · Hg", zs: [57, 74, 78, 79, 80], tone: "text-sky-300" },
  { id: "platinum-group", title: "Platinum group: Ru · Rh · Pd · Os · Ir · Pt", zs: [44, 45, 46, 76, 77, 78], tone: "text-amber-300" },
  { id: "refractory", title: "Refractory: V · Nb · Ta · Cr · Mo · W", zs: [23, 41, 73, 24, 42, 74], tone: "text-rose-300" },
  { id: "metalloids", title: "Metalloids: B · Si · Ge · As · Sb · Te", zs: [5, 14, 32, 33, 51, 52], tone: "text-emerald-300" },
  { id: "post-tm", title: "Post-TM: Al · Ga · In · Sn · Tl · Pb · Bi", zs: [13, 31, 49, 50, 81, 82, 83], tone: "text-amber-300" },
  { id: "lanthanides", title: "Lanthanides: La · Ce · Nd · Eu · Gd · Yb", zs: [57, 58, 60, 63, 64, 70], tone: "text-violet-300" },
  { id: "actinides", title: "Actinides: Ac · Th · U · Pu · Am · Cf", zs: [89, 90, 92, 94, 95, 98], tone: "text-rose-300" },
  { id: "biological", title: "Biological: H · C · N · O · P · S · Fe", zs: [1, 6, 7, 8, 15, 16, 26], tone: "text-emerald-300" },
  { id: "semiconductors", title: "Semiconductors: B · Si · Ge · As · Ga · P", zs: [5, 14, 32, 33, 31, 15], tone: "text-cyan-300" },
  { id: "radioactive", title: "Radioactive: U · Th · Ra · Rn · Pu · Po", zs: [92, 90, 88, 86, 94, 84], tone: "text-rose-300" },
  { id: "earth-crust", title: "Earth's crust: O · Si · Al · Fe · Ca · Na", zs: [8, 14, 13, 26, 20, 11], tone: "text-amber-300" },
  { id: "human-body", title: "Human body: O · C · H · N · Ca · P · K", zs: [8, 6, 1, 7, 20, 15, 19], tone: "text-emerald-300" },
  { id: "catalysts", title: "Catalysts: Fe · Ni · Pt · Pd · V · Cr", zs: [26, 28, 78, 46, 23, 24], tone: "text-sky-300" },
  { id: "biometals", title: "Bio metals: Fe · Cu · Zn · Mn · Mo · Co", zs: [26, 29, 30, 25, 42, 27], tone: "text-emerald-300" },
  { id: "alloys", title: "Alloy metals: Fe · C · Cr · Ni · Cu · Zn · Sn", zs: [26, 6, 24, 28, 29, 30, 50], tone: "text-amber-300" },
  { id: "diagonal", title: "Diagonal relationship: Li · Mg · Be · Al", zs: [3, 12, 4, 13], tone: "text-violet-300" },
  { id: "reactivity-series", title: "Reactivity: K · Na · Ca · Mg · Al · Zn · Fe · Cu · Ag", zs: [19, 11, 20, 12, 13, 30, 26, 29, 47], tone: "text-rose-300" },
  { id: "allotropes", title: "Allotropes of: C · P · S · O", zs: [6, 15, 16, 8], tone: "text-emerald-300" },
  { id: "colorful-ions", title: "Colorful ions: Cu · Fe · Ni · Co · Cr · Mn", zs: [29, 26, 28, 27, 24, 25], tone: "text-violet-300" },
  { id: "precious", title: "Precious metals: Au · Ag · Pt · Pd · Rh · Ir", zs: [79, 47, 78, 46, 45, 77], tone: "text-amber-300" },
  { id: "lightest", title: "Lightest: H · He · Li · Be", zs: [1, 2, 3, 4], tone: "text-violet-300" },
  { id: "heaviest", title: "Heaviest: U · Pu · Am · Cf · Og", zs: [92, 94, 95, 98, 118], tone: "text-rose-300" },
  { id: "liquid-stp", title: "Liquid at STP: Hg · Br", zs: [80, 35], tone: "text-cyan-300" },
  { id: "gas-stp", title: "Gas at STP: H · He · N · O · F · Ne · Cl · Ar", zs: [1, 2, 7, 8, 9, 10, 17, 18], tone: "text-violet-300" },
  { id: "magnetic", title: "Magnetic: Fe · Co · Ni", zs: [26, 27, 28], tone: "text-sky-300" },
  { id: "fission", title: "Nuclear fuels: U · Pu · Th", zs: [92, 94, 90], tone: "text-rose-300" },
];

interface RowDef {
  key: string;
  label: string;
  value: (e: ChemElement) => React.ReactNode;
}

const ROWS: RowDef[] = [
  { key: "z", label: "Atomic Number", value: (e) => String(e.z) },
  { key: "symbol", label: "Symbol", value: (e) => e.symbol },
  { key: "name", label: "Name", value: (e) => e.name },
  { key: "mass", label: "Atomic Mass", value: (e) => `${e.mass} u` },
  {
    key: "category",
    label: "Category",
    value: (e) => (
      <span className="inline-flex items-center gap-1.5">
        <span className={cn("h-2 w-2 rounded-full", CATEGORY_DOT[e.category])} />
        {CATEGORY_LABELS[e.category]}
      </span>
    ),
  },
  { key: "group", label: "Group", value: (e) => (e.group ? String(e.group) : "f-block") },
  { key: "period", label: "Period", value: (e) => String(e.period) },
  {
    key: "state",
    label: "State",
    value: (e) => e.state.charAt(0).toUpperCase() + e.state.slice(1),
  },
  {
    key: "en",
    label: "Electronegativity",
    value: (e) => (e.electronegativity != null ? String(e.electronegativity) : "—"),
  },
  { key: "valence", label: "Valence e⁻", value: (e) => String(valenceElectrons(e)) },
  { key: "shells", label: "Shells", value: (e) => e.shells.join(" · ") },
  {
    key: "mp",
    label: "Melting Point (K)",
    value: (e) => (e.meltingPoint != null ? `${e.meltingPoint} K` : "—"),
  },
  {
    key: "bp",
    label: "Boiling Point (K)",
    value: (e) => (e.boilingPoint != null ? `${e.boilingPoint} K` : "—"),
  },
  {
    key: "density",
    label: "Density",
    value: (e) =>
      e.density != null
        ? `${e.density} ${e.state === "gas" ? "g/L" : "g/cm³"}`
        : "—",
  },
  { key: "ox", label: "Oxidation States", value: (e) => e.oxidationStates ?? "—" },
  {
    key: "config",
    label: "Electron Configuration",
    value: (e) => <span className="font-mono text-xs">{e.electronConfig ?? "—"}</span>,
  },
  { key: "isotope", label: "Common Isotope", value: (e) => e.commonIsotope ?? "—" },
  {
    key: "crystal",
    label: "Crystal Structure",
    value: (e) => e.crystalStructure ?? "—",
  },
  { key: "discovered", label: "Discovered", value: (e) => e.discovered },
];

/** Convert "#RRGGBB" (or "#RGB") to an rgba() string with the given alpha. */
function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return hex;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Perceived luminance check so symbol badges stay readable on any CPK color. */
function isLightColor(hex: string): boolean {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return false;
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luminance > 0.6;
}

export function ElementCompare() {
  const { unlockedElements } = useGame();
  const [selected, setSelected] = useState<number[]>([]);
  const [query, setQuery] = useState("");

  const unlockedSet = useMemo(() => new Set(unlockedElements), [unlockedElements]);

  const unlockedEls = useMemo(
    () => ELEMENTS.filter((e) => unlockedSet.has(e.z)),
    [unlockedSet]
  );

  const filteredEls = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return unlockedEls;
    return unlockedEls.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.symbol.toLowerCase().includes(q) ||
        String(e.z) === q
    );
  }, [unlockedEls, query]);

  const selectedEls = useMemo(
    () =>
      selected
        .map((z) => getElement(z))
        .filter((e): e is ChemElement => Boolean(e)),
    [selected]
  );

  const addElement = (z: number) => {
    if (selected.length >= MAX_COMPARE) return;
    if (selected.includes(z)) return;
    setSelected((prev) => [...prev, z]);
  };

  const removeElement = (z: number) => {
    setSelected((prev) => prev.filter((x) => x !== z));
  };

  const clearAll = () => setSelected([]);

  const applyPreset = (preset: Preset) => {
    // Dedupe so presets can never insert the same element twice
    const seen = new Set<number>();
    const fillable = preset.zs.filter((z) => {
      if (!unlockedSet.has(z) || seen.has(z)) return false;
      seen.add(z);
      return true;
    });
    if (fillable.length === 0) return;
    setSelected(fillable.slice(0, MAX_COMPARE));
  };

  return (
    <section
      className="space-y-4"
    >
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/25 to-teal-500/10 text-emerald-300">
              <GitCompareArrows className="h-5 w-5" />
            </span>
            Element Comparison
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Pick 2 or 3 elements and compare their properties side-by-side.
          </p>
        </div>
        {selectedEls.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearAll}
            className="text-muted-foreground"
          >
            Clear all
          </Button>
        )}
      </div>

      {/* Main card */}
      <div className="rounded-2xl border border-border/60 bg-card/60 p-4 sm:p-6">
        {/* Selected chips */}
        <div className="flex flex-wrap items-center gap-2">
          
            {selectedEls.map((e) => (
              <div
                key={e.z}
                className="flex items-center gap-2 rounded-full border border-border/60 bg-background/60 py-1 pl-2 pr-1"
              >
                <span
                  className={cn("h-2.5 w-2.5 rounded-full", CATEGORY_DOT[e.category])}
                />
                <span className="text-sm font-bold">{e.symbol}</span>
                <span className="hidden text-xs text-muted-foreground sm:inline">
                  {e.name}
                </span>
                <button
                  type="button"
                  onClick={() => removeElement(e.z)}
                  aria-label={`Remove ${e.name}`}
                  className="flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-rose-500/15 hover:text-rose-300"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          
          {selectedEls.length < MAX_COMPARE && (
            <Badge
              variant="outline"
              className="gap-1 border-primary/30 bg-primary/5 text-primary"
            >
              <Plus className="h-3 w-3" /> {selectedEls.length}/{MAX_COMPARE} selected
            </Badge>
          )}
        </div>

        {/* Picker + table / empty state */}
        <div className="mt-4 grid gap-4 lg:grid-cols-[280px_1fr]">
          {/* Picker */}
          <div className="rounded-xl border border-border/60 bg-background/40 p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, symbol, or Z…"
                className="pl-8"
                aria-label="Search unlocked elements"
              />
            </div>
            <div className="mt-3 max-h-72 space-y-0.5 overflow-y-auto cv-scroll pr-1 lg:max-h-[30rem]">
              {filteredEls.length === 0 ? (
                <p className="px-2 py-6 text-center text-xs text-muted-foreground">
                  No unlocked elements match &ldquo;{query}&rdquo;.
                </p>
              ) : (
                filteredEls.map((e) => {
                  const isSel = selected.includes(e.z);
                  const disabled = isSel || selected.length >= MAX_COMPARE;
                  return (
                    <button
                      key={e.z}
                      type="button"
                      disabled={disabled}
                      onClick={() => addElement(e.z)}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors",
                        disabled
                          ? "cursor-not-allowed opacity-50"
                          : "hover:bg-primary/10 hover:text-primary"
                      )}
                    >
                      <span className="w-5 text-right text-xs tabular-nums text-muted-foreground">
                        {e.z}
                      </span>
                      <span
                        className={cn(
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold",
                          isLightColor(e.color) ? "text-slate-900" : "text-white"
                        )}
                        style={{ backgroundColor: e.color }}
                      >
                        {e.symbol}
                      </span>
                      <span className="flex-1 truncate">{e.name}</span>
                      <span
                        className={cn("h-2 w-2 rounded-full", CATEGORY_DOT[e.category])}
                      />
                    </button>
                  );
                })
              )}
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">
              {unlockedEls.length} unlocked element
              {unlockedEls.length === 1 ? "" : "s"} available.
            </p>
          </div>

          {/* Table or empty state */}
          <div>
            {selectedEls.length >= 2 ? (
              <ComparisonTable elements={selectedEls} />
            ) : (
              <EmptyState
                unlockedSet={unlockedSet}
                onApply={applyPreset}
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Comparison table                                                    */
/* ------------------------------------------------------------------ */

function ComparisonTable({ elements }: { elements: ChemElement[] }) {
  return (
    <div className="overflow-x-auto cv-scroll rounded-xl border border-border/60">
      <table className="w-full caption-bottom text-sm">
        <TableHeader>
          <TableRow className="border-border/60 bg-background/40 hover:bg-transparent">
            <TableHead className="sticky left-0 z-10 bg-card/90 backdrop-blur text-xs uppercase tracking-wide text-muted-foreground">
              Property
            </TableHead>
            {elements.map((e) => (
              <TableHead
                key={e.z}
                className="border-l border-border/40 text-center align-bottom"
                style={{ backgroundColor: withAlpha(e.color, 0.15) }}
              >
                <div className="flex flex-col items-center gap-1 pb-1">
                  <span
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-md text-sm font-black",
                      isLightColor(e.color) ? "text-slate-900" : "text-white"
                    )}
                    style={{ backgroundColor: e.color }}
                  >
                    {e.symbol}
                  </span>
                  <span className="text-xs font-semibold text-foreground">{e.name}</span>
                  <span className="text-[10px] tabular-nums text-muted-foreground">
                    #{e.z}
                  </span>
                </div>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {ROWS.map((row) => (
            <TableRow key={row.key} className="border-border/40">
              <TableCell className="sticky left-0 z-10 bg-card/90 backdrop-blur text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {row.label}
              </TableCell>
              {elements.map((e) => (
                <TableCell
                  key={e.z}
                  className="border-l border-border/30 text-center font-medium text-foreground"
                >
                  {row.value(e)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Empty state with quick-compare presets                              */
/* ------------------------------------------------------------------ */

function EmptyState({
  unlockedSet,
  onApply,
}: {
  unlockedSet: Set<number>;
  onApply: (p: Preset) => void;
}) {
  return (
    <div className="flex h-full min-h-[20rem] flex-col items-center justify-center rounded-xl border border-dashed border-border/60 bg-background/30 p-6 text-center">
      <div
        className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/20 to-amber-400/10 text-emerald-300"
      >
        <GitCompareArrows className="h-7 w-7" />
      </div>
      <h3 className="mt-4 text-base font-bold">Compare two or three elements</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        Pick elements from the list on the left, or try a quick-compare preset
        below.
      </p>

      <div className="mt-5 grid w-full max-w-md gap-2">
        {PRESETS.map((p) => {
          const locked = p.zs.filter((z) => !unlockedSet.has(z));
          const fillable = p.zs.filter((z) => unlockedSet.has(z));
          const disabled = fillable.length === 0;
          return (
            <button
              key={p.id}
              type="button"
              disabled={disabled}
              onClick={() => onApply(p)}
              className={cn(
                "group flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all",
                disabled
                  ? "cursor-not-allowed border-border/40 bg-background/20 opacity-50"
                  : "border-border/60 bg-card/50 hover:border-primary/50 hover:bg-primary/5"
              )}
            >
              <span className="flex flex-col gap-1">
                <span className={cn("text-xs font-bold", p.tone)}>{p.title}</span>
                <span className="text-[11px] text-muted-foreground">
                  {disabled
                    ? "Unlock elements to use this preset"
                    : locked.length > 0
                      ? `${fillable.length} ready · ${locked.length} locked`
                      : "Tap to load all three"}
                </span>
              </span>
              <div className="flex shrink-0 flex-wrap gap-1">
                {p.zs.map((z, zIdx) => {
                  const isLocked = locked.includes(z);
                  const el = getElement(z);
                  return (
                    <span
                      key={`${z}-${zIdx}`}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-bold",
                        isLocked
                          ? "bg-muted/40 text-muted-foreground"
                          : "bg-primary/10 text-primary"
                      )}
                    >
                      {isLocked && <Lock className="h-2.5 w-2.5" />}
                      {el?.symbol ?? `Z${z}`}
                    </span>
                  );
                })}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
