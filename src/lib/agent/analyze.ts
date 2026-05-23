import { chatCompletion } from "./openrouter";
import type { ScrapedComplaint } from "../workflow/types";

interface AnalyzedComplaint extends ScrapedComplaint {
  sentiment: "positive" | "negative" | "neutral" | "mixed";
  themes: string[];
  severity: "low" | "medium" | "high";
}

export async function analyzeComplaints(
  complaints: ScrapedComplaint[]
): Promise<AnalyzedComplaint[]> {
  if (complaints.length === 0) return [];

  // Sample evenly across channels so all sources are represented
  const byChannel = new Map<string, ScrapedComplaint[]>();
  for (const c of complaints) {
    const arr = byChannel.get(c.channel) || [];
    arr.push(c);
    byChannel.set(c.channel, arr);
  }
  const batch: ScrapedComplaint[] = [];
  const channels = Array.from(byChannel.keys());
  const perChannel = Math.max(1, Math.floor(40 / channels.length));
  for (const ch of channels) {
    batch.push(...(byChannel.get(ch) || []).slice(0, perChannel));
  }
  // Fill remaining slots
  if (batch.length < 40) {
    for (const c of complaints) {
      if (batch.length >= 40) break;
      if (!batch.includes(c)) batch.push(c);
    }
  }

  const prompt = `Analyze these customer complaints/reviews. For each, determine:
1. sentiment: "positive", "negative", "neutral", or "mixed"
2. themes: array of 1-3 short theme labels (e.g., "refund delay", "login issues", "poor support")
3. severity: "low" (minor annoyance), "medium" (real problem), "high" (critical/urgent)

Complaints:
${batch.map((c, i) => `[${i}] (${c.channel}) ${c.author}: "${c.text.slice(0, 300)}"`).join("\n")}

Return a JSON array where each element has: { index, sentiment, themes, severity }
Return ONLY valid JSON array. No markdown, no explanation.`;

  const response = await chatCompletion([
    { role: "system", content: "You return only valid JSON arrays. No markdown fences." },
    { role: "user", content: prompt },
  ], { maxTokens: 4096 });

  const cleaned = response.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();

  try {
    const analyses = JSON.parse(cleaned) as Array<{
      index: number;
      sentiment: string;
      themes: string[];
      severity: string;
    }>;

    return batch.map((complaint, i) => {
      const analysis = analyses.find(a => a.index === i);
      return {
        ...complaint,
        sentiment: (analysis?.sentiment as AnalyzedComplaint["sentiment"]) || "neutral",
        themes: analysis?.themes || [],
        severity: (analysis?.severity as AnalyzedComplaint["severity"]) || "medium",
      };
    });
  } catch {
    return batch.map(c => ({
      ...c,
      sentiment: c.sentiment || "neutral",
      themes: [],
      severity: "medium" as const,
    }));
  }
}
