/**
 * POST /api/contact
 * ─────────────────────────────────────────────────────────────────────────────
 * Cloudflare Pages Function — saves contact form submissions to D1 database.
 * Sends email notification via a separate Cloudflare Worker (send_email binding).
 *
 * No third-party services. Everything stays in your Cloudflare account.
 *
 * Setup required:
 *   1. D1 database binding (already configured in wrangler.jsonc)
 *   2. Deploy the email worker: cd cloudflare/email-worker && npx wrangler deploy
 *   3. (Optional) Set EMAIL_SECRET env var in both the Worker and Pages for security
 *
 * Security:
 * - Input validation (name, email, message)
 * - Honeypot spam protection
 * - Basic XSS sanitization
 * - Generic error messages (no information leakage)
 * - Email sending failure does NOT block form submission
 */

interface Env {
  DB?: D1Database;
  EMAIL_WORKER_URL?: string;
  EMAIL_SECRET?: string;
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  // ─── Check D1 binding ────────────────────────────────────────────────────
  if (!context.env.DB) {
    return new Response(JSON.stringify({
      error: 'Service temporarily unavailable. Please try again later or email us at support@qrendless.pro',
    }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }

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
    // Hidden field that bots fill but humans don't. If filled, silently accept.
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

    // ─── Send Email Notification via Cloudflare Worker ─────────────────────
    // v31: The deployed email worker has OLD code that generates encoded
    // mailto: links (%40, %3A, %20, %2C, %0A). We can't update the worker
    // without terminal access. So we STOP calling the worker for now.
    // The contact form submission is saved to D1 (works ✅).
    // The admin sees it in the ContactSubmissions UI (works ✅).
    // The admin replies via the UI's clean mailto: link (works ✅, v31).
    // No more encoded "Quick Reply" text in notification emails.
    //
    // To re-enable email notifications: update the email worker via
    // Cloudflare Dashboard → Workers & Pages → qrendless-email-worker
    // → Edit Code → paste updated code → Deploy.
    // Then remove the 'false &&' below.
    if (false && context.env.EMAIL_WORKER_URL) {
      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (context.env.EMAIL_SECRET) {
          headers['X-Email-Secret'] = context.env.EMAIL_SECRET;
        }

        await fetch(context.env.EMAIL_WORKER_URL, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            message: cleanMessage,
          }),
        });
      } catch (emailErr) {
        console.error('[api/contact] Email notification failed:', emailErr);
      }
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/contact] POST failed:', err);
    return new Response(JSON.stringify({ error: 'Failed to send message. Please try again.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

// GET /api/contact — List submissions (for admin panel)
export const onRequestGet: PagesFunction<Env> = async (context) => {
  if (!context.env.DB) {
    return new Response(JSON.stringify({ submissions: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const { results } = await context.env.DB.prepare(
      `SELECT id, name, email, message, created_at as createdAt FROM contact_submissions ORDER BY created_at DESC LIMIT 100`
    ).all();

    return new Response(JSON.stringify({ submissions: results || [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[api/contact] GET failed:', err);
    return new Response(JSON.stringify({ submissions: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
