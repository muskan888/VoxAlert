"use client";
import React, { useEffect } from "react";
import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";
import { ThemeDetail } from "@/components/theme-detail";
import { WorkspaceProvider, useWorkspace } from "@/lib/workspace-context";

function AppShell({ children }: { children: React.ReactNode }) {
  const { brandName, setBrandName, openThemeId, setOpenThemeId, themes } = useWorkspace();
  const openTheme = openThemeId ? themes.find(t => t.id === openThemeId) || null : null;

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape" && openThemeId) setOpenThemeId(null);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [openThemeId, setOpenThemeId]);

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--surface)" }}>
      <Sidebar brandName={brandName} onBrandChange={setBrandName} />
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <Topbar brandName={brandName} />
        <main style={{ flex: 1 }}>{children}</main>
      </div>
      {openTheme && <ThemeDetail theme={openTheme} onClose={() => setOpenThemeId(null)} />}
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceProvider>
      <AppShell>{children}</AppShell>
    </WorkspaceProvider>
  );
}
