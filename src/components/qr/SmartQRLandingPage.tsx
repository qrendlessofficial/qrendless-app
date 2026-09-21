'use client';

/**
 * QREndlessPro — OmniQR Smart Engine Landing Page
 * ─────────────────────────────────────────────────────────────────────────────
 * The smartest QR tool on the internet. Paste any messy multi-line text
 * (business details, contact info, event info, etc.) and instantly get a
 * beautiful, formatted Smart Text Card QR code with tappable Call/Email/Website
 * buttons. 100% browser-based, zero server costs.
 *
 * Features:
 *   • Auto-detects: titles, phone numbers, URLs, emails (global formats)
 *   • QR capacity guard with live meter — never fails on oversized input
 *   • vCard (.vcf) export for contact import
 *   • Live preview in smartphone mockup iframe (debounced 300ms)
 *   • Tap-to-fill example templates for common use cases
 *   • Essentials-only fallback for oversized content
 *   • Encodes as data:text/html;base64,... URI for QR
 *   • Falls back to raw text for single-line input
 *   • Download PNG/SVG/vCard
 */

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useSmartQrStore } from '@/lib/smartqr-store';
import { trackQRGenerate, trackQRDownload, trackQRCopy } from '@/lib/analytics';
import { downloadBlob } from '@/lib/download-utils';
import { calculateCapacityStatus, estimateDataUriLength, trimToEssentials, type CapacityZone } from '@/lib/qr-capacity';
import { detectPhones } from '@/lib/phone-detect';
import { detectUrls } from '@/lib/url-detect';
import { generateVCard, downloadVCard, canExportVCard, type VCardData } from '@/lib/vcard-generate';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import {
  Sparkles,
  Download,
  Copy,
  QrCode,
  Phone,
  Globe,
  Mail,
  FileText,
  CheckCircle2,
  ArrowLeft,
  Smartphone,
  Zap,
  Shield,
  Eye,
  RotateCcw,
  Share2,
  UserCircle,
  AlertTriangle,
  Minimize2,
  Lightbulb,
} from 'lucide-react';
import { toast } from 'sonner';

// ─── Parsed Card Data Types ──────────────────────────────────────────────────

interface ActionLink {
  type: 'phone' | 'url' | 'email';
  label: string;
  href: string;
  icon: string;
}

interface ParsedCardData {
  title: string;
  actions: ActionLink[];
  bulletLines: string[];
  phones: string[];    // Raw phone numbers for vCard
  emails: string[];    // Raw emails for vCard
  urls: string[];      // Raw URLs for vCard
}

// ─── Smart Text Card Parser (shared by HTML generator + vCard) ───────────────

/**
 * Parse multi-line text into structured card data.
 * Uses the improved phone-detect and url-detect modules.
 * - First line → Title
 * - Phone numbers → tappable "Call" buttons (with date/ref exclusion)
 * - URLs/bare domains → tappable links
 * - Emails → tappable "Email" links
 * - Rest → clean bullet points
 */
