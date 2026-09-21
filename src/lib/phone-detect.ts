/**
 * QREndlessPro — Global Phone Number Detection
 * ─────────────────────────────────────────────────────────────────────────────
 * Detects real phone numbers while avoiding false positives on:
 *   - Dates: 01-01-2026, 12/25/2025, 2024-01-15, 25.12.2024
 *   - Reference/order numbers: Ref 45 678 912, Order No. 12345
 *   - Version numbers: v1.2.3
 *   - Decimal numbers: 3.14, 99.99%
 *
 * Supports real global formats per ITU E.164 (7–15 digits):
 *   - India:    +91 98765 43210, 98765 43210
 *   - US/CA:    +1 (555) 123-4567, 555-123-4567
 *   - UK:       +44 20 7946 0958, 020 7946 0958
 *   - UAE:      +971 50 123 4567
 *   - Japan:    +81 90 1234 5678
 *   - China:    +86 138 0013 8000
 */

// ─── Types ───────────────────────────────────────────────────────────────────

export interface PhoneDetection {
  /** Is this a phone number? */
  isPhone: boolean;
  /** The matched phone string (original formatting) */
  raw: string;
  /** Clean phone number for tel: URI (digits only with leading +) */
  telUri: string;
  /** Confidence: 'high' or 'low' */
  confidence: 'high' | 'low';
}

// ─── Regex Patterns ──────────────────────────────────────────────────────────

/**
 * Date patterns to EXCLUDE — these match digit sequences that are clearly dates.
 * Matches: DD-MM-YYYY, DD/MM/YYYY, DD.MM.YYYY, MM-DD-YYYY, MM/DD/YYYY,
 *          YYYY-MM-DD, YYYY/MM/DD, DD-MMM-YYYY (01-Jan-2026)
 */
const DATE_REGEX = /\b(\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}|\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.](?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[-/.]\d{2,4})\b/gi;

/**
 * Non-phone labels that precede reference/order/ID numbers.
 * If one of these appears right before a digit sequence in the same line,
 * it's NOT a phone number.
 */
const NON_PHONE_LABELS = /\b(?:ref|order|id|no|invoice|receipt|ticket|account|serial|pin|code|num|number|amt|amount|qty|total|price|rate|fee|tax|gst|vat|serial|batch|tracking|reference)\b\s*[:.]?\s*/i;

/**
 * Main phone detection regex.
 * Matches international and local phone formats:
 *   +CC NNN NNNNN    (international with spaces)
 *   +CC-NNN-NNNNN    (international with dashes)
 *   +CC (NNN) NNNN   (international with parens)
 *   (NNN) NNN-NNNN   (US-style area code)
 *   NNN-NNN-NNNN     (dash-separated)
 *   NNNNN NNNNN      (space-separated, e.g. India 5+5)
 *   0NNNN NNNNNN     (UK/EU local with leading 0)
 */
const PHONE_REGEX = /(?:\+?\d{1,3}[\s\-().]?)?(?:\(?\d{1,5}\)?[\s\-().]?){1,3}\d{2,5}(?:[\s\-().]?\d{2,5}){0,2}/g;

/**
 * Check if a matched string has a plausible phone digit count (7–15 per ITU E.164)
 */
function getDigitCount(s: string): number {
  return (s.match(/\d/g) || []).length;
}

function isPlausiblePhoneLength(s: string): boolean {
  const digits = getDigitCount(s);
  return digits >= 7 && digits <= 15;
}

/**
 * Check if a match is actually a date pattern
 * (Used internally via dateRanges pre-computation)
 */
function _isDatePattern(line: string, matchStart: number, matchEnd: number): boolean {
  // Reset regex lastIndex
  DATE_REGEX.lastIndex = 0;
  let dateMatch;
  while ((dateMatch = DATE_REGEX.exec(line)) !== null) {
    // If the phone match overlaps with a date match, it's a date
    if (dateMatch.index < matchEnd && dateMatch.index + dateMatch[0].length > matchStart) {
      return true;
    }
  }
  return false;
}

/**
 * Check if the line has a non-phone label before the digit sequence
 */
