"use client";
import React from "react";
import type { WorkflowNode, NodeStatus } from "@/lib/workflow/types";

const NODE_ICONS: Record<string, React.ReactNode> = {
  brand: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a4 4 0 0 0-8 0v2"/></svg>,
  ai: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v4m0 10v4M3 12h4m10 0h4M5.6 5.6l2.8 2.8m7.2 7.2 2.8 2.8M5.6 18.4l2.8-2.8m7.2-7.2 2.8-2.8"/></svg>,
  reddit: <span style={{ fontSize: 13, fontWeight: 700, fontFamily: "var(--mono)", color: "#ff4500" }}>Rd</span>,
  twitter: <span style={{ fontSize: 14, fontWeight: 800, fontFamily: "var(--mono)" }}>𝕏</span>,
  bbb: <span style={{ fontSize: 11, fontWeight: 700, fontFamily: "var(--mono)", color: "#0060af" }}>BBB</span>,
  google: <span style={{ fontSize: 13, fontWeight: 700, fontFamily: "var(--mono)", color: "#4285f4" }}>G</span>,
  appstore: <span style={{ fontSize: 13, fontWeight: 700, fontFamily: "var(--mono)", color: "#007aff" }}>AS</span>,
  store: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h16M4 20V10M20 20V10M2 10l10-7 10 7M9 14h6v6H9z"/></svg>,
  slack: <span style={{ fontSize: 13, fontWeight: 700, fontFamily: "var(--mono)", color: "#e01e5a" }}>#S</span>,
  linear: <span style={{ fontSize: 13, fontWeight: 700, fontFamily: "var(--mono)", color: "#5e6ad2" }}>Li</span>,
  statuspage: <span style={{ fontSize: 11, fontWeight: 700, fontFamily: "var(--mono)", color: "#3ddc84" }}>SP</span>,
  shield: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  database: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>,
};

const STATUS_STYLES: Record<NodeStatus, { bg: string; border: string; glow: string }> = {
  idle: { bg: "#1e1e1e", border: "#333", glow: "none" },
  running: { bg: "#1a1a2e", border: "#6366f1", glow: "0 0 20px rgba(99,102,241,.35)" },
  complete: { bg: "#0f1f0f", border: "#16a34a", glow: "0 0 16px rgba(22,163,74,.25)" },
  error: { bg: "#1f0f0f", border: "#dc2626", glow: "0 0 16px rgba(220,38,38,.25)" },
};

const STATUS_ICON: Record<NodeStatus, React.ReactNode> = {
  idle: <div style={{ width: 8, height: 8, borderRadius: 99, background: "#555" }} />,
  running: (
    <div style={{ width: 16, height: 16 }}>
      <svg width="16" height="16" viewBox="0 0 24 24" style={{ animation: "spin 1s linear infinite" }}>
        <circle cx="12" cy="12" r="10" stroke="#6366f1" strokeWidth="3" fill="none" strokeDasharray="31.4 31.4" strokeLinecap="round" />
      </svg>
    </div>
  ),
  complete: (
    <div style={{ width: 16, height: 16, borderRadius: 99, background: "#16a34a", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l4 4L19 7"/></svg>
    </div>
  ),
  error: (
    <div style={{ width: 16, height: 16, borderRadius: 99, background: "#dc2626", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
    </div>
  ),
};

export function WorkflowNodeCard({ node }: { node: WorkflowNode }) {
  const style = STATUS_STYLES[node.status];

  return (
    <div style={{
      background: style.bg,
      border: `1.5px solid ${style.border}`,
      borderRadius: 14,
      padding: "14px 18px",
      minWidth: 170,
      boxShadow: style.glow,
      transition: "all .4s ease",
      display: "flex",
      flexDirection: "column",
      gap: 10,
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{
          width: 34, height: 34, borderRadius: 10,
          background: node.status === "running" ? "rgba(99,102,241,.15)" : "rgba(255,255,255,.06)",
          display: "flex", alignItems: "center", justifyContent: "center",
          color: node.status === "running" ? "#818cf8" : node.status === "complete" ? "#4ade80" : "#999",
          transition: "all .3s",
        }}>
          {NODE_ICONS[node.icon] || NODE_ICONS.ai}
        </div>
        {STATUS_ICON[node.status]}
      </div>
      <div>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: "#e5e5e5", letterSpacing: -0.2 }}>{node.label}</div>
        {node.meta && Object.keys(node.meta).length > 0 && (
          <div style={{ fontSize: 11, color: "#777", marginTop: 4, lineHeight: 1.4 }}>
            {Object.entries(node.meta).map(([k, v]) => (
              <div key={k}><span style={{ color: "#888" }}>{k}:</span> {v}</div>
            ))}
          </div>
        )}
        {node.status === "error" && node.error && (
          <div style={{ fontSize: 11, color: "#f87171", marginTop: 4 }}>{node.error.slice(0, 80)}</div>
        )}
      </div>
    </div>
  );
}
