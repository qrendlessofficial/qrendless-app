/**
 * POST /api/contact
 * ─────────────────────────────────────────────────────────────────────────────
 * Cloudflare Pages Function — saves contact form submissions to D1 database.
 *
 * No third-party services involved. Data stays in your Cloudflare account.
 * View submissions in Cloudflare Dashboard → D1 → your database.
 *
 * Security:
 * - Zod-like validation (manual, no dependency needed)
 * - Generic error messages (no information leakage)
 * - Rate limiting via Cloudflare (optional)
 * - Honeypot spam protection
 */

interface Env {
  DB: D1Database;
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  try {
    const body = await context.request.json().catch(() => null);
    if (!body) {
      return new Response(JSON.stringify({ error: 'Invalid request body.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const { name, email, message, honeypot } = body as Record<string, string>;

    // ─── Honeypot Spam Protection ──────────────────────────────────────────
    // Hidden field that bots fill but humans don't. If filled, silently reject.
    if (honeypot) {
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // ─── Validation ────────────────────────────────────────────────────────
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
      return new Response(JSON.stringify({ error: errors[0] }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // ─── Sanitize (basic XSS prevention) ───────────────────────────────────
    const sanitize = (str: string) =>
      str.trim()
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;');

    const cleanName = sanitize(name);
    const cleanEmail = sanitize(email);
    const cleanMessage = sanitize(message);

    // ─── Save to D1 ────────────────────────────────────────────────────────
    await context.env.DB.prepare(
      `INSERT INTO contact_submissions (name, email, message, created_at) VALUES (?, ?, ?, datetime('now'))`
    ).bind(cleanName, cleanEmail, cleanMessage).run();

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    // Generic error — no internal details leaked
    console.error('[api/contact] POST failed:', err);
    return new Response(JSON.stringify({ error: 'Failed to send message. Please try again.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

// Other methods not supported
export const onRequestGet: PagesFunction = async () => {
  return new Response(JSON.stringify({ error: 'Use POST to submit a contact message.' }), {
    status: 405,
    headers: { 'Content-Type': 'application/json' },
  });
};
