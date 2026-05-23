import type { ScrapedComplaint } from "../workflow/types";

interface LinearIssueCreateResponse {
  data: {
    issueCreate: {
      success: boolean;
      issue: {
        id: string;
        identifier: string;
        url: string;
      } | null;
    };
  } | null;
  errors?: { message: string }[];
}

export interface LinearAlertInput {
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

function severityToPriority(severity: "low" | "medium" | "high"): number {
  return { low: 3, medium: 2, high: 1 }[severity];
}

function buildDescription(input: LinearAlertInput): string {
  const channelSummary = Object.entries(input.channelCounts)
    .map(([ch, n]) => `- **${ch}**: ${n} complaints`)
    .join("\n");

  const evidence = input.complaints.slice(0, 5).map((c) => {
    if (c.url) return `- [${c.channel}/${c.author}](${c.url}) — ${c.text.slice(0, 100)}`;
    return `- [${c.channel}] @${c.author}: ${c.text.slice(0, 100)}`;
  }).join("\n");

  return `## VoxAlert: ${input.theme}

${input.draftBody}

### Channels
${channelSummary}

### Root Cause Hint
${input.rootCauseHint}

### Evidence
${evidence}

---
\`voxalert_alert_id: ${input.alertId}\``;
}

export async function createLinearIssue(
  input: LinearAlertInput,
): Promise<{ ok: boolean; issueId?: string; issueUrl?: string; identifier?: string; error?: string }> {
  const apiKey = process.env.LINEAR_API_KEY;
  const teamId = process.env.LINEAR_TEAM_ID;
  if (!apiKey) return { ok: false, error: "LINEAR_API_KEY not configured" };
  if (!teamId) return { ok: false, error: "LINEAR_TEAM_ID not configured" };

  const mutation = `
    mutation IssueCreate($input: IssueCreateInput!) {
      issueCreate(input: $input) {
        success
        issue { id identifier url }
      }
    }
  `;

  const variables = {
    input: {
      teamId,
      title: `[VoxAlert] ${input.draftSubject}`,
      description: buildDescription(input),
      priority: severityToPriority(input.severity),
    },
  };

  const res = await fetch("https://api.linear.app/graphql", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: apiKey,
    },
    body: JSON.stringify({ query: mutation, variables }),
  });

  if (!res.ok) {
    const text = await res.text();
    return { ok: false, error: `Linear API error ${res.status}: ${text.slice(0, 200)}` };
  }

  const json = (await res.json()) as LinearIssueCreateResponse;

  if (json.errors?.length) {
    return { ok: false, error: json.errors.map((e) => e.message).join("; ") };
  }

  const issue = json.data?.issueCreate?.issue;
  if (!json.data?.issueCreate?.success || !issue) {
    return { ok: false, error: "issueCreate returned success=false" };
  }

  return { ok: true, issueId: issue.id, issueUrl: issue.url, identifier: issue.identifier };
}
