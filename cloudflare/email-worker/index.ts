/**
 * Cloudflare Worker — Email Notification Service
 * ─────────────────────────────────────────────────────────────────────────────
 * Sends email notifications when users submit the contact form.
 * Called by the Pages Function at /api/contact after saving to D1.
 *
 * 100% Cloudflare free. No third-party services.
 *
 * Deploy: cd cloudflare/email-worker && npx wrangler deploy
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
    textBody?: string;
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
    // If EMAIL_SECRET is set, the caller must provide it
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
      const body = await request.json() as EmailPayload;
      const { name, email, message } = body;

      if (!name || !email || !message) {
        return new Response(JSON.stringify({ error: 'Missing required fields' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      // Sanitize
      const sanitize = (str: string) =>
        str.trim()
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#x27;');

      const cleanName = sanitize(name);
      const cleanEmail = sanitize(email);
      const cleanMessage = sanitize(message);

      // Send email
      await env.SEND_EMAIL.send({
        from: 'noreply@qrendless.pro',
        to: 'qrendlessofficial@gmail.com',
        subject: `New Contact Message from ${cleanName}`,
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

      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      console.error('[email-worker] Failed:', err);
      return new Response(JSON.stringify({ error: 'Failed to send email' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  },
};
