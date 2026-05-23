from __future__ import annotations
from api.core.llm import chat_json
from api.models import Complaint, Severity, Sentiment


async def classify_complaints(complaints: list[Complaint]) -> list[Complaint]:
    if not complaints:
        return []

    batch = complaints[:40]

    prompt = (
        "Analyze these customer complaints. For each, determine:\n"
        '1. sentiment: "positive", "negative", "neutral", or "mixed"\n'
        "2. themes: array of 1-3 short theme labels\n"
        '3. severity: "low", "medium", or "high"\n\n'
        "Complaints:\n"
        + "\n".join(
            f'[{i}] ({c.channel}) {c.author}: "{c.text[:300]}"'
            for i, c in enumerate(batch)
        )
        + "\n\nReturn a JSON array: [{index, sentiment, themes, severity}, ...]"
    )

    try:
        analyses = await chat_json(
            [
                {"role": "system", "content": "Return only valid JSON arrays."},
                {"role": "user", "content": prompt},
            ],
            max_tokens=4096,
        )
    except Exception:
        return batch

    if not isinstance(analyses, list):
        return batch

    for item in analyses:
        idx = item.get("index")
        if idx is None or idx >= len(batch):
            continue
        c = batch[idx]
        c.sentiment = Sentiment(item.get("sentiment", "neutral"))
        c.themes = item.get("themes", [])
        try:
            c.severity = Severity(item.get("severity", "medium"))
        except ValueError:
            c.severity = Severity.medium

    return batch
