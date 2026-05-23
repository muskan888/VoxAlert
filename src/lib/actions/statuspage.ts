import type { ScrapedComplaint } from "../workflow/types";

interface StatuspageIncidentResponse {
  id: string;
  shortlink: string;
  name: string;
  status: string;
  created_at: string;
}

interface StatuspageErrorResponse {
  error: string;
}

export interface StatuspageAlertInput {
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

function severityToImpact(severity: "low" | "medium" | "high"): string {
  return { low: "minor", medium: "major", high: "critical" }[severity];
}

function buildIncidentBody(input: StatuspageAlertInput): string {
  const evidence = input.complaints.slice(0, 5).map((c) => {
    if (c.url) return `- ${c.channel}/${c.author}: ${c.text.slice(0, 100)} (${c.url})`;
    return `- ${c.channel}/@${c.author}: ${c.text.slice(0, 100)}`;
  }).join("\n");

  return `${input.draftBody}

Root Cause Hint: ${input.rootCauseHint}

Evidence (${input.complaints.length} complaints):
${evidence}

voxalert_alert_id: ${input.alertId}`;
}

export async function createStatuspageIncident(
  input: StatuspageAlertInput,
): Promise<{ ok: boolean; incidentId?: string; shortlink?: string; error?: string }> {
  const apiKey = process.env.STATUSPAGE_API_KEY;
  const pageId = process.env.STATUSPAGE_PAGE_ID;
  if (!apiKey) return { ok: false, error: "STATUSPAGE_API_KEY not configured" };
  if (!pageId) return { ok: false, error: "STATUSPAGE_PAGE_ID not configured" };

  const body = {
    incident: {
      name: `[VoxAlert] ${input.draftSubject}`,
      status: "investigating",
      impact_override: severityToImpact(input.severity),
      body: buildIncidentBody(input),
      metadata: { voxalert_alert_id: input.alertId },
    },
  };

  const res = await fetch(`https://api.statuspage.io/v1/pages/${pageId}/incidents`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `OAuth ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errJson = (await res.json().catch(() => ({ error: "unknown" }))) as StatuspageErrorResponse;
    return { ok: false, error: `Statuspage error ${res.status}: ${errJson.error}` };
  }

  const data = (await res.json()) as StatuspageIncidentResponse;
  return { ok: true, incidentId: data.id, shortlink: data.shortlink };
}
