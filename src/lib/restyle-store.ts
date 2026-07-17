/**
 * QREndless - Restyle Store
 * Upload any styled QR, extract colors & data, generate new QR with your data
 */

import { create } from 'zustand';
import { createAutoSave } from './auto-save';

// ─── Types ──────────────────────────────────────────────────────────────────

export type EntryMode = 'quick' | 'custom';
export type QuickType = 'url' | 'text' | 'vcard' | 'wifi' | 'email' | 'phone' | 'sms';
export type DotStyle = 'square' | 'rounded' | 'dots' | 'classy' | 'classy-rounded' | 'extra-rounded';
export type CornerStyle = 'square' | 'dot' | 'extra-rounded';
export type CornerSquareStyle = 'square' | 'dot' | 'extra-rounded';
export type CornerDotStyle = 'square' | 'dot' | 'extra-rounded';
export type ErrorCorrection = 'L' | 'M' | 'Q' | 'H';
export type GradientType = 'none' | 'linear' | 'radial';

/** The visual DNA extracted from the original uploaded QR — preserved across data changes */
export interface OriginalStyleMap {
  dotStyle: DotStyle;
  cornerStyle: CornerStyle;
  cornerSquareStyle: CornerSquareStyle;
  cornerDotStyle: CornerDotStyle;
  gradientType: GradientType;
  gradientStartColor: string;
  gradientEndColor: string;
  gradientRotation: number;
  logoUrl: string | null;
  logoScale: number;
  logoPadding: number;
  bgGradientType: GradientType;
  bgGradientStartColor: string;
  bgGradientEndColor: string;
}

// ─── State Interface ────────────────────────────────────────────────────────

interface RestyleState {
  // Image & Extraction
  originalImageUrl: string | null;
  setOriginalImageUrl: (url: string | null) => void;
  extractedData: string | null;
  extractedFgColor: string;
  extractedBgColor: string;

  // Style DNA — pixel-extracted visual identity of the original QR
  originalStyleMap: OriginalStyleMap | null;
  setOriginalStyleMap: (map: OriginalStyleMap | null) => void;

  // Entry Mode
  entryMode: EntryMode;
  setEntryMode: (mode: EntryMode) => void;
  quickType: QuickType;
  setQuickType: (type: QuickType) => void;

  // Custom Schema
  customSchema: Array<{ key: string; label: string }>;
  customFormData: Record<string, string>;

  // Quick Mode Data
  urlData: string;
  textData: string;
  vcardData: {
    firstName: string;
    lastName: string;
    phone: string;
    email: string;
    org: string;
    website: string;
  };
  wifiData: {
    ssid: string;
    password: string;
    encryption: string;
  };
  emailData: {
    email: string;
    subject: string;
  };
  phoneData: string;
  smsData: {
    phone: string;
    message: string;
  };

  // QR Generation State
  fgColor: string;
  bgColor: string;
  dotStyle: DotStyle;
  cornerStyle: CornerStyle;
  cornerSquareStyle: CornerSquareStyle;
  cornerDotStyle: CornerDotStyle;
  errorCorrection: ErrorCorrection;
  generatedQrDataUrl: string | null;
  generatedQrSvgString: string | null;

  // Processing
  processing: boolean;
  setProcessing: (processing: boolean) => void;

  // Actions
  setExtractedData: (data: string | null, fg: string, bg: string) => void;
  addCustomField: (label: string, key: string) => void;
  removeCustomField: (key: string) => void;
  updateCustomFormData: (key: string, value: string) => void;
  setFgColor: (color: string) => void;
  setBgColor: (color: string) => void;
  setDotStyle: (style: DotStyle) => void;
  setCornerStyle: (style: CornerStyle) => void;
  setCornerSquareStyle: (style: CornerSquareStyle) => void;
  setCornerDotStyle: (style: CornerDotStyle) => void;
  setErrorCorrection: (level: ErrorCorrection) => void;
  setGeneratedQR: (dataUrl: string | null, svgString: string | null) => void;
  setUrlData: (data: string) => void;
  setTextData: (data: string) => void;
  setVcardData: (data: Partial<RestyleState['vcardData']>) => void;
  setWifiData: (data: Partial<RestyleState['wifiData']>) => void;
  setEmailData: (data: Partial<RestyleState['emailData']>) => void;
  setPhoneData: (data: string) => void;
  setSmsData: (data: Partial<RestyleState['smsData']>) => void;

