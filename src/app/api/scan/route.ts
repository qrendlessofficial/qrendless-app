export const dynamic = 'force-static';

/**


 * QREndless - QR Code Scanner API Route (v4 - Edge-Compatible)
 * Accepts an image file (base64 or form data), decodes QR codes using jsQR
 *
 * Cloudflare Edge compatibility (v4):
 * - runtime = 'edge' — runs on Cloudflare Workers
 * - Replaced Node.js `Buffer.from()` with Web API `Uint8Array` / `atob()`
 * - Replaced `sharp` (C++ addon) with `@cf-wasm/photon` (WebAssembly)
 * - All image processing runs in WASM — zero native dependencies
 *
 * Security hardening (v3, preserved):
 * - Zod schema validation for all input
 * - Request body size limit (10MB)
 * - No information leakage in error messages
 * - Proper content-type validation
 * - Rate limiting via middleware.ts
 * - CORS/CSRF via middleware.ts
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import jsQR from 'jsqr';
import { PhotonImage, SamplingFilter, resize } from '@cf-wasm/photon/edge-light';
import { logger } from '@/lib/logger';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

// Maximum base64 payload size: 10MB (after encoding overhead, this is ~7.5MB raw)
const MAX_BASE64_SIZE = 10 * 1024 * 1024;

// Max image dimension for QR scanning — larger images are resized down
// to prevent memory exhaustion in the WASM runtime (Cloudflare Workers
// have a 128MB memory cap). 2048px is sufficient for QR detection.
const MAX_SCAN_DIMENSION = 2048;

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

/**
 * Decode a base64 data URI or raw base64 string into a Uint8Array.
 * Uses the Web-standard `atob()` API — no Node.js Buffer required.
 */
function base64ToUint8Array(base64: string): Uint8Array {
  // Strip data URI prefix if present (e.g., "data:image/png;base64,")
  const raw = base64.replace(/^data:image\/[a-z+]+;base64,/, '');
  const binary = atob(raw);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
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
    let imageBytes: Uint8Array;

    if (contentType.includes('application/json')) {
      // ─── JSON path: validate with Zod ───────────────────────────────────
      const body = await request.json();

      const parsed = JsonScanSchema.safeParse(body);
      if (!parsed.success) {
        const firstError = parsed.error.issues[0];
        return NextResponse.json(
          { success: false, error: firstError?.message || 'Invalid payload.' },
          { status: 400 }
        );
      }

      imageBytes = base64ToUint8Array(parsed.data.image);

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
      imageBytes = new Uint8Array(arrayBuffer);
    } else {
      return NextResponse.json(
        { success: false, error: 'Unsupported content type. Use application/json or multipart/form-data.' },
        { status: 400 }
      );
    }

    // Validate we actually have image data
    if (imageBytes.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Empty image data.' },
        { status: 400 }
      );
    }

    // ─── Image Processing with @cf-wasm/photon (WASM) ────────────────────
    // Uses WebAssembly instead of sharp's C++ addon — runs on Cloudflare Edge.
    // Step 1: Load image from raw bytes
    // Step 2: Resize if larger than MAX_SCAN_DIMENSION
    // Step 3: Extract raw RGBA pixels for jsQR

    let inputImage: PhotonImage | null = null;
    let processImage: PhotonImage | null = null;

    try {
      inputImage = PhotonImage.new_from_byteslice(imageBytes);

      const origWidth = inputImage.get_width();
      const origHeight = inputImage.get_height();

      // Resize if either dimension exceeds the max scan dimension
      if (origWidth > MAX_SCAN_DIMENSION || origHeight > MAX_SCAN_DIMENSION) {
        const scale = Math.min(
          MAX_SCAN_DIMENSION / origWidth,
          MAX_SCAN_DIMENSION / origHeight
        );
        const newWidth = Math.round(origWidth * scale);
        const newHeight = Math.round(origHeight * scale);

        processImage = resize(inputImage, newWidth, newHeight, SamplingFilter.Nearest);
        inputImage.free();
        inputImage = null;
      } else {
        processImage = inputImage;
        inputImage = null;
      }

      const finalWidth = processImage.get_width();
      const finalHeight = processImage.get_height();

      // get_bytes() returns raw RGBA pixel data (4 bytes per pixel)
      const rawPixels = processImage.get_bytes();

      // Convert to Uint8ClampedArray for jsQR
      const rgbaData = new Uint8ClampedArray(rawPixels);

      // Free WASM memory immediately — Cloudflare Workers have strict memory caps
      processImage.free();
      processImage = null;

      // Decode with jsQR — attemptBoth for best detection
      const code = jsQR(rgbaData, finalWidth, finalHeight, {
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

    } finally {
      // Ensure WASM memory is freed even if an error occurs
      if (inputImage) inputImage.free();
      if (processImage) processImage.free();
    }

  } catch (err: unknown) {
    // Sanitized error — don't leak internal details
    logger.error('QR scan API error:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to process image. Please try with a different image format.' },
      { status: 500 }
    );
  }
}
