import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-4 text-center">
      <div className="text-6xl font-black tracking-tight">
        4<span className="text-primary">0</span>4
      </div>
      <h2 className="text-xl font-bold">This element doesn&apos;t exist</h2>
      <p className="max-w-md text-sm text-muted-foreground">
        The page you are looking for is not in the periodic table. Let&apos;s get
        you back to the lab.
      </p>
      <Link
        href="/"
        className="rounded-full bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground shadow-lg transition hover:bg-primary/90"
      >
        Back to ChemQuest
      </Link>
    </div>
  );
}