  // Reset
  resetAll: () => void;
}

// ─── Initial State ──────────────────────────────────────────────────────────

const initialState = {
  originalImageUrl: null as string | null,
  extractedData: null as string | null,
  extractedFgColor: '#000000',
  extractedBgColor: '#ffffff',

  originalStyleMap: null as OriginalStyleMap | null,

  entryMode: 'quick' as EntryMode,
  quickType: 'text' as QuickType,

  customSchema: [] as Array<{ key: string; label: string }>,
  customFormData: {} as Record<string, string>,

  urlData: '',
  textData: '',
  vcardData: {
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    org: '',
    website: '',
  },
  wifiData: {
    ssid: '',
    password: '',
    encryption: 'WPA',
  },
  emailData: {
    email: '',
    subject: '',
  },
  phoneData: '',
  smsData: {
    phone: '',
    message: '',
  },

  fgColor: '#000000',
  bgColor: '#ffffff',
  dotStyle: 'rounded' as DotStyle,
  cornerStyle: 'square' as CornerStyle,
  cornerSquareStyle: 'square' as CornerSquareStyle,
  cornerDotStyle: 'square' as CornerDotStyle,
  errorCorrection: 'M' as ErrorCorrection,
  generatedQrDataUrl: null as string | null,
  generatedQrSvgString: null as string | null,

  processing: false,
};

// ─── Store ──────────────────────────────────────────────────────────────────

export const useRestyleStore = create<RestyleState>((set, get) => ({
  ...initialState,

  setOriginalImageUrl: (url) => set({ originalImageUrl: url }),

  setOriginalStyleMap: (map) => set({ originalStyleMap: map }),

  setExtractedData: (data, fg, bg) => {
    const state = get();
    set({
      extractedData: data,
      extractedFgColor: fg,
      extractedBgColor: bg,
      // Sync colors immediately
      fgColor: fg,
      bgColor: bg,
      // Auto-detect quick type (so correct form is shown)
      quickType: data ? detectQuickType(data) : state.quickType,
    });

    // Do NOT auto-fill form fields — the original data is shown as "Removed"
    // and the form is left empty for the user to enter their new data.
    // This is the core "data replacement" workflow:
    // Upload QR → see original data → enter NEW data → generate with same style
  },

  setEntryMode: (mode) => set({ entryMode: mode }),
  setQuickType: (type) => set({ quickType: type }),

  addCustomField: (label, key) => set((state) => ({
    customSchema: [...state.customSchema, { key, label }],
  })),

  removeCustomField: (key) => set((state) => ({
    customSchema: state.customSchema.filter((f) => f.key !== key),
    customFormData: Object.fromEntries(
      Object.entries(state.customFormData).filter(([k]) => k !== key)
    ),
  })),

  updateCustomFormData: (key, value) => set((state) => ({
    customFormData: { ...state.customFormData, [key]: value },
  })),

  setFgColor: (color) => set({ fgColor: color }),
  setBgColor: (color) => set({ bgColor: color }),
  setDotStyle: (style) => set({ dotStyle: style }),
  setCornerStyle: (style) => set({ cornerStyle: style }),
  setCornerSquareStyle: (style) => set({ cornerSquareStyle: style }),
  setCornerDotStyle: (style) => set({ cornerDotStyle: style }),
  setErrorCorrection: (level) => set({ errorCorrection: level }),
  setGeneratedQR: (dataUrl, svgString) => set({
    generatedQrDataUrl: dataUrl,
    generatedQrSvgString: svgString,
  }),

  setProcessing: (processing) => set({ processing }),

  setUrlData: (data) => set({ urlData: data }),
  setTextData: (data) => set({ textData: data }),
  setVcardData: (data) => set((state) => ({
    vcardData: { ...state.vcardData, ...data },
  })),
  setWifiData: (data) => set((state) => ({
    wifiData: { ...state.wifiData, ...data },
  })),
  setEmailData: (data) => set((state) => ({
    emailData: { ...state.emailData, ...data },
  })),
  setPhoneData: (data) => set({ phoneData: data }),
  setSmsData: (data) => set((state) => ({
    smsData: { ...state.smsData, ...data },
  })),

  resetAll: () => set(initialState),
}));

// ─── Helpers ────────────────────────────────────────────────────────────────

