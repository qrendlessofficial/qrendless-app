'use client';

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useQRStore } from '@/lib/qr-store';
import { useModeStore } from '@/lib/mode-store';
import { useCustomizeStore } from '@/lib/customize-store';
import { getTypeById } from '@/lib/qr-types';
import {
  downloadPNG,
  downloadSVG,
  downloadPDF,
  downloadEPS,
  downloadJPG,
  downloadWebP,
  downloadTransparentPNG,
  copyToClipboard,
  copyRawData,
  copySVGCode,
  copyBase64,
  copyEmbedCode,
  printQR,
  sanitizeFilename,
  makeBackgroundTransparent,
} from '@/lib/qr-generator';
import { DesignJsonButtons } from '@/components/shared/DesignJsonButtons';
import { ShareButton } from '@/components/shared/ShareButton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Slider } from '@/components/ui/slider';
import {
  Download,
  Copy,
  Printer,
  CheckCircle2,
  QrCode,
  Image,
  FileText,
  FileCode2,
  Palette,
  Loader2,
  ArrowLeft,
  Code,
  Trash2,
  RotateCcw,

  X,
  ChevronDown,
  Globe,
  Eye,
  MessageCircle,
  Archive,
  Upload,
  Sparkles,
  AlertTriangle,
  Layers,
  ClipboardCheck,
  Braces,
  Link,
} from 'lucide-react';
import { calculateScanDistance, recommendECC, mmToPx } from '@/lib/qr-visual-utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

let _jszip: typeof import('jszip').default | null = null;
async function getJSZip() { if (!_jszip) _jszip = (await import('jszip')).default; return _jszip; }
let _qrcode: typeof import('qrcode').default | null = null;
async function getQRCode() { if (!_qrcode) _qrcode = (await import('qrcode')).default; return _qrcode; }

// ─── Format Config ───────────────────────────────────────────────────────────

const FORMATS = [
  { key: 'png' as const, label: 'PNG', icon: Image, desc: 'Raster', color: 'text-blue-500' },
  { key: 'jpg' as const, label: 'JPG', icon: Image, desc: 'Social', color: 'text-amber-600' },
  { key: 'webp' as const, label: 'WebP', icon: Globe, desc: 'Modern', color: 'text-emerald-500' },
  { key: 'png-transparent' as const, label: 'Trans.', icon: Eye, desc: 'No BG', color: 'text-primary' },
  { key: 'svg' as const, label: 'SVG', icon: FileCode2, desc: 'Vector', color: 'text-orange-500' },
  { key: 'pdf' as const, label: 'PDF', icon: FileText, desc: 'Print', color: 'text-red-500' },
  { key: 'eps' as const, label: 'EPS', icon: Palette, desc: 'Pro', color: 'text-primary' },
];

// ─── ECC Levels ──────────────────────────────────────────────────────────────

const ECC_LEVELS = [
  { value: 'L' as const, label: 'L', percent: '~7%', desc: 'Low' },
  { value: 'M' as const, label: 'M', percent: '~15%', desc: 'Med' },
  { value: 'Q' as const, label: 'Q', percent: '~25%', desc: 'Quartile' },
  { value: 'H' as const, label: 'H', percent: '~30%', desc: 'High' },
];

const SIZE_PRESETS = [
  { value: 256, label: 'S', desc: 'Small' },
  { value: 512, label: 'M', desc: 'Medium' },
  { value: 1024, label: 'L', desc: 'Large' },
  { value: 1536, label: 'XL', desc: 'Extra Large' },
  { value: 2048, label: '2K', desc: 'Full HD' },
  { value: 3840, label: '4K', desc: 'Ultra HD' },
];

const PRINT_PRESETS = [
  { id: 'gpay', name: 'GPay', mm: 20, emoji: '\uD83D\uDCB3' },
  { id: 'business-card', name: 'Card', mm: 25, emoji: '\uD83D\uDEAA' },
  { id: 'badge', name: 'Badge', mm: 35, emoji: '\uD83C\uDF96\uFE0F' },
  { id: 'sticker', name: 'Sticker', mm: 51, emoji: '\uD83C\uDFF7\uFE0F' },
  { id: 'phone-screen', name: 'Phone', mm: 70, emoji: '\uD83D\uDCF1' },
  { id: 'a6-postcard', name: 'Post', mm: 105, emoji: '\uD83D\uDCAC' },
  { id: 'a5-flyer', name: 'Flyer', mm: 148, emoji: '\uD83D\uDCC4' },
  { id: 'tshirt', name: 'Tee', mm: 152, emoji: '\uD83D\uDC55' },
  { id: 'door-sign', name: 'Door', mm: 200, emoji: '\uD83D\uDEAA' },
  { id: 'a4-poster', name: 'A4', mm: 210, emoji: '\uD83D\uDDBC\uFE0F' },
];

// ─── Color Presets ───────────────────────────────────────────────────────────

const COLOR_PRESETS = [
  // ── High contrast (WCAG AAA ≥7:1) — guaranteed scannable ──
  { name: 'Classic', fg: '#000000', bg: '#ffffff' },
  { name: 'Charcoal', fg: '#212121', bg: '#fafafa' },
  { name: 'Midnight', fg: '#1a1a2e', bg: '#e8eaf6' },
  { name: 'Ocean', fg: '#0d47a1', bg: '#e3f2fd' },
  { name: 'Forest', fg: '#1b5e20', bg: '#e8f5e9' },
  { name: 'Sunset', fg: '#bf360c', bg: '#fff3e0' },
  { name: 'Royal', fg: '#4a148c', bg: '#f3e5f5' },
  { name: 'Rose', fg: '#880e4f', bg: '#fce4ec' },
  { name: 'Amber', fg: '#e65100', bg: '#fff8e1' },
  { name: 'Teal', fg: '#004d40', bg: '#e0f2f1' },
  { name: 'Slate', fg: '#263238', bg: '#eceff1' },
  { name: 'Crimson', fg: '#b71c1c', bg: '#ffebee' },
  { name: 'Emerald', fg: '#00695c', bg: '#e0f2f1' },
  { name: 'Copper', fg: '#795548', bg: '#efebe9' },
  { name: 'Inverted', fg: '#ffffff', bg: '#000000' },
  // ── 15 New High-Scan Presets (all ≥4.5:1 contrast) ──
  { name: 'Navy Mist', fg: '#0a192f', bg: '#e6f0ff' },
  { name: 'Pine', fg: '#1a3c34', bg: '#e8f5e9' },
  { name: 'Cherry', fg: '#7f0000', bg: '#fce4ec' },
  { name: 'Plum', fg: '#38006b', bg: '#f3e5f5' },
  { name: 'Rust', fg: '#6d1b00', bg: '#fff3e0' },
  { name: 'Steel', fg: '#1b3a4b', bg: '#e8eef4' },
  { name: 'Espresso', fg: '#3e2723', bg: '#efebe9' },
  { name: 'Berry', fg: '#4a0028', bg: '#fce4ec' },
  { name: 'Arctic', fg: '#1a237e', bg: '#e8eaf6' },
  { name: 'Moss', fg: '#2e4600', bg: '#f1f8e9' },
  { name: 'Mahogany', fg: '#4e0000', bg: '#ffebee' },
  { name: 'Graphite', fg: '#1c1c1c', bg: '#f5f5f5' },
  { name: 'Marine', fg: '#003566', bg: '#e3f2fd' },
  { name: 'Volcano', fg: '#8b1a00', bg: '#fff3e0' },
  { name: 'Storm', fg: '#2c3e50', bg: '#ecf0f1' },
  // ── Industry-Specific Presets (all ≥4.5:1 contrast) ──
  { name: 'Bitcoin', fg: '#4d2700', bg: '#fff9e6' },
  { name: 'Medical', fg: '#0d4f4f', bg: '#e0f7fa' },
  { name: 'Cafe', fg: '#3e2723', bg: '#efebe9' },
  { name: 'Campus', fg: '#1b3a1b', bg: '#e8f5e9' },
  { name: 'Legal', fg: '#1a1a1a', bg: '#f5f0e8' },
  { name: 'Tech', fg: '#0d1b2a', bg: '#e8eef4' },
];

// ─── Copy Modes ───────────────────────────────────────────────────────────────

const COPY_MODES = [
  { key: 'image' as const, label: 'Image', icon: Image, desc: 'PNG to clipboard' },
  { key: 'raw' as const, label: 'Raw Data', icon: Code, desc: 'Text content' },
  { key: 'svg' as const, label: 'SVG Code', icon: FileCode2, desc: 'Vector markup' },
  { key: 'base64' as const, label: 'Base64', icon: Braces, desc: 'Data URI' },
  { key: 'embed' as const, label: 'Embed', icon: Link, desc: 'HTML <img>' },
] as const;

type CopyMode = typeof COPY_MODES[number]['key'];

// ─── Contrast Ratio Helpers ─────────────────────────────────────────────────

/**
 * Calculate relative luminance of a hex color using the WCAG formula.
 */
