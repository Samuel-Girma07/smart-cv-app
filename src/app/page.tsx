"use client";

import { useCVBuilderStore } from "@/lib/cv-store";
import dynamic from "next/dynamic";

// Lightweight loading component
function StageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-muted-foreground text-sm">Loading...</p>
      </div>
    </div>
  );
}

// Dynamic imports for heavy components - SSR disabled to reduce bundle
const Dashboard = dynamic(
  () => import("@/components/cv-builder/dashboard").then((m) => ({ default: m.Dashboard })),
  { ssr: false, loading: () => <StageLoader /> }
);

const ActionCards = dynamic(
  () => import("@/components/cv-builder/action-cards").then((m) => ({ default: m.ActionCards })),
  { ssr: false, loading: () => <StageLoader /> }
);

const SplitWorkspace = dynamic(
  () => import("@/components/cv-builder/split-workspace").then((m) => ({ default: m.SplitWorkspace })),
  { ssr: false, loading: () => <StageLoader /> }
);

export default function Home() {
  const { stage } = useCVBuilderStore();

  if (stage === "dashboard") return <Dashboard />;
  if (stage === "actions") return <ActionCards />;
  if (stage === "workspace") return <SplitWorkspace />;
  return <Dashboard />;
}
