/**
 * QRForge PRO - QR Decoder Store (v1 - Zero-Failure Engineering)
 * QR to Code converter — decode QR images into multiple code formats
 *
 * Features:
 * - Upload QR image → decode in real-time
 * - Output formats: Raw, JSON, SVG, HTML, Base64, CSS, Markdown, Python, JavaScript
 * - Auto-detect QR type
 * - Copy any format instantly
 * - Download code as file
 * - Unlimited, fully browser-based, secure
 */

import { create } from 'zustand';

export type QRContentType = 'url' | 'email' | 'phone' | 'wifi' | 'vcard' | 'text' | 'sms' | 'geo' | 'other';
export type CodeFormat = 'raw' | 'json' | 'svg' | 'html' | 'base64' | 'css' | 'markdown' | 'python' | 'javascript';

// ─── Type Detection ──────────────────────────────────────────────────────────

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

// ─── Code Format Generators ──────────────────────────────────────────────────

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function escapeJs(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t');
}

function escapePython(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t');
}

export function generateCodeOutput(
  content: string,
  type: QRContentType,
  format: CodeFormat,
  svgString?: string | null,
  dataUrl?: string | null
): string {
  switch (format) {
    case 'raw':
      return content;

    case 'json': {
      const obj: Record<string, string> = {
        type,
        content,
        length: String(content.length),
        detectedFormat: type,
      };
      // Add parsed fields
      if (type === 'wifi') {
        const ssid = content.match(/S:([^;]*)/)?.[1] || '';
        const password = content.match(/P:([^;]*)/)?.[1] || '';
        const encryption = content.match(/T:([^;]*)/)?.[1] || 'WPA';
        obj.ssid = ssid;
        obj.password = password;
        obj.encryption = encryption;
      } else if (type === 'url') {
        try {
          const url = new URL(content);
          obj.protocol = url.protocol.replace(':', '');
          obj.hostname = url.hostname;
          obj.pathname = url.pathname;
          obj.query = url.search;
        } catch { /* not a valid URL */ }
      } else if (type === 'email') {
        obj.to = content.replace(/^mailto:/i, '').split('?')[0];
      } else if (type === 'phone') {
        obj.number = content.replace(/^tel:/i, '');
      }
      return JSON.stringify(obj, null, 2);
    }

    case 'svg':
      return svgString || `<!-- SVG not available. Upload a QR image to generate SVG code. -->`;

    case 'html':
      if (dataUrl) {
        return `<img src="${dataUrl}" alt="QR Code" width="256" height="256" />\n<!-- QR Content: ${escapeHtml(content.slice(0, 100))}${content.length > 100 ? '...' : ''} -->`;
      }
      return `<!-- QR Code Image -->\n<img src="YOUR_QR_IMAGE_URL" alt="QR Code" width="256" height="256" />\n<!-- Content: ${escapeHtml(content)} -->`;

    case 'base64':
      return dataUrl || `<!-- Base64 data URL not available -->`;

    case 'css':
      if (dataUrl) {
        return `.qr-code {\n  width: 256px;\n  height: 256px;\n  background-image: url("${dataUrl}");\n  background-size: contain;\n  background-repeat: no-repeat;\n  background-position: center;\n}\n\n/* QR Content: ${escapeHtml(content.slice(0, 80))} */`;
      }
      return `.qr-code {\n  width: 256px;\n  height: 256px;\n  background-image: url("YOUR_QR_IMAGE_URL");\n  background-size: contain;\n  background-repeat: no-repeat;\n  background-position: center;\n}`;

    case 'markdown':
      if (dataUrl) {
        return `![QR Code](${dataUrl})\n\n> **Type:** ${type} | **Content:** \`${content.slice(0, 60)}${content.length > 60 ? '...' : ''}\``;
      }
      return `![QR Code](YOUR_QR_IMAGE_URL)\n\n> **Type:** ${type} | **Content:** \`${content.slice(0, 60)}${content.length > 60 ? '...' : ''}\``;

    case 'python':
      return `# QR Code Data - Auto-detected type: ${type}\nqr_content = '${escapePython(content)}'\nqr_type = '${type}'\n\n# Parse by type\nif qr_type == 'url':\n    print(f"URL: {qr_content}")\nelif qr_type == 'wifi':\n    import re\n    ssid = re.search(r'S:([^;]*)', qr_content).group(1) if re.search(r'S:([^;]*)', qr_content) else ''\n    password = re.search(r'P:([^;]*)', qr_content).group(1) if re.search(r'P:([^;]*)', qr_content) else ''\n    print(f"WiFi: {ssid}")\nelif qr_type == 'email':\n    print(f"Email: {qr_content.replace('mailto:', '')}")\nelse:\n    print(f"Content: {qr_content}")`;

    case 'javascript':
      return `// QR Code Data - Auto-detected type: ${type}\nconst qrContent = "${escapeJs(content)}";\nconst qrType = "${type}";\n\n// Parse by type\nswitch (qrType) {\n  case "url":\n    console.log("URL:", qrContent);\n    break;\n  case "wifi": {\n    const ssid = qrContent.match(/S:([^;]*)/)?.[1] ?? "";\n    const password = qrContent.match(/P:([^;]*)/)?.[1] ?? "";\n    console.log("WiFi:", ssid);\n    break;\n  }\n  case "email":\n    console.log("Email:", qrContent.replace(/^mailto:/i, ""));\n    break;\n  default:\n    console.log("Content:", qrContent);\n}`;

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
  setContent: (content: string | null) => void;
  detectedType: QRContentType;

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
  qrDataUrl: null as string | null,
  qrSvgString: null as string | null,
  format: 'raw' as CodeFormat,
  codeOutput: '',
  decodeCount: 0,
  error: null as string | null,
};

export const useDecoderStore = create<DecoderState>((set, get) => ({
  ...initialState,

  setContent: (content) => {
    if (content === null) {
      set({ content: null, detectedType: 'text', codeOutput: '', error: null });
      return;
    }
    const detectedType = detectQRType(content);
    const { format, qrDataUrl, qrSvgString } = get();
    const codeOutput = generateCodeOutput(content, detectedType, format, qrSvgString, qrDataUrl);
    set((state) => ({
      content,
      detectedType,
      codeOutput,
      error: null,
      decodeCount: state.decodeCount + 1,
    }));
  },

  setQROutput: (dataUrl, svgString) => {
    const { content, detectedType, format } = get();
    const codeOutput = content
      ? generateCodeOutput(content, detectedType, format, svgString, dataUrl)
      : '';
    set({ qrDataUrl: dataUrl, qrSvgString: svgString, codeOutput });
  },

  setFormat: (format) => {
    const { content, detectedType, qrSvgString, qrDataUrl } = get();
    const codeOutput = content
      ? generateCodeOutput(content, detectedType, format, qrSvgString, qrDataUrl)
      : '';
    set({ format, codeOutput });
  },

  setCodeOutput: (output) => set({ codeOutput: output }),

  setError: (error) => set({ error }),

  resetAll: () => set(initialState),
}));
