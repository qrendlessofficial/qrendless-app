'use client';

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  QrCode,
  Download,
  Image,
  FileText,
  FileCode2,
  Globe,
  Eye,
  Loader2,
  Sparkles,
  ArrowRight,
  Palette,
  Layers,
  ScanLine,
  Code2,
  Shield,
  Users,
  Star,
  CheckCircle2,
  Zap,
  X,
  ChevronDown,
} from 'lucide-react';
import {
  Badge,
} from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useModeStore } from '@/lib/mode-store';
import { useQRStore } from '@/lib/qr-store';
import { CATEGORIES } from '@/lib/qr-types';

// ─── Lazy QR Code Generation ────────────────────────────────────────────────
// We only import the `qrcode` library when the user actually types something.
// This keeps the hero section's initial JS bundle tiny.

type QRCodeLib = typeof import('qrcode');

let _qrcode: QRCodeLib | null = null;
async function getQRCode(): Promise<QRCodeLib> {
  if (!_qrcode) {
    const mod = await import('qrcode');
    _qrcode = (mod.default ?? mod) as QRCodeLib;
  }
  return _qrcode;
}

// ─── Smart Type Detection ───────────────────────────────────────────────────
// Auto-detects what kind of data the user pasted/typed and formats it
// into the correct QR-encoded string.

interface DetectedType {
  type: string;
  label: string;
  icon: string;
  formatted: string;
}

