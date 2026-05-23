import { chQuery, chInsert } from "./client";

export interface ActionRow {
  action_id: string;
  alert_id: string;
  action_type: "slack" | "linear" | "statuspage";
  target: string;
  payload: string;
  external_id: string;
  status: "sent" | "skipped" | "error";
  sent_at: string;
}

export interface AlertRow {
  alert_id: string;
  brand: string;
  theme: string;
  z_score: number;
  severity: "low" | "medium" | "high";
  owner_team: string;
  root_cause_hint: string;
  status: "open" | "resolved";
  created_at: string;
  resolved_at: string;
}

export interface ComplaintRow {
  id: string;
  brand: string;
  channel: string;
  theme: string;
  severity: string;
  url: string;
  text: string;
  author: string;
  received_at: string;
}

export interface BrandRow {
  brand_id: string;
  name: string;
  active: number;
  last_scraped_at: string;
}

export async function logAction(row: ActionRow): Promise<void> {
  await chInsert("actions", [row]);
}

export async function hasBeenSent(alertId: string, actionType: string): Promise<boolean> {
  const result = await chQuery<{ cnt: string }>(
    `SELECT count() AS cnt FROM actions WHERE alert_id = {alertId:String} AND action_type = {actionType:String} AND status = 'sent'`,
    { alertId, actionType },
  );
  return result.data.length > 0 && Number(result.data[0].cnt) > 0;
}

export async function getRecentActions(alertId: string): Promise<ActionRow[]> {
  const result = await chQuery<ActionRow>(
    `SELECT * FROM actions WHERE alert_id = {alertId:String} ORDER BY sent_at DESC LIMIT 20`,
    { alertId },
  );
  return result.data;
}

export async function insertAlert(row: AlertRow): Promise<void> {
  await chInsert("alerts", [row]);
}

export async function getAlert(alertId: string): Promise<AlertRow | null> {
  const result = await chQuery<AlertRow>(
    `SELECT * FROM alerts WHERE alert_id = {alertId:String} ORDER BY created_at DESC LIMIT 1`,
    { alertId },
  );
  return result.data[0] ?? null;
}

export async function resolveAlert(alertId: string): Promise<void> {
  await chQuery(
    `ALTER TABLE alerts UPDATE status = 'resolved', resolved_at = now() WHERE alert_id = {alertId:String}`,
    { alertId },
  );
}

export async function insertComplaints(rows: ComplaintRow[]): Promise<void> {
  if (rows.length === 0) return;
  await chInsert("complaints", rows);
}

export async function getThemeHourlyVolume(
  brand: string,
  theme: string,
  hoursBack: number,
): Promise<{ hour: string; count: string }[]> {
  const result = await chQuery<{ hour: string; count: string }>(
    `SELECT toStartOfHour(received_at) AS hour, count() AS count
     FROM complaints
     WHERE brand = {brand:String} AND theme = {theme:String}
       AND received_at >= now() - INTERVAL {hoursBack:UInt64} HOUR
     GROUP BY hour ORDER BY hour`,
    { brand, theme, hoursBack },
  );
  return result.data;
}

export async function getActiveBrands(): Promise<BrandRow[]> {
  const result = await chQuery<BrandRow>(
    `SELECT * FROM brands WHERE active = 1`,
  );
  return result.data;
}

export async function getAllActions(limit = 50): Promise<ActionRow[]> {
  const result = await chQuery<ActionRow>(
    `SELECT * FROM actions ORDER BY sent_at DESC LIMIT {limit:UInt64}`,
    { limit },
  );
  return result.data;
}

export async function getAlertById(alertId: string): Promise<AlertRow | null> {
  return getAlert(alertId);
}
