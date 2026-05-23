"use client";
import React, { useState, useRef, useEffect } from "react";
import { ICON } from "./icons";
import { Pill, StatusPill, Card, Button, Avatar } from "./primitives";
import { ALERTS as INITIAL_ALERTS, type Alert } from "@/lib/data";

const ASSIGN_OPTIONS = [
  { id: "payments", name: "Payments Ops", color: "#7c3aed" },
  { id: "eng", name: "Engineering", color: "#0d9488" },
  { id: "cs", name: "Customer Success", color: "#f59e0b" },
  { id: "legal", name: "Legal", color: "#525252" },
  { id: "clinical", name: "Clinical Ops", color: "#16a34a" },
];

export const AlertsPage = ({ brandName, onOpenTheme }: { brandName: string; onOpenTheme: (id: string) => void }) => {
  const [alerts, setAlerts] = useState<Alert[]>(INITIAL_ALERTS);
  const [filter, setFilter] = useState("active");

  const scoped = alerts;
  let visible = scoped;
  if (filter === "active") visible = scoped.filter(a => a.status !== "resolved" && a.status !== "dismissed");
  if (filter === "critical") visible = scoped.filter(a => a.severity === "critical");
  if (filter === "assigned") visible = scoped.filter(a => a.status === "assigned" || a.status === "investigating");
  if (filter === "resolved") visible = scoped.filter(a => a.status === "resolved" || a.status === "dismissed");

  const updateAlert = (id: string, patch: Partial<Alert>) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, ...patch } : a));
  };

  const counts = {
    active: scoped.filter(a => a.status !== "resolved" && a.status !== "dismissed").length,
    critical: scoped.filter(a => a.severity === "critical").length,
    assigned: scoped.filter(a => a.status === "assigned" || a.status === "investigating").length,
    resolved: scoped.filter(a => a.status === "resolved" || a.status === "dismissed").length,
  };

  return (
    <div style={{ padding: "24px 32px 80px", maxWidth: 1480, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600, margin: "0 0 4px", letterSpacing: -0.3 }}>Alerts</h1>
          <div style={{ fontSize: 13, color: "#78716c" }}>Early-warning signals from your complaint stream. Triage and route.</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Button variant="secondary" icon={ICON.settings}>Alert rules</Button>
          <Button variant="primary" icon={ICON.plus}>New rule</Button>
        </div>
      </div>

      <div style={{ display: "flex", gap: 0, borderBottom: "1px solid var(--border)", marginBottom: 16 }}>
        {([
          { id: "active", label: "Active", count: counts.active, dot: "" },
          { id: "critical", label: "Critical", count: counts.critical, dot: "#dc2626" },
          { id: "assigned", label: "Being worked", count: counts.assigned, dot: "" },
          { id: "resolved", label: "Resolved", count: counts.resolved, dot: "" },
        ] as const).map(t => (
          <button key={t.id} onClick={() => setFilter(t.id)} style={{
            padding: "10px 14px", fontSize: 13, fontWeight: filter === t.id ? 600 : 500,
            color: filter === t.id ? "#0c0a09" : "#78716c", background: "transparent", border: "none",
            fontFamily: "inherit", cursor: "pointer",
            borderBottom: filter === t.id ? "2px solid var(--brand)" : "2px solid transparent",
            marginBottom: -1, display: "flex", alignItems: "center", gap: 7,
          }}>
            {t.dot && <span style={{ width: 6, height: 6, borderRadius: 99, background: t.dot }} />}
            {t.label}
            <span style={{ fontSize: 11, color: filter === t.id ? "#0c0a09" : "#a8a29e", fontFamily: "var(--mono)", fontWeight: 500 }}>{t.count}</span>
          </button>
        ))}
        <div style={{ flex: 1 }} />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {visible.length === 0 && (
          <Card style={{ padding: 56, textAlign: "center" }}>
            <div style={{ fontSize: 14, color: "#0c0a09", fontWeight: 500, marginBottom: 4 }}>No alerts here</div>
            <div style={{ fontSize: 12.5, color: "#78716c" }}>You&apos;re caught up. Nice.</div>
          </Card>
        )}
        {visible.map(a => (
          <AlertRow key={a.id} alert={a}
            onOpen={() => onOpenTheme(a.theme)}
            onAssign={(who) => updateAlert(a.id, { status: "assigned", assignee: who })}
            onInvestigate={() => updateAlert(a.id, { status: "investigating", assignee: "EU" })}
            onResolve={() => updateAlert(a.id, { status: "resolved" })}
            onDismiss={() => updateAlert(a.id, { status: "dismissed" })}
          />
        ))}
      </div>
    </div>
  );
};

