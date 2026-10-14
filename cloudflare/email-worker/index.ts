/**
 * Cloudflare Worker — Email Notification & Reply Service (v4.0)
 * ─────────────────────────────────────────────────────────────────────────────
 * Security (v4.0):
 * - EMAIL_SECRET is MANDATORY (returns 503 if unset, 401 if wrong)
 * - Constant-time comparison (no timing attack)
 * - Admin email via env.ADMIN_EMAIL (not hardcoded in source)
 * - Generic error messages (no info leak)
 */

interface Env {
  SEND_EMAIL: SendEmail;
  EMAIL_SECRET?: string;
  ADMIN_EMAIL?: string;
}

interface SendEmail {
  send: (options: {
    from: string;
    to: string;
    subject: string;
    text?: string;
    htmlBody?: string;
  }) => Promise<void>;
}

interface NotifyPayload {
  type: 'notify';
  name: string;
  email: string;
  message: string;
  secret?: string;
}

interface ReplyPayload {
  type: 'reply';
  to: string;
  toName: string;
  replyMessage: string;
  originalMessage: string;
  secret?: string;
}

type EmailPayload = NotifyPayload | ReplyPayload;

// ─── MailChannels Send API ─────────────────────────────────────────────────
// Free for Cloudflare Workers. Cloudflare partner integration.
// Docs: https://support.mailchannels.com/hc/en-us/articles/4576625527565
async function sendViaMailChannels(options: {
  from: { email: string; name: string };
  to: { email: string; name: string }[];
  subject: string;
  text: string;
  html: string;
}): Promise<{ success: boolean; error?: string }> {
  const response = await fetch('https://api.mailchannels.net/tx/v1/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: options.from,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    }),
  });

  if (response.ok) {
    return { success: true };
  } else {
    const errorText = await response.text().catch(() => 'Unknown error');
    console.error('[mailchannels] Error:', response.status, errorText);
    return { success: false, error: `MailChannels ${response.status}: ${errorText}` };
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // Only allow POST
    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // ─── MANDATORY auth check ──────────────────────────────────────────
    // EMAIL_SECRET must be set AND the request must include the correct
    // X-Email-Secret header. Uses constant-time comparison.
    if (!env.EMAIL_SECRET) {
      return new Response(JSON.stringify({ error: 'Server not configured' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    const authHeader = request.headers.get('X-Email-Secret');
    if (!authHeader || authHeader.length !== env.EMAIL_SECRET.length) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    // Constant-time comparison (avoids timing attack)
    let secretMatch = true;
    for (let i = 0; i < env.EMAIL_SECRET.length; i++) {
      if (authHeader[i] !== env.EMAIL_SECRET[i]) secretMatch = false;
    }
    if (!secretMatch) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const body = (await request.json()) as EmailPayload;

      // ─── Sanitize helper ────────────────────────────────────────────────
      const sanitize = (str: string) =>
        str
          .trim()
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#x27;');

      if (body.type === 'reply') {
        // ─── REPLY EMAIL (Admin → User) via MailChannels ─────────────────
        const { to, toName, replyMessage, originalMessage } = body;

        if (!to || !replyMessage) {
          return new Response(JSON.stringify({ error: 'Missing required fields: to, replyMessage' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        // Validate email format
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to.trim())) {
          return new Response(JSON.stringify({ error: 'Invalid email address' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        // Limit reply length
        if (replyMessage.trim().length > 5000) {
          return new Response(JSON.stringify({ error: 'Reply message too long (max 5000 chars)' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        const cleanTo = sanitize(to);
        const cleanToName = sanitize(toName || 'User');
        const cleanReply = sanitize(replyMessage);
        const cleanOriginal = sanitize(originalMessage || '');

        // Build professional reply email
        const textBody = [
          `Hi ${cleanToName},`,
          ``,
          `Thank you for contacting Qrendless!`,
          ``,
          `${cleanReply}`,
          ``,
          `---`,
          `Your original message:`,
          `${cleanOriginal}`,
          ``,
          `Best regards,`,
          `Qrendless Support Team`,
          `support@qrendless.pro`,
        ].join('\n');

        const htmlBody = `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <p>Hi ${cleanToName},</p>
            <p>Thank you for contacting Qrendless!</p>
            <div style="background: #f8f9fa; border-left: 4px solid #6366f1; padding: 12px 16px; margin: 16px 0; border-radius: 4px;">
              ${cleanReply.replace(/\n/g, '<br>')}
            </div>
            <div style="border-top: 1px solid #e5e7eb; padding-top: 12px; margin-top: 16px;">
              <p style="color: #6b7280; font-size: 13px; margin: 0;">Your original message:</p>
              <p style="color: #9ca3af; font-size: 13px; margin: 4px 0 0 0;">${cleanOriginal.replace(/\n/g, '<br>')}</p>
            </div>
            <div style="margin-top: 24px; padding-top: 12px; border-top: 1px solid #e5e7eb;">
              <p style="margin: 0; font-weight: 600;">Best regards,</p>
              <p style="margin: 4px 0 0 0; color: #6b7280;">Qrendless Support Team<br>support@qrendless.pro</p>
            </div>
          </div>
        `;

        // Send via MailChannels (free Cloudflare partner)
        const result = await sendViaMailChannels({
          from: { email: 'support@qrendless.pro', name: 'Qrendless Support' },
          to: [{ email: cleanTo, name: cleanToName }],
          subject: 'Re: Your message to Qrendless',
          text: textBody,
          html: htmlBody,
        });

        if (!result.success) {
          // v30: MailChannels is dead — send a clean notification email to admin
          // with a READABLE mailto: link (raw spaces, no encoding)
          const cleanMailtoLink = `mailto:${cleanTo}?subject=Re: Your message to Qrendless&body=Hi ${cleanToName},\n\n${cleanReply}\n\n---\nYour original message:\n${cleanOriginal}\n\nBest regards,\nQrendless Support Team\nsupport@qrendless.pro`;

          // Send a clean notification email to admin
          try {
            await env.SEND_EMAIL.send({
              from: 'hello@qrendless.pro',
              to: env.ADMIN_EMAIL || 'admin@qrendless.pro',
              subject: `Reply ready for ${cleanToName} — click to send`,
              text: `You have a reply ready for ${cleanToName} (${cleanTo}).\n\nYour reply:\n${cleanReply}\n\n---\nOriginal message:\n${cleanOriginal}\n\n---\nClick to send reply:\n${cleanMailtoLink}\n\nOr manually compose to: ${cleanTo}`,
            });
          } catch {
            // If email notification also fails, return the link in the response
          }

          return new Response(JSON.stringify({
            success: false,
            mailtoLink: cleanMailtoLink,
            error: 'Reply service unavailable — opening Gmail compose instead.',
          }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        return new Response(JSON.stringify({ success: true, type: 'reply' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });

      } else {
        // ─── NOTIFICATION EMAIL (User → Admin) via send_email binding ─────
        const { name, email, message, replyLink } = body as { name: string; email: string; message: string; replyLink?: string };

        if (!name || !email || !message) {
          return new Response(JSON.stringify({ error: 'Missing required fields: name, email, message' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        const cleanName = sanitize(name);
        const cleanEmail = sanitize(email);
        const cleanMessage = sanitize(message);

        await env.SEND_EMAIL.send({
          from: 'hello@qrendless.pro',
          to: env.ADMIN_EMAIL || 'admin@qrendless.pro',
          subject: `New Contact Message from ${cleanName}`,
          text: `Name: ${cleanName}\nEmail: ${cleanEmail}\nMessage: ${cleanMessage}\n\n---\nReply: ${replyLink || 'mailto:' + cleanEmail}`,
        });

        return new Response(JSON.stringify({ success: true, type: 'notify' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    } catch (err: unknown) {
      console.error('[email-worker] Failed:', err);
      return new Response(JSON.stringify({ error: 'Internal server error' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  },

  // Required by Email Service binding — forwards incoming emails
  async email(message: ForwardableEmailMessage, env: Env, ctx: ExecutionContext) {
    // Forward to admin address (env var, not hardcoded in source)
    if (env.ADMIN_EMAIL) {
      await message.forward(env.ADMIN_EMAIL);
    }
  },
};
