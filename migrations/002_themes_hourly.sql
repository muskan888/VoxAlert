CREATE MATERIALIZED VIEW IF NOT EXISTS themes_hourly_mv
ENGINE = SummingMergeTree()
ORDER BY (brand, theme, hour)
POPULATE
AS
SELECT
    brand,
    theme,
    toStartOfHour(received_at) AS hour,
    count()                    AS complaint_count
FROM complaints
GROUP BY brand, theme, hour;
