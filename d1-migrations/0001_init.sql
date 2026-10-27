-- ═══════════════════════════════════════════════════════════════════════════
-- QREndlessPro — D1 Database Schema
-- ═══════════════════════════════════════════════════════════════════════════
-- Run this migration in Cloudflare Dashboard → D1 → your database → Console
-- OR use: npx wrangler d1 execute qrendless-db --file=./d1-migrations/0001_init.sql
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── Contact Form Submissions ───────────────────────────────────────────────
-- Stores messages submitted through the /contact page form.
-- Data is saved to D1 and viewable in the Cloudflare Dashboard.
CREATE TABLE IF NOT EXISTS contact_submissions (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT    NOT NULL,          -- Submitter's name (min 2 chars)
    email      TEXT    NOT NULL,          -- Submitter's email address
    message    TEXT    NOT NULL,          -- Message body (min 10 chars)
    created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Index for sorting by date and cleanup of old submissions
CREATE INDEX IF NOT EXISTS idx_contact_created_at ON contact_submissions(created_at);

-- ─── QR Customize Share Links ──────────────────────────────────────────────
-- Stores LZ-String-compressed design state for share links.
-- When the compressed state exceeds URL length limits, the client
-- POSTs it here and gets back a short ID.
CREATE TABLE IF NOT EXISTS qr_share_links (
    id         TEXT    PRIMARY KEY,       -- 21-char secure random ID
    state      TEXT    NOT NULL,          -- LZ-String-compressed JSON
    created_at TEXT    NOT NULL DEFAULT (datetime('now')),
    expires_at TEXT                      -- 30-day expiry (null = never, legacy)
);

-- Index for cleanup queries and date sorting
CREATE INDEX IF NOT EXISTS idx_share_created_at ON qr_share_links(created_at);
CREATE INDEX IF NOT EXISTS idx_share_expires_at ON qr_share_links(expires_at);
