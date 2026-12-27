"use client";

import { SessionProvider } from "next-auth/react";
import { I18nProvider } from "@/components/providers/i18n-provider";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <I18nProvider>{children}</I18nProvider>
    </SessionProvider>
  );
}
