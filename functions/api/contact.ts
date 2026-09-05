/**
 * POST /api/contact
 * ─────────────────────────────────────────────────────────────────────────────
 * Cloudflare Pages Function — saves contact form submissions to D1 database.
 *
 * Full Spam Protection Stack (same approach as Stripe, Vercel, Cloudflare):
 *   Layer 1: Cloudflare Turnstile (free CAPTCHA — verifies human)
 *   Layer 2: Honeypot (hidden field — catches laziest bots)
 *   Layer 3: Per-IP rate limit (3 submissions/hour — stops flood from one IP)
 *   Layer 4: Per-email rate limit (2 submissions/hour — stops IP rotation)
 *
 * No third-party services. Everything stays in your Cloudflare account.
 *
 * Setup:
 *   1. D1 database binding (configured in wrangler.jsonc)
 *   2. Turnstile: Get keys at https://dash.cloudflare.com → Turnstile
 *      - Site Key (public): set as NEXT_PUBLIC_TURNSTILE_SITE_KEY in .env
 *      - Secret Key (private): set as TURNSTILE_SECRET_KEY in Cloudflare Pages env
 *   3. D1 schema: Run the migration SQL (see cloudflare/d1-migration.sql)
 *   4. Email Worker: cd cloudflare/email-worker && npx wrangler deploy
 *
 * D1 schema (contact_submissions table):
 *   CREATE TABLE IF NOT EXISTS contact_submissions (
 *     id INTEGER PRIMARY KEY AUTOINCREMENT,
 *     name TEXT NOT NULL,
 *     email TEXT NOT NULL,
 *     message TEXT NOT NULL,
 *     ip_address TEXT,
 *     created_at TEXT DEFAULT (datetime('now'))
 *   );
 *   CREATE INDEX IF NOT EXISTS idx_contact_ip ON contact_submissions(ip_address, created_at);
 *   CREATE INDEX IF NOT EXISTS idx_contact_email ON contact_submissions(email, created_at);
 */

interface Env {
  DB?: D1Database;
  SEND_EMAIL?: SendEmailBinding;
  TURNSTILE_SECRET_KEY?: string;
}

// ─── Send Email Binding Type ───────────────────────────────────────────────
// Cloudflare Pages native email binding — 100% free, no third party.
// Sends FROM hello@qrendless.pro TO qrendless.official@gmail.com.
// User's email is never exposed — they only see hello@qrendless.pro.
interface SendEmailBinding {
  send: (options: {
    from: string;
    to: string;
    subject: string;
    text?: string;
    htmlBody?: string;
  }) => Promise<void>;
}

// ─── Rate limit constants ──────────────────────────────────────────────────
const MAX_SUBMISSIONS_PER_IP_PER_HOUR = 3;
const MAX_SUBMISSIONS_PER_EMAIL_PER_HOUR = 2;

// ─── Helper: JSON response ─────────────────────────────────────────────────
function jsonResponse(data: unknown, status: number): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

