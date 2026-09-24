-- ═══════════════════════════════════════════════════════════════════════════
-- QREndlessPro — D1 Migration: Site Review Banner (TEMPORARY 5–10 day feature)
-- ═══════════════════════════════════════════════════════════════════════════
--
-- Run this migration in Cloudflare Dashboard:
--   1. Go to: Cloudflare Dashboard → Workers & Pages → D1 → qrendless-db
--   2. Click "Query" tab
--   3. Paste this entire file
--   4. Click "Run"
--
-- Or run via CLI:
--   npx wrangler d1 execute qrendless-db --remote --file=cloudflare/d1-migration-site-reviews.sql
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── Site Reviews Table (TEMPORARY — drop after 5–10 day upgrade window) ───
-- Stores anonymous user feedback collected via the popup banner on the
-- homepage. Completely standalone — no foreign keys to any other table.
CREATE TABLE IF NOT EXISTS site_reviews (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  page TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new',  -- new | read | resolved (admin triage)
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Index for fast newest-first sort (admin GET endpoint)
CREATE INDEX IF NOT EXISTS idx_site_reviews_created ON site_reviews(created_at);

-- Index for filtering by status (admin triage workflow)
CREATE INDEX IF NOT EXISTS idx_site_reviews_status ON site_reviews(status);

-- ═══════════════════════════════════════════════════════════════════════════
-- TEAR-DOWN (run after 5–10 days when the banner feature is removed):
-- ═══════════════════════════════════════════════════════════════════════════
-- DROP TABLE IF EXISTS site_reviews;
-- DROP INDEX IF EXISTS idx_site_reviews_created;
-- DROP INDEX IF EXISTS idx_site_reviews_status;
