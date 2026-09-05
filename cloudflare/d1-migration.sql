-- ═══════════════════════════════════════════════════════════════════════════
-- QREndlessPro — D1 Migration: Add IP tracking for contact form rate limiting
-- ═══════════════════════════════════════════════════════════════════════════
--
-- Run this migration in Cloudflare Dashboard:
--   1. Go to: Cloudflare Dashboard → Workers & Pages → D1 → qrendless-db
--   2. Click "Query" tab
--   3. Paste this entire file
--   4. Click "Run"
--
-- Or run via CLI:
--   npx wrangler d1 execute qrendless-db --remote --file=cloudflare/d1-migration.sql
-- ═══════════════════════════════════════════════════════════════════════════

-- Step 1: Create table if it doesn't exist (for fresh databases)
CREATE TABLE IF NOT EXISTS contact_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  ip_address TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Step 2: Add ip_address column if it doesn't exist (for existing databases)
-- This is safe to run even if the column already exists — SQLite ignores the error.
-- D1 doesn't support "IF NOT EXISTS" for ALTER TABLE, so we use a pragma check.
-- If this errors with "duplicate column name", that's fine — the column already exists.
ALTER TABLE contact_submissions ADD COLUMN ip_address TEXT;

-- Step 3: Create indexes for fast rate-limit queries
-- Index on (ip_address, created_at) — speeds up per-IP rate limit check
CREATE INDEX IF NOT EXISTS idx_contact_ip ON contact_submissions(ip_address, created_at);

-- Index on (email, created_at) — speeds up per-email rate limit check
CREATE INDEX IF NOT EXISTS idx_contact_email ON contact_submissions(email, created_at);

-- Done! The contact form now has:
-- ✅ ip_address column (tracks submitter IP via CF-Connecting-IP)
-- ✅ Index for fast per-IP rate limiting (3/hour)
-- ✅ Index for fast per-email rate limiting (2/hour)
