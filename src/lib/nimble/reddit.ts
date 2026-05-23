import { nimbleFetch } from "./client";
import type { ScrapedComplaint } from "../workflow/types";

export async function scrapeReddit(url: string): Promise<ScrapedComplaint[]> {
  // Try Reddit JSON API directly first (no Nimble needed, avoids JS challenges)
  const jsonUrl = toJsonUrl(url);

  try {
    const res = await fetch(jsonUrl, {
      headers: { "User-Agent": "VoxAlert/1.0 (complaint-intelligence)" },
    });
    if (res.ok) {
      const text = await res.text();
      const complaints = parseRedditJson(text);
      if (complaints.length > 0) return complaints;
    }
  } catch {
    // direct fetch failed, try through Nimble
  }

  // Fallback: use Nimble to scrape old.reddit.com (simpler HTML)
  const oldRedditUrl = url.replace("www.reddit.com", "old.reddit.com");
  try {
    const res = await nimbleFetch({ url: oldRedditUrl, render: false });
    if (res.html_content) {
      const complaints = parseOldRedditHtml(res.html_content);
      if (complaints.length > 0) return complaints;
    }
  } catch {
    // continue
  }

  // Final: Nimble with render on regular Reddit
  const res = await nimbleFetch({ url, render: true });
  if (!res.html_content) throw new Error("No content returned for Reddit");
  return parseNewRedditHtml(res.html_content);
}

function toJsonUrl(url: string): string {
  let clean = url.replace(/\?.*$/, "").replace(/\/$/, "");
  if (clean.includes("/search")) {
    return url + (url.includes("?") ? "&" : "?") + "type=link&limit=25";
  }
  return clean + "/.json?limit=30&sort=new";
}

function parseRedditJson(raw: string): ScrapedComplaint[] {
  const complaints: ScrapedComplaint[] = [];

  try {
    let data = JSON.parse(raw);
    if (Array.isArray(data)) data = data[0];

    const posts = data?.data?.children || [];
    for (const post of posts) {
      const d = post?.data;
      if (!d || d.stickied) continue;

      const text = [d.title, d.selftext?.slice(0, 400)].filter(Boolean).join(" — ");
      if (text.length < 15) continue;

      complaints.push({
        id: `rd-${d.id || Math.random().toString(36).slice(2, 8)}`,
        text: text.slice(0, 500),
        author: d.author || "Reddit User",
        date: d.created_utc
          ? new Date(d.created_utc * 1000).toISOString().split("T")[0]
          : new Date().toISOString().split("T")[0],
        channel: "reddit",
        url: d.permalink ? `https://www.reddit.com${d.permalink}` : undefined,
      });
    }
  } catch {
    // JSON parse failed
  }

  return complaints;
}

function parseOldRedditHtml(html: string): ScrapedComplaint[] {
  const complaints: ScrapedComplaint[] = [];

  const linkRegex = /<a[^>]*class="[^"]*title[^"]*"[^>]*>([\s\S]*?)<\/a>/g;
  let match;
  while ((match = linkRegex.exec(html)) !== null) {
    const text = stripTags(match[1]);
    if (text.length > 10) {
      complaints.push({
        id: `rd-${Math.random().toString(36).slice(2, 8)}`,
        text: text.slice(0, 500),
        author: "Reddit User",
        date: new Date().toISOString().split("T")[0],
        channel: "reddit",
      });
    }
  }

  return complaints;
}

function parseNewRedditHtml(html: string): ScrapedComplaint[] {
  const complaints: ScrapedComplaint[] = [];

  const postRegex = /<shreddit-post[^>]*>([\s\S]*?)<\/shreddit-post>/g;
  const blocks = html.match(postRegex) || [];

  for (const block of blocks) {
    const titleMatch = block.match(/title="([^"]*)"/);
    const authorMatch = block.match(/author="([^"]*)"/);

    const title = titleMatch?.[1] || "";
    if (!title || title.length < 10) continue;

    complaints.push({
      id: `rd-${Math.random().toString(36).slice(2, 8)}`,
      text: decodeHtmlEntities(title).slice(0, 500),
      author: authorMatch?.[1] || "Reddit User",
      date: new Date().toISOString().split("T")[0],
      channel: "reddit",
    });
  }

  return complaints;
}

function stripTags(str: string): string {
  return (str || "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&#x27;/g, "'");
}
