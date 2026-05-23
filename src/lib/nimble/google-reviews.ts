import { nimbleFetch } from "./client";
import type { ScrapedComplaint } from "../workflow/types";

export async function scrapeGoogleReviews(brandName: string): Promise<ScrapedComplaint[]> {
  // Google Reviews don't have a direct public page we can hit.
  // Strategy: scrape Google search for reviews/complaints about the brand,
  // and also try Google Maps place results.

  // Approach 1: Google search for brand complaints/reviews
  const query = encodeURIComponent(`"${brandName}" reviews (complaint OR terrible OR worst OR disappointed OR refund OR scam OR problem)`);
  const googleUrl = `https://www.google.com/search?q=${query}&num=20&tbs=qdr:m`;

  try {
    const res = await nimbleFetch({ url: googleUrl, render: false });
    if (res.html_content) {
      const complaints = parseGoogleSearchResults(res.html_content);
      if (complaints.length > 0) return complaints;
    }
  } catch {
    // continue
  }

  // Approach 2: Google Maps search
  const mapsQuery = encodeURIComponent(brandName);
  const mapsUrl = `https://www.google.com/maps/search/${mapsQuery}`;

  try {
    const res = await nimbleFetch({ url: mapsUrl, render: true });
    if (res.html_content) {
      const complaints = parseGoogleMapsReviews(res.html_content);
      if (complaints.length > 0) return complaints;
    }
  } catch {
    // continue
  }

  // Approach 3: broader review aggregation search
  const broadUrl = `https://www.google.com/search?q=${encodeURIComponent(`${brandName} customer reviews complaints 2024 2025`)}&num=20`;
  try {
    const res = await nimbleFetch({ url: broadUrl, render: false });
    if (res.html_content) {
      return parseGoogleSearchResults(res.html_content);
    }
  } catch {
    // nothing worked
  }

  throw new Error(`Could not scrape Google Reviews for ${brandName}`);
}

function parseGoogleSearchResults(html: string): ScrapedComplaint[] {
  const complaints: ScrapedComplaint[] = [];

  // Google search snippets
  const snippetRegex = /<div[^>]*class="[^"]*(?:VwiC3b|IsZvec|kb0PBd|s3v9rd)[^"]*"[^>]*>([\s\S]*?)<\/div>/g;
  let match;
  let i = 0;

  while ((match = snippetRegex.exec(html)) !== null) {
    const text = stripTags(match[1]);
    if (text.length > 30 && text.length < 1000) {
      complaints.push({
        id: `gr-${Date.now()}-${i}`,
        text: text.slice(0, 500),
        author: "Google User",
        date: extractDate(text) || new Date().toISOString().split("T")[0],
        channel: "google",
      });
      i++;
    }
  }

  // Also extract from review star snippets
  const reviewSnippetRegex = /<span[^>]*class="[^"]*(?:review-snippet|hMKBUe)[^"]*"[^>]*>([\s\S]*?)<\/span>/g;
  while ((match = reviewSnippetRegex.exec(html)) !== null) {
    const text = stripTags(match[1]);
    if (text.length > 20) {
      complaints.push({
        id: `gr-${Date.now()}-${i}`,
        text: text.slice(0, 500),
        author: "Google Reviewer",
        date: new Date().toISOString().split("T")[0],
        channel: "google",
      });
      i++;
    }
  }

  return complaints;
}

function parseGoogleMapsReviews(html: string): ScrapedComplaint[] {
  const complaints: ScrapedComplaint[] = [];

  // Google Maps review text
  const reviewRegex = /<span[^>]*class="[^"]*(?:wiI7pd|review-full-text)[^"]*"[^>]*>([\s\S]*?)<\/span>/g;
  const authorRegex = /<div[^>]*class="[^"]*(?:d4r55|reviewer)[^"]*"[^>]*>([\s\S]*?)<\/div>/g;

  const authors: string[] = [];
  let amatch;
  while ((amatch = authorRegex.exec(html)) !== null) {
    authors.push(stripTags(amatch[1]));
  }

  let match;
  let i = 0;
  while ((match = reviewRegex.exec(html)) !== null) {
    const text = stripTags(match[1]);
    if (text.length > 15) {
      complaints.push({
        id: `gr-${Date.now()}-${i}`,
        text: text.slice(0, 500),
        author: authors[i] || "Google Reviewer",
        date: new Date().toISOString().split("T")[0],
        channel: "google",
        rating: extractStarRating(html, i),
      });
      i++;
    }
  }

  return complaints;
}

function extractDate(text: string): string | null {
  const dateMatch = text.match(/(\w+ \d{1,2}, \d{4})/) || text.match(/(\d{4}-\d{2}-\d{2})/);
  if (dateMatch) {
    try {
      return new Date(dateMatch[1]).toISOString().split("T")[0];
    } catch {
      return null;
    }
  }
  return null;
}

function extractStarRating(html: string, index: number): number | undefined {
  const ratingRegex = /aria-label="(\d) star/g;
  let match;
  let i = 0;
  while ((match = ratingRegex.exec(html)) !== null) {
    if (i === index) return parseInt(match[1]);
    i++;
  }
  return undefined;
}

function stripTags(str: string): string {
  return (str || "")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ").trim();
}
