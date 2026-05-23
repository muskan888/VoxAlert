from __future__ import annotations
from api.core.llm import chat_json
from api.models import Cluster, RootCauseResult


async def analyze_root_cause(cluster: Cluster) -> RootCauseResult:
    samples = cluster.complaints[:10]
    channel_summary = ", ".join(f"{k}: {v}" for k, v in cluster.channels.items())

    prompt = (
        f'Analyze the root cause of this complaint cluster.\n\n'
        f'Theme: "{cluster.theme}"\n'
        f'Complaint count: {cluster.count}\n'
        f'Channels: {channel_summary}\n\n'
        f'Sample complaints:\n'
        + "\n".join(
            f'[{i}] ({c.channel}) {c.author}: "{c.text[:250]}"'
            for i, c in enumerate(samples)
        )
        + "\n\nReturn JSON: {root_cause: string (1-2 sentences), confidence: float 0-1, evidence: [string, string, ...] (up to 3 key evidence quotes)}"
    )

    try:
        result = await chat_json(
            [
                {"role": "system", "content": "Return only valid JSON objects."},
                {"role": "user", "content": prompt},
            ],
            max_tokens=512,
        )
        return RootCauseResult(
            cluster_id=cluster.cluster_id,
            theme=cluster.theme,
            root_cause=result.get("root_cause", "Unable to determine"),
            confidence=float(result.get("confidence", 0.5)),
            evidence=result.get("evidence", [])[:3],
        )
    except Exception:
        return RootCauseResult(
            cluster_id=cluster.cluster_id,
            theme=cluster.theme,
            root_cause="Root cause analysis failed — review complaints manually.",
            confidence=0.0,
            evidence=[],
        )
