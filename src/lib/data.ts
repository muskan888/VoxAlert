export interface Workspace {
  id: string;
  name: string;
  industry: string;
  initials: string;
  color: string;
}

export interface Team {
  name: string;
  color: string;
}

export interface Theme {
  id: string;
  title: string;
  summary: string;
  volume: number;
  trend: number;
  severity: "high" | "medium" | "low";
  team: string;
  status: string;
  first_seen: string;
  channels: string[];
  spark: number[];
  rootCause: string;
  sampleQuotes: string[];
}

export interface Complaint {
  id: number;
  channel: string;
  time: string;
  author: string;
  rating: number | null;
  text: string;
  sentiment: string;
}

export interface Alert {
  id: string;
  severity: string;
  title: string;
  workspace: string;
  theme: string;
  body: string;
  time: string;
  status: string;
  assignee?: string;
}

export interface Integration {
  id: string;
  name: string;
  category: string;
  connected: boolean;
  volume: string | null;
  status: string | null;
  logo: string;
}

export const WORKSPACES: Workspace[] = [
  { id: "healthcare", name: "Northbridge Health", industry: "Healthcare", initials: "NH", color: "#2563eb" },
  { id: "ecommerce", name: "Olla & Co.", industry: "E-commerce", initials: "OC", color: "#7c3aed" },
  { id: "travel", name: "Skyline Voyages", industry: "Travel", initials: "SV", color: "#0d9488" },
];

export const TEAM: Record<string, Team> = {
  ops: { name: "Ops", color: "#0ea5e9" },
  payments: { name: "Payments", color: "#7c3aed" },
  eng: { name: "Engineering", color: "#0d9488" },
  cs: { name: "Customer Success", color: "#f59e0b" },
  product: { name: "Product", color: "#dc2626" },
  legal: { name: "Legal", color: "#525252" },
  clinical: { name: "Clinical Ops", color: "#16a34a" },
  fulfillment: { name: "Fulfillment", color: "#ea580c" },
};

