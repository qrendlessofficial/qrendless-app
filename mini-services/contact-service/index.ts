/**
 * Contact Service — Mini Service
 * ─────────────────────────────────────────────────────────────────────────────
 * Handles contact form submissions and stores them in the local SQLite database.
 *
 * Port: 3031
 * Endpoint: POST /api/contact
 *
 * Security:
 * - Input validation (name, email, message)
 * - Honeypot spam protection
 * - Basic XSS sanitization
 * - Generic error messages (no information leakage)
 */

import { Database } from 'bun:sqlite';

const PORT = 3031;

// ─── Database Setup ──────────────────────────────────────────────────────────

const db = new Database('/home/z/my-project/db/custom.db', { create: true });

// Create table if not exists (same schema as Prisma)
db.run(`
  CREATE TABLE IF NOT EXISTS ContactSubmission (
    id         TEXT PRIMARY KEY,
    name       TEXT NOT NULL,
    email      TEXT NOT NULL,
    message    TEXT NOT NULL,
    createdAt  TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

db.run(`CREATE INDEX IF NOT EXISTS idx_contact_createdAt ON ContactSubmission(createdAt)`);

// ─── Helpers ─────────────────────────────────────────────────────────────────

const sanitize = (str: string): string =>
  str
    .trim()
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');

function generateId(): string {
  // Simple CUID-like ID
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 10);
  return `c${timestamp}${random}`;
}

// ─── Server ──────────────────────────────────────────────────────────────────

const server = Bun.serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);

    // CORS headers
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    // Handle CORS preflight
    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    // Health check
    if (url.pathname === '/health') {
      return Response.json({ status: 'ok', service: 'contact-service' }, { headers: corsHeaders });
    }

    // GET /api/contact — not supported
    if (req.method === 'GET' && url.pathname === '/api/contact') {
      return Response.json(
        { error: 'Use POST to submit a contact message.' },
        { status: 405, headers: corsHeaders }
      );
    }

    // POST /api/contact
    if (req.method === 'POST' && url.pathname === '/api/contact') {
      try {
        const body = await req.json().catch(() => null);
        if (!body) {
          return Response.json(
            { error: 'Invalid request body.' },
            { status: 400, headers: corsHeaders }
          );
        }

        const { name, email, message, honeypot } = body as Record<string, string>;

        // ─── Honeypot Spam Protection ──────────────────────────────────────
        // Hidden field that bots fill but humans don't. If filled, silently accept.
        if (honeypot) {
          return Response.json({ success: true }, { status: 200, headers: corsHeaders });
        }

        // ─── Validation ────────────────────────────────────────────────────
        const errors: string[] = [];
        if (!name || typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
          errors.push('Name must be between 2 and 100 characters.');
        }
        if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.trim().length > 254) {
          errors.push('Please provide a valid email address.');
        }
        if (!message || typeof message !== 'string' || message.trim().length < 10 || message.trim().length > 5000) {
          errors.push('Message must be between 10 and 5000 characters.');
        }

        if (errors.length > 0) {
          return Response.json({ error: errors[0] }, { status: 400, headers: corsHeaders });
        }

        // ─── Sanitize (basic XSS prevention) ───────────────────────────────
        const cleanName = sanitize(name);
        const cleanEmail = sanitize(email);
        const cleanMessage = sanitize(message);
        const id = generateId();

        // ─── Save to SQLite ────────────────────────────────────────────────
        db.run(
          'INSERT INTO ContactSubmission (id, name, email, message, createdAt) VALUES (?, ?, ?, ?, datetime(\'now\'))',
          [id, cleanName, cleanEmail, cleanMessage]
        );

        console.log(`[contact-service] New submission saved: id=${id}, name=${cleanName}, email=${cleanEmail}`);

        return Response.json({ success: true }, { status: 200, headers: corsHeaders });
      } catch (err) {
        console.error('[contact-service] POST failed:', err);
        return Response.json(
          { error: 'Failed to send message. Please try again.' },
          { status: 500, headers: corsHeaders }
        );
      }
    }

    // 404 for all other routes
    return Response.json({ error: 'Not found' }, { status: 404, headers: corsHeaders });
  },
});

console.log(`[contact-service] Running on port ${PORT}`);
console.log(`[contact-service] POST /api/contact — submit contact form`);
console.log(`[contact-service] Database: /home/z/my-project/db/custom.db`);
