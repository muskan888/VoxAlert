import type { ScrapedComplaint } from "../workflow/types";

export interface SlackAlertPayload {
  blocks: SlackBlock[];
}

interface SlackBlock {
  type: "header" | "section" | "divider" | "context";
  text?: { type: "mrkdwn" | "plain_text"; text: string };
  fields?: { type: "mrkdwn"; text: string }[];
  elements?: { type: "mrkdwn"; text: string }[];
}

export interface AlertInput {
  alertId: string;
  brand: string;
  theme: string;
  severity: "low" | "medium" | "high";
  channelCounts: Record<string, number>;
  rootCauseHint: string;
  draftSubject: string;
  draftBody: string;
  complaints: ScrapedComplaint[];
}

export type SlackTeam = "engineering" | "legal" | "ops" | "payments" | "support";

const TEAM_WEBHOOKS: Record<SlackTeam | "critical" | "firehose" | "resolved", string> = {
  engineering: "SLACK_WEBHOOK_ENGINEERING",
  legal: "SLACK_WEBHOOK_LEGAL",
  ops: "SLACK_WEBHOOK_OPS",
  payments: "SLACK_WEBHOOK_PAYMENTS",
  support: "SLACK_WEBHOOK_SUPPORT",
  critical: "SLACK_WEBHOOK_CRITICAL",
  firehose: "SLACK_WEBHOOK_FIREHOSE",
  resolved: "SLACK_WEBHOOK_RESOLVED",
};

const TEAM_CHANNEL_NAMES: Record<string, string> = {
  engineering: "#team-engineering",
  legal: "#team-legal",
  ops: "#team-ops",
  payments: "#team-payments",
  support: "#team-support",
  critical: "#voxalert-critical",
  firehose: "#voxalert-firehose",
  resolved: "#voxalert-resolved",
};

export function resolveTeam(themes: string[], severity: string): SlackTeam {
  const joined = themes.join(" ").toLowerCase();

  if (/payment|billing|refund|charge|invoice|subscription|price/.test(joined)) return "payments";
  if (/gdpr|compliance|legal|privacy|data\s*deletion|regulation|terms/.test(joined)) return "legal";
  if (/bug|crash|error|outage|sso|api|infrastructure|deploy|downtime|performance|latency/.test(joined)) return "engineering";
  if (/shipping|delivery|logistics|warehouse|inventory|fulfillment|stock/.test(joined)) return "ops";

  return "support";
}

function buildEvidenceLines(complaints: ScrapedComplaint[], max = 5): string[] {
  return complaints.slice(0, max).map((c) => {
    if (c.url) return `• <${c.url}|${c.channel}/${c.author}> — _${c.text.slice(0, 100)}_`;
    return `• [${c.channel}] @${c.author}: _${c.text.slice(0, 100)}_`;
  });
}

export function buildSlackPayload(input: AlertInput, targetChannel: string): SlackAlertPayload {
  const severityEmoji = { low: "🟡", medium: "🟠", high: "🔴" }[input.severity];
  const channelSummary = Object.entries(input.channelCounts)
    .map(([ch, n]) => `${ch}: ${n}`)
    .join(" | ");
  const evidence = buildEvidenceLines(input.complaints);

  return {
    blocks: [
      { type: "header", text: { type: "plain_text", text: `${severityEmoji} VoxAlert: ${input.draftSubject}` } },
      { type: "section", text: { type: "mrkdwn", text: input.draftBody } },
      { type: "divider" },
      {
        type: "section",
        fields: [
          { type: "mrkdwn", text: `*Brand:* ${input.brand}` },
          { type: "mrkdwn", text: `*Theme:* ${input.theme}` },
          { type: "mrkdwn", text: `*Severity:* ${input.severity}` },
          { type: "mrkdwn", text: `*Channels:* ${channelSummary}` },
        ],
      },
      {
        type: "section",
        text: { type: "mrkdwn", text: `*Root Cause Hint:* ${input.rootCauseHint}` },
      },
      { type: "divider" },
      {
        type: "section",
        text: { type: "mrkdwn", text: `*Evidence (${input.complaints.length} complaints):*\n${evidence.join("\n")}` },
      },
      {
        type: "context",
        elements: [{ type: "mrkdwn", text: `Routed to ${targetChannel} · alert_id: \`${input.alertId}\`` }],
      },
    ],
  };
}

