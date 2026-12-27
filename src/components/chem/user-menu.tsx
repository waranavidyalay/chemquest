"use client";

import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import {
  LogIn,
  User as UserIcon,
  Mail,
  FlaskConical,
  LogOut,
  ChevronDown,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/providers/i18n-provider";
import { useGame } from "@/store/game";
import { cn } from "@/lib/utils";
import { AuthModal } from "@/components/chem/auth-modal";

/** Shown when the user is logged in — avatar + name dropdown. */
export function UserMenu() {
  const { data: session, status } = useSession();
  const { t } = useI18n();
  const setView = useGame((s) => s.setView);
  const setUserId = useGame((s) => s.setUserId);

  if (status !== "authenticated" || !session?.user) return null;

  const name = session.user.name ?? session.user.email ?? "Alchemist";
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  const email = session.user.email ?? "";

  async function handleSignOut() {
    setUserId(null);
    await signOut({ redirect: false });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="group flex items-center gap-2 rounded-full border border-border/60 bg-card/70 py-1 pl-1 pr-2.5 text-sm backdrop-blur transition-all hover:border-primary/50 hover:bg-card/90"
          aria-label={t("auth.signIn")}
        >
          <Avatar className="h-7 w-7 ring-2 ring-primary/30 transition-all group-hover:ring-primary/60">
            <AvatarFallback className="bg-gradient-to-br from-primary to-amber-300 text-xs font-bold text-primary-foreground">
              {initial}
            </AvatarFallback>
          </Avatar>
          <span className="hidden max-w-[10rem] truncate font-medium sm:inline">{name}</span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 rounded-xl border-border/60 bg-card/95 p-1.5 backdrop-blur-xl">
        <DropdownMenuLabel className="flex items-center gap-2 rounded-lg px-2 py-2">
          <Avatar className="h-8 w-8 ring-2 ring-primary/30">
            <AvatarFallback className="bg-gradient-to-br from-primary to-amber-300 text-xs font-bold text-primary-foreground">
              {initial}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">{name}</div>
            <div className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
              <Mail className="h-3 w-3 shrink-0" />
              <span className="truncate">{email}</span>
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-border/60" />
        <DropdownMenuItem
          className="cursor-pointer gap-2 rounded-lg px-2 py-2 text-sm focus:bg-primary/10 focus:text-primary"
          onSelect={() => setView("profile")}
        >
          <UserIcon className="h-4 w-4" />
          {t("nav.profile")}
        </DropdownMenuItem>
        <DropdownMenuItem
          className="cursor-pointer gap-2 rounded-lg px-2 py-2 text-sm text-rose-300 focus:bg-rose-500/10 focus:text-rose-200"
          onSelect={handleSignOut}
        >
          <LogOut className="h-4 w-4" />
          {t("auth.signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Shown when the user is a guest — compact sign-in trigger that opens the AuthModal. */
export function AuthButton() {
  const { status } = useSession();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  // If authenticated, render nothing — UserMenu handles that case.
  if (status === "authenticated") return null;

  return (
    <>
      <div
        className="flex items-center gap-2"
      >
        <span
          className="hidden items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[10px] font-medium text-amber-300 md:inline-flex"
          title={t("auth.guestModeDesc")}
        >
          <FlaskConical className="h-3 w-3" />
          {t("auth.guestMode")}
        </span>
        <Button
          onClick={() => setOpen(true)}
          size="sm"
          className="gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-md shadow-primary/25 transition-all hover:bg-primary/90"
        >
          <LogIn className="h-3.5 w-3.5" />
          {t("auth.signIn")}
        </Button>
      </div>

      <AuthModal open={open} onOpenChange={setOpen} />
    </>
  );
}

/** Convenience wrapper — picks the right control based on session state.
 *  Useful for placing inside the TopNav/Brand row. */
export function AuthControl({ className }: { className?: string }) {
  const { status } = useSession();
  return (
    <div className={cn("flex items-center", className)}>
      <UserMenu />
      <AuthButton />
      {status === "loading" && (
        <div className="h-7 w-7 animate-pulse rounded-full bg-muted" aria-hidden />
      )}
    </div>
  );
}
