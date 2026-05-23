import { chatCompletion } from "./openrouter";
import type { SourceUrls } from "../workflow/types";

export async function findSourceUrls(brandName: string): Promise<SourceUrls> {
  const prompt = `You are a research assistant. Given a brand/company name, return the most likely URLs for their customer complaint/review pages.

Brand: "${brandName}"

Return a JSON object with these keys (use null if you can't determine a URL):
- reddit: A subreddit or Reddit search URL where customers discuss this brand (format: https://www.reddit.com/r/SUBREDDIT/ or https://www.reddit.com/search/?q=BRAND+complaints)
- twitter: The brand name to search on X/Twitter (just the brand name string, not a URL — we'll build the search)
- bbb: The Better Business Bureau profile URL (format: https://www.bbb.org/us/STATE/CITY/profile/CATEGORY/BUSINESS-NAME-XXXX-XXXXXXX)
- google: The brand name to search Google Reviews for (just the brand name string)
- appstore: The Apple App Store page if the brand has a mobile app (format: https://apps.apple.com/us/app/APP-NAME/idNUMBER)

Rules:
- For Reddit, prefer the brand's official subreddit if one exists, otherwise use a search URL
- For Twitter, just return the brand name as a string (e.g., "Airbnb")
- For BBB, return the full BBB profile URL if you know it, otherwise null
- For Google, just return the brand name as a string
- For App Store, only include if the brand has a well-known iOS app
- Return ONLY valid JSON, no markdown, no explanation

Example for "Airbnb":
{"reddit":"https://www.reddit.com/r/AirBnB/","twitter":"Airbnb","bbb":"https://www.bbb.org/us/ca/san-francisco/profile/vacation-rentals/airbnb-inc-1116-462427","google":"Airbnb","appstore":"https://apps.apple.com/us/app/airbnb/id401626263"}`;

  const response = await chatCompletion([
    { role: "system", content: "You return only valid JSON. No markdown fences, no explanation." },
    { role: "user", content: prompt },
  ]);

  const cleaned = response.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();

  try {
    const parsed = JSON.parse(cleaned);
    return {
      reddit: parsed.reddit || undefined,
      twitter: parsed.twitter || undefined,
      bbb: parsed.bbb || undefined,
      google: parsed.google || undefined,
      appstore: parsed.appstore || undefined,
    };
  } catch {
    throw new Error(`Failed to parse source URLs from LLM response: ${cleaned}`);
  }
}
