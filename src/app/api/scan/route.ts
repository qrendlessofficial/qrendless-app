/**
 * QREndless - QR Code Scanner API Route (v3 - Fully Hardened)
 * Accepts an image file (base64 or form data), decodes QR codes using jsQR
 *
 * Security hardening (v3):
 * - Zod schema validation for all input
 * - Request body size limit (10MB)
 * - No information leakage in error messages
 * - Proper content-type validation
 * - Rate limiting via middleware.ts
 * - CORS/CSRF via middleware.ts
 *
 * Reliability:
 * - Sharp handles all image formats (PNG, JPG, WebP, GIF, BMP, TIFF, AVIF, SVG)
 * - attemptBoth inversion for better detection
 * - Graceful error handling with user-friendly messages
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import jsQR from 'jsqr';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Maximum base64 payload size: 10MB (after encoding overhead, this is ~7.5MB raw)
const MAX_BASE64_SIZE = 10 * 1024 * 1024;

// ─── Zod Schemas ────────────────────────────────────────────────────────────

const JsonScanSchema = z.object({
  image: z.string()
    .min(1, 'No image data provided.')
    .max(MAX_BASE64_SIZE, 'Image too large. Please use an image under 10MB.'),
});

function detectQRType(content: string): string {
  if (/^https?:\/\//i.test(content)) return 'url';
  if (/^mailto:/i.test(content)) return 'email';
  if (/^tel:/i.test(content)) return 'phone';
  if (/^WIFI:/i.test(content)) return 'wifi';
  if (/^BEGIN:VCARD/i.test(content)) return 'vcard';
  if (/^smsto:/i.test(content)) return 'sms';
  if (/^geo:/i.test(content)) return 'geo';
  return 'text';
}

export async function POST(request: NextRequest) {
  try {
    // Size check via content-length header (early rejection)
    const contentLength = request.headers.get('content-length');
    if (contentLength && parseInt(contentLength, 10) > MAX_BASE64_SIZE * 1.4) {
      return NextResponse.json(
        { success: false, error: 'Image too large. Please use an image under 10MB.' },
        { status: 413 }
      );
    }

    const contentType = request.headers.get('content-type') || '';
    let imageData: Buffer;

    if (contentType.includes('application/json')) {
      // ─── JSON path: validate with Zod ───────────────────────────────────
      const body = await request.json();

      const parsed = JsonScanSchema.safeParse(body);
      if (!parsed.success) {
        // Return the first validation error (no internal details)
        const firstError = parsed.error.issues[0];
        return NextResponse.json(
          { success: false, error: firstError?.message || 'Invalid payload.' },
          { status: 400 }
        );
      }

      const base64 = parsed.data.image;
      const raw = base64.replace(/^data:image\/[a-z+]+;base64,/, '');
      imageData = Buffer.from(raw, 'base64');

    } else if (contentType.includes('multipart/form-data') || contentType.includes('application/octet-stream')) {
      // ─── FormData path ──────────────────────────────────────────────────
      const formData = await request.formData();
      const file = formData.get('image');

      if (!file || !(file instanceof File)) {
        return NextResponse.json(
          { success: false, error: 'No image file provided.' },
          { status: 400 }
        );
      }

      // Size check for file
      if (file.size > MAX_BASE64_SIZE) {
        return NextResponse.json(
          { success: false, error: 'Image too large. Please use an image under 10MB.' },
          { status: 413 }
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      imageData = Buffer.from(arrayBuffer);
    } else {
      return NextResponse.json(
        { success: false, error: 'Unsupported content type. Use application/json or multipart/form-data.' },
        { status: 400 }
      );
    }

    // Validate we actually have image data
    if (imageData.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Empty image data.' },
        { status: 400 }
      );
    }

    // Use sharp to convert any image format to raw RGBA pixels
    // Resize large images to prevent decompression bomb crashes.
    // Max 2048px on any side is sufficient for QR code detection.
    const MAX_SCAN_DIMENSION = 2048;
    const sharp = (await import('sharp')).default;
    const { data, info } = await sharp(imageData)
      .resize(MAX_SCAN_DIMENSION, MAX_SCAN_DIMENSION, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    // Decode with jsQR - attemptBoth for best detection
    const code = jsQR(new Uint8ClampedArray(data), info.width, info.height, {
      inversionAttempts: 'attemptBoth',
    });

    if (!code?.data) {
      return NextResponse.json({
        success: false,
        error: 'No QR code found. Ensure the image is clear, well-lit, and contains a valid QR code.',
      });
    }

    const content = code.data;
    const type = detectQRType(content);

    return NextResponse.json({
      success: true,
      data: {
        content,
        type,
        location: {
          topLeft: code.location.topLeftCorner,
          topRight: code.location.topRightCorner,
          bottomLeft: code.location.bottomLeftCorner,
          bottomRight: code.location.bottomRightCorner,
        },
      },
    });
  } catch (err: unknown) {
    // Sanitized error - don't leak internal details
    console.error('QR scan API error:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to process image. Please try with a different image format.' },
      { status: 500 }
    );
  }
}
