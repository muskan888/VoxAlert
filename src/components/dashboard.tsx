"use client";
import React, { useState } from "react";
import { ICON } from "./icons";
import { Sparkline, SeverityDot, TrendBadge, StatusPill, TeamChip, Card, Button, SegmentedControl, Pill } from "./primitives";
import type { Theme, Alert } from "@/lib/data";

export const Dashboard = ({ brandName, themes, onOpenTheme, alerts, density }: {
  brandName: string; themes: Theme[]; onOpenTheme: (id: string) => void;
  alerts: Alert[]; density: string;
}) => {
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("volume");

  const totalComplaints = themes.reduce((s, t) => s + t.volume, 0);
  const criticalCount = themes.filter(t => t.severity === "high").length;

  const today = new Date();
  const threeDaysAgo = new Date(today.getTime() - 3 * 86400000);
  const recentThemes = themes.filter(t => {
    const d = new Date(t.first_seen + ` ${today.getFullYear()}`);
    return d >= threeDaysAgo;
  });

  let filtered = themes;
  if (filter === "high") filtered = themes.filter(t => t.severity === "high");
  if (filter === "rising") filtered = themes.filter(t => t.trend >= 20);
  if (filter === "new") filtered = recentThemes;

  filtered = [...filtered].sort((a, b) => {
    if (sort === "volume") return b.volume - a.volume;
    if (sort === "trend") return b.trend - a.trend;
    if (sort === "severity") {
      const order: Record<string, number> = { high: 0, medium: 1, low: 2 };
      return order[a.severity] - order[b.severity];
    }
    return 0;
  });

  const rowPad = density === "compact" ? "10px 16px" : "14px 16px";

  return (
    <div style={{ padding: "24px 32px 80px", maxWidth: 1480, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600, color: "#0c0a09", margin: "0 0 4px", letterSpacing: -0.3 }}>What customers are saying</h1>
          <div style={{ fontSize: 13, color: "#78716c" }}>{brandName || "No brand"} · {totalComplaints.toLocaleString()} signals analyzed this week</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Button variant="secondary" icon={ICON.copy}>Export report</Button>
          <Button variant="primary" icon={ICON.sparkle}>Ask VoxAlert</Button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 24 }}>
        <StatTile label="Complaints this week" value={totalComplaints.toLocaleString()} sub="from pipeline runs" raw />
        <StatTile label="Active themes" value={String(themes.length)} change={recentThemes.length} sub={`${recentThemes.length} new recently`} raw />
        <StatTile label="Critical alerts" value={String(criticalCount)} tone="danger" sub={criticalCount > 0 ? "Action recommended" : "All clear"} raw />
        <StatTile label="Avg. time to detect" value="2h 14m" change={-31} sub="vs. last week" lowerIsBetter />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12, marginBottom: 24 }}>
        <TrendChart themes={themes} />
        <AlertDigest alerts={alerts.slice(0, 4)} onOpen={onOpenTheme} themes={themes} />
      </div>

      <Card padding={0}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 20px", borderBottom: "1px solid var(--border)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, color: "#0c0a09", margin: 0 }}>Themes</h3>
            <span style={{ fontSize: 12, color: "#78716c" }}>·</span>
            <span style={{ fontSize: 12, color: "#78716c" }}>{filtered.length} of {themes.length}</span>
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <SegmentedControl value={filter} onChange={setFilter} options={[
              { id: "all", label: "All" }, { id: "high", label: "High severity" },
              { id: "rising", label: "Rising" }, { id: "new", label: "New" },
            ]} />
            <div style={{ width: 1, height: 20, background: "var(--border)", margin: "0 4px" }} />
            <Button size="sm" variant="ghost" icon={ICON.filter}>Filter</Button>
          </div>
        </div>
        <div>
          <div style={{
            display: "grid", gridTemplateColumns: "minmax(280px, 2.2fr) 90px 100px 120px 110px 130px 110px 24px",
            padding: "8px 20px", background: "#fafaf9",
            fontSize: 11, fontWeight: 600, color: "#78716c",
            textTransform: "uppercase", letterSpacing: 0.4,
            borderBottom: "1px solid var(--border)",
          }}>
            <SortHeader label="Theme" />
            <SortHeader label="Volume" active={sort === "volume"} onClick={() => setSort("volume")} align="right" />
            <SortHeader label="Trend" active={sort === "trend"} onClick={() => setSort("trend")} align="right" />
            <SortHeader label="Last 12 days" />
            <SortHeader label="Severity" active={sort === "severity"} onClick={() => setSort("severity")} />
            <SortHeader label="Team" />
            <SortHeader label="Status" />
            <span />
          </div>
          {filtered.map((t, i) => (
            <button key={t.id} onClick={() => onOpenTheme(t.id)} className="vx-row" style={{
              display: "grid", gridTemplateColumns: "minmax(280px, 2.2fr) 90px 100px 120px 110px 130px 110px 24px",
              padding: rowPad, alignItems: "center", background: "white",
              border: "none", borderBottom: i === filtered.length - 1 ? "none" : "1px solid var(--border)",
              fontFamily: "inherit", textAlign: "left", cursor: "pointer", width: "100%",
              transition: "background .12s",
            }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 500, color: "#0c0a09", marginBottom: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.title}</div>
                <div style={{ fontSize: 12, color: "#78716c", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.summary}</div>
              </div>
              <div style={{ fontSize: 13.5, fontFamily: "var(--mono)", fontWeight: 500, textAlign: "right", color: "#0c0a09" }}>{t.volume}</div>
              <div style={{ textAlign: "right" }}><TrendBadge value={t.trend} /></div>
              <div><Sparkline data={t.spark} color={t.trend > 0 ? "#b91c1c" : "#15803d"} width={92} height={26} /></div>
              <div><SeverityDot severity={t.severity} /></div>
              <div><TeamChip teamId={t.team} /></div>
              <div><StatusPill status={t.status} /></div>
              <div style={{ color: "#a8a29e", display: "flex", justifyContent: "flex-end" }}>{ICON.chevRight}</div>
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
};

const SortHeader = ({ label, active, onClick, align = "left" }: { label: string; active?: boolean; onClick?: () => void; align?: string }) => (
  <button onClick={onClick} style={{
    background: "transparent", border: "none", fontFamily: "inherit", fontSize: 11, fontWeight: 600,
    color: active ? "#0c0a09" : "#78716c", textTransform: "uppercase", letterSpacing: 0.4,
    cursor: onClick ? "pointer" : "default", textAlign: align as "left" | "right", padding: 0,
    display: "flex", alignItems: "center", gap: 4,
    justifyContent: align === "right" ? "flex-end" : "flex-start",
  }}>{label}</button>
);

const StatTile = ({ label, value, change, sub, tone, raw, lowerIsBetter }: {
  label: string; value: string; change?: number; sub: string; tone?: string; raw?: boolean; lowerIsBetter?: boolean;
}) => {
  const dangerTone = tone === "danger";
  return (
    <Card padding={16}>
      <div style={{ fontSize: 12, color: "#78716c", marginBottom: 8 }}>{label}</div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
        <div style={{ fontSize: 28, fontWeight: 600, letterSpacing: -0.5, color: dangerTone ? "#b91c1c" : "#0c0a09", fontFeatureSettings: '"tnum"' }}>{value}</div>
        {change != null && !raw && <TrendBadge value={lowerIsBetter ? -change : change} />}
        {raw && change != null && <span style={{ fontSize: 12, color: "#78716c" }}>+{change} this wk</span>}
      </div>
      <div style={{ fontSize: 11.5, color: "#a8a29e", marginTop: 6 }}>{sub}</div>
    </Card>
  );
};

const Legend = ({ color, label }: { color: string; label: string }) => (
  <span style={{ display: "inline-flex", alignItems: "center", gap: 5, color: "#57534e" }}>
    <span style={{ width: 8, height: 8, borderRadius: 2, background: color }} />
    {label}
  </span>
);

const TrendChart = ({ themes }: { themes: Theme[] }) => {
  const days = 12;
  const dayLabels = ["May 11","May 12","May 13","May 14","May 15","May 16","May 17","May 18","May 19","May 20","May 21","May 22"];
  const series: Record<string, number[]> = { high: Array(days).fill(0), medium: Array(days).fill(0), low: Array(days).fill(0) };
  themes.forEach(t => { t.spark.forEach((v, i) => { series[t.severity][i] += v; }); });
  const total = series.high.map((_, i) => series.high[i] + series.medium[i] + series.low[i]);
  const max = Math.max(...total, 1) * 1.1;
  const W = 720, H = 220, P = { l: 40, r: 16, t: 16, b: 28 };
  const cw = W - P.l - P.r, ch = H - P.t - P.b;
  const x = (i: number) => P.l + (i / (days - 1)) * cw;
  const y = (v: number) => P.t + ch - (v / max) * ch;
  const layerPath = (lower: number[], upper: number[]) => {
    const top = upper.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
    const bottom = [...lower].reverse().map((v, i) => `L${x(lower.length - 1 - i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
    return `${top} ${bottom} Z`;
  };
  const cum1 = series.low;
  const cum2 = series.low.map((v, i) => v + series.medium[i]);
  const cum3 = total;
  const [hover, setHover] = useState<number | null>(null);

  return (
    <Card padding={20} style={{ position: "relative" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#0c0a09" }}>Complaint volume by severity</div>
          <div style={{ fontSize: 11.5, color: "#78716c", marginTop: 2 }}>Last 12 days · all channels</div>
        </div>
        <div style={{ display: "flex", gap: 12, fontSize: 11.5 }}>
          <Legend color="#dc2626" label="High" />
          <Legend color="#d97706" label="Medium" />
          <Legend color="#16a34a" label="Low" />
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block", marginTop: 6 }}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const sx = (e.clientX - rect.left) / rect.width * W;
          const i = Math.round(((sx - P.l) / cw) * (days - 1));
          if (i >= 0 && i < days) setHover(i);
        }}
      >
        {[0, 0.25, 0.5, 0.75, 1].map(g => (
          <line key={g} x1={P.l} x2={W - P.r} y1={P.t + ch * g} y2={P.t + ch * g} stroke="#f0efed" strokeWidth="1" />
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map(g => (
          <text key={"t" + g} x={P.l - 8} y={P.t + ch * g + 3} fontSize="10" fill="#a8a29e" textAnchor="end" fontFamily="var(--mono)">{Math.round(max * (1 - g))}</text>
        ))}
        {dayLabels.map((d, i) => (i % 2 === 0) && (
          <text key={d} x={x(i)} y={H - 10} fontSize="10" fill="#a8a29e" textAnchor="middle" fontFamily="var(--mono)">{d.replace("May ", "")}</text>
        ))}
        <path d={layerPath(Array(days).fill(0), cum1)} fill="#16a34a" fillOpacity="0.12" />
        <path d={layerPath(cum1, cum2)} fill="#d97706" fillOpacity="0.15" />
        <path d={layerPath(cum2, cum3)} fill="#dc2626" fillOpacity="0.18" />
        <path d={cum3.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")} fill="none" stroke="#dc2626" strokeWidth="1.6" strokeLinejoin="round" />
        {hover != null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={P.t + ch} stroke="#a8a29e" strokeDasharray="3 3" strokeWidth="1" />
            <circle cx={x(hover)} cy={y(cum3[hover])} r="3.5" fill="white" stroke="#dc2626" strokeWidth="1.8" />
          </g>
        )}
      </svg>
      {hover != null && (
        <div style={{
          position: "absolute", left: `${(x(hover) / W) * 100}%`, top: 56, transform: "translateX(-50%)",
          background: "white", border: "1px solid var(--border)", borderRadius: 7, padding: "8px 10px",
          fontSize: 11.5, color: "#0c0a09", boxShadow: "0 4px 12px rgba(0,0,0,.06)", pointerEvents: "none", minWidth: 120,
        }}>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>{dayLabels[hover]}</div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}><span style={{ color: "#b91c1c" }}>High</span><span style={{ fontFamily: "var(--mono)" }}>{series.high[hover]}</span></div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}><span style={{ color: "#a16207" }}>Medium</span><span style={{ fontFamily: "var(--mono)" }}>{series.medium[hover]}</span></div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}><span style={{ color: "#15803d" }}>Low</span><span style={{ fontFamily: "var(--mono)" }}>{series.low[hover]}</span></div>
          <div style={{ height: 1, background: "var(--border)", margin: "5px 0" }} />
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontWeight: 600 }}><span>Total</span><span style={{ fontFamily: "var(--mono)" }}>{cum3[hover]}</span></div>
        </div>
      )}
    </Card>
  );
};

const AlertDigest = ({ alerts, onOpen, themes }: { alerts: Alert[]; onOpen: (id: string) => void; themes: Theme[] }) => (
  <Card padding={0}>
    <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: "#0c0a09" }}>What needs attention</div>
      <span style={{ fontSize: 11, color: "#78716c" }}>{alerts.length} active</span>
    </div>
    <div>
      {alerts.length === 0 && (
        <div style={{ padding: "32px 16px", textAlign: "center", color: "#78716c", fontSize: 12.5 }}>No active alerts. Nice work.</div>
      )}
      {alerts.map((a, i) => {
        const theme = themes.find(t => t.id === a.theme);
        return (
          <button key={a.id} onClick={() => theme && onOpen(a.theme)} className="vx-row" style={{
            width: "100%", textAlign: "left", padding: "12px 16px", display: "flex", gap: 10,
            border: "none", background: "white",
            borderBottom: i === alerts.length - 1 ? "none" : "1px solid var(--border)",
            fontFamily: "inherit", cursor: "pointer",
          }}>
            <span style={{
              width: 6, height: 6, borderRadius: 99, marginTop: 7, flexShrink: 0,
              background: a.severity === "critical" ? "#dc2626" : a.severity === "high" ? "#d97706" : "#0ea5e9",
            }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12.5, fontWeight: 500, color: "#0c0a09", marginBottom: 3, lineHeight: 1.35 }}>{a.title}</div>
              <div style={{ fontSize: 11.5, color: "#78716c" }}>{a.time}</div>
            </div>
          </button>
        );
      })}
    </div>
  </Card>
);
