'use client';

/**
 * QRExpiryChecker — 100% Browser-Based QR Code Expiry Checker
 * ─────────────────────────────────────────────────────────────────────────────
 * Upload a QR code image → decode in browser → check if static or dynamic.
 *
 * How it works:
 * 1. User uploads a QR code image (PNG, JPG, WebP, SVG, PDF)
 * 2. jsQR decodes the QR code in the browser (no server)
 * 3. Tool analyzes the decoded data:
 *    - Direct data (WiFi, vCard, text, tel:, mailto:) → STATIC (never expires)
 *    - URL from known QR services (bit.ly, qrco.de, etc.) → DYNAMIC (may expire)
 *    - Regular URL → checks if reachable
 * 4. Shows clean results: QR Type | Content | Expiry Status
 *
 * Architecture (matches Scanner / Decoder / Enhancer):
 *   - The tool renders a premium landing shell (header + upload zone + info)
 *     when there is no result yet.
 *   - When a result is available, the result panel takes over.
 *   - The result is mirrored into `useExpiryStore` so the landing page can
 *     detect the state and hide SEO content (giving the tool full viewport
 *     height) — matching the other 6 tools.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  Shield,
  AlertTriangle,
  CheckCircle,
  CheckCircle2,
  RefreshCw,
  Search,
  Lock,
  Zap,
  Eye,
  Wifi,
  FileImage,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useExpiryStore, type ExpiryResult } from '@/lib/expiry-store';
import { renderPdfFirstPage, isPdfFile, isEpsFile } from '@/lib/pdf-render';

// Dynamic QR service domains (these may expire when subscription ends)
// Checked against the URL hostname — e.g. 'bit.ly' matches 'bit.ly/abc' but
// NOT 'my-bit.ly.example.com' (prevents false positives).
const DYNAMIC_QR_DOMAINS = [
  'bit.ly', 'qrco.de', 'tinyurl.com', 't.co', 'goo.gl',
  'qr-code-generator.com', 'qrcode-monkey.com', 'scanova.io',
  'beaconstac.com', 'tecry.io', 'qr.io', 'qrcode.com',
  'flowcode.com', 'qrverse.com', 'qrfy.com', 'qr1.be',
  'cq.cc', 'qr.ae', 'tr.ee', 'po.st', 'shorturl.at',
  'cutt.ly', 'rebrand.ly', 'shorte.st', 'bc.vc',
];

// Maximum file size — 20 MB. Larger images crash mobile browsers when drawn
// to canvas (a 4000×4000 image = 64 MB in memory). PDFs can be larger (vector).
const MAX_FILE_SIZE = 20 * 1024 * 1024;
const MAX_PDF_SIZE = 50 * 1024 * 1024; // PDFs are vector, allow up to 50 MB

// App/URI scheme QR codes — always static (data stored in QR pattern)
const APP_SCHEMES = [
  'whatsapp://', 'whatsapp:', 'tg://', 'telegram:',
  'skype:', 'facetime:', 'facetime-audio:',
  'snapchat://', 'fb://', 'instagram://',
  'twitter://', 'linkedin://', 'tiktok://',
  'market://', 'intent://', 'app://',
  'otpauth:', 'otp:', 'totp:',
];

/**
 * Check if a URL's hostname matches a dynamic QR service domain.
 * Uses proper URL parsing — 'bit.ly' matches 'bit.ly/abc' and 'www.bit.ly/abc'
 * but NOT 'my-bit.ly.example.com' (prevents false positives).
 */
function isDynamicUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname.toLowerCase();
    return DYNAMIC_QR_DOMAINS.some((domain) => {
      // Match exact hostname or subdomain: 'bit.ly' or '*.bit.ly'
      return hostname === domain || hostname.endsWith('.' + domain);
    });
  } catch {
    // If URL parsing fails, fall back to substring check (less accurate)
    const lower = url.toLowerCase();
    return DYNAMIC_QR_DOMAINS.some((d) => lower.includes(d));
  }
}

