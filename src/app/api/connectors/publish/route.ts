import { NextResponse } from "next/server";
import { resolveTeam, buildSlackPayload, type SlackTeam } from "@/lib/actions/slack";
import type { ScrapedComplaint } from "@/lib/workflow/types";

const TEAM_WEBHOOKS: Record<SlackTeam | "critical", string> = {
  engineering: "SLACK_WEBHOOK_ENGINEERING",
  legal: "SLACK_WEBHOOK_LEGAL",
  ops: "SLACK_WEBHOOK_OPS",
  payments: "SLACK_WEBHOOK_PAYMENTS",
  support: "SLACK_WEBHOOK_SUPPORT",
  critical: "SLACK_WEBHOOK_CRITICAL",
};

const TEAM_CHANNEL_NAMES: Record<string, string> = {
  engineering: "#team-engineering",
  legal: "#team-legal",
  ops: "#team-ops",
  payments: "#team-payments",
  support: "#team-support",
  critical: "#voxalert-critical",
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      brand: string;
      complaints: ScrapedComplaint[];
      source: string;
    };

    if (!body.complaints?.length) {
      return NextResponse.json({ ok: false, error: "No complaints to publish" }, { status: 400 });
    }

    // Group complaints by team
    const teamGroups = new Map<SlackTeam, ScrapedComplaint[]>();
    for (const c of body.complaints) {
      const team = resolveTeam(c.themes ?? [], c.severity ?? "medium");
      const group = teamGroups.get(team) ?? [];
      group.push(c);
      teamGroups.set(team, group);
    }

    const results: { team: string; channel: string; count: number; ok: boolean; error?: string }[] = [];

    // Post each group to its team channel only
    for (const [team, complaints] of teamGroups) {
      const themes = complaints.flatMap((c) => c.themes ?? []);
      const themeCounts = new Map<string, number>();
      for (const t of themes) themeCounts.set(t, (themeCounts.get(t) ?? 0) + 1);
      let topTheme = "general";
      let max = 0;
      for (const [theme, count] of themeCounts) {
        if (count > max) { topTheme = theme; max = count; }
      }

      const severities = complaints.map((c) => c.severity).filter(Boolean);
      const severity = severities.includes("high") ? "high" : severities.includes("medium") ? "medium" : "low";

      const channelCounts: Record<string, number> = {};
      for (const c of complaints) channelCounts[c.channel] = (channelCounts[c.channel] ?? 0) + 1;

      const alertInput = {
        alertId: crypto.randomUUID(),
        brand: body.brand || "VoxAlert",
        theme: topTheme,
        severity: severity as "low" | "medium" | "high",
        channelCounts,
        rootCauseHint: `${complaints.length} complaints routed to ${team} team via ${body.source}`,
        draftSubject: `${topTheme} — ${complaints.length} complaints`,
        draftBody: `*${complaints.length} complaints* routed to *${team}* team.\n*Top theme:* ${topTheme}\n*Severity:* ${severity}\n*Source:* ${body.source}`,
        complaints,
      };

      const channelName = TEAM_CHANNEL_NAMES[team];
      const payload = buildSlackPayload(alertInput, channelName);

      // Post to team channel
      const envKey = TEAM_WEBHOOKS[team];
      const url = process.env[envKey];
      if (url) {
        try {
          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          results.push({ team, channel: channelName, count: complaints.length, ok: res.ok, error: res.ok ? undefined : `${res.status}` });
        } catch (err) {
          results.push({ team, channel: channelName, count: complaints.length, ok: false, error: `${err}` });
        }
      } else {
        results.push({ team, channel: channelName, count: complaints.length, ok: false, error: `${envKey} not set` });
      }

      // Also post to #voxalert-critical if any high severity in this group
      if (severity === "high") {
        const critUrl = process.env[TEAM_WEBHOOKS.critical];
        if (critUrl) {
          const critPayload = buildSlackPayload(alertInput, TEAM_CHANNEL_NAMES.critical);
          try {
            const res = await fetch(critUrl, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(critPayload),
            });
            results.push({ team: "critical", channel: TEAM_CHANNEL_NAMES.critical, count: complaints.length, ok: res.ok });
          } catch { /* best effort */ }
        }
      }
    }

    const anyOk = results.some((r) => r.ok);

    return NextResponse.json({
      ok: anyOk,
      groups: results,
      summary: results.filter(r => r.ok && r.team !== "critical").map(r => `${r.channel} (${r.count})`).join(", "),
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: `${err}` }, { status: 500 });
  }
}
