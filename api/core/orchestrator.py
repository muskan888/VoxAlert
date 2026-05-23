from __future__ import annotations
import asyncio
from typing import AsyncGenerator
from api.models import (
    Complaint, Cluster, PipelineEvent, AlertOutput,
)
from api.agents.classify import classify_complaints
from api.agents.cluster import cluster_complaints
from api.agents.trend import detect_trends
from api.agents.root_cause import analyze_root_cause
from api.agents.route import route_alert
from api.agents.draft import draft_messages
from api.agents.govern import govern_draft
from api.agents.resolve import resolve_alerts


def _evt(node_id: str, status: str, message: str = "", meta: dict | None = None) -> PipelineEvent:
    return PipelineEvent(type="node_update", node_id=node_id, status=status, message=message, meta=meta)


async def run_pipeline(brand: str, complaints: list[Complaint]) -> AsyncGenerator[PipelineEvent, None]:
    yield PipelineEvent(type="log", message=f"Pipeline started for {brand} with {len(complaints)} complaints")

    # 1. Classify
    yield _evt("classify", "running", f"Classifying {len(complaints)} complaints")
    try:
        classified = await classify_complaints(complaints)
        yield _evt("classify", "complete", f"Classified {len(classified)} complaints")
    except Exception as e:
        yield _evt("classify", "error", str(e))
        yield PipelineEvent(type="error", message=f"Classification failed: {e}")
        return

    # 2. Cluster
    yield _evt("cluster", "running", f"Clustering {len(classified)} complaints")
    try:
        clusters = await cluster_complaints(classified)
        yield _evt("cluster", "complete", f"Found {len(clusters)} clusters")
    except Exception as e:
        yield _evt("cluster", "error", str(e))
        yield PipelineEvent(type="error", message=f"Clustering failed: {e}")
        return

    # 3. Fan-out: per cluster, run Trend + RootCause in parallel, then Route → Draft → Govern
    yield PipelineEvent(type="log", message=f"Fan-out: processing {len(clusters)} clusters in parallel")

    async def process_cluster(cluster: Cluster) -> tuple[AlertOutput | None, list[PipelineEvent]]:
        events: list[PipelineEvent] = []
        cid = f"c{cluster.cluster_id}"

        # Trend + RootCause in parallel
        events.append(_evt(f"trend-{cid}", "running", f"Detecting trends for '{cluster.theme}'"))
        events.append(_evt(f"root_cause-{cid}", "running", f"Analyzing root cause for '{cluster.theme}'"))

        trend_task = asyncio.create_task(detect_trends(brand, [cluster]))
        rc_task = asyncio.create_task(analyze_root_cause(cluster))

        try:
            trends = await trend_task
            trend = trends[0] if trends else None
        except Exception as e:
            events.append(_evt(f"trend-{cid}", "error", str(e)))
            trend = None
        else:
            events.append(_evt(f"trend-{cid}", "complete",
                               f"z={trend.z_score}, spike={trend.is_spike}" if trend else "no trend"))

        try:
            root_cause = await rc_task
        except Exception as e:
            events.append(_evt(f"root_cause-{cid}", "error", str(e)))
            root_cause = None
        else:
            events.append(_evt(f"root_cause-{cid}", "complete",
                               f"confidence={root_cause.confidence}"))

        if not trend or not root_cause:
            events.append(PipelineEvent(type="log", message=f"Skipping cluster '{cluster.theme}' — missing trend/root_cause"))
            return None, events

        # Route
        events.append(_evt(f"route-{cid}", "running"))
        try:
            route = await route_alert(brand, cluster, trend, root_cause)
            events.append(_evt(f"route-{cid}", "complete",
                               f"actions={[a.value for a in route.actions]}, priority={route.priority}"))
        except Exception as e:
            events.append(_evt(f"route-{cid}", "error", str(e)))
            return None, events

        # Draft
        events.append(_evt(f"draft-{cid}", "running"))
        try:
            draft = await draft_messages(brand, cluster, trend, root_cause, route)
            events.append(_evt(f"draft-{cid}", "complete"))
        except Exception as e:
            events.append(_evt(f"draft-{cid}", "error", str(e)))
            return None, events

        # Govern
        events.append(_evt(f"govern-{cid}", "running"))
        try:
            governance = await govern_draft(draft)
            events.append(_evt(f"govern-{cid}", "complete",
                               f"approved={governance.approved}, flags={len(governance.flags)}"))
        except Exception as e:
            events.append(_evt(f"govern-{cid}", "error", str(e)))
            return None, events

        # Resolve
        events.append(_evt(f"resolve-{cid}", "running"))
        try:
            output = await resolve_alerts(brand, cluster, route, governance)
            events.append(_evt(f"resolve-{cid}", "complete", f"status={output.status}"))
        except Exception as e:
            events.append(_evt(f"resolve-{cid}", "error", str(e)))
            return None, events

        return output, events

    tasks = [asyncio.create_task(process_cluster(c)) for c in clusters]
    results = await asyncio.gather(*tasks)

    all_outputs: list[AlertOutput] = []
    for output, events in results:
        for evt in events:
            yield evt
        if output:
            all_outputs.append(output)

    yield PipelineEvent(
        type="complete",
        message=f"Pipeline finished: {len(all_outputs)} alerts processed",
        meta={"alert_count": str(len(all_outputs)), "cluster_count": str(len(clusters))},
    )
