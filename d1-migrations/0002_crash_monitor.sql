-- ═══════════════════════════════════════════════════════════════════════════
-- QREndlessPro — Crash Monitor Schema (D1 migration 0002)
-- ═══════════════════════════════════════════════════════════════════════════
-- Self-hosted crash monitoring (no third party). Structured records → D1,
-- oversized raw dumps → R2 bucket "qrendless-crash-archive" (binding
-- CRASH_BUCKET, referenced via blob keys stored here).
--
-- Apply:
--   npx wrangler d1 execute qrendless-db --file=./d1-migrations/0002_crash_monitor.sql --remote
--   (or Cloudflare Dashboard → D1 → qrendless-db → Console)
--
-- Clean-forever design:
--   - crash_issues  = ONE row per unique bug (fingerprint PK); repeats just
--     increment `count`. Small, permanent, searchable — the issue list.
--   - crash_events  = raw drill-down detail, SAMPLED (≤5/day/fingerprint) and
--     DELETED after 7 days by the retention job (POST /api/crash/cleanup or
--     the 2% lazy sweep on ingest). R2 blobs referenced by deleted events are
--     deleted with them → database and bucket never grow without bound.
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── Grouped issues (permanent, tiny) ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS crash_issues (
    fingerprint     TEXT    PRIMARY KEY,        -- SHA-256(message + top frame), 16 hex
    message         TEXT    NOT NULL,           -- scrubbed + capped (600 chars)
    url             TEXT,                       -- page path only (query stripped)
    type            TEXT    NOT NULL,           -- error | rejection | boundary | fetch | console | manual
    severity        TEXT    NOT NULL,           -- fatal | error | warning
    os              TEXT,
    os_version      TEXT,
    browser         TEXT,
    browser_version TEXT,
    device          TEXT,                       -- mobile | tablet | desktop
    screen          TEXT,
    language        TEXT,
    release         TEXT,                       -- version.json v at first sight
    count           INTEGER NOT NULL DEFAULT 1, -- total crashes of this bug
    sample_count    INTEGER NOT NULL DEFAULT 1, -- raw events stored for drill-down
    first_seen      INTEGER NOT NULL,           -- epoch ms
    last_seen       INTEGER NOT NULL,           -- epoch ms
    status          TEXT    NOT NULL DEFAULT 'open',  -- open | resolved | regressed
    last_blob_key   TEXT                          -- most recent R2 archive key (nullable)
);

CREATE INDEX IF NOT EXISTS idx_crash_issues_status    ON crash_issues(status, last_seen);
CREATE INDEX IF NOT EXISTS idx_crash_issues_last_seen ON crash_issues(last_seen);

-- ─── Raw events (sampled, 7-day TTL) ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS crash_events (
    id          TEXT    PRIMARY KEY,            -- 21-char secure random ID
    fingerprint TEXT    NOT NULL,               -- FK → crash_issues.fingerprint
    payload     TEXT,                           -- inline JSON (≤16KB) else NULL
    blob_key    TEXT,                           -- R2 key when payload was oversized
    created_at  INTEGER NOT NULL                -- epoch ms
);

CREATE INDEX IF NOT EXISTS idx_crash_events_fp      ON crash_events(fingerprint, created_at);
CREATE INDEX IF NOT EXISTS idx_crash_events_created ON crash_events(created_at);
