-- ─── Dynamic QR Links Table ───────────────────────────────────────────────
-- Stores dynamic QR codes that can be redirected after printing.
-- Each link has an owner_token (anonymous, no login) that links it to a dashboard.
CREATE TABLE IF NOT EXISTS qr_links (
  id TEXT PRIMARY KEY,
  destination_url TEXT NOT NULL,
  title TEXT,
  owner_token TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  expires_at TEXT DEFAULT (datetime('now', '+90 days')),
  is_active INTEGER DEFAULT 1,
  scan_count INTEGER DEFAULT 0,
  unique_scan_count INTEGER DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_qr_links_owner ON qr_links(owner_token);
CREATE INDEX IF NOT EXISTS idx_qr_links_expires ON qr_links(expires_at);

-- ─── Scan Tracking Table ──────────────────────────────────────────────────
-- Logs every scan event with geo + device info from Cloudflare headers.
-- Auto-expires after 90 days via cron cleanup.
CREATE TABLE IF NOT EXISTS qr_scans (
  id TEXT PRIMARY KEY,
  link_id TEXT NOT NULL,
  scanned_at TEXT DEFAULT (datetime('now')),
  country TEXT,
  city TEXT,
  region TEXT,
  latitude TEXT,
  longitude TEXT,
  timezone TEXT,
  device_type TEXT,
  browser TEXT,
  os TEXT,
  referrer TEXT,
  ip_hash TEXT,
  is_unique INTEGER DEFAULT 0,
  FOREIGN KEY (link_id) REFERENCES qr_links(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_qr_scans_link ON qr_scans(link_id);
CREATE INDEX IF NOT EXISTS idx_qr_scans_date ON qr_scans(scanned_at);
CREATE INDEX IF NOT EXISTS idx_qr_scans_country ON qr_scans(country);
