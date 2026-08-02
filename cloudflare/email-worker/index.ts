/**
 * Cloudflare Worker — Email Notification & Reply Service
 * ─────────────────────────────────────────────────────────────────────────────
 * Handles two types of emails:
 *   1. Notification (type=notify) — New contact form → sends to admin Gmail
 *   2. Reply (type=reply) — Admin replies to user → sends from support@qrendless.pro
 *
 * 100% Cloudflare free. No third-party services.
 */

interface Env {
  SEND_EMAIL: SendEmail;
  EMAIL_SECRET?: string;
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

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // Only allow POST
    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Optional: Verify secret to prevent abuse
    if (env.EMAIL_SECRET) {
      const authHeader = request.headers.get('X-Email-Secret');
      if (authHeader !== env.EMAIL_SECRET) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }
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
        // ─── REPLY EMAIL (Admin → User) ────────────────────────────────────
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

        await env.SEND_EMAIL.send({
          from: 'support@qrendless.pro',
          to: cleanTo,
          subject: `Re: Your message to Qrendless`,
          text: textBody,
        });

        return new Response(JSON.stringify({ success: true, type: 'reply' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });

      } else {
        // ─── NOTIFICATION EMAIL (User → Admin) ─────────────────────────────
        const { name, email, message } = body;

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
          to: 'qrendless.official@gmail.com',
          subject: `New Contact Message from ${cleanName}`,
          text: `Name: ${cleanName}\nEmail: ${cleanEmail}\nMessage: ${cleanMessage}\n\n---\nReply from: support@qrendless.pro`,
        });

        return new Response(JSON.stringify({ success: true, type: 'notify' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    } catch (err: unknown) {
      console.error('[email-worker] Failed:', err);
      const msg = err instanceof Error ? err.message : String(err);
      return new Response(JSON.stringify({ error: 'Failed: ' + msg }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  },

  // Required by Email Service binding — forwards incoming emails
  async email(message: ForwardableEmailMessage, env: Env, ctx: ExecutionContext) {
    await message.forward('qrendless.official@gmail.com');
  },
};
