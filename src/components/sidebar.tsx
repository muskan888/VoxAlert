"use client";
import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ICON } from "./icons";
import { useWorkspace } from "@/lib/workspace-context";

export const Sidebar = ({ brandName, onBrandChange }: { brandName: string; onBrandChange: (name: string) => void }) => {
  const { themes, alerts } = useWorkspace();
  const pathname = usePathname();
  const route = pathname === "/app" ? "dashboard" : pathname.replace("/app/", "");

  const items = [
    { id: "dashboard", path: "/app", label: "Overview", icon: ICON.dashboard },
    { id: "themes", path: "/app/themes", label: "Themes", icon: ICON.themes, count: themes.length },
    { id: "alerts", path: "/app/alerts", label: "Alerts", icon: ICON.alerts, count: alerts.length, urgent: alerts.length > 0 },
    { id: "integrations", path: "/app/integrations", label: "Integrations", icon: ICON.integrations },
    { id: "pipeline", path: "/app/pipeline", label: "Pipeline", icon: ICON.sparkle, badge: "Live" },
    { id: "connectors", path: "/app/connectors", label: "Connectors", icon: ICON.plus, badge: "New" },
    { id: "actions", path: "/app/actions", label: "Actions", icon: ICON.actions, badge: "New" },
    { id: "reports", path: "/app/reports", label: "Reports", icon: ICON.reports, badge: "New" },
  ];

  const secondary = [
    { id: "settings", path: "/app/settings", label: "Settings", icon: ICON.settings },
  ];

  const initials = brandName
    ? brandName.split(/\s+/).map(w => w[0]).join("").toUpperCase().slice(0, 2)
    : "VA";

  return (
    <aside style={{
      width: 232, flexShrink: 0,
      borderRight: "1px solid var(--border)",
      background: "var(--surface-2)",
      display: "flex", flexDirection: "column",
      height: "100vh", position: "sticky", top: 0,
    }}>
      <Link href="/" style={{
        display: "flex", alignItems: "center", gap: 9,
        padding: "16px 16px 12px",
        textDecoration: "none", color: "#0c0a09",
      }}>
        <svg width="26" height="26" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style={{ flexShrink: 0, boxShadow: "0 2px 6px rgba(79,70,229,.25)", borderRadius: 7 }}>
          <defs>
            <linearGradient id="vx-mark-sb" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#818cf8"/>
              <stop offset="1" stopColor="#4338ca"/>
            </linearGradient>
          </defs>
          <rect width="32" height="32" rx="8" fill="url(#vx-mark-sb)"/>
          <g fill="white">
            <rect x="6.5" y="18" width="2.5" height="6" rx="1.25"/>
            <rect x="11" y="14" width="2.5" height="10" rx="1.25"/>
            <rect x="15.25" y="9" width="2.5" height="15" rx="1.25"/>
            <rect x="19.5" y="14" width="2.5" height="10" rx="1.25"/>
            <rect x="24" y="18" width="2.5" height="6" rx="1.25"/>
          </g>
          <circle cx="16.5" cy="5.25" r="2.5" fill="#fb923c"/>
        </svg>
        <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: -0.2 }}>VoxAlert</span>
      </Link>

      <BrandInput brandName={brandName} onBrandChange={onBrandChange} initials={initials} />

      <nav style={{ padding: "10px 12px", flex: 1, overflowY: "auto" }}>
        <div style={{ fontSize: 10.5, fontWeight: 600, color: "#a8a29e", letterSpacing: 0.6, textTransform: "uppercase", padding: "8px 8px 6px" }}>Listen</div>
        {items.map(item => (
          <NavItem key={item.id} item={item} active={route === item.id || (route === "dashboard" && item.id === "dashboard")} />
        ))}
        <div style={{ fontSize: 10.5, fontWeight: 600, color: "#a8a29e", letterSpacing: 0.6, textTransform: "uppercase", padding: "18px 8px 6px" }}>Workspace</div>
        {secondary.map(item => (
          <NavItem key={item.id} item={item} active={route === item.id} />
        ))}
      </nav>

      <div style={{ padding: 12, borderTop: "1px solid var(--border)" }}>
        <div style={{ padding: 12, borderRadius: 8, background: "white", border: "1px solid var(--border)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <span style={{ width: 6, height: 6, borderRadius: 999, background: "#16a34a", boxShadow: "0 0 0 3px #16a34a22" }} />
            <span style={{ fontSize: 12, fontWeight: 600 }}>Listening live</span>
          </div>
          <div style={{ fontSize: 11.5, color: "#78716c", lineHeight: 1.5 }}>12 channels connected · last sync 38s ago</div>
        </div>
      </div>
    </aside>
  );
};

