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
 *
 * v82 FIX: The z-ai SDK sometimes returns SSE (Server-Sent Events) streaming
 * format instead of JSON, causing "SyntaxError: Unexpected token 'd'".
 * This route now handles BOTH JSON and SSE responses safely.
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
      model: 'glm-5.3', // v82: Upgrade to GLM 5.3 (was using API default 5.2)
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

    // v82 FIX: Handle BOTH JSON response AND SSE streaming response
    // The z-ai SDK sometimes returns streaming format (data: {"da"...) instead of JSON.
    // This was causing: SyntaxError: Unexpected token 'd', "data: {"da"... is not valid JSON
    let content: string | null = null;

    if (response && typeof response === 'object') {
      // Check if it's a ReadableStream (SSE streaming response)
      if (response instanceof ReadableStream) {
        // Parse SSE stream: read all chunks, extract the last data: line
        const reader = response.getReader();
        const decoder = new TextDecoder();
        let fullText = '';
        let done = false;
        while (!done) {
          const { value, done: readerDone } = await reader.read();
          done = readerDone;
          if (value) {
            fullText += decoder.decode(value, { stream: !done });
          }
        }
        // Parse SSE lines: "data: {"choices":[{"message":{"content":"..."}}]}"
        const lines = fullText.split('\n').filter(l => l.startsWith('data: ') && !l.includes('[DONE]'));
        if (lines.length > 0) {
          // Try to parse the last data line
          const lastLine = lines[lines.length - 1].replace('data: ', '');
          try {
            const parsed = JSON.parse(lastLine);
            content = parsed.choices?.[0]?.message?.content?.trim() || null;
          } catch {
            // If JSON parse fails, try to extract content directly from text
            const contentMatch = fullText.match(/"content"\s*:\s*"([^"]+)"/);
            if (contentMatch) {
              content = contentMatch[1];
            }
          }
        }
      } else {
        // Normal JSON response
        content = response.choices?.[0]?.message?.content?.trim() || null;
      }
    }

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
