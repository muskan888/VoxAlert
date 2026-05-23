from __future__ import annotations
import re
from api.core.llm import chat_json
from api.models import DraftResult, GovernanceResult


PII_PATTERNS = [
    (r"\b\d{3}-\d{2}-\d{4}\b", "SSN"),
    (r"\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b", "credit_card"),
    (r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b", "email"),
    (r"\b\d{3}[-.]?\d{3}[-.]?\d{4}\b", "phone"),
]


def _scan_pii(text: str) -> list[str]:
    found: list[str] = []
    for pattern, label in PII_PATTERNS:
        if re.search(pattern, text):
            found.append(label)
    return found


def _redact_pii(text: str) -> str:
    redacted = text
    for pattern, label in PII_PATTERNS:
        redacted = re.sub(pattern, f"[REDACTED_{label.upper()}]", redacted)
    return redacted


async def govern_draft(draft: DraftResult) -> GovernanceResult:
    all_text = " ".join(
        s for s in [
            draft.slack_message,
            draft.linear_title,
            draft.linear_body,
            draft.statuspage_title,
            draft.statuspage_body,
        ]
        if s
    )

    pii_found = _scan_pii(all_text)
    flags: list[str] = []

    if pii_found:
        flags.append(f"PII detected: {', '.join(pii_found)}")
        if draft.slack_message:
            draft.slack_message = _redact_pii(draft.slack_message)
        if draft.linear_body:
            draft.linear_body = _redact_pii(draft.linear_body)
        if draft.statuspage_body:
            draft.statuspage_body = _redact_pii(draft.statuspage_body)

    try:
        result = await chat_json(
            [
                {"role": "system", "content": "You are a compliance reviewer. Return only valid JSON."},
                {"role": "user", "content": (
                    "Review these draft alert messages for compliance issues.\n\n"
                    f"Messages:\n{all_text}\n\n"
                    "Check for:\n"
                    "1. Legal liability language (admissions of fault, promises)\n"
                    "2. Confidential internal information leaking\n"
                    "3. Inappropriate tone for customer-facing content\n"
                    "4. Any remaining PII\n\n"
                    "Return JSON: {approved: bool, flags: [string], suggestions: [string]}"
                )},
            ],
            max_tokens=256,
        )
        llm_flags = result.get("flags", [])
        flags.extend(llm_flags)
        approved = result.get("approved", True) and not pii_found
    except Exception:
        approved = not bool(pii_found)

    return GovernanceResult(
        cluster_id=draft.cluster_id,
        approved=approved,
        flags=flags,
        redacted_draft=draft,
    )
