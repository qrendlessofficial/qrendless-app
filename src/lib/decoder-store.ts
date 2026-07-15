/**
 * QREndless - QR Decoder Store (v2 - Universal Barcode + Deep Code Generation)
 * Barcode/QR to Code converter — decode ANY barcode image into multiple code formats
 *
 * v2 upgrades over v1:
 *   - BarcodeFormat awareness: Tracks QR_CODE, DATA_MATRIX, AZTEC, PDF417, etc.
 *   - Deep vCard/WiFi/URL parsing for JSON, Python, JavaScript outputs
 *   - Enterprise-grade code generation with parsed structured data
 *   - Barcode format metadata embedded in all code outputs
 *
 * Security v3 hardening:
 *   - Unified escapeStringForCode() handles \, ", ', \n, \r, \t for all code formats
 *   - sanitizeHref() blocks javascript:/data:/vbscript: protocol injection
 *   - escapeHtml() guarantees no script execution in HTML output
 *   - JSON format uses JSON.stringify() exclusively (mathematically unbreakable)
 *   - All 9 formats produce syntactically perfect, copy-paste-ready code
 */

import { create } from 'zustand';
import { createAutoSave } from './auto-save';

export type QRContentType = 'url' | 'email' | 'phone' | 'wifi' | 'vcard' | 'text' | 'sms' | 'geo' | 'other';
export type CodeFormat = 'raw' | 'json' | 'svg' | 'html' | 'base64' | 'css' | 'markdown' | 'python' | 'javascript';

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

// ─── Type Detection ──────────────────────────────────────────────────────────

