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
  EMAIL_WORKER_URL?: string;
  EMAIL_SECRET?: string;
  TURNSTILE_SECRET_KEY?: string;
  ADMIN_TOKEN?: string;
}

// ─── Helper: Constant-time string comparison (timing-attack safe) ──────────
function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const encoder = new TextEncoder();
  const bufA = encoder.encode(a);
  const bufB = encoder.encode(b);
  let result = 0;
  for (let i = 0; i < bufA.length; i++) {
    result |= bufA[i] ^ bufB[i];
  }
  return result === 0;
}

// ─── Helper: Verify ADMIN_TOKEN from Authorization header ───────────────────
function requireAdmin(context: { request: { headers: { get: (name: string) => string | null } }, env: Env }): boolean {
  const authHeader = context.request.headers.get('Authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '');
  const adminToken = context.env.ADMIN_TOKEN;
  return !!adminToken && constantTimeEqual(token, adminToken);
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
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    // If Turnstile verification fails (network error), reject the submission
    return false;
  }
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  // ─── CSRF protection: reject cross-origin requests (defense-in-depth alongside Turnstile) ──
  const origin = context.request.headers.get('Origin');
  if (origin && origin !== 'https://qrendless.pro' && origin !== 'https://www.qrendless.pro') {
    return jsonResponse({ error: 'Cross-origin requests not allowed.' }, 403);
  }

  // ─── Check D1 binding ────────────────────────────────────────────────────
  if (!context.env.DB) {
    return jsonResponse({
      error: 'Service temporarily unavailable. Please try again later or email us at support@qrendless.pro',
    }, 503);
  }

  // ─── Get client IP (Cloudflare provides this header) ────────────────────
  const clientIp = context.request.headers.get('CF-Connecting-IP') || 'unknown';

  // ─── Automatic 90-day retention enforcement ──────────────────────────────
  // Privacy-policy commitment: contact submissions are deleted PERMANENTLY
  // within 90 days and never used for marketing. This lazy purge runs on
  // every POST (best-effort — a purge failure never blocks a real
  // submission; the next POST retries) so the retention window is enforced
  // by code, not just promised in text.
  try {
    await context.env.DB.prepare(
      `DELETE FROM contact_submissions WHERE created_at < datetime('now', '-90 days')`
    ).run();
  } catch {
    // Swallow purge errors silently — submitter experience is unaffected.
  }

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

    // ─── Send Email Notification via Email Worker ──────────────────────────
    // The email worker (cloudflare/email-worker/) has the send_email binding.
    // It sends FROM hello@qrendless.pro TO the admin email (env.ADMIN_EMAIL).
    // Admin email is never exposed in source code or to the user.
    //
    // REPLY MECHANISM:
    // The notification email includes a "Reply to [user]" button (mailto: link).
    // When admin clicks it, Gmail opens compose TO the user's email address.
    if (context.env.EMAIL_WORKER_URL) {
      try {
        const replySubject = encodeURIComponent(`Re: Your message to Qrendless`);
        const replyBody = encodeURIComponent(
          `Hi ${cleanName},\n\nThank you for contacting Qrendless!\n\n[Type your reply here]\n\n---\nYour original message:\n${cleanMessage}\n\nBest regards,\nQrendless Support Team`
        );
        const replyUrl = `mailto:${cleanEmail}?subject=${replySubject}&body=${replyBody}`;

        const emailText = [
          `New Contact Message from ${cleanName}`,
          ``,
          `Name: ${cleanName}`,
          `Email: ${cleanEmail}`,
          `IP: ${clientIp}`,
          `Time: ${new Date().toISOString()}`,
          ``,
          `Message:`,
          `${cleanMessage}`,
          ``,
          `---`,
          `To reply to this user, click the link below:`,
          `${replyUrl}`,
          ``,
          `Or manually compose an email to: ${cleanEmail}`,
        ].join('\n');

        const emailHtml = `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #1a1a2e; margin-bottom: 16px;">New Contact Message</h2>
            <div style="background: #f8f9fa; border-left: 4px solid #6366f1; padding: 12px 16px; margin: 16px 0; border-radius: 4px;">
              <p style="margin: 0 0 8px 0;"><strong>Name:</strong> ${cleanName}</p>
              <p style="margin: 0 0 8px 0;"><strong>Email:</strong> ${cleanEmail}</p>
              <p style="margin: 0 0 8px 0;"><strong>Time:</strong> ${new Date().toISOString()}</p>
            </div>
            <div style="background: #fff; border: 1px solid #e5e7eb; padding: 12px 16px; margin: 16px 0; border-radius: 8px;">
              <p style="color: #6b7280; font-size: 13px; margin: 0 0 8px 0;">Message:</p>
              <p style="margin: 0; white-space: pre-wrap;">${cleanMessage}</p>
            </div>
            <div style="margin: 24px 0;">
              <a href="${replyUrl}" style="display: inline-block; background: #6366f1; color: #fff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">
                Reply to ${cleanName}
              </a>
            </div>
            <div style="border-top: 1px solid #e5e7eb; padding-top: 12px; margin-top: 16px;">
              <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                Or manually compose email to: <a href="mailto:${cleanEmail}" style="color: #6366f1;">${cleanEmail}</a>
              </p>
              <p style="color: #9ca3af; font-size: 12px; margin: 8px 0 0 0;">
                This notification was sent from hello@qrendless.pro via Cloudflare Email Routing.
              </p>
            </div>
          </div>
        `;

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
            type: 'notify',
            name: cleanName,
            email: cleanEmail,
            message: cleanMessage,
            replyLink: replyUrl,
            emailText,
            emailHtml,
          }),
        });
      } catch (emailErr) {
        // Email failure does NOT block form submission — D1 already saved it
        console.error('[api/contact] Email notification failed:', emailErr);
      }
    }

    return jsonResponse({ success: true }, 200);
  } catch (err) {
    console.error('[api/contact] POST failed:', err);
    return jsonResponse({ error: 'Failed to send message. Please try again.' }, 500);
  }
};

