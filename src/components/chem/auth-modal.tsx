"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import {
  LogIn,
  UserPlus,
  Mail,
  Lock,
  User,
  X,
  FlaskConical,
  Loader2,
  Eye,
  EyeOff,
  Sparkles,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/components/providers/i18n-provider";
import { cn } from "@/lib/utils";

type Mode = "signin" | "register";

const DEMO_EMAIL = "demo@chemquest.app";
const DEMO_PASSWORD = "demo1234";

export function AuthModal({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { t } = useI18n();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  function reset() {
    setName("");
    setEmail("");
    setPassword("");
    setError(null);
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === "register") {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(data?.error ?? "Registration failed.");
          return;
        }
        const result = await signIn("credentials", {
          email,
          password,
          redirect: false,
        });
        if (!result || result.error) {
          setError("Account created — please sign in.");
          setMode("signin");
          return;
        }
        reset();
        onOpenChange(false);
        return;
      }

      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });
      if (!result || result.error) {
        setError("Invalid email or password.");
        return;
      }
      reset();
      onOpenChange(false);
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemo() {
    setError(null);
    setDemoLoading(true);
    try {
      // Ensure the demo account exists (idempotent)
      await fetch("/api/seed-demo", { method: "POST" }).catch(() => {});
      const result = await signIn("credentials", {
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
        redirect: false,
      });
      if (!result || result.error) {
        setError("Demo login failed — please try again.");
        return;
      }
      onOpenChange(false);
    } finally {
      setDemoLoading(false);
    }
  }

  function handleGoogle() {
    setGoogleLoading(true);
    signIn("google", { callbackUrl: "/" });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!loading) onOpenChange(v);
      }}
    >
      <DialogContent className="max-w-md gap-0 overflow-hidden rounded-2xl border-border/60 bg-card/95 p-0 backdrop-blur-xl">
        {/* Gradient header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-primary/25 via-emerald-500/10 to-amber-400/15 px-6 pb-5 pt-6">
          <div className="pointer-events-none absolute -top-12 -right-10 h-40 w-40 rounded-full bg-amber-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-primary/25 blur-3xl" />
          <DialogHeader className="relative z-10 gap-1">
            <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-amber-300 shadow-lg shadow-primary/30">
              <FlaskConical className="h-5 w-5 text-primary-foreground" />
            </div>
            <DialogTitle className="text-xl font-extrabold tracking-tight">
              {mode === "signin" ? t("auth.welcome") : t("auth.createAccount")}
            </DialogTitle>
            <DialogDescription className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
              Chem<span className="text-primary">Quest</span> · Element Universe
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Mode toggle */}
        <div className="px-6 pt-5">
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-border/60 bg-background/40 p-1">
            <ModeTab
              active={mode === "signin"}
              onClick={() => switchMode("signin")}
              icon={LogIn}
              label={t("auth.signIn")}
            />
            <ModeTab
              active={mode === "register"}
              onClick={() => switchMode("register")}
              icon={UserPlus}
              label={t("auth.signUp")}
            />
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 px-6 pb-6 pt-5">
          
            <div
              key={mode}
              className="space-y-4"
            >
              {mode === "register" && (
                <Field
                  id="auth-name"
                  label={t("auth.name")}
                  icon={User}
                  type="text"
                  value={name}
                  onChange={setName}
                  placeholder="Alchemist"
                  autoComplete="name"
                  required
                  disabled={loading}
                />
              )}
              <Field
                id="auth-email"
                label={t("auth.email")}
                icon={Mail}
                type="email"
                value={email}
                onChange={setEmail}
                placeholder="you@lab.dev"
                autoComplete="email"
                required
                disabled={loading}
              />
              <PasswordField
                id="auth-password"
                label={t("auth.password")}
                value={password}
                onChange={setPassword}
                show={showPassword}
                onToggle={() => setShowPassword((s) => !s)}
                hint={mode === "register" ? t("auth.passwordHint") : undefined}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                required
                disabled={loading}
                t={t}
              />
            </div>
          

          {mode === "signin" && (
            <div className="flex justify-end">
              <button
                type="button"
                className="text-[11px] text-muted-foreground transition-colors hover:text-primary"
                onClick={() =>
                  setError("Password reset is not available in this demo. Use the demo account or register a new one.")
                }
              >
                {t("auth.forgot")}
              </button>
            </div>
          )}

          {error && (
            <div
              className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
              role="alert"
            >
              <X className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="group w-full gap-2 rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:bg-primary/90"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {mode === "signin" ? t("auth.signingIn") : t("auth.creating")}
              </>
            ) : mode === "signin" ? (
              <>
                <LogIn className="h-4 w-4" />
                {t("auth.signIn")}
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                {t("auth.signUp")}
              </>
            )}
          </Button>

          {/* Divider */}
          <div className="flex items-center gap-3 py-0.5">
            <div className="h-px flex-1 bg-border/60" />
            <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              {t("auth.or")}
            </span>
            <div className="h-px flex-1 bg-border/60" />
          </div>

          {/* Google OAuth */}
          <Button
            type="button"
            variant="outline"
            disabled={googleLoading || loading}
            onClick={handleGoogle}
            className="w-full gap-2 rounded-xl border-border/60 bg-background/40 py-2.5 text-sm font-medium hover:bg-secondary/50"
          >
            {googleLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <GoogleIcon />
            )}
            {t("auth.google")}
          </Button>

          {/* Demo account */}
          <Button
            type="button"
            disabled={demoLoading || loading}
            onClick={handleDemo}
            className="group w-full gap-2 rounded-xl bg-gradient-to-r from-amber-500/20 to-primary/20 py-2.5 text-sm font-semibold text-amber-300 ring-1 ring-amber-400/40 transition-all hover:from-amber-500/30 hover:to-primary/30"
          >
            {demoLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {t("auth.demo")}
          </Button>
          <p className="-mt-2 text-center text-[10px] text-muted-foreground">
            {t("auth.demoCreds")}: <span className="font-mono text-foreground/70">{DEMO_EMAIL}</span> / <span className="font-mono text-foreground/70">{DEMO_PASSWORD}</span>
          </p>

          {/* Continue as Guest */}
          <Button
            type="button"
            variant="ghost"
            disabled={loading}
            onClick={() => onOpenChange(false)}
            className="w-full gap-2 rounded-xl py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <User className="h-4 w-4" />
            {t("auth.guest")}
          </Button>

          {/* Switch mode */}
          <button
            type="button"
            onClick={() => switchMode(mode === "signin" ? "register" : "signin")}
            className="block w-full text-center text-xs text-muted-foreground transition-colors hover:text-primary"
          >
            {mode === "signin" ? t("auth.noAccount") : t("auth.haveAccount")}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ModeTab({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof LogIn;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all",
        active
          ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
          : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
      )}
      aria-pressed={active}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  show,
  onToggle,
  hint,
  autoComplete,
  required,
  disabled,
  t,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  show: boolean;
  onToggle: () => void;
  hint?: string;
  autoComplete?: string;
  required?: boolean;
  disabled?: boolean;
  t: (k: string) => string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {label}
      </Label>
      <div className="group relative">
        <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
        <Input
          id={id}
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="••••••••"
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          className="h-10 rounded-lg border-border/60 bg-background/40 pl-9 pr-10 text-sm"
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={show ? t("auth.hidePassword") : t("auth.showPassword")}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:text-primary"
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {hint && <p className="text-[10px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Field({
  id,
  label,
  icon: Icon,
  type,
  value,
  onChange,
  placeholder,
  hint,
  autoComplete,
  required,
  disabled,
}: {
  id: string;
  label: string;
  icon: typeof Mail;
  type: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
  autoComplete?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {label}
      </Label>
      <div className="group relative">
        <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
        <Input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          className="h-10 rounded-lg border-border/60 bg-background/40 pl-9 pr-3 text-sm"
        />
      </div>
      {hint && <p className="text-[10px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
      />
    </svg>
  );
}
