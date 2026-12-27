"use client";

import { useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { useGame, type SavePayload } from "@/store/game";
import { useI18n } from "@/components/providers/i18n-provider";

const SAVE_DEBOUNCE_MS = 1500;
const HYDRATE_GUARD_MS = 2000;

/**
 * Mount-once progress sync component.
 *
 * - Renders `null`.
 * - On login: pulls server save → hydrates the Zustand store (server is source
 *   of truth on login). Toasts once per session.
 * - While logged in: subscribes to game store changes and DEBOUNCE-saves the
 *   `SavePayload` to the server (1.5s).
 * - A short guard window after hydrate (~2s) prevents the hydration itself from
 *   triggering an immediate echo-save.
 * - While logged out: does nothing (local persistence handles it).
 *
 * Mount ONCE near the app root (e.g. inside the providers tree) — it self-manages
 * its lifecycle from session state.
 */
export function ProgressSync() {
  const { data: session, status } = useSession();
  const { t } = useI18n();

  // Refs (no re-renders)
  const loadedUserIdRef = useRef<string | null>(null); // userId we've already loaded for
  const hydratedRef = useRef(false); // true after first successful hydrate
  const canSaveRef = useRef(false); // true once the post-hydrate guard window elapses
  const lastSavedRef = useRef<string | null>(null); // JSON of last-saved payload (echo-suppression)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ---- (1) Load-on-login + hydrate ----
  useEffect(() => {
    if (status !== "authenticated" || !session?.user) {
      // Reset refs so a subsequent login re-hydrates from the server.
      loadedUserIdRef.current = null;
      hydratedRef.current = false;
      canSaveRef.current = false;
      lastSavedRef.current = null;
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      return;
    }

    const userId = (session.user as { id?: string }).id;
    if (!userId) return;

    // Sync userId into the store (so non-session-aware code can read it).
    if (useGame.getState().userId !== userId) {
      useGame.getState().setUserId(userId);
    }

    // Only load once per user (avoid refetching on every session refresh).
    if (loadedUserIdRef.current === userId) return;
    loadedUserIdRef.current = userId;

    let cancelled = false;

    (async () => {
      try {
        const res = await fetch("/api/progress", { method: "GET" });
        if (cancelled) return;
        if (!res.ok) return;
        const payload = (await res.json()) as Partial<SavePayload> & {
          counters?: Partial<SavePayload["counters"]>;
        };

        const normalized: SavePayload = {
          level: payload.level ?? 1,
          xp: payload.xp ?? 0,
          atoms: payload.atoms ?? 50,
          streak: payload.streak ?? 1,
          unlockedElements: payload.unlockedElements ?? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
          badges: payload.badges ?? [],
          quests: payload.quests ?? [],
          counters: {
            elementsDiscovered: payload.counters?.elementsDiscovered ?? 0,
            atomsBuilt: payload.counters?.atomsBuilt ?? 0,
            moleculesForged: payload.counters?.moleculesForged ?? 0,
            reactionsBalanced: payload.counters?.reactionsBalanced ?? 0,
            quizWins: payload.counters?.quizWins ?? 0,
          },
          lastVisit: payload.lastVisit ?? null,
        };

        // Server is source of truth on login — hydrate replaces local state.
        useGame.getState().hydrate(normalized);
        hydratedRef.current = true;
        lastSavedRef.current = JSON.stringify(normalized);

        // Toast once per session.
        toast.success(t("auth.synced"), { description: t("auth.syncedDesc") });

        // Open the save gate after a short guard window so the hydrate itself
        // doesn't immediately trigger a debounce-save echo.
        setTimeout(() => {
          if (!cancelled) canSaveRef.current = true;
        }, HYDRATE_GUARD_MS);
      } catch {
        // Network/server error — silently fall back to local persistence.
        // User can still play; we'll retry on next login.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [status, session, t]);

  // ---- (2) Debounced save (subscribe to store changes) ----
  useEffect(() => {
    const unsubscribe = useGame.subscribe(() => {
      if (!canSaveRef.current) return;
      if (!hydratedRef.current) return;

      const payload = useGame.getState().getSavePayload();
      const signature = JSON.stringify(payload);

      // Skip if the save-payload-relevant fields haven't changed
      // (e.g. only `activeView` or `userId` changed).
      if (lastSavedRef.current === signature) return;

      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(async () => {
        try {
          const res = await fetch("/api/progress", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(useGame.getState().getSavePayload()),
          });
          if (res.ok) {
            lastSavedRef.current = signature;
          }
        } catch {
          // Swallow — next change will retry.
        }
      }, SAVE_DEBOUNCE_MS);
    });

    return () => {
      unsubscribe();
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, []);

  return null;
}
