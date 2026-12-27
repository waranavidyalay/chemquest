"use client";

/* ------------------------------------------------------------------ */
/*  Task ID: 11 — Molecule Gallery                                     */
/*  Browseable 3D molecule collection with bond-type filters and      */
/*  "Forge again" reward flow (addXp + grantAtoms + recordMolecule-   */
/*  Forged). Self-contained — no other file modified.                 */
/* ------------------------------------------------------------------ */

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Link2,
  Atom,
  FlaskConical,
  Sparkles,
  X,
  Eye,
} from "lucide-react";
import { MOLECULES, type Molecule } from "@/lib/chem/molecules";
import { getElement } from "@/lib/chem/elements";
import { useGame } from "@/store/game";
import { useI18n } from "@/components/providers/i18n-provider";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* 3D viewer (client only — same pattern as bonding-lab)              */
/* ------------------------------------------------------------------ */
const MoleculeViewer = dynamic(() => import("./molecule-viewer"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </div>
  ),
});

/* ------------------------------------------------------------------ */
/* Static config                                                       */
/* ------------------------------------------------------------------ */

type BondType = "ionic" | "covalent" | "metallic";

const BOND_META: Record<
  BondType,
  { label: string; badge: string; dot: string; text: string; glow: string }
> = {
  ionic: {
    label: "Ionic",
    badge: "border-rose-500/40 bg-rose-500/10 text-rose-300",
    dot: "bg-rose-400",
    text: "text-rose-300",
    glow: "from-rose-950/40",
  },
  covalent: {
    label: "Covalent",
    badge: "border-violet-500/40 bg-violet-500/10 text-violet-300",
    dot: "bg-violet-400",
    text: "text-violet-300",
    glow: "from-violet-950/40",
  },
  metallic: {
    label: "Metallic",
    badge: "border-amber-500/40 bg-amber-500/10 text-amber-300",
    dot: "bg-amber-400",
    text: "text-amber-300",
    glow: "from-amber-950/40",
  },
};

const FILTERS: { id: BondType | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "ionic", label: "Ionic" },
  { id: "covalent", label: "Covalent" },
  { id: "metallic", label: "Metallic" },
];

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */

