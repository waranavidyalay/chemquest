"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Play, Gift, X, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { isAdsEnabled } from "@/lib/ads";
import { toast } from "sonner";

/* ------------------------------------------------------------------ */
/* RewardedAdButton                                                    */
/* ------------------------------------------------------------------ */

export interface RewardedAdButtonProps {
  /** Atoms to grant on a successful claim. Defaults to 20. */
  reward?: number;
  /** Override the button label (otherwise uses `ad.rewarded` i18n key). */
  label?: string;
  className?: string;
}

const REWARDED_DURATION = 5; // seconds — simulated rewarded-ad length

/**
 * Button that plays a (currently simulated) rewarded ad and grants Atoms +
 * XP on completion.
 *
 * REAL INTEGRATION PATH
 * ---------------------
 * When `NEXT_PUBLIC_ADSENSE_CLIENT` is set, replace the simulated countdown
 * with a call to the AdSense Rewarded Ads API (web) or AdMob Rewarded SDK
 * (mobile WebView / Capacitor). Outline:
 *
 *   const rewardedAd = window.adsbygoogle?.rewarded?.create({
 *     adUnitPath: "/<network>/<unit>",
 *     ...,
 *   });
 *   rewardedAd.setOnAdLoaded(() => rewardedAd.show());
 *   rewardedAd.setOnRewarded(() => grantAndToast());
 *
 * The simulated countdown below mirrors the UX (countdown → claim) so the
 * feature is fully testable in dev/preview without an ad network.
 */
