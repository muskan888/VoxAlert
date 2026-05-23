import type { ScrapedComplaint } from "../workflow/types";

const SLACK_API_BASE = "https://slack.com/api";

export interface SlackMessage {
  ts: string;
  text: string;
  user: string;
  channel: string;
  thread_ts?: string;
}

interface SlackHistoryResponse {
  ok: boolean;
  messages?: { ts: string; text: string; user?: string; bot_id?: string }[];
  error?: string;
}

interface SlackUserResponse {
  ok: boolean;
  user?: { real_name: string; profile: { email?: string } };
}

export async function fetchSlackComplaints(
  botToken: string,
  channelId: string,
  limit = 30,
): Promise<ScrapedComplaint[]> {
  const historyRes = await fetch(
    `${SLACK_API_BASE}/conversations.history?channel=${channelId}&limit=${limit}`,
    { headers: { Authorization: `Bearer ${botToken}` } },
  );

  if (!historyRes.ok) {
    throw new Error(`Slack API error ${historyRes.status}`);
  }

  const historyData = (await historyRes.json()) as SlackHistoryResponse;
  if (!historyData.ok || !historyData.messages) {
    throw new Error(`Slack error: ${historyData.error ?? "no messages"}`);
  }

  const userCache = new Map<string, string>();

  const complaints: ScrapedComplaint[] = [];
  for (const msg of historyData.messages) {
    if (msg.bot_id || !msg.text || msg.text.length < 20) continue;

    let authorName = msg.user ?? "unknown";
    if (msg.user && !userCache.has(msg.user)) {
      const name = await resolveUserName(botToken, msg.user);
      userCache.set(msg.user, name);
    }
    if (msg.user) authorName = userCache.get(msg.user) ?? msg.user;

    complaints.push({
      id: `slack-${msg.ts.replace(".", "")}`,
      text: cleanSlackText(msg.text).slice(0, 1000),
      author: authorName,
      date: new Date(parseFloat(msg.ts) * 1000).toISOString(),
      channel: "google",
      url: undefined,
    });
  }

  return complaints;
}

async function resolveUserName(botToken: string, userId: string): Promise<string> {
  try {
    const res = await fetch(
      `${SLACK_API_BASE}/users.info?user=${userId}`,
      { headers: { Authorization: `Bearer ${botToken}` } },
    );
    const data = (await res.json()) as SlackUserResponse;
    return data.user?.real_name ?? userId;
  } catch {
    return userId;
  }
}

function cleanSlackText(text: string): string {
  return text
    .replace(/<@U[A-Z0-9]+>/g, "@user")
    .replace(/<#C[A-Z0-9]+\|([^>]+)>/g, "#$1")
    .replace(/<(https?:\/\/[^|>]+)\|([^>]+)>/g, "$2 ($1)")
    .replace(/<(https?:\/\/[^>]+)>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

export function generateDemoSlackComplaints(): ScrapedComplaint[] {
  return [
    {
      id: "slack-demo-001",
      text: "🔥 Just got off a call with Acme Corp — they're threatening to churn. Their invoices have been wrong for 3 months straight and finance is losing it. They said if we don't fix billing by EOW they're switching to CompetitorX. This is a $180k ARR account.",
      author: "Sarah Chen (AE)",
      date: "2026-05-23T09:15:00Z",
      channel: "google",
    },
    {
      id: "slack-demo-002",
      text: "Heads up — getting a flood of tickets about the checkout flow. Customers saying the payment page just spins after clicking 'Pay'. Stripe dashboard shows transactions aren't even reaching their API. Started ~30 min ago. Looks like it might be our payment proxy. cc @oncall-eng",
      author: "Miguel Torres (Support Lead)",
      date: "2026-05-23T08:45:00Z",
      channel: "google",
    },
    {
      id: "slack-demo-003",
      text: "FYI from the NPS survey that closed yesterday: score dropped from 42 to 28 this quarter. Top complaint themes: (1) slow support response times, (2) mobile app crashes, (3) confusing new pricing tiers. Full report in the attached doc but wanted to flag immediately.",
      author: "Priya Sharma (Product)",
      date: "2026-05-22T17:30:00Z",
      channel: "google",
    },
    {
      id: "slack-demo-004",
      text: "Customer escalation from #support-tier2: Enterprise client (GlobalBank) says their SSO stopped working after our deploy yesterday. 500+ users locked out. They're on our highest tier and this is the second SSO incident in 6 weeks. CTO sent an email directly to our CEO.",
      author: "Alex Kim (Engineering Manager)",
      date: "2026-05-22T14:20:00Z",
      channel: "google",
    },
    {
      id: "slack-demo-005",
      text: "Got a concerning thread on Reddit r/saas — someone posted a detailed teardown of our security practices claiming we store API keys in plaintext. It's getting upvoted fast (200+ in 2 hours). I checked and it's not accurate but we need to respond before it snowballs. Link: reddit.com/r/saas/comments/abc123",
      author: "Jordan Lee (DevRel)",
      date: "2026-05-22T11:00:00Z",
      channel: "google",
    },
    {
      id: "slack-demo-006",
      text: "Legal flagged this: customer in EU submitted GDPR deletion request 35 days ago via support@. We're past the 30-day deadline and the data hasn't been purged. This is the third time this quarter. We need to audit the entire deletion pipeline — this could become a regulatory issue.",
      author: "Nina Patel (Legal Ops)",
      date: "2026-05-22T09:30:00Z",
      channel: "google",
    },
    {
      id: "slack-demo-007",
      text: "Bulk import feature is completely broken for files > 5MB. Tested with 3 different customers' CSVs — all fail silently with no error message. The progress bar hits 100% then nothing happens. This was working last sprint. @backend-team can someone look at the upload handler?",
      author: "Dave Wilson (QA)",
      date: "2026-05-21T16:45:00Z",
      channel: "google",
    },
    {
      id: "slack-demo-008",
      text: "Three separate customers on the Enterprise plan reported that their webhook deliveries are failing with 5xx errors since Monday. This is blocking their downstream automations. All three use the same AWS region (us-east-1). Might be related to the infra migration we did over the weekend.",
      author: "Rachel Huang (SRE)",
      date: "2026-05-21T13:15:00Z",
      channel: "google",
    },
    {
      id: "slack-demo-009",
      text: "Product review call with our largest customer just ended. Key pain points they want addressed: (1) no audit log for admin actions — they need it for SOC2, (2) dashboard load times are 8-12 seconds which is 'unusable', (3) they want role-based access control, not just admin/member. Said they'll evaluate renewal in 60 days based on progress.",
      author: "Tom Anderson (CSM)",
      date: "2026-05-21T10:00:00Z",
      channel: "google",
    },
    {
      id: "slack-demo-010",
      text: "App Store rating dropped to 3.2 stars (was 4.1 last month). 90% of recent 1-star reviews mention the same thing: app freezes on the home screen after the v4.2 update. iOS only. We pushed a hotfix in v4.2.1 but it didn't fix the underlying memory leak. Need to prioritize this.",
      author: "Lisa Park (Mobile Lead)",
      date: "2026-05-20T18:30:00Z",
      channel: "google",
    },
  ];
}