export function MoleculeGallery() {
  const { t } = useI18n();
  const { addXp, grantAtoms, recordMoleculeForged } = useGame();
  const [filter, setFilter] = useState<BondType | "all">("all");
  const [selected, setSelected] = useState<Molecule | null>(null);
  const molecules = MOLECULES;

  const filtered = useMemo(() => {
    if (filter === "all") return molecules;
    return molecules.filter((m) => m.bondType === filter);
  }, [filter, molecules]);

  const handleForgeAgain = (molecule: Molecule) => {
    const atomReward = Math.round(molecule.xp / 2);
    addXp(molecule.xp);
    grantAtoms(atomReward);
    recordMoleculeForged();
    toast.success(`Forged ${molecule.name} again!`, {
      description: `+${molecule.xp} XP · +${atomReward} Atoms · ${BOND_META[molecule.bondType].label} bond revisited.`,
      icon: "⚗️",
    });
    setSelected(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="rounded-2xl border border-border/60 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <FlaskConical className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Molecule Gallery
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Browse the complete collection of{" "}
              <span className="font-medium text-primary">3D molecules</span>,
              explore ball-and-stick models, and learn how ionic, covalent,
              and metallic bonds shape the world around you.
            </p>
          </div>
        </div>
      </header>

      {/* Filters + count */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Filter molecules by bond type"
          className="flex flex-wrap gap-2"
        >
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(f.id)}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                    : "border-border/60 bg-card/60 text-muted-foreground hover:bg-card hover:text-foreground"
                )}
              >
                {f.label}
              </button>
            );
          })}
        </div>
        <span className="text-xs text-muted-foreground" aria-live="polite">
          {filtered.length} molecule{filtered.length === 1 ? "" : "s"}
        </span>
      </div>

      {/* Grid / empty state */}
      {filtered.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          
            {filtered.map((m, i) => (
              <div
                key={m.id}
              >
                <MoleculeCard
                  molecule={m}
                  onView={() => setSelected(m)}
                />
              </div>
            ))}
          
        </div>
      )}

      {/* Detail Dialog */}
      <Dialog
        open={!!selected}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <DialogContent
          className="max-w-3xl gap-0 p-0 sm:rounded-2xl"
          aria-describedby={undefined}
        >
          {selected && (
            <MoleculeDetail
              molecule={selected}
              onForge={handleForgeAgain}
              onClose={() => setSelected(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Molecule card                                                       */
/* ------------------------------------------------------------------ */

function MoleculeCard({
  molecule,
  onView,
}: {
  molecule: Molecule;
  onView: () => void;
}) {
  const meta = BOND_META[molecule.bondType];

  return (
    <div>
      <Card className="group relative h-full gap-0 overflow-hidden rounded-2xl border-border/60 bg-card/60 p-5 transition-colors hover:border-primary/40">
        {/* bond-type badge */}
        <div className="absolute right-3 top-3">
          <Badge variant="outline" className={cn("border", meta.badge)}>
            <span className={cn("mr-1 h-1.5 w-1.5 rounded-full", meta.dot)} />
            {meta.label}
          </Badge>
        </div>

        {/* formula */}
        <div className="mb-1.5 pr-20">
          <span className="text-3xl font-black tracking-tight text-foreground sm:text-4xl">
            {molecule.formula}
          </span>
        </div>
        <div className="mb-4 flex items-center gap-1.5 text-sm text-muted-foreground">
          <Atom className="h-3.5 w-3.5 text-primary" />
          {molecule.name}
        </div>

        {/* mini recipe chips */}
        <div className="mb-4 flex flex-wrap gap-1.5">
          {molecule.recipe.map((r) => {
            const el = getElement(r.z);
            return (
              <span
                key={r.z}
                className="inline-flex items-center gap-1 rounded-md border border-border/60 bg-background/40 px-2 py-0.5 text-[11px] font-medium"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: el?.color ?? "#888" }}
                />
                {r.count}× {el?.symbol ?? "?"}
              </span>
            );
          })}
        </div>

        {/* footer */}
        <div className="mt-auto flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            {molecule.xp} XP
          </span>
          <Button size="sm" variant="secondary" onClick={onView}>
            <Eye className="h-3.5 w-3.5" />
            View 3D
          </Button>
        </div>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Detail dialog body                                                  */
/* ------------------------------------------------------------------ */

function MoleculeDetail({
  molecule,
  onForge,
  onClose,
}: {
  molecule: Molecule;
  onForge: (m: Molecule) => void;
  onClose: () => void;
}) {
  const meta = BOND_META[molecule.bondType];
  const atomReward = Math.round(molecule.xp / 2);

  return (
    <div className="flex flex-col">
      {/* Header band */}
      <div
        className={cn(
          "relative overflow-hidden border-b border-border/60 bg-gradient-to-br to-slate-900 p-5 sm:p-6",
          meta.glow
        )}
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-wrap items-center gap-3 pr-8">
          <h3 className="text-3xl font-black tracking-tight sm:text-4xl">
            {molecule.formula}
          </h3>
          <Badge variant="outline" className={cn("border", meta.badge)}>
            <span className={cn("mr-1.5 h-1.5 w-1.5 rounded-full", meta.dot)} />
            {meta.label}
          </Badge>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {molecule.name} · {molecule.bondType} bond
        </p>
      </div>

      {/* Body: 3D viewer + meta */}
      <div className="grid gap-5 p-5 sm:p-6 md:grid-cols-2">
        {/* LEFT: 3D viewer */}
        <div className="relative h-64 overflow-hidden rounded-xl border border-border/60 bg-gradient-to-br from-slate-950 to-slate-900 md:h-80">
          <MoleculeViewer molecule={molecule} />
          <div className="pointer-events-none absolute bottom-2 left-2 text-[10px] text-muted-foreground">
            drag to rotate · scroll to zoom
          </div>
        </div>

        {/* RIGHT: details */}
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-foreground/90">
            {molecule.description}
          </p>

          {/* Fun fact */}
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-300">
              <Sparkles className="h-3.5 w-3.5" /> Fun Fact
            </div>
            <p className="text-sm text-amber-100/90">{molecule.fact}</p>
          </div>

          {/* Recipe */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <Link2 className="h-3.5 w-3.5" /> Recipe
            </div>
            <div className="flex flex-wrap gap-2">
              {molecule.recipe.map((r) => {
                const el = getElement(r.z);
                return (
                  <span
                    key={r.z}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-card/60 px-2.5 py-1 text-xs"
                  >
                    <span
                      className="h-3 w-3 rounded-full ring-1 ring-white/20"
                      style={{ backgroundColor: el?.color ?? "#888" }}
                    />
                    <span className="font-bold text-foreground">
                      {el?.symbol ?? "?"}
                    </span>
                    <span className="text-muted-foreground">×{r.count}</span>
                  </span>
                );
              })}
            </div>
          </div>

          {/* Reward summary */}
          <div className="flex items-center justify-between rounded-lg border border-border/60 bg-card/40 px-3 py-2">
            <span className="text-xs text-muted-foreground">Reward</span>
            <span className="text-sm font-semibold text-amber-300">
              +{molecule.xp} XP · +{atomReward} Atoms
            </span>
          </div>

          {/* Forge again */}
          <Button
            className="w-full"
            onClick={() => onForge(molecule)}
          >
            <Sparkles className="h-4 w-4" />
            Forge again (+{molecule.xp} XP)
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Empty state                                                         */
/* ------------------------------------------------------------------ */

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border/60 bg-card/30 px-6 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted/40">
        <FlaskConical className="h-7 w-7 text-muted-foreground" />
      </div>
      <p className="text-sm font-medium">No molecules found</p>
      <p className="max-w-sm text-xs text-muted-foreground">
        Try selecting a different bond-type filter to see other molecules in the gallery.
      </p>
    </div>
  );
}
