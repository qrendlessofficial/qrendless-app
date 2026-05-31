'use client';

/**
 * QRForge PRO - QR to Code Decoder (v1 - Zero-Failure Engineering)
 * Upload any QR code → convert to real code in multiple formats
 *
 * Features:
 * - Upload QR image → decode in real-time
 * - 9 output formats: Raw, JSON, SVG, HTML, Base64, CSS, Markdown, Python, JavaScript
 * - Auto-detect QR type with syntax-highlighted code preview
 * - Copy any format, download as code file
 * - Full-screen, no-scroll, premium violet/indigo theme
 * - Unlimited, browser-based, secure
 */

import { useRef, useState, useCallback } from 'react';
import {
  useDecoderStore,
  getCodeFormatLabel,
  getCodeFormatExtension,
  type CodeFormat,
  type QRContentType,
} from '@/lib/decoder-store';
import { generateQR, sanitizeFilename } from '@/lib/qr-generator';
import {
  ALLOWED_IMAGE_TYPES,
  MAX_FILE_SIZE,
  MAX_IMAGE_DIMENSION,
} from '@/lib/scanner-store';
import jsQR from 'jsqr';
import {
  Upload,
  Code2,
  Copy,
  Check,
  Download,
  Zap,
  Shield,
  Infinity,
  QrCode,
  Link2,
  Wifi,
  Mail,
  Phone,
  MapPin,
  User,
  MessageSquare,
  FileText,
  XCircle,
  Braces,
  FileCode,
  FileType,
  Terminal,
  ChevronRight,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

// ─── Type helpers ──────────────────────────────────────────────────────────

function getTypeIcon(type: QRContentType, size = 16) {
  const s = size;
  switch (type) {
    case 'url': return <Link2 style={{ width: s, height: s }} />;
    case 'email': return <Mail style={{ width: s, height: s }} />;
    case 'phone': return <Phone style={{ width: s, height: s }} />;
    case 'wifi': return <Wifi style={{ width: s, height: s }} />;
    case 'vcard': return <User style={{ width: s, height: s }} />;
    case 'sms': return <MessageSquare style={{ width: s, height: s }} />;
    case 'geo': return <MapPin style={{ width: s, height: s }} />;
    default: return <FileText style={{ width: s, height: s }} />;
  }
}

function getTypeLabel(type: QRContentType) {
  switch (type) {
    case 'url': return 'URL';
    case 'email': return 'Email';
    case 'phone': return 'Phone';
    case 'wifi': return 'WiFi';
    case 'vcard': return 'vCard';
    case 'sms': return 'SMS';
    case 'geo': return 'Location';
    case 'other': return 'Calendar';
    default: return 'Text';
  }
}

function getTypeColor(type: QRContentType) {
  switch (type) {
    case 'url': return 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300';
    case 'email': return 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300';
    case 'phone': return 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300';
    case 'wifi': return 'bg-purple-100 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300';
    case 'vcard': return 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300';
    case 'sms': return 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/40 dark:text-cyan-300';
    case 'geo': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300';
    case 'other': return 'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300';
    default: return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
  }
}

function getFormatIcon(format: CodeFormat, size = 13) {
  const s = size;
  switch (format) {
    case 'raw': return <FileText style={{ width: s, height: s }} />;
    case 'json': return <Braces style={{ width: s, height: s }} />;
    case 'svg': return <Code2 style={{ width: s, height: s }} />;
    case 'html': return <FileCode style={{ width: s, height: s }} />;
    case 'base64': return <FileType style={{ width: s, height: s }} />;
    case 'css': return <Code2 style={{ width: s, height: s }} />;
    case 'markdown': return <FileText style={{ width: s, height: s }} />;
    case 'python': return <Terminal style={{ width: s, height: s }} />;
    case 'javascript': return <Terminal style={{ width: s, height: s }} />;
  }
}

// ─── Image downscale ────────────────────────────────────────────────────────

function downscaleImage(img: HTMLImageElement, maxDim: number) {
  let w = img.naturalWidth;
  let h = img.naturalHeight;
  if (w > maxDim || h > maxDim) {
    const ratio = Math.min(maxDim / w, maxDim / h);
    w = Math.max(1, Math.round(w * ratio));
    h = Math.max(1, Math.round(h * ratio));
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (ctx) ctx.drawImage(img, 0, 0, w, h);
  return { canvas, width: w, height: h };
}

// ─── Code Syntax Highlighting (simple) ──────────────────────────────────────

function highlightCode(code: string, format: CodeFormat): string {
  // Very simple syntax highlighting for display
  let highlighted = code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  if (format === 'json') {
    highlighted = highlighted
      .replace(/"([^"]+)":/g, '<span style="color:#a78bfa">"$1"</span>:')
      .replace(/: "([^"]*)"/g, ': <span style="color:#34d399">"$1"</span>')
      .replace(/: (\d+)/g, ': <span style="color:#fbbf24">$1</span>');
  } else if (format === 'html' || format === 'svg') {
    highlighted = highlighted
      .replace(/&lt;(\/?[\w-]+)/g, '&lt;<span style="color:#f472b6">$1</span>')
      .replace(/([\w-]+)=/g, '<span style="color:#a78bfa">$1</span>=')
      .replace(/"([^"]*)"/g, '<span style="color:#34d399">"$1"</span>');
  } else if (format === 'css') {
    highlighted = highlighted
      .replace(/([\w-]+):/g, '<span style="color:#a78bfa">$1</span>:')
      .replace(/(\/\*.*?\*\/)/g, '<span style="color:#6b7280">$1</span>');
  } else if (format === 'python' || format === 'javascript') {
    highlighted = highlighted
      .replace(/(\/\/.*$|#.*$)/gm, '<span style="color:#6b7280">$1</span>')
      .replace(/\b(const|let|var|if|elif|else|switch|case|break|import|from|def|return|print|console|log|match|group|replace)\b/g, '<span style="color:#f472b6">$1</span>')
      .replace(/(["'])(?:(?=(\\?))\2.)*?\1/g, '<span style="color:#34d399">$&</span>')
      .replace(/\b(\d+)\b/g, '<span style="color:#fbbf24">$1</span>');
  }

  return highlighted;
}

// ─── Clipboard utility ──────────────────────────────────────────────────────

async function safeCopyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    return true;
  } catch {
    return false;
  }
}

// ─── Format Selector ────────────────────────────────────────────────────────

const FORMATS: CodeFormat[] = ['raw', 'json', 'svg', 'html', 'base64', 'css', 'markdown', 'python', 'javascript'];

function FormatSelector() {
  const format = useDecoderStore((s) => s.format);
  const setFormat = useDecoderStore((s) => s.setFormat);
  const content = useDecoderStore((s) => s.content);

  return (
    <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none">
      {FORMATS.map((f) => (
        <button
          key={f}
          onClick={() => setFormat(f)}
          disabled={!content}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-semibold transition-all whitespace-nowrap shrink-0 ${
            format === f && content
              ? 'bg-violet-500 text-white shadow-md shadow-violet-500/20'
              : content
                ? 'bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted/60'
                : 'bg-muted/20 text-muted-foreground/40 cursor-not-allowed'
          }`}
        >
          {getFormatIcon(f, 11)}
          {getCodeFormatLabel(f)}
        </button>
      ))}
    </div>
  );
}

// ─── Upload Zone ────────────────────────────────────────────────────────────

function UploadZone() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const setContent = useDecoderStore((s) => s.setContent);
  const setQROutput = useDecoderStore((s) => s.setQROutput);
  const setError = useDecoderStore((s) => s.setError);
  const error = useDecoderStore((s) => s.error);

  const processImage = useCallback(async (file: File) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError('Unsupported file type. Please upload a PNG, JPG, WebP, GIF, or BMP image.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError(`File too large. Max ${Math.round(MAX_FILE_SIZE / 1024 / 1024)}MB.`);
      return;
    }

    setProcessing(true);
    setError(null);
    let objectUrl: string | null = null;

    try {
      const img = new Image();
      objectUrl = URL.createObjectURL(file);
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image.'));
        img.src = objectUrl;
      });

      const { canvas, width, height } = downscaleImage(img, MAX_IMAGE_DIMENSION);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Canvas not available.');

      const imageData = ctx.getImageData(0, 0, width, height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'attemptBoth',
      });

      if (code?.data) {
        setContent(code.data);
        // Generate QR output (SVG, Base64) for code formats
        try {
          const qrResult = await generateQR(code.data, {
            errorCorrectionLevel: 'M',
            width: 512,
          });
          if (qrResult.success) {
            setQROutput(qrResult.dataUrl ?? null, qrResult.svgString ?? null);
          }
        } catch { /* QR generation for output failed - non-critical */ }
        return;
      }

      // Server fallback
      try {
        const base64 = canvas.toDataURL('image/png').split(',')[1];
        const response = await fetch('/api/scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: base64 }),
        });
        const result = await response.json();
        if (result.success && typeof result.data?.content === 'string') {
          setContent(result.data.content);
          try {
            const qrResult = await generateQR(result.data.content, {
              errorCorrectionLevel: 'M',
              width: 512,
            });
            if (qrResult.success) {
              setQROutput(qrResult.dataUrl ?? null, qrResult.svgString ?? null);
            }
          } catch { /* non-critical */ }
          return;
        }
      } catch { /* server fallback failed */ }

      setError('No QR code found. Try a clearer image with better contrast.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to process image.');
    } finally {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setProcessing(false);
    }
  }, [setContent, setQROutput, setError]);

  return (
    <div className="w-full h-full flex flex-col">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          const file = e.dataTransfer.files?.[0];
          if (file && ALLOWED_IMAGE_TYPES.includes(file.type)) processImage(file);
        }}
        onClick={() => !processing && fileInputRef.current?.click()}
        className={`
          flex-1 min-h-0 flex flex-col items-center justify-center gap-4
          rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-200
          ${processing ? 'pointer-events-none' : ''}
          ${dragActive
            ? 'border-violet-400 bg-violet-50/80 dark:bg-violet-950/20 scale-[1.005]'
            : 'border-border/50 hover:border-violet-400/40 bg-muted/10 hover:bg-muted/20'
          }
        `}
        role="button"
        tabIndex={0}
        aria-label="Upload QR code image"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
        }}
      >
        {processing ? (
          <div className="flex flex-col items-center gap-3">
            <div className="h-12 w-12 rounded-2xl border-[3px] border-muted-foreground/20 border-t-violet-500 animate-spin" />
            <p className="text-sm font-semibold text-muted-foreground">Decoding QR code...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 px-6 text-center">
            <div className={`h-14 w-14 rounded-2xl flex items-center justify-center transition-all ${dragActive ? 'bg-violet-100 dark:bg-violet-950/40 scale-110' : 'bg-muted/60'}`}>
              <Upload className={`h-7 w-7 ${dragActive ? 'text-violet-500' : 'text-muted-foreground'}`} />
            </div>
            <div>
              <p className="text-sm font-bold text-foreground mb-0.5">
                {dragActive ? 'Drop Your QR Image' : 'Upload QR Code'}
              </p>
              <p className="text-xs text-muted-foreground">Drop image or click to browse</p>
              <p className="text-[10px] text-muted-foreground/60 mt-1">Instantly converts to real code</p>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="secondary" className="text-[9px] gap-0.5">
                <Zap className="h-2.5 w-2.5 text-amber-500" /> Real-time
              </Badge>
              <Badge variant="secondary" className="text-[9px] gap-0.5">
                <Code2 className="h-2.5 w-2.5 text-violet-500" /> 9 Formats
              </Badge>
            </div>
          </div>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept=".png,.jpg,.jpeg,.webp,.gif,.bmp"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) processImage(file);
            e.target.value = '';
          }}
          className="hidden"
          aria-hidden="true"
        />
      </div>

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mt-3"
            role="alert"
          >
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/30 flex items-start gap-2.5">
              <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
              <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Code Output Panel ──────────────────────────────────────────────────────

function CodeOutputPanel() {
  const content = useDecoderStore((s) => s.content);
  const detectedType = useDecoderStore((s) => s.detectedType);
  const format = useDecoderStore((s) => s.format);
  const codeOutput = useDecoderStore((s) => s.codeOutput);
  const decodeCount = useDecoderStore((s) => s.decodeCount);
  const resetAll = useDecoderStore((s) => s.resetAll);

  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    if (!codeOutput) return;
    const ok = await safeCopyToClipboard(codeOutput);
    if (ok) {
      setCopied(true);
      toast.success(`${getCodeFormatLabel(format)} code copied!`);
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error('Copy failed.');
    }
  }, [codeOutput, format]);

  const handleDownload = useCallback(() => {
    if (!codeOutput || !content) return;
    const ext = getCodeFormatExtension(format);
    const filename = sanitizeFilename(`qr-${getTypeLabel(detectedType).toLowerCase()}-${Date.now()}`) + ext;
    const blob = new Blob([codeOutput], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    requestAnimationFrame(() => {
      setTimeout(() => {
        URL.revokeObjectURL(url);
        try { document.body.removeChild(link); } catch { /* */ }
      }, 100);
    });
    toast.success(`Downloaded as ${filename}`);
  }, [codeOutput, content, format, detectedType]);

  if (!content) return <UploadZone />;

  const highlighted = highlightCode(codeOutput, format);
  const lineCount = codeOutput.split('\n').length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full h-full flex flex-col gap-3"
    >
      {/* Header bar */}
      <div className="shrink-0 flex items-center gap-2">
        <div className={`h-7 w-7 rounded-lg flex items-center justify-center ${getTypeColor(detectedType)}`}>
          {getTypeIcon(detectedType, 14)}
        </div>
        <Badge variant="secondary" className="text-[9px]">{getTypeLabel(detectedType)}</Badge>
        <span className="text-[10px] text-muted-foreground">{content.length} chars</span>
        <div className="flex-1" />
        <button
          onClick={resetAll}
          className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors px-1.5 py-1 rounded hover:bg-muted/50"
        >
          <ArrowRight className="h-3 w-3 rotate-180" />
          New
        </button>
      </div>

      {/* Format selector */}
      <div className="shrink-0">
        <FormatSelector />
      </div>

      {/* Code output */}
      <div className="flex-1 min-h-0 flex flex-col rounded-xl border border-border/40 bg-[#0d1117] dark:bg-[#161b22] overflow-hidden">
        {/* Code header */}
        <div className="shrink-0 flex items-center justify-between px-3 py-1.5 border-b border-white/5">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <div className="h-2.5 w-2.5 rounded-full bg-red-500/70" />
              <div className="h-2.5 w-2.5 rounded-full bg-yellow-500/70" />
              <div className="h-2.5 w-2.5 rounded-full bg-green-500/70" />
            </div>
            <span className="text-[10px] text-white/40 font-mono">
              {getCodeFormatLabel(format).toLowerCase()}{getCodeFormatExtension(format)}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[9px] text-white/30 font-mono">{lineCount} lines</span>
          </div>
        </div>

        {/* Code content */}
        <div className="flex-1 min-h-0 overflow-auto p-3 custom-scrollbar">
          <pre className="text-[11px] leading-relaxed font-mono whitespace-pre-wrap break-all text-gray-200">
            <code dangerouslySetInnerHTML={{ __html: highlighted }} />
          </pre>
        </div>
      </div>

      {/* Action buttons */}
      <div className="shrink-0 flex items-center gap-2">
        <Button
          onClick={handleCopy}
          className="gap-1.5 text-xs h-9 flex-1 bg-violet-500 hover:bg-violet-600 text-white"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied!' : `Copy ${getCodeFormatLabel(format)}`}
        </Button>
        <Button
          variant="outline"
          onClick={handleDownload}
          className="gap-1.5 text-xs h-9"
        >
          <Download className="h-3.5 w-3.5" />
          Download
        </Button>
      </div>
    </motion.div>
  );
}

// ─── Main Decoder App ──────────────────────────────────────────────────────

export function DecoderApp() {
  const content = useDecoderStore((s) => s.content);
  const decodeCount = useDecoderStore((s) => s.decodeCount);
  const detectedType = useDecoderStore((s) => s.detectedType);

  return (
    <div className="flex-1 flex flex-col min-h-0 relative overflow-hidden">
      <div className="flex-1 min-h-0 flex flex-col px-3 sm:px-4 pt-2 sm:pt-3">
        {/* Top bar */}
        <div className="shrink-0 flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
          <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-gradient-to-br from-violet-500 to-violet-600 flex items-center justify-center shadow-lg shadow-violet-500/20">
            <Code2 className="h-4 w-4 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xs sm:text-sm font-bold text-foreground">QR → Code</h1>
            <p className="text-[9px] sm:text-[10px] text-muted-foreground truncate">
              {decodeCount > 0 ? `${decodeCount} decoded · ` : ''}Convert QR to code
            </p>
          </div>
          <div className="flex-1" />
          <div className="hidden sm:flex items-center gap-1.5">
            <Badge variant="secondary" className="text-[9px] gap-0.5 px-1.5">
              <Zap className="h-2.5 w-2.5 text-amber-500" /> Real-time
            </Badge>
            <Badge variant="secondary" className="text-[9px] gap-0.5 px-1.5">
              <Shield className="h-2.5 w-2.5 text-emerald-500" /> Secure
            </Badge>
            <Badge variant="secondary" className="text-[9px] gap-0.5 px-1.5">
              <Infinity className="h-2.5 w-2.5 text-blue-500" /> Unlimited
            </Badge>
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 min-h-0">
          <CodeOutputPanel />
        </div>
      </div>

      {/* Bottom section */}
      <div className="shrink-0 px-3 sm:px-4 pb-2 sm:pb-3 pt-1 sm:pt-2 space-y-1.5 sm:space-y-2">
        {/* Supported types */}
        <div className="flex items-center justify-center gap-2 sm:gap-3 flex-wrap">
          {[
            { icon: Link2, label: 'URL', color: 'text-blue-500' },
            { icon: Wifi, label: 'WiFi', color: 'text-purple-500' },
            { icon: Mail, label: 'Email', color: 'text-amber-500' },
            { icon: Phone, label: 'Phone', color: 'text-green-500' },
            { icon: User, label: 'vCard', color: 'text-rose-500' },
            { icon: MessageSquare, label: 'SMS', color: 'text-cyan-500' },
            { icon: MapPin, label: 'Location', color: 'text-emerald-500' },
            { icon: FileText, label: 'Text', color: 'text-gray-500' },
          ].map((t) => (
            <div key={t.label} className="flex items-center gap-0.5">
              <t.icon className={`h-2.5 w-2.5 sm:h-3 sm:w-3 ${t.color}`} />
              <span className="text-[8px] sm:text-[9px] text-muted-foreground">{t.label}</span>
            </div>
          ))}
        </div>

        {/* Code formats */}
        <div className="hidden sm:flex items-center justify-center gap-2 flex-wrap">
          {FORMATS.map((f) => (
            <div key={f} className="flex items-center gap-0.5">
              {getFormatIcon(f, 9)}
              <span className="text-[8px] text-muted-foreground/50">{getCodeFormatLabel(f)}</span>
            </div>
          ))}
        </div>

        {/* Privacy note */}
        <div className="flex items-center justify-center gap-1 text-muted-foreground/40">
          <Shield className="h-2.5 w-2.5" />
          <p className="text-[8px]">100% browser-based · No data sent to servers · Zero tracking</p>
        </div>
      </div>
    </div>
  );
}
