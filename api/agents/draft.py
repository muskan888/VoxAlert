from __future__ import annotations
from api.core.llm import chat_json
from api.models import (
    Cluster, TrendResult, RootCauseResult, RouteDecision, DraftResult, ActionType,
)


async def draft_messages(
    brand: str,
    cluster: Cluster,
    trend: TrendResult,
    root_cause: RootCauseResult,
    route: RouteDecision,
) -> DraftResult:
    samples = "\n".join(
        f'- ({c.channel}) {c.author}: "{c.text[:200]}"'
        for c in cluster.complaints[:5]
    )

    prompt = (
        f"Draft alert messages for the following complaint cluster.\n\n"
        f"Brand: {brand}\n"
        f'Theme: "{cluster.theme}"\n'
        f"Count: {cluster.count}\n"
        f"Priority: {route.priority}\n"
        f"Is spike: {trend.is_spike} (z-score: {trend.z_score})\n"
        f'Root cause: "{root_cause.root_cause}"\n'
        f"Actions to draft for: {[a.value for a in route.actions]}\n\n"
        f"Sample complaints:\n{samples}\n\n"
        f"Draft the following messages:\n"
    )

    prompt += 'Return JSON with: {"slack_message": string (2-3 sentences, include emoji, urgent tone for critical)}'

    try:
        result = await chat_json(
            [
                {"role": "system", "content": "Return only valid JSON objects."},
                {"role": "user", "content": prompt},
            ],
            max_tokens=1024,
        )
        return DraftResult(
            cluster_id=cluster.cluster_id,
            slack_message=result.get("slack_message"),
            linear_title=result.get("linear_title"),
            linear_body=result.get("linear_body"),
            statuspage_title=result.get("statuspage_title"),
            statuspage_body=result.get("statuspage_body"),
        )
    except Exception:
        fallback_msg = (
            f"🚨 [{route.priority.upper()}] {cluster.theme} — "
            f"{cluster.count} complaints detected. "
            f"Root cause: {root_cause.root_cause}"
        )
        return DraftResult(
            cluster_id=cluster.cluster_id,
            slack_message=fallback_msg,
            linear_title=f"[{brand}] {cluster.theme} — {cluster.count} complaints",
            linear_body=f"Root cause: {root_cause.root_cause}\n\nPriority: {route.priority}",
            statuspage_title=f"Investigating: {cluster.theme}",
            statuspage_body=f"We are investigating reports related to {cluster.theme}.",
        )
