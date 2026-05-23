"use client";
import { WorkflowViz } from "@/components/workflow-viz";

export default function PipelinePage() {
  return (
    <div style={{ padding: "32px 40px" }}>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 24, fontWeight: 700, letterSpacing: -0.5, margin: "0 0 6px" }}>Scraping Pipeline</h2>
        <p style={{ color: "var(--muted)", fontSize: 14.5, margin: 0 }}>
          Automatically find and scrape complaints from Reddit, X, BBB, Google Reviews, and the App Store.
        </p>
      </div>
      <WorkflowViz
        onComplete={(complaints) => {
          console.log(`Pipeline complete: ${complaints.length} complaints stored`);
        }}
      />
    </div>
  );
}