function detectQuickType(data: string): QuickType {
  const trimmed = data.trim();
  if (/^https?:\/\//i.test(trimmed)) return 'url';
  if (/^mailto:/i.test(trimmed)) return 'email';
  if (/^tel:/i.test(trimmed)) return 'phone';
  if (/^WIFI:/i.test(trimmed)) return 'wifi';
  if (/BEGIN:VCARD/i.test(trimmed)) return 'vcard';
  if (/^smsto:/i.test(trimmed)) return 'sms';
  return 'text';
}

function autoFillData(
  data: string,
  quickType: QuickType,
  setFn: (partial: Partial<RestyleState>) => void
): void {
  const trimmed = data.trim();

  switch (quickType) {
    case 'url':
      setFn({ urlData: trimmed });
      break;

    case 'text':
      setFn({ textData: trimmed });
      break;

    case 'email': {
      const emailContent = trimmed.replace(/^mailto:/i, '');
      const parts = emailContent.split('?');
      const email = parts[0] || '';
      const subjectMatch = emailContent.match(/[?&]subject=([^&]*)/i);
      setFn({
        emailData: {
          email,
          subject: subjectMatch ? decodeURIComponent(subjectMatch[1]) : '',
        },
      });
      break;
    }

    case 'phone':
      setFn({ phoneData: trimmed.replace(/^tel:/i, '') });
      break;

    case 'wifi': {
      const ssidMatch = trimmed.match(/S:([^;]*)/);
      const passwordMatch = trimmed.match(/P:([^;]*)/);
      const encryptionMatch = trimmed.match(/T:([^;]*)/);
      setFn({
        wifiData: {
          ssid: ssidMatch ? ssidMatch[1] : '',
          password: passwordMatch ? passwordMatch[1] : '',
          encryption: encryptionMatch ? encryptionMatch[1] : 'WPA',
        },
      });
      break;
    }

    case 'vcard': {
      const fnMatch = trimmed.match(/FN[^:]*:(.*)/i);
      const name = fnMatch ? fnMatch[1].trim() : '';
      const nameParts = name.split(/\s+/);
      const phoneMatches = trimmed.match(/TEL[^:]*:(.*)/i);
      const emailMatches = trimmed.match(/EMAIL[^:]*:(.*)/i);
      const orgMatch = trimmed.match(/ORG[^:]*:(.*)/i);
      const urlMatches = trimmed.match(/URL[^:]*:(.*)/i);
      setFn({
        vcardData: {
          firstName: nameParts[0] || '',
          lastName: nameParts.slice(1).join(' ') || '',
          phone: phoneMatches ? phoneMatches[1].trim() : '',
          email: emailMatches ? emailMatches[1].trim() : '',
          org: orgMatch ? orgMatch[1].replace(/;/g, ' ').trim() : '',
          website: urlMatches ? urlMatches[1].trim() : '',
        },
      });
      break;
    }

    case 'sms': {
      const smsContent = trimmed.replace(/^smsto:/i, '');
      const smsParts = smsContent.split(':');
      setFn({
        smsData: {
          phone: smsParts[0] || '',
          message: smsParts[1] || '',
        },
      });
      break;
    }
  }
}

/**
 * Compile form data into a QR-encodable string based on entry mode and quick type
 */
export function compileContent(store: RestyleState): string {
  if (store.entryMode === 'custom') {
    // Custom mode: generate smart content based on field types
    // Check if we have recognized standard fields and produce proper format
    const data: Record<string, string> = {};
    store.customSchema.forEach((field) => {
      const val = store.customFormData[field.key]?.trim();
      if (val) data[field.key] = val;
    });

    // If only a URL field with data, return just the URL
    if (Object.keys(data).length === 1 && data.url) {
      return data.url;
    }

    // If only an Email field with data, return mailto: format
    if (Object.keys(data).length === 1 && data.email) {
      return `mailto:${data.email}`;
    }

    // If only a Phone field with data, return tel: format
    if (Object.keys(data).length === 1 && data.phone) {
      return `tel:${data.phone}`;
    }

    // If Name + phone/email present, generate vCard
    if (data.name && (data.phone || data.email)) {
      const nameParts = data.name.split(/\s+/);
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';
      const lines = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `FN:${data.name}`,
        `N:${lastName};${firstName};;;`,
      ];
      if (data.phone) lines.push(`TEL:${data.phone}`);
      if (data.email) lines.push(`EMAIL:${data.email}`);
      if (data.url) lines.push(`URL:${data.url}`);
      if (data.org) lines.push(`ORG:${data.org}`);
      if (data.id) lines.push(`NOTE:ID: ${data.id}`);
      // Add any other custom fields as NOTE/X- entries
      store.customSchema.forEach((field) => {
        if (!['name', 'phone', 'email', 'url', 'org', 'id'].includes(field.key) && data[field.key]) {
          lines.push(`X-${field.key.toUpperCase()}:${data[field.key]}`);
        }
      });
      lines.push('END:VCARD');
      return lines.join('\n');
    }

    // If email + subject, return mailto: with subject
    if (data.email && data.subject) {
      return `mailto:${data.email}?subject=${encodeURIComponent(data.subject)}`;
    }

    // Fallback: join key=value pairs in a clean format
    const lines = store.customSchema
      .filter((field) => store.customFormData[field.key]?.trim())
      .map((field) => {
        const val = store.customFormData[field.key].trim();
        // For known key types, produce native format
        if (field.key === 'url') return val;
        if (field.key === 'email') return `mailto:${val}`;
        if (field.key === 'phone') return `tel:${val}`;
        return `${field.label}: ${val}`;
      });
    return lines.join('\n');
  }

  // Quick mode
  switch (store.quickType) {
    case 'url':
      return store.urlData.trim();

    case 'text':
      return store.textData.trim();

    case 'email':
      return `mailto:${store.emailData.email}${store.emailData.subject ? `?subject=${encodeURIComponent(store.emailData.subject)}` : ''}`;

    case 'phone':
      return `tel:${store.phoneData.trim()}`;

    case 'wifi':
      return `WIFI:T:${store.wifiData.encryption};S:${store.wifiData.ssid};P:${store.wifiData.password};;`;

    case 'vcard': {
      const v = store.vcardData;
      const lines = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `FN:${v.firstName} ${v.lastName}`.trim(),
        `N:${v.lastName};${v.firstName};;;`,
      ];
      if (v.phone) lines.push(`TEL:${v.phone}`);
      if (v.email) lines.push(`EMAIL:${v.email}`);
      if (v.org) lines.push(`ORG:${v.org}`);
      if (v.website) lines.push(`URL:${v.website}`);
      lines.push('END:VCARD');
      return lines.join('\n');
    }

    case 'sms':
      return `smsto:${store.smsData.phone}:${store.smsData.message}`;

    default:
      return '';
  }
}

