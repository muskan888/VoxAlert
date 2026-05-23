CREATE TABLE IF NOT EXISTS alerts
(
    alert_id        String,
    brand           LowCardinality(String),
    theme           String,
    z_score         Float64,
    severity        LowCardinality(String),
    owner_team      String,
    root_cause_hint String,
    status          LowCardinality(String) DEFAULT 'open',
    created_at      DateTime DEFAULT now(),
    resolved_at     Nullable(DateTime)
)
ENGINE = MergeTree()
ORDER BY (brand, created_at)
PARTITION BY toYYYYMM(created_at);
