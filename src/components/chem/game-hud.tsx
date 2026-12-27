"use client";

import { useRef, useState, useEffect } from "react";
import { useGame, levelProgress, type ViewTab } from "@/store/game";
import { useI18n } from "@/components/providers/i18n-provider";
import { AuthControl } from "@/components/chem/user-menu";
import { BadgeDollarSign, Flame, Sparkles, Trophy, Zap } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import {
  FlaskConical,
  Atom,
  Link2,
  Gamepad2,
  LayoutGrid,
  Home,
  User,
  TrendingUp,
  Globe,
  GitCompareArrows,
  ChevronLeft,
  ChevronRight,
  Brain,
  GalleryVerticalEnd,
  Medal,
  BookOpen,
} from "lucide-react";

const NAV: { id: ViewTab; labelKey: string; icon: typeof Home }[] = [
  { id: "home", labelKey: "nav.home", icon: Home },
  { id: "elements", labelKey: "nav.elements", icon: LayoutGrid },
  { id: "build", labelKey: "nav.build", icon: Atom },
  { id: "bonding", labelKey: "nav.bonding", icon: Link2 },
  { id: "alchemy", labelKey: "nav.alchemy", icon: FlaskConical },
  { id: "quiz", labelKey: "nav.quiz", icon: Gamepad2 },
  { id: "gallery", labelKey: "nav.gallery", icon: GalleryVerticalEnd },
  { id: "flashcards", labelKey: "nav.flashcards", icon: Brain },
  { id: "trends", labelKey: "nav.trends", icon: TrendingUp },
  { id: "compare", labelKey: "nav.compare", icon: GitCompareArrows },
  { id: "achievements", labelKey: "nav.achievements", icon: Medal },
  { id: "glossary", labelKey: "nav.glossary", icon: BookOpen },
  { id: "profile", labelKey: "nav.profile", icon: User },
];

export function TopNav() {
  const { activeView, setView } = useGame();
  const { t } = useI18n();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const update = () => {
      setCanLeft(el.scrollLeft > 4);
      setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, []);

  const scrollBy = (dir: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 200, behavior: "smooth" });
  };

  return (
    <div className="relative flex items-center gap-1">
      {/* Scroll-left affordance */}
      <button
        type="button"
        onClick={() => scrollBy(-1)}
        aria-label="Scroll nav left"
        className={cn(
          "z-10 hidden sm:flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border/60 bg-card/80 backdrop-blur transition-all",
          canLeft ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      <div className="relative flex-1 overflow-hidden">
        <nav
          ref={scrollerRef}
          className="flex items-center gap-1 overflow-x-auto cv-scroll pb-1 scroll-smooth"
        >
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setView(item.id)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition-all whitespace-nowrap",
                  active
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/70"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">{t(item.labelKey)}</span>
              </button>
            );
          })}
        </nav>
        {/* Edge fade gradients */}
        <div
          className={cn(
            "pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-background to-transparent transition-opacity",
            canLeft ? "opacity-100" : "opacity-0"
          )}
        />
        <div
          className={cn(
            "pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-background to-transparent transition-opacity",
            canRight ? "opacity-100" : "opacity-0"
          )}
        />
      </div>

      {/* Scroll-right affordance */}
      <button
        type="button"
        onClick={() => scrollBy(1)}
        aria-label="Scroll nav right"
        className={cn(
          "z-10 hidden sm:flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border/60 bg-card/80 backdrop-blur transition-all",
          canRight ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

export function GameHUD() {
  const { level, xp, atoms, streak, badges } = useGame();
  const { t } = useI18n();
  const { need, pct } = levelProgress(xp, level);
  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
      <div className="flex items-center gap-2 rounded-full border border-border/60 bg-card/70 px-3 py-1.5 backdrop-blur">
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-primary to-emerald-400 text-xs font-bold text-primary-foreground">
          {level}
        </div>
        <div className="hidden md:block w-28">
          <div className="flex items-center justify-between text-[10px] text-muted-foreground">
            <span>{t("hud.level")} {level}</span>
            <span>{xp}/{need} {t("hud.xp")}</span>
          </div>
          <Progress value={pct} className="h-1.5" />
        </div>
      </div>

      <HudPill icon={Zap} value={xp} label={t("hud.xp")} tone="primary" />
      <HudPill icon={Sparkles} value={atoms} label={t("hud.atoms")} tone="accent" />
      <HudPill icon={Flame} value={streak} label={t("hud.streak")} tone="rose" />
      <HudPill icon={Trophy} value={badges.length} label={t("hud.badges")} tone="violet" />
    </div>
  );
}

function HudPill({
  icon: Icon,
  value,
  label,
  tone,
}: {
  icon: typeof Flame;
  value: number;
  label: string;
  tone: "primary" | "accent" | "rose" | "violet";
}) {
  const tones: Record<string, string> = {
    primary: "text-primary",
    accent: "text-amber-400",
    rose: "text-rose-400",
    violet: "text-violet-400",
  };
  return (
    <div className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card/70 px-3 py-1.5 backdrop-blur">
      <Icon className={cn("h-4 w-4", tones[tone])} />
      <span className="text-sm font-semibold tabular-nums">{value}</span>
      <span className="hidden lg:inline text-[11px] text-muted-foreground">{label}</span>
    </div>
  );
}

export function LanguageSwitcher() {
  const { locale, setLocale, locales } = useI18n();
  return (
    <div className="flex max-w-[62vw] items-center gap-1 overflow-x-auto rounded-full border border-border/60 bg-card/70 px-1.5 py-1 backdrop-blur sm:max-w-none sm:overflow-visible">
      <Globe className="ml-1 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      {locales.map((l) => (
        <button
          key={l.code}
          onClick={() => setLocale(l.code)}
          title={l.label}
          aria-label={l.label}
          aria-pressed={locale === l.code}
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold transition-colors",
            locale === l.code
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {/* Mobile: native script label (identifiable); desktop: compact code */}
          <span className="sm:hidden">{l.label}</span>
          <span className="hidden sm:inline">{l.code.toUpperCase()}</span>
        </button>
      ))}
    </div>
  );
}

export function Brand() {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary via-emerald-400 to-amber-300 shadow-lg shadow-primary/30">
        <Atom className="h-6 w-6 text-primary-foreground" />
        <span className="absolute -top-1 -right-1 flex h-3 w-3">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-300 opacity-70" />
          <span className="relative inline-flex h-3 w-3 rounded-full bg-amber-400" />
        </span>
      </div>
      <div className="leading-tight">
        <div className="font-extrabold tracking-tight text-base">
          {t("app.name").slice(0, 4)}<span className="text-primary">{t("app.name").slice(4)}</span>
        </div>
        <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          {t("app.tagline")}
        </div>
      </div>
    </div>
  );
}

export { BadgeDollarSign, AuthControl };