// GET /api/contact — List submissions (admin only, requires ADMIN_TOKEN)
export const onRequestGet: PagesFunction<Env> = async (context) => {
  // ─── Auth: require ADMIN_TOKEN ─────────────────────────────────────────────
  if (!requireAdmin(context)) {
    return jsonResponse({ error: 'Forbidden' }, 403);
  }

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

// DELETE /api/contact — Delete submissions (admin only, requires ADMIN_TOKEN)
// Body: { "id": 5 } to delete one, or { "all": true } to delete all
export const onRequestDelete: PagesFunction<Env> = async (context) => {
  // ─── Auth: require ADMIN_TOKEN ─────────────────────────────────────────────
  if (!requireAdmin(context)) {
    return jsonResponse({ error: 'Forbidden' }, 403);
  }

  if (!context.env.DB) {
    return jsonResponse({ error: 'Database not configured' }, 503);
  }

  try {
    const body = await context.request.json().catch(() => null) as { id?: number; all?: boolean } | null;

    if (body?.all) {
      // Delete ALL submissions
      await context.env.DB.prepare('DELETE FROM contact_submissions').run();
      return jsonResponse({ success: true, deleted: 'all' }, 200);
    } else if (body?.id) {
      // Delete one submission by ID
      await context.env.DB.prepare('DELETE FROM contact_submissions WHERE id = ?').bind(body.id).run();
      return jsonResponse({ success: true, deleted: body.id }, 200);
    } else {
      return jsonResponse({ error: 'Provide { "id": N } or { "all": true }' }, 400);
    }
  } catch (err) {
    console.error('[api/contact] DELETE failed:', err);
    return jsonResponse({ error: 'Failed to delete. Please try again.' }, 500);
  }
};
