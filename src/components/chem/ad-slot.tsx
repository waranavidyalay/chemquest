"use client";

import { useEffect } from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/providers/i18n-provider";
import { ADSENSE_CLIENT, isAdsEnabled, pushAd } from "@/lib/ads";
import { useShouldShowAds } from "@/components/chem/remove-ads";

type AdFormat = "auto" | "horizontal" | "rectangle" | "vertical";

const HEIGHT_BY_FORMAT: Record<AdFormat, string> = {
  auto: "h-[120px]",
  horizontal: "h-[90px]",
  rectangle: "h-[250px]",
  vertical: "h-[600px]",
};

export interface AdSlotProps {
  /** AdSense slot / unit id. Use the `ADSLOT.*` constants from `@/lib/ads`. */
  slot: string;
  /** Layout shape — controls the placeholder height & AdSense `data-ad-format`. */
  format?: AdFormat;
  className?: string;
}

/**
 * Renders a real Google AdSense `<ins class="adsbygoogle">` unit when
 * `NEXT_PUBLIC_ADSENSE_CLIENT` is set, otherwise an on-brand placeholder
 * so the layout stays visually complete in dev / preview.
 *
 * Wire `<AdSlot slot={ADSLOT.banner} format="horizontal" />` into the
 * footer (or any inline slot) — the placeholder renders automatically
 * until real AdSense is enabled.
 */
export function AdSlot({ slot, format = "auto", className }: AdSlotProps) {
  const { t } = useI18n();
  const shouldShowAds = useShouldShowAds();
  const heightClass = HEIGHT_BY_FORMAT[format];

  // Real AdSense unit — push to the queue once mounted.
  useEffect(() => {
    if (!isAdsEnabled()) return;
    pushAd();
  }, [slot, format]);

  // Hide entirely when the user has purchased the "Remove Ads" pass.
  if (!shouldShowAds) return null;

  if (isAdsEnabled()) {
    return (
      <ins
        className={cn("adsbygoogle block", heightClass, className)}
        style={{ display: "block" }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive="true"
        aria-label={t("ad.label")}
      />
    );
  }

  // Placeholder — clearly distinguishable from real content but on-brand.
  return (
    <div
      role="complementary"
      aria-label={t("ad.label")}
      className={cn(
        "group relative flex w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-amber-400/30 bg-card/40 px-4 backdrop-blur-sm",
        heightClass,
        className
      )}
      style={{
        backgroundImage:
          "repeating-linear-gradient(135deg, rgba(245,158,11,0.05) 0 12px, transparent 12px 24px)",
      }}
    >
      {/* Top-left Ad badge */}
      <span className="absolute left-2 top-2 rounded-md border border-amber-400/40 bg-amber-400/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
        Ad
      </span>

      {/* Bottom-right Sparkles accent */}
      <Sparkles className="absolute bottom-2 right-2 h-3.5 w-3.5 text-amber-400/40 transition-transform group-hover:scale-110" />

      <div className="flex flex-col items-center gap-1 text-center">
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
          {t("ad.label")}
        </span>
        <span className="text-sm text-foreground/60">{t("ad.placeholder")}</span>
        <span className="mt-1 text-[10px] text-muted-foreground/60">
          Set NEXT_PUBLIC_ADSENSE_CLIENT to enable
        </span>
      </div>
    </div>
  );
}

export default AdSlot;
