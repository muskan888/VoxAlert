"use client";
import { Dashboard } from "@/components/dashboard";
import { useWorkspace } from "@/lib/workspace-context";

export default function OverviewPage() {
  const { brandName, themes, alerts, setOpenThemeId } = useWorkspace();
  return <Dashboard brandName={brandName} themes={themes} alerts={alerts} onOpenTheme={setOpenThemeId} density="comfortable" />;
}