export const THEMES: Record<string, Theme[]> = {
  healthcare: [
    { id: "hc-portal-login", title: "Patient portal login failures", summary: "MyChart 2FA loop after iOS 18.4 update; affects refill & messaging.", volume: 412, trend: 110, severity: "high", team: "eng", status: "investigating", first_seen: "May 14", channels: ["App Store", "Zendesk", "Phone"], spark: [22,24,26,28,31,38,52,64,81,92,104,118], rootCause: "78% of complaints reference \"verification code never arrives.\" All cluster on iOS 18.4 + Twilio SMS region us-west-2. Web logins unaffected.", sampleQuotes: ["Tried logging in 5 times today, never received the code. Same as last week.", "Can't refill my BP medication because the app keeps logging me out at 2FA.", "Updated my phone yesterday, now MyChart is completely useless."] },
    { id: "hc-billing-confusion", title: "Surprise out-of-network charges", summary: "EOB statements list anesthesiologist as out-of-network despite in-network facility.", volume: 287, trend: 42, severity: "high", team: "ops", status: "open", first_seen: "May 02", channels: ["BBB", "Zendesk", "Google Reviews"], spark: [38,40,41,44,48,52,58,64,71,78,82,86], rootCause: "Cluster maps to Riverside Surgical Center. Anesthesia group billed separately Apr 28 onward — likely contract lapse.", sampleQuotes: ["$4,300 bill from an anesthesiologist I never met. Hospital was in-network.", "BCBS says it's the hospital's fault, hospital says it's BCBS. Nobody helping."] },
    { id: "hc-appointment-delay", title: "Specialist scheduling delays", summary: "Dermatology and cardiology booking 8+ weeks out across all locations.", volume: 198, trend: 18, severity: "medium", team: "clinical", status: "monitoring", first_seen: "Apr 12", channels: ["Survey", "Phone", "Zendesk"], spark: [40,42,44,46,49,51,54,56,58,60,62,64], rootCause: "Two derm providers on parental leave since Apr 15. No locum coverage filled.", sampleQuotes: [] },
    { id: "hc-rx-refill", title: "Prescription refill not processed", summary: "Refill requests sent via portal sit \"in review\" past 72 hours.", volume: 156, trend: 28, severity: "high", team: "clinical", status: "open", first_seen: "May 10", channels: ["Zendesk", "Phone"], spark: [12,14,16,20,24,28,32,38,44,50,56,60], rootCause: "Triage queue routing rule changed May 9. PA reviews stuck unassigned.", sampleQuotes: [] },
    { id: "hc-staff", title: "Front desk rudeness reports", summary: "Reception at Westside clinic — repeated complaints about tone & dismissiveness.", volume: 64, trend: -8, severity: "low", team: "cs", status: "monitoring", first_seen: "Mar 04", channels: ["Google Reviews", "Survey"], spark: [20,19,18,17,18,16,15,14,13,12,12,11], rootCause: "", sampleQuotes: [] },
    { id: "hc-insurance", title: "Insurance pre-auth confusion", summary: "Patients told different things by provider vs. payer on what's covered.", volume: 142, trend: 12, severity: "medium", team: "ops", status: "monitoring", first_seen: "Apr 28", channels: ["Zendesk", "Phone", "Survey"], spark: [30,31,32,33,34,34,35,36,36,37,38,38], rootCause: "", sampleQuotes: [] },
  ],
  ecommerce: [
    { id: "ec-refund-delay", title: "Apple Pay refund reconciliation", summary: "Refunds for Apple Pay orders May 10–14 stuck in \"issued, not received.\"", volume: 294, trend: 56, severity: "high", team: "payments", status: "open", first_seen: "May 16", channels: ["Zendesk", "Trustpilot", "Reddit"], spark: [10,12,14,18,24,32,42,56,72,88,104,118], rootCause: "94% of affected orders used Apple Pay between May 10–14. Stripe webhook drop on `charge.refunded` suspected. No card-on-file refunds affected.", sampleQuotes: ["Order #88129 — refund issued 9 days ago, still nothing on my statement.", "Apple Pay refund missing. Trustpilot is full of this same complaint."] },
    { id: "ec-late-delivery", title: "Late delivery — West Coast", summary: "ZIPs 90xxx–94xxx running 4–6 days past promised window.", volume: 412, trend: 28, severity: "high", team: "fulfillment", status: "investigating", first_seen: "May 12", channels: ["Zendesk", "App Store"], spark: [60,62,64,70,78,88,100,116,132,148,162,178], rootCause: "Oakland DC throughput down 31% since May 11. Likely staffing or sortation.", sampleQuotes: [] },
    { id: "ec-wrong-item", title: "Wrong item shipped — SKU mix-up", summary: "Customers receiving similar-SKU products (e.g. 'Pebble Lamp' vs 'Pebble Mini').", volume: 186, trend: 12, severity: "medium", team: "fulfillment", status: "monitoring", first_seen: "Apr 24", channels: ["Zendesk", "Trustpilot"], spark: [22,24,25,26,28,29,30,31,32,33,34,35], rootCause: "", sampleQuotes: [] },
    { id: "ec-damaged", title: "Damaged on arrival — fragile SKUs", summary: "Ceramic and glass categories — boxes arriving crushed.", volume: 98, trend: 15, severity: "medium", team: "fulfillment", status: "open", first_seen: "May 05", channels: ["Zendesk", "App Store"], spark: [10,11,11,12,13,14,14,15,16,17,18,18], rootCause: "", sampleQuotes: [] },
    { id: "ec-pricing", title: "Discount code stacking confusion", summary: "Customers expect SUMMER25 to stack with member 10% — only one applies.", volume: 76, trend: -3, severity: "low", team: "product", status: "monitoring", first_seen: "Apr 18", channels: ["Zendesk", "Reddit"], spark: [12,12,11,11,10,10,10,9,9,9,8,8], rootCause: "", sampleQuotes: [] },
    { id: "ec-support", title: "Slow support response (24h+)", summary: "First-response SLA missed across email tier — Trustpilot dropping.", volume: 214, trend: 18, severity: "medium", team: "cs", status: "open", first_seen: "May 01", channels: ["Trustpilot", "Zendesk"], spark: [30,32,33,35,36,38,40,42,44,46,48,50], rootCause: "", sampleQuotes: [] },
  ],
  travel: [
    { id: "tr-cancellation-refund", title: "Cancellation refund > 21 days", summary: "EU-route cancellations from Apr 28 still unrefunded; EC 261 risk.", volume: 321, trend: 45, severity: "high", team: "legal", status: "open", first_seen: "Apr 30", channels: ["BBB", "Trustpilot", "Twitter/X"], spark: [20,26,32,40,50,62,78,96,118,142,168,196], rootCause: "212 of 321 originate from cancelled flights AMS-LHR + CDG-LHR on Apr 28. Refund SLA per EC 261 is 7 days — 21 days exposes regulator risk.", sampleQuotes: ["Cancelled my Amsterdam flight Apr 28. Still no refund. Filing with EU.", "Three weeks. No response. Trustpilot review going up tonight."] },
    { id: "tr-flight-rebook", title: "Rebooking app crashes after schedule change", summary: "Self-serve rebook flow errors on iOS when origin/destination change > 200mi.", volume: 198, trend: 67, severity: "high", team: "eng", status: "investigating", first_seen: "May 13", channels: ["App Store", "Zendesk"], spark: [12,14,16,20,26,34,46,62,80,100,124,152], rootCause: "Crash trace points to NaN in itinerary diff component, iOS build 7.2.1.", sampleQuotes: [] },
    { id: "tr-hotel-mismatch", title: "Hotel doesn't match listing photos", summary: "Concentrated on three Cancún properties listed as 5★.", volume: 143, trend: 22, severity: "medium", team: "ops", status: "open", first_seen: "Apr 20", channels: ["Google Reviews", "Trustpilot"], spark: [18,19,20,21,22,23,24,25,26,27,28,29], rootCause: "", sampleQuotes: [] },
    { id: "tr-baggage", title: "Lost baggage — LHR connection", summary: "Bags missing on transfers through LHR T3 since May 9.", volume: 87, trend: 18, severity: "medium", team: "ops", status: "monitoring", first_seen: "May 09", channels: ["Twitter/X", "Phone"], spark: [8,9,10,11,12,13,14,15,16,17,18,19], rootCause: "", sampleQuotes: [] },
    { id: "tr-loyalty", title: "Loyalty points not credited", summary: "Status-qualifying miles missing for premium-cabin bookings.", volume: 62, trend: 8, severity: "low", team: "product", status: "monitoring", first_seen: "Apr 14", channels: ["Email", "Zendesk"], spark: [10,10,10,11,11,11,12,12,12,13,13,13], rootCause: "", sampleQuotes: [] },
    { id: "tr-cs-wait", title: "Hold time > 45 min", summary: "Phone support wait times spiked after Apr 28 disruption.", volume: 174, trend: 33, severity: "medium", team: "cs", status: "open", first_seen: "Apr 29", channels: ["Twitter/X", "Phone"], spark: [22,24,26,30,34,38,42,46,50,54,58,62], rootCause: "", sampleQuotes: [] },
  ],
};

