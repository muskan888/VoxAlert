from __future__ import annotations
import os
import json
from datetime import datetime, timezone
from api.core.clickhouse import ch_insert
from api.models import (
    Cluster, RouteDecision, GovernanceResult, AlertOutput, ActionType,
)


async def resolve_alerts(
    brand: str,
    cluster: Cluster,
    route: RouteDecision,
    governance: GovernanceResult,
) -> AlertOutput:
    now = datetime.now(timezone.utc).isoformat()
    draft = governance.redacted_draft
    actions_taken: list[dict] = []

    if not governance.approved:
        actions_taken.append({
            "type": "governance_block",
            "status": "blocked",
            "reason": "; ".join(governance.flags),
            "ts": now,
        })
        output = AlertOutput(
            cluster_id=cluster.cluster_id,
            theme=cluster.theme,
            brand=brand,
            actions_taken=actions_taken,
            status="blocked",
        )
        await _log_to_clickhouse(brand, cluster, route, output)
        return output

    result = await _execute_action(brand, cluster, draft, route)
    actions_taken.append(result)

    all_ok = all(a["status"] == "sent" for a in actions_taken)
    output = AlertOutput(
        cluster_id=cluster.cluster_id,
        theme=cluster.theme,
        brand=brand,
        actions_taken=actions_taken,
        status="sent" if all_ok else "partial",
    )
    await _log_to_clickhouse(brand, cluster, route, output)
    return output


TEAM_WEBHOOKS = {
    "engineering": "SLACK_WEBHOOK_ENGINEERING",
    "legal": "SLACK_WEBHOOK_LEGAL",
    "ops": "SLACK_WEBHOOK_OPS",
    "payments": "SLACK_WEBHOOK_PAYMENTS",
    "support": "SLACK_WEBHOOK_SUPPORT",
    "critical": "SLACK_WEBHOOK_CRITICAL",
    "firehose": "SLACK_WEBHOOK_FIREHOSE",
    "resolved": "SLACK_WEBHOOK_RESOLVED",
}

import re

def _resolve_team(themes: list[str]) -> str:
    joined = " ".join(themes).lower()
    if re.search(r"payment|billing|refund|charge|invoice|subscription", joined):
        return "payments"
    if re.search(r"gdpr|compliance|legal|privacy|data.deletion|regulation", joined):
        return "legal"
    if re.search(r"bug|crash|error|outage|sso|api|infrastructure|deploy|downtime", joined):
        return "engineering"
    if re.search(r"shipping|delivery|logistics|warehouse|inventory", joined):
        return "ops"
    return "support"


async def _execute_action(
    brand: str,
    cluster: Cluster,
    draft,
    route: RouteDecision,
) -> dict:
    import httpx
    now = datetime.now(timezone.utc).isoformat()

    all_themes = []
    for c in cluster.complaints:
        all_themes.extend(c.themes or [])
    team = _resolve_team(all_themes if all_themes else [cluster.theme])

    targets = [
        ("firehose", TEAM_WEBHOOKS["firehose"]),
        (team, TEAM_WEBHOOKS[team]),
    ]
    has_high = cluster.avg_severity.value == "high"
    if has_high:
        targets.append(("critical", TEAM_WEBHOOKS["critical"]))

    results = []
    message = draft.slack_message or f"Alert: {cluster.theme}"
    severity_emoji = {"high": "🔴", "medium": "🟠", "low": "🟡"}.get(cluster.avg_severity.value, "🟡")
    payload = {"text": f"{severity_emoji} *[{route.priority.upper()}] {cluster.theme}* — {cluster.count} complaints\n{message}"}

    async with httpx.AsyncClient(timeout=10) as client:
        for target_name, env_key in targets:
            url = os.environ.get(env_key, "")
            if not url:
                results.append({"channel": f"#{target_name}", "status": "skipped", "reason": f"{env_key} not set"})
                continue
            try:
                resp = await client.post(url, json=payload)
                results.append({"channel": f"#{target_name}", "status": "sent" if resp.status_code < 400 else "failed"})
            except Exception as e:
                results.append({"channel": f"#{target_name}", "status": "failed", "reason": str(e)[:100]})

    sent = [r for r in results if r["status"] == "sent"]
    return {
        "type": "slack",
        "status": "sent" if sent else "failed",
        "team": team,
        "channels": [r["channel"] for r in results],
        "sent_to": [r["channel"] for r in sent],
        "ts": now,
    }


async def _log_to_clickhouse(brand: str, cluster: Cluster, route: RouteDecision, output: AlertOutput):
    now = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    try:
        rows = []
        for action in output.actions_taken:
            rows.append({
                "brand": brand,
                "theme": cluster.theme,
                "cluster_id": cluster.cluster_id,
                "action_type": action.get("type", "unknown"),
                "status": action.get("status", "unknown"),
                "priority": route.priority,
                "complaint_count": cluster.count,
                "payload": json.dumps(action),
                "created_at": now,
            })
        if rows:
            await ch_insert("actions", rows)
    except Exception:
        pass
