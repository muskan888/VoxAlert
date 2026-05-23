"use client";
import React, { useState, useEffect, useRef, useCallback } from "react";
import { WorkflowNodeCard } from "./workflow-node";
import { buildInitialWorkflow, SOURCES, sourceStepId, type WorkflowState, type PipelineEvent, type WorkflowNode } from "@/lib/workflow/types";
import { useWorkspace } from "@/lib/workspace-context";

const COL_WIDTH = 200;
const ROW_HEIGHT = 110;
const NODE_W = 175;
const NODE_H = 80;
const X_PAD = 40;
const Y_PAD = 20;

function buildLayout(): Record<string, { col: number; row: number }> {
  const layout: Record<string, { col: number; row: number }> = {};
  const midRow = Math.floor(SOURCES.length / 2);

  layout["input"] = { col: 0, row: midRow };
  layout["find-sources"] = { col: 1, row: midRow };

  SOURCES.forEach((src, srcIdx) => {
    layout[sourceStepId(src.key, "resolve")] = { col: 2, row: srcIdx };
    layout[sourceStepId(src.key, "fetch")]   = { col: 3, row: srcIdx };
    layout[sourceStepId(src.key, "parse")]   = { col: 4, row: srcIdx };
  });

  layout["analyze-classify"] = { col: 5, row: midRow };
  layout["analyze-score"]    = { col: 6, row: midRow };
  layout["store"]            = { col: 7, row: midRow };

  // Action pipeline columns
  layout["route"]              = { col: 8,  row: midRow };
  layout["govern"]             = { col: 9,  row: midRow };
  layout["publish-slack"]      = { col: 10, row: midRow };
  layout["log-action"]         = { col: 11, row: midRow };

  return layout;
}

const LAYOUT = buildLayout();

function getNodePos(id: string) {
  const l = LAYOUT[id] || { col: 0, row: 0 };
  return {
    x: X_PAD + l.col * COL_WIDTH,
    y: Y_PAD + l.row * ROW_HEIGHT,
  };
}

function EdgeLine({ from, to, nodes }: { from: string; to: string; nodes: WorkflowNode[] }) {
  const p1 = getNodePos(from);
  const p2 = getNodePos(to);
  const x1 = p1.x + NODE_W;
  const y1 = p1.y + NODE_H / 2;
  const x2 = p2.x;
  const y2 = p2.y + NODE_H / 2;

  const toNode = nodes.find(n => n.id === to);
  const fromNode = nodes.find(n => n.id === from);

  const isActive = fromNode?.status === "complete" && toNode?.status === "running";
  const isDone = fromNode?.status === "complete" && (toNode?.status === "complete" || toNode?.status === "error");
  const color = isActive ? "#6366f1" : isDone ? "#16a34a55" : "#333";

  const midX = (x1 + x2) / 2;

  return (
    <g>
      <path
        d={`M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`}
        fill="none"
        stroke={color}
        strokeWidth={isActive ? 2 : 1.5}
        strokeDasharray={isActive ? undefined : isDone ? undefined : "4 4"}
      />
      {isActive && (
        <circle r="3.5" fill="#818cf8">
          <animateMotion dur="1s" repeatCount="indefinite" path={`M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`} />
        </circle>
      )}
      <circle cx={x2} cy={y2} r="2.5" fill={isDone ? "#16a34a" : isActive ? "#6366f1" : "#333"} />
    </g>
  );
}

interface NextAction {
  action: string;
  channel: string;
  team: string;
  bot: string;
  approved: boolean;
  subject: string;
  body: string;
  countdown: number;
}

