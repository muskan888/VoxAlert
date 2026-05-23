"use client";
import React from "react";
import { TEAM } from "@/lib/data";

export const Sparkline = ({ data, color = "#0c0a09", width = 80, height = 24, fillOpacity = 0.08 }: { data: number[]; color?: string; width?: number; height?: number; fillOpacity?: number }) => {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const stepX = width / (data.length - 1);
  const points = data.map((v, i) => [i * stepX, height - ((v - min) / range) * (height - 2) - 1]);
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const fill = `${path} L${width},${height} L0,${height} Z`;
  return (
    <svg width={width} height={height} style={{ display: "block" }}>
      <path d={fill} fill={color} fillOpacity={fillOpacity} />
      <path d={path} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={points[points.length - 1][0]} cy={points[points.length - 1][1]} r="2.2" fill={color} />
    </svg>
  );
};

export const SeverityDot = ({ severity }: { severity: string }) => {
  const color = severity === "high" ? "#dc2626" : severity === "medium" ? "#d97706" : "#16a34a";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "#3f3f46" }}>
      <span style={{ width: 7, height: 7, borderRadius: 99, background: color, boxShadow: `0 0 0 3px ${color}1a` }} />
      <span style={{ textTransform: "capitalize" }}>{severity}</span>
    </span>
  );
};

const tones: Record<string, { bg: string; fg: string; border: string }> = {
  neutral: { bg: "#f5f5f4", fg: "#44403c", border: "#e7e5e4" },
  success: { bg: "#f0fdf4", fg: "#15803d", border: "#bbf7d0" },
  warning: { bg: "#fffbeb", fg: "#a16207", border: "#fde68a" },
  danger: { bg: "#fef2f2", fg: "#b91c1c", border: "#fecaca" },
  info: { bg: "#eff6ff", fg: "#1d4ed8", border: "#bfdbfe" },
  purple: { bg: "#faf5ff", fg: "#7e22ce", border: "#e9d5ff" },
};

export const Pill = ({ children, tone = "neutral", style }: { children: React.ReactNode; tone?: string; style?: React.CSSProperties }) => {
  const t = tones[tone] || tones.neutral;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      padding: "2px 8px", borderRadius: 999, fontSize: 11.5,
      fontWeight: 500, color: t.fg, background: t.bg,
      border: `1px solid ${t.border}`, lineHeight: 1.5, ...style,
    }}>{children}</span>
  );
};

export const TrendBadge = ({ value }: { value: number }) => {
  const up = value > 0;
  const flat = value === 0;
  if (flat) return <span style={{ color: "#78716c", fontSize: 12.5 }}>0%</span>;
  const color = up ? "#b91c1c" : "#15803d";
  const bg = up ? "#fef2f2" : "#f0fdf4";
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 3,
      padding: "2px 7px", borderRadius: 6, fontSize: 12,
      fontWeight: 600, color, background: bg,
      fontFeatureSettings: '"tnum"',
    }}>
      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
        {up
          ? <path d="M5 2 L8 6 H6 V8 H4 V6 H2 Z" fill={color} />
          : <path d="M5 8 L8 4 H6 V2 H4 V4 H2 Z" fill={color} />
        }
      </svg>
      {Math.abs(value)}%
    </span>
  );
};

export const StatusPill = ({ status }: { status: string }) => {
  const map: Record<string, { tone: string; label: string }> = {
    open: { tone: "danger", label: "Open" },
    investigating: { tone: "warning", label: "Investigating" },
    assigned: { tone: "info", label: "Assigned" },
    monitoring: { tone: "neutral", label: "Monitoring" },
    resolved: { tone: "success", label: "Resolved" },
  };
  const m = map[status] || map.open;
  return <Pill tone={m.tone}>{m.label}</Pill>;
};

export const TeamChip = ({ teamId }: { teamId: string }) => {
  const t = TEAM[teamId];
  if (!t) return null;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "#3f3f46" }}>
      <span style={{
        width: 18, height: 18, borderRadius: 4,
        background: `${t.color}1a`, color: t.color,
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        fontSize: 10, fontWeight: 600,
      }}>{t.name[0]}</span>
      {t.name}
    </span>
  );
};

