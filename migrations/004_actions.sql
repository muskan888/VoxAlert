CREATE TABLE IF NOT EXISTS actions
(
    action_id   String,
    alert_id    String,
    action_type LowCardinality(String),
    target      String,
    payload     String,
    external_id String DEFAULT '',
    status      LowCardinality(String) DEFAULT 'sent',
    sent_at     DateTime DEFAULT now()
)
ENGINE = MergeTree()
ORDER BY (alert_id, action_type, sent_at);
