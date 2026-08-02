/**
 * POST /api/contact — Next.js API Route (Dev Mode)
 * ─────────────────────────────────────────────────────────────────────────────
 * Handles contact form submissions in local development.
 * Uses Prisma to store data in the local SQLite database.
 *
 * In production, the Cloudflare Pages Function at functions/api/contact.ts
 * handles this route and stores data in Cloudflare D1.
 *
 * This route only works in development (output: 'export' is disabled in dev).
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const sanitize = (str: string) =>
  str
    .trim()
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');

// ─── POST — Submit Contact Form ──────────────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
    }

    const { name, email, message, honeypot } = body as Record<string, string>;

    // Honeypot spam protection
    if (honeypot) {
      return NextResponse.json({ success: true });
    }

    // Validation
    const errors: string[] = [];
    if (!name || typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
      errors.push('Name must be between 2 and 100 characters.');
    }
    if (
      !email ||
      typeof email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      email.trim().length > 254
    ) {
      errors.push('Please provide a valid email address.');
    }
    if (
      !message ||
      typeof message !== 'string' ||
      message.trim().length < 10 ||
      message.trim().length > 5000
    ) {
      errors.push('Message must be between 10 and 5000 characters.');
    }

    if (errors.length > 0) {
      return NextResponse.json({ error: errors[0] }, { status: 400 });
    }

    // Sanitize
    const cleanName = sanitize(name);
    const cleanEmail = sanitize(email);
    const cleanMessage = sanitize(message);

    // Save to database via Prisma
    const database = await getDb();
    await database.contactSubmission.create({
      data: {
        name: cleanName,
        email: cleanEmail,
        message: cleanMessage,
      },
    });

    console.log(`[api/contact] New submission from ${cleanEmail}`);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[api/contact] POST failed:', err);
    return NextResponse.json(
      { error: 'Failed to send message. Please try again.' },
      { status: 500 }
    );
  }
}

// ─── GET — List Contact Submissions (Admin) ──────────────────────────────────

export async function GET() {
  try {
    const database = await getDb();
    const submissions = await database.contactSubmission.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return NextResponse.json({
      count: submissions.length,
      submissions,
    });
  } catch (err) {
    console.error('[api/contact] GET failed:', err);
    return NextResponse.json(
      { error: 'Failed to load submissions.' },
      { status: 500 }
    );
  }
}
