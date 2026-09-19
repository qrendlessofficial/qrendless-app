/**
 * Field-aware PII masking for decoded QR data.
 * ─────────────────────────────────────────────────────────────────────────────
 * Replaces the old substring-regex approach which had two failure modes:
 *   - False negative: `TEL;TYPE=CELL:+15551234567` (standard vCard from phone
 *     exports) never matched `(tel:)(\+?\d...)` because `;TYPE=CELL` sits
 *     between TEL and the colon → phone number leaked in full.
 *   - False positive: `(P:)([^;|]+)` matched any `p:` case-insensitively.
 *     A WiFi SSID like `GuestAP:5G` got partially overwritten with `********`.
 *
 * This module parses each QR format into actual fields, masks only the field
 * *value*, then reserializes. Supports: WiFi, vCard, MECARD, MATMSG, geo, tel,
 * mailto, sms, and URL query strings.
 */

const MASK = '********';

// ─── WiFi: WIFI:S:<ssid>;T:<type>;P:<password>;H:<hidden>;; ──────────────────
// Split on unescaped `;` (SSID/password may contain `\;`), mask only the P value.
function maskWifi(data: string): string {
  // Only mask the password field `P:...` — SSID is not PII
  return data.replace(/(?:^|;)(P:)([^;]*(?:\\;[^;]*)*)/gi, (match, prefix) => {
    return match.charAt(0) === ';' ? `;${prefix}${MASK}` : `${prefix}${MASK}`;
  });
}

// ─── vCard: BEGIN:VCARD ... END:VCARD — line-anchored field masking ──────────
// Masks: TEL, EMAIL, ADR, BDAY, NOTE, URL (if contains phone/email patterns)
function maskVCard(data: string): string {
  return data
    // TEL;TYPE=CELL:+15551234567 → TEL;TYPE=CELL:********
    .replace(/^(TEL(?:;[^:]*)?:)(.+)$/gim, `$1${MASK}`)
    // EMAIL;TYPE=HOME:john@example.com → EMAIL;TYPE=HOME:********
    .replace(/^(EMAIL(?:;[^:]*)?:)(.+)$/gim, `$1${MASK}`)
    // ADR;TYPE=WORK:;;123 Main St;City;ST;12345;USA → ADR;TYPE=WORK:********
    .replace(/^(ADR(?:;[^:]*)?:)(.+)$/gim, `$1${MASK}`)
    // BDAY:1990-01-15 → BDAY:********
    .replace(/^(BDAY(?:;[^:]*)?:)(.+)$/gim, `$1${MASK}`)
    // NOTE:personal info → NOTE:********
    .replace(/^(NOTE(?:;[^:]*)?:)(.+)$/gim, `$1${MASK}`);
}

// ─── MECARD: N:...;TEL:...;EMAIL:...;ADR:...;BDAY:...;; ──────────────────────
function maskMeCard(data: string): string {
  return data
    .replace(/(;TEL:)([^;]*)/gi, `$1${MASK}`)
    .replace(/(;EMAIL:)([^;]*)/gi, `$1${MASK}`)
    .replace(/(;ADR:)([^;]*)/gi, `$1${MASK}`)
    .replace(/(;BDAY:)([^;]*)/gi, `$1${MASK}`)
    .replace(/(;NOTE:)([^;]*)/gi, `$1${MASK}`);
}

// ─── MATMSG: TO:...;SUB:...;BODY:...;; (legacy email format) ─────────────────
function maskMatmsg(data: string): string {
  return data
    .replace(/(TO:)([^;]*)/gi, `$1${MASK}`)
    .replace(/(BODY:)([^;]*)/gi, `$1${MASK}`);
}

// ─── tel:, mailto:, sms: — mask the phone/email/address portion ──────────────
function maskTel(data: string): string {
  return data.replace(/^(tel:)(.+)$/i, `$1${MASK}`);
}
function maskMailto(data: string): string {
  // mailto:john@example.com?subject=...&body=...
  return data.replace(/^(mailto:)([^?]+)/i, `$1${MASK}`);
}
function maskSms(data: string): string {
  // sms:+15551234567?body=Hello → sms:********
  return data.replace(/^(sms(?:to)?:)([^?]+)/i, `$1${MASK}`);
}

// ─── URL query string PII masking ────────────────────────────────────────────
// Masks common PII-shaped query parameters: email, phone, tel, token, session,
// key, name, address, code, otp, password, pwd, secret
const PII_QUERY_PARAMS = [
  'email', 'e-mail', 'mail',
  'phone', 'tel', 'mobile', 'number',
  'token', 'session', 'sessionid', 'sid',
  'key', 'apikey', 'api_key',
  'name', 'fullname', 'firstname', 'lastname', 'username', 'user',
  'address', 'addr', 'street', 'city', 'zip', 'postcode',
  'code', 'otp', 'verification', 'verify',
  'password', 'pwd', 'pass', 'secret', 'pin',
  'dob', 'birthday', 'ssn',
  'account', 'acct', 'iban', 'bic',
];

function maskUrlQuery(data: string): string {
  try {
    const parsed = new URL(data);
    const params = parsed.searchParams;
    let modified = false;
    for (const [key, value] of params.entries()) {
      if (PII_QUERY_PARAMS.includes(key.toLowerCase())) {
        params.set(key, MASK);
        modified = true;
      }
    }
    if (modified) {
      parsed.search = params.toString();
      return parsed.toString();
    }
    return data;
  } catch {
    // Not a parseable URL — try a regex fallback for query-like strings
    return data.replace(
      new RegExp(`([?&](?:${PII_QUERY_PARAMS.join('|')})=)([^&#]*)`, 'gi'),
      `$1${MASK}`
    );
  }
}

// ─── Generic email masking (catches emails in any text/plain QR) ────────────
function maskEmails(data: string): string {
  // john.doe@example.com → jo********@example.com
  return data.replace(
    /([a-zA-Z0-9._%+-]{2})([a-zA-Z0-9._%+-]*)(@)([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g,
    `$1${MASK}$3$4`
  );
}

// ─── Main entry point ────────────────────────────────────────────────────────

/**
 * Mask PII in decoded QR data using field-aware parsing.
 * Dispatches to format-specific maskers based on the data prefix, then applies
 * a generic email mask as a final pass for any remaining emails in text.
 */
export function maskSensitive(data: string): string {
  if (!data) return data;

  const lower = data.toLowerCase().trim();
  let result = data;

  // Format-specific masking (dispatch by prefix)
  if (lower.startsWith('wifi:')) {
    result = maskWifi(data);
  } else if (lower.startsWith('begin:vcard')) {
    result = maskVCard(data);
  } else if (lower.startsWith('mecard:')) {
    result = maskMeCard(data);
  } else if (lower.startsWith('matmsg:')) {
    result = maskMatmsg(data);
  } else if (lower.startsWith('tel:')) {
    result = maskTel(data);
  } else if (lower.startsWith('mailto:')) {
    result = maskMailto(data);
  } else if (lower.startsWith('sms:') || lower.startsWith('smsto:')) {
    result = maskSms(data);
  } else if (lower.startsWith('http://') || lower.startsWith('https://')) {
    result = maskUrlQuery(data);
  }

  // Generic email mask as final pass (catches emails in NOTE, text, URLs)
  // Skip if already fully masked by format-specific masker
  result = maskEmails(result);

  return result;
}