export const COMPLAINTS: Record<string, Complaint[]> = {
  "hc-portal-login": [
    { id: 1, channel: "App Store", time: "12 min ago", author: "L. Reyes", rating: 1, text: "Cannot log in since the iOS update. Code never arrives. Need to refill my prescription.", sentiment: "frustrated" },
    { id: 2, channel: "Zendesk", time: "38 min ago", author: "M. Okafor", rating: null, text: "Third support ticket this week about 2FA. Please escalate.", sentiment: "angry" },
    { id: 3, channel: "Phone", time: "1 hr ago", author: "Caller #4821", rating: null, text: "Caller couldn't access portal — verification SMS not received. Agent reset password manually.", sentiment: "frustrated" },
    { id: 4, channel: "App Store", time: "2 hr ago", author: "J. Tran", rating: 2, text: "Used to work fine. Now I can't even see my lab results. Going to switch providers.", sentiment: "churn-risk" },
    { id: 5, channel: "Zendesk", time: "3 hr ago", author: "P. Chen", rating: null, text: "MyChart says invalid code — I receive it 10 minutes late and it's already expired.", sentiment: "frustrated" },
    { id: 6, channel: "App Store", time: "4 hr ago", author: "S. Davies", rating: 1, text: "Completely broken. How is this in production?", sentiment: "angry" },
    { id: 7, channel: "Phone", time: "5 hr ago", author: "Caller #4798", rating: null, text: "Elderly patient unable to log in for 3 days. Needs refill of cardiac medication.", sentiment: "urgent" },
  ],
  "ec-refund-delay": [
    { id: 1, channel: "Trustpilot", time: "8 min ago", author: "Verified Buyer", rating: 1, text: "Refund issued May 12, today is May 21, nothing in my account. Apple Pay.", sentiment: "angry" },
    { id: 2, channel: "Reddit", time: "22 min ago", author: "u/throwaway_olla", rating: null, text: "Anyone else missing an Apple Pay refund from Olla? Thread getting long.", sentiment: "churn-risk" },
    { id: 3, channel: "Zendesk", time: "44 min ago", author: "B. Aoki", rating: null, text: "Order #88129 cancelled May 11. Email says refund issued. Apple Card shows nothing.", sentiment: "frustrated" },
    { id: 4, channel: "Trustpilot", time: "1 hr ago", author: "Verified Buyer", rating: 2, text: "Second time this month. Refund promised, never arrived.", sentiment: "frustrated" },
    { id: 5, channel: "Zendesk", time: "2 hr ago", author: "K. Müller", rating: null, text: "Apple Pay refund — issued, not received. 11 days now.", sentiment: "frustrated" },
  ],
  "tr-cancellation-refund": [
    { id: 1, channel: "BBB", time: "1 hr ago", author: "Filed complaint", rating: null, text: "Skyline cancelled my AMS-LHR Apr 28. Refund promised within 7 days per EC 261. It has been 23 days.", sentiment: "regulatory" },
    { id: 2, channel: "Trustpilot", time: "2 hr ago", author: "Verified", rating: 1, text: "Three weeks and counting. Filing dispute with credit card today.", sentiment: "churn-risk" },
    { id: 3, channel: "Twitter/X", time: "3 hr ago", author: "@franc_voyage", rating: null, text: "@SkylineVoyages where is my refund? €840 stuck for 22 days.", sentiment: "angry" },
    { id: 4, channel: "BBB", time: "4 hr ago", author: "Filed complaint", rating: null, text: "Second BBB complaint. No response to first.", sentiment: "regulatory" },
  ],
};

