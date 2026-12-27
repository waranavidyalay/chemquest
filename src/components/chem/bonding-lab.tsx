"use client";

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
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Atom,
  Link2,
  Sparkles,
  Trash2,
  X,
  Zap,
  ArrowRight,
  BookOpen,
  FlaskConical,
  Layers,
  Info,
  Lightbulb,
  Waves,
} from "lucide-react";
import { MOLECULES, type Molecule } from "@/lib/chem/molecules";
import {
  getElement,
  CATEGORY_LABELS,
  CATEGORY_DOT,
  CATEGORY_CLASS,
  type ElementCategory,
} from "@/lib/chem/elements";
import { useGame } from "@/store/game";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* 3D viewer (client only)                                            */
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
/* Static helpers                                                     */
/* ------------------------------------------------------------------ */

// Distinct atomic numbers that appear in any molecule recipe.
type BondType = "ionic" | "covalent" | "metallic";

const BOND_META: Record<
  BondType,
  { label: string; badge: string; ring: string; dot: string; text: string }
> = {
  ionic: {
    label: "Ionic",
    badge: "border-rose-500/40 bg-rose-500/10 text-rose-300",
    ring: "ring-rose-500/30",
    dot: "bg-rose-400",
    text: "text-rose-300",
  },
  covalent: {
    label: "Covalent",
    badge: "border-violet-500/40 bg-violet-500/10 text-violet-300",
    ring: "ring-violet-500/30",
    dot: "bg-violet-400",
    text: "text-violet-300",
  },
  metallic: {
    label: "Metallic",
    badge: "border-amber-500/40 bg-amber-500/10 text-amber-300",
    ring: "ring-amber-500/30",
    dot: "bg-amber-400",
    text: "text-amber-300",
  },
};

const BOND_EXPLANATION: Record<BondType, string> = {
  ionic:
    "Electron TRANSFER — a metal donates electrons to a non-metal, forming oppositely-charged ions held by attraction.",
  covalent:
    "Electron SHARING — atoms share valence electrons to complete their octets.",
  metallic:
    "A 'sea of electrons' — metal cations sit in a shared pool of delocalised electrons.",
};

function recipeKey(recipe: { z: number; count: number }[]): string {
  return [...recipe]
    .sort((a, b) => a.z - b.z)
    .map((r) => `${r.z}:${r.count}`)
    .join("|");
}

function findMatch(vessel: Record<number, number>, molecules: Molecule[]): Molecule | undefined {
  const arr = Object.entries(vessel)
    .filter(([, c]) => Number(c) > 0)
    .map(([z, count]) => ({ z: Number(z), count: Number(count) }));
  if (!arr.length) return undefined;
  const key = recipeKey(arr);
  return molecules.find((m) => recipeKey(m.recipe) === key);
}

function recipeSummary(recipe: { z: number; count: number }[]): string {
  return recipe
    .map((r) => {
      const el = getElement(r.z);
      return `${r.count} ${el?.symbol ?? "?"}`;
    })
    .join(" + ");
}

/* ------------------------------------------------------------------ */
/* Main component                                                     */
/* ------------------------------------------------------------------ */

