"use client";
import React, { useState, useEffect } from "react";
import { ICON } from "./icons";
import { Sparkline, SeverityDot, TrendBadge, StatusPill, TeamChip, Card, Button, Pill, Avatar, SegmentedControl } from "./primitives";
import { TEAM, COMPLAINTS, type Theme, type Complaint, generateComplaints } from "@/lib/data";
import { useWorkspace } from "@/lib/workspace-context";

export const ThemeDetail = ({ theme, onClose }: { theme: Theme; onClose: () => void }) => {
  const [tab, setTab] = useState("overview");
  const { complaints: liveComplaints } = useWorkspace();

  const themeTitle = theme.title.toLowerCase();
  const liveForTheme: Complaint[] = liveComplaints
    .filter(c => (c.themes ?? []).some(t => t.toLowerCase() === themeTitle))
    .map((c, i) => ({
      id: i + 1,
      channel: c.channel,
      time: c.date ? new Date(c.date).toLocaleDateString() : "recently",
      author: c.author,
      rating: c.rating ?? null,
      text: c.text,
      sentiment: c.sentiment ?? "neutral",
    }));

  const complaints = liveForTheme.length > 0
    ? liveForTheme
    : (COMPLAINTS[theme.id] || generateComplaints(theme));

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 50, background: "rgba(28,25,23,0.35)",
      display: "flex", justifyContent: "flex-end", animation: "vx-fade .15s ease-out",
    }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} style={{
        width: "min(960px, 92vw)", height: "100vh", background: "var(--surface)",
        borderLeft: "1px solid var(--border)", display: "flex", flexDirection: "column",
        animation: "vx-slide-in .22s cubic-bezier(.2,.8,.2,1)", overflow: "hidden",
      }}>
        <div style={{ padding: "20px 28px 16px", borderBottom: "1px solid var(--border)", background: "white" }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12, color: "#78716c" }}>
              <span>Themes</span><span style={{ color: "#d6d3d1" }}>/</span><span style={{ color: "#0c0a09", fontWeight: 500 }}>Detail</span>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <Button variant="ghost" size="sm" icon={ICON.flag}>Mark resolved</Button>
              <Button variant="secondary" size="sm" icon={ICON.external}>Open in Jira</Button>
              <button onClick={onClose} style={{
                width: 30, height: 30, display: "inline-flex", alignItems: "center", justifyContent: "center",
                background: "white", border: "1px solid var(--border)", borderRadius: 7, cursor: "pointer", color: "#57534e",
              }}>{ICON.close}</button>
            </div>
          </div>
          <h2 style={{ fontSize: 20, fontWeight: 600, margin: "0 0 4px", color: "#0c0a09", letterSpacing: -0.2 }}>{theme.title}</h2>
          <div style={{ fontSize: 13, color: "#57534e", marginBottom: 14, maxWidth: 700, lineHeight: 1.5 }}>{theme.summary}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 0, marginTop: 12 }}>
            <Stat label="Volume" value={theme.volume.toString()} mono />
            <Stat label="Trend" valueNode={<TrendBadge value={theme.trend} />} />
            <Stat label="Severity" valueNode={<SeverityDot severity={theme.severity} />} />
            <Stat label="Assigned" valueNode={<TeamChip teamId={theme.team} />} />
            <Stat label="First seen" value={theme.first_seen} />
          </div>
        </div>

        <div style={{ display: "flex", gap: 4, padding: "0 28px", borderBottom: "1px solid var(--border)", background: "white" }}>
          {[
            { id: "overview", label: "Overview" },
            { id: "complaints", label: `Complaints (${complaints.length})` },
            { id: "draft", label: "AI response drafts" },
            { id: "activity", label: "Activity" },
          ].map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              padding: "12px 12px", fontSize: 13, fontWeight: tab === t.id ? 600 : 500,
              color: tab === t.id ? "#0c0a09" : "#78716c", background: "transparent", border: "none",
              fontFamily: "inherit", cursor: "pointer",
              borderBottom: tab === t.id ? "2px solid var(--brand)" : "2px solid transparent", marginBottom: -1,
            }}>{t.label}</button>
          ))}
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px 80px" }}>
          {tab === "overview" && <OverviewTab theme={theme} complaints={complaints} />}
          {tab === "complaints" && <ComplaintsTab complaints={complaints} />}
          {tab === "draft" && <DraftTab theme={theme} />}
          {tab === "activity" && <ActivityTab theme={theme} />}
        </div>
      </div>
    </div>
  );
};