export default function QRExpiryChecker() {
  const [result, setResult] = useState<ExpiryResult>({
    status: 'idle',
    decodedData: '',
    qrType: '',
    isStatic: false,
    isDynamic: false,
    urlReachable: null,
    expiryRisk: 'none',
    explanation: '',
  });
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ─── Mirror result into the store so the landing page can react ──────────
  const setStoreResult = useExpiryStore((s) => s.setResult);
  const storeReset = useExpiryStore((s) => s.reset);

  useEffect(() => {
    setStoreResult(result.status === 'idle' ? null : result);
  }, [result, setStoreResult]);

  // Detect QR type from decoded data
  const detectQRType = (data: string): { type: string; isStatic: boolean; isDynamic: boolean; explanation: string } => {
    const lower = data.toLowerCase().trim();

    if (lower.startsWith('wifi:')) {
      return { type: 'WiFi QR', isStatic: true, isDynamic: false, explanation: 'WiFi QR codes store the network name and password directly in the QR pattern. They never expire.' };
    }
    if (lower.startsWith('begin:vcard') || lower.startsWith('mecard:')) {
      return { type: 'Contact QR', isStatic: true, isDynamic: false, explanation: 'Contact QR codes store name, phone, and email directly. They never expire.' };
    }
    if (lower.startsWith('tel:')) {
      return { type: 'Phone QR', isStatic: true, isDynamic: false, explanation: 'Phone QR codes store the phone number directly. They never expire.' };
    }
    if (lower.startsWith('mailto:')) {
      return { type: 'Email QR', isStatic: true, isDynamic: false, explanation: 'Email QR codes store the email address directly. They never expire.' };
    }
    if (lower.startsWith('sms:') || lower.startsWith('smsto:')) {
      return { type: 'SMS QR', isStatic: true, isDynamic: false, explanation: 'SMS QR codes store the phone number and message directly. They never expire.' };
    }
    if (lower.startsWith('geo:')) {
      return { type: 'Location QR', isStatic: true, isDynamic: false, explanation: 'Location QR codes store coordinates directly. They never expire.' };
    }
    if (lower.startsWith('bitcoin:') || lower.startsWith('ethereum:')) {
      return { type: 'Crypto QR', isStatic: true, isDynamic: false, explanation: 'Crypto QR codes store the wallet address directly. They never expire.' };
    }
    if (lower.startsWith('begin:vevent') || lower.startsWith('begin:vcalendar')) {
      return { type: 'Event QR', isStatic: true, isDynamic: false, explanation: 'Event QR codes store event details directly. They never expire.' };
    }

    // App/URI scheme QR codes (whatsapp://, tg://, skype:, etc.) — always static
    if (APP_SCHEMES.some((scheme) => lower.startsWith(scheme))) {
      return { type: 'App QR', isStatic: true, isDynamic: false, explanation: 'App QR codes store a deep link directly in the QR pattern. They never expire, but the app must be installed to scan them.' };
    }

    // URL — check if dynamic using proper hostname parsing (no false positives)
    if (lower.startsWith('http://') || lower.startsWith('https://')) {
      if (isDynamicUrl(data)) {
        return {
          type: 'Dynamic URL QR',
          isStatic: false,
          isDynamic: true,
          explanation: 'This QR code uses a short redirect URL from a QR code service. The service controls where the QR code points. If the service shuts down or the subscription ends, this QR code will stop working.',
        };
      }

      return {
        type: 'URL QR',
        isStatic: true,
        isDynamic: false,
        explanation: 'This QR code stores a direct URL in the QR pattern. It will not expire unless the website at that URL is taken down.',
      };
    }

    // Plain text (any non-empty content that didn't match above)
    if (data.length > 0) {
      return { type: 'Text QR', isStatic: true, isDynamic: false, explanation: 'Text QR codes store information directly in the QR pattern. They never expire.' };
    }

    return { type: 'Unknown QR', isStatic: false, isDynamic: false, explanation: 'Could not determine the QR code type.' };
  };

  // Check URL reachability using no-cors fetch.
  // NOTE: no-cors returns an opaque response — we can't read the status code.
  // If the fetch resolves (even with 404/500), the server responded → reachable.
  // It only rejects on network errors (DNS failure, connection refused, timeout).
  // This is the best we can do client-side due to CORS restrictions.
  const checkUrlReachable = async (url: string): Promise<boolean | null> => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    try {
      await fetch(url, { method: 'HEAD', mode: 'no-cors', signal: controller.signal });
      clearTimeout(timeoutId);
      return true;
    } catch {
      try {
        const controller2 = new AbortController();
        const timeoutId2 = setTimeout(() => controller2.abort(), 8000);
        await fetch(url, { method: 'GET', mode: 'no-cors', signal: controller2.signal });
        clearTimeout(timeoutId2);
        return true;
      } catch {
        return false;
      }
    }
  };

  // Request ID ref — prevents race conditions when user uploads multiple
  // files rapidly. Only the latest upload's result is shown.
  const requestIdRef = useRef(0);

  // ─── Helper: set error result ─────────────────────────────────────────
  const setError = useCallback((explanation: string) => {
    setResult({
      status: 'error',
      decodedData: '',
      qrType: '',
      isStatic: false,
      isDynamic: false,
      urlReachable: null,
      expiryRisk: 'none',
      explanation,
    });
  }, []);

  // ─── Helper: decode ImageData and set result ──────────────────────────
  const decodeImageData = useCallback(async (
    imageData: ImageData,
    currentRequestId: number,
  ) => {
    const jsQR = (await import('jsqr')).default;
    const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: 'attemptBoth',
    });

    // ─── Race condition guard after async jsQR ────────────────────────
    if (currentRequestId !== requestIdRef.current) return;

    if (!decoded) {
      setError('No QR code found in this image. Make sure the image is clear, the QR code is visible, and not too small or blurry. For PDFs, ensure the QR code is on the first page.');
      return;
    }

    const decodedData = decoded.data;
    const detection = detectQRType(decodedData);

    let urlReachable: boolean | null = null;
    if (decodedData.startsWith('http://') || decodedData.startsWith('https://')) {
      if (currentRequestId !== requestIdRef.current) return;
      setResult({
        status: 'checking',
        decodedData,
        qrType: detection.type,
        isStatic: detection.isStatic,
        isDynamic: detection.isDynamic,
        urlReachable: null,
        expiryRisk: detection.isDynamic ? 'high' : 'low',
        explanation: detection.explanation,
      });

      urlReachable = await checkUrlReachable(decodedData);
    }

    // ─── Final race condition guard before setting result ─────────────
    if (currentRequestId !== requestIdRef.current) return;

    const expiryRisk = detection.isDynamic ? 'high' : detection.isStatic ? 'none' : 'medium';

    setResult({
      status: 'done',
      decodedData,
      qrType: detection.type,
      isStatic: detection.isStatic,
      isDynamic: detection.isDynamic,
      urlReachable,
      expiryRisk,
      explanation: detection.explanation,
    });
  }, [detectQRType, checkUrlReachable, setError]);

  // Process uploaded image
  const handleFile = useCallback(async (file: File) => {
    // ─── Validate file type ─────────────────────────────────────────────
    // EPS / AI — not renderable in browser (no JS PostScript interpreter)
    if (isEpsFile(file)) {
      setError('EPS and AI files cannot be decoded in the browser — they require a PostScript interpreter. Please convert your EPS/AI to PNG, SVG, or PDF first (use a free online converter or export from Illustrator), then upload the converted file.');
      return;
    }

    // PDF — render first page with pdf.js, then decode
    if (isPdfFile(file)) {
      if (file.size > MAX_PDF_SIZE) {
        setError(`PDF is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum PDF size is 50 MB.`);
        return;
      }

      const currentRequestId = ++requestIdRef.current;
      setResult({
        status: 'decoding',
        decodedData: '',
        qrType: '',
        isStatic: false,
        isDynamic: false,
        urlReachable: null,
        expiryRisk: 'none',
        explanation: '',
      });

      try {
        const pdfResult = await renderPdfFirstPage(file);
        if (currentRequestId !== requestIdRef.current) return;

        setImagePreview(pdfResult.dataUrl);
        await decodeImageData(pdfResult.imageData, currentRequestId);
      } catch (err) {
        if (currentRequestId !== requestIdRef.current) return;
        const msg = err instanceof Error ? err.message : 'Unknown error';
        setError(`Could not render the PDF: ${msg}. Make sure the PDF is not password-protected and contains a QR code on the first page.`);
      }
      return;
    }

    // Image files (PNG, JPG, WebP, SVG, GIF, BMP)
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file (PNG, JPG, WebP, SVG, or PDF). EPS and AI files are not supported in the browser.');
      return;
    }

    // ─── Validate file size ─────────────────────────────────────────────
    if (file.size > MAX_FILE_SIZE) {
      setError(`File is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum size is 20 MB for images (50 MB for PDFs). Try a smaller image or compress it first.`);
      return;
    }

    // ─── Increment request ID to prevent race conditions ────────────────
    const currentRequestId = ++requestIdRef.current;

    setResult({
      status: 'decoding',
      decodedData: '',
      qrType: '',
      isStatic: false,
      isDynamic: false,
      urlReachable: null,
      expiryRisk: 'none',
      explanation: '',
    });

    const reader = new FileReader();
    reader.onload = async (e) => {
      // ─── Race condition guard: bail if a newer upload started ──────────
      if (currentRequestId !== requestIdRef.current) return;

      const imageDataUrl = e.target?.result as string;
      setImagePreview(imageDataUrl);

      const img = new Image();
      img.onerror = () => {
        if (currentRequestId !== requestIdRef.current) return;
        setError('Could not load the image. The file may be corrupted or in an unsupported format. Try a PNG or JPG image.');
      };
      img.onload = async () => {
        // ─── Race condition guard ──────────────────────────────────────────
        if (currentRequestId !== requestIdRef.current) return;

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setError('Could not process the image (canvas not available). Try a different browser.');
          return;
        }

        canvas.width = img.width;
        canvas.height = img.height;
        // Fill with white background first — handles transparent PNGs/WebPs
        // where the QR code has no background. jsQR needs contrast (black on
        // white) to detect the QR pattern.
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        try {
          await decodeImageData(imageData, currentRequestId);
        } catch {
          if (currentRequestId !== requestIdRef.current) return;
          setError('Could not decode the QR code. Try a clearer or larger image.');
        }
      };
      img.src = imageDataUrl;
    };
    reader.onerror = () => {
      if (currentRequestId !== requestIdRef.current) return;
      setError('Could not read the file. The file may be corrupted.');
    };
    reader.readAsDataURL(file);
  }, [decodeImageData, setError]);

  const handleReset = () => {
    // Increment request ID to cancel any in-flight decoding
    requestIdRef.current++;
    setResult({
      status: 'idle',
      decodedData: '',
      qrType: '',
      isStatic: false,
      isDynamic: false,
      urlReachable: null,
      expiryRisk: 'none',
      explanation: '',
    });
    setImagePreview(null);
    storeReset();
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // ─── Drag & drop handlers ────────────────────────────────────────────────
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  };
  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  // Mask sensitive data (PII)
  const maskSensitive = (data: string): string => {
    let masked = data;
    masked = masked.replace(/(P:)([^;|]+)/gi, '$1********');
    masked = masked.replace(/(Password:\s*)([^|]+)/gi, '$1********');
    masked = masked.replace(/(tel:)(\+?\d[\d\s-]{4,})/gi, '$1********');
    masked = masked.replace(/(Phone:\s*)(\+?\d[\d\s-]{4,})/gi, '$1********');
    masked = masked.replace(/([a-zA-Z0-9._%+-]{2})([a-zA-Z0-9._%+-]*)(@)([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g, '$1***$3$4');
    return masked;
  };

  const isBusy = result.status === 'decoding' || result.status === 'checking';
  const isDone = result.status === 'done';

  return (
    <div className="w-full h-full overflow-y-auto">
      {/* ─── Empty State — Premium Landing (matches Decoder/Scanner shell) ─── */}
      {!isDone && (
        <div className="mx-auto w-full max-w-lg px-4 sm:px-6 pt-4 sm:pt-6 pb-4">
          {/* Header */}
          <div className="text-center mb-4">
            <div className="inline-flex items-center gap-1.5 mb-2">
              <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-md shadow-primary/20">
                <Search className="h-3.5 w-3.5 text-white" />
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-foreground tracking-tight">
                QR Code Expiry Checker
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
              Upload any QR code image and instantly see if it is static (never expires) or dynamic (may expire).
            </p>
            <div className="flex items-center justify-center gap-2 mt-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 dark:bg-primary/20 text-[10px] font-medium text-primary border border-primary/20 dark:border-primary/30">
                <Shield className="h-2.5 w-2.5" />100% Secure
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 dark:bg-primary/20 text-[10px] font-medium text-primary border border-primary/20 dark:border-primary/30">
                <Zap className="h-2.5 w-2.5" />Instant
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 dark:bg-primary/20 text-[10px] font-medium text-primary border border-primary/20 dark:border-primary/30">
                <Wifi className="h-2.5 w-2.5" />10+ Types
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 dark:bg-primary/20 text-[10px] font-medium text-primary border border-primary/20 dark:border-primary/30">
                <Lock className="h-2.5 w-2.5" />Zero Uploads
              </span>
            </div>
          </div>

          {/* Upload Zone — aspect-[7/4] container matching Scanner/Decoder */}
          <div className="rounded-2xl overflow-hidden relative aspect-[7/4] shadow-lg shadow-black/5 dark:shadow-black/10 bg-card border-0">
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => !isBusy && fileInputRef.current?.click()}
              className={`
                absolute inset-0 flex flex-col items-center justify-center gap-2
                cursor-pointer transition-all duration-300 p-3 sm:p-5
                border-2 border-dashed
                ${isBusy ? 'pointer-events-none cursor-wait border-primary/30 bg-primary/5' : ''}
                ${dragActive
                  ? 'border-primary bg-primary/5 dark:bg-primary/10'
                  : 'border-muted-foreground/25 bg-muted/20 hover:border-primary/60 hover:bg-primary/5 dark:bg-muted/10 dark:hover:border-primary/40 dark:hover:bg-primary/5'
                }
              `}
              role="button"
              tabIndex={0}
              aria-label="Upload QR code image"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
            >
              {isBusy ? (
                <div className="flex flex-col items-center gap-3 relative z-10">
                  <div className="h-9 w-9 rounded-lg border-[2px] border-muted-foreground/15 border-t-primary animate-spin" />
                  <div className="text-center">
                    <p className="text-xs font-bold text-foreground">
                      {result.status === 'decoding' ? 'Decoding...' : 'Checking URL...'}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {result.status === 'decoding' ? 'Reading QR data' : 'Testing reachability'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1.5 relative z-10">
                  {/* Folder + Upload Arrow Icon (matches Scanner) */}
                  <motion.div
                    animate={dragActive ? { y: [0, -3, 0], scale: 1.05 } : { y: 0, scale: 1 }}
                    transition={dragActive ? { duration: 0.6, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
                    className="relative"
                  >
                    <div className={`h-8 w-10 sm:h-9 sm:w-11 rounded-md flex items-center justify-center transition-all duration-200 ${
                      dragActive
                        ? 'bg-primary shadow-lg shadow-primary/30'
                        : 'bg-primary/10 dark:bg-primary/20 border border-primary/20 dark:border-primary/30'
                    }`}>
                      <svg width="18" height="14" viewBox="0 0 28 24" fill="none" className="sm:w-5 sm:h-4">
                        <path d="M2 4C2 2.89543 2.89543 2 4 2H10L12 5H24C25.1046 5 26 5.89543 26 7V20C26 21.1046 25.1046 22 24 22H4C2.89543 22 2 21.1046 2 20V4Z" className={dragActive ? 'fill-primary' : 'fill-primary/60 dark:fill-primary/70'} />
                        <path d="M2 8H26V20C26 21.1046 25.1046 22 24 22H4C2.89543 22 2 21.1046 2 20V8Z" className={dragActive ? 'fill-primary/80' : 'fill-primary/30 dark:fill-primary/50'} />
                      </svg>
                    </div>
                    <div className={`absolute -top-1 -right-1 h-4 w-4 sm:h-[18px] sm:w-[18px] rounded-full flex items-center justify-center shadow-sm transition-colors duration-200 ${
                      dragActive ? 'bg-primary shadow-primary/40' : 'bg-primary shadow-primary/20'
                    }`}>
                      <Upload className="h-2 w-2 sm:h-2.5 sm:w-2.5 text-primary-foreground" />
                    </div>
                  </motion.div>

                  <div className="text-center">
                    <p className="text-xs sm:text-sm font-bold text-foreground leading-snug">
                      {dragActive ? 'Drop QR image here' : 'Drop QR image here, or browse'}
                    </p>
                    <div className="flex items-center justify-center gap-1 mt-1 text-[10px] sm:text-[11px] text-muted-foreground">
                      <span>or paste</span>
                      <kbd aria-hidden="true" className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] sm:text-[9px] font-mono font-medium text-foreground shadow-sm">
                        Ctrl
                      </kbd>
                      <span className="text-muted-foreground/60">/</span>
                      <kbd aria-hidden="true" className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] sm:text-[9px] font-mono font-medium text-foreground shadow-sm">
                        ⌘
                      </kbd>
                      <span className="text-muted-foreground/60">+</span>
                      <kbd aria-hidden="true" className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] sm:text-[9px] font-mono font-medium text-foreground shadow-sm">
                        V
                      </kbd>
                    </div>
                    <p className="text-[8px] sm:text-[9px] text-muted-foreground/70 mt-1">
                      PNG · JPG · WebP · SVG · PDF — Screenshots, photos & print files
                    </p>
                  </div>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif,image/bmp,application/pdf"
                className="hidden"
                aria-hidden="true"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                }}
              />
            </div>
          </div>

          {/* Supported QR Types — 2-column grid (matches Decoder pattern) */}
          <div className="grid grid-cols-2 gap-2 mt-3">
            <div className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/15 dark:border-emerald-500/20">
              <div className="h-10 w-10 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/20 flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider">Static Codes</span>
              <span className="text-[9px] text-emerald-600/70 dark:text-emerald-400/70 text-center leading-tight">WiFi · vCard · URL · SMS · Geo</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/15 dark:border-amber-500/20">
              <div className="h-10 w-10 rounded-lg bg-amber-500/10 dark:bg-amber-500/20 flex items-center justify-center">
                <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 uppercase tracking-wider">Dynamic Codes</span>
              <span className="text-[9px] text-amber-600/70 dark:text-amber-400/70 text-center leading-tight">bit.ly · qrco.de · short links</span>
            </div>
          </div>

          {/* Info Box */}
          <div className="mt-3 p-2.5 sm:p-3 rounded-lg bg-primary/5 dark:bg-primary/10 border border-primary/15 dark:border-primary/20">
            <div className="flex items-start gap-2">
              <Lock className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
              <p className="text-[10px] sm:text-[11px] text-primary/80 dark:text-primary/70 leading-relaxed">
                Your QR code is decoded <strong>entirely in your browser</strong> using jsQR. No image data is ever uploaded to a server. Sensitive info (phone, email, passwords) is automatically masked in the results.
              </p>
            </div>
          </div>

          {/* Error overlay (shown inside the empty-state shell if decoding fails) */}
          <AnimatePresence>
            {result.status === 'error' && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="mt-3 rounded-xl border border-red-200 dark:border-red-800/30 bg-red-50 dark:bg-red-950/20 p-4"
                role="alert"
                aria-live="assertive"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-red-600 dark:text-red-400">Could not check QR code</p>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{result.explanation}</p>
                    <Button onClick={handleReset} variant="outline" size="sm" className="mt-3 h-8 text-xs">
                      <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                      Try Again
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* ─── Done State — Result Panel ─────────────────────────────────────── */}
      <AnimatePresence mode="wait">
        {isDone && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="mx-auto w-full max-w-2xl px-4 sm:px-6 pt-4 sm:pt-6 pb-4"
          >
            {/* Status Card */}
            <div className={`rounded-2xl border p-4 sm:p-6 ${
              result.isStatic
                ? 'border-emerald-200 dark:border-emerald-800/30 bg-emerald-50 dark:bg-emerald-950/20'
                : result.isDynamic
                ? 'border-amber-200 dark:border-amber-800/30 bg-amber-50 dark:bg-amber-950/20'
                : 'border-border/40 bg-muted/30'
            }`}>
              <div className="flex items-start gap-3">
                {result.isStatic ? (
                  <CheckCircle className="h-6 w-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                ) : result.isDynamic ? (
                  <AlertTriangle className="h-6 w-6 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                ) : (
                  <Shield className="h-6 w-6 text-muted-foreground shrink-0 mt-0.5" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm sm:text-base font-bold text-foreground">
                    {result.isStatic ? 'Static QR Code — Will Not Expire' : result.isDynamic ? 'Dynamic QR Code — May Expire' : 'Unknown QR Type'}
                  </p>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">{result.explanation}</p>

                  {result.urlReachable !== null && (
                    <div className="mt-3 flex items-center gap-2">
                      {result.urlReachable ? (
                        <>
                          <CheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">URL is currently reachable</span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="h-4 w-4 text-red-500" />
                          <span className="text-xs text-red-500 font-medium">URL is not reachable — this QR code may have expired</span>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Two-column: image preview + details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
              {imagePreview && (
                <div className="rounded-xl border border-border/40 bg-card p-4 flex items-center justify-center">
                  <img src={imagePreview} alt="Uploaded QR code" className="max-w-[180px] mx-auto rounded-lg" />
                </div>
              )}
              <div className={`rounded-xl border border-border/40 bg-card p-4 sm:p-6 space-y-3 ${imagePreview ? '' : 'sm:col-span-2'}`}>
                <div className="flex items-center gap-2 mb-1">
                  <FileImage className="h-4 w-4 text-muted-foreground" />
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">QR Code Details</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-wider mb-1">QR Type</p>
                    <p className="text-sm text-foreground font-medium">{result.qrType}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-wider mb-1">Expiry Risk</p>
                    <p className={`text-sm font-medium ${
                      result.expiryRisk === 'none' || result.expiryRisk === 'low'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : result.expiryRisk === 'medium'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}>
                      {result.expiryRisk === 'none' ? 'No risk (static)' :
                       result.expiryRisk === 'low' ? 'Low risk' :
                       result.expiryRisk === 'medium' ? 'Medium risk' :
                       'High risk (dynamic)'}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-wider mb-1">Decoded Content</p>
                  <div className="rounded-lg bg-muted/50 border border-border/30 p-3 max-h-32 overflow-y-auto">
                    <pre className="text-xs text-foreground whitespace-pre-wrap break-all font-mono">
                      {maskSensitive(result.decodedData)}
                    </pre>
                  </div>
                  <p className="text-[10px] text-muted-foreground/60 mt-1 flex items-center gap-1">
                    <Eye className="h-3 w-3" />
                    Sensitive data (phone, email, passwords) is masked for privacy.
                  </p>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 mt-4">
              <Button onClick={handleReset} variant="outline" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Check Another QR Code
              </Button>
            </div>

            {/* Privacy footer */}
            <div className="mt-4 flex items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium bg-primary/5 dark:bg-primary/10 text-primary border border-primary/20 dark:border-primary/30">
                <Shield className="h-3.5 w-3.5" />
                100% Browser-Based · Zero Server Processing · Zero Tracking
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
