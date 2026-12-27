"use client";

import { useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Crown, Check, Sparkles, Heart, Clock } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useGame } from "@/store/game";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const PASS_DAYS = 30;
const PRICE = 200;
const MS_PER_DAY = 86_400_000;

const daysSince = (ts: number) => Math.floor((Date.now() - ts) / MS_PER_DAY);

/* ------------------------------------------------------------------ */
/* Ads-free store                                                      */
/* ------------------------------------------------------------------ */

interface AdsFreePersisted {
  purchasedAt: number | null;
  purchase: () => void;
  clear: () => void;
}

/**
 * Internal persisted store — only `purchasedAt` is saved to localStorage so
 * the derived `adsFree` / `daysLeft` are always recomputed from the current
 * time (no stale "true" after the 30-day window expires).
 */
const useAdsFreeStore = create<AdsFreePersisted>()(
  persist(
    (set) => ({
      purchasedAt: null,
      purchase: () => set({ purchasedAt: Date.now() }),
      clear: () => set({ purchasedAt: null }),
    }),
    {
      name: "chemquest-adsfree",
      partialize: (s) => ({ purchasedAt: s.purchasedAt }),
    }
  )
);

export interface AdsFree {
  adsFree: boolean;
  daysLeft: number;
  purchase: () => void;
  clear: () => void;
}

/**
 * Public hook over the ads-free store. Returns the live `{ adsFree, daysLeft,
 * purchase, clear }` shape — `adsFree` / `daysLeft` are derived from
 * `purchasedAt` on every read so the 30-day expiry boundary is honoured
 * without needing to write a timer.
 */
export function useAdsFree(): AdsFree {
  // Subscribe to the whole state (stable reference between `set` calls) and
  // derive the public shape from it. Returning a fresh object each render is
  // safe here because the re-render is driven by `useAdsFreeStore`, which
  // only fires when `purchasedAt` actually changes.
  const { purchasedAt, purchase, clear } = useAdsFreeStore();
  const daysLeft =
    purchasedAt === null ? 0 : Math.max(0, PASS_DAYS - daysSince(purchasedAt));
  return {
    adsFree: purchasedAt !== null && daysLeft > 0,
    daysLeft,
    purchase,
    clear,
  };
}

/**
 * Convenience gate for ad placeholders. Returns `true` when ads SHOULD show
 * (i.e. the user does not have an active ads-free pass). Real AdSense
 * enablement is separate — combine with `isAdsEnabled()` from `@/lib/ads`
 * when wiring up actual ad units.
 */
export function useShouldShowAds() {
  const { adsFree } = useAdsFree();
  return !adsFree;
}

/* ------------------------------------------------------------------ */
/* RemoveAdsButton                                                     */
/* ------------------------------------------------------------------ */

const BENEFITS = [
  { icon: Sparkles, label: "No banner ads" },
  { icon: Check, label: "No interstitials" },
  { icon: Heart, label: "Support ChemQuest" },
  { icon: Clock, label: "30-day pass" },
];