// ─── Helper: Verify Turnstile token ────────────────────────────────────────
async function verifyTurnstile(token: string, secret: string, ip: string): Promise<boolean> {
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret,
        response: token,
        remoteip: ip,
      }),
    });
    const data = await res.json();
    return data.success === true;
  } catch {
    // If Turnstile verification fails (network error), reject the submission
    return false;
  }
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  // ─── Check D1 binding ────────────────────────────────────────────────────
  if (!context.env.DB) {
    return jsonResponse({
      error: 'Service temporarily unavailable. Please try again later or email us at support@qrendless.pro',
    }, 503);
  }

  // ─── Get client IP (Cloudflare provides this header) ────────────────────
  const clientIp = context.request.headers.get('CF-Connecting-IP') || 'unknown';

  try {
    const body = await context.request.json().catch(() => null);
    if (!body) {
      return jsonResponse({ error: 'Invalid request body.' }, 400);
    }

    const { name, email, message, honeypot, turnstileToken } = body as Record<string, string>;

    // ─── Layer 2: Honeypot Spam Protection ─────────────────────────────────
    // Hidden field that bots fill but humans don't. If filled, silently accept.
    if (honeypot) {
      return jsonResponse({ success: true }, 200);
    }

    // ─── Layer 1: Cloudflare Turnstile Verification ────────────────────────
    // If Turnstile is configured, a valid token is MANDATORY — no exceptions.
    // This is the core bot-stopping layer. Without it, anyone hitting the API
    // directly (bypassing the form) could submit without verification.
    if (context.env.TURNSTILE_SECRET_KEY) {
      if (!turnstileToken) {
        return jsonResponse({ error: 'Please complete the security check (Turnstile).' }, 400);
      }
      const isHuman = await verifyTurnstile(turnstileToken, context.env.TURNSTILE_SECRET_KEY, clientIp);
      if (!isHuman) {
        return jsonResponse({ error: 'Security verification failed. Please try again.' }, 403);
      }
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
      return jsonResponse({ error: errors[0] }, 400);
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

    // ─── Layer 3: Per-IP Rate Limit (3 submissions/hour) ──────────────────
    // Stops a single attacker from flooding from one IP.
    const ipCount = await context.env.DB.prepare(
      `SELECT COUNT(*) as count FROM contact_submissions
       WHERE ip_address = ? AND created_at > datetime('now', '-1 hour')`
    ).bind(clientIp).first();

    if (ipCount && (ipCount.count as number) >= MAX_SUBMISSIONS_PER_IP_PER_HOUR) {
      return jsonResponse({
        error: 'You have reached the submission limit. Please try again later.',
      }, 429);
    }

    // ─── Layer 4: Per-Email Rate Limit (2 submissions/hour) ───────────────
    // Stops an attacker rotating IPs but resubmitting the same email.
    const emailCount = await context.env.DB.prepare(
      `SELECT COUNT(*) as count FROM contact_submissions
       WHERE email = ? AND created_at > datetime('now', '-1 hour')`
    ).bind(cleanEmail).first();

    if (emailCount && (emailCount.count as number) >= MAX_SUBMISSIONS_PER_EMAIL_PER_HOUR) {
      return jsonResponse({
        error: 'This email address has already submitted recently. Please try again later.',
      }, 429);
    }

    // ─── Save to D1 (now includes ip_address) ──────────────────────────────
    await context.env.DB.prepare(
      `INSERT INTO contact_submissions (name, email, message, ip_address, created_at)
       VALUES (?, ?, ?, ?, datetime('now'))`
    ).bind(cleanName, cleanEmail, cleanMessage, clientIp).run();

    // ─── Send Email Notification via Cloudflare Worker ─────────────────────
    const replySubject = 'Re: Your message to Qrendless';
    const replyBody = `Hi ${cleanName},\n\nThank you for contacting Qrendless!\n\n[Type your reply here]\n\n---\nOriginal message:\n${cleanMessage}\n\nBest regards,\nQrendless Support Team\nsupport@qrendless.pro`;
    const replyLink = `mailto:${cleanEmail}?subject=${replySubject}&body=${replyBody}`;

    if (context.env.EMAIL_WORKER_URL) {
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
            replyLink: replyLink,
          }),
        });
      } catch (emailErr) {
        console.error('[api/contact] Email notification failed:', emailErr);
      }
    }

    return jsonResponse({ success: true }, 200);
  } catch (err) {
    console.error('[api/contact] POST failed:', err);
    return jsonResponse({ error: 'Failed to send message. Please try again.' }, 500);
  }
};

// GET /api/contact — List submissions (for admin panel)
export const onRequestGet: PagesFunction<Env> = async (context) => {
  if (!context.env.DB) {
    return jsonResponse({ submissions: [] }, 200);
  }

  try {
    const { results } = await context.env.DB.prepare(
      `SELECT id, name, email, message, ip_address, created_at as createdAt
       FROM contact_submissions
       ORDER BY created_at DESC LIMIT 100`
    ).all();

    return jsonResponse({ submissions: results || [] }, 200);
  } catch (err) {
    console.error('[api/contact] GET failed:', err);
    return jsonResponse({ submissions: [] }, 200);
  }
};
