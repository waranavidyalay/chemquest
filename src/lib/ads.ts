/**
 * Google AdSense / AdMob configuration & helpers.
 *
 * HOW TO ENABLE REAL ADS IN PRODUCTION
 * ------------------------------------
 * 1. Set the `NEXT_PUBLIC_ADSENSE_CLIENT` env var to your publisher id
 *    (e.g. `ca-pub-XXXXXXXXXXXXXXXX`).
 * 2. Add the AdSense loader script to the document `<head>` in
 *    `src/app/layout.tsx` (one line, once for the whole app):
 *
 *      <Script
 *        async
 *        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${process.env.NEXT_PUBLIC_ADSENSE_CLIENT}`}
 *        crossOrigin="anonymous"
 *        strategy="afterInteractive"
 *      />
 *
 * 3. Replace the placeholder slot ids below with your real ad-unit ids
 *    (or override via env vars — recommended for prod).
 * 4. For real rewarded video / interstitials, integrate the AdMob SDK
 *    (mobile) or the AdSense Reward API (web). See comments in
 *    `src/components/chem/rewarded-ad.tsx` for the integration path.
 *
 * In dev/preview (no env var set) every `<AdSlot>` renders a polished,
 * on-brand PLACEHOLDER unit so the layout is visually complete without
 * making any external ad requests.
 */

/**
 * AdSense publisher client id, e.g. "ca-pub-XXXXXXXXXXXXXXXX".
 * Empty string when not configured — `isAdsEnabled()` returns false.
 */
export const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT || "";

/** Whether real AdSense ads should be rendered (env var present). */
export const isAdsEnabled = () => Boolean(ADSENSE_CLIENT);

/**
 * Ad slot / unit ids. These are placeholders — in production set the real
 * ids via env vars or edit this map directly. Keys: banner (footer / inline
 * leaderboard), square (in-card rectangle), rewarded (rewarded video unit).
 */
export const ADSLOT = {
  banner: process.env.NEXT_PUBLIC_ADSENSE_SLOT_BANNER || "1234567890",
  square: process.env.NEXT_PUBLIC_ADSENSE_SLOT_SQUARE || "2345678901",
  rewarded: process.env.NEXT_PUBLIC_ADSENSE_SLOT_REWARDED || "3456789012",
} as const;

/**
 * Standard AdSense push. Call once per `<ins class="adsbygoogle">` unit
 * after it mounts. Safe to call multiple times — the global queue is
 * initialised lazily.
 */
export function pushAd() {
  if (typeof window === "undefined") return;
  (window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle =
    (window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle || [];
  (window as unknown as { adsbygoogle: unknown[] }).adsbygoogle.push({});
}
