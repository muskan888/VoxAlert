from __future__ import annotations
import os
import json
from base64 import b64encode
import httpx


def _config() -> tuple[str, str]:
    url = os.environ.get("CLICKHOUSE_URL", "")
    if not url:
        raise RuntimeError("CLICKHOUSE_URL not set")
    user = os.environ.get("CLICKHOUSE_USER", "default")
    password = os.environ.get("CLICKHOUSE_PASSWORD", "")
    auth = b64encode(f"{user}:{password}".encode()).decode()
    db = os.environ.get("CLICKHOUSE_DATABASE", "default")
    return url, auth, db


async def ch_query(query: str, params: dict[str, str | int | float] | None = None) -> list[dict]:
    url, auth, db = _config()

    final = query
    if params:
        for k, v in params.items():
            if isinstance(v, str):
                escaped = v.replace("'", "\\'")
                final = final.replace(f"{{{k}:String}}", f"'{escaped}'")
            else:
                final = final.replace(f"{{{k}:UInt64}}", str(v))
                final = final.replace(f"{{{k}:Float64}}", str(v))

    is_select = final.strip().upper().startswith(("SELECT", "SHOW", "DESCRIBE", "EXISTS"))
    body = f"{final} FORMAT JSONEachRow" if is_select else final

    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(
            url,
            headers={
                "Authorization": f"Basic {auth}",
                "X-ClickHouse-Database": db,
                "Content-Type": "text/plain",
            },
            content=body,
        )
        if resp.status_code >= 400:
            raise RuntimeError(f"CH error {resp.status_code}: {resp.text[:300]}")

    if not is_select:
        return []

    lines = resp.text.strip().split("\n")
    return [json.loads(line) for line in lines if line.strip()]


async def ch_insert(table: str, rows: list[dict]) -> None:
    if not rows:
        return
    url, auth, db = _config()
    ndjson = "\n".join(json.dumps(r) for r in rows)
    body = f"INSERT INTO {table} FORMAT JSONEachRow\n{ndjson}"

    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(
            url,
            headers={
                "Authorization": f"Basic {auth}",
                "X-ClickHouse-Database": db,
                "Content-Type": "text/plain",
            },
            content=body,
        )
        if resp.status_code >= 400:
            raise RuntimeError(f"CH INSERT error {resp.status_code}: {resp.text[:300]}")
