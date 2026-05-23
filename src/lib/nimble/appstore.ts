import { nimbleFetch } from "./client";
import type { ScrapedComplaint } from "../workflow/types";

export async function scrapeAppStore(url: string): Promise<ScrapedComplaint[]> {
  const appIdMatch = url.match(/id(\d+)/);
  if (!appIdMatch) throw new Error("Could not extract App Store app ID from URL");

  const appId = appIdMatch[1];

  // Try Apple's public RSS feed directly (no Nimble needed)
  const rssUrl = `https://itunes.apple.com/us/rss/customerreviews/id=${appId}/sortBy=mostRecent/json`;
  try {
    const res = await fetch(rssUrl);
    if (res.ok) {
      const text = await res.text();
      const reviews = parseAppStoreRss(text);
      if (reviews.length > 0) return reviews;
    }
  } catch {
    // direct fetch failed
  }

  // Fallback: use Nimble to fetch the RSS
  try {
    const res = await nimbleFetch({ url: rssUrl, render: false });
    if (res.html_content) {
      const reviews = parseAppStoreRss(res.html_content);
      if (reviews.length > 0) return reviews;
    }
  } catch {
    // continue
  }

  // Final fallback: scrape the App Store page
  const res = await nimbleFetch({ url, render: true });
  if (!res.html_content) throw new Error("No content returned for App Store");
  return parseAppStoreHtml(res.html_content);
}

function parseAppStoreRss(raw: string): ScrapedComplaint[] {
  const complaints: ScrapedComplaint[] = [];

  try {
    const data = JSON.parse(raw);
    const entries = data?.feed?.entry || [];

    for (const entry of entries) {
      if (entry?.["im:name"]) continue;

      const title = entry?.title?.label || "";
      const body = entry?.content?.label || "";
      const text = [title, body].filter(Boolean).join(" — ");
      if (text.length < 10) continue;

      const rating = parseInt(entry?.["im:rating"]?.label || "0");

      complaints.push({
        id: `as-${entry?.id?.label || Math.random().toString(36).slice(2, 8)}`,
        text: text.slice(0, 500),
        author: entry?.author?.name?.label || "App Store User",
        date: entry?.updated?.label?.split("T")[0] || new Date().toISOString().split("T")[0],
        channel: "appstore",
        rating: rating || undefined,
      });
    }
  } catch {
    // JSON parse failed
  }

  return complaints;
}

function parseAppStoreHtml(html: string): ScrapedComplaint[] {
  const complaints: ScrapedComplaint[] = [];

  const reviewRegex = /<div[^>]*class="[^"]*we-customer-review[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/g;
  const blocks = html.match(reviewRegex) || [];

  for (const block of blocks) {
    const titleMatch = block.match(/<h3[^>]*>([\s\S]*?)<\/h3>/);
    const bodyMatch = block.match(/<p[^>]*dir="ltr"[^>]*>([\s\S]*?)<\/p>/);

    const text = stripTags([titleMatch?.[1], bodyMatch?.[1]].filter(Boolean).join(" — "));
    if (text.length < 10) continue;

    complaints.push({
      id: `as-${Math.random().toString(36).slice(2, 8)}`,
      text: text.slice(0, 500),
      author: "App Store User",
      date: new Date().toISOString().split("T")[0],
      channel: "appstore",
    });
  }

  return complaints;
}

function stripTags(str: string): string {
  return (str || "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}