export function BondingLab() {
  const { addXp, grantAtoms, recordMoleculeForged } = useGame();
  const [vessel, setVessel] = useState<Record<number, number>>({});
  const [forged, setForged] = useState<Molecule | null>(null);
  const molecules = MOLECULES;

  const paletteElements = useMemo(() => {
    const zs = Array.from(new Set(molecules.flatMap((m) => m.recipe.map((r) => r.z)))).sort((a, b) => a - b);
    return zs.map(getElement).filter(Boolean) as NonNullable<ReturnType<typeof getElement>>[];
  }, [molecules]);

  const match = useMemo(() => findMatch(vessel, molecules), [vessel, molecules]);
  const totalAtoms = useMemo(
    () => Object.values(vessel).reduce((s, c) => s + c, 0),
    [vessel]
  );

  const addAtom = (z: number) =>
    setVessel((v) => ({ ...v, [z]: (v[z] ?? 0) + 1 }));

  const removeAtom = (z: number) =>
    setVessel((v) => {
      const next = { ...v };
      const cur = next[z] ?? 0;
      if (cur <= 1) delete next[z];
      else next[z] = cur - 1;
      return next;
    });

  const clearVessel = () => {
    setVessel({});
    setForged(null);
  };

  const handleForge = () => {
    if (!match) return;
    setForged(match);
    recordMoleculeForged();
    addXp(match.xp);
    const atomReward = Math.round(match.xp / 2);
    grantAtoms(atomReward);
    toast.success(`Forged ${match.name}!`, {
      description: `+${match.xp} XP · +${atomReward} Atoms · ${BOND_META[match.bondType].label} bond stabilised.`,
      icon: "⚗️",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="rounded-2xl border border-border/60 bg-gradient-to-br from-slate-900 via-slate-900 to-violet-950/40 p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
            <Link2 className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Bonding Lab
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Drop atoms into the reaction vessel, find the matching recipe,
              and <span className="text-violet-300 font-medium">forge the bond</span>.
              Watch electrons transfer, share, or swim to reveal the three
              forces that hold matter together.
            </p>
          </div>
        </div>
      </header>

      {/* Two-column builder / result */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* LEFT: builder */}
        <div className="space-y-5">
          <ElementPalette onPick={addAtom} paletteElements={paletteElements} />

          <ReactionVessel
            vessel={vessel}
            totalAtoms={totalAtoms}
            match={match}
            onRemove={removeAtom}
            onClear={clearVessel}
            onForge={handleForge}
          />

          <RecipeBook
            vessel={vessel}
            match={match}
            onPick={addAtom}
            molecules={molecules}
          />
        </div>

        {/* RIGHT: 3D result + info */}
        <ResultPanel forged={forged} match={match} />
      </div>

      {/* Bond-type theory tabs (always visible) */}
      <BondingTheory />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Element palette                                                    */
/* ------------------------------------------------------------------ */

function ElementPalette({ onPick, paletteElements }: { onPick: (z: number) => void; paletteElements: NonNullable<ReturnType<typeof getElement>>[] }) {
  return (
    <Card className="gap-3 p-5">
      <CardHeader className="px-0">
        <CardTitle className="flex items-center gap-2 text-base">
          <Atom className="h-4 w-4 text-primary" /> Element Palette
        </CardTitle>
        <CardDescription>
          Tap an element to add one atom to the reaction vessel.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        <div className="cv-scroll -mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
          {paletteElements.map((el, i) => (
            <button
              key={el.z}
              onClick={() => onPick(el.z)}
              className={cn(
                "flex min-w-[88px] flex-col items-center gap-1 rounded-xl border p-2.5 text-left transition-colors",
                CATEGORY_CLASS[el.category as ElementCategory]
              )}
              aria-label={`Add one ${el.name} atom`}
            >
              <div className="flex items-center gap-1.5 self-stretch">
                <span
                  className={cn(
                    "h-2 w-2 rounded-full",
                    CATEGORY_DOT[el.category as ElementCategory]
                  )}
                />
                <span className="text-[10px] font-medium text-muted-foreground">
                  {el.z}
                </span>
              </div>
              <span className="text-2xl font-black leading-none">
                {el.symbol}
              </span>
              <span className="text-[10px] font-medium text-muted-foreground">
                {el.name}
              </span>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Reaction vessel                                                    */
/* ------------------------------------------------------------------ */

function ReactionVessel({
  vessel,
  totalAtoms,
  match,
  onRemove,
  onClear,
  onForge,
}: {
  vessel: Record<number, number>;
  totalAtoms: number;
  match: Molecule | undefined;
  onRemove: (z: number) => void;
  onClear: () => void;
  onForge: () => void;
}) {
  const entries = Object.entries(vessel)
    .filter(([, c]) => Number(c) > 0)
    .map(([z, c]) => ({ z: Number(z), count: Number(c) }))
    .sort((a, b) => a.z - b.z);

  return (
    <Card className="gap-3 p-5">
      <CardHeader className="flex flex-row items-start justify-between gap-3 px-0">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <FlaskConical className="h-4 w-4 text-amber-400" /> Reaction Vessel
          </CardTitle>
          <CardDescription>
            Your current recipe — a multiset of atoms.
          </CardDescription>
        </div>
        {totalAtoms > 0 && (
          <Button
            size="sm"
            variant="outline"
            onClick={onClear}
            className="shrink-0"
          >
            <Trash2 className="mr-1 h-3.5 w-3.5" /> Clear
          </Button>
        )}
      </CardHeader>

      <CardContent className="px-0">
        {entries.length === 0 ? (
          <div className="flex min-h-[88px] items-center justify-center rounded-xl border border-dashed border-border/60 bg-background/40 text-center text-sm text-muted-foreground">
            <span className="px-4">
              Empty vessel — add atoms from the palette above.
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            
              {entries.map(({ z, count }) => {
                const el = getElement(z);
                if (!el) return null;
                return (
                  <div
                    key={z}
                    className={cn(
                      "flex items-center gap-2 rounded-lg border px-2.5 py-1.5",
                      CATEGORY_CLASS[el.category as ElementCategory]
                    )}
                  >
                    <span
                      className={cn(
                        "h-2 w-2 rounded-full",
                        CATEGORY_DOT[el.category as ElementCategory]
                      )}
                    />
                    <span className="text-sm font-bold">{el.symbol}</span>
                    <span className="text-xs text-muted-foreground">
                      ×{count}
                    </span>
                    <button
                      onClick={() => onRemove(z)}
                      className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-background/60 text-muted-foreground transition-colors hover:bg-rose-500/20 hover:text-rose-300"
                      aria-label={`Remove one ${el.name}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            
          </div>
        )}

        {/* Match status / forge */}
        <div className="mt-4">
          
            {match ? (
              <div
                key="matched"
                className="rounded-xl border border-primary/40 bg-primary/10 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <span className="text-sm font-semibold">
                      Match: {match.name}{" "}
                      <span className="text-muted-foreground">
                        ({match.formula})
                      </span>
                    </span>
                    <Badge
                      variant="outline"
                      className={cn("gap-1", BOND_META[match.bondType].badge)}
                    >
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          BOND_META[match.bondType].dot
                        )}
                      />
                      {BOND_META[match.bondType].label}
                    </Badge>
                  </div>
                  <Button onClick={onForge} size="sm" className="shrink-0">
                    <FlaskConical className="mr-1.5 h-4 w-4" />
                    Forge Bond ⚗️
                  </Button>
                </div>
              </div>
            ) : (
              <div
                key="nomatch"
                className="flex items-center gap-2 rounded-xl border border-dashed border-border/60 bg-background/40 p-3 text-sm text-muted-foreground"
              >
                <Info className="h-4 w-4 shrink-0 text-amber-400" />
                {totalAtoms === 0 ? (
                  <span>Add atoms to start matching recipes.</span>
                ) : (
                  <span>
                    No molecule matches this exact recipe yet — check the
                    recipe book below for a target.
                  </span>
                )}
              </div>
            )}
          
        </div>
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Recipe book                                                        */
/* ------------------------------------------------------------------ */

function RecipeBook({
  vessel,
  match,
  onPick,
  molecules,
}: {
  vessel: Record<number, number>;
  match: Molecule | undefined;
  onPick: (z: number) => void;
  molecules: Molecule[];
}) {
  const vesselKey = recipeKey(
    Object.entries(vessel)
      .filter(([, c]) => Number(c) > 0)
      .map(([z, count]) => ({ z: Number(z), count: Number(count) }))
  );

  return (
    <Card className="gap-3 p-5">
      <CardHeader className="px-0">
        <CardTitle className="flex items-center gap-2 text-base">
          <BookOpen className="h-4 w-4 text-violet-300" /> Recipe Book
        </CardTitle>
        <CardDescription>
          Forgeable molecules and the atoms each needs.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        <div className="grid max-h-72 grid-cols-1 gap-2 overflow-y-auto cv-scroll pr-1 sm:grid-cols-2">
          {molecules.map((m) => {
            const isMatch = recipeKey(m.recipe) === vesselKey;
            return (
              <div
                key={m.id}
                className={cn(
                  "rounded-xl border p-3 transition-colors",
                  isMatch
                    ? "border-primary/60 bg-primary/10"
                    : "border-border/60 bg-background/40 hover:border-border"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-base font-bold">
                    {m.formula}
                  </span>
                  <Badge
                    variant="outline"
                    className={cn("gap-1 text-[10px]", BOND_META[m.bondType].badge)}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        BOND_META[m.bondType].dot
                      )}
                    />
                    {BOND_META[m.bondType].label}
                  </Badge>
                </div>
                <div className="mt-0.5 text-xs font-medium text-foreground">
                  {m.name}
                </div>
                <div className="mt-1 text-[11px] text-muted-foreground">
                  Needs: {recipeSummary(m.recipe)}
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1 text-[10px] text-primary">
                    <Zap className="h-3 w-3" /> +{m.xp} XP
                  </span>
                  {!isMatch && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-[11px]"
                      onClick={() => {
                        // Quick-fill: clear nothing, just add the recipe atoms.
                        m.recipe.forEach((r) => {
                          for (let i = 0; i < r.count; i++) onPick(r.z);
                        });
                      }}
                    >
                      Fill <ArrowRight className="ml-1 h-3 w-3" />
                    </Button>
                  )}
                  {isMatch && (
                    <Badge className="text-[10px]">Ready</Badge>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Result panel (3D viewer + info)                                    */
/* ------------------------------------------------------------------ */

function ResultPanel({
  forged,
  match,
}: {
  forged: Molecule | null;
  match: Molecule | undefined;
}) {
  const shown = forged ?? null;

  return (
    <Card className="gap-0 overflow-hidden p-0 lg:sticky lg:top-4">
      {/* 3D viewport */}
      <div className="relative h-64 w-full bg-gradient-to-br from-slate-900 via-slate-900 to-violet-950/40 sm:h-80 lg:h-96">
        {shown ? (
          <MoleculeViewer molecule={shown} />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-center">
            <div
              className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-violet-400/40 text-violet-300"
            >
              <Link2 className="h-6 w-6" />
            </div>
            <p className="text-sm text-muted-foreground">
              {match
                ? "Press “Forge Bond ⚗️” to materialise the molecule."
                : "Forge a molecule to reveal its 3D ball-and-stick model."}
            </p>
          </div>
        )}
        {shown && (
          <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2">
            <span className="text-2xl font-black text-white drop-shadow">
              {shown.formula}
            </span>
            <Badge
              variant="outline"
              className={cn("gap-1 backdrop-blur", BOND_META[shown.bondType].badge)}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  BOND_META[shown.bondType].dot
                )}
              />
              {BOND_META[shown.bondType].label}
            </Badge>
          </div>
        )}
        {shown && (
          <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/40 px-3 py-1 text-[10px] text-white/70 backdrop-blur">
            drag to rotate · scroll to zoom
          </div>
        )}
      </div>

      {/* Info */}
      <CardContent className="space-y-4 p-5">
        {shown ? (
          <div
            key={shown.id}
          >
            <h3 className="text-xl font-extrabold tracking-tight">
              {shown.name}
            </h3>

            {/* Bond-type mini animation */}
            <div className="mt-3">
              <BondAnimation type={shown.bondType} />
            </div>

            <div className="mt-3 rounded-xl border border-border/60 bg-background/40 p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Info className="h-3.5 w-3.5 text-primary" /> Description
              </div>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {shown.description}
              </p>
            </div>

            <div className="mt-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                <Lightbulb className="h-3.5 w-3.5" /> Fun fact
              </div>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {shown.fact}
              </p>
            </div>

            <div
              className={cn(
                "mt-2 rounded-xl border p-3",
                BOND_META[shown.bondType].badge
              )}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <Link2 className="h-3.5 w-3.5" />{" "}
                {BOND_META[shown.bondType].label} bonding
              </div>
              <p className="mt-1 text-sm leading-relaxed opacity-90">
                {BOND_EXPLANATION[shown.bondType]}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-violet-300" />
              <span>3D ball-and-stick model appears here after forging.</span>
            </div>
            <p>
              Each successful forge grants XP and Atoms. Try{" "}
              <span className="font-mono text-foreground">2 H + 1 O</span> to
              make water, or{" "}
              <span className="font-mono text-foreground">1 Na + 1 Cl</span>{" "}
              for an ionic salt.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Bond-type animation (used in result panel)                         */
/* ------------------------------------------------------------------ */

function BondAnimation({ type }: { type: BondType }) {
  return (
    <div className="relative h-24 w-full overflow-hidden rounded-xl border border-border/60 bg-gradient-to-br from-slate-900 to-slate-950">
      {type === "ionic" && <IonicAnimation />}
      {type === "covalent" && <CovalentAnimation />}
      {type === "metallic" && <MetallicAnimation compact />}
    </div>
  );
}

function IonicAnimation() {
  // A metal (left) donates an electron to a non-metal (right).
  return (
    <div className="relative h-full w-full">
      {/* Metal cation */}
      <div className="absolute left-6 top-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-rose-400/70 bg-rose-500/15 text-xs font-bold text-rose-200">
          M⁺
        </div>
        <span className="text-[9px] text-muted-foreground">metal</span>
      </div>
      {/* Non-metal anion */}
      <div className="absolute right-6 top-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-sky-400/70 bg-sky-500/15 text-xs font-bold text-sky-200">
          X⁻
        </div>
        <span className="text-[9px] text-muted-foreground">non-metal</span>
      </div>
      {/* Track */}
      <div className="absolute left-16 right-16 top-1/2 h-px -translate-y-1/2 bg-border/60" />
      {/* Travelling electron */}
      <div
        className="absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-amber-300 shadow-[0_0_8px_2px_rgba(252,211,77,0.7)]"
      />
      <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[9px] font-medium text-amber-300">
        electron transfer
      </span>
    </div>
  );
}

function CovalentAnimation() {
  // Two atoms share a pair (or two) of electrons between them.
  return (
    <div className="relative flex h-full w-full items-center justify-center gap-6">
      <div className="flex flex-col items-center gap-0.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-violet-400/70 bg-violet-500/15 text-xs font-bold text-violet-200">
          A
        </div>
      </div>
      <div className="relative h-px w-28 bg-border/60">
        {/* shared electron pair */}
        {[0, 1].map((i) => (
          <div
            key={i}
            className="absolute top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-amber-300 shadow-[0_0_6px_2px_rgba(252,211,77,0.6)]"
            style={{ left: i === 0 ? "30%" : "60%" }}
          />
        ))}
      </div>
      <div className="flex flex-col items-center gap-0.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-violet-400/70 bg-violet-500/15 text-xs font-bold text-violet-200">
          B
        </div>
      </div>
      <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[9px] font-medium text-violet-300">
        shared electron pair
      </span>
    </div>
  );
}

function MetallicAnimation({ compact = false }: { compact?: boolean }) {
  // Sea of delocalised electrons drifting among metal cations.
  const cations = compact
    ? [
        { x: "18%", y: "30%" },
        { x: "50%", y: "22%" },
        { x: "82%", y: "32%" },
        { x: "32%", y: "70%" },
        { x: "68%", y: "68%" },
      ]
    : [
        { x: "15%", y: "25%" },
        { x: "40%", y: "20%" },
        { x: "65%", y: "25%" },
        { x: "88%", y: "22%" },
        { x: "22%", y: "60%" },
        { x: "48%", y: "65%" },
        { x: "74%", y: "62%" },
        { x: "92%", y: "65%" },
        { x: "30%", y: "85%" },
        { x: "60%", y: "88%" },
      ];

  const electrons = compact ? 6 : 14;

  return (
    <div className="relative h-full w-full">
      {cations.map((c, i) => (
        <div
          key={i}
          className="absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-amber-400/70 bg-amber-500/15 text-[10px] font-bold text-amber-200"
          style={{ left: c.x, top: c.y }}
        >
          M⁺
        </div>
      ))}
      {Array.from({ length: electrons }).map((_, i) => {
        const left = 10 + ((i * 37) % 80);
        const top = 15 + ((i * 53) % 70);
        return (
          <span
            key={`e-${i}`}
            className="absolute h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_6px_2px_rgba(252,211,77,0.6)]"
            style={{ left: `${left}%`, top: `${top}%` }}
          />
        );
      })}
      <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[9px] font-medium text-amber-300">
        sea of delocalised electrons
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Bonding theory tabs (always visible)                               */
/* ------------------------------------------------------------------ */

function BondingTheory() {
  return (
    <Card className="gap-3 p-5">
      <CardHeader className="px-0">
        <CardTitle className="flex items-center gap-2 text-base">
          <Waves className="h-4 w-4 text-primary" /> Bonding Theory
        </CardTitle>
        <CardDescription>
          The three forces that hold atoms together.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        <Tabs defaultValue="ionic" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="ionic" className="gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-400" /> Ionic
            </TabsTrigger>
            <TabsTrigger value="covalent" className="gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-400" /> Covalent
            </TabsTrigger>
            <TabsTrigger value="metallic" className="gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" /> Metallic
            </TabsTrigger>
          </TabsList>

          <TabsContent value="ionic" className="mt-4">
            <TheoryPanel
              tone="rose"
              title="Ionic Bonding"
              text={BOND_EXPLANATION.ionic}
              extra="Example: NaCl — sodium gives its one valence electron to chlorine, so Na⁺ and Cl⁻ snap together by electrostatic attraction. The result is a hard, brittle crystal that dissolves easily in water."
            >
              <IonicAnimation />
            </TheoryPanel>
          </TabsContent>

          <TabsContent value="covalent" className="mt-4">
            <TheoryPanel
              tone="violet"
              title="Covalent Bonding"
              text={BOND_EXPLANATION.covalent}
              extra="Example: H₂O — oxygen shares one electron pair with each hydrogen. Shared pairs are counted by both atoms to fill their outer shells."
            >
              <CovalentAnimation />
            </TheoryPanel>
          </TabsContent>

          <TabsContent value="metallic" className="mt-4">
            <TheoryPanel
              tone="amber"
              title="Metallic Bonding"
              text={BOND_EXPLANATION.metallic}
              extra="Example: pure magnesium, copper, iron. The mobile electrons let metals conduct electricity and heat, bend without breaking, and shine with a lustre."
            >
              <MetallicAnimation />
            </TheoryPanel>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

function TheoryPanel({
  tone,
  title,
  text,
  extra,
  children,
}: {
  tone: "rose" | "violet" | "amber";
  title: string;
  text: string;
  extra: string;
  children: React.ReactNode;
}) {
  const toneClass = {
    rose: "border-rose-500/30 bg-rose-500/5 text-rose-300",
    violet: "border-violet-500/30 bg-violet-500/5 text-violet-300",
    amber: "border-amber-500/30 bg-amber-500/5 text-amber-300",
  }[tone];

  return (
    <div
      className="grid gap-3 sm:grid-cols-2"
    >
      <div className="space-y-2">
        <h4 className="flex items-center gap-2 text-lg font-bold">
          <span
            className={cn(
              "inline-flex h-6 items-center rounded-md border px-2 text-xs font-semibold",
              toneClass
            )}
          >
            {title}
          </span>
        </h4>
        <p className="text-sm leading-relaxed text-foreground">{text}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">{extra}</p>
      </div>
      <div>{children}</div>
    </div>
  );
}
