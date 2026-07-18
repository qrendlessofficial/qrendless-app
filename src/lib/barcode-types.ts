/**
 * QREndless — Shared Barcode & QR Type Definitions
 * ─────────────────────────────────────────────────────────────────────────────
 * Single source of truth for barcode format types, QR content types,
 * and shared utility functions used across multiple stores and components.
 *
 * Previously these types and functions were duplicated in scanner-store,
 * decoder-store, and renamer-store. This module eliminates that duplication.
 */

// ─── Barcode Format Type ──────────────────────────────────────────────────────

export type BarcodeFormat =
  | 'QR_CODE'
  | 'DATA_MATRIX'
  | 'AZTEC'
  | 'PDF_417'
  | 'CODE_128'
  | 'CODE_39'
  | 'CODE_93'
  | 'EAN_13'
  | 'EAN_8'
  | 'UPC_A'
  | 'UPC_E'
  | 'ITF'
  | 'CODABAR'
  | 'UNKNOWN';

// ─── QR Content Type ─────────────────────────────────────────────────────────

export type QRContentType = 'url' | 'email' | 'phone' | 'wifi' | 'vcard' | 'text' | 'sms' | 'geo' | 'other';

// ─── Type Detection ──────────────────────────────────────────────────────────

/** Detect the content type of a QR/barcode payload string */
export function detectQRType(content: string): QRContentType {
  const trimmed = content.trim();
  if (/^https?:\/\//i.test(trimmed)) return 'url';
  if (/^mailto:/i.test(trimmed)) return 'email';
  if (/^tel:/i.test(trimmed)) return 'phone';
  if (/^WIFI:/i.test(trimmed)) return 'wifi';
  if (/^BEGIN:VCARD/i.test(trimmed)) return 'vcard';
  if (/^BEGIN:VEVENT/i.test(trimmed)) return 'other';
  if (/^smsto:/i.test(trimmed)) return 'sms';
  if (/^geo:/i.test(trimmed)) return 'geo';
  return 'text';
}

// ─── Barcode Format Utilities ────────────────────────────────────────────────

/** Human-readable label for barcode formats */
export function getBarcodeFormatLabel(format: BarcodeFormat): string {
  switch (format) {
    case 'QR_CODE': return 'QR Code';
    case 'DATA_MATRIX': return 'Data Matrix';
    case 'AZTEC': return 'Aztec';
    case 'PDF_417': return 'PDF417';
    case 'CODE_128': return 'Code 128';
    case 'CODE_39': return 'Code 39';
    case 'CODE_93': return 'Code 93';
    case 'EAN_13': return 'EAN-13';
    case 'EAN_8': return 'EAN-8';
    case 'UPC_A': return 'UPC-A';
    case 'UPC_E': return 'UPC-E';
    case 'ITF': return 'ITF';
    case 'CODABAR': return 'Codabar';
    default: return 'Unknown';
  }
}

/** Check if barcode format is a 1D barcode (linear) */
export function is1DBarcode(format: BarcodeFormat): boolean {
  return ['CODE_128', 'CODE_39', 'CODE_93', 'EAN_13', 'EAN_8', 'UPC_A', 'UPC_E', 'ITF', 'CODABAR'].includes(format);
}
