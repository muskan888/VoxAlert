CREATE TABLE IF NOT EXISTS complaints
(
    id          String,
    brand       LowCardinality(String),
    channel     LowCardinality(String),
    theme       String,
    severity    LowCardinality(String),
    url         String,
    text        String,
    author      String,
    received_at DateTime DEFAULT now()
)
ENGINE = MergeTree()
ORDER BY (brand, channel, received_at)
PARTITION BY toYYYYMM(received_at);