const Stat = ({ label, value, valueNode, mono }: { label: string; value?: string; valueNode?: React.ReactNode; mono?: boolean }) => (
  <div style={{ paddingRight: 16 }}>
    <div style={{ fontSize: 10.5, color: "#a8a29e", textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 600, marginBottom: 5 }}>{label}</div>
    {value ? (
      <div style={{ fontSize: 18, fontWeight: 600, color: "#0c0a09", fontFamily: mono ? "var(--mono)" : "inherit", letterSpacing: mono ? 0 : -0.2 }}>{value}</div>
    ) : <div>{valueNode}</div>}
  </div>
);

const OverviewTab = ({ theme, complaints }: { theme: Theme; complaints: Complaint[] }) => (
  <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 16 }}>
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {theme.rootCause && (
        <Card style={{ background: "linear-gradient(180deg, #fffbf5 0%, white 60%)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <span style={{ color: "var(--brand)" }}>{ICON.sparkle}</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: "#0c0a09" }}>Suspected root cause</span>
            <Pill tone="purple" style={{ marginLeft: "auto" }}>Confidence 86%</Pill>
          </div>
          <div style={{ fontSize: 13.5, lineHeight: 1.6, color: "#1c1917" }}>{theme.rootCause}</div>
          <div style={{ display: "flex", gap: 8, marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--border)" }}>
            <Button size="sm" variant="secondary">View matched complaints</Button>
            <Button size="sm" variant="ghost">Not helpful</Button>
          </div>
        </Card>
      )}
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 600 }}>Volume — last 12 days</div>
          <TrendBadge value={theme.trend} />
        </div>
        <Sparkline data={theme.spark} color={theme.trend > 0 ? "#b91c1c" : "#15803d"} width={520} height={120} fillOpacity={0.1} />
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8, fontSize: 10.5, color: "#a8a29e", fontFamily: "var(--mono)" }}>
          <span>May 11</span><span>May 14</span><span>May 17</span><span>May 20</span><span>Today</span>
        </div>
      </Card>
      <Card>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12 }}>Where it&apos;s showing up</div>
        <ChannelBar channels={theme.channels} />
      </Card>
    </div>
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <Card>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12 }}>Recommended action</div>
        <div style={{ padding: "12px 14px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, fontSize: 12.5, color: "#7f1d1d", lineHeight: 1.5 }}>
          Escalate to {TEAM[theme.team].name} now. Volume is accelerating; expected to cross 500 complaints in 36 hours at current rate.
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 14 }}>
          <Button variant="primary" icon={ICON.send}>Escalate to {TEAM[theme.team].name}</Button>
          <Button variant="secondary" icon={ICON.message}>Post to #voxalert-critical</Button>
          <Button variant="ghost">Snooze for 24h</Button>
        </div>
      </Card>
      <Card padding={0}>
        <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)", fontSize: 13, fontWeight: 600 }}>Recent voices</div>
        {complaints.slice(0, 3).map((c, i) => (
          <div key={c.id} style={{ padding: "12px 16px", borderBottom: i === 2 ? "none" : "1px solid var(--border)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ fontSize: 11.5, fontWeight: 500, color: "#0c0a09" }}>{c.author}</span>
              <span style={{ fontSize: 11, color: "#a8a29e" }}>{c.time}</span>
            </div>
            <div style={{ fontSize: 12.5, color: "#44403c", lineHeight: 1.5, marginBottom: 6 }}>&ldquo;{c.text}&rdquo;</div>
            <div style={{ display: "flex", gap: 6 }}>
              <Pill tone="neutral">{c.channel}</Pill>
              {c.sentiment === "churn-risk" && <Pill tone="danger">Churn risk</Pill>}
              {c.sentiment === "regulatory" && <Pill tone="purple">Regulatory</Pill>}
              {c.sentiment === "urgent" && <Pill tone="warning">Urgent</Pill>}
            </div>
          </div>
        ))}
      </Card>
    </div>
  </div>
);

const ChannelBar = ({ channels }: { channels: string[] }) => {
  const synth: Record<string, number> = {};
  let leftover = 100;
  channels.forEach((k, i) => {
    if (i === channels.length - 1) synth[k] = leftover;
    else { const v = Math.round(60 / channels.length + 8); synth[k] = v; leftover -= v; }
  });
  const colors = ["#0c0a09", "#57534e", "#a8a29e", "#d6d3d1", "#e7e5e4"];
  return (
    <div>
      <div style={{ display: "flex", height: 10, borderRadius: 4, overflow: "hidden", marginBottom: 14, background: "#f5f5f4" }}>
        {channels.map((k, i) => <div key={k} style={{ width: `${synth[k]}%`, background: colors[i % colors.length] }} />)}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {channels.map((k, i) => (
          <div key={k} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 12 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#44403c" }}>
              <span style={{ width: 7, height: 7, borderRadius: 2, background: colors[i % colors.length] }} />{k}
            </span>
            <span style={{ color: "#78716c", fontFamily: "var(--mono)" }}>{synth[k]}%</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const ComplaintsTab = ({ complaints }: { complaints: Complaint[] }) => {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  let list = complaints;
  if (filter !== "all") list = list.filter(c => c.channel.toLowerCase() === filter);
  if (query) list = list.filter(c => c.text.toLowerCase().includes(query.toLowerCase()));
  const channels = Array.from(new Set(complaints.map(c => c.channel)));

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
        <div style={{
          flex: 1, display: "flex", alignItems: "center", gap: 8,
          padding: "7px 10px", background: "white", border: "1px solid var(--border)", borderRadius: 7,
        }}>
          <span style={{ color: "#a8a29e" }}>{ICON.search}</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${complaints.length} complaints...`}
            style={{ flex: 1, border: "none", outline: "none", fontFamily: "inherit", fontSize: 13, background: "transparent" }}
          />
        </div>
        <SegmentedControl value={filter} onChange={setFilter} options={[
          { id: "all", label: "All" },
          ...channels.slice(0, 3).map(c => ({ id: c.toLowerCase(), label: c })),
        ]} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {list.map(c => <ComplaintCard key={c.id} c={c} />)}
        {list.length === 0 && <div style={{ padding: 40, textAlign: "center", color: "#78716c", fontSize: 13 }}>No complaints match.</div>}
      </div>
    </div>
  );
};

const ComplaintCard = ({ c }: { c: Complaint }) => (
  <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 8, padding: 14 }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Avatar name={c.author.split(" ").map(p => p[0]).join("").slice(0, 2)} color="#57534e" size={22} />
        <span style={{ fontSize: 12.5, fontWeight: 500 }}>{c.author}</span>
        <Pill tone="neutral">{c.channel}</Pill>
        {c.rating != null && (
          <span style={{ display: "inline-flex", gap: 1, fontSize: 11, color: "#d97706" }}>
            {[...Array(5)].map((_, i) => <span key={i} style={{ color: i < c.rating! ? "#d97706" : "#e7e5e4" }}>★</span>)}
          </span>
        )}
        {c.sentiment === "churn-risk" && <Pill tone="danger">Churn risk</Pill>}
        {c.sentiment === "regulatory" && <Pill tone="purple">Regulatory</Pill>}
        {c.sentiment === "urgent" && <Pill tone="warning">Urgent</Pill>}
        {c.sentiment === "angry" && <Pill tone="danger">Angry</Pill>}
        {c.sentiment === "frustrated" && <Pill tone="warning">Frustrated</Pill>}
      </div>
      <span style={{ fontSize: 11.5, color: "#a8a29e" }}>{c.time}</span>
    </div>
    <div style={{ fontSize: 13, color: "#1c1917", lineHeight: 1.55, paddingLeft: 30 }}>&ldquo;{c.text}&rdquo;</div>
    <div style={{ display: "flex", gap: 4, marginTop: 10, paddingLeft: 26 }}>
      <Button size="sm" variant="ghost" icon={ICON.sparkle}>Draft reply</Button>
      <Button size="sm" variant="ghost">Mark resolved</Button>
      <Button size="sm" variant="ghost">View thread</Button>
    </div>
  </div>
);

const DRAFT_TEMPLATES: Record<string, (theme: Theme) => string> = {
  customer: (theme) => `Hi there,\n\nThanks for letting us know — and I'm sorry for the frustration. We're seeing the same issue you described affecting a small group of customers since ${theme.first_seen}, and our team has confirmed the cause.\n\nHere's where things stand:\n• We've identified the root cause — see internal note below.\n• Affected accounts (including yours) are being prioritized.\n• You should see this resolved within 24 hours.\n\nIf you don't see this fixed by then, just reply to this thread and I'll personally chase it down.\n\n— The ${TEAM[theme.team].name} team`,
  slack: (theme) => `:rotating_light: *${theme.title}*\n\n• Volume: ${theme.volume} complaints (${theme.trend > 0 ? "+" : ""}${theme.trend}% wk/wk)\n• Severity: ${theme.severity.toUpperCase()}\n• First seen: ${theme.first_seen}\n• Suggested owner: ${TEAM[theme.team].name}\n\n${theme.rootCause ? "*Root cause hint:* " + theme.rootCause : ""}\n\n→ Open in VoxAlert`,
  jira: (theme) => `Title: [VoxAlert] ${theme.title}\n\nDescription:\nCustomers are reporting "${theme.title.toLowerCase()}" with rising volume (${theme.volume} complaints, ${theme.trend > 0 ? "+" : ""}${theme.trend}% wk/wk).\n\n${theme.rootCause ? "Suspected root cause:\n" + theme.rootCause : ""}\n\nSample complaints attached. Auto-assigned to ${TEAM[theme.team].name}.\n\nSeverity: ${theme.severity.toUpperCase()}\nFirst seen: ${theme.first_seen}`,
  exec: (theme) => `Executive brief — ${theme.title}\n\nWhat's happening\n${theme.summary}\n\nScale\n${theme.volume} customer complaints since ${theme.first_seen}, growing ${theme.trend > 0 ? "+" : ""}${theme.trend}% week-over-week.\n\nWhy it matters\n${theme.severity === "high" ? "High-severity. Active risk to churn, reviews, and brand trust." : "Medium-severity. Worth tracking before it escalates."}\n\nRecommendation\nRoute to ${TEAM[theme.team].name}. Re-evaluate in 48 hours.`,
};

const DraftTab = ({ theme }: { theme: Theme }) => {
  const [kind, setKind] = useState("customer");
  const [text, setText] = useState(DRAFT_TEMPLATES[kind](theme));
  const [generating, setGenerating] = useState(false);
  const [tone, setTone] = useState("empathetic");
  const [copied, setCopied] = useState(false);

  useEffect(() => { setText(DRAFT_TEMPLATES[kind](theme)); }, [kind, theme.id]);

  const regen = () => {
    setGenerating(true); setText("");
    const full = DRAFT_TEMPLATES[kind](theme);
    let i = 0;
    const tick = () => {
      if (i >= full.length) { setGenerating(false); return; }
      const chunk = Math.min(8, full.length - i); i += chunk;
      setText(full.slice(0, i)); setTimeout(tick, 18);
    };
    setTimeout(tick, 200);
  };

  const copy = () => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true); setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "240px 1fr", gap: 16 }}>
      <div>
        <div style={{ fontSize: 11, color: "#78716c", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5, padding: "0 4px 8px" }}>Draft type</div>
        {[
          { id: "customer", label: "Customer reply", sub: "Email / chat response" },
          { id: "slack", label: "Slack alert", sub: "Internal team broadcast" },
          { id: "jira", label: "Jira ticket", sub: "Engineering / Ops queue" },
          { id: "exec", label: "Executive brief", sub: "1-paragraph summary" },
        ].map(k => (
          <button key={k.id} onClick={() => setKind(k.id)} style={{
            width: "100%", textAlign: "left", padding: "10px 12px", marginBottom: 4,
            background: kind === k.id ? "white" : "transparent",
            border: kind === k.id ? "1px solid var(--border)" : "1px solid transparent",
            borderRadius: 8, fontFamily: "inherit", cursor: "pointer",
            boxShadow: kind === k.id ? "0 1px 2px rgba(0,0,0,.03)" : "none",
          }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: "#0c0a09" }}>{k.label}</div>
            <div style={{ fontSize: 11.5, color: "#78716c", marginTop: 2 }}>{k.sub}</div>
          </button>
        ))}
        <div style={{ fontSize: 11, color: "#78716c", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5, padding: "16px 4px 8px" }}>Tone</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {["empathetic", "direct", "formal"].map(t => (
            <button key={t} onClick={() => setTone(t)} style={{
              padding: "6px 10px", fontSize: 12.5, background: tone === t ? "white" : "transparent",
              border: tone === t ? "1px solid var(--border)" : "1px solid transparent",
              borderRadius: 7, cursor: "pointer", fontFamily: "inherit", textAlign: "left", textTransform: "capitalize",
              color: tone === t ? "#0c0a09" : "#57534e",
            }}>{t}</button>
          ))}
        </div>
      </div>
      <div>
        <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden" }}>
          <div style={{
            padding: "10px 14px", borderBottom: "1px solid var(--border)",
            display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fafaf9",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ color: "var(--brand)" }}>{ICON.sparkle}</span>
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>
                {kind === "customer" ? "Customer reply" : kind === "slack" ? "Slack alert" : kind === "jira" ? "Jira ticket" : "Executive brief"}
              </span>
              {generating && <Pill tone="info">Generating…</Pill>}
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <Button size="sm" variant="ghost" onClick={regen} icon={ICON.sparkle}>Regenerate</Button>
              <Button size="sm" variant="secondary" onClick={copy} icon={ICON.copy}>{copied ? "Copied" : "Copy"}</Button>
            </div>
          </div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} style={{
            width: "100%", minHeight: 380, resize: "vertical", border: "none", outline: "none", padding: "18px 18px",
            fontFamily: "var(--sans)", fontSize: 13.5, lineHeight: 1.6, color: "#1c1917", background: "white", whiteSpace: "pre-wrap",
          }} />
          <div style={{
            padding: "10px 14px", borderTop: "1px solid var(--border)",
            display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fafaf9", fontSize: 11.5, color: "#78716c",
          }}>
            <span>Generated from {COMPLAINTS[theme.id]?.length || 12} matching complaints · {tone} tone</span>
            <div style={{ display: "flex", gap: 8 }}>
              <Button size="sm" variant="ghost">Save as template</Button>
              <Button size="sm" variant="primary" icon={ICON.send}>Send</Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ActivityTab = ({ theme }: { theme: Theme }) => {
  const activity = [
    { id: 1, time: "2 min ago", who: "VoxAlert", what: <span><b>Severity raised to High</b> — volume crossed threshold (250)</span>, kind: "system" },
    { id: 2, time: "38 min ago", who: "VoxAlert", what: <span>Root cause hint generated · <b>86% confidence</b></span>, kind: "ai" },
    { id: 3, time: "1 hr ago", who: "Rachel P.", what: <span>Assigned to <b>{TEAM[theme.team].name}</b></span>, kind: "user" },
    { id: 4, time: "2 hr ago", who: "VoxAlert", what: <span>Theme auto-detected from <b>87 complaints</b> across 3 channels</span>, kind: "system" },
    { id: 5, time: "2 hr ago", who: "VoxAlert", what: <span>Slack alert posted to <code style={{ background: "#f5f5f4", padding: "1px 4px", borderRadius: 3, fontSize: 12 }}>#voxalert-critical</code></span>, kind: "system" },
  ];

  return (
    <div style={{ maxWidth: 640 }}>
      <Card padding={0}>
        {activity.map((a, i, arr) => (
          <div key={a.id} style={{
            display: "flex", gap: 12, padding: 14,
            borderBottom: i === arr.length - 1 ? "none" : "1px solid var(--border)",
          }}>
            <div style={{
              width: 28, height: 28, borderRadius: 7,
              background: a.kind === "ai" ? "#faf5ff" : a.kind === "system" ? "#f5f5f4" : "#eff6ff",
              color: a.kind === "ai" ? "#7e22ce" : a.kind === "system" ? "#57534e" : "#1d4ed8",
              display: "inline-flex", alignItems: "center", justifyContent: "center",
              fontSize: 11, fontWeight: 600, flexShrink: 0,
            }}>{a.kind === "ai" ? "AI" : a.kind === "user" ? a.who[0] : "·"}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, color: "#1c1917", lineHeight: 1.5 }}>{a.what}</div>
              <div style={{ fontSize: 11.5, color: "#a8a29e", marginTop: 2 }}>{a.who} · {a.time}</div>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
};
