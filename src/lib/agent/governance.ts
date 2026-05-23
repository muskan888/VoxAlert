import { chatCompletion } from "./openrouter";

export interface GovernanceResult {
  allow: boolean;
  reasons: string[];
}

const SSN_PATTERN = /\b\d{3}-\d{2}-\d{4}\b/;
const CREDIT_CARD_PATTERN = /\b(?:\d[ -]*?){13,19}\b/;
const EMAIL_PATTERN = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/;
const PHONE_PATTERN = /\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/;

function checkPIIPatterns(text: string): string[] {
  const issues: string[] = [];
  if (SSN_PATTERN.test(text)) issues.push("Contains SSN pattern");
  if (CREDIT_CARD_PATTERN.test(text)) issues.push("Contains credit card number pattern");
  if (EMAIL_PATTERN.test(text)) issues.push("Contains email address");
  if (PHONE_PATTERN.test(text)) issues.push("Contains phone number");
  return issues;
}

export async function checkAlert(alert: {
  draftSubject: string;
  draftBody: string;
  rootCauseHint: string;
  severity: string;
  complaints: { text: string; author: string }[];
}): Promise<GovernanceResult> {
  const reasons: string[] = [];

  const allText = [
    alert.draftSubject,
    alert.draftBody,
    alert.rootCauseHint,
    ...alert.complaints.slice(0, 10).map((c) => c.text),
  ].join("\n");

  const piiIssues = checkPIIPatterns(allText);
  if (piiIssues.length > 0) {
    reasons.push(...piiIssues.map((i) => `PII blocked: ${i}`));
  }

  try {
    const response = await chatCompletion(
      [
        {
          role: "system",
          content: `You are a governance guard for outbound customer complaint alerts. Review the alert draft for:
1. Legal risk: defamation, naming specific individuals in accusations, unverified legal claims
2. Confidential info: internal system names, API keys, database schemas leaked in complaint text
3. Low confidence: if the alert theme seems incoherent or the complaints don't actually match the stated theme
4. Harmful content: threats, hate speech, or content that shouldn't be republished

Return ONLY a JSON object: { "allow": boolean, "reasons": ["reason1", ...] }
If everything is fine, return { "allow": true, "reasons": [] }.
No markdown fences.`,
        },
        {
          role: "user",
          content: `Subject: ${alert.draftSubject}
Body: ${alert.draftBody}
Root Cause: ${alert.rootCauseHint}
Severity: ${alert.severity}
Sample complaints:
${alert.complaints.slice(0, 5).map((c) => `- @${c.author}: ${c.text.slice(0, 200)}`).join("\n")}`,
        },
      ],
      { maxTokens: 512 },
    );

    const cleaned = response.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const parsed = JSON.parse(cleaned) as { allow: boolean; reasons: string[] };

    if (!parsed.allow) {
      reasons.push(...parsed.reasons);
    }
  } catch {
    reasons.push("LLM governance check failed — allowing with warning");
  }

  if (piiIssues.length > 0) {
    return { allow: false, reasons };
  }

  return { allow: reasons.length === 0, reasons };
}
