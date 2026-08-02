/**
 * POST /api/contact
 * ─────────────────────────────────────────────────────────────────────────────
 * Cloudflare Pages Function — saves contact form submissions to D1 database
 * AND sends you an email notification via Cloudflare Email Routing (100% free).
 *
 * No third-party services. Everything stays in your Cloudflare account.
 *
 * Setup required:
 *   1. Create D1 database in Cloudflare Dashboard
 *   2. Run migration from d1-migrations/0001_init.sql
 *   3. Add D1 binding in Pages → Settings → Functions → D1 bindings
 *      Variable name: "DB" → select your database
 *   4. (Optional) For email notifications — 100% Cloudflare free:
 *      a. Go to Cloudflare Dashboard → your domain (qrendless.pro) → Email → Email Routing
 *      b. Enable Email Routing and add a destination address (e.g. your Gmail)
 *      c. Verify the destination email by clicking the link Cloudflare sends
 *      d. The SEND_EMAIL binding is already configured in wrangler.jsonc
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
  SEND_EMAIL?: SendEmail;
  CONTACT_EMAIL?: string;
}

interface SendEmail {
  send: (options: {
    from: string;
    to: string;
    subject: string;
    textBody?: string;
    htmlBody?: string;
  }) => Promise<void>;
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

    // ─── Send Email Notification via Cloudflare Email Routing ──────────────
    // 100% free, no third-party. Requires SEND_EMAIL binding in wrangler.jsonc
    // and Email Routing enabled on your domain.
    if (context.env.SEND_EMAIL) {
      try {
        const notifyEmail = context.env.CONTACT_EMAIL || 'qrendlessofficial@gmail.com';
        await context.env.SEND_EMAIL.send({
          from: 'noreply@qrendless.pro',
          to: notifyEmail,
          subject: `New Contact Message from ${name}`,
          textBody: `New contact form submission:\n\nName: ${cleanName}\nEmail: ${cleanEmail}\nMessage: ${cleanMessage}\n\nThis message is stored in your Cloudflare D1 database.`,
          htmlBody: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #333;">New Contact Form Submission</h2>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold; width: 100px;">Name</td>
                  <td style="padding: 8px; border: 1px solid #ddd;">${cleanName}</td>
                </tr>
                <tr>
                  <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Email</td>
                  <td style="padding: 8px; border: 1px solid #ddd;">${cleanEmail}</td>
                </tr>
                <tr>
                  <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Message</td>
                  <td style="padding: 8px; border: 1px solid #ddd; white-space: pre-wrap;">${cleanMessage}</td>
                </tr>
              </table>
              <p style="color: #999; font-size: 12px; margin-top: 16px;">
                Stored in Cloudflare D1 database. No third-party services used.
              </p>
            </div>
          `,
        });
      } catch (emailErr) {
        // Email sending failed — but form submission is already saved in D1.
        // Log the error but don't block the user's success response.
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