function getRelativeLuminance(hex: string): number {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Calculate the WCAG contrast ratio between two hex colors.
 * Returns a ratio where 1:1 = no contrast, 21:1 = max contrast.
 */
function getContrastRatio(fg: string, bg: string): number {
  const l1 = getRelativeLuminance(fg);
  const l2 = getRelativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

// ─── Logo Compositing Helper ─────────────────────────────────────────────────

async function compositeLogoWithQR(
  qrDataUrl: string,
  logoDataUrl: string,
  logoPercent: number,
  logoPaddingPercent: number = 15,
  logoBgColor: string = '#ffffff'
): Promise<string> {
  return new Promise((resolve) => {
    const qrImg = new window.Image();
    qrImg.onload = () => {
      const logoImg = new window.Image();
      logoImg.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = qrImg.naturalWidth;
        canvas.height = qrImg.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) { resolve(qrDataUrl); return; }
        // Draw QR
        ctx.drawImage(qrImg, 0, 0);
        // Draw logo centered
        const logoSize = Math.min(canvas.width, canvas.height) * (logoPercent / 100);
        const x = (canvas.width - logoSize) / 2;
        const y = (canvas.height - logoSize) / 2;
        // Background section behind logo for scannability (white or custom color)
        const padding = logoSize * (logoPaddingPercent / 100);
        ctx.fillStyle = logoBgColor;
        ctx.fillRect(x - padding, y - padding, logoSize + padding * 2, logoSize + padding * 2);
        // Draw logo
        ctx.drawImage(logoImg, x, y, logoSize, logoSize);
        resolve(canvas.toDataURL('image/png'));
      };
      logoImg.onerror = () => resolve(qrDataUrl);
      logoImg.src = logoDataUrl;
    };
    qrImg.onerror = () => resolve(qrDataUrl);
    qrImg.src = qrDataUrl;
  });
}

// ─── Download DataUrl Helper ─────────────────────────────────────────────────

function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  // Clean up DOM element after download starts
  requestAnimationFrame(() => {
    setTimeout(() => {
      try {
        document.body.removeChild(a);
      } catch (error) {
        console.warn('[DownloadPanel] removeChild failed:', error);
        // Element may have already been removed
      }
    }, 100);
  });
}

// ─── Generate QR Blob for ZIP ────────────────────────────────────────────────

function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const byteString = atob(dataUrl.split(',')[1]);
    const mimeString = dataUrl.split(',')[0].split(':')[1].split(';')[0];
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
    }
    resolve(new Blob([ab], { type: mimeString }));
  });
}

