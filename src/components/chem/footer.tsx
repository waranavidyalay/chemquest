"use client";

import { Atom, BookOpen, Heart } from "lucide-react";
import { useGame } from "@/store/game";
import { useI18n } from "@/components/providers/i18n-provider";
import { Button } from "@/components/ui/button";
import { AdSlot } from "@/components/chem/ad-slot";
import { ADSLOT } from "@/lib/ads";
import { RemoveAdsButton } from "@/components/chem/remove-ads";
import { toast } from "sonner";

export function Footer() {
  const { resetProgress } = useGame();
  const { t } = useI18n();
  return (
    <footer className="mt-auto border-t border-border/60 bg-card/40 backdrop-blur">
      <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
        {/* Banner ad + remove-ads upgrade */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
          <AdSlot slot={ADSLOT.banner} format="horizontal" className="flex-1" />
          <RemoveAdsButton className="sm:w-auto" />
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-5 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-emerald-400">
            <Atom className="h-4 w-4 text-primary-foreground" />
          </div>
          <span>
            <span className="font-semibold text-foreground">{t("app.name")}</span> · {t("app.tagline")}
          </span>
        </div>

        <p className="text-center text-xs text-muted-foreground">{t("footer.built")}</p>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="text-xs"
            onClick={() =>
              toast(t("footer.curriculum"), {
                description:
                  "Periodic Table → Atomic Structure → Bonding → Reactions → Mastery. Each module unlocks the next concept naturally.",
              })
            }
          >
            <BookOpen className="mr-1.5 h-3.5 w-3.5" /> {t("footer.curriculum")}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-xs text-muted-foreground hover:text-destructive"
            onClick={() => {
              if (confirm("Reset all progress? This cannot be undone.")) {
                resetProgress();
                toast.success("Progress reset", { description: "A fresh start, brave alchemist." });
              }
            }}
          >
            <Heart className="mr-1.5 h-3.5 w-3.5" /> {t("footer.reset")}
          </Button>
        </div>
      </div>
    </footer>
  );
}
