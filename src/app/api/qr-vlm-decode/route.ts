/**
 * QREndless — VLM Fallback QR Decode API
 * ─────────────────────────────────────────────────────────────────────────────
 * When all client-side decoding strategies fail (jsQR + ZXing + preprocessing),
 * this API uses Vision Language Model to attempt reading the QR code data.
 *
 * This is the LAST RESORT — only called after client-side pipeline exhausts
 * all strategies. The VLM can "see" the QR code and infer its data even
 * when the image is too stylized/corrupted for standard decoders.
 *
 * Security: Image data is sent to the VLM API, but is NOT stored.
 */

import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

export const maxDuration = 30; // Allow up to 30s for VLM response

export async function POST(req: NextRequest) {
  try {
    const { imageBase64 } = await req.json();

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return NextResponse.json(
        { success: false, error: 'imageBase64 is required' },
        { status: 400 },
      );
    }

    // Validate base64 size (max 10MB)
    const sizeInBytes = (imageBase64.length * 3) / 4;
    if (sizeInBytes > 10 * 1024 * 1024) {
      return NextResponse.json(
        { success: false, error: 'Image too large (max 10MB)' },
        { status: 400 },
      );
    }

    const zai = await ZAI.create();

    const response = await zai.chat.completions.createVision({
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: `This is a QR code image that standard decoders cannot read (likely due to a logo overlay or custom styling). 

Your task: Read and extract the exact data encoded in this QR code.

Rules:
1. If this is a URL, return the FULL URL exactly as encoded (including https://, query params, etc.)
2. If this is text, return the exact text
3. Do NOT add any explanation, prefix, or formatting
4. Return ONLY the raw encoded data — nothing else
5. If you absolutely cannot determine the data, respond with: CANNOT_DECODE`,
            },
            {
              type: 'image_url',
              image_url: {
                url: imageBase64.startsWith('data:')
                  ? imageBase64
                  : `data:image/png;base64,${imageBase64}`,
              },
            },
          ],
        },
      ],
      thinking: { type: 'disabled' },
    });

    const content = response.choices?.[0]?.message?.content?.trim();

    if (!content || content === 'CANNOT_DECODE') {
      return NextResponse.json({
        success: false,
        error: 'VLM could not determine the QR code data',
      });
    }

    return NextResponse.json({
      success: true,
      data: content,
      strategy: 'vlm-fallback',
      engine: 'vlm',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[qr-vlm-decode] Error:', message);
    return NextResponse.json(
      { success: false, error: 'VLM decode failed' },
      { status: 500 },
    );
  }
}
