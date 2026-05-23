import { chatCompletion } from "./openrouter";
import { fetchSensoContext } from "../senso/client";
import type { ScrapedComplaint } from "../workflow/types";

export interface RouteDecision {
  channels: ("slack" | "linear" | "statuspage")[];
  team: string;
  severity: "low" | "medium" | "high";
  draftSubject: string;
  draftBody: string;
  rootCauseHint: string;
}

export async function routeAlert(
  brand: string,
  theme: string,
  complaints: ScrapedComplaint[],
): Promise<RouteDecision> {
  const channelCounts: Record<string, number> = {};
  for (const c of complaints) channelCounts[c.channel] = (channelCounts[c.channel] || 0) + 1;

  const severities = complaints.map((c) => c.severity).filter(Boolean);
  const hasHigh = severities.includes("high");
  const hasMedium = severities.includes("medium");

  const sensoContext = await fetchSensoContext(`${brand} ${theme} complaint routing`);

  const sensoSection = sensoContext
    ? `\nSenso Knowledge Base context:
- Owner team: ${sensoContext.ownerTeam}
- Escalation path: ${sensoContext.escalationPath}
- Response template: ${sensoContext.responseTemplate}
- Knowledge snippets: ${sensoContext.knowledgeSnippets.slice(0, 3).join("\n  ")}`
    : "\nNo Senso context available — use your best judgement for team ownership.";

  const prompt = `You are a customer complaint alert router for "${brand}".

Theme: "${theme}"
Channel distribution: ${JSON.stringify(channelCounts)}
Complaint count: ${complaints.length}
Sample complaints (up to 10):
${complaints.slice(0, 10).map((c, i) => `[${i}] (${c.channel}, severity=${c.severity ?? "?"}) ${c.text.slice(0, 200)}`).join("\n")}
${sensoSection}

Decide:
1. channels: which outbound channels to alert. Options: "slack" (always), "linear" (if actionable bug/feature), "statuspage" (only if severity=high and user-facing outage)
2. team: which team owns this (e.g., "support", "engineering", "product", "trust-safety")
3. severity: "low", "medium", or "high"
4. draftSubject: short alert title (under 80 chars)
5. draftBody: 2-3 sentence summary for the alert body
6. rootCauseHint: one-sentence hypothesis about root cause

Return ONLY a JSON object with those 6 fields. No markdown fences.`;

  const response = await chatCompletion(
    [
      { role: "system", content: "You return only valid JSON objects. No markdown fences." },
      { role: "user", content: prompt },
    ],
    { maxTokens: 1024 },
  );

  const cleaned = response.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();

  try {
    const parsed = JSON.parse(cleaned) as RouteDecision;
    if (!parsed.channels?.length) parsed.channels = ["slack"];
    if (!parsed.channels.includes("slack")) parsed.channels.unshift("slack");
    if (hasHigh && !parsed.channels.includes("statuspage")) parsed.channels.push("statuspage");
    if ((hasHigh || hasMedium) && !parsed.channels.includes("linear")) parsed.channels.push("linear");
    return parsed;
  } catch {
    return {
      channels: hasHigh ? ["slack", "linear", "statuspage"] : ["slack", "linear"],
      team: sensoContext?.ownerTeam ?? "support",
      severity: hasHigh ? "high" : hasMedium ? "medium" : "low",
      draftSubject: `${brand}: ${theme} spike detected`,
      draftBody: `${complaints.length} complaints about "${theme}" detected across ${Object.keys(channelCounts).length} channels.`,
      rootCauseHint: "Unable to determine — review complaints manually.",
    };
  }
}
