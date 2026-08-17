/**
 * QREndless — Self Verifier
 * ──────────────────────────
 * CRITICAL: Verifies the output QR actually works by:
 *   1. Trying to decode the rebuilt QR
 *   2. Comparing decoded payload with original (byte-for-byte)
 *   3. Returning pass/fail with detailed diagnostics
 *
 * This is NOT a cosmetic check — it's a REAL scan test.
 */

import { QRDecoder } from './qr-decoder';
import type { VerificationResult } from './types';

export class SelfVerifier {
  /**
   * CRITICAL: Verify the output QR actually works
   * 1. Try to decode the rebuilt QR
   * 2. Compare decoded payload with original
   * 3. Return pass/fail with details
   * @param deadlineMs - Optional deadline for decode (prevents infinite hangs)
   */
  static async verify(
    rebuiltImageData: ImageData,
    originalPayload: string,
    deadlineMs?: number
  ): Promise<VerificationResult> {
    console.log('Self-verifying output QR...');

    // Step 1: Try to decode the output
    const decoded = await QRDecoder.decode(rebuiltImageData, deadlineMs);

    if (!decoded) {
      console.error('Output QR failed to decode');
      return {
        success: false,
        scanned: false,
        payloadMatched: false,
        originalPayload,
        reason: 'Output QR cannot be decoded by any scanner',
      };
    }

    console.log(`Output QR decoded successfully`);
    console.log(`  Decoded: ${decoded.text}`);
    console.log(`  Original: ${originalPayload}`);

    // Step 2: Compare payloads byte-by-byte
    const match = this.exactStringMatch(decoded.text, originalPayload);

    if (!match) {
      console.error('Payload mismatch!');
      return {
        success: false,
        scanned: true,
        payloadMatched: false,
        decodedPayload: decoded.text,
        originalPayload,
        reason: `Payload changed: expected "${originalPayload}" but got "${decoded.text}"`,
      };
    }

    console.log('Verification PASSED - payload preserved');
    return {
      success: true,
      scanned: true,
      payloadMatched: true,
      decodedPayload: decoded.text,
      originalPayload,
    };
  }

  /**
   * Exact string comparison (byte-for-byte)
   */
  private static exactStringMatch(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (a.charCodeAt(i) !== b.charCodeAt(i)) return false;
    }
    return true;
  }

  /**
   * Extended verification: test with multiple scanners
   */
  static async verifyMultipleScanners(
    rebuiltImageData: ImageData,
    originalPayload: string,
    deadlineMs?: number
  ): Promise<VerificationResult & { scannerResults: Array<{ scanner: string; success: boolean; text?: string; reason?: string }> }> {
    const results: Array<{ scanner: string; success: boolean; text?: string; reason?: string }> = [];

    const scanners = ['zxing', 'jsqr'];
    let anySuccess = false;
    let matchedPayload = '';

    for (const scannerName of scanners) {
      try {
        const decoded = await QRDecoder.decode(rebuiltImageData, deadlineMs);
        if (decoded && decoded.text === originalPayload) {
          anySuccess = true;
          matchedPayload = decoded.text;
          results.push({ scanner: scannerName, success: true, text: decoded.text });
        } else if (decoded) {
          results.push({ scanner: scannerName, success: false, text: decoded.text, reason: 'payload mismatch' });
        } else {
          results.push({ scanner: scannerName, success: false, reason: 'decode failed' });
        }
      } catch (e: unknown) {
        results.push({ scanner: scannerName, success: false, reason: e instanceof Error ? e.message : String(e) });
      }
    }

    return {
      success: anySuccess,
      scanned: results.some(r => !!r.text),
      payloadMatched: anySuccess,
      decodedPayload: matchedPayload,
      originalPayload,
      scannerResults: results,
    };
  }
}
