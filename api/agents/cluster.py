from __future__ import annotations
import numpy as np
from api.core.llm import embed_texts
from api.models import Complaint, Cluster, Severity


async def cluster_complaints(complaints: list[Complaint]) -> list[Cluster]:
    if len(complaints) < 2:
        if complaints:
            theme = complaints[0].themes[0] if complaints[0].themes else "general"
            return [_build_cluster(0, theme, complaints)]
        return []

    texts = [c.text[:500] for c in complaints]
    embeddings = await embed_texts(texts)

    for c, emb in zip(complaints, embeddings):
        c.embedding = emb

    labels = _simple_cluster(embeddings, min_cluster_size=2)

    groups: dict[int, list[Complaint]] = {}
    for c, label in zip(complaints, labels):
        groups.setdefault(label, []).append(c)

    clusters: list[Cluster] = []
    for cluster_id, group in sorted(groups.items()):
        all_themes: list[str] = []
        for c in group:
            all_themes.extend(c.themes or [])

        if all_themes:
            theme_counts: dict[str, int] = {}
            for t in all_themes:
                theme_counts[t] = theme_counts.get(t, 0) + 1
            theme = max(theme_counts, key=lambda k: theme_counts[k])
        else:
            theme = f"cluster-{cluster_id}"

        clusters.append(_build_cluster(cluster_id, theme, group))

    return clusters


def _build_cluster(cluster_id: int, theme: str, complaints: list[Complaint]) -> Cluster:
    channels: dict[str, int] = {}
    severities: list[str] = []
    for c in complaints:
        channels[c.channel] = channels.get(c.channel, 0) + 1
        if c.severity:
            severities.append(c.severity.value)

    if "high" in severities:
        avg_sev = Severity.high
    elif "medium" in severities:
        avg_sev = Severity.medium
    else:
        avg_sev = Severity.low

    return Cluster(
        cluster_id=cluster_id,
        theme=theme,
        complaints=complaints,
        count=len(complaints),
        channels=channels,
        avg_severity=avg_sev,
    )


def _simple_cluster(
    embeddings: list[list[float]],
    min_cluster_size: int = 2,
    threshold: float = 0.25,
) -> list[int]:
    """Agglomerative-style clustering using cosine distance without sklearn."""
    n = len(embeddings)
    if n == 0:
        return []

    vecs = np.array(embeddings, dtype=np.float32)
    norms = np.linalg.norm(vecs, axis=1, keepdims=True)
    norms = np.where(norms == 0, 1, norms)
    normed = vecs / norms
    sim = normed @ normed.T

    labels = list(range(n))
    for i in range(n):
        for j in range(i + 1, n):
            if 1 - sim[i][j] < threshold:
                old, new = max(labels[i], labels[j]), min(labels[i], labels[j])
                for k in range(n):
                    if labels[k] == old:
                        labels[k] = new

    unique = sorted(set(labels))
    remap = {old: idx for idx, old in enumerate(unique)}
    return [remap[l] for l in labels]