export function RemoveAdsButton({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const { adsFree, daysLeft, purchase } = useAdsFree();
  const { spendAtoms, atoms } = useGame();

  const handlePurchase = () => {
    if (spendAtoms(PRICE)) {
      purchase();
      toast.success("Ads removed for 30 days!", {
        description: "Enjoy the ad-free Chem-Verse. Thanks for supporting us!",
        icon: <Crown className="h-4 w-4 text-amber-400" />,
      });
      setOpen(false);
    } else {
      toast.error("Not enough Atoms — need 200", {
        description: `You have ${atoms} Atoms. Earn more via quizzes, reactions, and rewarded ads.`,
      });
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
        className={cn(
          "border-amber-400/40 bg-amber-400/10 text-amber-200 hover:bg-amber-400/20 hover:text-amber-100",
          className
        )}
      >
        <Crown className="h-4 w-4 fill-amber-300 text-amber-300" />
        {adsFree ? (
          <span className="flex items-center gap-1.5">
            Ads-free <span className="text-amber-300/70">·</span> {daysLeft}d left
          </span>
        ) : (
          "Remove Ads"
        )}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="overflow-hidden border-amber-400/30 bg-card/95 p-0 sm:max-w-md">
          {/* Gradient header */}
          <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/40 p-6">
            <div className="pointer-events-none absolute inset-0 opacity-50">
              <div className="absolute -top-16 -left-16 h-40 w-40 rounded-full bg-amber-400/25 blur-3xl" />
              <div className="absolute -bottom-16 right-0 h-48 w-48 rounded-full bg-emerald-500/15 blur-3xl" />
            </div>
            <div className="relative z-10 flex items-center gap-3">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400/30 to-amber-500/10 text-amber-300"
              >
                <Crown className="h-6 w-6 fill-amber-300 text-amber-300" />
              </div>
              <div>
                <DialogTitle className="text-xl font-extrabold tracking-tight">
                  Remove Ads
                </DialogTitle>
                <p className="text-xs text-muted-foreground">
                  {adsFree
                    ? "Your ad-free pass is active."
                    : "Upgrade for a cleaner Chem-Verse."}
                </p>
              </div>
            </div>
          </div>

          {/* Body */}
          <div className="space-y-4 p-6">
            <DialogDescription className="sr-only">
              Remove ads across ChemQuest with a 30-day pass for {PRICE} Atoms.
            </DialogDescription>

            {adsFree ? (
              <ThanksState daysLeft={daysLeft} />
            ) : (
              <>
                <ul className="space-y-2">
                  {BENEFITS.map((b) => {
                    const Icon = b.icon;
                    return (
                      <li
                        key={b.label}
                        className="flex items-center gap-3 rounded-lg border border-border/50 bg-background/40 px-3 py-2"
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-300">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                        <span className="flex items-center gap-2 text-sm font-medium">
                          <Icon className="h-4 w-4 text-amber-300" />
                          {b.label}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <div className="flex items-center justify-between rounded-xl border border-amber-400/30 bg-amber-400/5 px-4 py-3">
                  <span className="text-sm text-muted-foreground">Price</span>
                  <span className="flex items-center gap-1.5 text-lg font-bold text-amber-200">
                    <Sparkles className="h-4 w-4 text-amber-300" />
                    {PRICE} Atoms
                  </span>
                </div>

                <Button
                  type="button"
                  onClick={handlePurchase}
                  disabled={atoms < PRICE}
                  variant="outline"
                  className="w-full border-amber-400/40 bg-amber-400/20 text-amber-100 hover:bg-amber-400/30"
                >
                  <Crown className="h-4 w-4 fill-amber-300 text-amber-300" />
                  {atoms < PRICE
                    ? `Need ${PRICE - atoms} more Atoms`
                    : `Remove Ads for ${PRICE} Atoms`}
                </Button>
                {atoms < PRICE && (
                  <p className="text-center text-[11px] text-muted-foreground">
                    Earn Atoms via quizzes, reactions, and rewarded ads.
                  </p>
                )}
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Thanks state (shown when the pass is already active)                */
/* ------------------------------------------------------------------ */

function ThanksState({ daysLeft }: { daysLeft: number }) {
  return (
    <div
      className="flex flex-col items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-6 text-center"
    >
      <div
        className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300"
      >
        <Heart className="h-7 w-7 fill-emerald-300/40" />
      </div>
      <div>
        <p className="text-base font-bold text-emerald-200">Thanks, alchemist!</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Your ads-free pass is active for{" "}
          <span className="font-semibold text-amber-300">{daysLeft}</span> more day
          {daysLeft === 1 ? "" : "s"}.
        </p>
      </div>
      <Badge
        variant="outline"
        className="gap-1 border-amber-400/40 bg-amber-400/10 text-amber-300"
      >
        <Crown className="h-3 w-3" /> Ads-free · {daysLeft}d left
      </Badge>
    </div>
  );
}
