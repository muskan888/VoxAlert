"use client";
import { useWorkspace } from "@/lib/workspace-context";

export default function ReportsPage() {
  const { brandName } = useWorkspace();
  return (
    <div style={{ padding: "48px 40px" }}>
      <h2 style={{ fontSize: 24, fontWeight: 700, letterSpacing: -0.5, margin: "0 0 8px" }}>Reports</h2>
      <p style={{ color: "var(--muted)", fontSize: 15, margin: "0 0 32px" }}>
        Weekly and monthly reports for {brandName || "your brand"}.
      </p>
      <div style={{
        background: "var(--surface-2)", border: "1px solid var(--line)", borderRadius: 16,
        padding: "64px 40px", textAlign: "center",
      }}>
        <div style={{ fontSize: 36, marginBottom: 16 }}>📊</div>
        <h3 style={{ fontSize: 18, fontWeight: 600, margin: "0 0 8px" }}>Coming soon</h3>
        <p style={{ color: "var(--muted)", fontSize: 14, margin: 0 }}>
          Automated weekly digests, trend reports, and executive summaries are on the roadmap.
        </p>
      </div>
    </div>
  );
}
