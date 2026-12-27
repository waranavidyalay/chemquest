"use client";

import { useSession } from "next-auth/react";
import dynamic from "next/dynamic";

const Dashboard = dynamic(() => import("@/components/chem/dashboard"), {
  ssr: false,
  loading: () => <Spinner />,
});

const LandingPage = dynamic(() => import("@/components/chem/landing-page").then(m => ({ default: m.LandingPage })), {
  ssr: false,
  loading: () => <Spinner />,
});

function Spinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="h-12 w-12 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </div>
  );
}

export default function Home() {
  const { status } = useSession();

  if (status === "loading") return <Spinner />;
  if (status === "unauthenticated") return <LandingPage />;
  return <Dashboard />;
}
