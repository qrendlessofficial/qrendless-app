'use client';

/**
 * QuickQrStudioWave — faithful Next.js port of the Wave ZIP reference
 * (incoming/wave/components/QuickQrStudio.tsx), byte-for-byte same design:
 * locked tokens (QR_COLOR_PRESETS), Wave mode-chip rail, Block 1/2/3 studio
 * grid, mobile-horizontal / desktop-vertical preset rail, 7 export formats,
 * dark mode + mobile-first responsive (320px safe) + data-lenis-prevent rail.
 *
 * Adaptations only (no visual change): react-router Link → next/link,
 * brand constants inlined (identical values), GA `trackQRGenerate` fired on
 * completed download so existing analytics continuity is preserved.
 * ═══════════════════════════════════════════════════════════════════════════
 */

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Code2,
  Contact,
  CreditCard,
  FileCode2,
  FileImage,
  FileText,
  Globe,
  Link2,
  Mail,
  MessageCircle,
  MessageSquare,
  Palette,
  Phone,
  Scan,
  Search,
  ShieldCheck,
  Type,
  Wifi,
  type LucideIcon,
} from 'lucide-react';

import { trackQRGenerate } from '@/lib/analytics';

const BRAND = {
  name: 'QREndless',
  siteUrl: 'https://qrendless.pro',
  supportEmail: 'hello@qrendless.pro',
} as const;

const QR_HISTORY_STORAGE_KEY = 'qrendless_qr_history_v1';

/** Locked QREndless color presets (Wave designTokens.ts — exact 12). */
interface QrColorPreset {
  id: string;
  name: string;
  fg: string;
  bg: string;
}

const QR_COLOR_PRESETS: readonly QrColorPreset[] = Object.freeze([
  { id: 'classic', name: 'Classic', fg: '#0f172a', bg: '#ffffff' },
  { id: 'ocean', name: 'Ocean', fg: '#0369a1', bg: '#ffffff' },
  { id: 'ruby', name: 'Ruby', fg: '#b91c1c', bg: '#ffffff' },
  { id: 'cinnabar', name: 'Cinnabar', fg: '#c2410c', bg: '#ffffff' },
  { id: 'amber', name: 'Amber', fg: '#b45309', bg: '#ffffff' },
  { id: 'emerald', name: 'Emerald', fg: '#047857', bg: '#ffffff' },
  { id: 'teal', name: 'Teal', fg: '#0f766e', bg: '#ffffff' },
  { id: 'slate', name: 'Slate', fg: '#334155', bg: '#ffffff' },
  { id: 'magenta', name: 'Magenta', fg: '#be185d', bg: '#ffffff' },
  { id: 'plum', name: 'Plum', fg: '#5b21b6', bg: '#ffffff' },
  { id: 'cocoa', name: 'Cocoa', fg: '#78350f', bg: '#ffffff' },
  { id: 'cobalt', name: 'Cobalt', fg: '#1d4ed8', bg: '#ffffff' },
]);

type QuickMode =
  | 'auto'
  | 'url'
  | 'email'
  | 'phone'
  | 'wifi'
  | 'whatsapp'
  | 'sms'
  | 'text'
  | 'vcard'
  | 'upi';

type ExportFormat = 'png' | 'svg' | 'jpg' | 'pdf' | 'webp' | 'trans' | 'eps';

const QR_PRESETS: readonly QrColorPreset[] = QR_COLOR_PRESETS;

