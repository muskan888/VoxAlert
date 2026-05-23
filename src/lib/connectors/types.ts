import type { ScrapedComplaint } from "../workflow/types";

export type ConnectorType = "csv" | "gmail";

export interface ConnectorResult {
  connector: ConnectorType;
  complaints: ScrapedComplaint[];
  meta: Record<string, string>;
}

export interface CsvRow {
  id: string;
  date: string;
  channel: string;
  author: string;
  text: string;
  rating: string;
  url: string;
}

export interface GmailMessage {
  id: string;
  threadId: string;
  snippet: string;
  from: string;
  subject: string;
  date: string;
  body: string;
}

export interface ConnectorConfig {
  type: ConnectorType;
  label: string;
  icon: string;
  description: string;
  connected: boolean;
}

export const CONNECTORS: ConnectorConfig[] = [
  {
    type: "csv",
    label: "CSV Upload",
    icon: "csv",
    description: "Import complaints from a CSV file — support tickets, survey exports, or CRM data dumps.",
    connected: false,
  },
  {
    type: "gmail",
    label: "Gmail",
    icon: "gmail",
    description: "Connect your support@ inbox to pull customer complaint emails automatically.",
    connected: false,
  },
];