function hasNonPhoneLabel(line: string, matchStart: number): boolean {
  // Check if there's a non-phone label before the match
  const beforeMatch = line.substring(0, matchStart);
  // Check for labels like "Ref:", "Order No.", "ID:" right before
  const labelMatch = beforeMatch.match(/(?:ref|order|invoice|receipt|ticket|account|serial|pin|code|id|no|num|number|amt|amount|qty|total|price|rate|fee|tax|gst|vat|batch|tracking|reference)\s*[:.]?\s*$/i);
  return !!labelMatch;
}

/**
 * Check if the match is a version number (v1.2.3, v10.20.30)
 */
function isVersionNumber(line: string, matchStart: number): boolean {
  if (matchStart > 0) {
    const charBefore = line[matchStart - 1];
    if (charBefore === 'v' || charBefore === 'V') {
      return true;
    }
  }
  // Also check for patterns like "1.2.3" or "2.0.0" that look like versions
  const beforeMatch = line.substring(0, matchStart);
  if (/\bv?\d+\.\d+\.$/.test(beforeMatch)) {
    return true;
  }
  return false;
}

/**
 * Check if the match looks like a decimal number (3.14, 99.99%, $1,234.56)
 */
function isDecimalOrCurrency(line: string, matchStr: string, matchStart: number): boolean {
  // If followed by % or currency symbol
  const afterMatch = line.substring(matchStart + matchStr.length).trimStart();
  if (/^[%₹$€£¥]/.test(afterMatch)) return true;
  // If preceded by currency symbol
  if (matchStart > 0) {
    const charBefore = line[matchStart - 1];
    if ('₹$€£¥'.includes(charBefore)) return true;
  }
  // If it's a simple decimal like 3.14 or 99.99
  if (/^\d+\.\d{1,2}$/.test(matchStr.replace(/[\s,]/g, ''))) {
    const digits = getDigitCount(matchStr);
    if (digits <= 5) return true; // Short decimals aren't phone numbers
  }
  return false;
}

// ─── Main Detection Function ─────────────────────────────────────────────────

/**
 * Detect phone numbers in a single line of text.
 * Returns all phone numbers found, or empty array if none.
 *
 * IMPORTANT: When detection is ambiguous, we prefer NOT detecting (returning empty)
 * over wrongly detecting a date/reference as a phone — a missed phone button is
 * a minor inconvenience, a bogus "Call" button on a date is embarrassing.
 */
export function detectPhones(line: string): PhoneDetection[] {
  const results: PhoneDetection[] = [];

  // First, find all date ranges in the line to exclude
  const dateRanges: Array<[number, number]> = [];
  DATE_REGEX.lastIndex = 0;
  let dateMatch;
  while ((dateMatch = DATE_REGEX.exec(line)) !== null) {
    dateRanges.push([dateMatch.index, dateMatch.index + dateMatch[0].length]);
  }

  // Check for non-phone label anywhere in the line
  const hasLabel = NON_PHONE_LABELS.test(line);

  // Reset phone regex
  PHONE_REGEX.lastIndex = 0;
  let match;
  while ((match = PHONE_REGEX.exec(line)) !== null) {
    const raw = match[0];
    const start = match.index;
    const end = start + raw.length;

    // Skip if digit count is not plausible for a phone number
    if (!isPlausiblePhoneLength(raw)) continue;

    // Skip if this overlaps with a date pattern
    const overlapsDate = dateRanges.some(([ds, de]) => start < de && end > ds);
    if (overlapsDate) continue;

    // Skip if preceded by a non-phone label
    if (hasNonPhoneLabel(line, start)) continue;

    // Skip if it's a version number
    if (isVersionNumber(line, start)) continue;

    // Skip if it looks like a decimal/currency amount
    if (isDecimalOrCurrency(line, raw, start)) continue;

    // Skip if the line has a strong non-phone label context
    if (hasLabel && getDigitCount(raw) <= 10) continue;

    // Build the tel: URI
    const cleanPhone = raw.replace(/[\s\-().]/g, '');
    const telUri = cleanPhone.startsWith('+') ? `tel:${cleanPhone}` : `tel:+${cleanPhone}`;

    // Determine confidence
    const confidence: 'high' | 'low' = raw.startsWith('+') || raw.startsWith('(') || /^\d{3}[-\s]/.test(raw)
      ? 'high'
      : 'low';

    results.push({
      isPhone: true,
      raw: raw.trim(),
      telUri,
      confidence,
    });
  }

  return results;
}

/**
 * Quick check: does this line contain a phone number?
 */
export function hasPhone(line: string): boolean {
  return detectPhones(line).length > 0;
}
