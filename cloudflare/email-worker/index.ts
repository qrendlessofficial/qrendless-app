/**
 * Cloudflare Worker — Email Notification Service
 * ─────────────────────────────────────────────────────────────────────────────
 * Sends email notifications when users submit the contact form.
 * Called by the Pages Function at /api/contact after saving to D1.
 *
 * 100% Cloudflare free. No third-party services.
 *
 * Deploy: cd cloudflare/email-worker && CLOUDFLARE_API_TOKEN=xxx npx wrangler deploy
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

interface EmailPayload {
  name: string;
  email: string;
  message: string;
  secret?: string;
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
      const { name, email, message } = body;

      if (!name || !email || !message) {
        return new Response(JSON.stringify({ error: 'Missing required fields' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      // Sanitize
      const sanitize = (str: string) =>
        str
          .trim()
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#x27;');

      const cleanName = sanitize(name);
      const cleanEmail = sanitize(email);
      const cleanMessage = sanitize(message);

      // Send email via Cloudflare Email Service binding
      await env.SEND_EMAIL.send({
        from: 'hello@qrendless.pro',
        to: 'qrendless.official@gmail.com',
        subject: `New Contact Message from ${cleanName}`,
        text: `Name: ${cleanName}\nEmail: ${cleanEmail}\nMessage: ${cleanMessage}\n\n---\nReply from: support@qrendless.pro`,
      });

      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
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