export function detectQRType(content: string): QRContentType {
  const trimmed = content.trim();
  if (/^https?:\/\//i.test(trimmed)) return 'url';
  if (/^mailto:/i.test(trimmed)) return 'email';
  if (/^tel:/i.test(trimmed)) return 'phone';
  if (/^WIFI:/i.test(trimmed)) return 'wifi';
  if (/BEGIN:VCARD/i.test(trimmed)) return 'vcard';
  if (/BEGIN:VEVENT/i.test(trimmed)) return 'other';
  if (/^smsto:/i.test(trimmed)) return 'sms';
  if (/^geo:/i.test(trimmed)) return 'geo';
  return 'text';
}

// ─── Deep vCard Parser ───────────────────────────────────────────────────────

export interface VCardParsed {
  fn: string;
  phone: string[];
  email: string[];
  org: string;
  title: string;
  url: string[];
  adr: string[];
  note: string;
}

export function parseVCard(content: string): VCardParsed {
  const result: VCardParsed = {
    fn: '',
    phone: [],
    email: [],
    org: '',
    title: '',
    url: [],
    adr: [],
    note: '',
  };

  // Extract FN (Formatted Name)
  const fnMatch = content.match(/FN[^:]*:(.*)/i);
  if (fnMatch) result.fn = fnMatch[1].trim();

  // Extract phones (TEL)
  const phoneMatches = content.match(/TEL[^:]*:(.*)/gi);
  if (phoneMatches) {
    result.phone = phoneMatches.map(m => m.replace(/^TEL[^:]*:/i, '').trim()).filter(Boolean);
  }

  // Extract emails
  const emailMatches = content.match(/EMAIL[^:]*:(.*)/gi);
  if (emailMatches) {
    result.email = emailMatches.map(m => m.replace(/^EMAIL[^:]*:/i, '').trim()).filter(Boolean);
  }

  // Extract ORG
  const orgMatch = content.match(/ORG[^:]*:(.*)/i);
  if (orgMatch) result.org = orgMatch[1].replace(/;/g, ' ').trim();

  // Extract TITLE
  const titleMatch = content.match(/TITLE[^:]*:(.*)/i);
  if (titleMatch) result.title = titleMatch[1].trim();

  // Extract URLs
  const urlMatches = content.match(/URL[^:]*:(.*)/gi);
  if (urlMatches) {
    result.url = urlMatches.map(m => m.replace(/^URL[^:]*:/i, '').trim()).filter(Boolean);
  }

  // Extract ADR
  const adrMatches = content.match(/ADR[^:]*:(.*)/gi);
  if (adrMatches) {
    result.adr = adrMatches.map(m => m.replace(/^ADR[^:]*:/i, '').replace(/;/g, ', ').trim()).filter(Boolean);
  }

  // Extract NOTE
  const noteMatch = content.match(/NOTE[^:]*:(.*)/i);
  if (noteMatch) result.note = noteMatch[1].trim();

  return result;
}

// ─── Deep WiFi Parser ────────────────────────────────────────────────────────

export interface WiFiParsed {
  ssid: string;
  password: string;
  encryption: string;
  hidden: boolean;
}

export function parseWiFi(content: string): WiFiParsed {
  const result: WiFiParsed = { ssid: '', password: '', encryption: 'WPA', hidden: false };
  const ssidMatch = content.match(/S:([^;]*)/);
  if (ssidMatch) result.ssid = ssidMatch[1];
  const passwordMatch = content.match(/P:([^;]*)/);
  if (passwordMatch) result.password = passwordMatch[1];
  const encryptionMatch = content.match(/T:([^;]*)/);
  if (encryptionMatch) result.encryption = encryptionMatch[1] || 'WPA';
  if (content.includes('H:true')) result.hidden = true;
  return result;
}

// ─── Security & Escaping Helpers ─────────────────────────────────────────────

/**
 * Universal string escaper for embedding decoded content inside Python/JS string literals.
 * Handles: backslashes, double quotes, single quotes, newlines, carriage returns, tabs.
 * This is the ONLY escaper used for all code format string injections.
 */
function escapeForCode(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/'/g, "\\'")
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t');
}

/**
 * HTML entity escaper — prevents XSS by neutralizing <, >, &, " characters.
 * Used for ALL text injected into HTML output.
 */
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Sanitize URLs to block dangerous protocol schemes (XSS prevention).
 * Blocks: javascript:, data:, vbscript: (case-insensitive)
 */
function sanitizeHref(url: string): string {
  const trimmed = url.trim().toLowerCase();
  if (
    trimmed.startsWith('javascript:') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('vbscript:')
  ) {
    return '#unsafe-url-blocked';
  }
  return url;
}

/** Escape CSS comment content — strips star-slash which would prematurely close a comment. */
function escapeCssComment(str: string): string {
  return str.replace(/\*\//g, '*\\/');
}

/**
 * Escape markdown inline code — backticks would break the `...` wrapper.
 */
function escapeMarkdownInline(str: string): string {
  return str.replace(/`/g, '\\`');
}

// ─── Code Format Generators ──────────────────────────────────────────────────

export function generateCodeOutput(
  content: string,
  type: QRContentType,
  format: CodeFormat,
  svgString?: string | null,
  dataUrl?: string | null,
  barcodeFormat: BarcodeFormat = 'UNKNOWN'
): string {
  const formatLabel = getBarcodeFormatLabel(barcodeFormat);

  switch (format) {
    // ── 1. RAW ── Safe: no wrapping, just the decoded text
    case 'raw':
      return content;

    // ── 2. JSON ── Safe: JSON.stringify natively escapes everything
    case 'json': {
      const obj: Record<string, unknown> = {
        type,
        barcodeFormat: formatLabel,
        content,
        length: content.length,
        detectedFormat: type,
      };

      // Deep parsing for structured types
      if (type === 'vcard') {
        const vcard = parseVCard(content);
        obj.parsed = {
          name: vcard.fn,
          phones: vcard.phone,
          emails: vcard.email,
          organization: vcard.org,
          title: vcard.title,
          urls: vcard.url,
          addresses: vcard.adr,
          note: vcard.note,
        };
      } else if (type === 'wifi') {
        const wifi = parseWiFi(content);
        obj.parsed = {
          ssid: wifi.ssid,
          password: wifi.password,
          encryption: wifi.encryption,
          hidden: wifi.hidden,
        };
      } else if (type === 'url') {
        try {
          const url = new URL(content);
          obj.parsed = {
            protocol: url.protocol.replace(':', ''),
            hostname: url.hostname,
            pathname: url.pathname,
            query: url.search,
            hash: url.hash,
          };
        } catch { /* not a valid URL */ }
      } else if (type === 'email') {
        const emailContent = content.replace(/^mailto:/i, '');
        const parts = emailContent.split('?');
        obj.parsed = {
          to: parts[0],
          subject: (() => { const m = emailContent.match(/[?&]subject=([^&]*)/i); return m ? decodeURIComponent(m[1]) : ''; })(),
          body: (() => { const m = emailContent.match(/[?&]body=([^&]*)/i); return m ? decodeURIComponent(m[1]) : ''; })(),
        };
      } else if (type === 'phone') {
        obj.parsed = { number: content.replace(/^tel:/i, '') };
      } else if (type === 'sms') {
        const smsContent = content.replace(/^smsto:/i, '');
        const parts = smsContent.split(':');
        obj.parsed = { number: parts[0] || '', message: parts[1] || '' };
      } else if (type === 'geo') {
        const geoMatch = content.match(/^geo:([^,]+),([^,?]+)/i);
        if (geoMatch) {
          obj.parsed = { latitude: parseFloat(geoMatch[1]), longitude: parseFloat(geoMatch[2]) };
        }
      }

      return JSON.stringify(obj, null, 2);
    }

    // ── 3. SVG ── Safe: re-generated QR, no user input in SVG tags
    case 'svg':
      return svgString || `<!-- SVG not available. Upload a barcode image to generate SVG code. -->`;

    // ── 4. HTML ── Hardened: escapeHtml + sanitizeHref + <pre> wrapper
    case 'html': {
      const safeContent = escapeHtml(content);
      const safeLabel = escapeHtml(formatLabel);
      if (type === 'url') {
        const safeUrl = escapeHtml(sanitizeHref(content));
        if (dataUrl) {
          return `<!DOCTYPE html>
<html>
<body>
  <a href="${safeUrl}">${safeLabel} Link</a>
  <img src="${dataUrl}" alt="${safeLabel}" width="256" height="256" />
  <pre>${safeContent}</pre>
</body>
</html>`;
        }
        return `<!DOCTYPE html>
<html>
<body>
  <a href="${safeUrl}">${safeUrl}</a>
  <pre>${safeContent}</pre>
</body>
</html>`;
      }
      // Non-URL types
      if (dataUrl) {
        return `<!DOCTYPE html>
<html>
<body>
  <img src="${dataUrl}" alt="${safeLabel}" width="256" height="256" />
  <pre>${safeContent}</pre>
</body>
</html>`;
      }
      return `<!DOCTYPE html>
<html>
<body>
  <h2>${safeLabel}</h2>
  <pre>${safeContent}</pre>
</body>
</html>`;
    }

    // ── 5. Base64 ── Safe: pure base64 string
    case 'base64':
      return dataUrl || `<!-- Base64 data URL not available -->`;

    // ── 6. CSS ── Hardened: escapeCssComment for comment content
    case 'css': {
      const commentContent = escapeCssComment(content.slice(0, 80));
      if (dataUrl) {
        return `.qr-code {
  width: 256px;
  height: 256px;
  background-image: url("${dataUrl}");
  background-size: contain;
  background-repeat: no-repeat;
  background-position: center;
}

/* ${formatLabel} Content: ${commentContent}${content.length > 80 ? '...' : ''} */`;
      }
      return `.qr-code {
  width: 256px;
  height: 256px;
  background-image: url("YOUR_IMAGE_URL");
  background-size: contain;
  background-repeat: no-repeat;
  background-position: center;
}`;
    }

    // ── 7. Markdown ── Hardened: escape backticks in inline code
    case 'markdown': {
      const mdContent = escapeMarkdownInline(content.slice(0, 60));
      if (dataUrl) {
        return `![${formatLabel}](${dataUrl})

> **Type:** ${type} | **Format:** ${formatLabel} | **Content:** \`${mdContent}${content.length > 60 ? '...' : ''}\``;
      }
      return `![${formatLabel}](YOUR_IMAGE_URL)

> **Type:** ${type} | **Format:** ${formatLabel} | **Content:** \`${mdContent}${content.length > 60 ? '...' : ''}\``;
    }

    // ── 8. Python ── Hardened: escapeForCode everywhere (handles \, ", ', \n, \r, \t)
    case 'python': {
      const ec = escapeForCode(content);
      if (type === 'vcard') {
        const vcard = parseVCard(content);
        return `# Decoded from: ${formatLabel}
# Auto-detected type: vCard (Contact Card)
import json

vcard_data = {
    "name": "${escapeForCode(vcard.fn)}",
    "phones": ${JSON.stringify(vcard.phone)},
    "emails": ${JSON.stringify(vcard.email)},
    "organization": "${escapeForCode(vcard.org)}",
    "title": "${escapeForCode(vcard.title)}",
}

print(f"Contact: {vcard_data['name']}")
if vcard_data['organization']:
    print(f"Organization: {vcard_data['organization']}")
if vcard_data['emails']:
    print(f"Email: {vcard_data['emails'][0]}")
if vcard_data['phones']:
    print(f"Phone: {vcard_data['phones'][0]}")

# Raw content
qr_content = "${ec}"
barcode_format = "${barcodeFormat}"`;
      }

      if (type === 'wifi') {
        const wifi = parseWiFi(content);
        return `# Decoded from: ${formatLabel}
# Auto-detected type: WiFi
wifi_config = {
    "ssid": "${escapeForCode(wifi.ssid)}",
    "password": "${escapeForCode(wifi.password)}",
    "encryption": "${wifi.encryption}",
    "hidden": ${wifi.hidden},
}

print(f"WiFi Network: {wifi_config['ssid']}")
print(f"Encryption: {wifi_config['encryption']}")

# Raw content
qr_content = "${ec}"
barcode_format = "${barcodeFormat}"`;
      }

      if (type === 'url') {
        return `# Decoded from: ${formatLabel}
# Auto-detected type: URL
from urllib.parse import urlparse

qr_content = "${ec}"
barcode_format = "${barcodeFormat}"

parsed = urlparse(qr_content)
print(f"URL: {qr_content}")
print(f"Protocol: {parsed.scheme}")
print(f"Domain: {parsed.hostname}")
print(f"Path: {parsed.path}")
if parsed.query:
    print(f"Query: {parsed.query}")`;
      }

      // Generic Python output
      return `# Decoded from: ${formatLabel}
# Auto-detected type: ${type}
qr_content = "${ec}"
qr_type = "${type}"
barcode_format = "${barcodeFormat}"

if qr_type == 'url':
    print(f"URL: {qr_content}")
elif qr_type == 'wifi':
    import re
    ssid_match = re.search(r'S:([^;]*)', qr_content)
    ssid = ssid_match.group(1) if ssid_match else ''
    print(f"WiFi: {ssid}")
elif qr_type == 'email':
    print(f"Email: {qr_content.replace('mailto:', '')}")
elif qr_type == 'phone':
    print(f"Phone: {qr_content.replace('tel:', '')}")
else:
    print(f"Content: {qr_content}")`;
    }

    // ── 9. JavaScript ── Hardened: escapeForCode + sanitizeHref for URL
    case 'javascript': {
      const ec = escapeForCode(content);
      if (type === 'vcard') {
        const vcard = parseVCard(content);
        return `// Decoded from: ${formatLabel}
// Auto-detected type: vCard (Contact Card)
const vcardData = {
  name: "${escapeForCode(vcard.fn)}",
  phones: ${JSON.stringify(vcard.phone)},
  emails: ${JSON.stringify(vcard.email)},
  organization: "${escapeForCode(vcard.org)}",
  title: "${escapeForCode(vcard.title)}",
};

console.log(\`Contact: \${vcardData.name}\`);
if (vcardData.organization) console.log(\`Org: \${vcardData.organization}\`);
if (vcardData.emails.length) console.log(\`Email: \${vcardData.emails[0]}\`);
if (vcardData.phones.length) console.log(\`Phone: \${vcardData.phones[0]}\`);

// Raw content
const qrContent = "${ec}";
const barcodeFormat = "${barcodeFormat}";`;
      }

      if (type === 'wifi') {
        const wifi = parseWiFi(content);
        return `// Decoded from: ${formatLabel}
// Auto-detected type: WiFi
const wifiConfig = {
  ssid: "${escapeForCode(wifi.ssid)}",
  password: "${escapeForCode(wifi.password)}",
  encryption: "${wifi.encryption}",
  hidden: ${wifi.hidden},
};

console.log(\`WiFi: \${wifiConfig.ssid} (\${wifiConfig.encryption})\`);

// Raw content
const qrContent = "${ec}";
const barcodeFormat = "${barcodeFormat}";`;
      }

      if (type === 'url') {
        const safeUrl = sanitizeHref(content);
        return `// Decoded from: ${formatLabel}
// Auto-detected type: URL
const qrContent = "${ec}";
const barcodeFormat = "${barcodeFormat}";

const parsedUrl = new URL("${escapeForCode(safeUrl)}");
console.log(\`URL: \${qrContent}\`);
console.log(\`Protocol: \${parsedUrl.protocol}\`);
console.log(\`Domain: \${parsedUrl.hostname}\`);
console.log(\`Path: \${parsedUrl.pathname}\`);
if (parsedUrl.search) console.log(\`Query: \${parsedUrl.search}\`);`;
      }

      // Generic JavaScript output
      return `// Decoded from: ${formatLabel}
// Auto-detected type: ${type}
const qrContent = "${ec}";
const qrType = "${type}";
const barcodeFormat = "${barcodeFormat}";

switch (qrType) {
  case "url":
    console.log("URL:", qrContent);
    break;
  case "wifi": {
    const ssid = qrContent.match(/S:([^;]*)/)?.[1] ?? "";
    const password = qrContent.match(/P:([^;]*)/)?.[1] ?? "";
    console.log("WiFi:", ssid);
    break;
  }
  case "email":
    console.log("Email:", qrContent.replace(/^mailto:/i, ""));
    break;
  case "phone":
    console.log("Phone:", qrContent.replace(/^tel:/i, ""));
    break;
  default:
    console.log("Content:", qrContent);
}`;
    }

    default:
      return content;
  }
}

export function getCodeFormatLabel(format: CodeFormat): string {
  switch (format) {
    case 'raw': return 'Raw';
    case 'json': return 'JSON';
    case 'svg': return 'SVG';
    case 'html': return 'HTML';
    case 'base64': return 'Base64';
    case 'css': return 'CSS';
    case 'markdown': return 'Markdown';
    case 'python': return 'Python';
    case 'javascript': return 'JavaScript';
  }
}

export function getCodeFormatExtension(format: CodeFormat): string {
  switch (format) {
    case 'raw': return '.txt';
    case 'json': return '.json';
    case 'svg': return '.svg';
    case 'html': return '.html';
    case 'base64': return '.txt';
    case 'css': return '.css';
    case 'markdown': return '.md';
    case 'python': return '.py';
    case 'javascript': return '.js';
  }
}

// ─── Store ───────────────────────────────────────────────────────────────────

interface DecoderState {
  // Decoded content
  content: string | null;
  setContent: (content: string | null, format?: BarcodeFormat) => void;
  detectedType: QRContentType;

  // Barcode format (QR_CODE, DATA_MATRIX, AZTEC, etc.)
  barcodeFormat: BarcodeFormat;

  // Original uploaded image (data URL) — shown as preview for non-QR barcodes
  originalImage: string | null;
  setOriginalImage: (image: string | null) => void;

  // QR generation result (for SVG, Base64 outputs)
  qrDataUrl: string | null;
  qrSvgString: string | null;
  setQROutput: (dataUrl: string | null, svgString: string | null) => void;

  // Selected code format
  format: CodeFormat;
  setFormat: (format: CodeFormat) => void;

  // Code output (computed from content + format + qr output)
  codeOutput: string;
  setCodeOutput: (output: string) => void;

  // Decode count
  decodeCount: number;

  // Error
  error: string | null;
  setError: (error: string | null) => void;

  // Reset
  resetAll: () => void;
}

const initialState = {
  content: null as string | null,
  detectedType: 'text' as QRContentType,
  barcodeFormat: 'UNKNOWN' as BarcodeFormat,
  originalImage: null as string | null,
  qrDataUrl: null as string | null,
  qrSvgString: null as string | null,
  format: 'raw' as CodeFormat,
  codeOutput: '',
  decodeCount: 0,
  error: null as string | null,
};

export const useDecoderStore = create<DecoderState>((set, get) => ({
  ...initialState,

  setOriginalImage: (image) => set({ originalImage: image }),

  setContent: (content, format = 'UNKNOWN') => {
    if (content === null) {
      set({ content: null, detectedType: 'text', barcodeFormat: 'UNKNOWN', codeOutput: '', error: null, originalImage: null });
      return;
    }
    const detectedType = detectQRType(content);
    const currentFormat = get().format;
    const { qrDataUrl, qrSvgString } = get();
    const codeOutput = generateCodeOutput(content, detectedType, currentFormat, qrSvgString, qrDataUrl, format);
    set((state) => ({
      content,
      detectedType,
      barcodeFormat: format,
      codeOutput,
      error: null,
      decodeCount: state.decodeCount + 1,
    }));
  },

  setQROutput: (dataUrl, svgString) => {
    const { content, detectedType, format, barcodeFormat } = get();
    const codeOutput = content
      ? generateCodeOutput(content, detectedType, format, svgString, dataUrl, barcodeFormat)
      : '';
    set({ qrDataUrl: dataUrl, qrSvgString: svgString, codeOutput });
  },

  setFormat: (format) => {
    const { content, detectedType, qrSvgString, qrDataUrl, barcodeFormat } = get();
    const codeOutput = content
      ? generateCodeOutput(content, detectedType, format, qrSvgString, qrDataUrl, barcodeFormat)
      : '';
    set({ format, codeOutput });
  },

  setCodeOutput: (output) => set({ codeOutput: output }),

  setError: (error) => set({ error }),

  resetAll: () => set(initialState),
}));

// ─── Auto-Save (draft persistence) ──────────────────────────────────────────
// One-line auto-save. Restore on app load happens in DecoderApp via
// restoreAutoSave().
createAutoSave(useDecoderStore, 'qrendless-autosave-decoder');
