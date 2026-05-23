"use client";
import React, { useState, useEffect, useCallback } from "react";

interface ActionRow {
  action_id: string;
  alert_id: string;
  action_type: "slack" | "linear" | "statuspage";
  target: string;
  payload: string;
  external_id: string;
  status: "sent" | "skipped" | "error";
  sent_at: string;
}

const TYPE_STYLES: Record<string, { color: string; bg: string; label: string }> = {
  slack: { color: "#e01e5a", bg: "rgba(224,30,90,.1)", label: "Slack" },
  linear: { color: "#5e6ad2", bg: "rgba(94,106,210,.1)", label: "Linear" },
  statuspage: { color: "#3ddc84", bg: "rgba(61,220,132,.1)", label: "Statuspage" },
};

const STATUS_STYLES: Record<string, { color: string; bg: string }> = {
  sent: { color: "#16a34a", bg: "rgba(22,163,74,.1)" },
  skipped: { color: "#ca8a04", bg: "rgba(202,138,4,.1)" },
  error: { color: "#dc2626", bg: "rgba(220,38,38,.1)" },
};

function externalLink(row: ActionRow): string | null {
  if (!row.external_id) return null;
  if (row.action_type === "linear" && row.external_id.includes("-")) return null;
  if (row.action_type === "linear") return `https://linear.app/issue/${row.external_id}`;
  if (row.action_type === "statuspage") return `https://manage.statuspage.io/incidents/${row.external_id}`;
  return null;
}

function parsePayload(payload: string): Record<string, string> {
  try { return JSON.parse(payload) as Record<string, string>; }
  catch { return {}; }
}

export default function ActionsPage() {
  const [actions, setActions] = useState<ActionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadActions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/actions");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { actions: ActionRow[] };
      setActions(data.actions);
      setError(null);
    } catch (err) {
      setError(`${err}`);
      setActions(loadFromLocalStorage());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadActions(); }, [loadActions]);

  return (
    <div style={{ padding: "32px 40px", maxWidth: 1200 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: "var(--ink)", margin: 0 }}>Action Log</h1>
          <p style={{ fontSize: 14, color: "var(--muted)", margin: "4px 0 0" }}>
            Outbound actions sent by the pipeline — Slack, Linear, Statuspage
          </p>
        </div>
        <button
          onClick={loadActions}
          style={{
            padding: "8px 16px", borderRadius: 8,
            border: "1px solid var(--line)", background: "var(--surface-2)",
            color: "var(--ink)", fontSize: 13, fontWeight: 600, cursor: "pointer",
          }}
        >
          Refresh
        </button>
      </div>

      {error && (
        <div style={{
          padding: "12px 16px", borderRadius: 10, marginBottom: 16,
          background: "rgba(220,38,38,.06)", border: "1px solid rgba(220,38,38,.15)",
          color: "#dc2626", fontSize: 13,
        }}>
          ClickHouse unavailable — showing cached data. {error}
        </div>
      )}

      <div style={{
        background: "var(--surface-2)", borderRadius: 14,
        border: "1px solid var(--line)", overflow: "hidden",
      }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--line)" }}>
              {["Timestamp", "Alert ID", "Type", "Target", "Status", "External ID", "Details"].map((h) => (
                <th key={h} style={{
                  padding: "10px 14px", textAlign: "left", fontSize: 11,
                  fontWeight: 600, color: "var(--muted)", textTransform: "uppercase",
                  letterSpacing: 0.5,
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ padding: 40, textAlign: "center", color: "var(--muted)" }}>Loading...</td></tr>
            ) : actions.length === 0 ? (
              <tr><td colSpan={7} style={{ padding: 40, textAlign: "center", color: "var(--muted)" }}>No actions recorded yet. Run a pipeline to generate actions.</td></tr>
            ) : (
              actions.map((row) => {
                const typeStyle = TYPE_STYLES[row.action_type] ?? { color: "#888", bg: "rgba(136,136,136,.1)", label: row.action_type };
                const statusStyle = STATUS_STYLES[row.status] ?? { color: "#888", bg: "rgba(136,136,136,.1)" };
                const link = externalLink(row);
                const details = parsePayload(row.payload);

                return (
                  <tr key={row.action_id} style={{ borderBottom: "1px solid var(--line)" }}>
                    <td style={{ padding: "10px 14px", color: "var(--ink)", fontFamily: "var(--mono)", fontSize: 12 }}>
                      {row.sent_at}
                    </td>
                    <td style={{ padding: "10px 14px", fontFamily: "var(--mono)", fontSize: 11, color: "var(--muted)" }}>
                      {row.alert_id.slice(0, 8)}...
                    </td>
                    <td style={{ padding: "10px 14px" }}>
                      <span style={{
                        display: "inline-block", padding: "2px 8px", borderRadius: 6,
                        background: typeStyle.bg, color: typeStyle.color,
                        fontSize: 12, fontWeight: 600,
                      }}>{typeStyle.label}</span>
                    </td>
                    <td style={{ padding: "10px 14px", color: "var(--ink)", fontSize: 12 }}>{row.target}</td>
                    <td style={{ padding: "10px 14px" }}>
                      <span style={{
                        display: "inline-block", padding: "2px 8px", borderRadius: 6,
                        background: statusStyle.bg, color: statusStyle.color,
                        fontSize: 12, fontWeight: 600,
                      }}>{row.status}</span>
                    </td>
                    <td style={{ padding: "10px 14px", fontFamily: "var(--mono)", fontSize: 11 }}>
                      {link ? (
                        <a href={link} target="_blank" rel="noopener noreferrer" style={{ color: "#6366f1", textDecoration: "none" }}>
                          {row.external_id.slice(0, 20)}{row.external_id.length > 20 ? "..." : ""}
                        </a>
                      ) : (
                        <span style={{ color: "var(--muted)" }}>{row.external_id || "—"}</span>
                      )}
                    </td>
                    <td style={{ padding: "10px 14px", fontSize: 11, color: "var(--muted)" }}>
                      {Object.entries(details).slice(0, 3).map(([k, v]) => (
                        <span key={k} style={{ marginRight: 8 }}>{k}: {String(v).slice(0, 30)}</span>
                      ))}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function loadFromLocalStorage(): ActionRow[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem("voxalert_actions");
    return stored ? (JSON.parse(stored) as ActionRow[]) : [];
  } catch { return []; }
}
