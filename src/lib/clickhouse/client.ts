export interface ClickHouseConfig {
  url: string;
  user: string;
  password: string;
  database: string;
}

function getConfig(): ClickHouseConfig {
  const url = process.env.CLICKHOUSE_URL;
  if (!url) throw new Error("CLICKHOUSE_URL not configured");
  return {
    url,
    user: process.env.CLICKHOUSE_USER ?? "default",
    password: process.env.CLICKHOUSE_PASSWORD ?? "",
    database: process.env.CLICKHOUSE_DATABASE ?? "default",
  };
}

export interface QueryResult<T> {
  data: T[];
  rows: number;
  statistics: { elapsed: number; rows_read: number; bytes_read: number };
}

export async function chQuery<T = Record<string, unknown>>(
  query: string,
  params?: Record<string, string | number>,
): Promise<QueryResult<T>> {
  const cfg = getConfig();
  const authHeader = "Basic " + Buffer.from(`${cfg.user}:${cfg.password}`).toString("base64");

  let finalQuery = query;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      finalQuery = finalQuery.replaceAll(`{${k}:String}`, `'${String(v).replace(/'/g, "\\'")}'`);
      finalQuery = finalQuery.replaceAll(`{${k}:UInt64}`, String(v));
      finalQuery = finalQuery.replaceAll(`{${k}:Float64}`, String(v));
    }
  }

  const isSelect = /^\s*(SELECT|SHOW|DESCRIBE|EXISTS)/i.test(finalQuery);
  const body = isSelect ? `${finalQuery} FORMAT JSONEachRow` : finalQuery;

  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "X-ClickHouse-Database": cfg.database,
      "Content-Type": "text/plain",
    },
    body,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`ClickHouse error ${res.status}: ${text.slice(0, 300)}`);
  }

  if (!isSelect) {
    return { data: [] as T[], rows: 0, statistics: { elapsed: 0, rows_read: 0, bytes_read: 0 } };
  }

  const text = await res.text();
  const lines = text.trim().split("\n").filter(Boolean);
  const data = lines.map((l) => JSON.parse(l) as T);
  return { data, rows: data.length, statistics: { elapsed: 0, rows_read: data.length, bytes_read: 0 } };
}

export async function chInsert<T extends object>(
  table: string,
  rows: T[],
): Promise<void> {
  if (rows.length === 0) return;
  const cfg = getConfig();
  const authHeader = "Basic " + Buffer.from(`${cfg.user}:${cfg.password}`).toString("base64");

  const ndjson = rows.map((r) => JSON.stringify(r)).join("\n");

  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "X-ClickHouse-Database": cfg.database,
      "Content-Type": "text/plain",
    },
    body: `INSERT INTO ${table} FORMAT JSONEachRow\n${ndjson}`,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`ClickHouse INSERT error ${res.status}: ${text.slice(0, 300)}`);
  }
}

export async function chExec(query: string): Promise<void> {
  await chQuery(query);
}