const QUICK_MODES: Array<{ key: QuickMode; label: string; icon: LucideIcon }> = [
  { key: 'auto', label: 'Auto', icon: Search },
  { key: 'url', label: 'URL', icon: Link2 },
  { key: 'email', label: 'Email', icon: Mail },
  { key: 'phone', label: 'Phone', icon: Phone },
  { key: 'wifi', label: 'WiFi', icon: Wifi },
  { key: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
  { key: 'sms', label: 'SMS', icon: MessageSquare },
  { key: 'vcard', label: 'vCard', icon: Contact },
  { key: 'upi', label: 'UPI', icon: CreditCard },
  { key: 'text', label: 'Text', icon: Type },
];

const EXPORT_BUTTONS: Array<{
  key: ExportFormat;
  label: string;
  icon: LucideIcon;
  iconColor: string;
}> = [
  { key: 'png', label: 'PNG', icon: FileImage, iconColor: 'text-primary-600 dark:text-primary-400' },
  { key: 'svg', label: 'SVG', icon: Code2, iconColor: 'text-amber-600 dark:text-amber-400' },
  { key: 'jpg', label: 'JPG', icon: FileImage, iconColor: 'text-yellow-600 dark:text-yellow-400' },
  { key: 'pdf', label: 'PDF', icon: FileText, iconColor: 'text-rose-600 dark:text-rose-400' },
  { key: 'webp', label: 'WebP', icon: Globe, iconColor: 'text-cyan-600 dark:text-cyan-400' },
  { key: 'trans', label: 'Trans.', icon: Scan, iconColor: 'text-emerald-600 dark:text-emerald-400' },
  { key: 'eps', label: 'EPS', icon: FileCode2, iconColor: 'text-indigo-600 dark:text-indigo-400' },
];

function detectSmartData(rawInput: string): { payload: string; detectedLabel: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { payload: BRAND.siteUrl, detectedLabel: 'Auto-detects 40+ data types instantly' };
  }

  const lower = trimmed.toLowerCase();

  if (lower.startsWith('wifi:')) return { payload: trimmed, detectedLabel: 'Detected: WiFi Network Credentials' };
  if (lower.startsWith('begin:vcard')) return { payload: trimmed, detectedLabel: 'Detected: vCard Digital Contact' };
  if (lower.startsWith('begin:vevent')) return { payload: trimmed, detectedLabel: 'Detected: Calendar Event (iCal)' };
  if (lower.startsWith('upi://pay')) return { payload: trimmed, detectedLabel: 'Detected: UPI Payment Link' };
  if (lower.startsWith('mailto:')) return { payload: trimmed, detectedLabel: 'Detected: Email Compose Action' };
  if (lower.startsWith('tel:')) return { payload: trimmed, detectedLabel: 'Detected: Phone Dialer' };
  if (lower.startsWith('smsto:') || lower.startsWith('sms:')) return { payload: trimmed, detectedLabel: 'Detected: SMS Message' };
  if (lower.startsWith('geo:')) return { payload: trimmed, detectedLabel: 'Detected: GPS Geo Location' };
  if (lower.startsWith('otpauth://')) return { payload: trimmed, detectedLabel: 'Detected: 2FA Authenticator Key' };
  if (lower.startsWith('bitcoin:') || lower.startsWith('ethereum:') || lower.startsWith('solana:')) {
    return { payload: trimmed, detectedLabel: 'Detected: Crypto Wallet URI' };
  }

  if (/^https?:\/\//i.test(trimmed)) {
    if (lower.includes('wa.me/') || lower.includes('whatsapp.com')) return { payload: trimmed, detectedLabel: 'Detected: WhatsApp Direct Chat' };
    if (lower.includes('youtube.com') || lower.includes('youtu.be')) return { payload: trimmed, detectedLabel: 'Detected: YouTube Video / Channel' };
    if (lower.includes('instagram.com')) return { payload: trimmed, detectedLabel: 'Detected: Instagram Profile' };
    if (lower.includes('linkedin.com')) return { payload: trimmed, detectedLabel: 'Detected: LinkedIn Profile' };
    if (lower.includes('github.com')) return { payload: trimmed, detectedLabel: 'Detected: GitHub Repository' };
    if (lower.includes('x.com/') || lower.includes('twitter.com')) return { payload: trimmed, detectedLabel: 'Detected: X / Twitter Profile' };
    if (lower.includes('tiktok.com')) return { payload: trimmed, detectedLabel: 'Detected: TikTok Profile' };
    if (lower.includes('maps.google') || lower.includes('goo.gl/maps')) return { payload: trimmed, detectedLabel: 'Detected: Google Maps Pin' };
    if (lower.includes('spotify.com')) return { payload: trimmed, detectedLabel: 'Detected: Spotify Track / Playlist' };
    if (lower.includes('zoom.us') || lower.includes('meet.google.com')) return { payload: trimmed, detectedLabel: 'Detected: Video Meeting Link' };
    if (lower.includes('paypal.me')) return { payload: trimmed, detectedLabel: 'Detected: PayPal Payment Link' };
    return { payload: trimmed, detectedLabel: 'Detected: Website URL (HTTPS)' };
  }

  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
    return { payload: `mailto:${trimmed}`, detectedLabel: 'Detected: Email Address' };
  }

  if (/^[a-z0-9.\-_]{2,}@[a-z]{2,}$/i.test(trimmed)) {
    return {
      payload: `upi://pay?pa=${encodeURIComponent(trimmed)}&cu=INR`,
      detectedLabel: 'Detected: UPI Payment ID',
    };
  }

  if (/^\+?[\d\s\-()]{7,18}$/.test(trimmed) && trimmed.replace(/\D/g, '').length >= 7) {
    const cleanPhone = trimmed.replace(/[^\d+]/g, '');
    return { payload: `tel:${cleanPhone}`, detectedLabel: 'Detected: Phone Number' };
  }

  if (/^-?\d{1,2}\.\d+\s*,\s*-?\d{1,3}\.\d+$/.test(trimmed)) {
    const [lat, lng] = trimmed.split(',').map((v) => v.trim());
    return { payload: `geo:${lat},${lng}`, detectedLabel: 'Detected: GPS Coordinates' };
  }

  if (/^(www\.)?[a-z0-9-]+(\.[a-z]{2,})(\/\S*)?$/i.test(trimmed)) {
    return { payload: `https://${trimmed}`, detectedLabel: 'Detected: Domain / Web URL' };
  }

  return { payload: trimmed, detectedLabel: `Detected: Plain Text (${trimmed.length} chars)` };
}

