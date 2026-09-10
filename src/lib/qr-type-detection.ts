/**
 * QR type detection — 3-tier confidence model + expanded format support.
 * ─────────────────────────────────────────────────────────────────────────────
 * Replaces the binary static/dynamic model which overclaimed "will not expire"
 * for any URL not on the dynamic domain list. White-label dynamic QR platforms
 * that redirect through a business's own domain (go.company.com) will never
 * match a public domain list — no amount of list maintenance fixes that.
 *
 * Three tiers:
 *   - definitely_static — data embedded in QR pattern, provably can't expire
 *   - known_dynamic     — hostname matched the curated redirect-service list
 *   - unverified_url    — any other http/https URL (honest: "we can't confirm")
 */

import domainsJson from './dynamic-qr-domains.json';

const DYNAMIC_QR_DOMAINS: string[] = domainsJson.domains;

export type ConfidenceTier = 'definitely_static' | 'known_dynamic' | 'unverified_url';

export interface QrDetection {
  type: string;
  tier: ConfidenceTier;
  /** @deprecated — use tier instead. Kept for backward compat with ExpiryResult */
  isStatic: boolean;
  /** @deprecated — use tier instead */
  isDynamic: boolean;
  explanation: string;
  /** Risk level for the result card color coding */
  riskLevel: 'none' | 'low' | 'medium' | 'high';
}

// App/URI scheme QR codes — always static (data stored in QR pattern)
const APP_SCHEMES = [
  'whatsapp://', 'whatsapp:',
  'tg://', 'telegram:',
  'skype:', 'facetime:', 'facetime-audio:',
  'snapchat://', 'fb://', 'instagram://',
  'twitter://', 'linkedin://', 'tiktok://',
  'market://', 'intent://', 'app://',
  'otpauth:', 'otp:', 'totp:',
  'line://', 'viber://',
  'spotify:', 'comgooglemaps://', 'waze://',
  'zoommtg:', 'zoomus:',
  'mailto:', 'tel:', 'sms:', 'smsto:', 'sms_to:',
];

// Crypto URI schemes — all static (wallet address embedded in QR)
const CRYPTO_SCHEMES = [
  'bitcoin:', 'ethereum:', 'litecoin:', 'dogecoin:',
  'ripple:', 'monero:', 'bitcoincash:', 'zcash:',
];

/**
 * Check if a URL's hostname matches a dynamic QR service domain.
 * Uses proper URL parsing — 'bit.ly' matches 'bit.ly/abc' and 'www.bit.ly/abc'
 * but NOT 'my-bit.ly.example.com' (prevents false positives).
 */
export function isDynamicUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname.toLowerCase();
    return DYNAMIC_QR_DOMAINS.some((domain) => {
      return hostname === domain || hostname.endsWith('.' + domain);
    });
  } catch {
    // If URL parsing fails, fall back to substring check (less accurate)
    const lower = url.toLowerCase();
    return DYNAMIC_QR_DOMAINS.some((d) => lower.includes(d));
  }
}

/**
 * Detect QR type from decoded data with 3-tier confidence.
 */