export const ALERTS: Alert[] = [
  { id: "a1", severity: "critical", title: "Refund delay theme crossed 250 complaints", workspace: "ecommerce", theme: "ec-refund-delay", body: "94% of affected orders used Apple Pay between May 10–14. Stripe webhook drop suspected. Escalation suggested to Payments.", time: "8 min ago", status: "open" },
  { id: "a2", severity: "critical", title: "Regulatory exposure — EC 261 refund SLA breached", workspace: "travel", theme: "tr-cancellation-refund", body: "212 cancellation refunds past the 7-day EC 261 deadline. Estimated penalty exposure: €127K.", time: "26 min ago", status: "open" },
  { id: "a3", severity: "high", title: "Login failure spike — iOS only", workspace: "healthcare", theme: "hc-portal-login", body: "+110% week-over-week. Cluster on iOS 18.4 + Twilio us-west-2. Refill workflow blocked for 412 patients.", time: "1 hr ago", status: "open" },
  { id: "a4", severity: "high", title: "Rebooking flow crashing in app", workspace: "travel", theme: "tr-flight-rebook", body: "Crash rate 14× baseline on iOS build 7.2.1. App Store rating dropped 0.4★ in 48h.", time: "2 hr ago", status: "investigating", assignee: "C. Park" },
  { id: "a5", severity: "medium", title: "Trustpilot velocity rising — slow support", workspace: "ecommerce", theme: "ec-support", body: "Negative Trustpilot reviews citing 24h+ response are up 38% this week.", time: "3 hr ago", status: "open" },
  { id: "a6", severity: "medium", title: "Pre-auth confusion clustering at Riverside", workspace: "healthcare", theme: "hc-insurance", body: "67% of pre-auth complaints reference Riverside Surgical Center.", time: "5 hr ago", status: "open" },
  { id: "a7", severity: "high", title: "Out-of-network charge cluster", workspace: "healthcare", theme: "hc-billing-confusion", body: "Anesthesia group billed separately since Apr 28. Contract review needed.", time: "6 hr ago", status: "assigned", assignee: "R. Patel" },
  { id: "a8", severity: "low", title: "Discount stacking confusion — stable", workspace: "ecommerce", theme: "ec-pricing", body: "Volume holding. Consider clarifying copy on checkout page.", time: "yesterday", status: "open" },
];

