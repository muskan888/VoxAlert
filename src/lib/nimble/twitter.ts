import { nimbleFetch } from "./client";
import type { ScrapedComplaint } from "../workflow/types";

export async function scrapeTwitter(brandName: string): Promise<ScrapedComplaint[]> {
  // X/Twitter doesn't have a public JSON API anymore.
  // Strategy: use Nimble to scrape Google search results for recent tweets about the brand.
  const query = encodeURIComponent(`site:twitter.com OR site:x.com "${brandName}" complaint OR issue OR problem OR worst OR terrible OR broken`);
  const googleUrl = `https://www.google.com/search?q=${query}&tbs=qdr:m&num=20`;

  try {
    const res = await nimbleFetch({ url: googleUrl, render: false });
    if (res.html_content) {
      const complaints = parseGoogleTwitterResults(res.html_content, brandName);
      if (complaints.length > 0) return complaints;
    }
  } catch {
    // continue to fallback
  }

  // Fallback: search via nitter-like public instances
  const nitterUrl = `https://nitter.net/search?f=tweets&q=${encodeURIComponent(brandName + " complaint")}&since=&until=&near=`;
  try {
    const res = await nimbleFetch({ url: nitterUrl, render: false });
    if (res.html_content) {
      return parseNitterResults(res.html_content);
    }
  } catch {
    // continue
  }

  // Final fallback: broader Google search for X posts
  const broadUrl = `https://www.google.com/search?q=${encodeURIComponent(`"${brandName}" (complaint OR frustrated OR disappointed OR refund OR scam) site:x.com`)}&num=15`;
  try {
    const res = await nimbleFetch({ url: broadUrl, render: false });
    if (res.html_content) {
      return parseGoogleTwitterResults(res.html_content, brandName);
    }
  } catch {
    // nothing worked
  }

  throw new Error(`Could not scrape X/Twitter for ${brandName}`);
}

function parseGoogleTwitterResults(html: string, brandName: string): ScrapedComplaint[] {
  const complaints: ScrapedComplaint[] = [];

  // Extract Google search result snippets
  const resultRegex = /<div[^>]*class="[^"]*(?:VwiC3b|s3v9rd|IsZvec|kb0PBd)[^"]*"[^>]*>([\s\S]*?)<\/div>/g;
  let match;
  let i = 0;

  while ((match = resultRegex.exec(html)) !== null) {
    const text = stripTags(match[1]);
    if (text.length > 20) {
      complaints.push({
        id: `tw-${Date.now()}-${i}`,
        text: text.slice(0, 500),
        author: extractTwitterAuthor(html, i) || "X User",
        date: new Date().toISOString().split("T")[0],
        channel: "twitter",
      });
      i++;
    }
  }

  // Also try h3 + snippet pairs
  if (complaints.length === 0) {
    const h3Regex = /<h3[^>]*>([\s\S]*?)<\/h3>/g;
    while ((match = h3Regex.exec(html)) !== null) {
      const title = stripTags(match[1]);
      if (title.length > 15 && (title.toLowerCase().includes("x.com") || title.toLowerCase().includes("twitter"))) {
        complaints.push({
          id: `tw-${Date.now()}-${i}`,
          text: title.slice(0, 500),
          author: "X User",
          date: new Date().toISOString().split("T")[0],
          channel: "twitter",
        });
        i++;
      }
    }
  }

  return complaints;
}

function parseNitterResults(html: string): ScrapedComplaint[] {
  const complaints: ScrapedComplaint[] = [];

  const tweetRegex = /<div[^>]*class="[^"]*tweet-content[^"]*"[^>]*>([\s\S]*?)<\/div>/g;
  const usernameRegex = /<a[^>]*class="[^"]*username[^"]*"[^>]*>([\s\S]*?)<\/a>/g;

  let match;
  let i = 0;
  const usernames: string[] = [];

  let umatch;
  while ((umatch = usernameRegex.exec(html)) !== null) {
    usernames.push(stripTags(umatch[1]));
  }

  while ((match = tweetRegex.exec(html)) !== null) {
    const text = stripTags(match[1]);
    if (text.length > 15) {
      complaints.push({
        id: `tw-${Date.now()}-${i}`,
        text: text.slice(0, 500),
        author: usernames[i] || "X User",
        date: new Date().toISOString().split("T")[0],
        channel: "twitter",
      });
      i++;
    }
  }

  return complaints;
}

function extractTwitterAuthor(html: string, index: number): string | null {
  const citeRegex = /<cite[^>]*>([\s\S]*?)<\/cite>/g;
  let match;
  let i = 0;
  while ((match = citeRegex.exec(html)) !== null) {
    if (i === index) {
      const cite = stripTags(match[1]);
      const userMatch = cite.match(/@\w+/) || cite.match(/x\.com\/(\w+)/) || cite.match(/twitter\.com\/(\w+)/);
      return userMatch ? userMatch[0] : null;
    }
    i++;
  }
  return null;
}

function stripTags(str: string): string {
  return (str || "")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ").trim();
}
