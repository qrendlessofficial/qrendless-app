/**
 * Cloudflare Worker — Email Service (v3.1) with test endpoint
 * 100% Cloudflare free tier — NO third-party services
 */

export default {
  async fetch(request, env) {
    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { 'Content-Type': 'application/json' },
      });
    }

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
      const body = await request.json();

      const sanitize = (str) =>
        str.trim()
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#x27;');

      // ─── TEST ENDPOINT ──────────────────────────────────────────────
      if (body.type === 'test') {
        // Send a very simple test email to verify the send_email binding works
        const testResult = { step: 'init', timestamp: new Date().toISOString() };
        
        try {
          testResult.step = 'sending';
          await env.SEND_EMAIL.send({
            from: 'hello@qrendless.pro',
            to: 'qrendless.official@gmail.com',
            subject: '🔧 Email Binding Test — ' + new Date().toISOString(),
            text: 'This is a test email from the Cloudflare Worker send_email binding.\n\nIf you received this email, the binding is working correctly!\n\nTimestamp: ' + new Date().toISOString(),
          });
          testResult.step = 'sent';
          testResult.success = true;
          testResult.message = 'Test email sent to qrendless.official@gmail.com — check your inbox AND spam folder';
        } catch (sendErr) {
          testResult.step = 'failed';
          testResult.success = false;
          testResult.error = sendErr instanceof Error ? sendErr.message : String(sendErr);
          testResult.errorType = sendErr instanceof Error ? sendErr.constructor.name : 'Unknown';
        }
        
        return new Response(JSON.stringify(testResult), {
          status: testResult.success ? 200 : 500,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (body.type === 'reply') {
        const { to, toName, replyMessage, originalMessage } = body;

        if (!to || !replyMessage) {
          return new Response(JSON.stringify({ error: 'Missing required fields: to, replyMessage' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to.trim())) {
          return new Response(JSON.stringify({ error: 'Invalid email address' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        if (replyMessage.trim().length > 5000) {
          return new Response(JSON.stringify({ error: 'Reply message too long (max 5000 chars)' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        const cleanTo = sanitize(to);
        const cleanToName = sanitize(toName || 'User');
        const cleanReply = replyMessage.trim();
        const cleanOriginal = sanitize(originalMessage || '');

        const mailtoSubject = encodeURIComponent('Re: Your message to Qrendless');
        const mailtoBody = encodeURIComponent(
          'Hi ' + (toName || 'User').trim() + ',\n\n' +
          cleanReply + '\n\n' +
          '---\n' +
          'Your original message:\n' +
          (originalMessage || '').trim() + '\n\n' +
          'Best regards,\n' +
          'Qrendless Support Team\n' +
          'support@qrendless.pro'
        );
        const mailtoLink = 'mailto:' + encodeURIComponent(to.trim()) + '?subject=' + mailtoSubject + '&body=' + mailtoBody;

        const textBody = [
          '═══════════════════════════════════════════════════',
          '  REPLY DRAFT — Click the link below to compose',
          '═══════════════════════════════════════════════════',
          '',
          'To: ' + cleanToName + ' <' + cleanTo + '>',
          'Subject: Re: Your message to Qrendless',
          '',
          'Your reply message:',
          cleanReply,
          '',
          '───────────────────────────────────────────────────',
          'Original message from ' + cleanToName + ':',
          cleanOriginal,
          '',
          '═══════════════════════════════════════════════════',
          'COMPOSE YOUR REPLY:',
          '',
          'Option 1 (RECOMMENDED): Click the link below to open',
          'Gmail compose with the reply pre-filled:',
          mailtoLink,
          '',
          'Option 2: Copy your reply above and manually compose',
          'a new email to: ' + cleanTo,
          '═══════════════════════════════════════════════════',
        ].join('\n');

        const htmlBody = '<div style="font-family: -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">' +
          '<div style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); border-radius: 12px; padding: 16px 20px; margin-bottom: 20px; text-align: center;">' +
          '<p style="margin: 0; font-size: 16px; color: #ffffff; font-weight: 700;">📋 Reply Draft Ready</p>' +
          '<p style="margin: 4px 0 0 0; font-size: 13px; color: rgba(255,255,255,0.8);">Click the button below to compose your reply</p>' +
          '</div>' +
          '<div style="background: #f8fafc; border-radius: 8px; padding: 12px 16px; margin-bottom: 16px; border: 1px solid #e2e8f0;">' +
          '<p style="margin: 0; font-size: 13px; color: #64748b;">Recipient</p>' +
          '<p style="margin: 4px 0 0 0; font-size: 15px; font-weight: 600; color: #1e293b;">' + cleanToName + ' &lt;' + cleanTo + '&gt;</p>' +
          '</div>' +
          '<div style="background: #f0fdf4; border-left: 4px solid #22c55e; padding: 12px 16px; margin-bottom: 16px; border-radius: 0 8px 8px 0;">' +
          '<p style="margin: 0 0 4px 0; font-size: 12px; color: #166534; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">Your Reply</p>' +
          '<p style="margin: 0; font-size: 14px; color: #1e293b; white-space: pre-wrap;">' + sanitize(cleanReply) + '</p>' +
          '</div>' +
          '<div style="background: #f8fafc; border-left: 4px solid #cbd5e1; padding: 12px 16px; margin-bottom: 20px; border-radius: 0 8px 8px 0;">' +
          '<p style="margin: 0 0 4px 0; font-size: 12px; color: #64748b; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">Original Message</p>' +
          '<p style="margin: 0; font-size: 13px; color: #94a3b8; white-space: pre-wrap;">' + cleanOriginal + '</p>' +
          '</div>' +
          '<div style="text-align: center; margin-bottom: 16px;">' +
          '<a href="' + mailtoLink + '" style="display: inline-block; background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 15px; font-weight: 600; box-shadow: 0 4px 14px rgba(99, 102, 241, 0.4);">✉️ Compose Reply to ' + cleanToName + '</a>' +
          '</div>' +
          '<div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 12px 16px; margin-bottom: 16px;">' +
          '<p style="margin: 0; font-size: 12px; color: #92400e; font-weight: 600;">💡 Alternative: If the button doesn\'t work</p>' +
          '<p style="margin: 4px 0 0 0; font-size: 12px; color: #a16207;">Open Gmail → Compose → To: <strong>' + cleanTo + '</strong> → Paste your reply above</p>' +
          '</div>' +
          '<div style="border-top: 1px solid #e2e8f0; padding-top: 12px; margin-top: 16px;">' +
          '<p style="margin: 0; font-size: 11px; color: #94a3b8; text-align: center;">Powered by Cloudflare Email Worker (free tier) — 100 emails/day</p>' +
          '</div>' +
          '</div>';

        // Send with detailed error handling
        let sendResult = { attempted: false, success: false };
        try {
          sendResult.attempted = true;
          await env.SEND_EMAIL.send({
            from: 'hello@qrendless.pro',
            to: 'qrendless.official@gmail.com',
            subject: 'Reply Draft for ' + cleanToName + ' (' + cleanTo + ') — Click to Compose',
            text: textBody,
            htmlBody: htmlBody,
          });
          sendResult.success = true;
        } catch (sendErr) {
          sendResult.error = sendErr instanceof Error ? sendErr.message : String(sendErr);
        }

        if (!sendResult.success) {
          return new Response(JSON.stringify({ 
            error: 'Email sending failed', 
            details: sendResult 
          }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        return new Response(JSON.stringify({ success: true, type: 'reply', version: 'v3.1-mailto' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });

      } else {
        // ─── NOTIFICATION EMAIL ─────────────────────────────────────────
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

        const mailtoSubject = encodeURIComponent('Re: Your message to Qrendless');
        const mailtoBody = encodeURIComponent(
          'Hi ' + name.trim() + ',\n\n' +
          'Thank you for contacting Qrendless!\n\n' +
          '[Type your reply here]\n\n' +
          'Best regards,\n' +
          'Qrendless Support Team\n' +
          'support@qrendless.pro'
        );
        const mailtoLink = 'mailto:' + encodeURIComponent(email.trim()) + '?subject=' + mailtoSubject + '&body=' + mailtoBody;

        const textBody = [
          'New contact message from ' + cleanName + '!',
          '',
          'Name: ' + cleanName,
          'Email: ' + cleanEmail,
          '',
          'Message:',
          cleanMessage,
          '',
          '───────────────────────────────────────────────────',
          'Quick Reply: ' + mailtoLink,
          '───────────────────────────────────────────────────',
        ].join('\n');

        const htmlBody = '<div style="font-family: -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">' +
          '<div style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); border-radius: 12px; padding: 16px 20px; margin-bottom: 20px; text-align: center;">' +
          '<p style="margin: 0; font-size: 16px; color: #ffffff; font-weight: 700;">📬 New Contact Message</p>' +
          '</div>' +
          '<div style="background: #f8fafc; border-radius: 8px; padding: 12px 16px; margin-bottom: 16px; border: 1px solid #e2e8f0;">' +
          '<p style="margin: 0; font-size: 13px; color: #64748b;">From</p>' +
          '<p style="margin: 4px 0 0 0; font-size: 15px; font-weight: 600; color: #1e293b;">' + cleanName + ' &lt;' + cleanEmail + '&gt;</p>' +
          '</div>' +
          '<div style="background: #f0fdf4; border-left: 4px solid #22c55e; padding: 12px 16px; margin-bottom: 20px; border-radius: 0 8px 8px 0;">' +
          '<p style="margin: 0; font-size: 12px; color: #166534; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">Message</p>' +
          '<p style="margin: 4px 0 0 0; font-size: 14px; color: #1e293b; white-space: pre-wrap;">' + cleanMessage + '</p>' +
          '</div>' +
          '<div style="text-align: center; margin-bottom: 16px;">' +
          '<a href="' + mailtoLink + '" style="display: inline-block; background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 15px; font-weight: 600; box-shadow: 0 4px 14px rgba(99, 102, 241, 0.4);">✉️ Reply to ' + cleanName + '</a>' +
          '</div>' +
          '<div style="border-top: 1px solid #e2e8f0; padding-top: 12px; margin-top: 16px;">' +
          '<p style="margin: 0; font-size: 11px; color: #94a3b8; text-align: center;">Powered by Cloudflare Email Worker (free tier)</p>' +
          '</div>' +
          '</div>';

        await env.SEND_EMAIL.send({
          from: 'hello@qrendless.pro',
          to: 'qrendless.official@gmail.com',
          subject: 'New Contact Message from ' + cleanName + ' (' + cleanEmail + ')',
          text: textBody,
          htmlBody: htmlBody,
        });

        return new Response(JSON.stringify({ success: true, type: 'notify' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    } catch (err) {
      console.error('[email-worker] Failed:', err);
      const msg = err instanceof Error ? err.message : String(err);
      return new Response(JSON.stringify({ error: 'Failed: ' + msg }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  },

  async email(message, env, ctx) {
    await message.forward('qrendless.official@gmail.com');
  },
};