export function RewardedAdButton({
  reward = 20,
  label,
  className,
}: RewardedAdButtonProps) {
  const { t } = useI18n();
  const { grantAtoms, addXp } = useGame();

  const [open, setOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(REWARDED_DURATION);
  const [playing, setPlaying] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const canClaim = secondsLeft <= 0;

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    clearTimer();
    setPlaying(false);
    setSecondsLeft(REWARDED_DURATION);
  }, [clearTimer]);

  // Cleanup on unmount.
  useEffect(() => clearTimer, [clearTimer]);

  const handleClick = () => {
    reset();
    setOpen(true);
    setPlaying(true);
    // Real AdSense path would call adsbygoogle.rewarded.create(...) here.
    intervalRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearTimer();
          setPlaying(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  };

  const handleClaim = () => {
    grantAtoms(reward);
    addXp(5);
    toast.success(t("ad.reward"), {
      description: t("ad.rewardDesc", { n: reward }),
      icon: <Gift className="h-4 w-4 text-amber-400" />,
    });
    setOpen(false);
    reset();
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) reset();
    setOpen(next);
  };

  const progressPct = ((REWARDED_DURATION - secondsLeft) / REWARDED_DURATION) * 100;

  return (
    <>
      <Button
        type="button"
        onClick={handleClick}
        className={cn(
          "border-amber-400/40 bg-amber-400/10 text-amber-200 hover:bg-amber-400/20 hover:text-amber-100",
          className
        )}
        variant="outline"
      >
        <Play className="h-4 w-4 fill-amber-300 text-amber-300" />
        {label ?? t("ad.rewarded", { n: reward })}
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          showCloseButton={false}
          className="overflow-hidden border-amber-400/30 bg-card/95 p-0 sm:max-w-md"
        >
          {/* "Sponsored" badge */}
          <div className="flex items-center justify-between border-b border-border/60 bg-background/40 px-4 py-2">
            <Badge
              variant="outline"
              className="gap-1 border-amber-400/40 bg-amber-400/10 text-[10px] uppercase tracking-wider text-amber-300"
            >
              <Sparkles className="h-3 w-3" /> Sponsored
            </Badge>
            <span className="text-[10px] text-muted-foreground">
              {isAdsEnabled() ? "AdSense" : "Preview"}
            </span>
          </div>

          {/* Simulated ad creative */}
          <div className="relative flex h-56 items-center justify-center overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/30">
            <div className="pointer-events-none absolute inset-0 opacity-50">
              <div className="absolute -top-16 -left-16 h-48 w-48 rounded-full bg-amber-400/20 blur-3xl" />
              <div className="absolute -bottom-20 right-0 h-56 w-56 rounded-full bg-emerald-500/20 blur-3xl" />
            </div>
            
              {playing ? (
                <div
                  key="playing"
                  className="relative z-10 flex flex-col items-center gap-3 text-center"
                >
                  <div
                    className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-400/20 text-amber-300"
                  >
                    <Play className="h-6 w-6 fill-amber-300" />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Your reward is loading…
                  </p>
                </div>
              ) : (
                <div
                  key="ready"
                  className="relative z-10 flex flex-col items-center gap-2 text-center"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                    <Gift className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-medium text-emerald-200">
                    Reward ready — claim it now!
                  </p>
                </div>
              )}
            
          </div>

          {/* Progress + footer */}
          <div className="space-y-3 p-4">
            <Progress value={progressPct} className="h-1.5" />
            <DialogHeader className="space-y-1 text-center sm:text-center">
              <DialogTitle className="text-base">
                {canClaim ? "Reward unlocked" : "Ad playing…"}
              </DialogTitle>
              <DialogDescription>
                {canClaim
                  ? t("ad.rewardDesc", { n: reward })
                  : `Watch the full ad to earn ${reward} Atoms.`}
              </DialogDescription>
            </DialogHeader>

            <Button
              type="button"
              disabled={!canClaim}
              onClick={handleClaim}
              className={cn(
                "w-full",
                canClaim
                  ? "border-amber-400/40 bg-amber-400/20 text-amber-100 hover:bg-amber-400/30"
                  : "bg-muted text-muted-foreground"
              )}
              variant={canClaim ? "outline" : "default"}
            >
              {canClaim ? (
                <>
                  <Gift className="h-4 w-4" /> {t("ad.reward")}
                </>
              ) : (
                <>{t("ad.skip")} · {secondsLeft}s</>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Interstitial                                                        */
/* ------------------------------------------------------------------ */

/**
 * Tiny module-level event bus so `useInterstitial()` can be called from any
 * client component without prop drilling or a context provider. The
 * `InterstitialHost` (mounted once in the app shell) subscribes and renders
 * the overlay.
 */
type InterstitialListener = () => void;
const interstitialListeners = new Set<InterstitialListener>();

function emitInterstitial() {
  for (const fn of interstitialListeners) fn();
}

function onInterstitial(fn: InterstitialListener): () => void {
  interstitialListeners.add(fn);
  return () => { interstitialListeners.delete(fn); };
}

/**
 * Returns a `triggerInterstitial()` function. When called, there is a 25%
 * chance the interstitial overlay is shown (the `InterstitialHost` must be
 * mounted somewhere in the tree). Safe to call from any client component.
 */
export function useInterstitial() {
  return useCallback(() => {
    // 25% chance — keeps the experience light for an edtech app.
    if (Math.random() < 0.25) emitInterstitial();
  }, []);
}

const INTERSTITIAL_AUTO_DISMISS_MS = 2500;
const INTERSTITIAL_MANUAL_CLOSE_DELAY_MS = 1500;

/**
 * Mount ONCE in the app shell (e.g. next to the Sonner `<Toaster />` in
 * `src/app/layout.tsx` or the root page). Listens to the module-level
 * interstitial emitter and renders a full-screen overlay for ~2.5s, with a
 * manual close X that becomes clickable after 1.5s.
 */
export function InterstitialHost() {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  const [canClose, setCanClose] = useState(false);
  const [skipIn, setSkipIn] = useState(0);
  const autoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearAll = useCallback(() => {
    if (autoTimer.current) clearTimeout(autoTimer.current);
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (skipInterval.current) clearInterval(skipInterval.current);
    autoTimer.current = null;
    closeTimer.current = null;
    skipInterval.current = null;
  }, []);

  const dismiss = useCallback(() => {
    setVisible(false);
    setCanClose(false);
    setSkipIn(0);
    clearAll();
  }, [clearAll]);

  useEffect(() => {
    const cleanup = onInterstitial(() => {
      setVisible(true);
      setCanClose(false);
      setSkipIn(Math.ceil(INTERSTITIAL_MANUAL_CLOSE_DELAY_MS / 1000));
      // Auto-dismiss after 2.5s.
      autoTimer.current = setTimeout(dismiss, INTERSTITIAL_AUTO_DISMISS_MS);
      // Manual close enabled after 1.5s.
      closeTimer.current = setTimeout(
        () => setCanClose(true),
        INTERSTITIAL_MANUAL_CLOSE_DELAY_MS
      );
      // Countdown "Skip in Ns".
      skipInterval.current = setInterval(() => {
        setSkipIn((s) => (s > 0 ? s - 1 : 0));
      }, 1000);
    });
    return cleanup;
  }, [dismiss]);

  // Cleanup on unmount.
  useEffect(() => { return () => clearAll(); }, [clearAll]);

  return (
    <>
      {visible && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("ad.label")}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-950/95 backdrop-blur-sm"
        >
          {/* Diagonal-stripe pattern + glows */}
          <div
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                "repeating-linear-gradient(135deg, rgba(245,158,11,0.08) 0 16px, transparent 16px 32px)",
            }}
          />
          <div className="pointer-events-none absolute -top-24 left-1/3 h-72 w-72 rounded-full bg-amber-400/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 right-1/4 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl" />

          {/* Close X (top-right) — enabled after 1.5s */}
          <button
            type="button"
            onClick={dismiss}
            disabled={!canClose}
            aria-label={t("ad.skip")}
            className={cn(
              "absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border transition-all",
              canClose
                ? "border-border/60 bg-card/80 text-foreground hover:bg-card"
                : "cursor-not-allowed border-transparent text-muted-foreground/30"
            )}
          >
            <X className="h-4 w-4" />
          </button>

          {/* Ad badge */}
          <span className="absolute left-4 top-4 rounded-md border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
            Ad
          </span>

          {/* "Ad creative" */}
          <div
            className="relative z-10 flex w-[min(92vw,420px)] flex-col items-center gap-4 rounded-2xl border border-amber-400/20 bg-card/60 p-8 text-center backdrop-blur"
          >
            <div
              className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400/30 to-emerald-500/20 text-amber-300"
            >
              <Sparkles className="h-8 w-8" />
            </div>
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
                {t("ad.label")}
              </p>
              <p className="text-lg font-bold">{t("ad.placeholder")}</p>
              <p className="text-xs text-muted-foreground/70">
                {isAdsEnabled()
                  ? "Sponsored break"
                  : "Set NEXT_PUBLIC_ADSENSE_CLIENT to enable"}
              </p>
            </div>
          </div>

          {/* Skip hint */}
          <p className="relative z-10 mt-5 text-xs text-muted-foreground/70">
            {canClose ? (
              <span className="text-amber-300">Tap ✕ to continue</span>
            ) : (
              <span>
                {t("ad.skip")} in {skipIn}s
              </span>
            )}
          </p>
        </div>
      )}
    </>
  );
}

export default RewardedAdButton;
