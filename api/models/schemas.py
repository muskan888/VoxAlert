from __future__ import annotations
from pydantic import BaseModel, Field
from enum import Enum
from typing import Optional
import uuid
import datetime


class Severity(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"


class Sentiment(str, Enum):
    positive = "positive"
    negative = "negative"
    neutral = "neutral"
    mixed = "mixed"


class ActionType(str, Enum):
    slack = "slack"
    linear = "linear"
    statuspage = "statuspage"
    email = "email"


class Complaint(BaseModel):
    id: str
    text: str
    author: str
    date: str
    channel: str
    rating: Optional[int] = None
    url: Optional[str] = None
    sentiment: Optional[Sentiment] = None
    themes: list[str] = Field(default_factory=list)
    severity: Optional[Severity] = None
    embedding: Optional[list[float]] = None


class Cluster(BaseModel):
    cluster_id: int
    theme: str
    complaints: list[Complaint]
    count: int
    channels: dict[str, int] = Field(default_factory=dict)
    avg_severity: Severity = Severity.low


class TrendResult(BaseModel):
    cluster_id: int
    theme: str
    z_score: float
    recent_count: int
    baseline_avg: float
    is_spike: bool


class RootCauseResult(BaseModel):
    cluster_id: int
    theme: str
    root_cause: str
    confidence: float
    evidence: list[str] = Field(default_factory=list)


class RouteDecision(BaseModel):
    cluster_id: int
    actions: list[ActionType]
    priority: str = "medium"
    reasoning: str = ""


class DraftResult(BaseModel):
    cluster_id: int
    slack_message: Optional[str] = None
    linear_title: Optional[str] = None
    linear_body: Optional[str] = None
    statuspage_title: Optional[str] = None
    statuspage_body: Optional[str] = None


class GovernanceResult(BaseModel):
    cluster_id: int
    approved: bool
    flags: list[str] = Field(default_factory=list)
    redacted_draft: Optional[DraftResult] = None


class AlertOutput(BaseModel):
    cluster_id: int
    theme: str
    brand: str
    actions_taken: list[dict] = Field(default_factory=list)
    status: str = "sent"


class PipelineRequest(BaseModel):
    brand: str
    complaints: list[Complaint]


class PipelineEvent(BaseModel):
    type: str
    node_id: Optional[str] = None
    status: Optional[str] = None
    message: Optional[str] = None
    meta: Optional[dict] = None
    timestamp: float = Field(
        default_factory=lambda: datetime.datetime.now(datetime.timezone.utc).timestamp() * 1000
    )