export function detectQRType(data: string): QrDetection {
  const lower = data.toLowerCase().trim();

  // ─── Definitely static: data embedded in QR pattern ──────────────────────

  if (lower.startsWith('wifi:')) {
    return {
      type: 'WiFi QR',
      tier: 'definitely_static',
      isStatic: true, isDynamic: false,
      riskLevel: 'none',
      explanation: 'WiFi QR codes store the network name and password directly in the QR pattern. They never expire — the data is physically encoded in the dots.',
    };
  }

  if (lower.startsWith('begin:vcard') || lower.startsWith('mecard:')) {
    return {
      type: 'Contact QR',
      tier: 'definitely_static',
      isStatic: true, isDynamic: false,
      riskLevel: 'none',
      explanation: 'Contact (vCard/MECARD) QR codes store name, phone, and email directly in the QR pattern. They never expire.',
    };
  }

  if (lower.startsWith('tel:')) {
    return {
      type: 'Phone QR',
      tier: 'definitely_static',
      isStatic: true, isDynamic: false,
      riskLevel: 'none',
      explanation: 'Phone QR codes store the phone number directly in the QR pattern. They never expire.',
    };
  }

  if (lower.startsWith('mailto:')) {
    return {
      type: 'Email QR',
      tier: 'definitely_static',
      isStatic: true, isDynamic: false,
      riskLevel: 'none',
      explanation: 'Email QR codes store the email address directly in the QR pattern. They never expire.',
    };
  }

  if (lower.startsWith('sms:') || lower.startsWith('smsto:')) {
    return {
      type: 'SMS QR',
      tier: 'definitely_static',
      isStatic: true, isDynamic: false,
      riskLevel: 'none',
      explanation: 'SMS QR codes store the phone number and message directly in the QR pattern. They never expire.',
    };
  }

  // MATMSG — legacy email format (older generators)
  if (lower.startsWith('matmsg:')) {
    return {
      type: 'Email QR (MATMSG)',
      tier: 'definitely_static',
      isStatic: true, isDynamic: false,
      riskLevel: 'none',
      explanation: 'MATMSG is a legacy email QR format. The email address, subject, and body are stored directly in the QR pattern. It never expires.',
    };
  }

  if (lower.startsWith('geo:')) {
    return {
      type: 'Location QR',
      tier: 'definitely_static',
      isStatic: true, isDynamic: false,
      riskLevel: 'none',
      explanation: 'Location QR codes store coordinates directly in the QR pattern. They never expire.',
    };
  }

  // Crypto URIs
  if (CRYPTO_SCHEMES.some((s) => lower.startsWith(s))) {
    return {
      type: 'Crypto QR',
      tier: 'definitely_static',
      isStatic: true, isDynamic: false,
      riskLevel: 'none',
      explanation: 'Crypto QR codes store the wallet address directly in the QR pattern. They never expire.',
    };
  }

  if (lower.startsWith('begin:vevent') || lower.startsWith('begin:vcalendar')) {
    return {
      type: 'Event QR',
      tier: 'definitely_static',
      isStatic: true, isDynamic: false,
      riskLevel: 'none',
      explanation: 'Event (vCalendar) QR codes store event details directly in the QR pattern. They never expire.',
    };
  }

  // UPI payment (India) — upi://pay?pa=...&pn=...&am=...
  if (lower.startsWith('upi:') || lower.startsWith('upi://')) {
    return {
      type: 'UPI Payment QR',
      tier: 'definitely_static',
      isStatic: true, isDynamic: false,
      riskLevel: 'none',
      explanation: 'UPI payment QR codes store the payee VPA, amount, and note directly in the QR pattern. They never expire — the payment is processed by the bank/UPI app at scan time, not by a redirect service.',
    };
  }

  // SEPA / EPC QR (European bank transfer) — starts with BCD\n00X\n1\nSCT
  if (lower.startsWith('bcd')) {
    // Verify it's an EPC QR code (BCD format)
    const lines = data.split('\n');
    if (lines.length >= 4 && lines[2] === '1' && lines[3] === 'SCT') {
      return {
        type: 'SEPA/EPC Payment QR',
        tier: 'definitely_static',
        isStatic: true, isDynamic: false,
        riskLevel: 'none',
        explanation: 'SEPA/EPC QR codes store the bank transfer details (IBAN, BIC, amount, recipient) directly in the QR pattern. They never expire — the payment is initiated by the banking app, not a redirect service.',
      };
    }
  }

  // SPD (Czech/Slovak payment) — SPD*1.0*...
  if (lower.startsWith('spd*')) {
    return {
      type: 'SPD Payment QR',
      tier: 'definitely_static',
      isStatic: true, isDynamic: false,
      riskLevel: 'none',
      explanation: 'SPD payment QR codes (Czech/Slovak) store bank transfer details directly in the QR pattern. They never expire.',
    };
  }

  // EMV Merchant-Presented QR (PIX/Brazil, PromptPay/Thailand, PayNow/Singapore)
  // TLV-encoded string starting with "000201" — detect by pattern
  if (/^000201/i.test(data.trim()) && data.length > 20) {
    return {
      type: 'EMV Payment QR',
      tier: 'definitely_static',
      isStatic: true, isDynamic: false,
      riskLevel: 'none',
      explanation: 'EMV Merchant-Presented QR codes (used for PIX, PromptPay, PayNow, and similar payment rails) store the merchant account and amount directly in the QR pattern. They never expire — the payment is processed by the payment rail at scan time.',
    };
  }

  // App/URI scheme QR codes — always static
  if (APP_SCHEMES.some((s) => lower.startsWith(s))) {
    return {
      type: 'App QR',
      tier: 'definitely_static',
      isStatic: true, isDynamic: false,
      riskLevel: 'none',
      explanation: 'App QR codes store a deep link directly in the QR pattern. They never expire, but the app must be installed to scan them.',
    };
  }

  // Generic deep link detection (word:// or word:) — static, not "Text QR"
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(data) && !lower.startsWith('http')) {
    return {
      type: 'Deep Link QR',
      tier: 'definitely_static',
      isStatic: true, isDynamic: false,
      riskLevel: 'none',
      explanation: 'This QR code stores a deep link (custom URI scheme) directly in the QR pattern. It never expires, but requires the matching app to be installed.',
    };
  }

  // ─── URL: 3-tier classification ──────────────────────────────────────────

  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    if (isDynamicUrl(data)) {
      return {
        type: 'Dynamic URL QR',
        tier: 'known_dynamic',
        isStatic: false, isDynamic: true,
        riskLevel: 'high',
        explanation: 'This QR code uses a short redirect URL from a known dynamic QR code service or link shortener (e.g. bit.ly, qrco.de). The service controls where the QR code points. If the service shuts down or the subscription ends, this QR code will stop working.',
      };
    }

    // Unverified URL — honest about uncertainty
    return {
      type: 'URL QR',
      tier: 'unverified_url',
      isStatic: false, isDynamic: false,
      riskLevel: 'medium',
      explanation: 'This QR code stores a direct URL. It may be a permanent static link (never expires) OR a dynamic link routed through a white-label redirect service we don\'t recognize (e.g. go.company.com). We cannot confirm which — check with whoever generated the QR code. The URL itself will only stop working if the website is taken down.',
    };
  }

  // Plain text (any non-empty content that didn't match above)
  if (data.length > 0) {
    return {
      type: 'Text QR',
      tier: 'definitely_static',
      isStatic: true, isDynamic: false,
      riskLevel: 'none',
      explanation: 'Text QR codes store information directly in the QR pattern. They never expire.',
    };
  }

  return {
    type: 'Unknown QR',
    tier: 'unverified_url',
    isStatic: false, isDynamic: false,
    riskLevel: 'medium',
    explanation: 'Could not determine the QR code type.',
  };
}

/**
 * Get a human-readable label for the confidence tier.
 */
export function getTierLabel(tier: ConfidenceTier): string {
  switch (tier) {
    case 'definitely_static':
      return 'Static — Will Not Expire';
    case 'known_dynamic':
      return 'Dynamic — May Expire';
    case 'unverified_url':
      return 'Unverified URL — Cannot Confirm';
  }
}
