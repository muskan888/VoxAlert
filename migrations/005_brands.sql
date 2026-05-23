CREATE TABLE IF NOT EXISTS brands
(
    brand_id       String,
    name           String,
    active         UInt8 DEFAULT 1,
    last_scraped_at DateTime DEFAULT now()
)
ENGINE = MergeTree()
ORDER BY (name);
