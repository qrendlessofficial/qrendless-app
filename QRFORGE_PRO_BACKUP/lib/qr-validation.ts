/**
 * QRForge PRO - Shared QR Validation Utilities
 * Used by QRPreview, CustomizeQRPreview, and other components
 */

export type ValidationResult = 'valid' | 'near-capacity' | 'invalid';

const QR_CAPACITY_LIMITS: Record<string, number> = { L: 2953, M: 2331, Q: 1663, H: 1273 };

/**
 * Validate QR content against capacity limits and generation status.
 * Returns 'valid', 'near-capacity' (within 70% of limit), or 'invalid'.
 */
export function validateQRContent(
  encodedContent: string,
  qrDataUrl: string | null,
  qrGenerated: boolean,
  errorCorrectionLevel: string,
): ValidationResult {
  // Check 1: encodedContent is non-empty
  if (!encodedContent || encodedContent.trim().length === 0) return 'invalid';

  // Check 2: qrDataUrl is a valid data URL
  if (!qrDataUrl || !qrDataUrl.startsWith('data:')) return 'invalid';

  // Check 3: QR was generated successfully
  if (!qrGenerated) return 'invalid';

  // Check 4: Data length within QR capacity limits
  const dataBytes = new TextEncoder().encode(encodedContent).length;
  const limit = QR_CAPACITY_LIMITS[errorCorrectionLevel] ?? 2331;
  const practicalLimit = Math.floor(limit * 0.7);

  if (dataBytes > limit) return 'invalid';
  if (dataBytes > practicalLimit) return 'near-capacity';

  return 'valid';
}
