"use client";
import React from "react";
import { usePathname } from "next/navigation";
import { ICON } from "./icons";
import { Button, Avatar, KbdHint } from "./primitives";

export const Topbar = ({ brandName }: { brandName: string }) => {
  const pathname = usePathname();
  const titles: Record<string, string> = {
    "/app": "Overview",
    "/app/themes": "Themes",
    "/app/alerts": "Alerts",
    "/app/integrations": "Integrations",
    "/app/reports": "Reports",
    "/app/settings": "Settings",
  };
  const title = titles[pathname] || "Overview";

  return (
    <header style={{
      height: 56, flexShrink: 0,
      borderBottom: "1px solid var(--border)",
      background: "rgba(255,255,255,.7)",
      backdropFilter: "blur(10px)",
      WebkitBackdropFilter: "blur(10px)",
      display: "flex", alignItems: "center",
      padding: "0 24px", gap: 16,
      position: "sticky", top: 0, zIndex: 20,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#78716c" }}>
        <span>{brandName || "VoxAlert"}</span>
        <span style={{ color: "#d6d3d1" }}>/</span>
        <span style={{ color: "#0c0a09", fontWeight: 500 }}>{title}</span>
      </div>
      <div style={{ flex: 1 }} />
      <div style={{
        display: "flex", alignItems: "center", gap: 8,
        padding: "6px 10px", width: 280,
        background: "white", border: "1px solid var(--border)", borderRadius: 7,
      }}>
        <span style={{ color: "#a8a29e" }}>{ICON.search}</span>
        <input
          placeholder="Search complaints, themes, customers..."
          style={{
            flex: 1, border: "none", outline: "none",
            fontFamily: "inherit", fontSize: 13,
            background: "transparent", color: "#0c0a09",
          }}
        />
        <KbdHint>⌘K</KbdHint>
      </div>
      <Button icon={ICON.calendar} variant="secondary">Last 7 days</Button>
      <button style={{
        width: 32, height: 32, display: "inline-flex",
        alignItems: "center", justifyContent: "center",
        background: "white", border: "1px solid var(--border)",
        borderRadius: 7, cursor: "pointer", color: "#44403c",
        position: "relative",
      }}>
        {ICON.bell}
        <span style={{
          position: "absolute", top: 6, right: 6,
          width: 7, height: 7, borderRadius: 99,
          background: "#dc2626", border: "1.5px solid white",
        }} />
      </button>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Avatar name="EU" color="#0c0a09" size={28} />
      </div>
    </header>
  );
};