function escapeWifi(val: string): string {
  return val.replace(/([\\;,:"])/g, '\\$1');
}

function MiniPresetQrGlyph({ color }: { color: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-6 h-6 sm:w-7 sm:h-7 rounded-md sm:rounded-lg bg-white p-0.5 shrink-0 border border-slate-200 dark:border-slate-700"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="7" height="7" rx="1" fill="none" stroke={color} strokeWidth="1.6" />
      <rect x="4.2" y="4.2" width="2.6" height="2.6" fill={color} />
      <rect x="15" y="2" width="7" height="7" rx="1" fill="none" stroke={color} strokeWidth="1.6" />
      <rect x="17.2" y="4.2" width="2.6" height="2.6" fill={color} />
      <rect x="2" y="15" width="7" height="7" rx="1" fill="none" stroke={color} strokeWidth="1.6" />
      <rect x="4.2" y="17.2" width="2.6" height="2.6" fill={color} />
      <rect x="11" y="3" width="2" height="2" fill={color} />
      <rect x="11" y="7" width="2" height="2" fill={color} />
      <rect x="3" y="11" width="2" height="2" fill={color} />
      <rect x="7" y="11" width="2" height="2" fill={color} />
      <rect x="11" y="11" width="2.5" height="2.5" fill={color} />
      <rect x="15" y="11" width="2" height="2" fill={color} />
      <rect x="19" y="11" width="3" height="2" fill={color} />
      <rect x="11" y="15" width="2" height="2" fill={color} />
      <rect x="15" y="15" width="3" height="3" fill={color} />
      <rect x="19" y="16" width="3" height="2" fill={color} />
      <rect x="12" y="19" width="2" height="3" fill={color} />
      <rect x="17" y="20" width="5" height="2" fill={color} />
    </svg>
  );
}

export default function QuickQrStudioWave() {
  const [mode, setMode] = useState<QuickMode>('auto');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('plum');

  const [autoInput, setAutoInput] = useState('');
  const [urlInput, setUrlInput] = useState<string>(BRAND.siteUrl);
  const [textInput, setTextInput] = useState<string>(
    `Welcome to ${BRAND.name} — 100% static private QR tools.`
  );
  const [phoneInput, setPhoneInput] = useState('+1 555 234 5678');

  const [emailTo, setEmailTo] = useState<string>(BRAND.supportEmail);
  const [emailSubject, setEmailSubject] = useState('Quick Inquiry');
  const [emailBody, setEmailBody] = useState('Hello, I scanned your QR code.');

  const [wifiSsid, setWifiSsid] = useState('Studio_WiFi');
  const [wifiPassword, setWifiPassword] = useState('Connect2026');
  const [wifiAuth, setWifiAuth] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [wifiHidden, setWifiHidden] = useState(false);

  const [waNumber, setWaNumber] = useState('+15552345678');
  const [waMessage, setWaMessage] = useState('Hi! Scanning your QR code.');
  const [smsNumber, setSmsNumber] = useState('+15552345678');
  const [smsBody, setSmsBody] = useState('INFO');

  const [vName, setVName] = useState('Alex Rivera');
  const [vPhone, setVPhone] = useState('+1 555 234 5678');
  const [vEmail, setVEmail] = useState<string>(BRAND.supportEmail);
  const [vOrg, setVOrg] = useState<string>(`${BRAND.name} Studio`);
  const [vTitle, setVTitle] = useState('Product Designer');
  const [vWebsite, setVWebsite] = useState<string>(BRAND.siteUrl);
  const [vAddress, setVAddress] = useState('San Francisco, CA');

  const [upiVpa, setUpiVpa] = useState('merchant@upi');
  const [upiName, setUpiName] = useState(`${BRAND.name} Store`);
  const [upiAmount, setUpiAmount] = useState('499');
  const [upiNote, setUpiNote] = useState('Order Payment');

  const [downloadedFmt, setDownloadedFmt] = useState<ExportFormat | null>(null);
  const presetListRef = useRef<HTMLDivElement>(null);
  const presetBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const activePreset = useMemo(
    () => QR_PRESETS.find((p) => p.id === selectedPresetId) ?? QR_PRESETS[0],
    [selectedPresetId]
  );

  const { payload, smartStatusLabel } = useMemo(() => {
    switch (mode) {
      case 'auto': {
        const res = detectSmartData(autoInput);
        return { payload: res.payload, smartStatusLabel: res.detectedLabel };
      }
      case 'url': {
        const clean = urlInput.trim();
        const normalized = !clean
          ? BRAND.siteUrl
          : /^https?:\/\//i.test(clean)
            ? clean
            : `https://${clean}`;
        return { payload: normalized, smartStatusLabel: 'Direct Website URL · Static QR' };
      }
      case 'email': {
        const params = new URLSearchParams();
        if (emailSubject.trim()) params.set('subject', emailSubject.trim());
        if (emailBody.trim()) params.set('body', emailBody.trim());
        const queryStr = params.toString() ? `?${params.toString()}` : '';
        return {
          payload: `mailto:${emailTo.trim() || BRAND.supportEmail}${queryStr}`,
          smartStatusLabel: 'Instant Email Action · Static QR',
        };
      }
      case 'phone': {
        const clean = phoneInput.replace(/[^\d+]/g, '') || '+15552345678';
        return { payload: `tel:${clean}`, smartStatusLabel: 'One-Tap Phone Dialer · Static QR' };
      }
      case 'wifi': {
        const ssid = escapeWifi(wifiSsid.trim() || 'Studio_WiFi');
        const pass = wifiAuth === 'nopass' ? '' : escapeWifi(wifiPassword);
        const hiddenFlag = wifiHidden ? 'H:true;' : '';
        return {
          payload: `WIFI:T:${wifiAuth};S:${ssid};P:${pass};${hiddenFlag};`,
          smartStatusLabel: 'Instant WiFi Auto-Join · Static QR',
        };
      }
      case 'whatsapp': {
        const digits = waNumber.replace(/\D/g, '') || '15552345678';
        const msg = waMessage.trim() ? `?text=${encodeURIComponent(waMessage.trim())}` : '';
        return {
          payload: `https://wa.me/${digits}${msg}`,
          smartStatusLabel: 'WhatsApp Direct Chat · Static QR',
        };
      }
      case 'sms': {
        const clean = smsNumber.replace(/[^\d+]/g, '') || '+15552345678';
        return {
          payload: `SMSTO:${clean}:${smsBody.trim()}`,
          smartStatusLabel: 'Pre-Filled SMS Message · Static QR',
        };
      }
      case 'vcard': {
        const lines = [
          'BEGIN:VCARD',
          'VERSION:3.0',
          `FN:${vName.trim() || 'Alex Rivera'}`,
          vOrg.trim() ? `ORG:${vOrg.trim()}` : '',
          vTitle.trim() ? `TITLE:${vTitle.trim()}` : '',
          vPhone.trim() ? `TEL:${vPhone.trim()}` : '',
          vEmail.trim() ? `EMAIL:${vEmail.trim()}` : '',
          vWebsite.trim() ? `URL:${vWebsite.trim()}` : '',
          vAddress.trim() ? `ADR:;;${vAddress.trim()};;;;` : '',
          'END:VCARD',
        ].filter(Boolean);
        return { payload: lines.join('\n'), smartStatusLabel: 'vCard 3.0 Contact Save · Static QR' };
      }
      case 'upi': {
        const params = new URLSearchParams();
        params.set('pa', upiVpa.trim() || 'merchant@upi');
        if (upiName.trim()) params.set('pn', upiName.trim());
        if (upiAmount.trim()) params.set('am', upiAmount.trim());
        if (upiNote.trim()) params.set('tn', upiNote.trim());
        params.set('cu', 'INR');
        return { payload: `upi://pay?${params.toString()}`, smartStatusLabel: 'UPI Instant Payment · Static QR' };
      }
      case 'text':
      default:
        return {
          payload: textInput.trim() || BRAND.siteUrl,
          smartStatusLabel: `Plain Text Payload (${textInput.length} chars) · Static QR`,
        };
    }
  }, [
    mode,
    autoInput,
    urlInput,
    emailTo,
    emailSubject,
    emailBody,
    phoneInput,
    wifiSsid,
    wifiPassword,
    wifiAuth,
    wifiHidden,
    waNumber,
    waMessage,
    smsNumber,
    smsBody,
    vName,
    vOrg,
    vTitle,
    vPhone,
    vEmail,
    vWebsite,
    vAddress,
    upiVpa,
    upiName,
    upiAmount,
    upiNote,
    textInput,
  ]);

  const qrMatrix = useMemo(() => {
    try {
      const code = QRCode.create(payload || BRAND.siteUrl, {
        errorCorrectionLevel: 'M',
      });
      return {
        size: code.modules.size,
        data: code.modules.data,
      };
    } catch {
      const fallback = QRCode.create(BRAND.siteUrl, { errorCorrectionLevel: 'M' });
      return {
        size: fallback.modules.size,
        data: fallback.modules.data,
      };
    }
  }, [payload]);

  const svgPathData = useMemo(() => {
    const { size, data } = qrMatrix;
    const cmds: string[] = [];
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (data[r * size + c]) {
          cmds.push(`M${c},${r}h1v1h-1z`);
        }
      }
    }
    return cmds.join('');
  }, [qrMatrix]);

  const quietMargin = 3;
  const totalViewSize = qrMatrix.size + quietMargin * 2;

  const buildSvgString = (transparent: boolean) => {
    const bgRect = transparent
      ? ''
      : `<rect x="0" y="0" width="${totalViewSize}" height="${totalViewSize}" fill="${activePreset.bg}"/>`;
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalViewSize} ${totalViewSize}" width="1024" height="1024" shape-rendering="crispEdges">`,
      bgRect,
      `<g transform="translate(${quietMargin},${quietMargin})">`,
      `<path d="${svgPathData}" fill="${activePreset.fg}"/>`,
      `</g>`,
      `</svg>`,
    ].join('');
  };

  const renderRasterCanvas = (transparent: boolean, sizePx = 1024): HTMLCanvasElement => {
    const canvas = document.createElement('canvas');
    canvas.width = sizePx;
    canvas.height = sizePx;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    if (!transparent) {
      ctx.fillStyle = activePreset.bg;
      ctx.fillRect(0, 0, sizePx, sizePx);
    }

    const cellPx = sizePx / totalViewSize;
    ctx.fillStyle = activePreset.fg;
    const { size, data } = qrMatrix;
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (data[r * size + c]) {
          const x = Math.floor((c + quietMargin) * cellPx);
          const y = Math.floor((r + quietMargin) * cellPx);
          const w = Math.ceil((c + 1 + quietMargin) * cellPx) - x;
          const h = Math.ceil((r + 1 + quietMargin) * cellPx) - y;
          ctx.fillRect(x, y, w, h);
        }
      }
    }
    return canvas;
  };

  const recordHistoryEntry = (fmt: ExportFormat) => {
    try {
      const existing = JSON.parse(localStorage.getItem(QR_HISTORY_STORAGE_KEY) || '[]');
      const next = [
        {
          id: `${Date.now()}`,
          mode,
          preset: activePreset.name,
          fg: activePreset.fg,
          format: fmt.toUpperCase(),
          payload,
          createdAt: new Date().toISOString(),
        },
        ...(Array.isArray(existing) ? existing : []),
      ].slice(0, 20);
      localStorage.setItem(QR_HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const triggerDownloadUrl = (href: string, filename: string, fmt: ExportFormat) => {
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    recordHistoryEntry(fmt);
    trackQRGenerate({ tool: 'home', qrType: mode.toUpperCase(), category: 'Quick Studio' });
    setDownloadedFmt(fmt);
    window.setTimeout(() => {
      setDownloadedFmt((prev) => (prev === fmt ? null : prev));
    }, 1600);
  };

  const handleDownload = (fmt: ExportFormat) => {
    const slug = `qrendless-${activePreset.id}`;

    if (fmt === 'svg') {
      const blob = new Blob([buildSvgString(false)], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      triggerDownloadUrl(url, `${slug}.svg`, 'svg');
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }

    if (fmt === 'eps') {
      const { size, data } = qrMatrix;
      const box = 500;
      const unit = box / totalViewSize;
      const lines: string[] = [
        '%!PS-Adobe-3.0 EPSF-3.0',
        `%%BoundingBox: 0 0 ${box} ${box}`,
        '%%Title: QREndless Static QR Code',
        '1 1 1 setrgbcolor',
        `0 0 ${box} ${box} rectfill`,
      ];
      const hex = activePreset.fg.replace('#', '');
      const rCol = (parseInt(hex.slice(0, 2), 16) / 255).toFixed(3);
      const gCol = (parseInt(hex.slice(2, 4), 16) / 255).toFixed(3);
      const bCol = (parseInt(hex.slice(4, 6), 16) / 255).toFixed(3);
      lines.push(`${rCol} ${gCol} ${bCol} setrgbcolor`);

      for (let r = 0; r < size; r += 1) {
        for (let c = 0; c < size; c += 1) {
          if (data[r * size + c]) {
            const x = ((c + quietMargin) * unit).toFixed(2);
            const y = ((totalViewSize - (r + 1 + quietMargin)) * unit).toFixed(2);
            const u = unit.toFixed(2);
            lines.push(`${x} ${y} ${u} ${u} rectfill`);
          }
        }
      }
      lines.push('%%EOF');
      const blob = new Blob([lines.join('\n')], { type: 'application/postscript' });
      const url = URL.createObjectURL(blob);
      triggerDownloadUrl(url, `${slug}.eps`, 'eps');
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }

    if (fmt === 'pdf') {
      const canvas = renderRasterCanvas(false, 1024);
      const dataUrl = canvas.toDataURL('image/png');
      const doc = new jsPDF({ unit: 'mm', format: [120, 120] });
      doc.addImage(dataUrl, 'PNG', 10, 10, 100, 100);
      doc.save(`${slug}.pdf`);
      trackQRGenerate({ tool: 'home', qrType: mode.toUpperCase(), category: 'Quick Studio' });
      recordHistoryEntry('pdf');
      setDownloadedFmt('pdf');
      window.setTimeout(() => {
        setDownloadedFmt((prev) => (prev === 'pdf' ? null : prev));
      }, 1600);
      return;
    }

    if (fmt === 'trans') {
      const canvas = renderRasterCanvas(true, 1024);
      triggerDownloadUrl(canvas.toDataURL('image/png'), `${slug}-transparent.png`, 'trans');
      return;
    }

    if (fmt === 'jpg') {
      const canvas = renderRasterCanvas(false, 1024);
      triggerDownloadUrl(canvas.toDataURL('image/jpeg', 0.96), `${slug}.jpg`, 'jpg');
      return;
    }

    if (fmt === 'webp') {
      const canvas = renderRasterCanvas(false, 1024);
      triggerDownloadUrl(canvas.toDataURL('image/webp', 0.96), `${slug}.webp`, 'webp');
      return;
    }

    const canvas = renderRasterCanvas(false, 1024);
    triggerDownloadUrl(canvas.toDataURL('image/png'), `${slug}.png`, 'png');
  };

  const centerPresetInView = (presetId: string) => {
    const list = presetListRef.current;
    const btn = presetBtnRefs.current[presetId];
    if (!list || !btn) return;
    if (window.innerWidth < 640) {
      const left = btn.offsetLeft - list.clientWidth / 2 + btn.clientWidth / 2;
      list.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
    } else {
      const top = btn.offsetTop - list.clientHeight / 2 + btn.clientHeight / 2;
      list.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
  };

  const handleSelectPreset = (presetId: string) => {
    setSelectedPresetId(presetId);
    centerPresetInView(presetId);
  };

  const stepPreset = (dir: -1 | 1) => {
    const idx = QR_PRESETS.findIndex((p) => p.id === activePreset.id);
    const nextIdx = (idx + dir + QR_PRESETS.length) % QR_PRESETS.length;
    const nextId = QR_PRESETS[nextIdx].id;
    setSelectedPresetId(nextId);
    centerPresetInView(nextId);
  };

  return (
    <section
      id="quick-qr"
      data-scroll-section
      aria-label="Quick QR generator"
      className="max-w-7xl mx-auto w-full px-3.5 sm:px-4 md:px-6 py-12 sm:py-16 border-t border-slate-100 dark:border-slate-800"
    >
      {/* QREndless Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-10 px-1 sm:px-2">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tighter text-slate-900 dark:text-white">
            Quick QR Generator
          </h2>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-widest mt-1">
            Auto-detects 40+ data types — paste data, pick a theme &amp; download free.
          </p>
        </div>
        <Link
          prefetch={false}
          href="/qr-customize/"
          className="group inline-flex items-center gap-2 text-primary-600 font-black uppercase text-[10px] tracking-widest shrink-0 no-underline"
        >
          Open Full Customizer{' '}
          <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>

      {/* Main Studio Surface */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl md:rounded-[2.5rem] border border-slate-200 dark:border-slate-700 shadow-xl p-4 sm:p-6 md:p-8">
        {/* Top Quick Format Switcher Row */}
        <div
          className="flex items-center gap-2 overflow-x-auto overscroll-x-contain no-scrollbar pb-4 sm:pb-5 mb-5 sm:mb-6 border-b border-slate-100 dark:border-slate-700/80"
          role="tablist"
          aria-label="Quick QR input format"
        >
          {QUICK_MODES.map((tab) => {
            const TabIcon = tab.icon;
            const isActive = mode === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setMode(tab.key)}
                className={`inline-flex items-center gap-2 px-3.5 sm:px-4 min-h-[40px] py-2 rounded-xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap shrink-0 border transition-all cursor-pointer ${
                  isActive
                    ? 'bg-primary-600 text-white border-primary-600 shadow-lg shadow-primary-500/20'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-primary-500 hover:text-primary-600'
                }`}
              >
                <TabIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Mobile order: Input -> QR & Presets -> Download Free. Desktop lg: Left (Input + Downloads) | Right (QR & Presets) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
          {/* Block 1: Input / Smart Detect Panel */}
          <div className="lg:col-span-7 bg-slate-50 dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 md:p-6">
            {mode === 'auto' && (
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <label
                    htmlFor="quick-qr-smart-input"
                    className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-700 dark:text-slate-200"
                  >
                    <Search className="w-3.5 h-3.5 text-primary-600" />
                    <span>Smart Detect</span>
                  </label>
                  {autoInput.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => setAutoInput('')}
                      className="text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-primary-600 cursor-pointer py-1 px-2"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <input
                  id="quick-qr-smart-input"
                  type="text"
                  value={autoInput}
                  onChange={(e) => setAutoInput(e.target.value)}
                  placeholder="Paste any data — URL, email, phone, WiFi, text..."
                  className="w-full h-12 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all"
                />
                <p className="mt-2.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {smartStatusLabel}
                </p>
              </div>
            )}

            {mode === 'url' && (
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <label
                    htmlFor="quick-qr-url-input"
                    className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-700 dark:text-slate-200"
                  >
                    <Link2 className="w-3.5 h-3.5 text-primary-600" />
                    <span>Website URL</span>
                  </label>
                  {urlInput.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => setUrlInput('')}
                      className="text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-primary-600 cursor-pointer py-1 px-2"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <input
                  id="quick-qr-url-input"
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full h-12 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                />
                <p className="mt-2.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {smartStatusLabel}
                </p>
              </div>
            )}

            {mode === 'email' && (
              <div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="quick-qr-email-to"
                      className="block text-[10px] font-black uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Recipient Email
                    </label>
                    <input
                      id="quick-qr-email-to"
                      type="email"
                      value={emailTo}
                      onChange={(e) => setEmailTo(e.target.value)}
                      placeholder="name@company.com"
                      className="w-full h-12 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quick-qr-email-subject"
                      className="block text-[10px] font-black uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Subject
                    </label>
                    <input
                      id="quick-qr-email-subject"
                      type="text"
                      value={emailSubject}
                      onChange={(e) => setEmailSubject(e.target.value)}
                      placeholder="Quick Inquiry"
                      className="w-full h-12 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                    />
                  </div>
                </div>
                <label
                  htmlFor="quick-qr-email-body"
                  className="block text-[10px] font-black uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 mb-1.5 mt-3"
                >
                  Message Body
                </label>
                <textarea
                  id="quick-qr-email-body"
                  rows={3}
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  placeholder="Hello, I scanned your QR code."
                  className="w-full py-3 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 resize-none"
                />
                <p className="mt-2.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {smartStatusLabel}
                </p>
              </div>
            )}

            {mode === 'phone' && (
              <div>
                <label
                  htmlFor="quick-qr-phone-input"
                  className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-700 dark:text-slate-200 mb-2.5"
                >
                  <Phone className="w-3.5 h-3.5 text-primary-600" />
                  <span>Phone Number</span>
                </label>
                <input
                  id="quick-qr-phone-input"
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="+1 555 234 5678"
                  className="w-full h-12 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                />
                <p className="mt-2.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {smartStatusLabel}
                </p>
              </div>
            )}

            {mode === 'wifi' && (
              <div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="quick-qr-wifi-ssid"
                      className="block text-[10px] font-black uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Network Name (SSID)
                    </label>
                    <input
                      id="quick-qr-wifi-ssid"
                      type="text"
                      value={wifiSsid}
                      onChange={(e) => setWifiSsid(e.target.value)}
                      placeholder="Studio_WiFi"
                      className="w-full h-12 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quick-qr-wifi-password"
                      className="block text-[10px] font-black uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Password
                    </label>
                    <input
                      id="quick-qr-wifi-password"
                      type="text"
                      value={wifiPassword}
                      onChange={(e) => setWifiPassword(e.target.value)}
                      placeholder="••••••••"
                      disabled={wifiAuth === 'nopass'}
                      className="w-full h-12 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 disabled:opacity-40"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3">
                  <div>
                    <span className="block text-[10px] font-black uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 mb-1.5">
                      Security
                    </span>
                    <div className="flex gap-1.5">
                      {(['WPA', 'WEP', 'nopass'] as const).map((auth) => (
                        <button
                          key={auth}
                          type="button"
                          onClick={() => setWifiAuth(auth)}
                          className={`flex-1 min-h-[40px] px-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all cursor-pointer ${
                            wifiAuth === auth
                              ? 'bg-primary-600 text-white border-primary-600 shadow-md shadow-primary-500/20'
                              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-primary-500'
                          }`}
                        >
                          {auth === 'nopass' ? 'Open' : auth}
                        </button>
                      ))}
                    </div>
                  </div>
                  <label className="flex items-center gap-2.5 mt-[26px] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={wifiHidden}
                      onChange={(e) => setWifiHidden(e.target.checked)}
                      className="w-4 h-4 accent-[color:var(--primary)]"
                    />
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Hidden Network
                    </span>
                  </label>
                </div>
                <p className="mt-2.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {smartStatusLabel}
                </p>
              </div>
            )}

            {mode === 'whatsapp' && (
              <div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="quick-qr-wa-number"
                      className="block text-[10px] font-black uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      WhatsApp Number
                    </label>
                    <input
                      id="quick-qr-wa-number"
                      type="tel"
                      value={waNumber}
                      onChange={(e) => setWaNumber(e.target.value)}
                      placeholder="+15552345678"
                      className="w-full h-12 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quick-qr-wa-message"
                      className="block text-[10px] font-black uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Pre-Filled Message
                    </label>
                    <input
                      id="quick-qr-wa-message"
                      type="text"
                      value={waMessage}
                      onChange={(e) => setWaMessage(e.target.value)}
                      placeholder="Hi! Scanning your QR code."
                      className="w-full h-12 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                    />
                  </div>
                </div>
                <p className="mt-2.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {smartStatusLabel}
                </p>
              </div>
            )}

            {mode === 'sms' && (
              <div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="quick-qr-sms-number"
                      className="block text-[10px] font-black uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      SMS Number
                    </label>
                    <input
                      id="quick-qr-sms-number"
                      type="tel"
                      value={smsNumber}
                      onChange={(e) => setSmsNumber(e.target.value)}
                      placeholder="+15552345678"
                      className="w-full h-12 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quick-qr-sms-body"
                      className="block text-[10px] font-black uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Message
                    </label>
                    <input
                      id="quick-qr-sms-body"
                      type="text"
                      value={smsBody}
                      onChange={(e) => setSmsBody(e.target.value)}
                      placeholder="INFO"
                      className="w-full h-12 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                    />
                  </div>
                </div>
                <p className="mt-2.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {smartStatusLabel}
                </p>
              </div>
            )}

            {mode === 'vcard' && (
              <div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="quick-qr-v-name"
                      className="block text-[10px] font-black uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="quick-qr-v-name"
                      type="text"
                      value={vName}
                      onChange={(e) => setVName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full h-12 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quick-qr-v-phone"
                      className="block text-[10px] font-black uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Phone
                    </label>
                    <input
                      id="quick-qr-v-phone"
                      type="tel"
                      value={vPhone}
                      onChange={(e) => setVPhone(e.target.value)}
                      placeholder="+1 555 234 5678"
                      className="w-full h-12 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quick-qr-v-email"
                      className="block text-[10px] font-black uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Email
                    </label>
                    <input
                      id="quick-qr-v-email"
                      type="email"
                      value={vEmail}
                      onChange={(e) => setVEmail(e.target.value)}
                      placeholder="name@company.com"
                      className="w-full h-12 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quick-qr-v-org"
                      className="block text-[10px] font-black uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Organization
                    </label>
                    <input
                      id="quick-qr-v-org"
                      type="text"
                      value={vOrg}
                      onChange={(e) => setVOrg(e.target.value)}
                      placeholder="Company"
                      className="w-full h-12 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quick-qr-v-title"
                      className="block text-[10px] font-black uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Job Title
                    </label>
                    <input
                      id="quick-qr-v-title"
                      type="text"
                      value={vTitle}
                      onChange={(e) => setVTitle(e.target.value)}
                      placeholder="Product Designer"
                      className="w-full h-12 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quick-qr-v-website"
                      className="block text-[10px] font-black uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Website
                    </label>
                    <input
                      id="quick-qr-v-website"
                      type="url"
                      value={vWebsite}
                      onChange={(e) => setVWebsite(e.target.value)}
                      placeholder="https://example.com"
                      className="w-full h-12 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                    />
                  </div>
                </div>
                <label
                  htmlFor="quick-qr-v-address"
                  className="block text-[10px] font-black uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 mb-1.5 mt-3"
                >
                  Address
                </label>
                <input
                  id="quick-qr-v-address"
                  type="text"
                  value={vAddress}
                  onChange={(e) => setVAddress(e.target.value)}
                  placeholder="San Francisco, CA"
                  className="w-full h-12 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                />
                <p className="mt-2.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {smartStatusLabel}
                </p>
              </div>
            )}

            {mode === 'upi' && (
              <div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="quick-qr-upi-vpa"
                      className="block text-[10px] font-black uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      UPI ID (VPA)
                    </label>
                    <input
                      id="quick-qr-upi-vpa"
                      type="text"
                      value={upiVpa}
                      onChange={(e) => setUpiVpa(e.target.value)}
                      placeholder="merchant@upi"
                      className="w-full h-12 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quick-qr-upi-name"
                      className="block text-[10px] font-black uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Payee Name
                    </label>
                    <input
                      id="quick-qr-upi-name"
                      type="text"
                      value={upiName}
                      onChange={(e) => setUpiName(e.target.value)}
                      placeholder="Store Name"
                      className="w-full h-12 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quick-qr-upi-amount"
                      className="block text-[10px] font-black uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Amount (₹)
                    </label>
                    <input
                      id="quick-qr-upi-amount"
                      type="text"
                      inputMode="numeric"
                      value={upiAmount}
                      onChange={(e) => setUpiAmount(e.target.value)}
                      placeholder="499"
                      className="w-full h-12 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quick-qr-upi-note"
                      className="block text-[10px] font-black uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 mb-1.5"
                    >
                      Note
                    </label>
                    <input
                      id="quick-qr-upi-note"
                      type="text"
                      value={upiNote}
                      onChange={(e) => setUpiNote(e.target.value)}
                      placeholder="Order Payment"
                      className="w-full h-12 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                    />
                  </div>
                </div>
                <p className="mt-2.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {smartStatusLabel}
                </p>
              </div>
            )}

            {mode === 'text' && (
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <label
                    htmlFor="quick-qr-text-input"
                    className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-700 dark:text-slate-200"
                  >
                    <Type className="w-3.5 h-3.5 text-primary-600" />
                    <span>Plain Text</span>
                  </label>
                  {textInput.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => setTextInput('')}
                      className="text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-primary-600 cursor-pointer py-1 px-2"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <textarea
                  id="quick-qr-text-input"
                  rows={4}
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Type any text — 100% private, never leaves your device"
                  className="w-full py-3 px-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 resize-none"
                />
                <p className="mt-2.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {smartStatusLabel}
                </p>
              </div>
            )}
          </div>

          {/* Block 2: Live QR Preview + Horizontal Mobile / Vertical Desktop Preset Selector */}
          <div className="lg:col-span-5 lg:row-span-2 bg-slate-50 dark:bg-slate-900 rounded-2xl md:rounded-3xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 flex flex-col sm:flex-row items-center sm:items-stretch gap-4 sm:gap-5">
            {/* Live QR Box + Status Pills */}
            <div className="flex-1 flex flex-col items-center justify-center min-w-0 w-full">
              <div className="relative p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-lg">
                <div className="w-44 h-44 min-[380px]:w-48 min-[380px]:h-48 lg:w-44 lg:h-44 xl:w-52 xl:h-52 rounded-xl overflow-hidden bg-white flex items-center justify-center">
                  <svg
                    viewBox={`0 0 ${totalViewSize} ${totalViewSize}`}
                    className="w-full h-full block"
                    role="img"
                    aria-label={`QR Code in ${activePreset.name} theme`}
                  >
                    <rect x="0" y="0" width={totalViewSize} height={totalViewSize} fill={activePreset.bg} />
                    <g transform={`translate(${quietMargin},${quietMargin})`}>
                      <path d={svgPathData} fill={activePreset.fg} />
                    </g>
                  </svg>
                </div>
                <div
                  className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-emerald-500 text-white border-2 border-white dark:border-slate-900 shadow-md flex items-center justify-center"
                  title="Scannable High-Contrast QR"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                </div>
              </div>

              <div className="mt-3.5 sm:mt-4 flex flex-nowrap items-center justify-center gap-1.5 whitespace-nowrap select-none">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-50 dark:bg-primary-900/30 border border-primary-100 dark:border-primary-800 text-[10px] font-black uppercase tracking-wider text-primary-600 dark:text-primary-400 shrink-0">
                  <Palette className="w-3 h-3 shrink-0" />
                  <span className="inline-block min-w-[58px] text-center">{activePreset.name}</span>
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300 shrink-0">
                  <Check className="w-3 h-3 shrink-0" />
                  <span>Scan</span>
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 shrink-0">
                  <ShieldCheck className="w-3 h-3 text-primary-600 shrink-0" />
                  <span>No Expiry</span>
                </span>
              </div>
            </div>

            {/* Preset Selector: Horizontal Scroll on Mobile (<640px), Vertical Stepped List on sm+ */}
            <div className="w-full sm:w-44 lg:w-40 xl:w-44 shrink-0 flex flex-row sm:flex-col items-center sm:items-stretch gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => stepPreset(-1)}
                aria-label="Previous QR preset"
                className="w-8 h-10 sm:w-full sm:h-8 shrink-0 rounded-xl sm:rounded-lg bg-white dark:bg-slate-800 hover:border-primary-500 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-300 hover:text-primary-600 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 rotate-180 sm:hidden" />
                <ChevronUp className="w-4 h-4 hidden sm:block" />
              </button>

              <div
                ref={presetListRef}
                data-lenis-prevent="true"
                onWheel={(e) => e.stopPropagation()}
                className="relative flex-1 min-w-0 flex flex-row sm:flex-col gap-2 sm:gap-1.5 overflow-x-auto sm:overflow-x-hidden sm:overflow-y-auto no-scrollbar sm:scrollbar-thin sm:max-h-[232px] sm:pr-1 overscroll-contain touch-pan-x sm:touch-pan-y py-0.5 sm:py-0"
                role="listbox"
                aria-label="QR color presets"
              >
                {QR_PRESETS.map((preset) => {
                  const isSelected = preset.id === activePreset.id;
                  return (
                    <button
                      key={preset.id}
                      ref={(el) => {
                        presetBtnRefs.current[preset.id] = el;
                      }}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelectPreset(preset.id)}
                      className={`w-auto sm:w-full shrink-0 flex items-center justify-between gap-2 px-3 sm:px-2 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 rounded-xl border text-left whitespace-nowrap transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-primary-50 dark:bg-primary-900/30 border-primary-500 text-slate-900 dark:text-white shadow-sm'
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-primary-400'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <MiniPresetQrGlyph color={preset.fg} />
                        <span className="text-[11px] font-black uppercase tracking-tight">
                          {preset.name}
                        </span>
                      </div>
                      <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 transition-opacity ${
                          isSelected ? 'bg-primary-600 text-white opacity-100' : 'opacity-0 pointer-events-none'
                        }`}
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => stepPreset(1)}
                aria-label="Next QR preset"
                className="w-8 h-10 sm:w-full sm:h-8 shrink-0 rounded-xl sm:rounded-lg bg-white dark:bg-slate-800 hover:border-primary-500 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-300 hover:text-primary-600 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 sm:hidden" />
                <ChevronDown className="w-4 h-4 hidden sm:block" />
              </button>
            </div>
          </div>

          {/* Block 3: Download Free Formats + Customize CTA (3rd block at bottom on Mobile, under Input on lg Desktop) */}
          <div className="lg:col-span-7">
            <p className="text-center sm:text-left text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-3">
              Download Free
            </p>

            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 sm:gap-2.5">
              {EXPORT_BUTTONS.map((btn) => {
                const Icon = btn.icon;
                const isJustDownloaded = downloadedFmt === btn.key;
                return (
                  <button
                    key={btn.key}
                    type="button"
                    onClick={() => handleDownload(btn.key)}
                    className={`flex flex-col items-center justify-center gap-1.5 min-h-[58px] py-2.5 px-1.5 sm:px-2 rounded-xl border transition-all cursor-pointer ${
                      isJustDownloaded
                        ? 'bg-emerald-50 dark:bg-emerald-900/30 border-emerald-500 text-emerald-700 dark:text-emerald-300 shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-primary-500 hover:bg-primary-50/40 dark:hover:bg-primary-900/20'
                    }`}
                  >
                    {isJustDownloaded ? (
                      <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Icon className={`w-4 h-4 ${btn.iconColor}`} />
                    )}
                    <span className="text-[9px] min-[360px]:text-[10px] font-black uppercase tracking-wider sm:tracking-widest">
                      {btn.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <Link
              prefetch={false}
              href="/qr-customize/"
              className="mt-4 w-full h-12 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-primary-600 dark:hover:bg-primary-500 dark:hover:text-white flex items-center justify-center gap-2 text-[11px] font-black uppercase tracking-widest transition-colors shadow-sm no-underline"
            >
              <Palette className="w-4 h-4 shrink-0" />
              <span>Customize &amp; more options</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>

            <div className="mt-4 flex items-center justify-center sm:justify-start gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-center sm:text-left">
              <Globe className="w-3.5 h-3.5 text-primary-500 shrink-0" />
              <span>40+ auto-detect types · Paste any data · Works globally</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
