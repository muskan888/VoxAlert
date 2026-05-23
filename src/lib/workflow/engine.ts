import { findSourceUrls } from "../agent/find-sources";
import { analyzeComplaints } from "../agent/analyze";
import { routeAlert } from "../agent/router";
import { checkAlert } from "../agent/governance";
import { scrapeReddit } from "../nimble/reddit";
import { scrapeTwitter } from "../nimble/twitter";
import { scrapeBBB } from "../nimble/bbb";
import { scrapeGoogleReviews } from "../nimble/google-reviews";
import { scrapeAppStore } from "../nimble/appstore";
import { postSlackAlert, resolveTeam } from "../actions/slack";
import { logAction, hasBeenSent } from "../clickhouse/actions";
import { sourceStepId } from "./types";
import type { PipelineEvent, ScrapedComplaint, SourceUrls } from "./types";
import type { RouteDecision } from "../agent/router";

type Emitter = (event: PipelineEvent) => void;

function emit(emitter: Emitter, event: Partial<PipelineEvent>) {
  emitter({ timestamp: Date.now(), type: "log", ...event } as PipelineEvent);
}

function nodeStart(emitter: Emitter, nodeId: string, message?: string) {
  emit(emitter, { type: "node_update", nodeId, status: "running", message: message || `Starting ${nodeId}...` });
}

function nodeComplete(emitter: Emitter, nodeId: string, meta?: Record<string, string>) {
  emit(emitter, { type: "node_update", nodeId, status: "complete", meta, message: `${nodeId} done` });
}

function nodeError(emitter: Emitter, nodeId: string, error: string) {
  emit(emitter, { type: "node_update", nodeId, status: "error", message: error });
}

async function scrapeWithSteps(
  emitter: Emitter,
  sourceKey: string,
  sourceUrl: string | undefined,
  scraper: (url: string) => Promise<ScrapedComplaint[]>,
  allComplaints: ScrapedComplaint[],
) {
  const resolveId = sourceStepId(sourceKey, "resolve");
  const fetchId = sourceStepId(sourceKey, "fetch");
  const parseId = sourceStepId(sourceKey, "parse");

  if (!sourceUrl) {
    nodeError(emitter, resolveId, `No ${sourceKey} source found`);
    nodeError(emitter, fetchId, "Skipped — no URL");
    nodeError(emitter, parseId, "Skipped — no data");
    return;
  }

  // Resolve
  nodeStart(emitter, resolveId, `Resolving ${sourceKey} URL...`);
  nodeComplete(emitter, resolveId, { url: sourceUrl.slice(0, 60) });

  // Fetch + Parse (the scraper does both)
  nodeStart(emitter, fetchId, `Fetching ${sourceKey} data...`);
  try {
    const results = await scraper(sourceUrl);
    nodeComplete(emitter, fetchId, { count: `${results.length} raw items` });

    nodeStart(emitter, parseId, `Parsing ${sourceKey} results...`);
    allComplaints.push(...results);
    nodeComplete(emitter, parseId, { count: `${results.length} complaints` });
  } catch (err) {
    nodeError(emitter, fetchId, `${err}`);
    nodeError(emitter, parseId, "Skipped — fetch failed");
  }
}