export interface SlackPostResult {
  ok: boolean;
  error?: string;
  channels: { channel: string; team: string; ok: boolean; error?: string }[];
}

export async function postSlackAlert(input: AlertInput): Promise<SlackPostResult> {
  const channelResults: SlackPostResult["channels"] = [];

  // Group complaints by team
  const teamGroups = new Map<SlackTeam, typeof input.complaints>();
  for (const c of input.complaints) {
    const team = resolveTeam(c.themes ?? [], c.severity ?? "medium");
    const group = teamGroups.get(team) ?? [];
    group.push(c);
    teamGroups.set(team, group);
  }

  // Post each group to its team channel only
  const postJobs: Promise<void>[] = [];

  for (const [team, complaints] of teamGroups) {
    const themes = complaints.flatMap((c) => c.themes ?? []);
    const themeCounts = new Map<string, number>();
    for (const t of themes) themeCounts.set(t, (themeCounts.get(t) ?? 0) + 1);
    let topTheme = input.theme;
    let max = 0;
    for (const [theme, count] of themeCounts) {
      if (count > max) { topTheme = theme; max = count; }
    }

    const severities = complaints.map((c) => c.severity).filter(Boolean);
    const severity = (severities.includes("high") ? "high" : severities.includes("medium") ? "medium" : "low") as "low" | "medium" | "high";

    const channelCounts: Record<string, number> = {};
    for (const c of complaints) channelCounts[c.channel] = (channelCounts[c.channel] ?? 0) + 1;

    const groupInput: AlertInput = {
      ...input,
      theme: topTheme,
      severity,
      channelCounts,
      draftSubject: `${topTheme} — ${complaints.length} complaints`,
      draftBody: `*${complaints.length} complaints* routed to *${team}* team.\n*Theme:* ${topTheme}\n*Severity:* ${severity}`,
      complaints,
    };

    const channelName = TEAM_CHANNEL_NAMES[team];
    const envKey = TEAM_WEBHOOKS[team];

    // Post to team channel
    postJobs.push((async () => {
      const url = process.env[envKey];
      if (!url) {
        channelResults.push({ channel: channelName, team, ok: false, error: `${envKey} not set` });
        return;
      }
      const payload = buildSlackPayload(groupInput, channelName);
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        channelResults.push({ channel: channelName, team, ok: res.ok, error: res.ok ? undefined : `${res.status}` });
      } catch (err) {
        channelResults.push({ channel: channelName, team, ok: false, error: `${err}` });
      }
    })());

    // If high severity, also send to #voxalert-critical
    if (severity === "high") {
      postJobs.push((async () => {
        const url = process.env[TEAM_WEBHOOKS.critical];
        if (!url) return;
        const payload = buildSlackPayload(groupInput, TEAM_CHANNEL_NAMES.critical);
        try {
          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          channelResults.push({ channel: TEAM_CHANNEL_NAMES.critical, team: "critical", ok: res.ok });
        } catch { /* best effort */ }
      })());
    }
  }

  await Promise.all(postJobs);

  const anyOk = channelResults.some((r) => r.ok);
  return {
    ok: anyOk,
    error: anyOk ? undefined : channelResults.map((r) => r.error).join("; "),
    channels: channelResults,
  };
}

export async function postSlackResolved(alertId: string, theme: string, brand: string): Promise<{ ok: boolean }> {
  const url = process.env[TEAM_WEBHOOKS.resolved];
  if (!url) return { ok: false };

  const payload = {
    blocks: [
      { type: "header", text: { type: "plain_text", text: `✅ Resolved: ${theme}` } },
      {
        type: "section",
        text: { type: "mrkdwn", text: `The *${theme}* alert for *${brand}* has been resolved.\n\`alert_id: ${alertId}\`` },
      },
    ],
  };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  return { ok: res.ok };
}
