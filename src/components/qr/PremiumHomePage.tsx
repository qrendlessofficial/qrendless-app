'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useInViewViewport } from '@/lib/scroll-root-context';
import { useQRStore } from '@/lib/qr-store';
import { useModeStore } from '@/lib/mode-store';
import { CATEGORIES, QR_TYPES, getActivePopularTypes } from '@/lib/qr-types';
import { useIsMobile } from '@/hooks/use-mobile';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  QrCode,
  Zap,
  Shield,
  Palette,
  Layers,
  ScanLine,
  ArrowRight,
  Globe,
  Lock,
  ChevronRight,
  Star,
  Users,
  CheckCircle2,
  Image as ImageIcon,
  FileText,
  FileCode2,
  Loader2,
  X,
} from 'lucide-react';
import { fadeUp, staggerContainer } from '@/lib/animation-variants';
import PremiumFooter from '@/components/shared/PremiumFooter';

// ─── Constants ──────────────────────────────────────────────────────────────

const TOTAL_TYPES = QR_TYPES.length;
const TOTAL_CATEGORIES = CATEGORIES.filter((c) => c.id !== 39).length;

const QUICK_CATEGORIES = [
  { id: 1, icon: '💬', name: 'Communication', types: 24 },
  { id: 33, icon: '🌐', name: 'URL & Website', types: 20 },
  { id: 3, icon: '💳', name: 'Payment', types: 25 },
  { id: 9, icon: '🍽️', name: 'Food & Restaurant', types: 162 },
  { id: 4, icon: '🏢', name: 'Business', types: 28 },
  { id: 2, icon: '📱', name: 'Social Media', types: 22 },
  { id: 5, icon: '👤', name: 'Networking', types: 25 },
  { id: 28, icon: '🤖', name: 'AI & Automation', types: 31 },
  { id: 12, icon: '🏠', name: 'Real Estate', types: 96 },
  { id: 29, icon: '📈', name: 'Marketing', types: 86 },
  { id: 10, icon: '📦', name: 'Smart Packaging', types: 107 },
  { id: 13, icon: '🚗', name: 'Automotive', types: 102 },
] as const;

const POPULAR_TYPES = getActivePopularTypes();

// ─── Lazy QR Code Generation ────────────────────────────────────────────────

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

interface DetectedType {
  type: string;
  label: string;
  icon: string;
  formatted: string;
}