/**
 * Parse a non-standard string into custom schema + form data
 * Splits by newlines or semicolons, then tries key:value pairs
 */
export function parseToCustomSchema(data: string): {
  schema: Array<{ key: string; label: string }>;
  formData: Record<string, string>;
} {
  // Try newline split first
  let lines = data.split('\n').map((l) => l.trim()).filter(Boolean);

  // If only one line, try semicolon split
  if (lines.length <= 1) {
    lines = data.split(';').map((l) => l.trim()).filter(Boolean);
  }

  const schema: Array<{ key: string; label: string }> = [];
  const formData: Record<string, string> = [];

  lines.forEach((line, i) => {
    // Try key:value or key=value
    const kvMatch = line.match(/^([^:=]+?)\s*[:=]\s*(.*)$/);
    if (kvMatch) {
      const label = kvMatch[1].trim();
      const key = label.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_');
      schema.push({ key: `${key}_${i}`, label });
      formData[`${key}_${i}`] = kvMatch[2].trim();
    } else {
      // Detect common patterns for better labels
      let label: string;
      if (/^https?:\/\//i.test(line)) {
        label = 'URL';
      } else if (/^[\w.-]+@[\w.-]+\.\w+$/.test(line)) {
        label = 'Email';
      } else if (/^\+?\d[\d\s-]{6,}$/.test(line)) {
        label = 'Phone';
      } else {
        label = `Entry ${i + 1}`;
      }
      const key = label.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_');
      schema.push({ key: `${key}_${i}`, label });
      formData[`${key}_${i}`] = line;
    }
  });

  // If we still have nothing, just put the whole string
  if (schema.length === 0) {
    schema.push({ key: 'content', label: 'Content' });
    formData['content'] = data;
  }

  return { schema, formData };
}

// ─── Auto-Save ──────────────────────────────────────────────────────────────

createAutoSave(useRestyleStore, 'qrendless-autosave-restyle', {
  exclude: ['originalImageUrl', 'generatedQrDataUrl', 'generatedQrSvgString', 'processing', 'originalStyleMap'],
});
