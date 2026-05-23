"use client";
import { AlertsPage } from "@/components/alerts-page";
import { useWorkspace } from "@/lib/workspace-context";

export default function AlertsRoute() {
  const { brandName, setOpenThemeId } = useWorkspace();
  return <AlertsPage brandName={brandName} onOpenTheme={setOpenThemeId} />;
}
