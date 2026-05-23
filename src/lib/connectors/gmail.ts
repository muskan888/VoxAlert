import type { ScrapedComplaint } from "../workflow/types";
import type { GmailMessage } from "./types";

const GMAIL_API_BASE = "https://gmail.googleapis.com/gmail/v1/users/me";

export async function fetchGmailComplaints(
  accessToken: string,
  query = "label:inbox is:unread (complaint OR issue OR problem OR refund OR broken OR frustrated)",
  maxResults = 20,
): Promise<ScrapedComplaint[]> {
  const listRes = await fetch(
    `${GMAIL_API_BASE}/messages?q=${encodeURIComponent(query)}&maxResults=${maxResults}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );

  if (!listRes.ok) {
    const err = await listRes.text();
    throw new Error(`Gmail API error ${listRes.status}: ${err.slice(0, 200)}`);
  }

  const listData = (await listRes.json()) as { messages?: { id: string; threadId: string }[] };
  if (!listData.messages?.length) return [];

  const messages: GmailMessage[] = [];
  for (const msg of listData.messages.slice(0, maxResults)) {
    const detail = await fetchMessageDetail(accessToken, msg.id);
    if (detail) messages.push(detail);
  }

  return messages.map((msg, i) => ({
    id: `gmail-${msg.id}`,
    text: extractPlainText(msg.body || msg.snippet).slice(0, 1000),
    author: msg.from,
    date: msg.date,
    channel: "google" as const,
    url: `https://mail.google.com/mail/u/0/#inbox/${msg.id}`,
  }));
}

async function fetchMessageDetail(accessToken: string, messageId: string): Promise<GmailMessage | null> {
  const res = await fetch(
    `${GMAIL_API_BASE}/messages/${messageId}?format=full`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );

  if (!res.ok) return null;

  const data = (await res.json()) as {
    id: string;
    threadId: string;
    snippet: string;
    payload: {
      headers: { name: string; value: string }[];
      body?: { data?: string };
      parts?: { mimeType: string; body?: { data?: string } }[];
    };
  };

  const getHeader = (name: string) =>
    data.payload.headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? "";

  let body = "";
  if (data.payload.body?.data) {
    body = decodeBase64Url(data.payload.body.data);
  } else if (data.payload.parts) {
    const textPart = data.payload.parts.find((p) => p.mimeType === "text/plain");
    if (textPart?.body?.data) {
      body = decodeBase64Url(textPart.body.data);
    }
  }

  return {
    id: data.id,
    threadId: data.threadId,
    snippet: data.snippet,
    from: getHeader("From"),
    subject: getHeader("Subject"),
    date: getHeader("Date"),
    body,
  };
}

function decodeBase64Url(encoded: string): string {
  const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(base64, "base64").toString("utf-8");
}

function extractPlainText(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function generateDemoGmailComplaints(): ScrapedComplaint[] {
  return [
    {
      id: "gmail-demo-001",
      text: "Subject: URGENT - Double charged on my account\n\nI was charged $149.99 twice on May 20th for the same order (#ORD-7823). I need this resolved immediately as it has caused my account to overdraft. I've attached my bank statement as proof. This is the second billing issue I've had this quarter.",
      author: "marcus.reed@gmail.com",
      date: "2026-05-22T10:30:00Z",
      channel: "google",
      url: "https://mail.google.com/mail/u/0/#inbox/demo001",
    },
    {
      id: "gmail-demo-002",
      text: "Subject: Re: Support ticket #4412 - No response for 2 weeks\n\nI submitted a support ticket on May 8th about my data export being corrupted. It's been 14 days and I haven't received a single response beyond the automated acknowledgment. I need this data for a compliance audit due next week. Please escalate.",
      author: "lisa.chen@company.co",
      date: "2026-05-22T08:15:00Z",
      channel: "google",
      url: "https://mail.google.com/mail/u/0/#inbox/demo002",
    },
    {
      id: "gmail-demo-003",
      text: "Subject: Cancellation request - extremely difficult process\n\nI've been trying to cancel my subscription for 3 days. The cancel button in settings just shows a spinner and never completes. Chat support told me to 'try a different browser' which didn't help. I should not need to email to cancel a subscription in 2026.",
      author: "james.park@outlook.com",
      date: "2026-05-21T16:45:00Z",
      channel: "google",
      url: "https://mail.google.com/mail/u/0/#inbox/demo003",
    },
    {
      id: "gmail-demo-004",
      text: "Subject: Security concern - unauthorized login attempt\n\nI received a login notification from a location I don't recognize (IP: 185.x.x.x, location: Bucharest). I've changed my password but I'm concerned about what data may have been accessed. Please audit my account activity and confirm if any data was exfiltrated. Do you offer 2FA?",
      author: "anna.kowalski@proton.me",
      date: "2026-05-21T12:20:00Z",
      channel: "google",
      url: "https://mail.google.com/mail/u/0/#inbox/demo004",
    },
    {
      id: "gmail-demo-005",
      text: "Subject: Enterprise SSO broken after your update\n\nSince your release on May 19, our entire team of 150 users cannot log in via Okta SSO. The SAML response is returning an invalid audience restriction. This is a P0 blocker for our organization. We need a hotfix or rollback within 24 hours or we'll need to evaluate alternatives.",
      author: "devops@acmecorp.com",
      date: "2026-05-21T09:00:00Z",
      channel: "google",
      url: "https://mail.google.com/mail/u/0/#inbox/demo005",
    },
    {
      id: "gmail-demo-006",
      text: "Subject: GDPR data deletion request not fulfilled\n\nI submitted a formal GDPR Article 17 'right to be forgotten' request on April 20th (reference: GDPR-2026-0891). The 30-day deadline has passed and my data is still present in your system. This is now a compliance violation. Our legal team will be in contact if not resolved by EOW.",
      author: "legal@europartner.de",
      date: "2026-05-20T18:30:00Z",
      channel: "google",
      url: "https://mail.google.com/mail/u/0/#inbox/demo006",
    },
    {
      id: "gmail-demo-007",
      text: "Subject: Accessibility complaint - screen reader unusable\n\nI'm a visually impaired user and your latest redesign has made the platform completely inaccessible. None of the new dropdown menus work with VoiceOver, the color contrast fails WCAG AA, and form labels are missing. This may be an ADA violation.",
      author: "accessibility@nfb.org",
      date: "2026-05-20T14:10:00Z",
      channel: "google",
      url: "https://mail.google.com/mail/u/0/#inbox/demo007",
    },
    {
      id: "gmail-demo-008",
      text: "Subject: API rate limiting inconsistency\n\nYour docs advertise 1000 req/min on the Business plan but we're getting 429 errors at ~200 req/min. This is causing failures in our production ETL pipeline. We're paying $499/mo for these limits. Can you check if our account has the correct rate limit tier applied?",
      author: "platform-team@techstartup.io",
      date: "2026-05-20T11:00:00Z",
      channel: "google",
      url: "https://mail.google.com/mail/u/0/#inbox/demo008",
    },
  ];
}
