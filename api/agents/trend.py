from __future__ import annotations
import math
from api.core.clickhouse import ch_query
from api.models import Cluster, TrendResult


async def detect_trends(brand: str, clusters: list[Cluster]) -> list[TrendResult]:
    results: list[TrendResult] = []

    for cluster in clusters:
        trend = await _check_spike(brand, cluster)
        results.append(trend)

    return results


async def _check_spike(brand: str, cluster: Cluster) -> TrendResult:
    theme = cluster.theme

    try:
        rows = await ch_query(
            """
            SELECT
                toStartOfHour(received_at) AS hour,
                count() AS cnt
            FROM complaints
            WHERE brand = {brand:String}
              AND theme = {theme:String}
              AND received_at >= now() - INTERVAL 336 HOUR
            GROUP BY hour
            ORDER BY hour
            """,
            {"brand": brand, "theme": theme},
        )
    except Exception:
        return TrendResult(
            cluster_id=cluster.cluster_id,
            theme=theme,
            z_score=0.0,
            recent_count=cluster.count,
            baseline_avg=0.0,
            is_spike=cluster.count >= 5,
        )

    if len(rows) < 3:
        return TrendResult(
            cluster_id=cluster.cluster_id,
            theme=theme,
            z_score=0.0,
            recent_count=cluster.count,
            baseline_avg=0.0,
            is_spike=cluster.count >= 5,
        )

    counts = [float(r.get("cnt", 0)) for r in rows]
    baseline = counts[:-1] if len(counts) > 1 else counts
    recent = float(counts[-1]) + cluster.count

    avg = sum(baseline) / len(baseline)
    variance = sum((x - avg) ** 2 for x in baseline) / len(baseline)
    stddev = math.sqrt(variance) if variance > 0 else 0.0

    z_score = (recent - avg) / stddev if stddev > 0 else 0.0
    is_spike = z_score > 3 or recent > avg * 1.5

    return TrendResult(
        cluster_id=cluster.cluster_id,
        theme=theme,
        z_score=round(z_score, 2),
        recent_count=int(recent),
        baseline_avg=round(avg, 2),
        is_spike=is_spike,
    )
