import { nimbleFetch } from "./client";
import type { ScrapedComplaint } from "../workflow/types";

export async function scrapeTrustpilot(url: string): Promise<ScrapedComplaint[]> {
  // Trustpilot is often blocked by scraping APIs.
  // Strategy: use Nimble with render=true. If blocked, fall back to
  // scraping the Trustpilot widget/embed or a Google cache.
  const domain = extractDomain(url);

  // Try direct scrape first
  try {
    const res = await nimbleFetch({ url, render: true });
    if (res.html_content && res.html_content.length > 5000) {
      const reviews = parseTrustpilotHtml(res.html_content);
      if (reviews.length > 0) return reviews;
    }
  } catch {
    // blocked — try alternative
  }

  // Fallback: scrape Google search results for Trustpilot reviews
  const googleUrl = `https://www.google.com/search?q=site:trustpilot.com+${encodeURIComponent(domain)}+reviews&num=20`;
  try {
    const res = await nimbleFetch({ url: googleUrl, render: false });
    if (res.html_content) {
      const reviews = parseGoogleTrustpilotSnippets(res.html_content, domain);
      if (reviews.length > 0) return reviews;
    }
  } catch {
    // continue
  }

  // Final fallback: scrape Trustpilot's public RSS-like widget
  const widgetUrl = `https://www.trustpilot.com/review/${domain}?languages=en&sort=recency`;
  try {
    const res = await nimbleFetch({ url: widgetUrl, render: true });
    if (res.html_content) {
      return parseTrustpilotHtml(res.html_content);
    }
  } catch {
    // nothing worked
  }

  throw new Error(`Could not scrape Trustpilot for ${domain} — site may be blocked`);
}

function extractDomain(url: string): string {
  const match = url.match(/trustpilot\.com\/review\/([^/?#]+)/);
  return match?.[1] || url.replace(/https?:\/\//, "").replace(/\/$/, "");
}

function parseTrustpilotHtml(html: string): ScrapedComplaint[] {
  const complaints: ScrapedComplaint[] = [];

  const articleRegex = /<article[\s\S]*?<\/article>/g;
  const reviewCardRegex = /data-service-review-card-paper[\s\S]*?(?=data-service-review-card-paper|<\/section|$)/g;

  const blocks = html.match(reviewCardRegex) || html.match(articleRegex) || [];

  for (const block of blocks) {
    const titleMatch = block.match(/<h2[^>]*>([\s\S]*?)<\/h2>/);
    const bodyMatch = block.match(/<p[^>]*data-service-review-text[^>]*>([\s\S]*?)<\/p>/)
      || block.match(/<p[^>]*class="[^"]*typography_body[^"]*"[^>]*>([\s\S]*?)<\/p>/);

    const text = stripTags([titleMatch?.[1], bodyMatch?.[1]].filter(Boolean).join(" — "));
    if (!text || text.length < 10) continue;

    const authorMatch = block.match(/data-consumer-name[^>]*>([\s\S]*?)</)
      || block.match(/<span[^>]*consumer-info[^>]*>([\s\S]*?)<\/span>/);
    const dateMatch = block.match(/datetime="(\d{4}-\d{2}-\d{2})/);
    const ratingMatch = block.match(/rating-(\d)/);

    complaints.push({
      id: `tp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      text: text.slice(0, 500),
      author: stripTags(authorMatch?.[1] || "Trustpilot User"),
      date: dateMatch?.[1] || new Date().toISOString().split("T")[0],
      channel: "trustpilot",
      rating: ratingMatch ? parseInt(ratingMatch[1]) : undefined,
    });
  }

  return complaints;
}

function parseGoogleTrustpilotSnippets(html: string, domain: string): ScrapedComplaint[] {
  const complaints: ScrapedComplaint[] = [];

  const snippetRegex = /<span[^>]*class="[^"]*(?:st|aCOpRe)[^"]*"[^>]*>([\s\S]*?)<\/span>/g;
  let match;
  let i = 0;

  while ((match = snippetRegex.exec(html)) !== null) {
    const text = stripTags(match[1]);
    if (text.length > 30 && (text.toLowerCase().includes("review") || text.toLowerCase().includes("star"))) {
      complaints.push({
        id: `tp-g-${Date.now()}-${i}`,
        text: text.slice(0, 500),
        author: "Trustpilot User",
        date: new Date().toISOString().split("T")[0],
        channel: "trustpilot",
      });
      i++;
    }
  }

  // Also try extracting from result snippets via different patterns
  const descRegex = /<div[^>]*data-sncf[^>]*>([\s\S]*?)<\/div>/g;
  while ((match = descRegex.exec(html)) !== null) {
    const text = stripTags(match[1]);
    if (text.length > 40 && !complaints.some(c => c.text === text)) {
      complaints.push({
        id: `tp-g-${Date.now()}-${i}`,
        text: text.slice(0, 500),
        author: "Trustpilot User (via Google)",
        date: new Date().toISOString().split("T")[0],
        channel: "trustpilot",
      });
      i++;
    }
  }

  return complaints;
}

function stripTags(str: string): string {
  return (str || "")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
