"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { toast } from "sonner";

// This landing page is intentionally dependency-free (no lucide-react,
// no shadcn/ui, no i18n translations file) to minimize webpack compilation
// memory on memory-constrained (4GB) systems. All text is inline English.

const DEMO_EMAIL = "demo@chemquest.app";
const DEMO_PASSWORD = "demo1234";

export function LandingPage() {
  const [showAuth, setShowAuth] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);

  const handleDemo = async () => {
    if (demoBusy) return;
    setDemoBusy(true);
    try {
      // Ensure the demo account exists (idempotent). The auth provider also
      // lazy-creates it, but pre-seeding here gives a cleaner UX: if this call
      // fails (e.g. rate-limited), sign-in still works via the lazy seed path.
      await fetch("/api/seed-demo", { method: "POST" }).catch(() => {});
      const result = await signIn("credentials", {
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
        redirect: false,
      });
      if (result?.error) {
        // Sign-in failed — never fail silently. Ask /api/health WHY so the
        // toast shows the actionable cause (e.g. "database unreachable —
        // DATABASE_URL unset") instead of a cryptic NextAuth error code.
        const code = typeof result.error === "string" ? result.error : "unknown";
        let hint = "";
        try {
          const h = await fetch("/api/health", { cache: "no-store" }).then((r) => r.json());
          const problems: string[] = [];
          if (h?.checks?.db === "fail") problems.push("database unreachable");
          if (h?.detail?.dbBackend) problems.push(`db: ${h.detail.dbBackend}`);
          if (h?.checks?.authSecret === "warn") problems.push("NEXTAUTH_SECRET not set");
          if (problems.length) hint = ` — ${problems.join("; ")}`;
        } catch {
          /* health endpoint unreachable — keep the generic hint */
        }
        toast.error(`Demo sign-in failed (${code})${hint}. Visit /api/health on this site for full diagnostics.`, {
          duration: 12000,
        });
      }
    } catch {
      toast.error("Network error — please check your connection and try again.");
    } finally {
      setDemoBusy(false);
    }
  };

  if (showAuth) {
    return <SimpleAuth onBack={() => setShowAuth(false)} onDemo={handleDemo} />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-border/40 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-amber-400 shadow-lg">
              <span className="text-xl">⚗️</span>
            </div>
            <div className="leading-tight">
              <div className="font-extrabold text-base">Chem<span className="text-emerald-500">Quest</span></div>
              <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Element Universe</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowAuth(true)} className="rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-600">
              Get Started Free →
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl" />
          <div className="absolute top-1/4 right-0 h-96 w-96 rounded-full bg-amber-400/15 blur-3xl" />
        </div>
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:py-32">
          <div className="mx-auto max-w-3xl text-center">
            <span className="mb-6 inline-block rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
              ✨ Ages 10-18+ · Gamified Chemistry · 25 Languages
            </span>
            <h1 className="text-5xl font-black leading-[1.05] tracking-tight sm:text-6xl md:text-7xl">
              Make chemistry <span className="bg-gradient-to-r from-emerald-400 to-amber-300 bg-clip-text text-transparent">click.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground sm:text-xl">
              Explore 118 elements in stunning 3D, run virtual labs, solve doubts by photo or voice, and duel the AI — all while saving the Chem-Verse from entropy collapse. Learning chemistry has never been this fun.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button onClick={() => setShowAuth(true)} className="w-full rounded-full bg-emerald-500 px-8 py-3 text-base font-semibold text-white shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-600 sm:w-auto">
                Get Started Free →
              </button>
              <button onClick={handleDemo} disabled={demoBusy} className="w-full rounded-full border border-border/60 bg-card/50 px-8 py-3 text-base font-semibold transition hover:bg-card disabled:opacity-50 sm:w-auto">
                {demoBusy ? "Loading demo…" : "▶ Try Demo"}
              </button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">No credit card needed · Free forever</p>
          </div>

          {/* Floating element cards */}
          <div className="mx-auto mt-16 flex max-w-2xl flex-wrap items-center justify-center gap-3">
            {[
              { sym: "H", z: 1, color: "#ffffff" },
              { sym: "C", z: 6, color: "#909090" },
              { sym: "O", z: 8, color: "#ff0d0d" },
              { sym: "Na", z: 11, color: "#ab5cf2" },
              { sym: "Fe", z: 26, color: "#e06633" },
              { sym: "Au", z: 79, color: "#ffd123" },
              { sym: "U", z: 92, color: "#008400" },
            ].map((el) => (
              <div key={el.z} className="flex h-16 w-16 flex-col items-center justify-center rounded-xl border bg-card/60 backdrop-blur" style={{ borderColor: `${el.color}55` }}>
                <span className="text-xl font-black" style={{ color: el.color === "#ffffff" ? "#e5e7eb" : el.color }}>{el.sym}</span>
                <span className="text-[9px] text-muted-foreground">{el.z}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-border/40 bg-card/30">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-10 sm:grid-cols-3 sm:px-6 lg:grid-cols-5">
          {[
            { v: "118", l: "Elements" },
            { v: "101", l: "Molecules" },
            { v: "100", l: "Reactions" },
            { v: "500+", l: "Quiz Questions" },
            { v: "25", l: "Languages" },
          ].map((s) => (
            <div key={s.l} className="text-center">
              <div className="bg-gradient-to-br from-emerald-500 to-amber-400 bg-clip-text text-4xl font-black text-transparent sm:text-5xl">{s.v}</div>
              <div className="mt-1 text-xs uppercase tracking-wide text-muted-foreground sm:text-sm">{s.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Everything you need to master chemistry</h2>
          <p className="mt-4 text-base text-muted-foreground sm:text-lg">30+ interactive modules turn the periodic table into a playground — virtual labs, smart calculators, games, board-exam prep and AI help. No textbooks, no boredom — just hands-on discovery.</p>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: "🔬", title: "Element Universe", desc: "Explore all 118 elements in an interactive 3D periodic table." },
            { icon: "⚛️", title: "Build-an-Atom", desc: "Drag protons, neutrons & electrons to forge stable atoms." },
            { icon: "🔗", title: "Bonding Lab", desc: "Combine atoms and watch ionic, covalent & metallic bonds form." },
            { icon: "⚗️", title: "Reaction Arena", desc: "Balance real chemical equations and trigger reactions." },
            { icon: "🎮", title: "Quiz Battle", desc: "Duel the AI in chemistry trivia and climb the ranks." },
            { icon: "🧪", title: "Molecule Gallery", desc: "Browse all molecules in 3D and learn bond types." },
            { icon: "🧠", title: "Flashcards", desc: "Drill element symbols & names with spaced repetition." },
            { icon: "📊", title: "Periodic Trends", desc: "Visualise electronegativity, radius & reactivity trends." },
            { icon: "📖", title: "Chemistry Glossary", desc: "Search 250+ key chemistry terms and definitions." },
          ].map((f) => (
            <div key={f.title} className="rounded-2xl border border-border/60 bg-card/50 p-6 transition hover:border-emerald-500/40">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-card/60 text-2xl">{f.icon}</div>
              <h3 className="font-bold">{f.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* New: labs, calculators, games, exam prep, AI */}
      <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <span className="mb-3 inline-block rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-400">NEW · Just launched</span>
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Virtual labs, calculators & exam prep</h2>
          <p className="mt-4 text-base text-muted-foreground sm:text-lg">Everything a Maharashtra board (Std 8-12) student needs — practice titrations without a real lab, master the mole concept, and prepare for board exams chapter-wise.</p>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: "🧪", title: "Titration Simulator", desc: "Run acid-base titrations with a live pH curve, indicators and end-point detection.", tag: "Virtual Lab" },
            { icon: "🥼", title: "Salt Analysis Lab", desc: "Test salts for cations & anions with flame colours and precipitation reactions.", tag: "Virtual Lab" },
            { icon: "📐", title: "VSEPR Predictor", desc: "Predict molecular shapes step by step — linear, tetrahedral, bent & more.", tag: "Virtual Lab" },
            { icon: "⚖️", title: "Equilibrium Simulator", desc: "Apply Le Chatelier's principle and watch equilibria shift in real time.", tag: "Virtual Lab" },
            { icon: "⏱️", title: "Kinetics Simulator", desc: "Vary temperature & concentration and watch reaction rates respond.", tag: "Virtual Lab" },
            { icon: "🛰️", title: "Orbital Viewer & Nuclear Chemistry", desc: "Explore s/p/d/f orbitals, radioactivity and half-life decay.", tag: "Virtual Lab" },
            { icon: "🧮", title: "Mole Concept & Concentration Calculators", desc: "Stuck on M1V1=M2V2, molarity or normality? Step-by-step solutions.", tag: "Calculator" },
            { icon: "✍️", title: "Formula Writing Trainer", desc: "Criss-cross cations & anions to write correct formulas — gamified.", tag: "Calculator" },
            { icon: "🔁", title: "Redox & Molecular Mass Tools", desc: "Balance redox equations, assign oxidation numbers, compute % composition.", tag: "Calculator" },
            { icon: "🎯", title: "Reaction Predictor & Speed Math", desc: "Predict products, rank the electrochemical series, beat the 60-second clock.", tag: "Game" },
            { icon: "🧩", title: "Chemistry Crossword & IUPAC Trainer", desc: "Learn nomenclature and terminology through puzzles.", tag: "Game" },
            { icon: "📄", title: "Board Questions & Worksheets", desc: "Chapter-wise Maharashtra-style questions plus printable worksheet generator.", tag: "Exam Prep" },
            { icon: "📚", title: "Chapter Notes", desc: "Concise revision notes aligned to the board syllabus.", tag: "Exam Prep" },
            { icon: "📸", title: "Photo Doubt Solver", desc: "Snap your textbook page — the AI tutor transcribes and solves it step by step.", tag: "AI Help" },
            { icon: "🎙️", title: "Voice Doubt Solver", desc: "Just ask out loud — speech recognition answers your chemistry doubt.", tag: "AI Help" },
            { icon: "📅", title: "Daily Chemistry", desc: "A fresh chemical fact, reaction and quote every single day.", tag: "AI Help" },
          ].map((f) => (
            <div key={f.title} className="rounded-2xl border border-border/60 bg-card/50 p-6 transition hover:border-amber-500/40">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-card/60 text-2xl">{f.icon}</div>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-400">{f.tag}</span>
              </div>
              <h3 className="font-bold">{f.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Languages */}
      <section className="border-y border-border/40 bg-card/30">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Learn in your own language</h2>
            <p className="mt-4 text-base text-muted-foreground sm:text-lg">ChemQuest speaks 25 languages — including Marathi, Hindi and every major Indian language — so every student can learn chemistry comfortably.</p>
          </div>
          <div className="mx-auto mt-8 flex max-w-3xl flex-wrap items-center justify-center gap-2.5">
            {["English", "हिन्दी", "मराठी", "বাংলা", "தமிழ்", "తెలుగు", "ಕನ್ನಡ", "മലയാളം", "ગુજરાતી", "ਪੰਜਾਬੀ", "ଓଡ଼ିଆ", "অসমীয়া", "اردو", "संस्कृतम्", "नेपाली", "मैथिली", "कोंकणी", "डोगरी", "बड़ो", "ꯃꯤꯇꯩꯂꯣꯟ", "سنڌي", "کٲشُر", "ᱥᱟᱱᱛᱟᲲᱤ", "Español", "Français"].map((lang) => (
              <span key={lang} className="rounded-full border border-border/60 bg-background/40 px-3.5 py-1.5 text-sm text-foreground/90">{lang}</span>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-border/40 bg-gradient-to-b from-card/30 to-transparent">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">How it works</h2>
            <p className="mt-4 text-base text-muted-foreground sm:text-lg">Three steps from curious to confident.</p>
          </div>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {[
              { n: "01", icon: "🔍", title: "Explore", body: "Spin through 3D Bohr models, orbitals, and the full interactive periodic table — in your language." },
              { n: "02", icon: "🔨", title: "Build", body: "Run virtual titrations, write formulas, balance redox equations and predict reactions." },
              { n: "03", icon: "🏆", title: "Master", body: "Duel the AI, solve doubts by photo or voice, drill board questions, earn badges." },
            ].map((step) => (
              <div key={step.n} className="text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-border/60 bg-card/60 text-3xl">{step.icon}</div>
                <div className="mb-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">{step.n}</div>
                <h3 className="text-lg font-bold">{step.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/50 p-8 text-center sm:p-16">
          <div className="pointer-events-none absolute -top-20 -left-20 h-72 w-72 rounded-full bg-emerald-500/25 blur-3xl" />
          <div className="relative z-10">
            <div className="mx-auto mb-4 text-4xl">🛡️</div>
            <h2 className="text-3xl font-black tracking-tight sm:text-5xl">Ready to save the Chem-Verse?</h2>
            <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">Join thousands of young alchemists. Your first element is one click away.</p>
            <button onClick={() => setShowAuth(true)} className="mt-8 rounded-full bg-emerald-500 px-8 py-3 text-base font-semibold text-white shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-600">
              Start your journey →
            </button>
            <p className="mt-4 text-xs text-muted-foreground">or try the demo account · demo@chemquest.app / demo1234</p>
          </div>
        </div>
      </section>

      <footer className="mt-auto border-t border-border/40 bg-card/30">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="text-lg">⚗️</span>
            <span><span className="font-semibold text-foreground">ChemQuest</span> · Element Universe</span>
          </div>
          <p className="text-center text-xs text-muted-foreground">Built for curious minds aged 10-18+ · Available in 25 languages · Learn chemistry through play</p>
        </div>
      </footer>
    </div>
  );
}

function SimpleAuth({ onBack, onDemo }: { onBack: () => void; onDemo: () => void }) {
  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "register") {
        const res = await fetch("/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, email, password }) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) { setError(data?.error ?? "Registration failed."); return; }
      }
      const result = await signIn("credentials", { email, password, redirect: false });
      if (!result || result.error) { setError("Invalid email or password."); return; }
    } catch { setError("Network error."); } finally { setLoading(false); }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-border/60 bg-card/80 p-6 backdrop-blur-xl">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-amber-400 text-2xl">⚗️</div>
          <h2 className="text-xl font-extrabold">{mode === "signin" ? "Welcome back, alchemist" : "Join the Chem-Verse"}</h2>
        </div>
        <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl border border-border/60 bg-background/40 p-1">
          <button onClick={() => setMode("signin")} className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${mode === "signin" ? "bg-emerald-500 text-white" : "text-muted-foreground"}`}>Sign In</button>
          <button onClick={() => setMode("register")} className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${mode === "register" ? "bg-emerald-500 text-white" : "text-muted-foreground"}`}>Create Account</button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Display name" required className="h-10 w-full rounded-lg border border-border/60 bg-background/40 px-3 text-sm" />
          )}
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" required className="h-10 w-full rounded-lg border border-border/60 bg-background/40 px-3 text-sm" />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" required className="h-10 w-full rounded-lg border border-border/60 bg-background/40 px-3 text-sm" />
          {error && <p className="text-xs text-rose-400">{error}</p>}
          <button type="submit" disabled={loading} className="h-10 w-full rounded-lg bg-emerald-500 text-sm font-semibold text-white shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-600 disabled:opacity-50">
            {loading ? "Please wait…" : mode === "signin" ? "Sign In" : "Create Account"}
          </button>
        </form>
        <button onClick={onDemo} className="mt-3 w-full rounded-lg bg-amber-500/20 py-2.5 text-sm font-semibold text-amber-300 ring-1 ring-amber-400/40 transition hover:bg-amber-500/30">
          ✨ Try demo account
        </button>
        <p className="mt-2 text-center text-[10px] text-muted-foreground">Demo: demo@chemquest.app / demo1234</p>
        <button onClick={onBack} className="mt-4 w-full text-center text-xs text-muted-foreground hover:text-foreground">← Back</button>
      </div>
    </div>
  );
}
