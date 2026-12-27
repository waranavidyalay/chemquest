"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Page error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-4">
      <div className="text-5xl">⚠️</div>
      <h2 className="text-xl font-bold">Something went wrong</h2>
      <p className="max-w-md text-center text-sm text-muted-foreground">
        The page failed to load. This is usually a temporary issue — please try again.
      </p>
      <div className="flex gap-2">
        <button
          onClick={reset}
          className="rounded-full bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground shadow-lg transition hover:bg-primary/90"
        >
          Try again
        </button>
        <button
          onClick={() => window.location.reload()}
          className="rounded-full border border-border/60 bg-card/50 px-6 py-2 text-sm font-medium transition hover:bg-card"
        >
          Reload page
        </button>
      </div>
    </div>
  );
}
