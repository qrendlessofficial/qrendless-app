/**
 * QREndlessPro — QR Capacity Calculator
 * ─────────────────────────────────────────────────────────────────────────────
 * Calculates whether a payload will fit in a scannable QR code at a given
 * error-correction level.
 *
 * QR Byte-mode capacity (ECC M):
 *   Version 10 →  119 bytes
 *   Version 15 →  253 bytes
 *   Version 20 →  422 bytes
 *   Version 25 →  589 bytes  (scans easily at 3cm print)
 *   Version 30 →  749 bytes  (scans fine at 4cm print)
 *   Version 35 →  946 bytes  (dense, needs 5cm+ or screen scan)
 *   Version 40 → 2953 bytes  (theoretical max, phone cameras handle this)
 *
 * Modern phone cameras can scan Version 40 QR codes displayed on screen.
 * The hard limit is the actual QR v40 byte-mode capacity (2953 chars).
 * We set conservative thresholds for print vs screen use.
 */

// ─── Capacity Thresholds ─────────────────────────────────────────────────────

/**
 * Hard limit — the actual QR Version 40 byte-mode capacity at ECC M.
 * Beyond this, the QR library will throw an error.
 */
export const QR_CAPACITY_HARD_LIMIT = 2953;

/**
 * "Red zone" starts here — QR will generate but is very dense.
 * Scanning requires screen display or large print (5cm+).
 */
export const QR_CAPACITY_WARN_THRESHOLD = 1800;

/**
 * "Green zone" — comfortably scannable even at small print sizes (2-3cm).
 */
export const QR_CAPACITY_SAFE_THRESHOLD = 800;

// ─── Types ───────────────────────────────────────────────────────────────────

export type CapacityZone = 'empty' | 'green' | 'yellow' | 'red' | 'overflow';

export interface CapacityStatus {
  /** Which visual zone the payload falls into */
  zone: CapacityZone;
  /** Current encoded length (0 if no input) */
  encodedLength: number;
  /** Hard capacity limit */
  hardLimit: number;
  /** Percentage of hard limit (0-100+) */
  percent: number;
  /** Human-readable message */
  message: string;
  /** Whether generation should be blocked */
  blocked: boolean;
  /** How many characters over the limit (0 if under) */
  overBy: number;
}

// ─── Main Function ───────────────────────────────────────────────────────────

/**
 * Calculate QR capacity status for a given data-URI payload.
 */
export function calculateCapacityStatus(dataUriLength: number): CapacityStatus {
  if (dataUriLength === 0) {
    return {
      zone: 'empty',
      encodedLength: 0,
      hardLimit: QR_CAPACITY_HARD_LIMIT,
      percent: 0,
      message: '',
      blocked: false,
      overBy: 0,
    };
  }

  const percent = Math.round((dataUriLength / QR_CAPACITY_HARD_LIMIT) * 100);

  if (dataUriLength > QR_CAPACITY_HARD_LIMIT) {
    return {
      zone: 'overflow',
      encodedLength: dataUriLength,
      hardLimit: QR_CAPACITY_HARD_LIMIT,
      percent,
      message: `Too large — ${dataUriLength.toLocaleString()} chars exceeds ${QR_CAPACITY_HARD_LIMIT.toLocaleString()} limit. Use "Essentials only" to trim.`,
      blocked: true,
      overBy: dataUriLength - QR_CAPACITY_HARD_LIMIT,
    };
  }

  if (dataUriLength > QR_CAPACITY_WARN_THRESHOLD) {
    return {
      zone: 'red',
      encodedLength: dataUriLength,
      hardLimit: QR_CAPACITY_HARD_LIMIT,
      percent,
      message: `Dense QR — scans best on screen or large print. ${dataUriLength.toLocaleString()} / ${QR_CAPACITY_HARD_LIMIT.toLocaleString()} chars`,
      blocked: false,
      overBy: 0,
    };
  }

  if (dataUriLength > QR_CAPACITY_SAFE_THRESHOLD) {
    return {
      zone: 'yellow',
      encodedLength: dataUriLength,
      hardLimit: QR_CAPACITY_HARD_LIMIT,
      percent,
      message: `Good — ${dataUriLength.toLocaleString()} / ${QR_CAPACITY_HARD_LIMIT.toLocaleString()} chars`,
      blocked: false,
      overBy: 0,
    };
  }

  return {
    zone: 'green',
    encodedLength: dataUriLength,
    hardLimit: QR_CAPACITY_HARD_LIMIT,
    percent,
    message: `Comfortable — ${dataUriLength.toLocaleString()} / ${QR_CAPACITY_HARD_LIMIT.toLocaleString()} chars`,
    blocked: false,
    overBy: 0,
  };
}

// ─── Estimate Data URI Length ────────────────────────────────────────────────

/**
 * Estimate the final data:text/html;charset=utf-8;base64,... URI length
 * from the raw HTML string, WITHOUT actually encoding it.
 */
export function estimateDataUriLength(htmlString: string): number {
  const byteLength = new TextEncoder().encode(htmlString).length;
  const base64Length = Math.ceil(byteLength / 3) * 4;
  const prefix = 'data:text/html;charset=utf-8;base64,';
  return prefix.length + base64Length;
}

// ─── Essentials-Only Trimmer ─────────────────────────────────────────────────

/**
 * Given the parsed card data, return an essentials-only version that keeps
 * title + contact actions (phone/email/url) and drops bullet lines.
 */
export function trimToEssentials(
  title: string,
  actions: Array<{ type: string; label: string; href: string }>,
): string {
  const lines: string[] = [title];
  for (const action of actions) {
    if (action.type === 'phone') {
      const phoneNum = action.label.replace(/^📞\s*Call\s*/, '').trim();
      lines.push(phoneNum);
    } else if (action.type === 'email') {
      const email = action.label.replace(/^✉️\s*/, '').trim();
      lines.push(email);
    } else if (action.type === 'url') {
      lines.push(action.href);
    }
  }
  return lines.join('\n');
}