export const INTEGRATIONS: Integration[] = [
  { id: "zendesk", name: "Zendesk", category: "Support", connected: true, volume: "12,408 tickets / 30d", status: "Syncing", logo: "Zd" },
  { id: "intercom", name: "Intercom", category: "Support", connected: true, volume: "3,221 conversations / 30d", status: "Syncing", logo: "Ic" },
  { id: "trustpilot", name: "Trustpilot", category: "Reviews", connected: true, volume: "847 reviews / 30d", status: "Syncing", logo: "Tp" },
  { id: "appstore", name: "App Store", category: "Reviews", connected: true, volume: "1,204 reviews / 30d", status: "Syncing", logo: "AS" },
  { id: "googlereviews", name: "Google Reviews", category: "Reviews", connected: true, volume: "612 reviews / 30d", status: "Syncing", logo: "G" },
  { id: "gmail", name: "Gmail", category: "Inbox", connected: true, volume: "support@ inbox", status: "Syncing", logo: "@" },
  { id: "bbb", name: "BBB", category: "Regulatory", connected: true, volume: "23 complaints / 30d", status: "Syncing", logo: "BB" },
  { id: "twitter", name: "Twitter / X", category: "Social", connected: false, volume: null, status: null, logo: "𝕏" },
  { id: "reddit", name: "Reddit", category: "Social", connected: true, volume: "Mentions: r/olla, r/skyline", status: "Syncing", logo: "Rd" },
  { id: "slack", name: "Slack", category: "Routing", connected: true, volume: "Posts to #voxalert-critical", status: "Active", logo: "Sl" },
  { id: "jira", name: "Jira", category: "Routing", connected: true, volume: "Auto-creates tickets", status: "Active", logo: "Jr" },
  { id: "linear", name: "Linear", category: "Routing", connected: false, volume: null, status: null, logo: "Ln" },
  { id: "callcenter", name: "Call Transcripts", category: "Voice", connected: true, volume: "4,121 calls / 30d", status: "Syncing", logo: "☏" },
  { id: "survey", name: "Survey responses", category: "Voice of Customer", connected: true, volume: "612 NPS responses / 30d", status: "Syncing", logo: "Sv" },
  { id: "salesforce", name: "Salesforce", category: "CRM", connected: false, volume: null, status: null, logo: "Sf" },
  { id: "hubspot", name: "HubSpot", category: "CRM", connected: false, volume: null, status: null, logo: "Hs" },
];

export function generateComplaints(theme: Theme): Complaint[] {
  const ch = theme.channels || ["Zendesk", "Trustpilot"];
  const sentiments = ["frustrated", "angry", "frustrated", "churn-risk"];
  const seeds = [
    "Same problem again. This is the third week in a row.",
    "Completely unacceptable for a business this size.",
    "Anyone else seeing this? Going to take it elsewhere.",
    "Tried support, no response. Not okay.",
    "Used to be a great service. Now this.",
    "Please fix this. Losing trust fast.",
    "Spent an hour trying to resolve. Nothing.",
    "Will be leaving a review unless this is sorted.",
  ];
  return seeds.map((t, i) => ({
    id: i + 1,
    channel: ch[i % ch.length],
    time: `${i + 1}h ago`,
    author: `Customer ${1000 + i}`,
    rating: i % 2 === 0 ? 1 : 2,
    text: t,
    sentiment: sentiments[i % sentiments.length],
  }));
}
