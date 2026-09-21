/**
 * GET /api/qr/init — Initialize D1 Tables (Run Once)
 * ─────────────────────────────────────────────────────────────────────────────
 * Cloudflare Pages Function
 *
 * Creates the qr_links and qr_scans tables if they don't exist.
 * Run this ONCE after deploying to set up the database schema.
 * Safe to run multiple times (uses CREATE TABLE IF NOT EXISTS).
 *
 * URL: https://qrendless.pro/api/qr/init
 */

interface Env {
  DB?: D1Database;
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  if (!context.env.DB) {
    return Response.json({ error: 'D1 not configured.' }, { status: 503 });
  }

  try {
    const results: string[] = [];

    // ─── Create qr_links table ─────────────────────────────────────────────
    await context.env.DB.prepare(`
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
      )
    `).run();
    results.push('✅ qr_links table created');

    await context.env.DB.prepare(`
      CREATE INDEX IF NOT EXISTS idx_qr_links_owner ON qr_links(owner_token)
    `).run();
    results.push('✅ idx_qr_links_owner index created');

    await context.env.DB.prepare(`
      CREATE INDEX IF NOT EXISTS idx_qr_links_expires ON qr_links(expires_at)
    `).run();
    results.push('✅ idx_qr_links_expires index created');

    // ─── Create qr_scans table ─────────────────────────────────────────────
    await context.env.DB.prepare(`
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
      )
    `).run();
    results.push('✅ qr_scans table created');

    await context.env.DB.prepare(`
      CREATE INDEX IF NOT EXISTS idx_qr_scans_link ON qr_scans(link_id)
    `).run();
    results.push('✅ idx_qr_scans_link index created');

    await context.env.DB.prepare(`
      CREATE INDEX IF NOT EXISTS idx_qr_scans_date ON qr_scans(scanned_at)
    `).run();
    results.push('✅ idx_qr_scans_date index created');

    await context.env.DB.prepare(`
      CREATE INDEX IF NOT EXISTS idx_qr_scans_country ON qr_scans(country)
    `).run();
    results.push('✅ idx_qr_scans_country index created');

    // ─── Cleanup old expired records (lazy cleanup) ────────────────────────
    const deleted = await context.env.DB.prepare(`
      DELETE FROM qr_scans WHERE scanned_at < datetime('now', '-90 days')
    `).run();
    results.push(`✅ Cleaned up old scans (deleted: ${deleted.meta?.changes || 0})`);

    const deletedLinks = await context.env.DB.prepare(`
      DELETE FROM qr_links WHERE expires_at < datetime('now') AND scan_count = 0
    `).run();
    results.push(`✅ Cleaned up expired unused links (deleted: ${deletedLinks.meta?.changes || 0})`);

    return Response.json({
      success: true,
      message: 'Database initialized successfully.',
      results,
    });

  } catch (err) {
    console.error('[api/qr/init] Failed:', err);
    return Response.json({ error: 'Failed to initialize database.', details: String(err) }, { status: 500 });
  }
};