function parseSmartCard(text: string): ParsedCardData {
  const lines = text.split('\n').filter((l) => l.trim());
  if (lines.length === 0) {
    return { title: '', actions: [], bulletLines: [], phones: [], emails: [], urls: [] };
  }

  const title = lines[0].trim();
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

  const actions: ActionLink[] = [];
  const bulletLines: string[] = [];
  const phones: string[] = [];
  const emails: string[] = [];
  const urls: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    let consumedAsAction = false;

    // 1. Check for phone numbers (using improved detector)
    const phoneDetections = detectPhones(line);
    if (phoneDetections.length > 0) {
      for (const pd of phoneDetections) {
        actions.push({
          type: 'phone',
          label: `📞 Call ${pd.raw}`,
          href: pd.telUri,
          icon: '📞',
        });
        phones.push(pd.telUri.replace('tel:', ''));
      }
      // If the line is ONLY phone number(s), don't also add as bullet
      const remainingAfterPhone = line.replace(/[\d\s\-()+]/g, '').trim();
      if (remainingAfterPhone && remainingAfterPhone.length > 2) {
        bulletLines.push(remainingAfterPhone);
      }
      consumedAsAction = true;
    }

    // 2. Check for URLs (protocol + bare domains)
    if (!consumedAsAction) {
      const urlDetections = detectUrls(line);
      if (urlDetections.length > 0) {
        for (const ud of urlDetections) {
          actions.push({
            type: 'url',
            label: `🌐 ${ud.display}`,
            href: ud.href,
            icon: '🌐',
          });
          urls.push(ud.href);
        }
        const urlPattern = /(?:https?:\/\/[^\s<>"']+|www\.[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,}|[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)+\.[a-zA-Z]{2,})/g;
        const remaining = line.replace(urlPattern, '').trim();
        if (remaining && remaining.length > 1) {
          bulletLines.push(remaining);
        }
        consumedAsAction = true;
      }
    }

    // 3. Check for emails
    if (!consumedAsAction) {
      const emailMatch = line.match(emailRegex);
      if (emailMatch && emailMatch.length > 0) {
        for (const email of emailMatch) {
          actions.push({
            type: 'email',
            label: `✉️ ${email}`,
            href: `mailto:${email}`,
            icon: '✉️',
          });
          emails.push(email);
        }
        const remaining = line.replace(emailRegex, '').trim();
        if (remaining) {
          bulletLines.push(remaining);
        }
        consumedAsAction = true;
      }
    }

    // 4. Regular line → bullet point
    if (!consumedAsAction) {
      bulletLines.push(line);
    }
  }

  return { title, actions, bulletLines, phones, emails, urls };
}

// ─── Smart Text Card HTML Generator ──────────────────────────────────────────

/**
 * Generate a compact, mobile-responsive HTML card from parsed data.
 * Optimized for minimal size — fits inside QR data:text/html;base64 URI.
 * Supports RTL languages (Arabic, Hebrew) via dir="auto".
 *
 * Key size optimizations:
 *   - No DOCTYPE (browsers handle it fine without)
 *   - 1-char CSS class names
 *   - Compact CSS (no unnecessary whitespace)
 *   - No ontouchstart/ontouchend handlers (saves ~60 chars per button)
 *   - Shortened font stack
 */
function generateSmartTextCardHTML(parsed: ParsedCardData): string {
  if (!parsed.title) return '';

  const { title, actions, bulletLines } = parsed;
  const hasRTL = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/.test(title + bulletLines.join(''));
  const d = hasRTL ? 'rtl' : 'ltr';
  const ta = hasRTL ? 'r' : 'l';

  // Action buttons — using class .a (defined in <style> to avoid per-element repetition)
  const ab = actions.length > 0
    ? actions.map(a => `<a href="${escapeHtmlAttr(a.href)}" class=a>${escapeHtml(a.label)}</a>`).join('')
    : '';

  // Bullet points — using class .l (defined in <style>)
  const bul = bulletLines.length > 0
    ? `<ul>${bulletLines.map(l => `<li class=l>${escapeHtml(l)}</li>`).join('')}</ul>`
    : '';

  // Ultra-compact HTML — ALL styles in <style> block to eliminate per-element repetition
  // Saves ~170 chars per button and ~70 chars per bullet vs inline styles
  return `<html><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title><style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:system-ui,sans-serif;background:#f3f4f6;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:16px}.c{background:#fff;border-radius:20px;box-shadow:0 4px 24px rgba(0,0,0,.08);padding:24px;max-width:380px;width:100%}h1{font-size:20px;font-weight:800;color:#111827;line-height:1.3;text-align:${ta}}.d{height:3px;width:40px;background:#2224d4;border-radius:2px;margin:10px 0}.b{display:inline-block;background:#eef2ff;color:#2224d4;font-size:10px;font-weight:600;padding:3px 8px;border-radius:20px;margin-top:8px}a.a{display:block;padding:12px 16px;border-radius:12px;background:#2224d4;color:#fff;text-decoration:none;font-size:15px;font-weight:600;text-align:center;min-height:48px;line-height:24px;box-shadow:0 2px 8px rgba(34,36,212,.25);margin-top:10px}ul{margin:12px 0 0;padding:0 0 0 20px;list-style:disc}li.l{font-size:14px;line-height:1.6;color:#4b5563;margin-bottom:6px}</style></head><body><div class=c dir="${d}"><h1>${escapeHtml(title)}</h1><div class=d></div><span class=b>📱 Smart Card</span>${bul}${ab}</div></body></html>`;
}

/** Escape HTML special characters */
function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function escapeHtmlAttr(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Encode HTML string to data:text/html URI */
function encodeToDataUri(html: string): string {
  return 'data:text/html;charset=utf-8;base64,' + btoa(unescape(encodeURIComponent(html)));
}

/** Check if text is multi-line (needs Smart Card) */
function isMultiLine(text: string): boolean {
  const lines = text.split('\n').filter((l) => l.trim());
  return lines.length > 1;
}

// ─── Debounce Hook ───────────────────────────────────────────────────────────

function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

// ─── Tap-to-Fill Templates ───────────────────────────────────────────────────

const TEMPLATES = [
  {
    label: '🏪 Shop / Business',
    text: `Bright Future Shop\n+91 98765 43210\ninfo@brightfuture.com\nwww.brightfuture.com\nElectronics & Home Appliances\nMon-Sat: 9 AM - 8 PM\nFree delivery within 5 km`,
  },
  {
    label: '📚 Tuition / Class',
    text: `Excel Tuition Centre\n+91 87654 32109\nexcel.tuition@gmail.com\nexceltuition.com\nMaths, Science & English\nClasses 1-12, All Boards\nMon-Fri: 4 PM - 8 PM`,
  },
  {
    label: '🍕 Restaurant',
    text: `Tasty Bites Restaurant\n+1 (555) 234-5678\norders@tastybites.com\nwww.tastybites.com\nNorth Indian, Chinese & Fast Food\nDine-in, Takeaway & Delivery\nOpen: 11 AM - 11 PM`,
  },
  {
    label: '👤 Personal Contact',
    text: `Rahul Sharma\n+91 99887 76655\nrahul.sharma@gmail.com\nrahulsharma.dev\nFreelance Web Developer\nMumbai, India`,
  },
];

// ─── Lazy QR Code library ────────────────────────────────────────────────────

interface QRCodeModule {
  toCanvas(text: string | Array<unknown>, options?: Record<string, unknown>): Promise<HTMLCanvasElement>;
  toDataURL(text: string | Array<unknown>, options?: Record<string, unknown>): Promise<string>;
  toString(text: string | Array<unknown>, options?: Record<string, unknown>): Promise<string>;
}

let _qrcode: unknown = null;
async function getQRCode(): Promise<QRCodeModule> {
  if (!_qrcode) { const mod = await import('qrcode'); _qrcode = mod.default ?? mod; }
  return _qrcode as QRCodeModule;
}

// ─── Capacity Meter Component ────────────────────────────────────────────────

function CapacityMeter({ zone, percent, message }: { zone: CapacityZone; percent: number; message: string }) {
  if (zone === 'empty') return null;

  const colors: Record<CapacityZone, string> = {
    empty: '',
    green: 'bg-emerald-500',
    yellow: 'bg-amber-500',
    red: 'bg-red-500',
    overflow: 'bg-red-600',
  };

  const textColors: Record<CapacityZone, string> = {
    empty: '',
    green: 'text-emerald-600',
    yellow: 'text-amber-600',
    red: 'text-red-600',
    overflow: 'text-red-700',
  };

  return (
    <div className="mt-2">
      <div className="flex items-center justify-between mb-1">
        <span className={`text-[11px] font-medium ${textColors[zone]}`}>
          {zone === 'green' && '✅ '}
          {zone === 'yellow' && '⚠️ '}
          {(zone === 'red' || zone === 'overflow') && '🔴 '}
          {message}
        </span>
      </div>
      <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${colors[zone]}`}
          style={{ width: `${Math.min(percent, 100)}%` }}
        />
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function SmartQRLandingPage() {
  const store = useSmartQrStore();
  const { inputText, qrGenerated, generatedHtml, encodedDataUri, step } = store;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const downloadCanvasRef = useRef<HTMLCanvasElement>(null);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [essentialsMode, setEssentialsMode] = useState(false);

  // Debounced input for live preview (300ms)
  const debouncedInput = useDebouncedValue(inputText, 300);

  // Is the input multi-line (will generate Smart Card)?
  const isSmartCard = useMemo(() => isMultiLine(inputText), [inputText]);

  // Parse card data from input
  const parsedData = useMemo(() => {
    if (!inputText.trim()) return { title: '', actions: [], bulletLines: [], phones: [], emails: [], urls: [] };
    return parseSmartCard(inputText);
  }, [inputText]);

  // Live preview HTML (debounced) — shows preview as user types
  const livePreviewHtml = useMemo(() => {
    if (!debouncedInput.trim() || !isMultiLine(debouncedInput)) return '';
    const parsed = parseSmartCard(debouncedInput);
    return generateSmartTextCardHTML(parsed);
  }, [debouncedInput]);

  // QR capacity status (live, as user types)
  const capacityStatus = useMemo(() => {
    if (!inputText.trim() || !isSmartCard) return calculateCapacityStatus(0);
    const html = generateSmartTextCardHTML(parsedData);
    const estimatedLength = estimateDataUriLength(html);
    return calculateCapacityStatus(estimatedLength);
  }, [inputText, isSmartCard, parsedData]);

  // Essentials-only capacity status
  const essentialsCapacityStatus = useMemo(() => {
    if (!parsedData.title) return calculateCapacityStatus(0);
    const essentialsText = trimToEssentials(parsedData.title, parsedData.actions);
    const essentialsParsed = parseSmartCard(essentialsText);
    const html = generateSmartTextCardHTML(essentialsParsed);
    const estimatedLength = estimateDataUriLength(html);
    return calculateCapacityStatus(estimatedLength);
  }, [parsedData]);

  // vCard data (for export button)
  const vCardData: VCardData = useMemo(() => ({
    fullName: parsedData.title,
    phones: parsedData.phones.map(p => ({ number: p })),
    emails: parsedData.emails,
    urls: parsedData.urls,
    notes: parsedData.bulletLines,
  }), [parsedData]);

  const showVCardButton = canExportVCard(vCardData);

  // ─── Generate QR ────────────────────────────────────────────────
  const handleGenerate = useCallback(async () => {
    if (!inputText.trim()) {
      toast.error('Please enter some text first');
      return;
    }

    // Block generation if capacity overflow (unless essentials mode)
    if (isSmartCard && capacityStatus.blocked && !essentialsMode) {
      toast.error('Content too large for QR. Use "Essentials only" to trim.');
      return;
    }

    setGenerating(true);
    const startTime = performance.now();

    try {
      const QRCode = await getQRCode();

      let contentToEncode: string;
      let htmlContent: string;
      let currentParsedData = parsedData;

      if (isSmartCard) {
        // Multi-line → Smart Text Card
        if (essentialsMode && capacityStatus.blocked) {
          // Use essentials-only version
          const essentialsText = trimToEssentials(parsedData.title, parsedData.actions);
          currentParsedData = parseSmartCard(essentialsText);
        }
        htmlContent = generateSmartTextCardHTML(currentParsedData);
        contentToEncode = encodeToDataUri(htmlContent);
      } else {
        // Single line → raw text
        htmlContent = '';
        contentToEncode = inputText.trim();
      }

      // Final capacity check — never let the library throw
      if (isSmartCard && contentToEncode.length > 2953) {
        toast.error('Content still too large even after trimming. Please shorten your text.');
        setGenerating(false);
        return;
      }

      // Render display QR (256px)
      const qrOptions = { errorCorrectionLevel: 'M' as const, margin: 2, width: 256 };
      const dataUrl = await QRCode.toDataURL(contentToEncode, qrOptions);
      setQrDataUrl(dataUrl);

      // Render download QR (1024px) on hidden canvas
      if (downloadCanvasRef.current) {
        await QRCode.toCanvas(contentToEncode, {
          errorCorrectionLevel: 'M',
          margin: 2,
          width: 1024,
        }).then((canvas) => {
          if (downloadCanvasRef.current) {
            const ctx = downloadCanvasRef.current.getContext('2d');
            if (ctx) {
              downloadCanvasRef.current.width = 1024;
              downloadCanvasRef.current.height = 1024;
              ctx.drawImage(canvas, 0, 0);
            }
          }
        });
      }

      // Update store
      store.setGeneratedHtml(htmlContent);
      store.setEncodedDataUri(contentToEncode);
      store.setQrGenerated(true);
      store.setStep('preview');

      const genTime = Math.round(performance.now() - startTime);
      trackQRGenerate({ tool: 'smartqr', generationTimeMs: genTime });

      toast.success(isSmartCard ? 'Smart Card QR generated!' : 'QR code generated!');
    } catch (err) {
      console.error('Smart QR generation failed:', err);
      toast.error('Failed to generate QR code. Text may be too long — try "Essentials only".');
    } finally {
      setGenerating(false);
    }
  }, [inputText, isSmartCard, store, parsedData, capacityStatus, essentialsMode]);

  // ─── Download ──────────────────────────────────────────────────
  const handleDownload = useCallback(async (format: string) => {
    if (!downloadCanvasRef.current && !qrDataUrl) return;

    setDownloadSuccess(false);

    try {
      if (format === 'png') {
        const canvas = downloadCanvasRef.current;
        if (canvas) {
          canvas.toBlob((blob) => {
            if (blob) {
              downloadBlob(blob, 'smart-qr-code.png');
              trackQRDownload({ format: 'png', tool: 'smartqr' });
              setDownloadSuccess(true);
              setTimeout(() => setDownloadSuccess(false), 2000);
            }
          }, 'image/png');
        }
      } else if (format === 'svg') {
        const QRCode = await getQRCode();
        const content = encodedDataUri || inputText.trim();
        const svgString = await QRCode.toString(content, {
          errorCorrectionLevel: 'M',
          margin: 2,
          type: 'svg',
        });
        const blob = new Blob([svgString], { type: 'image/svg+xml' });
        downloadBlob(blob, 'smart-qr-code.svg');
        trackQRDownload({ format: 'svg', tool: 'smartqr' });
        setDownloadSuccess(true);
        setTimeout(() => setDownloadSuccess(false), 2000);
      } else if (format === 'vcard') {
        const result = generateVCard(vCardData);
        if (result.isValid) {
          downloadVCard(result);
          trackQRDownload({ format: 'vcf', tool: 'smartqr' });
          toast.success('vCard downloaded — open to add to contacts');
        } else {
          toast.error('Not enough info for vCard — need name + phone or email');
        }
      }
    } catch {
      toast.error('Download failed');
    }
  }, [encodedDataUri, inputText, qrDataUrl, vCardData]);

  // ─── Copy ──────────────────────────────────────────────────────
  const handleCopy = useCallback(async () => {
    if (!qrDataUrl) return;
    try {
      const res = await fetch(qrDataUrl);
      const blob = await res.blob();
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      trackQRCopy({ mode: 'image', tool: 'smartqr' });
      toast.success('QR code copied to clipboard!');
    } catch {
      toast.error('Copy failed — try downloading instead');
    }
  }, [qrDataUrl]);

  // ─── Share ─────────────────────────────────────────────────────
  const handleShare = useCallback(async () => {
    if (!qrDataUrl || !navigator.share) return;
    try {
      const res = await fetch(qrDataUrl);
      const blob = await res.blob();
      const file = new File([blob], 'smart-qr-code.png', { type: 'image/png' });
      await navigator.share({ files: [file], title: 'Smart QR Code' });
    } catch {
      // User cancelled or not supported
    }
  }, [qrDataUrl]);

  // ─── Reset ─────────────────────────────────────────────────────
  const handleReset = useCallback(() => {
    store.reset();
    setQrDataUrl('');
    setCopied(false);
    setDownloadSuccess(false);
    setEssentialsMode(false);
  }, [store]);

  // ─── Template Fill ─────────────────────────────────────────────
  const handleTemplateFill = useCallback((text: string) => {
    store.setInputText(text);
    setEssentialsMode(false);
  }, [store]);

  // ─── Placeholder text ──────────────────────────────────────────
  const placeholder = `Bright Future Tuition Center
+91 98765 43210
info@brightfuture.com
brightfuture.com
Math, Science & English
Classes 1-12, All Boards
Mon-Sat: 9 AM - 7 PM`;

  // ═══════════════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════════════

  return (
    <div className="min-h-dvh bg-background">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-4 py-1.5 text-sm font-semibold mb-4">
            <Sparkles className="h-4 w-4" />
            Smart Engine
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-foreground mb-3">
            OmniQR Smart Engine
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
            Paste any messy text — business details, contact info, event info — and instantly get a
            beautiful, formatted <strong>Smart Text Card</strong> QR code with tappable Call, Email &amp; Website buttons.
          </p>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-2 gap-6 sm:gap-8">

          {/* Left: Input / Preview */}
          <div>
            {step === 'input' ? (
              /* ─── INPUT STEP ──────────────────────────────────────── */
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                <Card className="border-2 border-primary/20">
                  <CardContent className="p-4 sm:p-6">
                    {/* Tap-to-fill templates */}
                    <div className="flex flex-wrap gap-2 mb-3">
                      {TEMPLATES.map((t) => (
                        <button
                          key={t.label}
                          onClick={() => handleTemplateFill(t.text)}
                          className="px-3 py-1.5 rounded-full bg-muted/60 hover:bg-muted text-xs font-medium text-foreground border border-border/30 transition-colors"
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    <label className="block text-sm font-semibold text-foreground mb-2">
                      <FileText className="h-4 w-4 inline mr-1.5 -mt-0.5" />
                      Paste your text below
                    </label>
                    <Textarea
                      value={inputText}
                      onChange={(e) => store.setInputText(e.target.value)}
                      placeholder={placeholder}
                      className="min-h-[200px] sm:min-h-[240px] text-sm leading-relaxed resize-none"
                      autoFocus
                    />

                    {/* Plain-language hints */}
                    <p className="text-xs text-muted-foreground mt-2">
                      <Lightbulb className="h-3 w-3 inline mr-1 -mt-0.5 text-amber-500" />
                      First line = your title. Phone numbers &amp; emails become tap buttons automatically.
                    </p>

                    {/* Capacity meter */}
                    {isSmartCard && (
                      <CapacityMeter
                        zone={capacityStatus.zone}
                        percent={capacityStatus.percent}
                        message={capacityStatus.message}
                      />
                    )}

                    {/* Overflow warning + Essentials-only fallback */}
                    {isSmartCard && capacityStatus.zone === 'overflow' && (
                      <div className="mt-3 p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/50">
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                          <div className="flex-1">
                            <p className="text-xs font-semibold text-red-700 dark:text-red-400">
                              Text too long for a scannable QR code
                            </p>
                            <p className="text-[11px] text-red-600 dark:text-red-500 mt-1">
                              Your bullet lines add {parsedData.bulletLines.reduce((sum, l) => sum + l.length, 0)} chars. Trim them or use essentials-only mode.
                            </p>
                            <button
                              onClick={() => setEssentialsMode(!essentialsMode)}
                              className={`mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                                essentialsMode
                                  ? 'bg-red-600 text-white'
                                  : 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-900/70'
                              }`}
                            >
                              <Minimize2 className="h-3 w-3" />
                              {essentialsMode ? '✓ Essentials only' : 'Use essentials only'}
                            </button>
                            {essentialsMode && (
                              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
                                Keeps title + contact buttons, drops bullet lines. {essentialsCapacityStatus.zone !== 'overflow' ? '✅ Fits in QR!' : 'Still too large — trim text.'}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between mt-3">
                      <p className="text-xs text-muted-foreground">
                        {inputText.trim() ? (
                          isSmartCard
                            ? <span className="text-primary font-medium">✨ Smart Card mode — multi-line detected</span>
                            : <span className="text-muted-foreground">Plain text mode — single line</span>
                        ) : (
                          'Paste multi-line text for a Smart Card, or single line for plain QR'
                        )}
                      </p>
                      <Button
                        onClick={handleGenerate}
                        disabled={!inputText.trim() || generating || (isSmartCard && capacityStatus.blocked && !essentialsMode)}
                        className="gap-2"
                      >
                        {generating ? (
                          <>
                            <div className="h-4 w-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <QrCode className="h-4 w-4" />
                            Generate
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Live preview (shows as user types) */}
                {isSmartCard && livePreviewHtml && (
                  <Card className="border-2 border-primary/10 mt-4">
                    <CardContent className="p-3 sm:p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Eye className="h-4 w-4 text-primary" />
                        <span className="text-xs font-semibold text-foreground">Live Preview</span>
                        <span className="text-[10px] text-muted-foreground ml-auto">Updates as you type</span>
                      </div>
                      <div className="border-[8px] border-gray-900 dark:border-gray-700 rounded-[2.5rem] shadow-2xl overflow-hidden bg-gray-100">
                        <div className="bg-gray-900 h-5 flex items-center justify-center">
                          <div className="w-16 h-1.5 bg-gray-700 rounded-full" />
                        </div>
                        <iframe
                          srcDoc={livePreviewHtml}
                          className="w-full border-0"
                          style={{ height: '320px' }}
                          sandbox="allow-scripts"
                          title="Smart Card Live Preview"
                        />
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Feature highlights */}
                <div className="grid grid-cols-3 gap-3 mt-4">
                  <div className="text-center p-3 rounded-xl bg-muted/50">
                    <Phone className="h-5 w-5 mx-auto mb-1 text-primary" />
                    <p className="text-[10px] sm:text-xs font-medium text-foreground">Auto-Call</p>
                  </div>
                  <div className="text-center p-3 rounded-xl bg-muted/50">
                    <Globe className="h-5 w-5 mx-auto mb-1 text-primary" />
                    <p className="text-[10px] sm:text-xs font-medium text-foreground">Auto-Link</p>
                  </div>
                  <div className="text-center p-3 rounded-xl bg-muted/50">
                    <Mail className="h-5 w-5 mx-auto mb-1 text-primary" />
                    <p className="text-[10px] sm:text-xs font-medium text-foreground">Auto-Email</p>
                  </div>
                </div>
              </motion.div>
            ) : (
              /* ─── PREVIEW STEP ─────────────────────────────────────── */
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                <div className="flex items-center gap-2 mb-4">
                  <Button variant="ghost" size="sm" onClick={handleReset} className="gap-1.5">
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleReset} className="gap-1.5">
                    <RotateCcw className="h-3.5 w-3.5" />
                    New
                  </Button>
                </div>

                {/* Live Card Preview (Smart Card mode only) */}
                {isSmartCard && generatedHtml && (
                  <Card className="border-2 border-primary/20 mb-4">
                    <CardContent className="p-3 sm:p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Smartphone className="h-4 w-4 text-primary" />
                        <span className="text-xs font-semibold text-foreground">Live Preview</span>
                        <span className="text-[10px] text-muted-foreground ml-auto">How it looks when scanned</span>
                      </div>
                      <div className="border-[8px] border-gray-900 dark:border-gray-700 rounded-[2.5rem] shadow-2xl overflow-hidden bg-gray-100">
                        <div className="bg-gray-900 h-5 flex items-center justify-center">
                          <div className="w-16 h-1.5 bg-gray-700 rounded-full" />
                        </div>
                        <iframe
                          srcDoc={generatedHtml}
                          className="w-full border-0"
                          style={{ height: '360px' }}
                          sandbox="allow-scripts"
                          title="Smart Card Preview"
                        />
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Raw text preview (plain text mode) */}
                {!isSmartCard && (
                  <Card className="border-2 border-primary/20 mb-4">
                    <CardContent className="p-3 sm:p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <FileText className="h-4 w-4 text-primary" />
                        <span className="text-xs font-semibold text-foreground">Plain Text QR</span>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-3 text-sm text-foreground font-mono break-all">
                        {inputText.trim()}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </motion.div>
            )}
          </div>

          {/* Right: QR Code + Actions */}
          <div>
            {qrGenerated && qrDataUrl ? (
              <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4 }}>
                <Card className="border-2 border-primary/20">
                  <CardContent className="p-4 sm:p-6 flex flex-col items-center">
                    {/* QR Code Image */}
                    <div className="relative mb-4">
                      <img
                        src={qrDataUrl}
                        alt="Smart QR Code"
                        className="w-64 h-64 rounded-xl shadow-lg"
                      />
                      {isSmartCard && (
                        <div className="absolute -top-2 -right-2 bg-primary text-primary-foreground rounded-full px-2 py-0.5 text-[10px] font-bold shadow-md">
                          ✨ Card
                        </div>
                      )}
                    </div>

                    {/* Mode indicator */}
                    <p className="text-xs text-muted-foreground mb-4 text-center">
                      {isSmartCard
                        ? '📱 Scans to a beautiful Smart Card with tappable buttons'
                        : '📝 Scans to plain text'}
                    </p>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap gap-2 justify-center w-full">
                      <Button
                        onClick={() => handleDownload('png')}
                        className="flex-1 min-w-[100px] gap-1.5 h-11"
                      >
                        {downloadSuccess ? <CheckCircle2 className="h-4 w-4" /> : <Download className="h-4 w-4" />}
                        {downloadSuccess ? 'Saved!' : 'PNG'}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => handleDownload('svg')}
                        className="flex-1 min-w-[100px] gap-1.5 h-11"
                      >
                        <Download className="h-4 w-4" />
                        SVG
                      </Button>
                      {showVCardButton && (
                        <Button
                          variant="outline"
                          onClick={() => handleDownload('vcard')}
                          className="flex-1 min-w-[100px] gap-1.5 h-11"
                        >
                          <UserCircle className="h-4 w-4" />
                          vCard
                        </Button>
                      )}
                    </div>

                    {/* Secondary actions */}
                    <div className="flex flex-wrap gap-2 justify-center w-full mt-2">
                      <Button
                        variant="outline"
                        onClick={handleCopy}
                        className="flex-1 min-w-[100px] gap-1.5 h-10"
                      >
                        {copied ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                        {copied ? 'Copied!' : 'Copy'}
                      </Button>
                      {typeof navigator !== 'undefined' && 'share' in navigator && (
                        <Button
                          variant="outline"
                          onClick={handleShare}
                          className="flex-1 min-w-[100px] gap-1.5 h-10"
                        >
                          <Share2 className="h-4 w-4" />
                          Share
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ) : (
              /* Placeholder when no QR generated yet */
              <Card className="border-2 border-dashed border-border/50">
                <CardContent className="p-6 sm:p-10 flex flex-col items-center justify-center text-center min-h-[300px]">
                  <QrCode className="h-12 w-12 text-muted-foreground/30 mb-4" />
                  <p className="text-sm text-muted-foreground mb-1">Your QR code will appear here</p>
                  <p className="text-xs text-muted-foreground/70">Paste text on the left and click Generate</p>
                </CardContent>
              </Card>
            )}

            {/* Hidden high-res canvas for downloads */}
            <canvas ref={downloadCanvasRef} className="hidden" />
            <canvas ref={canvasRef} className="hidden" />
          </div>
        </div>

        {/* ─── How It Works Section ──────────────────────────────────────── */}
        <div className="mt-12 sm:mt-16">
          <h2 className="text-xl sm:text-2xl font-bold text-foreground text-center mb-8">
            How It Works
          </h2>
          <div className="grid sm:grid-cols-3 gap-4 sm:gap-6">
            <div className="text-center p-4 sm:p-6 rounded-xl bg-muted/30">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                <span className="text-primary font-bold text-lg">1</span>
              </div>
              <h3 className="text-sm font-semibold text-foreground mb-1">Paste Your Text</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Paste any multi-line text — business details, contact info, event details, or any information.
              </p>
            </div>
            <div className="text-center p-4 sm:p-6 rounded-xl bg-muted/30">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                <span className="text-primary font-bold text-lg">2</span>
              </div>
              <h3 className="text-sm font-semibold text-foreground mb-1">Smart Engine Detects</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Auto-detects phone numbers, emails, URLs and converts them into tappable action buttons.
              </p>
            </div>
            <div className="text-center p-4 sm:p-6 rounded-xl bg-muted/30">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                <span className="text-primary font-bold text-lg">3</span>
              </div>
              <h3 className="text-sm font-semibold text-foreground mb-1">Beautiful QR Card</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Scans to a gorgeous mobile card with Call, Email &amp; Visit buttons — zero app needed.
              </p>
            </div>
          </div>
        </div>

        {/* ─── Use Cases Section ─────────────────────────────────────────── */}
        <div className="mt-10 sm:mt-14">
          <h2 className="text-xl sm:text-2xl font-bold text-foreground text-center mb-6">
            Perfect For
          </h2>
          <div className="flex flex-wrap justify-center gap-2">
            {[
              '🏪 Business Cards', '📚 Tuition Centers', '🏥 Clinics & Hospitals',
              '🍕 Restaurants', '🏠 Real Estate', '🎉 Events',
              '⛪ Temples & Churches', '🏫 Schools', '💻 Freelancers',
              '📱 WhatsApp Business', '🛍️ Shops & Stores', '📢 Ad Campaigns',
            ].map((label) => (
              <span
                key={label}
                className="px-3 py-1.5 rounded-full bg-muted/50 text-xs sm:text-sm font-medium text-foreground border border-border/30"
              >
                {label}
              </span>
            ))}
          </div>
        </div>

        {/* ─── Trust & Privacy ──────────────────────────────────────────── */}
        <div className="mt-10 sm:mt-14 grid sm:grid-cols-3 gap-4">
          <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/30 dark:border-emerald-800/30">
            <Shield className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-foreground">Zero Upload</p>
              <p className="text-xs text-muted-foreground">All processing in your browser</p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/30 dark:border-emerald-800/30">
            <Zap className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-foreground">Instant</p>
              <p className="text-xs text-muted-foreground">Smart detection in milliseconds</p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/30 dark:border-emerald-800/30">
            <Eye className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-foreground">Live Preview</p>
              <p className="text-xs text-muted-foreground">See exactly what scanners see</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
