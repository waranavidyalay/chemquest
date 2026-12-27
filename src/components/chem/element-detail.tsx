"use client";

import dynamic from "next/dynamic";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Thermometer,
  Weight,
  Zap,
  Layers,
  Sparkles,
  Lightbulb,
  Lock,
  Unlock,
  Atom,
} from "lucide-react";
import type { ChemElement } from "@/lib/chem/elements";
import {
  CATEGORY_LABELS,
  CATEGORY_DOT,
  valenceElectrons,
} from "@/lib/chem/elements";
import { useGame } from "@/store/game";
import { useI18n } from "@/components/providers/i18n-provider";
import { getElementName, getElementSummary } from "@/lib/chem/element-i18n";
import { getIsotopes } from "@/lib/chem/isotopes";
import { LewisDot } from "./lewis-dot";
import { toast } from "sonner";

const BohrModel = dynamic(() => import("./bohr-model"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </div>
  ),
});

const UNLOCK_COST = 15;

interface ElementDetailProps {
  element: ChemElement | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function ElementDetail({ element, open, onOpenChange }: ElementDetailProps) {
  const { unlockedElements, unlockElement, spendAtoms, addXp, recordDiscovery, grantAtoms } =
    useGame();
  const { t, locale } = useI18n();

  if (!element) return null;
  const unlocked = unlockedElements.includes(element.z);
  const valence = valenceElectrons(element);
  const neutrons = Math.round(element.mass) - element.z;
  const name = getElementName(element.z, locale);
  const summary = getElementSummary(element.z, locale);
  const isotopes = getIsotopes(element.z);

  const handleUnlock = () => {
    if (spendAtoms(UNLOCK_COST)) {
      unlockElement(element.z);
      recordDiscovery();
      addXp(20);
      toast.success(t("el.unlocked", { name }), {
        description: t("el.unlockedDesc"),
      });
    } else {
      toast.error(t("el.notEnoughAtoms"), {
        description: t("el.notEnoughDesc", { n: UNLOCK_COST, name }),
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl gap-0 overflow-hidden p-0 sm:rounded-2xl">
        <DialogHeader className="sr-only">
          <DialogTitle>{name}</DialogTitle>
          <DialogDescription>{summary}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-0 md:grid-cols-2">
          {/* 3D Bohr side */}
          <div className="relative h-64 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 md:h-[28rem]">
            <BohrModel
              shells={element.shells}
              protons={element.z}
              neutrons={neutrons}
              nucleusColor={element.color}
              electronColor="#5eead4"
              autoRotate
              className="h-full w-full"
            />
            <div className="pointer-events-none absolute left-4 top-4 flex flex-col gap-1">
              <span className="text-5xl font-black text-white drop-shadow md:text-6xl">
                {element.symbol}
              </span>
              <span className="text-sm font-medium text-white/70">
                #{element.z} · {name}
              </span>
            </div>
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/40 px-3 py-1 text-[10px] text-white/70 backdrop-blur">
              {t("el.dragHint")}
            </div>
          </div>

          {/* Info side */}
          <div className="flex max-h-[28rem] flex-col overflow-y-auto cv-scroll p-5 md:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight">{name}</h2>
                <p className="text-sm text-muted-foreground">{summary}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${CATEGORY_DOT[element.category]}`}
                />
                <span className="text-xs font-medium text-muted-foreground">
                  {CATEGORY_LABELS[element.category]}
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <Stat icon={Layers} label={t("el.atomicNumber")} value={`${element.z}`} />
              <Stat icon={Weight} label={t("el.atomicMass")} value={`${element.mass} u`} />
              <Stat
                icon={Thermometer}
                label={t("el.state")}
                value={element.state.charAt(0).toUpperCase() + element.state.slice(1)}
              />
              <Stat
                icon={Zap}
                label={t("el.electronegativity")}
                value={element.electronegativity ? String(element.electronegativity) : "—"}
              />
              <Stat icon={Sparkles} label={t("el.valence")} value={`${valence}`} accent />
              <Stat
                icon={Layers}
                label={t("el.shells")}
                value={element.shells.join(" · ")}
              />
              <Stat
                icon={Thermometer}
                label={t("el.meltingPoint")}
                value={element.meltingPoint != null ? `${element.meltingPoint} K` : "—"}
              />
              <Stat
                icon={Thermometer}
                label={t("el.boilingPoint")}
                value={element.boilingPoint != null ? `${element.boilingPoint} K` : "—"}
              />
              <Stat
                icon={Weight}
                label={t("el.density")}
                value={element.density != null ? `${element.density}` : "—"}
              />
              <Stat
                icon={Sparkles}
                label={t("el.oxidationStates")}
                value={element.oxidationStates ?? "—"}
              />
            </div>

            <Separator className="my-4" />

            <div className="mb-3">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Atom className="h-3.5 w-3.5" /> {t("el.lewisDot")}
              </div>
              <div className="flex items-center gap-3 rounded-lg border border-border/50 bg-background/40 p-3">
                <LewisDot z={element.z} size={100} />
                <p className="text-xs text-muted-foreground">
                  {valence} valence electrons shown as dots around the symbol.
                </p>
              </div>
            </div>

            <InfoBlock
              icon={Layers}
              title={t("el.electronConfig")}
              body={element.electronConfig ?? "—"}
            />
            <div className="mb-3 grid grid-cols-2 gap-2">
              <InfoBlock
                icon={Atom}
                title={t("el.commonIsotope")}
                body={element.commonIsotope ?? "—"}
              />
              <InfoBlock
                icon={Layers}
                title={t("el.crystalStructure")}
                body={element.crystalStructure ?? "unknown"}
              />
            </div>

            <InfoBlock
              icon={Lightbulb}
              title={t("el.uses")}
              body={element.uses}
            />
            <InfoBlock
              icon={Sparkles}
              title={t("el.funFact")}
              body={element.funFact}
              accent
            />

            {isotopes.length > 0 && (
              <div className="mb-3">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <Atom className="h-3.5 w-3.5" />
                  Isotopes
                </div>
                <div className="space-y-1.5">
                  {isotopes.map((iso) => (
                    <div
                      key={iso.massNumber}
                      className="flex items-center gap-2 rounded-lg border border-border/50 bg-background/40 px-2.5 py-1.5"
                    >
                      <span className="font-mono text-xs font-semibold">
                        {iso.symbol}
                        <sup className="text-[9px]">{iso.massNumber}</sup>
                      </span>
                      <div className="flex flex-1 flex-col">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              iso.stable ? "bg-emerald-400" : "bg-rose-400"
                            }`}
                          />
                          <span className="text-[11px] text-muted-foreground">
                            {iso.stable
                              ? `${iso.abundance}% abundance`
                              : iso.halfLife
                                ? `t½ ${iso.halfLife}${iso.decay ? ` · ${iso.decay}` : ""}`
                                : "Radioactive"}
                          </span>
                        </div>
                        {iso.note && (
                          <span className="text-[10px] text-muted-foreground/70">{iso.note}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge variant="secondary">{t("el.group")} {element.group || "f-block"}</Badge>
              <Badge variant="secondary">{t("el.period")} {element.period}</Badge>
              <Badge variant="outline">{t("el.discovered")} {element.discovered}</Badge>
            </div>

            <div className="mt-5">
              {unlocked ? (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    addXp(5);
                    grantAtoms(2);
                    toast(t("el.reviewed", { name }), {
                      description: t("el.reviewedDesc"),
                    });
                  }}
                >
                  <Sparkles className="mr-2 h-4 w-4" /> {t("el.review")}
                </Button>
              ) : (
                <Button className="w-full" onClick={handleUnlock}>
                  <Unlock className="mr-2 h-4 w-4" />
                  {t("el.unlock", { n: UNLOCK_COST })}
                </Button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: typeof Layers;
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-lg border border-border/60 bg-card/60 p-2.5">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-muted-foreground">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <div
        className={`mt-0.5 text-sm font-semibold ${
          accent ? "text-primary" : "text-foreground"
        }`}
      >
        {value}
      </div>
    </div>
  );
}

function InfoBlock({
  icon: Icon,
  title,
  body,
  accent,
}: {
  icon: typeof Lightbulb;
  title: string;
  body: string;
  accent?: boolean;
}) {
  return (
    <div className="mb-3">
      <div
        className={`flex items-center gap-1.5 text-xs font-semibold ${
          accent ? "text-amber-400" : "text-foreground"
        }`}
      >
        <Icon className="h-3.5 w-3.5" />
        {title}
      </div>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
    </div>
  );
}

export { Lock };