function detectInputType(input: string): DetectedType {
  const t = input.trim();
  if (!t) return { type: 'empty', label: 'Any Data', icon: '📝', formatted: '' };

  // URL
  if (/^https?:\/\//i.test(t)) return { type: 'url', label: 'URL', icon: '🔗', formatted: t };
  // Email
  if (/^mailto:/i.test(t)) return { type: 'email', label: 'Email', icon: '📧', formatted: t };
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return { type: 'email', label: 'Email', icon: '📧', formatted: `mailto:${t}` };
  // Phone
  if (/^tel:/i.test(t)) return { type: 'phone', label: 'Phone', icon: '📞', formatted: t };
  if (/^\+?[\d\s\-().]{7,15}$/.test(t)) return { type: 'phone', label: 'Phone', icon: '📞', formatted: `tel:${t}` };
  // WiFi
  if (/^WIFI:/i.test(t)) return { type: 'wifi', label: 'WiFi', icon: '📶', formatted: t };
  // vCard
  if (/^BEGIN:VCARD/i.test(t)) return { type: 'vcard', label: 'vCard', icon: '👤', formatted: t };
  // SMS
  if (/^smsto:/i.test(t)) return { type: 'sms', label: 'SMS', icon: '💬', formatted: t };
  if (/^sms:/i.test(t)) return { type: 'sms', label: 'SMS', icon: '💬', formatted: t };
  // UPI / Payment
  if (/^upi:\/\//i.test(t)) return { type: 'upi', label: 'UPI', icon: '💳', formatted: t };
  if (/^paytm:\/\//i.test(t)) return { type: 'upi', label: 'Paytm', icon: '💳', formatted: t };
  if (/^phonepe:\/\//i.test(t)) return { type: 'upi', label: 'PhonePe', icon: '💳', formatted: t };
  // Location
  if (/^geo:/i.test(t)) return { type: 'location', label: 'Location', icon: '📍', formatted: t };
  // WhatsApp
  if (/^https?:\/\/(wa\.me|api\.whatsapp\.com)/i.test(t)) return { type: 'whatsapp', label: 'WhatsApp', icon: '💚', formatted: t };
  // Google Maps link
  if (/^https?:\/\/(maps\.google|goo\.gl\/maps)/i.test(t)) return { type: 'location', label: 'Map', icon: '📍', formatted: t };
  // Plain URL without protocol
  if (/^www\./i.test(t)) return { type: 'url', label: 'URL', icon: '🔗', formatted: `https://${t}` };
  // Fallback: plain text
  return { type: 'text', label: 'Text', icon: '📝', formatted: t };
}

// ─── Download Helpers ────────────────────────────────────────────────────────

async function downloadAsPNG(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `${filename}.png`;
  a.click();
}

async function downloadAsSVG(text: string, filename: string) {
  const qr = await getQRCode();
  const svgString = await qr.toString(text, { type: 'svg', margin: 2, width: 512 });
  const blob = new Blob([svgString], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.svg`;
  a.click();
  URL.revokeObjectURL(url);
}

async function downloadAsJPG(dataUrl: string, filename: string) {
  // Convert PNG data URL to JPG by drawing on canvas with white background
  const img = new Image();
  img.src = dataUrl;
  await new Promise<void>((resolve) => { img.onload = () => resolve(); });
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);
  const jpgDataUrl = canvas.toDataURL('image/jpeg', 0.92);
  const a = document.createElement('a');
  a.href = jpgDataUrl;
  a.download = `${filename}.jpg`;
  a.click();
}

async function downloadAsPDF(dataUrl: string, filename: string) {
  const jsPDF = (await import('jspdf')).default;
  const img = new Image();
  img.src = dataUrl;
  await new Promise<void>((resolve) => { img.onload = () => resolve(); });
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pdfSize = 80; // 80mm QR code
  const x = (210 - pdfSize) / 2;
  const y = (297 - pdfSize) / 2;
  pdf.addImage(dataUrl, 'PNG', x, y, pdfSize, pdfSize);
  pdf.save(`${filename}.pdf`);
}

// ─── Format options ─────────────────────────────────────────────────────────

const DOWNLOAD_FORMATS = [
  { key: 'png', label: 'PNG', icon: Image, desc: 'Image', color: 'text-blue-500' },
  { key: 'svg', label: 'SVG', icon: FileCode2, desc: 'Vector', color: 'text-orange-500' },
  { key: 'jpg', label: 'JPG', icon: Image, desc: 'Social', color: 'text-amber-600' },
  { key: 'pdf', label: 'PDF', icon: FileText, desc: 'Print', color: 'text-red-500' },
] as const;

// ─── Constants ──────────────────────────────────────────────────────────────

const TOTAL_TYPES = 1469;
const TOTAL_CATEGORIES = CATEGORIES.filter((c) => c.id !== 39).length;

// ─── Main Component ─────────────────────────────────────────────────────────

export default function InstantQRHero() {
  const [inputValue, setInputValue] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [downloadingFormat, setDownloadingFormat] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const setMode = useModeStore((s) => s.setMode);
  const setSelectedType = useQRStore((s) => s.setSelectedType);
  const setStep = useQRStore((s) => s.setStep);
  const setShowCategoryGrid = useQRStore((s) => s.setShowCategoryGrid);

  // Auto-detect the type of input
  const detectedType = useMemo(() => detectInputType(inputValue), [inputValue]);

  // Generate QR code on input change (debounced)
  const generateQR = useCallback(async (text: string) => {
    if (!text.trim()) {
      setQrDataUrl(null);
      return;
    }
    setIsGenerating(true);
    try {
      const qr = await getQRCode();
      const detected = detectInputType(text);
      const dataToEncode = detected.formatted || text.trim();
      const dataUrl = await qr.toDataURL(dataToEncode, {
        width: 512,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: { dark: '#000000', light: '#FFFFFF' },
      });
      setQrDataUrl(dataUrl);
    } catch {
      setQrDataUrl(null);
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputValue(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => generateQR(val), 300);
  }, [generateQR]);

  // Handle paste
  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    const val = e.clipboardData.getData('text');
    setInputValue(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => generateQR(val), 100);
  }, [generateQR]);

  // Handle clear
  const handleClear = useCallback(() => {
    setInputValue('');
    setQrDataUrl(null);
    inputRef.current?.focus();
  }, []);

  // Download handler
  const handleDownload = useCallback(async (format: string) => {
    if (!qrDataUrl || !inputValue.trim()) return;
    setDownloadingFormat(format);
    const filename = inputValue.trim().slice(0, 30).replace(/[^a-zA-Z0-9._-]/g, '_') || 'qrcode';
    const detected = detectInputType(inputValue);
    const dataToEncode = detected.formatted || inputValue.trim();

    try {
      switch (format) {
        case 'png':
          await downloadAsPNG(qrDataUrl, filename);
          break;
        case 'svg':
          await downloadAsSVG(dataToEncode, filename);
          break;
        case 'jpg':
          await downloadAsJPG(qrDataUrl, filename);
          break;
        case 'pdf':
          await downloadAsPDF(qrDataUrl, filename);
          break;
      }
    } catch (err) {
      console.error('Download failed:', err);
    } finally {
      setDownloadingFormat(null);
    }
  }, [qrDataUrl, inputValue]);

  // Navigate to full QR Generator
  const handleGoToGenerator = useCallback(() => {
    const qr = useQRStore.getState();
    qr.setSelectedCategory(null);
    qr.setStep('choose-type');
    setShowCategoryGrid(true);
    setMode('single');
  }, [setShowCategoryGrid, setMode]);

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, []);

  return (
    <div className="w-full flex flex-col lg:flex-row items-center lg:items-center justify-center gap-6 lg:gap-8">
      {/* ═══════════════════════════════════════════════════════════
          LEFT SIDE: Marketing Text & CTA
          ═══════════════════════════════════════════════════════════ */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="text-center lg:text-left lg:max-w-md xl:max-w-lg"
      >
        {/* Social proof */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-3 flex justify-center lg:justify-start"
        >
          <div className="flex items-center gap-3 bg-white/[0.06] backdrop-blur-sm rounded-full px-4 py-1.5">
            <span className="flex items-center gap-1 text-[10px] sm:text-[11px] text-white/70 font-medium">
              <Users className="h-3 w-3 text-indigo-300/80" />
              50,000+ users
            </span>
            <span className="w-px h-3 bg-white/20" />
            <span className="flex items-center gap-1 text-[10px] sm:text-[11px] text-white/70 font-medium">
              <Star className="h-3 w-3 text-amber-400" />
              4.9 ★★★★★
            </span>
          </div>
        </motion.div>

        {/* Trust badge */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="mb-4 sm:mb-5 flex justify-center lg:justify-start"
        >
          <Badge className="bg-white/10 text-white/80 border-white/20 gap-1.5 backdrop-blur-sm px-4 py-1.5 text-[11px] sm:text-xs font-medium">
            <Shield className="h-3 w-3 text-indigo-300" />
            100% Free · Zero Server Data · No Signup
          </Badge>
        </motion.div>

        {/* Main headline */}
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-3xl sm:text-4xl md:text-5xl lg:text-[3.25rem] xl:text-6xl font-extrabold tracking-tight text-white leading-[1.1] sm:leading-[1.1]"
        >
          Free QR Code
          <br />
          <span className="bg-gradient-to-r from-white/90 to-white/60 bg-clip-text text-transparent">
            Generator
          </span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-3 sm:mt-4 text-sm sm:text-base md:text-lg text-white/80 max-w-xl leading-relaxed"
        >
          {TOTAL_TYPES}+ QR code types across {TOTAL_CATEGORIES} categories.
          Create any QR code for free — URL, WiFi, payment, contact, and more.
          Download in 7 formats. No sign-up needed.
        </motion.p>

        {/* CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-5 sm:mt-6 flex flex-col sm:flex-row items-center gap-3 sm:gap-4 lg:justify-start justify-center"
        >
          <Button
            size="lg"
            onClick={handleGoToGenerator}
            className="h-12 sm:h-13 px-6 sm:px-8 text-sm sm:text-base font-semibold bg-primary text-primary-foreground shadow-lg shadow-primary/25 rounded-xl active:scale-95 transition-transform"
          >
            <QrCode className="h-4.5 w-4.5 sm:h-5 sm:w-5 mr-2" />
            Create QR Code
            <ArrowRight className="h-4 w-4 sm:h-4.5 sm:w-4.5 ml-1.5" />
          </Button>
          <Button
            size="lg"
            onClick={() => setMode('customize')}
            className="h-12 sm:h-13 px-6 sm:px-8 text-sm sm:text-base font-semibold bg-white/10 border-2 border-white/30 text-white hover:bg-white/20 hover:border-white/50 rounded-xl active:scale-95 transition-all backdrop-blur-sm"
          >
            <Palette className="h-4.5 w-4.5 sm:h-5 sm:w-5 mr-2" />
            Customize Design
          </Button>
        </motion.div>

        {/* Stats row */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="mt-6 sm:mt-8 grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 w-full max-w-xs sm:max-w-lg"
        >
          {[
            { value: TOTAL_TYPES.toLocaleString() + '+', label: 'QR Types', icon: QrCode },
            { value: TOTAL_CATEGORIES.toString(), label: 'Categories', icon: Layers },
            { value: '8', label: 'Power Tools', icon: Zap },
            { value: '100%', label: 'Browser-Based', icon: Shield },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="flex flex-col items-center lg:items-start gap-0.5 sm:gap-1">
                <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-300/70" />
                <span className="text-base sm:text-xl md:text-2xl font-bold text-white tabular-nums">
                  {stat.value}
                </span>
                <span className="text-[10px] sm:text-[10px] text-white/70 font-medium">{stat.label}</span>
              </div>
            );
          })}
        </motion.div>
      </motion.div>

      {/* ═══════════════════════════════════════════════════════════
          RIGHT SIDE: Instant QR Generator
          ═══════════════════════════════════════════════════════════ */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="w-full lg:w-[480px] xl:w-[520px] shrink-0"
      >
        <div className="bg-white/[0.08] backdrop-blur-md border border-white/[0.15] rounded-2xl p-5 sm:p-6 shadow-2xl">
          {/* Input area */}
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg">{detectedType.icon}</span>
              <span className="text-xs font-medium text-white/60 uppercase tracking-wider">
                {detectedType.label}
              </span>
              {inputValue && detectedType.type !== 'text' && detectedType.type !== 'empty' && (
                <span className="text-[10px] text-emerald-300/80 font-medium flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  Auto-detected
                </span>
              )}
            </div>
            <div className="relative">
              <Input
                ref={inputRef}
                value={inputValue}
                onChange={handleInputChange}
                onPaste={handlePaste}
                placeholder="Paste anything — URL, email, phone, WiFi, text..."
                className="h-12 sm:h-13 text-sm sm:text-base bg-white/[0.06] border-white/[0.2] text-white placeholder:text-white/40 focus:border-primary/60 focus:ring-primary/30 pr-10 rounded-xl"
                style={{ touchAction: 'manipulation' }}
              />
              {inputValue && (
                <button
                  onClick={handleClear}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/80 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <p className="text-[10px] text-white/40 mt-1.5">
              Supports URL, email, phone, WiFi, UPI, vCard, WhatsApp, SMS, location &amp; any text
            </p>
          </div>

          {/* QR Preview + Download */}
          <div className="mt-4 flex items-start gap-4">
            {/* QR Code Preview */}
            <div className="relative shrink-0">
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center overflow-hidden">
                {isGenerating ? (
                  <Loader2 className="h-8 w-8 text-white/40 animate-spin" />
                ) : qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="Generated QR Code"
                    className="w-full h-full object-contain p-1.5"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1.5 text-white/30">
                    <QrCode className="h-8 w-8" />
                    <span className="text-[9px] font-medium">Preview</span>
                  </div>
                )}
              </div>
              {qrDataUrl && (
                <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg">
                  <CheckCircle2 className="h-3 w-3 text-white" />
                </div>
              )}
            </div>

            {/* Download Buttons */}
            <div className="flex-1 min-w-0">
              {qrDataUrl ? (
                <div className="space-y-2">
                  <p className="text-[10px] text-white/50 font-medium uppercase tracking-wider">Download</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {DOWNLOAD_FORMATS.map((fmt) => {
                      const Icon = fmt.icon;
                      const isDownloading = downloadingFormat === fmt.key;
                      return (
                        <button
                          key={fmt.key}
                          onClick={() => handleDownload(fmt.key)}
                          disabled={isDownloading}
                          className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-white/[0.08] border border-white/[0.15] text-white/80 hover:bg-white/[0.15] hover:text-white transition-all active:scale-95 text-[11px] font-medium disabled:opacity-50"
                          style={{ touchAction: 'manipulation' }}
                        >
                          {isDownloading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Icon className={`h-3.5 w-3.5 ${fmt.color}`} />
                          )}
                          {fmt.label}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    onClick={handleGoToGenerator}
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-primary/20 border border-primary/30 text-primary-foreground/90 hover:bg-primary/30 transition-all text-[11px] font-medium mt-1"
                  >
                    <Palette className="h-3.5 w-3.5" />
                    Customize &amp; more options
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center py-3">
                  <p className="text-[11px] text-white/40 leading-relaxed">
                    Type or paste any data above<br />
                    to generate your QR code instantly
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick type hints below the card */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
          {[
            { icon: '🔗', label: 'URL' },
            { icon: '📧', label: 'Email' },
            { icon: '📞', label: 'Phone' },
            { icon: '📶', label: 'WiFi' },
            { icon: '💳', label: 'UPI' },
            { icon: '👤', label: 'vCard' },
            { icon: '💚', label: 'WhatsApp' },
            { icon: '📝', label: 'Text' },
          ].map((item) => (
            <span
              key={item.label}
              className="flex items-center gap-1 px-2 py-1 rounded-full bg-white/[0.05] border border-white/[0.1] text-[10px] text-white/50 font-medium"
            >
              <span>{item.icon}</span>
              {item.label}
            </span>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