function detectInputType(input: string): DetectedType {
  const t = input.trim();
  if (!t) return { type: 'empty', label: 'Any Data', icon: '📝', formatted: '' };

  if (/^https?:\/\//i.test(t)) return { type: 'url', label: 'URL', icon: '🔗', formatted: t };
  if (/^mailto:/i.test(t)) return { type: 'email', label: 'Email', icon: '📧', formatted: t };
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return { type: 'email', label: 'Email', icon: '📧', formatted: `mailto:${t}` };
  if (/^tel:/i.test(t)) return { type: 'phone', label: 'Phone', icon: '📞', formatted: t };
  if (/^\+?[\d\s\-().]{7,15}$/.test(t)) return { type: 'phone', label: 'Phone', icon: '📞', formatted: `tel:${t}` };
  if (/^WIFI:/i.test(t)) return { type: 'wifi', label: 'WiFi', icon: '📶', formatted: t };
  if (/^BEGIN:VCARD/i.test(t)) return { type: 'vcard', label: 'vCard', icon: '👤', formatted: t };
  if (/^smsto:/i.test(t)) return { type: 'sms', label: 'SMS', icon: '💬', formatted: t };
  if (/^sms:/i.test(t)) return { type: 'sms', label: 'SMS', icon: '💬', formatted: t };
  if (/^upi:\/\//i.test(t)) return { type: 'upi', label: 'UPI', icon: '💳', formatted: t };
  if (/^paytm:\/\//i.test(t)) return { type: 'upi', label: 'Paytm', icon: '💳', formatted: t };
  if (/^phonepe:\/\//i.test(t)) return { type: 'upi', label: 'PhonePe', icon: '💳', formatted: t };
  if (/^geo:/i.test(t)) return { type: 'location', label: 'Location', icon: '📍', formatted: t };
  if (/^https?:\/\/(wa\.me|api\.whatsapp\.com)/i.test(t)) return { type: 'whatsapp', label: 'WhatsApp', icon: '💚', formatted: t };
  if (/^https?:\/\/(maps\.google|goo\.gl\/maps)/i.test(t)) return { type: 'location', label: 'Map', icon: '📍', formatted: t };
  if (/^www\./i.test(t)) return { type: 'url', label: 'URL', icon: '🔗', formatted: `https://${t}` };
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
  const svgString = await qr.toString(text, { type: 'svg', margin: 4, width: 1024, errorCorrectionLevel: 'H' });
  const blob = new Blob([svgString], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.svg`;
  a.click();
  URL.revokeObjectURL(url);
}

async function downloadAsJPG(dataUrl: string, filename: string) {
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
  const jpgDataUrl = canvas.toDataURL('image/jpeg', 0.95);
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
  const pdfSize = 120;
  const x = (210 - pdfSize) / 2;
  const y = (297 - pdfSize) / 2;
  pdf.addImage(dataUrl, 'PNG', x, y, pdfSize, pdfSize);
  pdf.save(`${filename}.pdf`);
}

async function downloadAsWebP(dataUrl: string, filename: string) {
  const img = new Image();
  img.src = dataUrl;
  await new Promise<void>((resolve) => { img.onload = () => resolve(); });
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.drawImage(img, 0, 0);
  const webpDataUrl = canvas.toDataURL('image/webp', 0.95);
  const a = document.createElement('a');
  a.href = webpDataUrl;
  a.download = `${filename}.webp`;
  a.click();
}

async function downloadAsTransparent(text: string, filename: string) {
  const qr = await getQRCode();
  const canvas = document.createElement('canvas');
  await qr.toCanvas(canvas, text, {
    width: 1024,
    margin: 4,
    errorCorrectionLevel: 'H',
    color: { dark: '#000000', light: '#ffffff' },
  });
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const pxData = imageData.data;
  for (let i = 0; i < pxData.length; i += 4) {
    if (pxData[i] > 240 && pxData[i + 1] > 240 && pxData[i + 2] > 240) {
      pxData[i + 3] = 0;
    }
  }
  ctx.putImageData(imageData, 0, 0);
  const pngDataUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = pngDataUrl;
  a.download = `${filename}_transparent.png`;
  a.click();
}

async function downloadAsEPS(text: string, filename: string) {
  const qr = await getQRCode();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const qrData = (qr as any).create(text, { errorCorrectionLevel: 'H' });
  const size = qrData.modules.size;
  const modData = qrData.modules.data;
  const scale = 10;
  const margin = 4 * scale;
  const epsW = size * scale + margin * 2;
  const epsH = size * scale + margin * 2;
  let eps = `%!PS-Adobe-3.0 EPSF-3.0\n`;
  eps += `%%BoundingBox: 0 0 ${epsW} ${epsH}\n`;
  eps += `%%Title: ${filename}\n`;
  eps += `%%Creator: QREndlessPro\n`;
  eps += `%%EndComments\n`;
  eps += `0 0 0 setrgbcolor\n`;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (modData[row * size + col]) {
        const x = margin + col * scale;
        const y = margin + (size - 1 - row) * scale;
        eps += `${x} ${y} ${scale} ${scale} rectfill\n`;
      }
    }
  }
  eps += `%%EOF\n`;
  const blob = new Blob([eps], { type: 'application/postscript' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.eps`;
  a.click();
  URL.revokeObjectURL(url);
}

const DOWNLOAD_FORMATS = [
  { key: 'png', label: 'PNG', sublabel: '', icon: ImageIcon, color: 'text-blue-400' },
  { key: 'svg', label: 'SVG', sublabel: '', icon: FileCode2, color: 'text-orange-400' },
  { key: 'jpg', label: 'JPG', sublabel: '', icon: ImageIcon, color: 'text-amber-400' },
  { key: 'pdf', label: 'PDF', sublabel: '', icon: FileText, color: 'text-rose-400' },
  { key: 'webp', label: 'WebP', sublabel: 'Modern', icon: Globe, color: 'text-cyan-400' },
  { key: 'transparent', label: 'Trans.', sublabel: 'No BG', icon: ScanLine, color: 'text-emerald-400' },
  { key: 'eps', label: 'EPS', sublabel: 'Pro', icon: FileCode2, color: 'text-purple-400' },
] as const;



// ─── Feature Cards ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  {
    icon: QrCode,
    title: 'Create QR Code',
    description: 'Generate any QR code instantly — URL, WiFi, UPI, vCard, email & 1,469+ more types.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
    mode: 'single' as const,
  },
  {
    icon: Palette,
    title: 'Customize Design',
    description: 'Change colors, add logos, pick dot styles, add frames & glow. Make it uniquely yours.',
    color: 'from-fuchsia-600 to-fuchsia-500',
    mode: 'customize' as const,
  },
  {
    icon: Layers,
    title: '1,469+ QR Types',
    description: 'The biggest free QR type library online. From payments to packaging, we\'ve got it all.',
    color: 'from-amber-600 to-amber-500',
    mode: 'single' as const,
  },
  {
    icon: ScanLine,
    title: '38 Categories',
    description: 'Organized into 38 categories — Communication, Payment, Business, AI, Real Estate & more.',
    color: 'from-teal-600 to-teal-500',
    mode: 'single' as const,
  },
  {
    icon: Zap,
    title: '8 Power Tools',
    description: 'Generate, customize, scan, enhance, decode, bulk create & more — all in one free toolkit.',
    color: 'from-rose-600 to-rose-500',
    mode: 'home' as const,
  },
  {
    icon: Shield,
    title: '100% Browser-Based',
    description: 'Zero server processing. Your data never leaves your device. No signup, no tracking, no ads.',
    color: 'from-emerald-600 to-emerald-500',
    mode: 'home' as const,
  },
] as const;

// ─── Main PremiumHomePage Component ─────────────────────────────────────────

export default function PremiumHomePage() {
  const isMobile = useIsMobile();
  const setSelectedCategory = useQRStore((s) => s.setSelectedCategory);
  const setSelectedType = useQRStore((s) => s.setSelectedType);
  const setStep = useQRStore((s) => s.setStep);
  const setShowCategoryGrid = useQRStore((s) => s.setShowCategoryGrid);
  const setMode = useModeStore((s) => s.setMode);

  // QR generator state
  const [inputValue, setInputValue] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [downloadingFormat, setDownloadingFormat] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const detectedType = detectInputType(inputValue);

  // Viewport config for whileInView
  const vp50 = useInViewViewport({ once: true, margin: '-50px' });
  const vp30 = useInViewViewport({ once: true, margin: '-30px' });
  const vpSimple = useInViewViewport({ once: true });

  // Scroll progress for hero parallax
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroOpacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);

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
        width: 1024,
        margin: 4,
        errorCorrectionLevel: 'H',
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

  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    const val = e.clipboardData.getData('text');
    setInputValue(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => generateQR(val), 100);
  }, [generateQR]);

  const handleClear = useCallback(() => {
    setInputValue('');
    setQrDataUrl(null);
    inputRef.current?.focus();
  }, []);

  const handleDownload = useCallback(async (format: string) => {
    if (!qrDataUrl || !inputValue.trim()) return;
    setDownloadingFormat(format);
    const filename = inputValue.trim().slice(0, 30).replace(/[^a-zA-Z0-9._-]/g, '_') || 'qrcode';
    const detected = detectInputType(inputValue);
    const dataToEncode = detected.formatted || inputValue.trim();

    try {
      switch (format) {
        case 'png': await downloadAsPNG(qrDataUrl, filename); break;
        case 'svg': await downloadAsSVG(dataToEncode, filename); break;
        case 'jpg': await downloadAsJPG(qrDataUrl, filename); break;
        case 'pdf': await downloadAsPDF(qrDataUrl, filename); break;
        case 'webp': await downloadAsWebP(qrDataUrl, filename); break;
        case 'transparent': await downloadAsTransparent(dataToEncode, filename); break;
        case 'eps': await downloadAsEPS(dataToEncode, filename); break;
      }
    } catch (err) {
      console.error('Download failed:', err);
    } finally {
      setDownloadingFormat(null);
    }
  }, [qrDataUrl, inputValue]);

  const handleCategoryClick = useCallback(
    (categoryId: number) => {
      setSelectedCategory(categoryId);
      setMode('single');
    },
    [setSelectedCategory, setMode]
  );

  const handlePopularTypeClick = useCallback(
    (typeId: number) => {
      setSelectedType(typeId);
      setStep('enter-data');
      setMode('single');
    },
    [setSelectedType, setStep, setMode]
  );

  const handleFeatureClick = useCallback(
    (mode: string) => {
      if (mode === 'single') {
        const qrState = useQRStore.getState();
        if (qrState.step === 'choose-type' && qrState.selectedCategoryId === null && !qrState.showCategoryGrid) {
          useQRStore.getState().setShowCategoryGrid(true);
        }
      }
      setMode(mode as 'home' | 'single' | 'customize' | 'bulk' | 'scanner' | 'decoder' | 'converter');
    },
    [setMode]
  );

  const handleGetStarted = useCallback(() => {
    const qr = useQRStore.getState();
    qr.setSelectedCategory(null);
    qr.setStep('choose-type');
    setShowCategoryGrid(true);
    setMode('single');
  }, [setShowCategoryGrid, setMode]);

  useEffect(() => {
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, []);

  return (
    <div className="w-full flex flex-col">
      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 1: HERO + QR GENERATOR — Unified
          Mobile: stacked (hero text → QR generator → CTA + stats)
          Desktop: side-by-side (hero text left | QR generator right) + CTA + stats below
          ═══════════════════════════════════════════════════════════════════ */}
      <motion.section
        ref={heroRef}
        style={{ opacity: heroOpacity }}
        className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-primary-gradient-via to-primary-gradient-to dark:from-slate-950 dark:via-primary-gradient-via/80 dark:to-primary-gradient-to"
      >
        {/* Decorative glow */}
        <div className="absolute top-0 right-0 w-64 h-64 sm:w-96 sm:h-96 rounded-full bg-primary/5 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 sm:w-72 sm:h-72 rounded-full bg-primary/5 blur-3xl pointer-events-none" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-10 md:py-14 lg:py-16">
          {/* ── Two-column layout on desktop ── */}
          <div className="flex flex-col lg:flex-row items-center lg:items-center justify-center gap-6 lg:gap-10">

            {/* ═══ LEFT SIDE: Marketing Text ═══ */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-center lg:text-left lg:max-w-md xl:max-w-lg"
            >
              {/* ── Social Proof Row ── */}
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="flex justify-center lg:justify-start mb-4 sm:mb-5"
              >
                <div className="flex items-center gap-2 sm:gap-3 bg-white/[0.08] backdrop-blur-sm rounded-full px-3 sm:px-5 py-1.5 sm:py-2 border border-white/[0.08]">
                  <span className="flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-sm text-white/80 font-semibold">
                    <Users className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-indigo-300" />
                    50,000+ users
                  </span>
                  <span className="w-px h-3 sm:h-4 bg-white/20" />
                  <span className="flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-sm text-white/80 font-semibold">
                    <Star className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-amber-400" />
                    4.9 ★★★★★
                  </span>
                </div>
              </motion.div>

              {/* ── Trust Badge ── */}
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.05 }}
                className="flex justify-center lg:justify-start mb-4 sm:mb-5"
              >
                <Badge className="bg-white/10 text-white/90 border-white/20 gap-1 sm:gap-1.5 backdrop-blur-sm px-3 sm:px-4 py-1 sm:py-1.5 text-[10px] sm:text-xs font-semibold">
                  <Shield className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-emerald-400" />
                  100% Free · Zero Server Data · No Signup
                </Badge>
              </motion.div>

              {/* ── Headline ── */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="mb-3 sm:mb-4"
              >
                <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[3.25rem] xl:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
                  Free QR Code
                  <br />
                  <span className="bg-gradient-to-r from-white/90 to-white/60 bg-clip-text text-transparent">
                    Generator
                  </span>
                </h1>
              </motion.div>

              {/* ── Subtitle ── */}
              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="text-sm sm:text-base text-white/80 max-w-md mx-auto lg:mx-0 leading-relaxed"
              >
                {TOTAL_TYPES.toLocaleString()}+ QR types across {TOTAL_CATEGORIES}{' '}categories. URL, WiFi, payment, contact &amp; more.
              </motion.p>

              {/* ── CTA Buttons (desktop only — on mobile, shown in separate section below) ── */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="hidden lg:flex mt-5 sm:mt-6 flex-col sm:flex-row items-center lg:justify-start justify-center gap-2.5 sm:gap-3"
              >
                <Button
                  size="lg"
                  onClick={handleGetStarted}
                  className="h-12 sm:h-13 px-6 sm:px-8 text-sm sm:text-base font-semibold bg-white text-primary hover:bg-white/90 shadow-lg shadow-black/20 rounded-xl active:scale-95 transition-transform w-full sm:w-auto"
                  aria-label="Create QR Code"
                >
                  <QrCode className="h-5 w-5 mr-2" />
                  Create QR Code
                  <ArrowRight className="h-4 w-4 ml-1.5" />
                </Button>
                <Button
                  size="lg"
                  onClick={() => setMode('customize')}
                  className="h-12 sm:h-13 px-6 sm:px-8 text-sm sm:text-base font-semibold bg-white/10 border-2 border-white/30 text-white hover:bg-white/20 hover:border-white/50 rounded-xl active:scale-95 transition-all backdrop-blur-sm w-full sm:w-auto"
                  aria-label="Customize Design"
                >
                  <Palette className="h-4.5 w-4.5 mr-2" />
                  Customize Design
                </Button>
              </motion.div>

              {/* ── Stats Row (desktop only — on mobile, shown in separate section below) ── */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.5 }}
                className="hidden lg:grid mt-6 sm:mt-8 pt-6 border-t border-white/10 grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-6 w-full max-w-xs sm:max-w-lg"
              >
                {[
                  { value: TOTAL_TYPES.toLocaleString() + '+', label: 'QR Types' },
                  { value: TOTAL_CATEGORIES.toString(), label: 'Categories' },
                  { value: '8', label: 'Power Tools' },
                  { value: '100%', label: 'Browser-Based' },
                ].map((stat) => (
                  <div key={stat.label} className="flex flex-col items-center lg:items-start gap-0.5 sm:gap-1">
                    <span className="text-sm sm:text-xl md:text-2xl font-bold text-white tabular-nums">
                      {stat.value}
                    </span>
                    <span className="text-[9px] sm:text-[11px] text-white/60 font-medium leading-tight">{stat.label}</span>
                  </div>
                ))}
              </motion.div>
            </motion.div>

            {/* ═══ RIGHT SIDE: Instant QR Generator ═══ */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="w-full lg:w-[480px] xl:w-[520px] shrink-0"
            >
              <div className="bg-white/[0.08] backdrop-blur-md border border-white/[0.15] rounded-2xl p-4 sm:p-6 shadow-2xl">
                {/* Input area */}
                <div className="relative">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-base sm:text-lg" aria-hidden="true">{detectedType.icon}</span>
                    <span className="text-[10px] sm:text-xs font-semibold text-white/70 uppercase tracking-wider">
                      {detectedType.label}
                    </span>
                    {inputValue && detectedType.type !== 'text' && detectedType.type !== 'empty' && (
                      <span className="text-[10px] text-emerald-300 font-semibold flex items-center gap-1">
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
                      className="h-12 sm:h-13 text-base bg-white/[0.06] border-white/[0.2] text-white placeholder:text-white/50 focus:border-primary/60 focus:ring-primary/30 pr-10 rounded-xl"
                      style={{ touchAction: 'manipulation' }}
                      aria-label="Enter data to generate QR code"
                    />
                    {inputValue && (
                      <button
                        onClick={handleClear}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white/80 transition-colors p-1"
                        aria-label="Clear input"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-white/50 mt-1.5">
                    Supports URL, email, phone, WiFi, UPI, vCard, WhatsApp, SMS, location &amp; any text
                  </p>
                </div>

                {/* QR Preview + Download */}
                <div className="mt-4">
                  {/* QR Code Preview - centered */}
                  <div className="flex justify-center mb-2">
                    <div className="relative shrink-0">
                      <div className="w-28 h-28 sm:w-36 sm:h-36 lg:w-40 lg:h-40 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center overflow-hidden">
                        {isGenerating ? (
                          <Loader2 className="h-8 w-8 text-white/40 animate-spin" />
                        ) : qrDataUrl ? (
                          <img
                            src={qrDataUrl}
                            alt="Generated QR Code"
                            className="w-full h-full object-contain p-1.5"
                          />
                        ) : (
                          <div className="flex flex-col items-center gap-1.5 text-white/40">
                            <QrCode className="h-8 w-8" />
                            <span className="text-[10px] font-medium">Preview</span>
                          </div>
                        )}
                      </div>
                      {qrDataUrl && (
                        <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg">
                          <CheckCircle2 className="h-3 w-3 text-white" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quality badges - shown when QR is generated */}
                  {qrDataUrl && (
                    <div className="flex flex-wrap items-center justify-center gap-1.5 mb-2.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-[9px] sm:text-[10px] text-emerald-300 font-semibold">
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        Instant Scan
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-500/30 text-[9px] sm:text-[10px] text-cyan-300 font-semibold">
                        <Shield className="h-2.5 w-2.5" />
                        No Expiry
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/30 text-[9px] sm:text-[10px] text-amber-300 font-semibold">
                        <Zap className="h-2.5 w-2.5" />
                        High Quality
                      </span>
                    </div>
                  )}

                  {/* Download Buttons */}
                  {qrDataUrl ? (
                    <div className="space-y-2">
                      <p className="text-[10px] text-white/60 font-semibold uppercase tracking-wider text-center">Download</p>
                      <div className="flex flex-wrap justify-center gap-1.5">
                        {DOWNLOAD_FORMATS.map((fmt) => {
                          const Icon = fmt.icon;
                          const isDownloading = downloadingFormat === fmt.key;
                          return (
                            <button
                              key={fmt.key}
                              onClick={() => handleDownload(fmt.key)}
                              disabled={isDownloading}
                              className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-white/[0.08] border border-white/[0.15] text-white/80 hover:bg-white/[0.15] hover:text-white transition-all active:scale-95 text-[11px] font-medium disabled:opacity-50"
                              style={{ touchAction: 'manipulation', minHeight: '40px' }}
                              aria-label={`Download as ${fmt.label}${fmt.sublabel ? ` ${fmt.sublabel}` : ''}`}
                            >
                              {isDownloading ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Icon className={`h-3.5 w-3.5 ${fmt.color}`} />
                              )}
                              {fmt.label}
                              {fmt.sublabel && <span className="text-[8px] opacity-60 font-normal">{fmt.sublabel}</span>}
                            </button>
                          );
                        })}
                      </div>
                      <button
                        onClick={handleGetStarted}
                        className="w-full flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-primary/20 border border-primary/30 text-primary-foreground/90 hover:bg-primary/30 transition-all text-[11px] font-medium mt-1"
                        style={{ touchAction: 'manipulation', minHeight: '44px' }}
                        aria-label="Customize and more options"
                      >
                        <Palette className="h-3.5 w-3.5" />
                        Customize &amp; more options
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center py-3">
                      <p className="text-[11px] text-white/50 leading-relaxed">
                        Type or paste any data above<br />
                        to generate your QR code instantly
                      </p>
                    </div>
                  )}
                </div>

                {/* Quick type hints */}
                <p className="mt-3 text-center text-[10px] sm:text-[11px] text-white/40 font-medium tracking-wide">
                  🔗 URL · 📧 Email · 📞 Phone · 📶 WiFi · 💳 UPI · 👤 vCard · 💚 WhatsApp · 📝 Text
                </p>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Bottom gradient fade */}
        <div className="absolute bottom-0 left-0 right-0 h-12 sm:h-16 bg-gradient-to-t from-background to-transparent" />
      </motion.section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 2: CTA + STATS (mobile only — on desktop, these are in the hero)
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative bg-background lg:hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8">
          <div className="flex flex-col items-center">
            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-3 mb-6 sm:mb-8">
              <Button
                size="lg"
                onClick={handleGetStarted}
                className="h-12 sm:h-13 px-6 sm:px-8 text-sm sm:text-base font-semibold bg-primary text-primary-foreground shadow-lg shadow-primary/25 rounded-xl active:scale-95 transition-transform w-full sm:w-auto"
                aria-label="Create QR Code"
              >
                <QrCode className="h-5 w-5 mr-2" />
                Create QR Code
                <ArrowRight className="h-4 w-4 ml-1.5" />
              </Button>
              <Button
                size="lg"
                onClick={() => setMode('customize')}
                className="h-12 sm:h-13 px-6 sm:px-8 text-sm sm:text-base font-semibold bg-muted border-2 border-border text-foreground hover:bg-accent hover:border-border/80 rounded-xl active:scale-95 transition-all w-full sm:w-auto"
                aria-label="Customize Design"
              >
                <Palette className="h-4.5 w-4.5 mr-2" />
                Customize Design
              </Button>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-4 gap-3 sm:gap-6 max-w-md sm:max-w-lg w-full">
              {[
                { value: TOTAL_TYPES.toLocaleString() + '+', label: 'QR Types', icon: QrCode },
                { value: TOTAL_CATEGORIES.toString(), label: 'Categories', icon: Layers },
                { value: '8', label: 'Power Tools', icon: Zap },
                { value: '100%', label: 'Browser-Based', icon: Shield },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="flex flex-col items-center gap-1 sm:gap-1.5 text-center">
                    <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg bg-primary/10 mb-0.5">
                      <Icon className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-primary" />
                    </div>
                    <span className="text-sm sm:text-xl font-bold text-foreground tabular-nums">
                      {stat.value}
                    </span>
                    <span className="text-[9px] sm:text-[11px] text-muted-foreground font-medium leading-tight">{stat.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 3: FEATURE CARDS — Mobile-First
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-12">
          <SectionHeader
            badge="Why QREndlessPro"
            title="Everything You Need"
            subtitle="Professional features, completely free. No hidden costs, no data collection, no sign-up required."
          />

          <motion.div
            variants={staggerContainer}
            initial="visible"
            whileInView="visible"
            viewport={vp50}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-2.5 sm:gap-4 mt-5 sm:mt-8"
          >
            {FEATURE_CARDS.map((feature, i) => {
              const Icon = feature.icon;
              return (
                <motion.button
                  key={feature.title}
                  variants={fadeUp}
                  custom={i}
                  onClick={() => handleFeatureClick(feature.mode)}
                  className="group flex flex-col items-center sm:items-start gap-2 sm:gap-3 p-3 sm:p-5 rounded-xl border border-border/40 bg-card hover:bg-accent/50 hover:border-border/80 transition-all text-center sm:text-left active:scale-[0.98]"
                  style={{ touchAction: 'manipulation' }}
                >
                  <div className={`inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-gradient-to-br ${feature.color} text-white shadow-sm`}>
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-[11px] sm:text-sm font-bold text-foreground mb-0.5 sm:mb-1">{feature.title}</h3>
                    <p className="text-[9px] sm:text-[11px] text-muted-foreground leading-relaxed hidden sm:block">{feature.description}</p>
                    <p className="text-[9px] sm:text-[11px] text-muted-foreground leading-snug sm:hidden line-clamp-2">{feature.description}</p>
                  </div>
                </motion.button>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 4: CATEGORIES
          ═══════════════════════════════════════════════════════════════════ */}
      <section id="categories-section" className="relative bg-background scroll-mt-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-12">
          <SectionHeader
            badge={`${TOTAL_CATEGORIES} Categories`}
            title="Choose Your Category"
            subtitle="From payments to packaging, social media to smart cities — we've got it all."
          />

          <motion.div
            variants={staggerContainer}
            initial="visible"
            whileInView="visible"
            viewport={vp30}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 mt-5 sm:mt-8"
          >
            {QUICK_CATEGORIES.map((cat, i) => (
              <motion.button
                key={cat.id}
                variants={fadeUp}
                custom={i}
                onClick={() => handleCategoryClick(cat.id)}
                className="group flex items-start gap-2 sm:gap-3 p-2.5 sm:p-3.5 rounded-xl border border-border/40 bg-card hover:bg-accent/40 hover:border-border/80 transition-all text-left active:scale-[0.98] min-h-[52px] sm:min-h-[60px]"
                style={{ touchAction: 'manipulation' }}
              >
                <span className="text-lg sm:text-2xl shrink-0 mt-0.5">{cat.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] sm:text-xs font-semibold text-foreground truncate group-hover:text-primary dark:group-hover:text-primary transition-colors">
                      {cat.name}
                    </span>
                    <ChevronRight className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                  <span className="text-[9px] sm:text-[10px] text-muted-foreground/60 tabular-nums">
                    {cat.types} types
                  </span>
                </div>
              </motion.button>
            ))}
          </motion.div>

          {/* View all categories button */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={vpSimple}
            className="mt-4 sm:mt-6 flex justify-center"
          >
            <Button
              variant="outline"
              onClick={() => {
                const el = document.getElementById('all-categories');
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="gap-2 text-xs sm:text-sm rounded-xl active:scale-95 transition-transform"
            >
              View All {TOTAL_CATEGORIES} Categories
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 5: POPULAR QR TYPES
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative bg-muted/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-12">
          <SectionHeader
            badge="Popular Types"
            title="Most Used QR Types"
            subtitle="Start with the most popular QR code types — click any to create instantly."
          />

          <motion.div
            variants={staggerContainer}
            initial="visible"
            whileInView="visible"
            viewport={vp30}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-1.5 sm:gap-2 mt-5 sm:mt-8"
          >
            {POPULAR_TYPES.slice(0, 18).map((type, i) => (
              <motion.button
                key={type.id}
                variants={fadeUp}
                custom={i}
                onClick={() => handlePopularTypeClick(type.id)}
                className="group flex items-center gap-2 p-2 sm:p-2.5 rounded-lg border border-border/30 bg-card hover:bg-accent/40 hover:border-border/70 transition-all text-left active:scale-95 min-h-[44px]"
                style={{ touchAction: 'manipulation' }}
              >
                <span className="text-sm sm:text-base shrink-0">{type.icon}</span>
                <span className="text-[10px] sm:text-[11px] font-medium text-foreground truncate group-hover:text-primary dark:group-hover:text-primary transition-colors">
                  {type.name}
                </span>
              </motion.button>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 6: ALL CATEGORIES GRID (Expanded)
          ═══════════════════════════════════════════════════════════════════ */}
      <section id="all-categories" className="relative bg-background scroll-mt-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-12">
          <SectionHeader
            badge="Browse All"
            title="All Categories"
            subtitle="Explore every category — from everyday essentials to niche industries."
          />

          <motion.div
            variants={staggerContainer}
            initial="visible"
            whileInView="visible"
            viewport={vp30}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-1.5 sm:gap-2.5 mt-5 sm:mt-8"
          >
            {CATEGORIES.filter((c) => c.id !== 39).map((cat, _i) => (
              <motion.button
                key={cat.id}
                variants={fadeUp}
                onClick={() => handleCategoryClick(cat.id)}
                className="group flex items-center gap-2 p-2 sm:p-3 rounded-lg border border-border/30 bg-card hover:bg-accent/40 hover:border-border/70 transition-all text-left active:scale-95 min-h-[44px]"
                style={{ touchAction: 'manipulation' }}
              >
                <span className="text-base sm:text-xl shrink-0">{cat.icon}</span>
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] sm:text-[11px] font-medium text-foreground truncate block group-hover:text-primary dark:group-hover:text-primary transition-colors">
                    {cat.name}
                  </span>
                  <span className="text-[9px] sm:text-[10px] text-muted-foreground/50 tabular-nums">
                    {cat.typeCount} types
                  </span>
                </div>
              </motion.button>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 7: TRUST & PRIVACY
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-12">
          <SectionHeader
            badge="Privacy First"
            title="Your Data Stays Yours"
            subtitle="Zero server processing. Everything runs in your browser. No tracking, no ads, no data collection."
          />

          <motion.div
            variants={staggerContainer}
            initial="visible"
            whileInView="visible"
            viewport={vp50}
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mt-5 sm:mt-8"
          >
            {[
              {
                icon: Lock,
                title: 'Privacy-First Processing',
                desc: 'QR codes are generated entirely in your browser. No data ever leaves your device.',
                color: 'text-primary',
              },
              {
                icon: Shield,
                title: 'Zero Server Processing',
                desc: 'We don\'t have servers processing your data. There\'s literally nothing to hack or leak.',
                color: 'text-primary',
              },
              {
                icon: Globe,
                title: 'Works Offline',
                desc: 'Once loaded, the app works without internet. True progressive web app experience.',
                color: 'text-primary',
              },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <motion.div key={item.title} variants={fadeUp} custom={i}>
                  <Card className="h-full border-border/30 text-center">
                    <CardContent className="p-4 sm:p-6 flex flex-col items-center">
                      <div className={`flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-muted/60 mb-2 sm:mb-3`}>
                        <Icon className={`h-5 w-5 sm:h-5.5 sm:w-5.5 ${item.color}`} />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1 sm:mb-1.5">{item.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{item.desc}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 8: WHAT IS A QR CODE? (Educational)
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-12">
          <div className="max-w-3xl mx-auto">
            <SectionHeader
              badge="Learn"
              title="What Is a QR Code?"
              subtitle="A simple guide to QR codes — what they are, how they work, and why they matter."
            />

            <div className="space-y-4 sm:space-y-6 text-sm sm:text-base text-muted-foreground leading-relaxed mt-5 sm:mt-8">
              <p>
                A QR code (Quick Response code) is a square barcode that stores information. When you scan it with your phone camera, it opens a website, connects to WiFi, makes a payment, or shows contact details — instantly.
              </p>
              <p>
                QR codes were invented in 1994 by a Japanese company called Denso Wave. They were originally used to track car parts in factories. Today, you see QR codes everywhere — on restaurant menus, business cards, product packaging, event tickets, and payment apps.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 my-4 sm:my-6">
                <Card className="border-border/40">
                  <CardContent className="p-3 sm:p-4">
                    <h4 className="text-xs sm:text-sm font-bold text-foreground mb-1.5 sm:mb-2">Static QR Codes</h4>
                    <p className="text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                      The data inside a static QR code is fixed. Once you create it, the content cannot be changed. Static QR codes are best for WiFi passwords, contact details, and permanent links.
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-border/40">
                  <CardContent className="p-3 sm:p-4">
                    <h4 className="text-xs sm:text-sm font-bold text-foreground mb-1.5 sm:mb-2">How QR Codes Work</h4>
                    <p className="text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                      A QR code stores data as black and white squares in a grid pattern. Your phone camera reads these squares and decodes the information. Error correction lets QR codes work even when partially damaged.
                    </p>
                  </CardContent>
                </Card>
              </div>

              <h3 className="text-sm sm:text-lg font-bold text-foreground pt-2">Common QR Code Uses</h3>
              <ul className="space-y-1.5 sm:space-y-2">
                {[
                  'Website links — Scan to open a webpage without typing',
                  'WiFi sharing — Let guests connect to your WiFi instantly',
                  'UPI payments — Accept digital payments by scanning',
                  'Business cards — Share your contact info with one scan',
                  'Restaurant menus — Show your menu on phones',
                  'Event tickets — Scan to enter events and venues',
                  'Product info — Show details, reviews, and origin',
                  'App downloads — Link directly to app stores',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary dark:text-foreground shrink-0 mt-0.5" />
                    <span className="text-[11px] sm:text-sm">{item}</span>
                  </li>
                ))}
              </ul>

              <p className="pt-2">
                QREndlessPro lets you create all of these QR code types and 1,400+ more — completely free, right in your browser. No sign-up needed, no watermarks, and no data ever leaves your device.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 9: FINAL CTA
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
        {/* Decorative elements */}
        {!isMobile && (
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute -top-20 -left-20 w-64 h-64 rounded-full bg-white/5 blur-3xl" />
            <div className="absolute -bottom-16 -right-16 w-56 h-56 rounded-full bg-primary/5 blur-3xl" />
          </div>
        )}

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-12">
          <div className="flex flex-col items-center text-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={vpSimple}
              transition={{ duration: 0.5 }}
            >
              <Badge className="bg-white/15 text-white/90 border-white/20 gap-1.5 mb-3 sm:mb-4 backdrop-blur-sm text-[10px] sm:text-[11px] min-h-[32px]">
                <Zap className="h-3 w-3" />
                Start Creating — It&apos;s Free
              </Badge>

              <h2 className="text-xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight">
                Ready to Create Your QR Code?
              </h2>
              <p className="mt-2 sm:mt-3 text-sm sm:text-base text-white/80 max-w-lg mx-auto">
                No sign-up. No limits. No cost. Create any QR code free in your browser.
              </p>

              <div className="mt-4 sm:mt-6 flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3">
                <Button
                  size="lg"
                  onClick={handleGetStarted}
                  className="h-12 sm:h-13 px-8 text-sm sm:text-base font-semibold bg-white text-primary hover:bg-white/90 shadow-lg shadow-black/20 rounded-xl active:scale-95 transition-transform w-full sm:w-auto"
                >
                  <QrCode className="h-5 w-5 mr-2" />
                  Create QR Code Now
                </Button>
                <Button
                  size="lg"
                  onClick={() => setMode('bulk')}
                  className="h-12 sm:h-13 px-6 text-sm sm:text-base font-medium bg-transparent border-2 border-white/30 text-white hover:bg-white/15 hover:border-white/50 rounded-xl active:scale-95 transition-all w-full sm:w-auto"
                >
                  <Layers className="h-4.5 w-4.5 mr-2" />
                  Try Bulk Mode
                </Button>
              </div>

              {/* Trust line */}
              <div className="mt-4 sm:mt-6 flex flex-col items-center gap-2">
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 sm:gap-4 text-[10px] sm:text-[11px] text-white/70">
                  <span className="flex items-center gap-1 min-h-[28px]">
                    <CheckCircle2 className="h-3 w-3 text-emerald-300/70" />
                    No signup
                  </span>
                  <span className="flex items-center gap-1 min-h-[28px]">
                    <CheckCircle2 className="h-3 w-3 text-emerald-300/70" />
                    No watermarks
                  </span>
                  <span className="flex items-center gap-1 min-h-[28px]">
                    <CheckCircle2 className="h-3 w-3 text-emerald-300/70" />
                    No data collection
                  </span>
                </div>
                <p className="text-[10px] sm:text-[11px] text-white/60">
                  Need many codes at once? Try our <button onClick={() => setMode('bulk')} className="text-white/90 underline underline-offset-2 hover:text-white transition-colors">Free Bulk QR Code Maker</button>
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Premium AdSense-Approval Footer */}
      <PremiumFooter />
    </div>
  );
}

// ─── Reusable Section Header ────────────────────────────────────────────────

function SectionHeader({
  badge,
  title,
  subtitle,
}: {
  badge: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="text-center max-w-2xl mx-auto">
      <Badge
        variant="secondary"
        className="mb-2 sm:mb-3 text-[10px] sm:text-[10px] font-medium gap-1 px-2.5 py-0.5"
      >
        {badge}
      </Badge>
      <h2 className="text-lg sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
        {title}
      </h2>
      <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
        {subtitle}
      </p>
    </div>
  );
}