export function WorkflowViz({ onComplete }: { onComplete?: (complaints: unknown[]) => void }) {
  const { brandName, addComplaints } = useWorkspace();
  const [running, setRunning] = useState(false);
  const [workflow, setWorkflow] = useState<WorkflowState | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [nextAction, setNextAction] = useState<NextAction | null>(null);
  const [countdown, setCountdown] = useState(0);
  const logRef = useRef<HTMLDivElement>(null);

  const scrollLogs = useCallback(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, []);

  useEffect(scrollLogs, [logs, scrollLogs]);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setInterval(() => setCountdown(c => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [countdown]);

  const startPipeline = async () => {
    if (!brandName?.trim() || running) return;
    setRunning(true);
    setLogs([]);
    const wf = buildInitialWorkflow(brandName.trim());
    setWorkflow(wf);

    try {
      const res = await fetch(`/api/pipeline/stream?brand=${encodeURIComponent(brandName.trim())}`);
      if (!res.ok || !res.body) throw new Error("Failed to start pipeline");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const payload = line.slice(6).trim();
          if (payload === "[DONE]") continue;

          try {
            const event: PipelineEvent = JSON.parse(payload);

            if (event.message) {
              setLogs(prev => [...prev, `[${new Date(event.timestamp).toLocaleTimeString()}] ${event.message}`]);
            }

            if (event.type === "node_update" && event.nodeId) {
              setWorkflow(prev => {
                if (!prev) return prev;
                return {
                  ...prev,
                  nodes: prev.nodes.map(n =>
                    n.id === event.nodeId
                      ? { ...n, status: event.status || n.status, meta: event.meta || n.meta, error: event.status === "error" ? event.message : n.error }
                      : n
                  ),
                };
              });
            }

            if (event.type === "next_action" && event.meta) {
              const cd = parseInt(event.meta.countdown || "12", 10);
              setNextAction({
                action: event.meta.action || "slack",
                channel: event.meta.channel || "#voxalert-firehose",
                team: event.meta.team || "support",
                bot: event.meta.bot || "@voxalert-bot",
                approved: event.meta.approved === "true",
                subject: event.meta.subject || "",
                body: event.meta.body || "",
                countdown: cd,
              });
              setCountdown(cd);
            }

            if (event.type === "complete") {
              setNextAction(null);
              setCountdown(0);
            }

            if (event.type === "complete" && event.result) {
              const complaints = event.result as unknown[];
              addComplaints(complaints as import("@/lib/workflow/types").ScrapedComplaint[]);
              onComplete?.(complaints);
            }
          } catch { /* skip malformed */ }
        }
      }
    } catch (err) {
      setLogs(prev => [...prev, `[ERROR] ${err}`]);
    }

    setRunning(false);
  };

  const canvasW = X_PAD * 2 + 12 * COL_WIDTH;
  const canvasH = Y_PAD * 2 + SOURCES.length * ROW_HEIGHT;

  return (
    <div style={{ background: "#111", borderRadius: 20, border: "1px solid #222", overflow: "hidden" }}>
      {/* Toolbar */}
      <div style={{
        padding: "16px 24px", borderBottom: "1px solid #222",
        display: "flex", alignItems: "center", gap: 12,
        background: "#161616",
      }}>
        <div style={{ display: "flex", gap: 6 }}>
          <span style={{ width: 12, height: 12, borderRadius: 99, background: "#ef4444" }} />
          <span style={{ width: 12, height: 12, borderRadius: 99, background: "#eab308" }} />
          <span style={{ width: 12, height: 12, borderRadius: 99, background: "#22c55e" }} />
        </div>
        <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 10, marginLeft: 12 }}>
          {brandName && (
            <span style={{ fontSize: 14, color: "#999", fontWeight: 500 }}>
              Brand: <span style={{ color: "#e5e5e5" }}>{brandName}</span>
            </span>
          )}
          <button
            onClick={startPipeline}
            disabled={running || !brandName?.trim()}
            style={{
              padding: "10px 24px", borderRadius: 10,
              background: running ? "#333" : "#6366f1", color: "white",
              border: "none", fontSize: 14, fontWeight: 600,
              cursor: running ? "not-allowed" : "pointer",
              display: "flex", alignItems: "center", gap: 8,
              transition: "background .2s",
            }}
          >
            {running ? (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" style={{ animation: "spin 1s linear infinite" }}>
                  <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="3" fill="none" strokeDasharray="31.4 31.4" strokeLinecap="round" />
                </svg>
                Running...
              </>
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5,3 19,12 5,21"/></svg>
                Run Pipeline
              </>
            )}
          </button>
        </div>
        {workflow && (
          <div style={{ fontSize: 12, color: "#666", fontFamily: "var(--mono)" }}>
            {workflow.nodes.filter(n => n.status === "complete").length}/{workflow.nodes.length} nodes
          </div>
        )}
      </div>

      {/* Graph Canvas */}
      <div style={{ overflow: "auto", padding: 20 }}>
        {workflow ? (
          <svg width={canvasW} height={canvasH} viewBox={`0 0 ${canvasW} ${canvasH}`} style={{ display: "block", margin: "0 auto" }}>
            <defs>
              <pattern id="wf-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r="0.8" fill="#222" />
              </pattern>
              <style>{`@keyframes spin { from { transform: rotate(0deg); transform-origin: center; } to { transform: rotate(360deg); transform-origin: center; } }`}</style>
            </defs>
            <rect width={canvasW} height={canvasH} fill="url(#wf-grid)" rx="12" />

            {/* Source row labels */}
            {SOURCES.map((src, i) => (
              <text key={src.key} x={X_PAD + 2 * COL_WIDTH - 12} y={Y_PAD + i * ROW_HEIGHT - 4}
                fill="#444" fontSize="10" fontFamily="var(--mono)" fontWeight="600" textAnchor="end">
                {src.shortLabel.toUpperCase()}
              </text>
            ))}

            {workflow.edges.map(e => (
              <EdgeLine key={`${e.from}-${e.to}`} from={e.from} to={e.to} nodes={workflow.nodes} />
            ))}

            {workflow.nodes.map(node => {
              const pos = getNodePos(node.id);
              return (
                <foreignObject key={node.id} x={pos.x} y={pos.y} width={NODE_W + 10} height={NODE_H + 30}>
                  <WorkflowNodeCard node={node} />
                </foreignObject>
              );
            })}
          </svg>
        ) : (
          <div style={{ padding: "80px 0", textAlign: "center", color: "#555", fontSize: 15 }}>
            {brandName
              ? <>Click <b style={{ color: "#818cf8" }}>Run Pipeline</b> to start scraping complaints for <b style={{ color: "#e5e5e5" }}>{brandName}</b>.</>
              : <>Set a brand name first, then click <b style={{ color: "#818cf8" }}>Run Pipeline</b>.</>
            }
          </div>
        )}
      </div>

      {/* Next Action Preview */}
      {nextAction && (
        <div style={{
          margin: "0 20px 0", padding: 20,
          background: "linear-gradient(135deg, #0f1a0f 0%, #111 50%, #0f0f1a 100%)",
          borderTop: "1px solid #1a2e1a", borderBottom: "1px solid #222",
        }}>
          <div style={{
            display: "flex", alignItems: "center", gap: 10, marginBottom: 16,
          }}>
            <span style={{
              width: 8, height: 8, borderRadius: 99, background: "#22c55e",
              boxShadow: "0 0 8px #22c55e88",
              animation: "pulse-dot 2s ease-in-out infinite",
            }} />
            <span style={{ fontSize: 14, fontWeight: 700, color: "#e5e5e5" }}>
              What the agent will do next
            </span>
            <span style={{ fontSize: 12, color: "#666", fontStyle: "italic" }}>
              — grounded in this run
            </span>
          </div>

          <div style={{
            background: "#1a1a1a", border: "1px solid #2a2a2a", borderRadius: 14,
            padding: 20, maxWidth: 520,
          }}>
            {/* Header row */}
            <div style={{
              display: "flex", alignItems: "center", gap: 12, marginBottom: 14,
            }}>
              <div style={{
                width: 40, height: 40, borderRadius: 10,
                background: "#3f1652", display: "flex", alignItems: "center",
                justifyContent: "center", fontSize: 18, color: "white",
                fontWeight: 700,
              }}>
                #
              </div>
              <div style={{ flex: 1 }}>
                <span style={{ fontSize: 15, fontWeight: 700, color: "#e5e5e5" }}>
                  Post Slack alert
                </span>
                {nextAction.approved && (
                  <>
                    <span style={{ margin: "0 6px", color: "#333" }}> </span>
                    <span style={{
                      display: "inline-flex", alignItems: "center", gap: 4,
                      width: 18, height: 18, borderRadius: 99, background: "#16a34a",
                      justifyContent: "center", verticalAlign: "middle",
                    }}>
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                    <span style={{ fontSize: 13, color: "#16a34a", fontWeight: 600, marginLeft: 4 }}>
                      approved
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Message preview */}
            <div style={{
              background: "#222", border: "1px solid #333", borderRadius: 10,
              padding: "14px 16px", marginBottom: 14, borderLeft: "3px solid #6366f1",
            }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#f5f5f5", marginBottom: 6 }}>
                🚨 {nextAction.subject}
              </div>
              <div style={{ fontSize: 13, color: "#999", lineHeight: 1.5 }}>
                {nextAction.body}
              </div>
            </div>

            {/* Footer: channel + countdown */}
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              fontSize: 13, color: "#666",
            }}>
              <div>
                → {nextAction.channel.split(", ").map((ch, i) => (
                  <span key={ch}>
                    {i > 0 && <span style={{ color: "#555" }}>, </span>}
                    <span style={{ color: "#818cf8", fontFamily: "var(--mono)" }}>{ch}</span>
                  </span>
                ))}
                {" "}by{" "}
                <span style={{ color: "#888", fontFamily: "var(--mono)" }}>{nextAction.bot}</span>
              </div>
              {countdown > 0 && (
                <div style={{ color: "#888" }}>
                  will post in <span style={{ color: "#e5e5e5", fontWeight: 600, fontFamily: "var(--mono)" }}>{countdown}s</span>
                </div>
              )}
              {countdown === 0 && nextAction && (
                <div style={{ color: "#22c55e", fontWeight: 600 }}>
                  ✓ posted
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes pulse-dot { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }`}</style>

      {/* Log Panel */}
      {logs.length > 0 && (
        <div style={{ borderTop: "1px solid #222", background: "#0a0a0a" }}>
          <div style={{ padding: "8px 24px", fontSize: 11, fontWeight: 600, color: "#666", textTransform: "uppercase", letterSpacing: 0.5, borderBottom: "1px solid #1a1a1a" }}>
            Pipeline Log
          </div>
          <div ref={logRef} style={{
            padding: "12px 24px", maxHeight: 180, overflow: "auto",
            fontFamily: "var(--mono)", fontSize: 12, color: "#888", lineHeight: 1.7,
          }}>
            {logs.map((log, i) => (
              <div key={i} style={{ color: log.includes("ERROR") || log.includes("Failed") || log.includes("failed") ? "#f87171" : log.includes("done") || log.includes("✓") || log.includes("complete") ? "#4ade80" : "#888" }}>
                {log}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
