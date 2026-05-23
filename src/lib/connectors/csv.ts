import type { ScrapedComplaint } from "../workflow/types";

export function parseCsvText(csvText: string): ScrapedComplaint[] {
  const lines = csvText.trim().split("\n");
  if (lines.length < 2) return [];

  const headerLine = lines[0];
  const headers = parseCsvLine(headerLine).map((h) => h.toLowerCase().trim());

  const idIdx = headers.indexOf("id");
  const dateIdx = headers.indexOf("date");
  const channelIdx = headers.indexOf("channel");
  const authorIdx = headers.indexOf("author");
  const textIdx = headers.indexOf("text");
  const ratingIdx = headers.indexOf("rating");
  const urlIdx = headers.indexOf("url");

  if (textIdx === -1) {
    throw new Error("CSV must have a 'text' column");
  }

  const complaints: ScrapedComplaint[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const fields = parseCsvLine(line);
    const text = fields[textIdx]?.trim();
    if (!text) continue;

    const id = (idIdx >= 0 ? fields[idIdx]?.trim() : "") || `csv-import-${i}`;
    const date = (dateIdx >= 0 ? fields[dateIdx]?.trim() : "") || new Date().toISOString();
    const channel = (channelIdx >= 0 ? fields[channelIdx]?.trim() : "") || "csv";
    const author = (authorIdx >= 0 ? fields[authorIdx]?.trim() : "") || `Row ${i}`;
    const ratingStr = ratingIdx >= 0 ? fields[ratingIdx]?.trim() : "";
    const rating = ratingStr ? parseInt(ratingStr, 10) : undefined;
    const url = (urlIdx >= 0 ? fields[urlIdx]?.trim() : "") || undefined;

    const mappedChannel = mapChannel(channel);

    complaints.push({
      id,
      text: text.slice(0, 1000),
      author,
      date,
      channel: mappedChannel,
      rating: Number.isFinite(rating) ? rating : undefined,
      url: url || undefined,
    });
  }

  return complaints;
}

function mapChannel(raw: string): ScrapedComplaint["channel"] {
  const lower = raw.toLowerCase();
  if (lower.includes("reddit")) return "reddit";
  if (lower.includes("twitter") || lower.includes("x.com")) return "twitter";
  if (lower.includes("bbb")) return "bbb";
  if (lower.includes("google")) return "google";
  if (lower.includes("app store") || lower.includes("appstore")) return "appstore";
  if (lower.includes("trustpilot")) return "trustpilot";
  return "google";
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const next = line[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        current += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        current += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        fields.push(current);
        current = "";
      } else {
        current += char;
      }
    }
  }

  fields.push(current);
  return fields;
}