export const Card = ({ children, style, padding = 20, hoverable = false }: { children: React.ReactNode; style?: React.CSSProperties; padding?: number; hoverable?: boolean }) => (
  <div style={{
    background: "white",
    border: "1px solid var(--border)",
    borderRadius: 10,
    padding,
    transition: "border-color .15s",
    ...style,
  }} className={hoverable ? "vx-card-h" : ""}>{children}</div>
);

export const Button = ({ children, variant = "secondary", size = "md", onClick, icon, style, disabled }: {
  children?: React.ReactNode; variant?: string; size?: string; onClick?: () => void;
  icon?: React.ReactNode; style?: React.CSSProperties; disabled?: boolean;
}) => {
  const sizes: Record<string, { p: string; fs: number; h: number }> = {
    sm: { p: "5px 10px", fs: 12.5, h: 28 },
    md: { p: "7px 12px", fs: 13, h: 32 },
    lg: { p: "9px 16px", fs: 14, h: 38 },
  };
  const variants: Record<string, { bg: string; fg: string; border: string; hover: string }> = {
    primary: { bg: "var(--brand)", fg: "white", border: "var(--brand)", hover: "var(--brand-hover)" },
    secondary: { bg: "white", fg: "#1c1917", border: "var(--border)", hover: "#fafaf9" },
    ghost: { bg: "transparent", fg: "#44403c", border: "transparent", hover: "#f5f5f4" },
    danger: { bg: "white", fg: "#b91c1c", border: "#fecaca", hover: "#fef2f2" },
  };
  const s = sizes[size] || sizes.md;
  const v = variants[variant] || variants.secondary;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        padding: s.p, fontSize: s.fs, height: s.h,
        background: v.bg, color: v.fg, border: `1px solid ${v.border}`,
        borderRadius: 7, fontWeight: 500, cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1,
        fontFamily: "inherit", lineHeight: 1, transition: "background .12s, border-color .12s",
        ...style,
      }}
      onMouseEnter={(e) => { if (!disabled) (e.currentTarget as HTMLButtonElement).style.background = v.hover; }}
      onMouseLeave={(e) => { if (!disabled) (e.currentTarget as HTMLButtonElement).style.background = v.bg; }}
    >
      {icon}
      {children}
    </button>
  );
};

export const Avatar = ({ name, color, size = 22 }: { name: string; color?: string; size?: number }) => (
  <span style={{
    display: "inline-flex", alignItems: "center", justifyContent: "center",
    width: size, height: size, borderRadius: 999,
    background: color || "#e7e5e4", color: "white",
    fontSize: size * 0.4, fontWeight: 600, letterSpacing: 0.2,
    flexShrink: 0,
  }}>{name}</span>
);

export const KbdHint = ({ children }: { children: React.ReactNode }) => (
  <kbd style={{
    fontFamily: "var(--mono)", fontSize: 10.5, padding: "2px 5px",
    background: "#f5f5f4", border: "1px solid #e7e5e4",
    borderRadius: 4, color: "#78716c", lineHeight: 1,
  }}>{children}</kbd>
);

export const SegmentedControl = ({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { id: string; label: string }[] }) => (
  <div style={{
    display: "inline-flex", padding: 2,
    background: "#f5f5f4", borderRadius: 7,
    border: "1px solid var(--border)",
  }}>
    {options.map(o => (
      <button
        key={o.id}
        onClick={() => onChange(o.id)}
        style={{
          padding: "4px 10px", fontSize: 12, fontWeight: 500,
          background: value === o.id ? "white" : "transparent",
          border: "none", borderRadius: 5,
          color: value === o.id ? "#0c0a09" : "#57534e",
          cursor: "pointer", fontFamily: "inherit",
          boxShadow: value === o.id ? "0 1px 2px rgba(0,0,0,.04)" : "none",
        }}
      >{o.label}</button>
    ))}
  </div>
);