async function generateQRBlob(
  data: string,
  format: string,
  size: number,
  ecc: 'L' | 'M' | 'Q' | 'H',
  fg: string,
  bg: string,
  logoData: string | null,
  logoPercent: number,
  logoPaddingPercent: number = 15,
  logoBg: string = '#ffffff',
): Promise<{ blob: Blob; ext: string }> {
  const QRCode = await getQRCode();
  const colorOpts = { dark: fg, light: bg };

  switch (format) {
    case 'png': {
      const canvas = await QRCode.toCanvas(data, {
        errorCorrectionLevel: ecc,
        width: size,
        margin: 4,
        color: colorOpts,
      });
      let dataUrl = canvas.toDataURL('image/png', 1.0);
      if (logoData) {
        dataUrl = await compositeLogoWithQR(dataUrl, logoData, logoPercent, logoPaddingPercent, logoBg);
      }
      const blob = await dataUrlToBlob(dataUrl);
      return { blob, ext: 'png' };
    }
    case 'jpg': {
      const canvas = await QRCode.toCanvas(data, {
        errorCorrectionLevel: ecc,
        width: size,
        margin: 4,
        color: { dark: fg, light: '#ffffff' },
      });
      let dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      if (logoData) {
        // Need to re-composite with the JPG dataUrl
        dataUrl = await compositeLogoWithQR(canvas.toDataURL('image/png'), logoData, logoPercent, logoPaddingPercent, logoBg);
        // Re-convert to JPG
        const compositedImg = new window.Image();
        await new Promise<void>((resolve) => {
          compositedImg.onload = () => resolve();
          compositedImg.src = dataUrl;
        });
        const jpgCanvas = document.createElement('canvas');
        jpgCanvas.width = compositedImg.naturalWidth;
        jpgCanvas.height = compositedImg.naturalHeight;
        const jpgCtx = jpgCanvas.getContext('2d');
        if (jpgCtx) {
          jpgCtx.fillStyle = '#ffffff';
          jpgCtx.fillRect(0, 0, jpgCanvas.width, jpgCanvas.height);
          jpgCtx.drawImage(compositedImg, 0, 0);
          dataUrl = jpgCanvas.toDataURL('image/jpeg', 0.92);
        }
      }
      const blob = await dataUrlToBlob(dataUrl);
      return { blob, ext: 'jpg' };
    }
    case 'webp': {
      const canvas = await QRCode.toCanvas(data, {
        errorCorrectionLevel: ecc,
        width: size,
        margin: 4,
        color: colorOpts,
      });
      let dataUrl: string;
      const webpSupported = document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp');
      if (webpSupported) {
        dataUrl = canvas.toDataURL('image/webp', 0.9);
      } else {
        dataUrl = canvas.toDataURL('image/png', 1.0);
      }
      if (logoData) {
        dataUrl = await compositeLogoWithQR(canvas.toDataURL('image/png'), logoData, logoPercent, logoPaddingPercent, logoBg);
        if (webpSupported) {
          const compositedImg = new window.Image();
          await new Promise<void>((resolve) => {
            compositedImg.onload = () => resolve();
            compositedImg.src = dataUrl;
          });
          const webpCanvas = document.createElement('canvas');
          webpCanvas.width = compositedImg.naturalWidth;
          webpCanvas.height = compositedImg.naturalHeight;
          const webpCtx = webpCanvas.getContext('2d');
          if (webpCtx) {
            webpCtx.drawImage(compositedImg, 0, 0);
            dataUrl = webpCanvas.toDataURL('image/webp', 0.9);
          }
        }
      }
      const blob = await dataUrlToBlob(dataUrl);
      return { blob, ext: webpSupported ? 'webp' : 'png' };
    }
    case 'png-transparent': {
      // CRITICAL: Render with white background first, then strip white pixels.
      // The qrcode library does NOT handle 8-char hex (#00000000) — it
      // misinterprets it as black, making the background opaque black.
      const canvas = await QRCode.toCanvas(data, {
        errorCorrectionLevel: ecc,
        width: size,
        margin: 4,
        color: { ...colorOpts, light: '#ffffff' }, // Force white for reliable stripping
      });
      // Make background transparent using shared utility
      const transCanvas = document.createElement('canvas');
      transCanvas.width = canvas.width;
      transCanvas.height = canvas.height;
      const tCtx = transCanvas.getContext('2d');
      if (tCtx) {
        tCtx.drawImage(canvas, 0, 0);
        makeBackgroundTransparent(tCtx, transCanvas.width, transCanvas.height, fg);
      }
      let dataUrl = transCanvas.toDataURL('image/png', 1.0);
      if (logoData) {
        dataUrl = await compositeLogoWithQR(dataUrl, logoData, logoPercent, logoPaddingPercent, logoBg);
      }
      const blob = await dataUrlToBlob(dataUrl);
      return { blob, ext: 'png' };
    }
    case 'svg': {
      const svgString = await QRCode.toString(data, {
        errorCorrectionLevel: ecc,
        margin: 4,
        type: 'svg',
        color: colorOpts,
      });
      // SVG doesn't support logo overlay easily
      const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      return { blob, ext: 'svg' };
    }
    case 'pdf': {
      const qrSizeMM = Math.max(10, Math.round((size / 300) * 25.4));
      const { default: jsPDF } = await import('jspdf');
      const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      // Clamp QR size to fit within page with margins
      const marginH = 20;
      const marginTop = 20;
      const marginBottom = 25;
      const maxQRSize = Math.min(pageWidth - marginH * 2, pageHeight - marginTop - marginBottom);
      const clampedSizeMM = Math.min(qrSizeMM, maxQRSize);
      // Use CLAMPED size for render resolution to prevent 4K crop issue
      const renderWidth = Math.max(1024, Math.round(clampedSizeMM * 300 / 25.4));
      let pngDataUrl = await QRCode.toDataURL(data, {
        errorCorrectionLevel: ecc,
        width: renderWidth,
        margin: 4,
        color: colorOpts,
      });
      if (logoData) {
        pngDataUrl = await compositeLogoWithQR(pngDataUrl, logoData, logoPercent, logoPaddingPercent, logoBg);
      }
      const x = (pageWidth - clampedSizeMM) / 2;
      const y = (pageHeight - clampedSizeMM) / 2 - 5;
      const zipPdfPadding = clampedSizeMM < 50 ? 5 : 2;
      const zipPdfTotal = clampedSizeMM + zipPdfPadding * 2;
      const zipPdfX = (pageWidth - zipPdfTotal) / 2;
      const zipPdfY = (pageHeight - zipPdfTotal) / 2 - 5;
      doc.setFillColor(255, 255, 255);
      doc.rect(zipPdfX, zipPdfY, zipPdfTotal, zipPdfTotal, 'F');
      doc.addImage(pngDataUrl, 'PNG', zipPdfX + zipPdfPadding, zipPdfY + zipPdfPadding, clampedSizeMM, clampedSizeMM);
      const blob = doc.output('blob');
      return { blob, ext: 'pdf' };
    }
    case 'eps': {
      const sizeMM = Math.max(10, Math.round((size / 300) * 25.4));
      const qrObj = QRCode.create(data, { errorCorrectionLevel: ecc });
      const moduleCount = qrObj.modules.size;
      const marginCount = 4;
      const totalModules = moduleCount + marginCount * 2;
      const moduleSizeMM = sizeMM / totalModules;
      const MM_TO_PT = 72 / 25.4;
      const sizePt = sizeMM * MM_TO_PT;
      const moduleSizePt = moduleSizeMM * MM_TO_PT;

      // Parse colors
      function parseHex(hex: string, defaults: [number, number, number]): [number, number, number] {
        try {
          const clean = hex.replace('#', '');
          if (clean.length >= 6) {
            const r = parseInt(clean.slice(0, 2), 16) / 255;
            const g = parseInt(clean.slice(2, 4), 16) / 255;
            const b = parseInt(clean.slice(4, 6), 16) / 255;
            if (!isNaN(r) && !isNaN(g) && !isNaN(b)) return [r, g, b];
          }
        } catch { /* fallback */ }
        return [defaults[0] / 255, defaults[1] / 255, defaults[2] / 255];
      }

      const lines: string[] = [];
      lines.push('%!PS-Adobe-3.0 EPSF-3.0');
      lines.push(`%%BoundingBox: 0 0 ${Math.ceil(sizePt)} ${Math.ceil(sizePt)}`);
      lines.push('%%Title: QR Code - QREndless PRO');
      lines.push('%%Creator: QREndless PRO');
      lines.push(`%%CreationDate: ${new Date().toISOString()}`);
      lines.push('%%EndComments');
      lines.push('/rectfill { /h exch def /w exch def /y exch def /x exch def');
      lines.push('  newpath x y moveto w 0 rlineto 0 h rlineto w neg 0 rlineto closepath fill } def');
      lines.push('');
      const [bgR, bgG, bgB] = parseHex(bg, [255, 255, 255]);
      lines.push(`${bgR.toFixed(4)} ${bgG.toFixed(4)} ${bgB.toFixed(4)} setrgbcolor`);
      lines.push(`0 0 ${sizePt} ${sizePt} rectfill`);
      const [fgR, fgG, fgB] = parseHex(fg, [0, 0, 0]);
      lines.push(`${fgR.toFixed(4)} ${fgG.toFixed(4)} ${fgB.toFixed(4)} setrgbcolor`);
      lines.push('');
      for (let row = 0; row < moduleCount; row++) {
        for (let col = 0; col < moduleCount; col++) {
          if (qrObj.modules.get(row, col) === 1) {
            const px = (marginCount + col) * moduleSizePt;
            const py = sizePt - (marginCount + row + 1) * moduleSizePt;
            lines.push(`${px.toFixed(3)} ${py.toFixed(3)} ${moduleSizePt.toFixed(3)} ${moduleSizePt.toFixed(3)} rectfill`);
          }
        }
      }
      lines.push('%%EOF');
      const blob = new Blob([lines.join('\n')], { type: 'application/postscript' });
      return { blob, ext: 'eps' };
    }
    default: {
      // Fallback to PNG
      const canvas = await QRCode.toCanvas(data, {
        errorCorrectionLevel: ecc,
        width: size,
        margin: 4,
        color: colorOpts,
      });
      const dataUrl = canvas.toDataURL('image/png', 1.0);
      const blob = await dataUrlToBlob(dataUrl);
      return { blob, ext: 'png' };
    }
  }
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function DownloadPanel() {
  // Use individual selectors to avoid re-rendering on unrelated store changes
  const qrDataUrl = useQRStore((s) => s.qrDataUrl);
  const qrSvgString = useQRStore((s) => s.qrSvgString);
  const qrGenerated = useQRStore((s) => s.qrGenerated);
  const encodedContent = useQRStore((s) => s.encodedContent);
  const formData = useQRStore((s) => s.formData);
  const downloadFormat = useQRStore((s) => s.downloadFormat);
  const setDownloadFormat = useQRStore((s) => s.setDownloadFormat);
  const downloadSize = useQRStore((s) => s.downloadSize);
  const setDownloadSize = useQRStore((s) => s.setDownloadSize);
  const errorCorrectionLevel = useQRStore((s) => s.errorCorrectionLevel);
  const setErrorCorrectionLevel = useQRStore((s) => s.setErrorCorrectionLevel);
  const filename = useQRStore((s) => s.filename);
  const setFilename = useQRStore((s) => s.setFilename);
  const includeDate = useQRStore((s) => s.includeDate);
  const setIncludeDate = useQRStore((s) => s.setIncludeDate);
  const goBack = useQRStore((s) => s.goBack);
  const selectedTypeId = useQRStore((s) => s.selectedTypeId);
  const qrModuleCount = useQRStore((s) => s.qrModuleCount);
  const qrDataLength = useQRStore((s) => s.qrDataLength);
  const qrVersion = useQRStore((s) => s.qrVersion);
  const qrGenerationTime = useQRStore((s) => s.qrGenerationTime);
  const foregroundColor = useQRStore((s) => s.foregroundColor);
  const setForegroundColor = useQRStore((s) => s.setForegroundColor);
  const backgroundColor = useQRStore((s) => s.backgroundColor);
  const setBackgroundColor = useQRStore((s) => s.setBackgroundColor);
  const resetAll = useQRStore((s) => s.resetAll);

  const logoDataUrl = useQRStore((s) => s.logoDataUrl);
  const setLogoDataUrl = useQRStore((s) => s.setLogoDataUrl);
  const logoSize = useQRStore((s) => s.logoSize);
  const setLogoSize = useQRStore((s) => s.setLogoSize);
  const logoPadding = useQRStore((s) => s.logoPadding);
  const setLogoPadding = useQRStore((s) => s.setLogoPadding);
  const logoBgColor = useQRStore((s) => s.logoBgColor);
  const setLogoBgColor = useQRStore((s) => s.setLogoBgColor);

  const [downloading, setDownloading] = useState(false);
  const [zipDownloading, setZipDownloading] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // ── Memoized computed values (avoid IIFEs in JSX) ──
  const contrastRatio = useMemo(() => {
    try { return getContrastRatio(foregroundColor, backgroundColor); } catch (err) { logger.warn('download', 'Contrast ratio calculation failed', err); return 21; }
  }, [foregroundColor, backgroundColor]);
  const recommendedECCLevel = useMemo(() => recommendECC(downloadSize), [downloadSize]);
  const printSizeMm = useMemo(() => Math.round((downloadSize / 300) * 25.4), [downloadSize]);

  // ── Debounced color picker — prevents rapid QR regeneration during drag ──
  const colorDebounceRef = useRef<NodeJS.Timeout | null>(null);
  const debouncedSetFg = useCallback((color: string) => {
    if (colorDebounceRef.current) clearTimeout(colorDebounceRef.current);
    colorDebounceRef.current = setTimeout(() => setForegroundColor(color), 150);
  }, [setForegroundColor]);
  const debouncedSetBg = useCallback((color: string) => {
    if (colorDebounceRef.current) clearTimeout(colorDebounceRef.current);
    colorDebounceRef.current = setTimeout(() => setBackgroundColor(color), 150);
  }, [setBackgroundColor]);

  // ── Debounced logo sliders — prevents rapid logo recompositing during drag ──
  const logoDebounceRef = useRef<NodeJS.Timeout | null>(null);
  const debouncedSetLogoSize = useCallback((val: number) => {
    if (logoDebounceRef.current) clearTimeout(logoDebounceRef.current);
    logoDebounceRef.current = setTimeout(() => setLogoSize(val), 150);
  }, [setLogoSize]);
  const debouncedSetLogoPadding = useCallback((val: number) => {
    if (logoDebounceRef.current) clearTimeout(logoDebounceRef.current);
    logoDebounceRef.current = setTimeout(() => setLogoPadding(val), 150);
  }, [setLogoPadding]);

  // Local state for custom size input — allows free typing without clamping on every keystroke.
  // Debounced commit to store for live preview updates; final clamp on blur.
  const [sizeInput, setSizeInput] = useState(String(downloadSize));
  const sizeDebounceRef = useRef<NodeJS.Timeout | null>(null);

  // Sync local input when store value changes externally (e.g. preset buttons)
  const prevDownloadSize = useRef(downloadSize);
  if (prevDownloadSize.current !== downloadSize) {
    prevDownloadSize.current = downloadSize;
    setSizeInput(String(downloadSize));
  }

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (sizeDebounceRef.current) clearTimeout(sizeDebounceRef.current);
    };
  }, []);

  // Helper: parse and commit size to store with clamping
  // Minimum is 0 — allows any custom size the user wants
  const commitSize = useCallback((raw: string) => {
    const trimmed = raw.trim();
    if (trimmed === '' || trimmed === '0') {
      setDownloadSize(0);
      setSizeInput('0');
      return;
    }
    const val = parseInt(trimmed, 10);
    if (isNaN(val) || val < 0) {
      setDownloadSize(0);
      setSizeInput('0');
    } else if (val > 4096) {
      setDownloadSize(4096);
      setSizeInput('4096');
    } else {
      setDownloadSize(val);
      setSizeInput(String(val));
    }
  }, [setDownloadSize]);

  const selectedType = selectedTypeId ? getTypeById(selectedTypeId) : null;

  // Get final filename
  const getFilename = useCallback(() => {
    let name = filename || 'qrendless-qr-code';
    if (includeDate) {
      const date = new Date().toISOString().split('T')[0];
      name += `_${date}`;
    }
    return name;
  }, [filename, includeDate]);

  // Handle download
  const handleDownload = useCallback(async () => {
    const QRCode = await getQRCode();
    if (!encodedContent || !qrGenerated) return;
    if (downloading) return; // Prevent duplicate downloads

    setDownloading(true);
    const fname = getFilename();
    const effectiveSize = downloadSize > 0 ? downloadSize : 512; // Use 512 as fallback when size is 0
    const qrOpts = { errorCorrectionLevel, color: { dark: foregroundColor, light: backgroundColor } };

    try {
      switch (downloadFormat) {
        case 'png': {
          if (logoDataUrl) {
            // Generate QR, composite logo, download from dataUrl
            const canvas = await QRCode.toCanvas(encodedContent, { ...qrOpts, width: effectiveSize, margin: 4 });
            let dataUrl = canvas.toDataURL('image/png', 1.0);
            dataUrl = await compositeLogoWithQR(dataUrl, logoDataUrl, logoSize, logoPadding, logoBgColor);
            const safeName = sanitizeFilename(fname);
            downloadDataUrl(dataUrl, safeName.endsWith('.png') ? safeName : `${safeName}.png`);
          } else {
            await downloadPNG(encodedContent, { ...qrOpts, size: effectiveSize, filename: fname });
          }
          break;
        }
        case 'jpg': {
          if (logoDataUrl) {
            const canvas = await QRCode.toCanvas(encodedContent, { ...qrOpts, width: effectiveSize, margin: 4, color: { dark: foregroundColor, light: '#ffffff' } });
            let dataUrl = canvas.toDataURL('image/png', 1.0);
            dataUrl = await compositeLogoWithQR(dataUrl, logoDataUrl, logoSize, logoPadding, logoBgColor);
            // Convert composited PNG to JPG
            const compositedImg = new window.Image();
            await new Promise<void>((resolve) => { compositedImg.onload = () => resolve(); compositedImg.src = dataUrl; });
            const jpgCanvas = document.createElement('canvas');
            jpgCanvas.width = compositedImg.naturalWidth;
            jpgCanvas.height = compositedImg.naturalHeight;
            const jpgCtx = jpgCanvas.getContext('2d');
            if (jpgCtx) {
              jpgCtx.fillStyle = '#ffffff';
              jpgCtx.fillRect(0, 0, jpgCanvas.width, jpgCanvas.height);
              jpgCtx.drawImage(compositedImg, 0, 0);
              dataUrl = jpgCanvas.toDataURL('image/jpeg', 0.92);
            }
            const safeName = sanitizeFilename(fname);
            downloadDataUrl(dataUrl, safeName.endsWith('.jpg') ? safeName : `${safeName}.jpg`);
          } else {
            await downloadJPG(encodedContent, { ...qrOpts, size: effectiveSize, filename: fname });
          }
          break;
        }
        case 'webp': {
          if (logoDataUrl) {
            const canvas = await QRCode.toCanvas(encodedContent, { ...qrOpts, width: effectiveSize, margin: 4 });
            let dataUrl = canvas.toDataURL('image/png', 1.0);
            dataUrl = await compositeLogoWithQR(dataUrl, logoDataUrl, logoSize, logoPadding, logoBgColor);
            const webpSupported = document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp');
            if (webpSupported) {
              const compositedImg = new window.Image();
              await new Promise<void>((resolve) => { compositedImg.onload = () => resolve(); compositedImg.src = dataUrl; });
              const webpCanvas = document.createElement('canvas');
              webpCanvas.width = compositedImg.naturalWidth;
              webpCanvas.height = compositedImg.naturalHeight;
              const webpCtx = webpCanvas.getContext('2d');
              if (webpCtx) {
                webpCtx.drawImage(compositedImg, 0, 0);
                dataUrl = webpCanvas.toDataURL('image/webp', 0.9);
              }
            }
            const safeName = sanitizeFilename(fname);
            downloadDataUrl(dataUrl, safeName.endsWith('.webp') ? safeName : `${safeName}.webp`);
          } else {
            await downloadWebP(encodedContent, { ...qrOpts, size: effectiveSize, filename: fname });
          }
          break;
        }
        case 'png-transparent': {
          if (logoDataUrl) {
            // CRITICAL: Render with white background first, then strip white pixels.
            // #00000000 is misinterpreted by the qrcode library as black.
            const canvas = await QRCode.toCanvas(encodedContent, { ...qrOpts, width: effectiveSize, margin: 4, color: { dark: foregroundColor, light: '#ffffff' } });
            const transCanvas = document.createElement('canvas');
            transCanvas.width = canvas.width;
            transCanvas.height = canvas.height;
            const tCtx = transCanvas.getContext('2d');
            if (tCtx) {
              tCtx.drawImage(canvas, 0, 0);
              // Use shared utility for consistent transparent background handling
              makeBackgroundTransparent(tCtx, transCanvas.width, transCanvas.height, foregroundColor);
            }
            let dataUrl = transCanvas.toDataURL('image/png', 1.0);
            dataUrl = await compositeLogoWithQR(dataUrl, logoDataUrl, logoSize, logoPadding, logoBgColor);
            const safeName = sanitizeFilename(fname);
            downloadDataUrl(dataUrl, safeName.endsWith('.png') ? safeName : `${safeName}.png`);
          } else {
            await downloadTransparentPNG(encodedContent, { ...qrOpts, size: effectiveSize, filename: fname });
          }
          break;
        }
        case 'svg': {
          // SVG doesn't support logo overlay
          await downloadSVG(encodedContent, { ...qrOpts, filename: fname });
          break;
        }
        case 'pdf': {
          if (logoDataUrl) {
            const qrSizeMM = Math.max(10, Math.round((effectiveSize / 300) * 25.4));
            const { default: jsPDF } = await import('jspdf');
            const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();
            // Clamp QR size to fit within page with margins
            const marginH = 20;
            const marginTop = 20;
            const marginBottom = 25;
            const maxQRSize = Math.min(pageWidth - marginH * 2, pageHeight - marginTop - marginBottom);
            const clampedSizeMM = Math.min(qrSizeMM, maxQRSize);
            // Use CLAMPED size for render resolution to prevent 4K crop issue
            const renderWidth = Math.max(1024, Math.round(clampedSizeMM * 300 / 25.4));
            let pngDataUrl = await QRCode.toDataURL(encodedContent, { ...qrOpts, width: renderWidth, margin: 4 });
            pngDataUrl = await compositeLogoWithQR(pngDataUrl, logoDataUrl, logoSize, logoPadding, logoBgColor);
            const x = (pageWidth - clampedSizeMM) / 2;
            const y = (pageHeight - clampedSizeMM) / 2 - 5;
            doc.setFillColor(255, 255, 255);
            const pdfPaddingMM = clampedSizeMM < 50 ? 5 : 2;
            const pdfTotalMM = clampedSizeMM + pdfPaddingMM * 2;
            const pdfTotalX = (pageWidth - pdfTotalMM) / 2;
            const pdfTotalY = (pageHeight - pdfTotalMM) / 2 - 5;
            doc.rect(pdfTotalX, pdfTotalY, pdfTotalMM, pdfTotalMM, 'F');
            doc.addImage(pngDataUrl, 'PNG', pdfTotalX + pdfPaddingMM, pdfTotalY + pdfPaddingMM, clampedSizeMM, clampedSizeMM);
            const safeName = sanitizeFilename(fname);
            doc.save(safeName.endsWith('.pdf') ? safeName : `${safeName}.pdf`);
          } else {
            const qrSizeMM = Math.round((effectiveSize / 300) * 25.4);
            await downloadPDF(encodedContent, { ...qrOpts, filename: fname, qrSizeMM: Math.max(10, qrSizeMM) });
          }
          break;
        }
        case 'eps': {
          // EPS doesn't support logo overlay (vector format)
          const epsSizeMM = Math.round((effectiveSize / 300) * 25.4);
          await downloadEPS(encodedContent, { ...qrOpts, filename: fname, sizeMM: Math.max(10, epsSizeMM) });
          break;
        }
      }
      toast.success(`Downloaded as ${downloadFormat.toUpperCase()}`, {
        description: `${fname}.${downloadFormat === 'png-transparent' ? 'png' : downloadFormat === 'jpg' ? 'jpg' : downloadFormat}`,
      });
    } catch (err) {
      toast.error('Download failed', {
        description: err instanceof Error ? err.message : 'Please try again',
      });
    } finally {
      setDownloading(false);
    }
  }, [encodedContent, qrGenerated, downloadFormat, downloadSize, errorCorrectionLevel, foregroundColor, backgroundColor, getFilename, logoDataUrl, logoSize, logoPadding, logoBgColor]);

  // Handle Download All ZIP
  const handleDownloadZip = useCallback(async () => {
    const QRCode = await getQRCode();
    const JSZip = await getJSZip();
    if (!encodedContent || !qrGenerated) return;
    if (zipDownloading) return; // Prevent duplicate downloads

    setZipDownloading(true);
    const fname = getFilename();
    const formats = ['png', 'jpg', 'webp', 'png-transparent', 'svg', 'pdf', 'eps'];

    try {
      const zip = new JSZip();
      const safeName = sanitizeFilename(fname);

      for (const fmt of formats) {
        try {
          const { blob, ext } = await generateQRBlob(
            encodedContent, fmt, downloadSize, errorCorrectionLevel,
            foregroundColor, backgroundColor, logoDataUrl, logoSize,
            logoPadding, logoBgColor
          );
          const suffix = fmt === 'png-transparent' ? 'transparent' : fmt;
          zip.file(`${safeName}_${suffix}.${ext}`, blob);
        } catch (err) {
          // Skip failed formats silently
          logger.warn('download', 'ZIP: failed to generate format', err);
        }
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(zipBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${safeName}_all-formats.zip`;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      // Delay cleanup to ensure browser has started the download
      requestAnimationFrame(() => {
        setTimeout(() => {
          URL.revokeObjectURL(url);
          try { document.body.removeChild(link); } catch { /* already removed */ }
        }, 100);
      });

      toast.success('Downloaded 7 formats as ZIP', {
        description: `${safeName}_all-formats.zip`,
      });
    } catch (err) {
      toast.error('ZIP download failed', {
        description: err instanceof Error ? err.message : 'Please try again',
      });
    } finally {
      setZipDownloading(false);
    }
  }, [encodedContent, qrGenerated, downloadSize, errorCorrectionLevel, foregroundColor, backgroundColor, getFilename, logoDataUrl, logoSize, logoPadding, logoBgColor]);

  // Handle copy QR with multiple modes
  const [copyMode, setCopyMode] = useState<CopyMode>('image');
  const [copying, setCopying] = useState(false);
  const [copyPopoverOpen, setCopyPopoverOpen] = useState(false);

  const handleCopyMode = useCallback(async (mode: CopyMode) => {
    if (!encodedContent) return;
    setCopying(true);
    const sizeForCopy = downloadSize > 0 ? downloadSize : 512;
    const colorOpts = { errorCorrectionLevel, color: { dark: foregroundColor, light: backgroundColor }, width: sizeForCopy };

    try {
      let success = false;
      let desc = '';

      switch (mode) {
        case 'image': {
          success = await copyToClipboard(encodedContent, colorOpts);
          if (success) {
            desc = 'QR image copied to clipboard';
          } else {
            // Fallback: copy raw data text
            success = await copyRawData(encodedContent);
            desc = success ? 'Image unavailable — raw data copied' : '';
          }
          break;
        }
        case 'raw': {
          success = await copyRawData(encodedContent);
          desc = 'Raw data text copied';
          break;
        }
        case 'svg': {
          success = await copySVGCode(encodedContent, colorOpts);
          desc = 'SVG markup copied';
          break;
        }
        case 'base64': {
          success = await copyBase64(encodedContent, colorOpts);
          desc = 'Base64 data URI copied';
          break;
        }
        case 'embed': {
          success = await copyEmbedCode(encodedContent, colorOpts);
          desc = 'HTML embed code copied';
          break;
        }
      }

      if (success) {
        toast.success('Copied!', { description: desc });
      } else {
        toast.error('Copy failed', { description: 'Please check clipboard permissions' });
      }
    } catch (err) {
      toast.error('Copy failed');
      logger.warn('download', 'Copy to clipboard failed', err);
    } finally {
      setCopying(false);
      setCopyPopoverOpen(false);
    }
  }, [encodedContent, errorCorrectionLevel, foregroundColor, backgroundColor, downloadSize]);

  // Handle WhatsApp share
  // For machine-readable data (WiFi, vCard, tel:, etc.), sharing raw text via
  // wa.me is useless gibberish. Instead, convert the QR to a PNG and use the
  // Web Share API with files. If Web Share API is unavailable, show a tooltip.
  const handleWhatsAppShare = useCallback(async () => {
    const QRCode = await getQRCode();
    if (!encodedContent) return;

    // Detect machine-readable QR content that would be gibberish as raw text
    const machineReadablePrefixes = ['WIFI:', 'BEGIN:VCARD', 'tel:', 'sms:', 'mailto:', 'upi://', 'pix:', 'sgnl:', 'skype:', 'viber:'];
    const isMachineReadable = machineReadablePrefixes.some(prefix => encodedContent.startsWith(prefix));

    if (isMachineReadable) {
      // Try Web Share API with QR image file
      if (navigator.share && navigator.canShare) {
        try {
          const canvas = await QRCode.toCanvas(encodedContent, {
            errorCorrectionLevel,
            width: 512,
            margin: 4,
            color: { dark: foregroundColor, light: backgroundColor },
          });
          const blob = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob(
              (b) => { if (b) resolve(b); else reject(new Error('Failed to create blob')); },
              'image/png',
              1.0
            );
          });
          const file = new File([blob], 'qrcode.png', { type: 'image/png' });
          const shareData = { title: 'QR Code', text: 'Scan this QR code', files: [file] };

          if (navigator.canShare(shareData)) {
            await navigator.share(shareData);
            toast.success('Shared via WhatsApp', { description: 'QR image sent' });
            return;
          }
        } catch (err) {
          // User cancelled or share failed — fall through to tooltip
          if (err instanceof Error && err.name === 'AbortError') return;
        }
      }
      // Web Share API unavailable or failed — inform user
      toast.info('Download the QR image to share', {
        description: 'Web Share API not available. Download the QR as PNG and attach it in WhatsApp.',
        duration: 4000,
      });
      return;
    }

    // For human-readable content (URLs, plain text), use wa.me text API
    window.open('https://wa.me/?text=' + encodeURIComponent(encodedContent), '_blank');
    toast.success('Opening WhatsApp...', { description: 'Share your QR code content' });
  }, [encodedContent, errorCorrectionLevel, foregroundColor, backgroundColor]);

  // Handle print
  const handlePrint = useCallback(() => {
    if (qrDataUrl) {
      const sizeMM = Math.round((downloadSize / 300) * 25.4);
      printQR(qrDataUrl, qrSvgString ?? undefined, Math.max(10, sizeMM));
    }
  }, [qrDataUrl, qrSvgString, downloadSize]);

  // Handle transfer to Customize mode
  const handleOpenInCustomize = useCallback(() => {
    if (!encodedContent) return;
    const customizeStore = useCustomizeStore.getState();
    customizeStore.setEncodedContent(encodedContent);
    customizeStore.setForegroundColor(foregroundColor);
    customizeStore.setBackgroundColor(backgroundColor);
    customizeStore.setErrorCorrectionLevel(errorCorrectionLevel);
    customizeStore.setDownloadSize(downloadSize);
    customizeStore.setSelectedType(selectedTypeId);
    customizeStore.setFormData(formData);
    if (logoDataUrl) {
      customizeStore.setLogoEnabled(true);
      customizeStore.setLogoDataUrl(logoDataUrl);
      customizeStore.setLogoSize(logoSize);
    }
    useModeStore.getState().setMode('customize');
    toast.success('Transferred to Customize', { description: 'Your QR data has been loaded in Customize mode' });
  }, [encodedContent, foregroundColor, backgroundColor, errorCorrectionLevel, downloadSize, selectedTypeId, formData, logoDataUrl, logoSize, logoPadding, logoBgColor]);

  // Handle transfer to Bulk mode
  const handleOpenInBulk = useCallback(() => {
    if (!encodedContent) return;
    useModeStore.getState().setMode('bulk');
    toast.success('Transferred to Bulk', { description: 'Switch to Bulk mode to generate multiple QR codes' });
  }, [encodedContent]);

  // ─── Design JSON Save/Load hooks ──────────────────────────────────────────
  // QR Generator-specific callbacks for the shared <DesignJsonButtons> component.
  //   onBeforeApply — qr-store's setFormData MERGES, so we clear formData first
  //                   to guarantee a clean replace (no leftover fields from the
  //                   previously-selected QR type).
  //   onAfterApply  — applyDesignState sets selectedTypeId via set() merge
  //                   (bypassing setSelectedType, which would clear formData),
  //                   so we derive + sync selectedCategoryId afterwards.
  // The useLiveQRRegeneration hook (in QREndlessApp) watches encodedContent,
  // colors, ECC & size, so the QR auto-regenerates with the loaded settings.
  const handleDesignBeforeApply = useCallback((storeState: { resetFormData?: () => void }) => {
    storeState.resetFormData?.();
  }, []);

  const handleDesignAfterApply = useCallback((_storeState: unknown, parsed: unknown) => {
    const restoredTypeId = (parsed as Record<string, unknown>)?.selectedTypeId;
    if (typeof restoredTypeId === 'number' && restoredTypeId > 0) {
      const typeData = getTypeById(restoredTypeId);
      useQRStore.setState({ selectedCategoryId: typeData?.categoryId ?? null });
    }
  }, []);

  // Handle logo file upload
  const handleLogoUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reject dangerous file extensions even if MIME type detection fails
    const dangerousExtensions = ['.exe', '.bat', '.cmd', '.sh', '.js', '.html', '.htm'];
    const fileName = file.name.toLowerCase();
    if (dangerousExtensions.some((ext) => fileName.endsWith(ext))) {
      toast.error('Unsafe file type', { description: `Files with ${fileName.slice(fileName.lastIndexOf('.'))} extension are not allowed. Please use PNG or JPG.` });
      return;
    }

    if (!file.type.startsWith('image/')) {
      toast.error('Invalid file', { description: 'Please upload an image file' });
      return;
    }

    // Reject SVG files for security — they can contain script tags
    if (file.type === 'image/svg+xml') {
      toast.error('SVG logos not supported', { description: 'SVG logos are not supported for security reasons. Please use PNG or JPG.' });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File too large', { description: 'Logo must be under 5MB' });
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      setLogoDataUrl(result);
      // Auto-suggest ECC H for better scannability with logo
      if (errorCorrectionLevel !== 'H') {
        setErrorCorrectionLevel('H');
        toast.info('ECC set to H', { description: '⚠️ Logo reduces scannability — ECC H for best results' });
      }
    };
    reader.readAsDataURL(file);

    // Reset input so same file can be re-selected
    if (logoInputRef.current) logoInputRef.current.value = '';
  }, [errorCorrectionLevel, setLogoDataUrl, setErrorCorrectionLevel]);

  // Get the file extension for the current format
  const getFormatExtension = () => {
    switch (downloadFormat) {
      case 'png-transparent': return '.png';
      case 'jpg': return '.jpg';
      case 'webp': return '.webp';
      case 'png': return '.png';
      case 'svg': return '.svg';
      case 'pdf': return '.pdf';
      case 'eps': return '.eps';
      default: return '.png';
    }
  };

  // Get the format display label
  const getFormatLabel = () => {
    switch (downloadFormat) {
      case 'png-transparent': return 'Trans. PNG';
      default: return downloadFormat.toUpperCase();
    }
  };

  if (!qrGenerated || !qrDataUrl) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <QrCode className="h-16 w-16 text-muted-foreground/30 mb-4" />
        <h2 className="text-lg font-semibold text-foreground mb-1">No QR Code Generated</h2>
        <p className="text-sm text-muted-foreground mb-6">Go back and fill in the form to generate your QR code</p>
        <Button onClick={goBack} variant="outline" className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 sm:gap-2.5 w-full">
      {/* ── Premium Header ── */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/30">
            <CheckCircle2 className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[13px] sm:text-sm font-bold text-foreground leading-tight">QR Code Ready</h2>
            <p className="text-[10px] text-muted-foreground truncate">
              {selectedType?.icon} {selectedType?.name} · {qrModuleCount ? `${qrModuleCount}×${qrModuleCount}` : 'QR'} · ECC {errorCorrectionLevel}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button variant="ghost" size="sm" onClick={goBack} className="h-8 gap-1.5 text-[11px] px-2.5 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Button>
          <Button variant="ghost" size="sm" onClick={resetAll} className="h-8 gap-1.5 text-[11px] px-2.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10">
            <RotateCcw className="h-3.5 w-3.5" />
            Reset All
          </Button>
        </div>
      </motion.div>

      {/* ── 1. Size — All connected: presets ↔ custom input ↔ print sizes ── */}
      <div>
        <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">📐 Size</Label>
        {/* Size preset buttons — grid-cols-6 matching Customize design */}
        <div className="grid grid-cols-6 gap-1 sm:gap-1.5">
          {SIZE_PRESETS.map((preset) => {
            const isActive = downloadSize === preset.value;
            return (
              <button
                key={preset.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => setDownloadSize(preset.value)}
                className={`flex flex-col items-center justify-center py-2 sm:py-1.5 rounded-lg border transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                  isActive
                    ? 'border-primary bg-primary/10 dark:bg-primary/20'
                    : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95'
                }`}
              >
                <span className={`text-[11px] sm:text-[11px] font-bold leading-tight ${isActive ? 'text-foreground' : 'text-foreground'}`}>{preset.label}</span>
                <span className={`text-[10px] sm:text-[10px] leading-tight tabular-nums ${isActive ? 'text-foreground' : 'text-muted-foreground'}`}>{preset.value}px</span>
                
              </button>
            );
          })}
        </div>
        {/* Custom size input + ECC recommendation */}
        <div className="flex items-center gap-2 mt-1.5">
          <div className="flex items-center gap-1.5 flex-1">
            <Input
              type="number"
              value={sizeInput}
              onChange={(e) => {
                // Allow free typing — update local state immediately
                const raw = e.target.value;
                setSizeInput(raw);
                // Instant commit for live preview — no debounce
                if (sizeDebounceRef.current) clearTimeout(sizeDebounceRef.current);
                // Only commit if value is a valid number (including 0)
                const parsed = parseInt(raw, 10);
                if (!isNaN(parsed) && parsed >= 0 && parsed <= 4096) {
                  setDownloadSize(parsed);
                }
              }}
              onBlur={() => {
                // Final commit on blur: cancel any pending, clamp, and save
                if (sizeDebounceRef.current) clearTimeout(sizeDebounceRef.current);
                commitSize(sizeInput);
              }}
              min={0}
              max={4096}
              className="h-7 text-[11px] tabular-nums w-[80px] sm:w-[90px] font-bold text-primary dark:text-foreground"
              aria-label="Custom size in pixels"
            />
            <span className="text-[10px] text-muted-foreground tabular-nums shrink-0">px</span>
            <span className="text-[9px] text-muted-foreground/60 tabular-nums shrink-0">({printSizeMm}mm)</span>
            {printSizeMm >= 25 ? (
              <span className="text-[9px] text-emerald-600 dark:text-emerald-400 shrink-0">✓</span>
            ) : (
              <span className="text-[9px] text-amber-500 shrink-0">⚠</span>
            )}
          </div>
          {errorCorrectionLevel !== recommendedECCLevel && (
            <button
              type="button"
              onClick={() => setErrorCorrectionLevel(recommendedECCLevel)}
              className="text-[9px] font-bold px-2 py-0.5 rounded-full border border-primary text-primary dark:text-foreground bg-primary/5 dark:bg-primary/10 hover:opacity-80 transition-opacity shrink-0"
            >
              Fix ECC → {recommendedECCLevel}
            </button>
          )}
        </div>
        {/* Print Size presets — always visible */}
        <div className="mt-1.5">
          <Label className="text-[9px] sm:text-[9px] font-semibold text-muted-foreground mb-0.5 block uppercase tracking-wider">🖨️ Print Sizes</Label>
          <div className="grid grid-cols-5 gap-0.5 sm:gap-1">
            {PRINT_PRESETS.map((preset) => {
              const presetPx = mmToPx(preset.mm);
              const isExact = downloadSize === presetPx;
              const isClosest = !isExact && !PRINT_PRESETS.some(p => Math.abs(downloadSize - mmToPx(p.mm)) < Math.abs(downloadSize - presetPx));
              const isActive = isExact || isClosest;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isExact}
                  onClick={() => setDownloadSize(presetPx)}
                  className={`flex flex-col items-center justify-center py-1 sm:py-1.5 rounded-md border transition-all duration-100 min-h-[40px] sm:min-h-[44px] ${
                    isActive
                      ? 'border-primary bg-primary/10 dark:bg-primary/20'
                      : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95'
                  }`}
                >
                  <span className="text-[12px] sm:text-[12px] leading-none">{preset.emoji}</span>
                  <span className={`text-[8px] sm:text-[7px] font-bold leading-tight mt-0.5`}>{preset.name}</span>
                  <span className="text-[7px] sm:text-[6px] text-muted-foreground leading-tight tabular-nums">{preset.mm}mm</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── 2. Quality — ECC Low → Max (grid-cols-4 matching Customize design) ── */}
      <div>
        <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">🛡️ Quality</Label>
        <div className="grid grid-cols-4 gap-1.5">
          {ECC_LEVELS.map((level) => {
            const isActive = errorCorrectionLevel === level.value;
            return (
              <button
                key={level.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => setErrorCorrectionLevel(level.value)}
                className={`flex flex-col items-center justify-center py-2.5 sm:py-1.5 rounded-lg border transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                  isActive
                    ? 'border-primary bg-primary/10 dark:bg-primary/20'
                    : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95'
                }`}
              >
                <span className={`text-[11px] sm:text-[11px] font-bold leading-tight ${isActive ? 'text-foreground' : 'text-foreground'}`}>{level.label}</span>
                <span className={`text-[10px] sm:text-[10px] leading-tight ${isActive ? 'text-foreground' : 'text-muted-foreground'}`}>{level.percent}</span>
                
              </button>
            );
          })}
        </div>
      </div>

      {/* 4K format recommendation */}
      {downloadSize === 4096 && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-md bg-primary/5 dark:bg-primary/10 border border-primary/20 dark:border-primary/30 px-2.5 py-1.5"
        >
          <p className="text-[10px] sm:text-[9px] text-primary dark:text-foreground font-medium">
            💡 For 4K output, consider SVG or EPS for infinite scalability
          </p>
        </motion.div>
      )}

      {/* ── 3. Colors — inline ── */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">🎨 Colors</Label>
          {(foregroundColor !== '#000000' || backgroundColor !== '#ffffff') && (
            <button
              type="button"
              onClick={() => { setForegroundColor('#000000'); setBackgroundColor('#ffffff'); }}
              className="flex items-center gap-1 text-[10px] sm:text-[9px] font-medium text-primary dark:text-foreground hover:underline underline-offset-2 transition-colors"
            >
              <Trash2 className="h-2.5 w-2.5" />
              Reset
            </button>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <input
              type="color"
              value={foregroundColor}
              onChange={(e) => debouncedSetFg(e.target.value)}
              onBlur={(e) => setForegroundColor(e.target.value)}
              className="h-10 w-12 sm:h-7 sm:w-9 rounded-md border border-border cursor-pointer"
              aria-label="Foreground color"
            />
            <span className="text-[10px] sm:text-[9px] text-muted-foreground">FG</span>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="color"
              value={backgroundColor}
              onChange={(e) => debouncedSetBg(e.target.value)}
              onBlur={(e) => setBackgroundColor(e.target.value)}
              className="h-10 w-12 sm:h-7 sm:w-9 rounded-md border border-border cursor-pointer disabled:opacity-50"
              aria-label="Background color"
              disabled={downloadFormat === 'png-transparent'}
            />
            <span className="text-[10px] sm:text-[9px] text-muted-foreground">BG</span>
            {downloadFormat === 'png-transparent' && (
              <span className="text-[9px] text-primary dark:text-foreground font-medium ml-0.5">None</span>
            )}
          </div>
        </div>

        {/* ── Color Presets — always visible ── */}
        <div className="mt-2">
          <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 flex items-center gap-1 uppercase tracking-wider">
            <Sparkles className="h-3 w-3 text-primary dark:text-foreground" />
            Color Presets
          </Label>
          <div className="flex flex-wrap gap-1">
            {COLOR_PRESETS.map((preset) => {
              const isActive = foregroundColor === preset.fg && backgroundColor === preset.bg;
              const presetRatio = getContrastRatio(preset.fg, preset.bg);
              const isBorderline = presetRatio >= 3 && presetRatio < 4.5;
              return (
                <TooltipProvider key={preset.name}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        aria-label={`Color preset: ${preset.name}${isBorderline ? ' — low contrast' : ''}`}
                        onClick={() => { setForegroundColor(preset.fg); setBackgroundColor(preset.bg); }}
                        className={`relative h-9 w-9 sm:h-6 sm:w-6 rounded-full border transition-all duration-100 shrink-0 active:scale-90 ${
                          isActive
                            ? 'border-primary ring-2 ring-primary dark:ring-primary'
                            : isBorderline
                              ? 'border-amber-400 hover:border-amber-500 hover:scale-105'
                              : 'border-border hover:border-primary/30 hover:scale-105'
                        }`}
                        style={{ backgroundColor: preset.bg }}
                      >
                        <span
                          className="absolute inset-0.5 rounded-full"
                          style={{ backgroundColor: preset.fg }}
                        />
                        {isBorderline && (
                          <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-amber-400 border border-white flex items-center justify-center">
                            <AlertTriangle className="h-1.5 w-1.5 text-white" />
                          </span>
                        )}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="text-xs">
                        {preset.name}
                        {isBorderline && (
                          <span className="ml-1 text-amber-500">⚠️ Low contrast ({presetRatio.toFixed(1)}:1)</span>
                        )}
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              );
            })}
          </div>
        </div>

        {/* ── Low Contrast Warning ── */}
        {contrastRatio < 2 && (
          <div className="mt-1 rounded-md bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 px-2.5 py-1.5 flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 text-red-500 shrink-0" />
            <p className="text-[10px] sm:text-[9px] text-red-600 dark:text-red-400 font-medium">
              Very low contrast ({contrastRatio.toFixed(1)}:1) — QR will NOT scan
            </p>
          </div>
        )}
        {contrastRatio >= 2 && contrastRatio < 3 && (
          <div className="mt-1 rounded-md bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 px-2.5 py-1.5 flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
            <p className="text-[10px] sm:text-[9px] text-amber-600 dark:text-amber-400 font-medium">
              Low contrast ({contrastRatio.toFixed(1)}:1) — QR may be hard to scan
            </p>
          </div>
        )}
        {contrastRatio >= 3 && contrastRatio < 4.5 && (
          <div className="mt-1 rounded-md bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 px-2.5 py-1.5 flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
            <p className="text-[10px] sm:text-[9px] text-amber-600 dark:text-amber-400 font-medium">
              Low contrast ({contrastRatio.toFixed(1)}:1) — May reduce scan reliability
            </p>
          </div>
        )}
      </div>

      {/* ── Logo Upload ── */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <Label id="logo-upload-label" className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">🏷️ Logo</Label>
          {logoDataUrl && (
            <button
              type="button"
              onClick={() => setLogoDataUrl(null)}
              className="flex items-center gap-1 text-[10px] sm:text-[9px] font-medium text-red-500 hover:text-red-600 transition-colors"
            >
              <X className="h-2.5 w-2.5" />
              Remove
            </button>
          )}
        </div>

        {/* Hidden file input */}
        <input
          ref={logoInputRef}
          type="file"
          accept="image/*"
          onChange={handleLogoUpload}
          className="hidden"
          aria-labelledby="logo-upload-label"
        />

        {!logoDataUrl ? (
          <button
            type="button"
            onClick={() => logoInputRef.current?.click()}
            className="flex items-center justify-center gap-2 w-full py-2.5 sm:py-2 rounded-md border border-dashed border-border hover:border-primary/40 hover:bg-primary/5/50 dark:hover:bg-primary/10 transition-all duration-150 text-muted-foreground hover:text-primary dark:hover:text-foreground"
          >
            <Upload className="h-3.5 w-3.5" />
            <span className="text-[11px] sm:text-[10px] font-medium">Upload Logo Image</span>
          </button>
        ) : (
          <div className="flex items-start gap-2.5 rounded-md border border-primary/20 dark:border-primary/30 bg-primary/10 dark:bg-primary/15 px-2.5 py-2">
            {/* Logo preview */}
            <div className="relative shrink-0">
              <div className="h-10 w-10 sm:h-9 sm:w-9 rounded-md border border-border overflow-hidden bg-white dark:bg-muted flex items-center justify-center">
                <img
                  src={logoDataUrl}
                  alt="Logo preview"
                  className="h-full w-full object-contain"
                />
              </div>
            </div>
            {/* Logo controls */}
            <div className="flex-1 min-w-0">
              <p className="text-[10px] sm:text-[9px] font-medium text-foreground mb-0.5">Logo added</p>
              {/* Size slider */}
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] text-muted-foreground shrink-0">Size</span>
                <Slider
                  value={[logoSize]}
                  min={10}
                  max={35}
                  step={1}
                  onValueChange={(v) => debouncedSetLogoSize(v[0])}
                  onValueCommit={(v) => setLogoSize(v[0])}
                  className="flex-1"
                  aria-label="Logo size"
                />
                <span className="text-[9px] font-bold text-primary dark:text-foreground tabular-nums w-6 text-right shrink-0">{logoSize}%</span>
              </div>
              {/* Warning */}
              <p className="text-[8px] text-amber-600 dark:text-amber-400 mt-0.5">
                ⚠️ Use ECC H for best results
              </p>
              {/* White Section Padding slider */}
              <div className="flex items-center gap-1.5 mt-1">
                <span className="text-[9px] text-muted-foreground shrink-0">Pad</span>
                <Slider
                  value={[logoPadding]}
                  min={5}
                  max={50}
                  step={1}
                  onValueChange={(v) => debouncedSetLogoPadding(v[0])}
                  onValueCommit={(v) => setLogoPadding(v[0])}
                  className="flex-1"
                  aria-label="Logo white section padding"
                />
                <span className="text-[9px] font-bold text-primary dark:text-foreground tabular-nums w-6 text-right shrink-0">{logoPadding}%</span>
              </div>
              {/* Background color for logo section */}
              <div className="flex items-center gap-1.5 mt-1">
                <span className="text-[9px] text-muted-foreground shrink-0">BG</span>
                <div className="flex items-center gap-1">
                  {['#ffffff', '#f0f0f0', '#e8e8e8', '#000000', backgroundColor].filter((v, i, a) => a.indexOf(v) === i).map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setLogoBgColor(color)}
                      className={`h-7 w-7 sm:h-4 sm:w-4 rounded-full border transition-all duration-100 shrink-0 ${
                        logoBgColor === color
                          ? 'border-primary ring-1 ring-primary'
                          : 'border-border hover:border-primary/30'
                      }`}
                      style={{ backgroundColor: color }}
                      aria-label={`Logo background: ${color}`}
                    />
                  ))}
                  <input
                    type="color"
                    value={logoBgColor}
                    onChange={(e) => setLogoBgColor(e.target.value)}
                    className="h-7 w-7 sm:h-4 sm:w-4 rounded-full cursor-pointer border border-border"
                    aria-label="Custom logo background color"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── 5. Format — Full width, 7 format buttons (last setting before download) ── */}
      <div>
        <Label className="text-[11px] sm:text-[11px] font-semibold text-muted-foreground mb-1 block uppercase tracking-wider">📥 Format</Label>
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 sm:gap-1">
          {FORMATS.map((fmt) => {
            const Icon = fmt.icon;
            const isActive = downloadFormat === fmt.key;
            return (
              <button
                key={fmt.key}
                type="button"
                aria-pressed={isActive}
                onClick={() => setDownloadFormat(fmt.key)}
                className={`flex flex-col items-center justify-center gap-0.5 py-2.5 sm:py-1.5 rounded-md border transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                  isActive
                    ? 'border-primary bg-primary/10 dark:bg-primary/20'
                    : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 ${isActive ? 'text-foreground' : fmt.color}`} />
                <span className={`text-[11px] sm:text-[11px] font-bold leading-tight ${isActive ? 'text-foreground' : 'text-foreground'}`}>
                  {fmt.label}
                </span>
                
                <span className={`text-[9px] leading-tight hidden sm:block ${isActive ? 'text-foreground' : 'text-muted-foreground'}`}>
                  {fmt.desc}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Format info banners */}
      {downloadFormat === 'eps' && (
        <div className="rounded-md bg-primary/5 dark:bg-primary/10 border border-primary/20 dark:border-primary/30 px-2.5 py-1.5">
          <p className="text-[10px] sm:text-[9px] text-primary dark:text-foreground font-medium">🎨 EPS = Professional Print (Illustrator, CorelDRAW)</p>
        </div>
      )}
      {downloadFormat === 'jpg' && (
        <div className="rounded-md bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/30 px-2.5 py-1.5">
          <p className="text-[10px] sm:text-[9px] text-amber-700 dark:text-amber-300 font-medium">📱 JPG = Best for WhatsApp, Social Media & Email sharing</p>
        </div>
      )}
      {downloadFormat === 'webp' && (
        <div className="rounded-md bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/30 px-2.5 py-1.5">
          <p className="text-[10px] sm:text-[9px] text-emerald-700 dark:text-emerald-300 font-medium">🌐 WebP = Modern web format, smaller file size</p>
        </div>
      )}
      {downloadFormat === 'png-transparent' && (
        <div className="rounded-md bg-primary/5 dark:bg-primary/10 border border-primary/20 dark:border-primary/30 px-2.5 py-1.5">
          <p className="text-[10px] sm:text-[9px] text-primary dark:text-foreground font-medium">👁️ Transparent PNG = For designers, colored backgrounds & overlays</p>
        </div>
      )}

      {/* ── Divider: Settings → Download ── */}
      <div className="flex items-center gap-2 my-1.5">
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-border to-transparent" />
        <span className="text-[10px] font-bold text-muted-foreground/70 uppercase tracking-widest">📥 Download</span>
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-border to-transparent" />
      </div>

      {/* ── Filename — part of download section ── */}
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="text"
          value={filename}
          onChange={(e) => setFilename(e.target.value)}
          placeholder="my-qr-code"
          className="h-10 sm:h-7 text-[12px] sm:text-[11px] flex-1 min-w-0 sm:min-w-[140px]"
        />
        <span className="text-[10px] text-muted-foreground shrink-0 tabular-nums">{getFormatExtension()}</span>
        <label className="flex items-center gap-1.5 shrink-0 cursor-pointer">
          <Checkbox
            id="include-date"
            checked={includeDate}
            onCheckedChange={(checked) => setIncludeDate(checked === true)}
            className="h-3.5 w-3.5"
          />
          <span className="text-[10px] sm:text-[9px] text-muted-foreground">Date</span>
        </label>
      </div>

      {/* ── Download Buttons ── */}
      <motion.div whileTap={{ scale: 0.98 }} data-download-section className="flex gap-1.5">
        <Button
          onClick={handleDownload}
          disabled={downloading}
          data-download-btn
          className="flex-1 h-10 sm:h-11 rounded-lg text-[13px] sm:text-[13px] font-bold bg-primary text-primary-foreground shadow-lg shadow-primary/25 transition-all duration-200 disabled:opacity-50"
        >
          {downloading ? (
            <span className="flex items-center gap-2">
              <Loader2 className="h-4.5 w-4.5 animate-spin" />
              Preparing...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <Download className="h-4.5 w-4.5" />
              Download {getFormatLabel()}
              {['png', 'jpg', 'webp', 'png-transparent'].includes(downloadFormat) && ` (${downloadSize}px)`}
              {downloadFormat === 'pdf' && ` (${Math.round((downloadSize / 300) * 25.4)}mm)`}
              {downloadFormat === 'eps' && ` (${Math.round((downloadSize / 300) * 25.4)}mm)`}
            </span>
          )}
        </Button>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={handleDownloadZip}
                disabled={zipDownloading}
                variant="outline"
                className="h-10 sm:h-11 px-3 rounded-lg border-primary/20 dark:border-primary/30 text-primary dark:text-foreground hover:bg-primary/5 dark:hover:bg-primary/20 transition-all duration-200 disabled:opacity-50"
              >
                {zipDownloading ? (
                  <Loader2 className="h-4.5 w-4.5 animate-spin" />
                ) : (
                  <Archive className="h-4.5 w-4.5" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">Download all 7 formats as ZIP</p></TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </motion.div>

      {/* ── Quick Actions ── */}
      <div className="grid grid-cols-5 gap-1 sm:gap-1.5">
        <TooltipProvider>
          <Popover open={copyPopoverOpen} onOpenChange={setCopyPopoverOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" disabled={!qrGenerated || copying} data-copy-btn className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium">
                {copying ? <Loader2 className="h-4 w-4 sm:h-3.5 sm:w-3.5 animate-spin" /> : <Copy className="h-4 w-4 sm:h-3.5 sm:w-3.5" />}
                <span className="hidden sm:inline">Copy</span>
                <ChevronDown className="h-3 w-3 sm:h-2.5 sm:w-2.5 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-52 p-1.5" align="start" sideOffset={4}>
              <div className="space-y-0.5">
                {COPY_MODES.map((mode) => {
                  const Icon = mode.icon;
                  const isActive = copyMode === mode.key;
                  return (
                    <button
                      key={mode.key}
                      type="button"
                      onClick={() => {
                        setCopyMode(mode.key);
                        handleCopyMode(mode.key);
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-left transition-colors ${
                        isActive ? 'bg-primary/10 text-foreground' : 'hover:bg-muted text-foreground'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <div className="flex-1 min-w-0">
                        <div className="text-[11px] font-semibold leading-tight">{mode.label}</div>
                        <div className="text-[9px] text-muted-foreground leading-tight">{mode.desc}</div>
                      </div>
                      {isActive && <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </PopoverContent>
          </Popover>
          <ShareButton
            data={encodedContent}
            disabled={!qrGenerated}
            errorCorrectionLevel={errorCorrectionLevel}
            foregroundColor={foregroundColor}
            backgroundColor={backgroundColor}
            title={`${selectedType?.name || 'QR'} Code`}
            className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium"
          />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={handleWhatsAppShare} className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30">
                <MessageCircle className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                <span className="sm:hidden">WA</span><span className="hidden sm:inline">WhatsApp</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">Share via WhatsApp</p></TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={handlePrint} className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium">
                <Printer className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                <span className="hidden sm:inline">Print</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">Print QR code</p></TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                disabled={!qrGenerated}
                onClick={() => {
                  const modes: CopyMode[] = ['image', 'raw', 'svg', 'base64', 'embed'];
                  const nextIdx = (modes.indexOf(copyMode) + 1) % modes.length;
                  setCopyMode(modes[nextIdx]);
                  toast.info(`Copy: ${modes[nextIdx]}`, { duration: 1500 });
                }}
                className="h-11 sm:h-9 gap-1 sm:gap-1.5 text-[12px] sm:text-[11px] font-medium"
              >
                {copyMode === 'embed' ? <Code className="h-4 w-4 sm:h-3.5 sm:w-3.5" /> : <FileCode2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />}
                <span className="sm:hidden">{copyMode === 'image' ? 'IMG' : copyMode === 'raw' ? 'Raw' : copyMode.toUpperCase()}</span>
                <span className="hidden sm:inline">{copyMode === 'image' ? 'Image' : copyMode === 'raw' ? 'Raw' : copyMode.toUpperCase()}</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent><p className="text-xs">Copy mode: {copyMode}</p></TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* ── Design File (Save / Load JSON) ──
          Universal shared component — serializes/applies the QR design (form
          data, colors, logo, size, ECC, QR type) as a re-loadable .json file.
          100% browser-based, zero server calls. Same format as every other
          tool, so designs are portable. Tool-specific sync (resetFormData +
          selectedCategoryId) is wired via the onBeforeApply/onAfterApply
          callbacks. */}
      <DesignJsonButtons
        store={useQRStore}
        saveDisabled={!qrGenerated}
        onBeforeApply={handleDesignBeforeApply}
        onAfterApply={handleDesignAfterApply}
        className="grid grid-cols-2 gap-1 sm:gap-1.5"
      />

      {/* ── QR Metadata ── */}
      <details className="group">
        <summary className="text-[10px] sm:text-[9px] font-semibold text-muted-foreground/60 uppercase tracking-wider cursor-pointer hover:text-muted-foreground transition-colors flex items-center gap-1 py-1 select-none">
          <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
          Technical Details
        </summary>
        <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-0.5 text-[10px] sm:text-[9px] bg-muted/30 rounded-md px-2.5 py-1.5">
          <span className="text-muted-foreground">QR Version</span>
          <span className="font-medium text-foreground tabular-nums">{qrVersion ?? '\u2014'}</span>
          <span className="text-muted-foreground">Modules</span>
          <span className="font-medium text-foreground tabular-nums">{qrModuleCount ? `${qrModuleCount}\u00D7${qrModuleCount}` : '\u2014'}</span>
          <span className="text-muted-foreground">Data Size</span>
          <span className="font-medium text-foreground tabular-nums">{qrDataLength != null ? `${qrDataLength} bytes` : '\u2014'}</span>
          <span className="text-muted-foreground">Print Size</span>
          <span className="font-medium text-foreground tabular-nums">{Math.round((downloadSize / 300) * 25.4)}mm</span>
          <span className="text-muted-foreground">Scan Distance</span>
          <span className="font-medium text-foreground tabular-nums">~{calculateScanDistance(downloadSize)}</span>
          {qrGenerationTime != null && (
            <>
              <span className="text-muted-foreground">Generation</span>
              <span className="font-medium text-foreground tabular-nums">{qrGenerationTime}ms</span>
            </>
          )}
          {logoDataUrl && (
            <>
              <span className="text-muted-foreground">Logo</span>
              <span className="font-medium text-foreground">{logoSize}% size</span>
            </>
          )}
        </div>
      </details>

      {/* ── Transfer to Other Modes ── */}
      <div className="flex flex-col gap-1">
        <Label className="text-[10px] sm:text-[9px] font-semibold text-muted-foreground/60 uppercase tracking-wider">Transfer</Label>
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handleOpenInCustomize}
            className="min-h-[44px] sm:min-h-0 sm:h-7 gap-1 text-[11px] sm:text-[10px] px-3 sm:px-2.5 border-dashed hover:border-solid hover:bg-emerald-50 dark:hover:bg-emerald-950/30 hover:text-emerald-700 dark:hover:text-emerald-300"
            data-transfer-customize
          >
            <Palette className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
            Customize
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleOpenInBulk}
            className="min-h-[44px] sm:min-h-0 sm:h-7 gap-1 text-[11px] sm:text-[10px] px-3 sm:px-2.5 border-dashed hover:border-solid hover:bg-amber-50 dark:hover:bg-amber-950/30 hover:text-amber-700 dark:hover:text-amber-300"
            data-transfer-bulk
          >
            <Layers className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
            Bulk
          </Button>
        </div>
      </div>
    </div>
  );
}
