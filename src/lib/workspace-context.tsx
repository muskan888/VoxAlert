"use client";
import React, { createContext, useContext, useState, useCallback, useMemo } from "react";
import type { Theme, Alert } from "./data";
import type { ScrapedComplaint } from "./workflow/types";
import { resolveTeam } from "./actions/slack";

interface WorkspaceContextValue {
  brandName: string;
  setBrandName: (name: string) => void;
  complaints: ScrapedComplaint[];
  addComplaints: (items: ScrapedComplaint[]) => void;
  themes: Theme[];
  alerts: Alert[];
  openThemeId: string | null;
  setOpenThemeId: (id: string | null) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function buildThemesFromComplaints(complaints: ScrapedComplaint[]): Theme[] {
  const themeMap = new Map<string, ScrapedComplaint[]>();

  for (const c of complaints) {
    for (const t of c.themes ?? []) {
      const key = t.toLowerCase().trim();
      if (!key) continue;
      const group = themeMap.get(key) ?? [];
      group.push(c);
      themeMap.set(key, group);
    }
  }

  if (themeMap.size === 0 && complaints.length > 0) {
    themeMap.set("uncategorized", [...complaints]);
  }

  const themes: Theme[] = [];
  for (const [themeKey, group] of themeMap) {
    const id = `live-${themeKey.replace(/\s+/g, "-")}`;
    const title = themeKey.charAt(0).toUpperCase() + themeKey.slice(1);
    const volume = group.length;

    const severityCounts = { high: 0, medium: 0, low: 0 };
    for (const c of group) {
      const s = c.severity ?? "medium";
      severityCounts[s] = (severityCounts[s] ?? 0) + 1;
    }
    const severity: "high" | "medium" | "low" =
      severityCounts.high >= severityCounts.medium && severityCounts.high >= severityCounts.low ? "high" :
      severityCounts.medium >= severityCounts.low ? "medium" : "low";

    const channels = [...new Set(group.map(c => c.channel))];
    const team = resolveTeam([themeKey], severity);

    const spark = buildSparkline(group);

    themes.push({
      id,
      title,
      summary: `${volume} complaints across ${channels.join(", ")}`,
      volume,
      trend: computeTrend(spark),
      severity,
      team,
      status: severity === "high" ? "open" : "monitoring",
      first_seen: formatDate(group),
      channels,
      spark,
      rootCause: "",
      sampleQuotes: group.slice(0, 3).map(c => c.text),
    });
  }

  themes.sort((a, b) => b.volume - a.volume);
  return themes;
}

function buildSparkline(group: ScrapedComplaint[]): number[] {
  const now = Date.now();
  const dayMs = 86400000;
  const bins = Array(12).fill(0);
  for (const c of group) {
    const ts = c.date ? new Date(c.date).getTime() : now;
    const daysAgo = Math.floor((now - ts) / dayMs);
    const idx = Math.max(0, Math.min(11, 11 - daysAgo));
    bins[idx]++;
  }
  if (bins.every(v => v === 0)) {
    bins[11] = group.length;
  }
  return bins;
}

function computeTrend(spark: number[]): number {
  if (spark.length < 4) return 0;
  const recent = spark.slice(-3).reduce((s, v) => s + v, 0);
  const earlier = spark.slice(-6, -3).reduce((s, v) => s + v, 0);
  if (earlier === 0) return recent > 0 ? 100 : 0;
  return Math.round(((recent - earlier) / earlier) * 100);
}

function formatDate(group: ScrapedComplaint[]): string {
  const dates = group.map(c => c.date).filter(Boolean).sort();
  if (dates.length > 0) {
    const d = new Date(dates[0]);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }
  return new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function buildAlertsFromThemes(themes: Theme[], brandName: string): Alert[] {
  return themes
    .filter(t => t.severity === "high" || t.volume >= 10)
    .map((t, i) => ({
      id: `alert-${t.id}`,
      severity: t.severity === "high" ? "critical" : t.severity,
      title: `${t.title} — ${t.volume} complaints detected`,
      workspace: brandName,
      theme: t.id,
      body: `${t.summary}. Severity: ${t.severity}. Channels: ${t.channels.join(", ")}.`,
      time: "Just now",
      status: "open",
    }));
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [brandName, setBrandNameRaw] = useState("");
  const [openThemeId, setOpenThemeId] = useState<string | null>(null);
  const [complaints, setComplaints] = useState<ScrapedComplaint[]>([]);

  const setBrandName = useCallback((name: string) => {
    setBrandNameRaw(name);
    setComplaints([]);
  }, []);

  const addComplaints = useCallback((items: ScrapedComplaint[]) => {
    setComplaints(prev => [...prev, ...items]);
  }, []);

  const themes = useMemo(() => buildThemesFromComplaints(complaints), [complaints]);
  const alerts = useMemo(() => buildAlertsFromThemes(themes, brandName), [themes, brandName]);

  return (
    <WorkspaceContext.Provider value={{ brandName, setBrandName, complaints, addComplaints, themes, alerts, openThemeId, setOpenThemeId }}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used within WorkspaceProvider");
  return ctx;
}
