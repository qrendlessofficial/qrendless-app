/**
 * QREndlessPro — vCard 3.0 Generator
 * ─────────────────────────────────────────────────────────────────────────────
 * Generates a standard vCard 3.0 (.vcf) file from parsed Smart Card data.
 * Follows RFC 6350 / vCard 3.0 (RFC 2426) conventions.
 *
 * Tested against:
 *   - iOS Contacts import (iPhone)
 *   - Android Google Contacts import
 *   - Outlook contact import
 *
 * Field mapping:
 *   Title line  → FN (Full Name) + N (Name components)
 *   Phone       → TEL;TYPE=CELL or TEL;TYPE=WORK
 *   Email       → EMAIL;TYPE=INTERNET
 *   URL         → URL
 *   Bullet lines → NOTE (joined with newlines)
 */

// ─── Types ───────────────────────────────────────────────────────────────────

export interface VCardData {
  /** Full name / title (first line of input) */
  fullName: string;
  /** Phone numbers detected */
  phones: Array<{
    number: string;  // E.164 format: +919876543210
    type?: 'CELL' | 'WORK' | 'HOME' | 'FAX';
  }>;
  /** Email addresses detected */
  emails: string[];
  /** URLs detected */
  urls: string[];
  /** Additional bullet-point lines → stored as NOTE */
  notes: string[];
  /** Organization/company name (if detected from bullets) */
  organization?: string;
}

export interface VCardResult {
  /** The vCard 3.0 text content */
  vcard: string;
  /** Suggested filename */
  filename: string;
  /** Whether we have enough data to generate a useful vCard */
  isValid: boolean;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Escape a string for vCard format.
 * Per RFC 6350: backslashes, commas, semicolons, and newlines must be escaped.
 */
function escapeVCard(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/:/g, '\\:')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

/**
 * Try to split a full name into components for the N field.
 * Handles: "John Doe", "Dr. Jane Smith", "A. B. Sharma"
 * Falls back to putting everything in the surname if unparseable.
 */
function parseNameComponents(fullName: string): {
  familyName: string;
  givenName: string;
  additionalName: string;
  prefixes: string;
  suffixes: string;
} {
  const parts = fullName.trim().split(/\s+/);

  // Common name prefixes
  const PREFIXES = /^(Dr|Mr|Mrs|Ms|Miss|Prof|Rev|Sir|Madam|Fr|Br)\.?$/i;
  // Common name suffixes
  const SUFFIXES = /^(Jr|Sr|I{1,3}|IV|V|VI|VII|VIII|IX|X|PhD|MD|Esq)\.?$/i;

  let prefixes = '';
  let suffixes = '';
  const nameParts: string[] = [];

  for (const part of parts) {
    if (PREFIXES.test(part) && !prefixes && nameParts.length === 0) {
      prefixes = part.replace(/\.$/, '');
    } else if (SUFFIXES.test(part) && nameParts.length > 0) {
      suffixes = part.replace(/\.$/, '');
    } else {
      nameParts.push(part);
    }
  }

  if (nameParts.length === 0) {
    return { familyName: '', givenName: '', additionalName: '', prefixes, suffixes };
  }

  if (nameParts.length === 1) {
    return { familyName: nameParts[0], givenName: '', additionalName: '', prefixes, suffixes };
  }

  // Last part = family name, first part = given name, rest = additional
  const familyName = nameParts[nameParts.length - 1];
  const givenName = nameParts[0];
  const additionalName = nameParts.slice(1, -1).join(' ');

  return { familyName, givenName, additionalName, prefixes, suffixes };
}

/**
 * Try to detect an organization name from bullet lines.
 * Heuristics: look for lines that look like company names
 * (contain words like Inc, Ltd, LLC, Co, Corp, etc.)
 */
function detectOrganization(notes: string[]): string | undefined {
  const companySuffixes = /\b(?:inc|ltd|llc|co|corp|pty|gmbh|ag|sa|sarl|bv|bvba|oy|ab|as|a\/s|kk|kft|srl|spa|plc|se|nv)\b/i;
  for (const note of notes) {
    if (companySuffixes.test(note)) {
      return note.trim();
    }
  }
  return undefined;
}

/**
 * Sanitize a filename from a full name
 */
function sanitizeVCardFilename(name: string): string {
  return name
    .replace(/[^a-zA-Z0-9\s-_]/g, '')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .substring(0, 50) || 'contact';
}

// ─── Main Generator ──────────────────────────────────────────────────────────

/**
 * Generate a vCard 3.0 string from parsed Smart Card data.
 *
 * @param data - VCardData with name, phones, emails, urls, notes
 * @returns VCardResult with vcard text, filename, and validity flag
 */
export function generateVCard(data: VCardData): VCardResult {
  const lines: string[] = [];

  // Check if we have minimum useful data
  const hasContact = data.phones.length > 0 || data.emails.length > 0;
  const isValid = !!data.fullName.trim() && hasContact;

  // BEGIN
  lines.push('BEGIN:VCARD');
  lines.push('VERSION:3.0');

  // N (structured name) — required by vCard 3.0
  const nameParts = parseNameComponents(data.fullName);
  lines.push(`N:${escapeVCard(nameParts.familyName)};${escapeVCard(nameParts.givenName)};${escapeVCard(nameParts.additionalName)};${escapeVCard(nameParts.prefixes)};${escapeVCard(nameParts.suffixes)}`);

  // FN (formatted name) — required by vCard 3.0
  lines.push(`FN:${escapeVCard(data.fullName.trim())}`);

  // Organization (if detected)
  const org = data.organization || detectOrganization(data.notes);
  if (org) {
    lines.push(`ORG:${escapeVCard(org)}`);
  }

  // Phone numbers
  for (const phone of data.phones) {
    const type = phone.type || (phone.number.startsWith('+1') ? 'CELL' : 'CELL');
    lines.push(`TEL;TYPE=${type}:${phone.number}`);
  }

  // Email addresses
  for (const email of data.emails) {
    lines.push(`EMAIL;TYPE=INTERNET:${email.trim()}`);
  }

  // URLs
  for (const url of data.urls) {
    lines.push(`URL:${url.trim()}`);
  }

  // Notes (remaining bullet lines)
  if (data.notes.length > 0) {
    // Filter out the org line if we used it
    const noteLines = org
      ? data.notes.filter(n => n.trim() !== org)
      : data.notes;
    if (noteLines.length > 0) {
      lines.push(`NOTE:${escapeVCard(noteLines.join('\\n'))}`);
    }
  }

  // PRODID (identifies the generator)
  lines.push('PRODID:-//QREndlessPro//SmartQR//EN');

  // END
  lines.push('END:VCARD');

  const vcard = lines.join('\r\n');
  const filename = `${sanitizeVCardFilename(data.fullName)}.vcf`;

  return { vcard, filename, isValid };
}

/**
 * Check if the parsed card data has enough to offer a vCard export.
 * At minimum: a name/title + one contact method (phone or email).
 */
export function canExportVCard(data: VCardData): boolean {
  return !!data.fullName.trim() && (data.phones.length > 0 || data.emails.length > 0);
}

/**
 * Download a vCard as a .vcf file.
 */
export function downloadVCard(vcardResult: VCardResult): void {
  const blob = new Blob([vcardResult.vcard], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = vcardResult.filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  requestAnimationFrame(() => {
    setTimeout(() => {
      try { document.body.removeChild(link); } catch { /* removed */ }
      URL.revokeObjectURL(url);
    }, 100);
  });
}
