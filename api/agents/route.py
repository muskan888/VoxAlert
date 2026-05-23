from __future__ import annotations
from api.core.llm import chat_json
from api.models import Cluster, TrendResult, RootCauseResult, RouteDecision, ActionType


async def route_alert(
    brand: str,
    cluster: Cluster,
    trend: TrendResult,
    root_cause: RootCauseResult,
) -> RouteDecision:
    channel_summary = ", ".join(f"{k}: {v}" for k, v in cluster.channels.items())

    prompt = (
        f"Decide how to route this complaint cluster alert.\n\n"
        f"Brand: {brand}\n"
        f'Theme: "{cluster.theme}"\n'
        f"Complaint count: {cluster.count}\n"
        f"Average severity: {cluster.avg_severity.value}\n"
        f"Channels: {channel_summary}\n"
        f"Is spike: {trend.is_spike} (z-score: {trend.z_score})\n"
        f'Root cause: "{root_cause.root_cause}" (confidence: {root_cause.confidence})\n\n'
        f"Decide:\n"
        f'1. priority: "critical", "high", "medium", or "low"\n'
        f"2. reasoning: 1 sentence explaining the routing decision\n\n"
        f"Rules:\n"
        f"- critical/high severity spikes → critical priority\n"
        f"- medium severity spikes → high priority\n"
        f"- low severity or no spike → medium priority\n\n"
        f"Return JSON: {{priority: string, reasoning: string}}"
    )

    try:
        result = await chat_json(
            [
                {"role": "system", "content": "Return only valid JSON objects."},
                {"role": "user", "content": prompt},
            ],
            max_tokens=256,
        )
        priority = result.get("priority", "medium")
        if priority not in {"critical", "high", "medium", "low"}:
            priority = "medium"

        return RouteDecision(
            cluster_id=cluster.cluster_id,
            actions=[ActionType.slack],
            priority=priority,
            reasoning=result.get("reasoning", "Default routing applied."),
        )
    except Exception:
        return RouteDecision(
            cluster_id=cluster.cluster_id,
            actions=[ActionType.slack],
            priority="high" if trend.is_spike else "medium",
            reasoning="Fallback routing based on severity and spike detection.",
        )
