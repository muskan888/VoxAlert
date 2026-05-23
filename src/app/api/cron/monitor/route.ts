import { NextResponse } from "next/server";
import { getActiveBrands, getThemeHourlyVolume, insertAlert } from "@/lib/clickhouse/actions";
import { routeAlert } from "@/lib/agent/router";
import { checkAlert } from "@/lib/agent/governance";
import { postSlackAlert } from "@/lib/actions/slack";
import { createLinearIssue } from "@/lib/actions/linear";
import { createStatuspageIncident } from "@/lib/actions/statuspage";
import { logAction, hasBeenSent } from "@/lib/clickhouse/actions";
import { chQuery } from "@/lib/clickhouse/client";

interface ThemeVolume {
  theme: string;
  recent_count: string;
  baseline_avg: string;
  baseline_stddev: string;
}

export async function GET(request: Request) {
  const secret = request.headers.get("authorization")?.replace("Bearer ", "");
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && secret !== cronSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const brands = await getActiveBrands();
    const alerts: string[] = [];

    for (const brand of brands) {
      const spikes = await detectSpikes(brand.name);

      for (const spike of spikes) {
        const alertId = crypto.randomUUID();

        await insertAlert({
          alert_id: alertId,
          brand: brand.name,
          theme: spike.theme,
          z_score: spike.zScore,
          severity: spike.zScore > 4 ? "high" : spike.zScore > 3 ? "medium" : "low",
          owner_team: "",
          root_cause_hint: "",
          status: "open",
          created_at: new Date().toISOString().replace("T", " ").slice(0, 19),
          resolved_at: "",
        });

        const complaints = await getRecentComplaints(brand.name, spike.theme);

        const route = await routeAlert(brand.name, spike.theme, complaints);

        const governance = await checkAlert({
          draftSubject: route.draftSubject,
          draftBody: route.draftBody,
          rootCauseHint: route.rootCauseHint,
          severity: route.severity,
          complaints: complaints.slice(0, 10),
        });

        if (!governance.allow) {
          alerts.push(`${brand.name}/${spike.theme}: blocked by governance`);
          continue;
        }

        const channelCounts: Record<string, number> = {};
        for (const c of complaints) channelCounts[c.channel] = (channelCounts[c.channel] || 0) + 1;

        const alertInput = {
          alertId,
          brand: brand.name,
          theme: spike.theme,
          severity: route.severity,
          channelCounts,
          rootCauseHint: route.rootCauseHint,
          draftSubject: route.draftSubject,
          draftBody: route.draftBody,
          complaints,
        };

        if (route.channels.includes("slack") && !(await safeSent(alertId, "slack"))) {
          const res = await postSlackAlert(alertInput);
          await safeLog(alertId, "slack", res.ok ? "sent" : "error", "");
        }
        if (route.channels.includes("linear") && !(await safeSent(alertId, "linear"))) {
          const res = await createLinearIssue(alertInput);
          await safeLog(alertId, "linear", res.ok ? "sent" : "error", res.identifier ?? "");
        }
        if (route.channels.includes("statuspage") && !(await safeSent(alertId, "statuspage"))) {
          const res = await createStatuspageIncident(alertInput);
          await safeLog(alertId, "statuspage", res.ok ? "sent" : "error", res.incidentId ?? "");
        }

        alerts.push(`${brand.name}/${spike.theme}: z=${spike.zScore.toFixed(2)}, actions sent`);
      }
    }

    return NextResponse.json({ ok: true, alerts });
  } catch (err) {
    return NextResponse.json({ error: `${err}` }, { status: 500 });
  }
}

interface Spike {
  theme: string;
  zScore: number;
  recentCount: number;
  baselineAvg: number;
}

async function detectSpikes(brand: string): Promise<Spike[]> {
  const result = await chQuery<ThemeVolume>(
    `SELECT
       theme,
       countIf(received_at >= now() - INTERVAL 1 HOUR) AS recent_count,
       avg(hourly_count) AS baseline_avg,
       stddevPop(hourly_count) AS baseline_stddev
     FROM (
       SELECT theme, toStartOfHour(received_at) AS hour, count() AS hourly_count
       FROM complaints
       WHERE brand = {brand:String} AND received_at >= now() - INTERVAL 336 HOUR
       GROUP BY theme, hour
     )
     GROUP BY theme
     HAVING recent_count > 0`,
    { brand },
  );

  return result.data
    .map((row) => {
      const recent = Number(row.recent_count);
      const avg = Number(row.baseline_avg);
      const stddev = Number(row.baseline_stddev);
      const zScore = stddev > 0 ? (recent - avg) / stddev : 0;
      return { theme: row.theme, zScore, recentCount: recent, baselineAvg: avg };
    })
    .filter((s) => s.zScore > 3 || s.recentCount > s.baselineAvg * 1.5);
}

async function getRecentComplaints(brand: string, theme: string) {
  const result = await chQuery<{
    id: string; text: string; author: string; date: string;
    channel: string; url: string; severity: string;
  }>(
    `SELECT id, text, author, toString(received_at) as date, channel, url, severity
     FROM complaints
     WHERE brand = {brand:String} AND theme = {theme:String}
       AND received_at >= now() - INTERVAL 24 HOUR
     ORDER BY received_at DESC LIMIT 50`,
    { brand, theme },
  );

  return result.data.map((r) => ({
    id: r.id,
    text: r.text,
    author: r.author,
    date: r.date,
    channel: r.channel as "reddit" | "twitter" | "bbb" | "google" | "appstore" | "trustpilot",
    url: r.url,
    severity: r.severity as "low" | "medium" | "high" | undefined,
  }));
}

async function safeSent(alertId: string, type: string): Promise<boolean> {
  try { return await hasBeenSent(alertId, type); } catch { return false; }
}

async function safeLog(alertId: string, type: string, status: string, externalId: string): Promise<void> {
  try {
    await logAction({
      action_id: crypto.randomUUID(),
      alert_id: alertId,
      action_type: type as "slack" | "linear" | "statuspage",
      target: type,
      payload: "{}",
      external_id: externalId,
      status: status as "sent" | "error",
      sent_at: new Date().toISOString().replace("T", " ").slice(0, 19),
    });
  } catch { /* CH may not be configured */ }
}
