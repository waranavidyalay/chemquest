"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DICTS, LOCALES, isRtl, translate, type Locale } from "@/lib/i18n/translations";

interface I18nCtx {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  locales: typeof LOCALES;
}

const Ctx = createContext<I18nCtx | null>(null);
const STORAGE_KEY = "chemquest-locale";

export function I18nProvider({ children }: { children: React.ReactNode }) {
  // Lazy initializer reads localStorage once on first client render — avoids
  // a setState-in-effect cascade and the hydration flash is acceptable since
  // the html is rendered dark and i18n only affects visible strings.
  const [locale, setLocaleState] = useState<Locale>(() => {
    if (typeof window === "undefined") return "en";
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as Locale | null;
      if (saved && DICTS[saved]) return saved;
    } catch {}
    return "en";
  });

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {}
  }, []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => translate(locale, key, vars),
    [locale]
  );

  // Apply text direction and language to <html> for RTL locales (Urdu, Sindhi, Kashmiri).
  useEffect(() => {
    if (typeof document === "undefined") return;
    const dir = isRtl(locale) ? "rtl" : "ltr";
    document.documentElement.dir = dir;
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo(() => ({ locale, setLocale, t, locales: LOCALES }), [locale, setLocale, t]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
