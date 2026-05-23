export type NodeStatus = "idle" | "running" | "complete" | "error";

export interface WorkflowNode {
  id: string;
  label: string;
  type: "input" | "agent" | "scraper" | "parser" | "store" | "action" | "guard";
  icon: string;
  status: NodeStatus;
  result?: unknown;
  error?: string;
  durationMs?: number;
  meta?: Record<string, string>;
}

export interface WorkflowEdge {
  from: string;
  to: string;
}

export interface WorkflowState {
  id: string;
  brandName: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  startedAt?: number;
  completedAt?: number;
}

export interface PipelineEvent {
  type: "node_update" | "log" | "complete" | "error" | "next_action";
  nodeId?: string;
  status?: NodeStatus;
  message?: string;
  result?: unknown;
  meta?: Record<string, string>;
  timestamp: number;
}

export interface ScrapedComplaint {
  id: string;
  text: string;
  author: string;
  date: string;
  channel: "reddit" | "appstore" | "twitter" | "bbb" | "google" | "trustpilot";
  rating?: number;
  sentiment?: "positive" | "negative" | "neutral" | "mixed";
  url?: string;
  themes?: string[];
  severity?: "low" | "medium" | "high";
}

export interface SourceUrls {
  reddit?: string;
  twitter?: string;
  bbb?: string;
  google?: string;
  appstore?: string;
}

// Source channels expanded into sub-step nodes (resolve → fetch → parse).
// Keeping these in one place so engine.ts and the layout stay in sync.
export const SOURCES: Array<{
  key: "reddit" | "twitter" | "bbb" | "google" | "appstore";
  shortLabel: string;
  icon: string;
  steps: { id: "resolve" | "fetch" | "parse"; label: string }[];
}> = [
  {
    key: "reddit", shortLabel: "Reddit", icon: "reddit",
    steps: [
      { id: "resolve", label: "Resolve subreddit URL" },
      { id: "fetch",   label: "Fetch JSON / HTML" },
      { id: "parse",   label: "Extract posts" },
    ],
  },
  {
    key: "twitter", shortLabel: "X / Twitter", icon: "twitter",
    steps: [
      { id: "resolve", label: "Build search query" },
      { id: "fetch",   label: "Fetch via Nimble" },
      { id: "parse",   label: "Extract tweets" },
    ],
  },
  {
    key: "bbb", shortLabel: "BBB", icon: "bbb",
    steps: [
      { id: "resolve", label: "Resolve profile URL" },
      { id: "fetch",   label: "Fetch complaints page" },
      { id: "parse",   label: "Extract complaints" },
    ],
  },
  {
    key: "google", shortLabel: "Google Reviews", icon: "google",
    steps: [
      { id: "resolve", label: "Build review query" },
      { id: "fetch",   label: "Fetch via Nimble" },
      { id: "parse",   label: "Extract snippets" },
    ],
  },
  {
    key: "appstore", shortLabel: "App Store", icon: "appstore",
    steps: [
      { id: "resolve", label: "Resolve App ID" },
      { id: "fetch",   label: "Fetch reviews RSS" },
      { id: "parse",   label: "Parse reviews" },
    ],
  },
];

export function sourceStepId(source: string, step: "resolve" | "fetch" | "parse") {
  return `scrape-${source}-${step}`;
}

export function buildInitialWorkflow(brandName: string): WorkflowState {
  const nodes: WorkflowNode[] = [
    { id: "input", label: "Brand Input", type: "input", icon: "brand", status: "complete", meta: { brand: brandName } },
    { id: "find-sources", label: "Find Sources", type: "agent", icon: "ai", status: "idle" },
  ];

  const edges: WorkflowEdge[] = [
    { from: "input", to: "find-sources" },
  ];

  // Per-source sub-pipelines: resolve → fetch → parse
  for (const src of SOURCES) {
    src.steps.forEach((step, i) => {
      nodes.push({
        id: sourceStepId(src.key, step.id),
        label: `${src.shortLabel}: ${step.label}`,
        type: "scraper",
        icon: src.icon,
        status: "idle",
      });
      if (i === 0) {
        edges.push({ from: "find-sources", to: sourceStepId(src.key, step.id) });
      } else {
        const prev = src.steps[i - 1].id;
        edges.push({ from: sourceStepId(src.key, prev), to: sourceStepId(src.key, step.id) });
      }
    });
    // last step → analyze-classify
    edges.push({ from: sourceStepId(src.key, "parse"), to: "analyze-classify" });
  }

  // Analyze stage broken into two sub-steps so the user can see what the LLM is doing
  nodes.push({ id: "analyze-classify", label: "Classify with LLM", type: "parser", icon: "ai", status: "idle" });
  nodes.push({ id: "analyze-score",    label: "Score themes & severity", type: "parser", icon: "ai", status: "idle" });
  nodes.push({ id: "store",            label: "Store results", type: "store", icon: "store", status: "idle" });

  // Action pipeline: route → govern → publish (parallel) → log
  nodes.push({ id: "route",             label: "Route alert",         type: "agent",  icon: "ai",         status: "idle" });
  nodes.push({ id: "govern",            label: "Governance guard",    type: "guard",  icon: "shield",     status: "idle" });
  nodes.push({ id: "publish-slack",     label: "Publish → Slack",     type: "action", icon: "slack",      status: "idle" });
  nodes.push({ id: "log-action",        label: "Log to ClickHouse",   type: "store",  icon: "database",   status: "idle" });

  edges.push({ from: "analyze-classify", to: "analyze-score" });
  edges.push({ from: "analyze-score",    to: "store" });

  // Action edges
  edges.push({ from: "analyze-score",     to: "route" });
  edges.push({ from: "route",             to: "govern" });
  edges.push({ from: "govern",            to: "publish-slack" });
  edges.push({ from: "publish-slack",     to: "log-action" });

  return {
    id: crypto.randomUUID(),
    brandName,
    nodes,
    edges,
  };
}