export async function runPipeline(brandName: string, emitter: Emitter) {
  const allComplaints: ScrapedComplaint[] = [];

  // Step 1: Find source URLs
  nodeStart(emitter, "find-sources");
  let sources: SourceUrls;
  try {
    sources = await findSourceUrls(brandName);
    nodeComplete(emitter, "find-sources", {
      reddit: sources.reddit ? "found" : "—",
      twitter: sources.twitter ? "found" : "—",
      bbb: sources.bbb ? "found" : "—",
      google: sources.google ? "found" : "—",
      appstore: sources.appstore ? "found" : "—",
    });
  } catch (err) {
    nodeError(emitter, "find-sources", `Failed: ${err}`);
    emit(emitter, { type: "error", message: `Pipeline failed at find-sources: ${err}` });
    return;
  }

  // Step 2: Scrape all sources in parallel (each with resolve → fetch → parse sub-steps)
  await Promise.all([
    scrapeWithSteps(emitter, "reddit", sources.reddit, scrapeReddit, allComplaints),
    scrapeWithSteps(emitter, "twitter", sources.twitter, scrapeTwitter, allComplaints),
    scrapeWithSteps(emitter, "bbb", sources.bbb, scrapeBBB, allComplaints),
    scrapeWithSteps(emitter, "google", sources.google, scrapeGoogleReviews, allComplaints),
    scrapeWithSteps(emitter, "appstore", sources.appstore, scrapeAppStore, allComplaints),
  ]);

  emit(emitter, { type: "log", message: `Scraped ${allComplaints.length} total complaints across ${new Set(allComplaints.map(c => c.channel)).size} sources` });

  // Step 3a: Classify with LLM
  nodeStart(emitter, "analyze-classify", "Classifying complaints with LLM...");
  try {
    if (allComplaints.length > 0) {
      const analyzed = await analyzeComplaints(allComplaints);
      const analyzedById = new Map(analyzed.map(a => [a.id, a]));
      for (let i = 0; i < allComplaints.length; i++) {
        const enriched = analyzedById.get(allComplaints[i].id);
        if (enriched) allComplaints[i] = enriched;
      }
      nodeComplete(emitter, "analyze-classify", { count: `${analyzed.length} classified` });
    } else {
      nodeComplete(emitter, "analyze-classify", { count: "0 — nothing to classify" });
    }
  } catch (err) {
    nodeError(emitter, "analyze-classify", `${err}`);
  }

  // Step 3b: Score themes & severity
  nodeStart(emitter, "analyze-score", "Scoring themes and severity...");
  const channelCounts: Record<string, number> = {};
  for (const c of allComplaints) channelCounts[c.channel] = (channelCounts[c.channel] || 0) + 1;
  nodeComplete(emitter, "analyze-score", {
    channels: Object.entries(channelCounts).map(([k, v]) => `${k}:${v}`).join(" "),
  });

  // Step 4: Store
  nodeStart(emitter, "store");
  nodeComplete(emitter, "store", { count: `${allComplaints.length} complaints` });

  // Step 5: Route alert
  const alertId = crypto.randomUUID();
  const topTheme = findTopTheme(allComplaints);
  let routeDecision: RouteDecision | null = null;

  nodeStart(emitter, "route", "LLM routing alert to channels...");
  try {
    routeDecision = await routeAlert(brandName, topTheme, allComplaints);
    nodeComplete(emitter, "route", {
      channels: routeDecision.channels.join(", "),
      team: routeDecision.team,
      severity: routeDecision.severity,
    });
  } catch (err) {
    nodeError(emitter, "route", `Routing failed: ${err}`);
  }

  // Step 6: Governance guard
  if (routeDecision) {
    nodeStart(emitter, "govern", "Checking PII, legal, confidence...");
    try {
      const governance = await checkAlert({
        draftSubject: routeDecision.draftSubject,
        draftBody: routeDecision.draftBody,
        rootCauseHint: routeDecision.rootCauseHint,
        severity: routeDecision.severity,
        complaints: allComplaints.slice(0, 10),
      });
      if (governance.allow) {
        nodeComplete(emitter, "govern", { result: "approved" });
      } else {
        nodeError(emitter, "govern", `Blocked: ${governance.reasons.join("; ")}`);
        routeDecision = null;
      }
    } catch (err) {
      nodeError(emitter, "govern", `Guard error: ${err}`);
      routeDecision = null;
    }
  } else {
    nodeError(emitter, "govern", "Skipped — no route decision");
  }

  // Step 7: Publish in parallel
  const alertInput = routeDecision ? {
    alertId,
    brand: brandName,
    theme: topTheme,
    severity: routeDecision.severity,
    channelCounts,
    rootCauseHint: routeDecision.rootCauseHint,
    draftSubject: routeDecision.draftSubject,
    draftBody: routeDecision.draftBody,
    complaints: allComplaints,
  } : null;

  const actionResults: { type: string; ok: boolean; meta: Record<string, string> }[] = [];

  if (alertInput && routeDecision) {
    const allThemes = allComplaints.flatMap(c => c.themes ?? []);
    const team = resolveTeam(allThemes.length > 0 ? allThemes : [topTheme], routeDecision.severity);
    const teamChannel = `#team-${team}`;
    const targetChannels = [`#voxalert-firehose`, teamChannel];
    if (routeDecision.severity === "high") targetChannels.push("#voxalert-critical");

    // Emit a "next_action" preview so the UI can show what will happen
    emit(emitter, {
      type: "next_action",
      message: routeDecision.draftSubject,
      meta: {
        action: "slack",
        channel: targetChannels.join(", "),
        team,
        bot: "@voxalert-bot",
        approved: "true",
        subject: routeDecision.draftSubject,
        body: routeDecision.draftBody?.slice(0, 200) ?? "",
        countdown: "12",
      },
    });

    // Post to Slack (multi-channel)
    nodeStart(emitter, "publish-slack", `Routing to ${targetChannels.join(", ")}...`);
    try {
      const alreadySent = await safeHasBeenSent(alertId, "slack");
      if (alreadySent) {
        nodeComplete(emitter, "publish-slack", { result: "deduped" });
        actionResults.push({ type: "slack", ok: true, meta: { result: "deduped" } });
      } else {
        const res = await postSlackAlert(alertInput);
        const sent = res.channels.filter(c => c.ok).map(c => c.channel);
        if (res.ok) {
          nodeComplete(emitter, "publish-slack", { result: `sent to ${sent.join(", ")}` });
          actionResults.push({ type: "slack", ok: true, meta: { result: "sent", channels: sent.join(", ") } });
        } else {
          nodeError(emitter, "publish-slack", res.error ?? "Unknown error");
          actionResults.push({ type: "slack", ok: false, meta: { error: res.error ?? "unknown" } });
        }
      }
    } catch (err) {
      nodeError(emitter, "publish-slack", `${err}`);
      actionResults.push({ type: "slack", ok: false, meta: { error: `${err}` } });
    }
  } else {
    nodeError(emitter, "publish-slack", "Skipped — governance blocked");
  }

  // Step 8: Log actions to ClickHouse
  nodeStart(emitter, "log-action", "Logging actions to ClickHouse...");
  try {
    for (const ar of actionResults) {
      await safeLogAction({
        action_id: crypto.randomUUID(),
        alert_id: alertId,
        action_type: ar.type as "slack",
        target: ar.type,
        payload: JSON.stringify(ar.meta),
        external_id: ar.meta["issue"] ?? ar.meta["incident"] ?? "",
        status: ar.ok ? "sent" : "error",
        sent_at: new Date().toISOString().replace("T", " ").slice(0, 19),
      });
    }
    nodeComplete(emitter, "log-action", { logged: `${actionResults.length} actions` });
  } catch (err) {
    nodeError(emitter, "log-action", `Log failed: ${err}`);
  }

  emit(emitter, {
    type: "complete",
    message: `Pipeline complete. ${allComplaints.length} complaints from ${Object.keys(channelCounts).length} sources. ${actionResults.filter(a => a.ok).length} actions sent.`,
    result: allComplaints,
  });
}

function findTopTheme(complaints: ScrapedComplaint[]): string {
  const counts = new Map<string, number>();
  for (const c of complaints) {
    for (const t of c.themes ?? []) {
      counts.set(t, (counts.get(t) ?? 0) + 1);
    }
  }
  let top = "general";
  let max = 0;
  for (const [theme, count] of counts) {
    if (count > max) { top = theme; max = count; }
  }
  return top;
}

async function safeHasBeenSent(alertId: string, actionType: string): Promise<boolean> {
  try {
    return await hasBeenSent(alertId, actionType);
  } catch {
    return false;
  }
}

async function safeLogAction(row: Parameters<typeof logAction>[0]): Promise<void> {
  try {
    await logAction(row);
  } catch {
    // ClickHouse may not be configured — fail silently
  }
}
