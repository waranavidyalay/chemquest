"use client";

import { Lock } from "lucide-react";
import type { ChemElement } from "@/lib/chem/elements";
import { CATEGORY_CLASS, CATEGORY_DOT } from "@/lib/chem/elements";
import { useI18n } from "@/components/providers/i18n-provider";
import { getElementName } from "@/lib/chem/element-i18n";
import { cn } from "@/lib/utils";

interface ElementTileProps {
  element: ChemElement;
  unlocked: boolean;
  onClick: () => void;
  highlight?: boolean;
  dimmed?: boolean;
}

export function ElementTile({
  element,
  unlocked,
  onClick,
  highlight,
  dimmed,
}: ElementTileProps) {
  const { t, locale } = useI18n();
  const name = getElementName(element.z, locale);
  return (
    <button
      onClick={onClick}
      title={unlocked ? name : t("el.locked")}
      className={cn(
        "group relative flex aspect-square w-full flex-col items-center justify-center rounded-md border text-center transition-colors",
        CATEGORY_CLASS[element.category],
        unlocked ? "cursor-pointer" : "cursor-not-allowed opacity-55",
        highlight && "ring-2 ring-primary ring-offset-1 ring-offset-background",
        dimmed && "opacity-25 saturate-0"
      )}
      style={{ gridRow: element.ypos, gridColumn: element.xpos }}
    >
      {unlocked ? (
        <>
          <span className="text-[8px] leading-none text-foreground/70 sm:text-[9px]">
            {element.z}
          </span>
          <span className="text-sm font-bold leading-none sm:text-base md:text-lg">
            {element.symbol}
          </span>
          <span className="hidden text-[7px] leading-none text-foreground/60 sm:block sm:text-[8px]">
            {name.length > 9 ? name.slice(0, 8) + "…" : name}
          </span>
          <span className="hidden text-[7px] leading-none text-foreground/50 md:block">
            {Number.isInteger(element.mass) ? element.mass : element.mass.toFixed(2)}
          </span>
        </>
      ) : (
        <Lock className="h-3 w-3 text-foreground/40 sm:h-3.5 sm:w-3.5" />
      )}
      <span
        className={cn(
          "absolute left-1 top-1 h-1.5 w-1.5 rounded-full opacity-70",
          CATEGORY_DOT[element.category]
        )}
      />
    </button>
  );
}