const AlertRow = ({ alert, onOpen, onAssign, onInvestigate, onResolve, onDismiss }: {
  alert: Alert; onOpen: () => void; onAssign: (who: string) => void;
  onInvestigate: () => void; onResolve: () => void; onDismiss: () => void;
}) => {
  const sevColor = alert.severity === "critical" ? "#dc2626" : alert.severity === "high" ? "#d97706" : alert.severity === "medium" ? "#0ea5e9" : "#78716c";
  const isResolved = alert.status === "resolved" || alert.status === "dismissed";

  return (
    <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden", opacity: isResolved ? 0.6 : 1 }}>
      <div style={{ display: "flex" }}>
        <div style={{ width: 4, background: sevColor, flexShrink: 0 }} />
        <div style={{ flex: 1, padding: "14px 18px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6, flexWrap: "wrap" }}>
            <Pill tone={alert.severity === "critical" ? "danger" : alert.severity === "high" ? "warning" : alert.severity === "medium" ? "info" : "neutral"}>
              {alert.severity.toUpperCase()}
            </Pill>
            <StatusPill status={alert.status} />
            {alert.assignee && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11.5, color: "#57534e" }}>
                <Avatar name={alert.assignee.replace(/[^A-Z]/g, "").slice(0, 2) || "?"} color="#0c0a09" size={18} />
                {alert.assignee}
              </span>
            )}
            <span style={{ marginLeft: "auto", fontSize: 11.5, color: "#a8a29e" }}>{alert.time}</span>
          </div>
          <button onClick={onOpen} style={{
            background: "transparent", border: "none", padding: 0, cursor: "pointer", textAlign: "left",
            fontFamily: "inherit", fontSize: 14.5, fontWeight: 600, color: "#0c0a09", marginBottom: 6, letterSpacing: -0.1,
          }}>{alert.title}</button>
          <div style={{ fontSize: 12.5, color: "#57534e", lineHeight: 1.5, marginBottom: 12 }}>{alert.body}</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <Button size="sm" variant="secondary" onClick={onOpen} icon={ICON.arrowRight}>Open theme</Button>
            {!isResolved && alert.status !== "investigating" && <Button size="sm" variant="ghost" onClick={onInvestigate}>Take it</Button>}
            {!isResolved && alert.status !== "assigned" && <AssignMenu onAssign={onAssign} />}
            {!isResolved && (
              <>
                <Button size="sm" variant="ghost" onClick={onResolve} icon={ICON.check}>Resolve</Button>
                <Button size="sm" variant="ghost" onClick={onDismiss}>Dismiss</Button>
              </>
            )}
            {isResolved && <Pill tone="success">{alert.status === "resolved" ? "Marked resolved" : "Dismissed"}</Pill>}
          </div>
        </div>
      </div>
    </div>
  );
};

const AssignMenu = ({ onAssign }: { onAssign: (name: string) => void }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <Button size="sm" variant="ghost" onClick={() => setOpen(o => !o)}>Assign team</Button>
      {open && (
        <div style={{
          position: "absolute", top: "100%", left: 0, marginTop: 4, zIndex: 20,
          background: "white", border: "1px solid var(--border)", borderRadius: 8, padding: 4, minWidth: 200,
          boxShadow: "0 8px 24px rgba(0,0,0,.08)",
        }}>
          {ASSIGN_OPTIONS.map(opt => (
            <button key={opt.id} onClick={() => { onAssign(opt.name); setOpen(false); }} style={{
              width: "100%", display: "flex", alignItems: "center", gap: 8,
              padding: "7px 10px", background: "transparent", border: "none", borderRadius: 6,
              fontFamily: "inherit", fontSize: 12.5, cursor: "pointer", textAlign: "left", color: "#1c1917",
            }}>
              <span style={{
                width: 18, height: 18, borderRadius: 4, background: `${opt.color}1a`, color: opt.color,
                display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 600,
              }}>{opt.name[0]}</span>
              {opt.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
