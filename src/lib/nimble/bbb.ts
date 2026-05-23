import { nimbleFetch } from "./client";
import type { ScrapedComplaint } from "../workflow/types";

export async function scrapeBBB(url: string): Promise<ScrapedComplaint[]> {
  // BBB complaint pages: scrape the complaints/reviews listing
  const complaintsUrl = url.includes("/complaints") ? url : `${url.replace(/\/$/, "")}/complaints`;

  try {
    const res = await nimbleFetch({ url: complaintsUrl, render: true });
    if (res.html_content) {
      const complaints = parseBBBHtml(res.html_content);
      if (complaints.length > 0) return complaints;
    }
  } catch {
    // try reviews page instead
  }

  // Try the customer reviews page
  const reviewsUrl = url.includes("/customer-reviews") ? url : `${url.replace(/\/$/, "")}/customer-reviews`;
  try {
    const res = await nimbleFetch({ url: reviewsUrl, render: true });
    if (res.html_content) {
      const complaints = parseBBBReviewsHtml(res.html_content);
      if (complaints.length > 0) return complaints;
    }
  } catch {
    // continue
  }

  // Fallback: Google search for BBB complaints
  const brandMatch = url.match(/\/profile\/[^/]+\/[^/]+\/([^/]+)/);
  const brandSlug = brandMatch?.[1] || url.split("/").pop() || "";
  const googleUrl = `https://www.google.com/search?q=site:bbb.org+"${brandSlug.replace(/-/g, " ")}"+complaints&num=15`;

  try {
    const res = await nimbleFetch({ url: googleUrl, render: false });
    if (res.html_content) {
      return parseGoogleBBBSnippets(res.html_content);
    }
  } catch {
    // nothing worked
  }

  throw new Error(`Could not scrape BBB for ${url}`);
}

function parseBBBHtml(html: string): ScrapedComplaint[] {
  const complaints: ScrapedComplaint[] = [];

  // BBB complaint text blocks
  const complaintRegex = /<div[^>]*class="[^"]*complaint-text[^"]*"[^>]*>([\s\S]*?)<\/div>/g;
  const dateRegex = /<span[^>]*class="[^"]*complaint-date[^"]*"[^>]*>([\s\S]*?)<\/span>/g;

  let match;
  let i = 0;
  const dates: string[] = [];

  let dmatch;
  while ((dmatch = dateRegex.exec(html)) !== null) {
    dates.push(stripTags(dmatch[1]));
  }

  while ((match = complaintRegex.exec(html)) !== null) {
    const text = stripTags(match[1]);
    if (text.length > 20) {
      complaints.push({
        id: `bbb-${Date.now()}-${i}`,
        text: text.slice(0, 500),
        author: "BBB Complainant",
        date: dates[i] || new Date().toISOString().split("T")[0],
        channel: "bbb",
      });
      i++;
    }
  }

  // Try alternative selectors
  if (complaints.length === 0) {
    const altRegex = /<p[^>]*class="[^"]*(?:body|content|text|description)[^"]*"[^>]*>([\s\S]*?)<\/p>/g;
    while ((match = altRegex.exec(html)) !== null) {
      const text = stripTags(match[1]);
      if (text.length > 40 && text.length < 2000) {
        complaints.push({
          id: `bbb-${Date.now()}-${i}`,
          text: text.slice(0, 500),
          author: "BBB Complainant",
          date: new Date().toISOString().split("T")[0],
          channel: "bbb",
        });
        i++;
      }
    }
  }

  return complaints;
}

function parseBBBReviewsHtml(html: string): ScrapedComplaint[] {
  const complaints: ScrapedComplaint[] = [];

  const reviewRegex = /<div[^>]*class="[^"]*(?:review-text|review-content|customer-review)[^"]*"[^>]*>([\s\S]*?)<\/div>/g;
  let match;
  let i = 0;

  while ((match = reviewRegex.exec(html)) !== null) {
    const text = stripTags(match[1]);
    if (text.length > 20) {
      complaints.push({
        id: `bbb-${Date.now()}-${i}`,
        text: text.slice(0, 500),
        author: "BBB Reviewer",
        date: new Date().toISOString().split("T")[0],
        channel: "bbb",
      });
      i++;
    }
  }

  return complaints;
}

function parseGoogleBBBSnippets(html: string): ScrapedComplaint[] {
  const complaints: ScrapedComplaint[] = [];

  const snippetRegex = /<div[^>]*class="[^"]*(?:VwiC3b|IsZvec|kb0PBd)[^"]*"[^>]*>([\s\S]*?)<\/div>/g;
  let match;
  let i = 0;

  while ((match = snippetRegex.exec(html)) !== null) {
    const text = stripTags(match[1]);
    if (text.length > 30) {
      complaints.push({
        id: `bbb-g-${Date.now()}-${i}`,
        text: text.slice(0, 500),
        author: "BBB (via Google)",
        date: new Date().toISOString().split("T")[0],
        channel: "bbb",
      });
      i++;
    }
  }

  return complaints;
}

function stripTags(str: string): string {
  return (str || "")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ").trim();
}
