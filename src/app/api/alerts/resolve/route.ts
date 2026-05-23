import { NextResponse } from "next/server";
import { getAlert, resolveAlert, getThemeHourlyVolume } from "@/lib/clickhouse/actions";

interface ResolveRequest {
  alert_id: string;
}

export async function POST(request: Request) {
  let body: ResolveRequest;
  try {
    body = (await request.json()) as ResolveRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.alert_id) {
    return NextResponse.json({ error: "alert_id required" }, { status: 400 });
  }

  try {
    const alert = await getAlert(body.alert_id);
    if (!alert) {
      return NextResponse.json({ error: "Alert not found" }, { status: 404 });
    }

    if (alert.status === "resolved") {
      return NextResponse.json({ ok: true, already_resolved: true });
    }

    const hourly = await getThemeHourlyVolume(alert.brand, alert.theme, 24);
    const recentHours = hourly.slice(-3);
    const recentTotal = recentHours.reduce((sum, h) => sum + Number(h.count), 0);

    const baselineHourly = await getThemeHourlyVolume(alert.brand, alert.theme, 336);
    const baselineAvg = baselineHourly.length > 0
      ? baselineHourly.reduce((sum, h) => sum + Number(h.count), 0) / baselineHourly.length
      : 0;

    const returnedToBaseline = recentTotal <= baselineAvg * 1.2 * recentHours.length;

    if (returnedToBaseline) {
      await resolveAlert(body.alert_id);

      const webhookUrl = process.env.SLACK_WEBHOOK_URL;
      if (webhookUrl) {
        await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            blocks: [
              { type: "header", text: { type: "plain_text", text: `✅ VoxAlert Resolved: ${alert.theme}` } },
              { type: "section", text: { type: "mrkdwn", text: `*Brand:* ${alert.brand}\n*Theme:* ${alert.theme}\nComplaint volume returned to baseline. Alert marked as resolved.\n\`voxalert_alert_id: ${body.alert_id}\`` } },
            ],
          }),
        }).catch(() => {});
      }

      return NextResponse.json({ ok: true, resolved: true, recent_volume: recentTotal, baseline_avg: baselineAvg });
    }

    return NextResponse.json({
      ok: true,
      resolved: false,
      reason: "Volume still elevated",
      recent_volume: recentTotal,
      baseline_avg: baselineAvg,
    });
  } catch (err) {
    return NextResponse.json({ error: `${err}` }, { status: 500 });
  }
}
