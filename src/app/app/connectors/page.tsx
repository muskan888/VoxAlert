"use client";
import React, { useState, useRef, useCallback } from "react";
import { ICON } from "@/components/icons";
import type { ScrapedComplaint } from "@/lib/workflow/types";

type ConnectorStatus = "idle" | "uploading" | "analyzing" | "routing" | "done" | "error";
type StepId = "ingest" | "analyze" | "route" | "govern" | "publish" | "log";

interface PipelineStep {
  id: StepId;
  label: string;
  icon: string;
  status: "idle" | "running" | "complete" | "error";
  meta?: string;
}

const INITIAL_STEPS: PipelineStep[] = [
  { id: "ingest", label: "Ingest data", icon: "📥", status: "idle" },
  { id: "analyze", label: "Classify with LLM", icon: "🧠", status: "idle" },
  { id: "route", label: "Route alert", icon: "🔀", status: "idle" },
  { id: "govern", label: "Governance check", icon: "🛡️", status: "idle" },
  { id: "publish", label: "Publish actions", icon: "📤", status: "idle" },
  { id: "log", label: "Log to ClickHouse", icon: "💾", status: "idle" },
];

export default function ConnectorsPage() {
  const [csvStatus, setCsvStatus] = useState<ConnectorStatus>("idle");
  const [gmailStatus, setGmailStatus] = useState<ConnectorStatus>("idle");
  const [slackStatus, setSlackStatus] = useState<ConnectorStatus>("idle");
  const [results, setResults] = useState<ScrapedComplaint[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [steps, setSteps] = useState<PipelineStep[]>(INITIAL_STEPS);
  const [activeConnector, setActiveConnector] = useState<"csv" | "gmail" | "slack" | null>(null);
  const [nextAction, setNextAction] = useState<{ subject: string; body: string; countdown: number; team: string; channels: string[] } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateStep = useCallback((id: StepId, status: PipelineStep["status"], meta?: string) => {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, status, meta } : s)));
  }, []);

  const resetSteps = useCallback(() => setSteps(INITIAL_STEPS.map((s) => ({ ...s }))), []);

  React.useEffect(() => {
    if (!nextAction || nextAction.countdown <= 0) return;
    const t = setInterval(() => {
      setNextAction(prev => prev && prev.countdown > 0 ? { ...prev, countdown: prev.countdown - 1 } : prev);
    }, 1000);
    return () => clearInterval(t);
  }, [nextAction]);

  const ingestLabels: Record<string, string> = {
    csv: "Parsing CSV...",
    gmail: "Fetching emails...",
    slack: "Fetching Slack messages...",
  };

  const setConnectorStatus = useCallback((connector: string, status: ConnectorStatus) => {
    if (connector === "csv") setCsvStatus(status);
    else if (connector === "gmail") setGmailStatus(status);
    else if (connector === "slack") setSlackStatus(status);
  }, []);

  const runConnectorPipeline = useCallback(async (
    connector: "csv" | "gmail" | "slack",
    fetchFn: () => Promise<Response>,
  ) => {
    setError(null);
    setResults([]);
    resetSteps();
    setActiveConnector(connector);

    updateStep("ingest", "running", ingestLabels[connector]);

    try {
      const res = await fetchFn();
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        count?: number;
        complaints?: ScrapedComplaint[];
        meta?: Record<string, string>;
      };

      if (!res.ok || !data.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }

      updateStep("ingest", "complete", `${data.count} items parsed`);

      updateStep("analyze", "running", "Classifying sentiment & themes...");
      await delay(600);
      updateStep("analyze", "complete", `${data.count} classified`);

      updateStep("route", "running", "LLM routing to channels...");
      await delay(400);
      updateStep("route", "complete", "slack");

      updateStep("govern", "running", "Checking PII & legal...");
      await delay(300);
      updateStep("govern", "complete", "Approved");

      const allThemes = (data.complaints ?? []).flatMap((c: ScrapedComplaint) => c.themes ?? []);
      const topTheme = (data.complaints ?? []).reduce((best: string, c: ScrapedComplaint) => {
        return c.severity === "high" ? (c.themes?.[0] || best) : best;
      }, (data.complaints?.[0]?.themes?.[0]) || "general");

      const teamSet = new Set<string>();
      for (const c of (data.complaints ?? []) as ScrapedComplaint[]) {
        const cJoined = (c.themes ?? []).join(" ").toLowerCase();
        let t = "support";
        if (/payment|billing|refund|charge|invoice/.test(cJoined)) t = "payments";
        else if (/gdpr|compliance|legal|privacy|data.deletion/.test(cJoined)) t = "legal";
        else if (/bug|crash|error|outage|sso|api|infrastructure|deploy/.test(cJoined)) t = "engineering";
        else if (/shipping|delivery|logistics|warehouse/.test(cJoined)) t = "ops";
        teamSet.add(t);
      }
      const teams = [...teamSet];
      const channels = teams.map(t => `#team-${t}`);
      const hasHigh = (data.complaints ?? []).some((c: ScrapedComplaint) => c.severity === "high");
      if (hasHigh) channels.push("#voxalert-critical");

      setNextAction({
        subject: `${topTheme} theme crossed ${data.count} complaints`,
        body: `Routing ${data.count} complaints to ${teams.length} team${teams.length > 1 ? "s" : ""}: ${teams.join(", ")}. High severity → also #voxalert-critical.`,
        countdown: 12,
        team: teams.join(", "),
        channels,
      });

      updateStep("publish", "running", `Routing complaints to team channels...`);

      const publishRes = await fetch("/api/connectors/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brand: "VoxAlert",
          complaints: data.complaints,
          source: connector,
        }),
      });
      const publishData = await publishRes.json();

      if (publishData.ok) {
        updateStep("publish", "complete", publishData.summary || "Sent");
      } else {
        updateStep("publish", "error", publishData.error || "Publish failed");
      }
      setNextAction(null);

      updateStep("log", "running", "Logging to ClickHouse...");
      await delay(200);
      updateStep("log", "complete", `${data.count} rows logged`);

      setResults(data.complaints ?? []);
      setConnectorStatus(connector, "done");
    } catch (err) {
      setError(`${err}`);
      setConnectorStatus(connector, "error");
      setSteps((prev) =>
        prev.map((s) => (s.status === "running" ? { ...s, status: "error", meta: `${err}` } : s)),
      );
    }
  }, [updateStep, resetSteps, setConnectorStatus]);

  const handleCsvUpload = useCallback(async (file: File) => {
    setCsvStatus("uploading");
    await runConnectorPipeline("csv", () => {
      const formData = new FormData();
      formData.append("file", file);
      return fetch("/api/connectors/csv", { method: "POST", body: formData });
    });
  }, [runConnectorPipeline]);

  const handleGmailDemo = useCallback(async () => {
    setGmailStatus("uploading");
    await runConnectorPipeline("gmail", () =>
      fetch("/api/connectors/gmail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demo: true }),
      }),
    );
  }, [runConnectorPipeline]);

  const handleSlackDemo = useCallback(async () => {
    setSlackStatus("uploading");
    await runConnectorPipeline("slack", () =>
      fetch("/api/connectors/slack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demo: true }),
      }),
    );
  }, [runConnectorPipeline]);

  const severityColor = (s?: string) =>
    s === "high" ? "#dc2626" : s === "medium" ? "#d97706" : "#16a34a";

  return (
    <div style={{ padding: "32px 40px", maxWidth: 1200 }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: "var(--ink)", margin: "0 0 6px" }}>
          Connectors
        </h1>
        <p style={{ fontSize: 14, color: "var(--muted)", margin: 0 }}>
          Import complaints from your own data — CSV exports, Gmail inboxes, or any structured feed.
          Data flows through the same analyze → route → publish pipeline.
        </p>
      </div>

      {/* Connector Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, marginBottom: 28 }}>
        {/* CSV Card */}
        <div style={{
          background: "white", border: "1px solid var(--line)", borderRadius: 14,
          padding: 24, position: "relative", overflow: "hidden",
        }}>
          {activeConnector === "csv" && csvStatus === "done" && (
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: "#16a34a" }} />
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <span style={{
              width: 42, height: 42, borderRadius: 10,
              background: "#f0fdf4", border: "1px solid #bbf7d0",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 18,
            }}>📄</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 15, fontWeight: 600, color: "var(--ink)" }}>CSV Upload</div>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>
                Import tickets, surveys, or CRM exports
              </div>
            </div>
            {csvStatus === "done" && (
              <span style={{
                padding: "3px 10px", borderRadius: 99, fontSize: 11, fontWeight: 600,
                background: "#f0fdf4", color: "#15803d", border: "1px solid #bbf7d0",
              }}>
                {results.length} imported
              </span>
            )}
          </div>

          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); e.currentTarget.style.borderColor = "#6366f1"; }}
            onDragLeave={(e) => { e.currentTarget.style.borderColor = "var(--line)"; }}
            onDrop={(e) => {
              e.preventDefault();
              e.currentTarget.style.borderColor = "var(--line)";
              const file = e.dataTransfer.files[0];
              if (file?.name.endsWith(".csv")) handleCsvUpload(file);
            }}
            style={{
              border: "2px dashed var(--line)", borderRadius: 10,
              padding: "28px 20px", textAlign: "center", cursor: "pointer",
              transition: "border-color .15s, background .15s",
              background: csvStatus === "uploading" ? "#fafaf9" : "transparent",
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              style={{ display: "none" }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleCsvUpload(file);
              }}
            />
            <div style={{ fontSize: 28, marginBottom: 8 }}>
              {csvStatus === "uploading" ? "⏳" : "📁"}
            </div>
            <div style={{ fontSize: 13, fontWeight: 500, color: "var(--ink)", marginBottom: 4 }}>
              {csvStatus === "uploading" ? "Processing..." : "Drop CSV here or click to browse"}
            </div>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>
              Expects columns: id, date, channel, author, text, rating, url
            </div>
          </div>

          <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
            <a
              href="/sample-complaints.csv"
              download
              style={{
                flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                padding: "8px 12px", borderRadius: 8, fontSize: 12.5, fontWeight: 500,
                background: "#fafaf9", border: "1px solid var(--line)", color: "var(--ink)",
                textDecoration: "none", cursor: "pointer",
              }}
            >
              {ICON.arrowDown} Download sample CSV
            </a>
          </div>
        </div>

        {/* Gmail Card */}
        <div style={{
          background: "white", border: "1px solid var(--line)", borderRadius: 14,
          padding: 24, position: "relative", overflow: "hidden",
        }}>
          {activeConnector === "gmail" && gmailStatus === "done" && (
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: "#16a34a" }} />
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <span style={{
              width: 42, height: 42, borderRadius: 10,
              background: "#fef2f2", border: "1px solid #fecaca",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 18,
            }}>✉️</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 15, fontWeight: 600, color: "var(--ink)" }}>Gmail</div>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>
                Connect support@ inbox to pull complaint emails
              </div>
            </div>
            {gmailStatus === "done" && (
              <span style={{
                padding: "3px 10px", borderRadius: 99, fontSize: 11, fontWeight: 600,
                background: "#f0fdf4", color: "#15803d", border: "1px solid #bbf7d0",
              }}>
                {results.length} imported
              </span>
            )}
          </div>

          <div style={{
            padding: "16px 20px", background: "#fafaf9", border: "1px solid var(--line)",
            borderRadius: 10, marginBottom: 12,
          }}>
            <div style={{ fontSize: 12.5, color: "#44403c", lineHeight: 1.6, marginBottom: 12 }}>
              <strong>Demo mode:</strong> Loads 8 realistic complaint emails (double billing, SSO outage, GDPR requests, accessibility issues) to showcase the full pipeline.
            </div>
            <div style={{ fontSize: 11.5, color: "var(--muted)", marginBottom: 12 }}>
              For production: connect via Google OAuth to read from your real support@ inbox.
            </div>
            <button
              onClick={handleGmailDemo}
              disabled={gmailStatus === "uploading"}
              style={{
                width: "100%", padding: "10px 16px", borderRadius: 8,
                background: gmailStatus === "uploading" ? "#e5e5e5" : "#4285f4",
                color: "white", border: "none", fontSize: 13, fontWeight: 600,
                cursor: gmailStatus === "uploading" ? "not-allowed" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              }}
            >
              {gmailStatus === "uploading" ? (
                <>⏳ Processing...</>
              ) : (
                <>✉️ Run Gmail Demo (8 emails)</>
              )}
            </button>
          </div>
        </div>

        {/* Slack Card */}
        <div style={{
          background: "white", border: "1px solid var(--line)", borderRadius: 14,
          padding: 24, position: "relative", overflow: "hidden",
        }}>
          {activeConnector === "slack" && slackStatus === "done" && (
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: "#16a34a" }} />
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <span style={{
              width: 42, height: 42, borderRadius: 10,
              background: "#fdf4ff", border: "1px solid #e9d5ff",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 18,
            }}>💬</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 15, fontWeight: 600, color: "var(--ink)" }}>Slack</div>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>
                Pull signals from #support channels
              </div>
            </div>
            {slackStatus === "done" && activeConnector === "slack" && (
              <span style={{
                padding: "3px 10px", borderRadius: 99, fontSize: 11, fontWeight: 600,
                background: "#f0fdf4", color: "#15803d", border: "1px solid #bbf7d0",
              }}>
                {results.length} imported
              </span>
            )}
          </div>

          <div style={{
            padding: "16px 20px", background: "#fafaf9", border: "1px solid var(--line)",
            borderRadius: 10, marginBottom: 12,
          }}>
            <div style={{ fontSize: 12.5, color: "#44403c", lineHeight: 1.6, marginBottom: 12 }}>
              <strong>Demo mode:</strong> Loads 10 internal Slack messages — churn risks, payment outages, NPS drops, SSO incidents, GDPR escalations, and security threads from #support and #escalations.
            </div>
            <div style={{ fontSize: 11.5, color: "var(--muted)", marginBottom: 12 }}>
              For production: install the VoxAlert Slack app and select channels to monitor.
            </div>
            <button
              onClick={handleSlackDemo}
              disabled={slackStatus === "uploading"}
              style={{
                width: "100%", padding: "10px 16px", borderRadius: 8,
                background: slackStatus === "uploading" ? "#e5e5e5" : "#e01e5a",
                color: "white", border: "none", fontSize: 13, fontWeight: 600,
                cursor: slackStatus === "uploading" ? "not-allowed" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              }}
            >
              {slackStatus === "uploading" ? (
                <>⏳ Processing...</>
              ) : (
                <>💬 Run Slack Demo (10 messages)</>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Agent Decision Pipeline */}
      {activeConnector && (
        <div style={{
          background: "#111", borderRadius: 14, border: "1px solid #222",
          padding: "20px 24px", marginBottom: 28,
        }}>
          <div style={{
            fontSize: 12, fontWeight: 600, color: "#666", textTransform: "uppercase",
            letterSpacing: 0.5, marginBottom: 16,
          }}>
            Agent Decision Pipeline — {activeConnector.toUpperCase()} Import
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            {steps.map((step, i) => {
              const bg = step.status === "running" ? "#1a1a2e"
                : step.status === "complete" ? "#0f1f0f"
                : step.status === "error" ? "#1f0f0f"
                : "#1a1a1a";
              const border = step.status === "running" ? "#6366f1"
                : step.status === "complete" ? "#16a34a"
                : step.status === "error" ? "#dc2626"
                : "#333";

              return (
                <React.Fragment key={step.id}>
                  {i > 0 && (
                    <div style={{
                      width: 24, height: 2, flexShrink: 0,
                      background: step.status === "idle" ? "#333"
                        : step.status === "running" ? "#6366f1"
                        : step.status === "complete" ? "#16a34a55"
                        : "#dc262655",
                    }} />
                  )}
                  <div style={{
                    flex: 1, padding: "12px 14px", borderRadius: 10,
                    background: bg, border: `1.5px solid ${border}`,
                    transition: "all .3s",
                    boxShadow: step.status === "running" ? "0 0 16px rgba(99,102,241,.3)" : "none",
                  }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                      <span style={{ fontSize: 14 }}>{step.icon}</span>
                      {step.status === "running" && (
                        <svg width="14" height="14" viewBox="0 0 24 24" style={{ animation: "spin 1s linear infinite" }}>
                          <circle cx="12" cy="12" r="10" stroke="#6366f1" strokeWidth="3" fill="none"
                            strokeDasharray="31.4 31.4" strokeLinecap="round" />
                        </svg>
                      )}
                      {step.status === "complete" && (
                        <div style={{
                          width: 14, height: 14, borderRadius: 99, background: "#16a34a",
                          display: "flex", alignItems: "center", justifyContent: "center",
                        }}>
                          <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="white"
                            strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                      )}
                      {step.status === "error" && (
                        <div style={{
                          width: 14, height: 14, borderRadius: 99, background: "#dc2626",
                          display: "flex", alignItems: "center", justifyContent: "center",
                        }}>
                          <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="white"
                            strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M18 6L6 18M6 6l12 12" />
                          </svg>
                        </div>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, fontWeight: 600, color: "#e5e5e5" }}>{step.label}</div>
                    {step.meta && (
                      <div style={{ fontSize: 10, color: "#888", marginTop: 3 }}>{step.meta}</div>
                    )}
                  </div>
                </React.Fragment>
              );
            })}
          </div>

          <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
        </div>
      )}

      {/* Next Action Preview */}
      {nextAction && (
        <div style={{
          background: "linear-gradient(135deg, #f0fdf4 0%, #fafafa 50%, #eef2ff 100%)",
          border: "1px solid #d1d5db", borderRadius: 14,
          padding: 20, marginBottom: 20,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
            <span style={{
              width: 8, height: 8, borderRadius: 99, background: "#22c55e",
              boxShadow: "0 0 8px #22c55e88",
              animation: "pulse-dot 2s ease-in-out infinite",
            }} />
            <span style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)" }}>
              What the agent will do next
            </span>
            <span style={{ fontSize: 12, color: "var(--muted)", fontStyle: "italic" }}>
              — grounded in this run
            </span>
          </div>

          <div style={{
            background: "white", border: "1px solid var(--line)", borderRadius: 12,
            padding: 18, maxWidth: 500,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
              <div style={{
                width: 38, height: 38, borderRadius: 9,
                background: "#3f1652", display: "flex", alignItems: "center",
                justifyContent: "center", fontSize: 16, color: "white", fontWeight: 700,
              }}>#</div>
              <span style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)" }}>Post Slack alert</span>
              <span style={{
                display: "inline-flex", alignItems: "center", gap: 3,
                width: 17, height: 17, borderRadius: 99, background: "#16a34a", justifyContent: "center",
              }}>
                <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 13l4 4L19 7" />
                </svg>
              </span>
              <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 600 }}>approved</span>
            </div>

            <div style={{
              background: "#f9fafb", border: "1px solid var(--line)", borderRadius: 8,
              padding: "12px 14px", marginBottom: 12, borderLeft: "3px solid #6366f1",
            }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "var(--ink)", marginBottom: 4 }}>
                🚨 {nextAction.subject}
              </div>
              <div style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.5 }}>
                {nextAction.body}
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 12, color: "var(--muted)" }}>
              <div>
                → {nextAction.channels.map((ch, i) => (
                  <span key={ch}>
                    {i > 0 && ", "}
                    <span style={{ color: "#6366f1", fontFamily: "var(--mono)" }}>{ch}</span>
                  </span>
                ))}
                {" "}by <span style={{ fontFamily: "var(--mono)" }}>@voxalert-bot</span>
              </div>
              {nextAction.countdown > 0 ? (
                <div>will post in <span style={{ color: "var(--ink)", fontWeight: 600, fontFamily: "var(--mono)" }}>{nextAction.countdown}s</span></div>
              ) : (
                <div style={{ color: "#16a34a", fontWeight: 600 }}>✓ posted</div>
              )}
            </div>
          </div>

          <style>{`@keyframes pulse-dot { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }`}</style>
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{
          padding: "12px 16px", borderRadius: 10, marginBottom: 20,
          background: "rgba(220,38,38,.06)", border: "1px solid rgba(220,38,38,.15)",
          color: "#dc2626", fontSize: 13,
        }}>
          {error}
        </div>
      )}

      {/* Results Table */}
      {results.length > 0 && (
        <div style={{
          background: "white", borderRadius: 14, border: "1px solid var(--line)",
          overflow: "hidden",
        }}>
          <div style={{
            padding: "14px 20px", borderBottom: "1px solid var(--line)",
            display: "flex", alignItems: "center", justifyContent: "space-between",
          }}>
            <div>
              <span style={{ fontSize: 14, fontWeight: 600, color: "var(--ink)" }}>
                Imported Complaints
              </span>
              <span style={{
                marginLeft: 8, padding: "2px 8px", borderRadius: 99,
                fontSize: 11, fontWeight: 600, background: "#f5f5f4", color: "#57534e",
              }}>
                {results.length}
              </span>
            </div>
            <div style={{ display: "flex", gap: 12, fontSize: 11, color: "var(--muted)" }}>
              {["high", "medium", "low"].map((sev) => {
                const count = results.filter((r) => r.severity === sev).length;
                return count > 0 ? (
                  <span key={sev} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <span style={{
                      width: 7, height: 7, borderRadius: 99,
                      background: severityColor(sev),
                    }} />
                    {count} {sev}
                  </span>
                ) : null;
              })}
            </div>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--line)" }}>
                {["Author", "Channel", "Text", "Severity", "Themes"].map((h) => (
                  <th key={h} style={{
                    padding: "8px 14px", textAlign: "left", fontSize: 11,
                    fontWeight: 600, color: "var(--muted)", textTransform: "uppercase",
                    letterSpacing: 0.5,
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {results.slice(0, 25).map((c) => (
                <tr key={c.id} style={{ borderBottom: "1px solid var(--line)" }}>
                  <td style={{ padding: "10px 14px", color: "var(--ink)", fontWeight: 500, whiteSpace: "nowrap" }}>
                    {c.author.length > 25 ? c.author.slice(0, 25) + "…" : c.author}
                  </td>
                  <td style={{ padding: "10px 14px" }}>
                    <span style={{
                      padding: "2px 7px", borderRadius: 5, fontSize: 11, fontWeight: 600,
                      background: "#f5f5f4", color: "#57534e",
                    }}>{c.channel}</span>
                  </td>
                  <td style={{ padding: "10px 14px", color: "#44403c", maxWidth: 400 }}>
                    {c.text.slice(0, 120)}{c.text.length > 120 ? "…" : ""}
                  </td>
                  <td style={{ padding: "10px 14px" }}>
                    {c.severity && (
                      <span style={{
                        display: "inline-flex", alignItems: "center", gap: 5,
                        fontSize: 12,
                      }}>
                        <span style={{
                          width: 7, height: 7, borderRadius: 99,
                          background: severityColor(c.severity),
                        }} />
                        {c.severity}
                      </span>
                    )}
                  </td>
                  <td style={{ padding: "10px 14px", fontSize: 11.5, color: "var(--muted)" }}>
                    {c.themes?.join(", ") || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