const NavItem = ({ item, active }: { item: { id: string; path: string; label: string; icon: React.ReactNode; count?: number; urgent?: boolean; badge?: string }; active: boolean }) => (
  <Link
    href={item.path}
    style={{
      width: "100%", display: "flex", alignItems: "center", gap: 10,
      padding: "7px 9px", marginBottom: 1,
      background: active ? "white" : "transparent",
      border: active ? "1px solid var(--border)" : "1px solid transparent",
      borderRadius: 7,
      color: active ? "#0c0a09" : "#44403c",
      fontSize: 13, fontWeight: active ? 500 : 450,
      textDecoration: "none",
      boxShadow: active ? "0 1px 2px rgba(0,0,0,.02)" : "none",
      transition: "background .12s",
    }}
  >
    <span style={{ color: active ? "var(--brand)" : "#78716c", display: "inline-flex" }}>{item.icon}</span>
    <span style={{ flex: 1 }}>{item.label}</span>
    {item.count != null && (
      <span style={{
        fontSize: 10.5, fontWeight: 600,
        padding: "2px 6px", borderRadius: 99,
        background: item.urgent ? "#fef2f2" : "#f5f5f4",
        color: item.urgent ? "#b91c1c" : "#57534e",
        fontFamily: "var(--mono)",
      }}>{item.count}</span>
    )}
    {item.badge && (
      <span style={{
        fontSize: 9.5, fontWeight: 600, letterSpacing: 0.3,
        padding: "1.5px 5px", borderRadius: 4,
        background: "#eff6ff", color: "#1d4ed8",
        textTransform: "uppercase",
      }}>{item.badge}</span>
    )}
  </Link>
);

const BrandInput = ({ brandName, onBrandChange, initials }: { brandName: string; onBrandChange: (name: string) => void; initials: string }) => {
  const [editing, setEditing] = useState(!brandName);
  const [draft, setDraft] = useState(brandName);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing && inputRef.current) inputRef.current.focus();
  }, [editing]);

  const commit = () => {
    const trimmed = draft.trim();
    if (trimmed) {
      onBrandChange(trimmed);
      setEditing(false);
    }
  };

  if (editing) {
    return (
      <div style={{ padding: "8px 12px 0", borderBottom: "1px solid var(--border)", paddingBottom: 12 }}>
        <div style={{
          display: "flex", alignItems: "center", gap: 8,
          padding: "6px 10px", background: "white",
          border: "1px solid #6366f1", borderRadius: 8,
          boxShadow: "0 0 0 2px rgba(99,102,241,.15)",
        }}>
          <span style={{
            width: 26, height: 26, borderRadius: 6,
            background: "#6366f1", color: "white",
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            fontSize: 13,
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          </span>
          <input
            ref={inputRef}
            value={draft}
            onChange={e => setDraft(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") commit(); if (e.key === "Escape" && brandName) { setDraft(brandName); setEditing(false); } }}
            onBlur={() => { if (draft.trim()) commit(); else if (brandName) { setDraft(brandName); setEditing(false); } }}
            placeholder="Enter brand name..."
            style={{
              flex: 1, border: "none", outline: "none",
              fontSize: 13, fontWeight: 500, fontFamily: "inherit",
              background: "transparent", color: "#0c0a09",
              padding: "4px 0",
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: "8px 12px 0", borderBottom: "1px solid var(--border)", paddingBottom: 12 }}>
      <button
        onClick={() => { setDraft(brandName); setEditing(true); }}
        style={{
          width: "100%", display: "flex", alignItems: "center", gap: 10,
          padding: "8px 10px", background: "white",
          border: "1px solid var(--border)", borderRadius: 8,
          cursor: "pointer", fontFamily: "inherit", textAlign: "left",
          transition: "border-color .15s",
        }}
      >
        <span style={{
          width: 26, height: 26, borderRadius: 6,
          background: "#6366f1", color: "white",
          display: "inline-flex", alignItems: "center", justifyContent: "center",
          fontSize: 11, fontWeight: 600, flexShrink: 0,
        }}>{initials}</span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontSize: 13, fontWeight: 500, color: "#0c0a09",
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
          }}>
            {brandName}
          </div>
          <div style={{ fontSize: 11, color: "#78716c" }}>Monitoring</div>
        </span>
        <span style={{ color: "#a8a29e", fontSize: 12 }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </span>
      </button>
    </div>
  );
};
