'use client';

/**
 * QREndless - QR Restyle Tool
 * Upload any styled QR → extract colors & data → generate new QR with your data
 *
 * REACTIVE UPDATE ARCHITECTURE (v3.0):
 * - Auto-regenerates QR preview on ANY parameter change (colors, styles, data)
 * - 350ms debounce prevents excessive re-generation during rapid edits
 * - Manual "Generate" button kept as force-refresh fallback
 * - QRShowcase always reflects current state — no stale original image
 *
 * Layout matches QR Generator download page exactly:
 * Desktop: 45/43% left (QR showcase, gradient, no scroll) + flex-1 right (controls, scrollable)
 * Mobile: 40vh QR top (no scroll) + rounded card overlay controls (scrollable)
 */

import { useRef, useState, useCallback, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  useRestyleStore,
  compileContent,
  type DotStyle,
  type CornerStyle,
  type CornerSquareStyle,
  type CornerDotStyle,
  type ErrorCorrection,
  type QuickType,
} from '@/lib/restyle-store';
import { type RestyleGradientType } from '@/lib/shared-types';

// ─── QR Code Styling Lazy Loader ───────────────────────────────────────────────
// Dynamically imports qr-code-styling once, cached for all subsequent calls.
let _qrCodeStyling: typeof import('qr-code-styling').default | null = null;
async function getQRCodeStyling() {
  if (!_qrCodeStyling) _qrCodeStyling = (await import('qr-code-styling')).default;
  return _qrCodeStyling;
}

import { generateQR } from '@/lib/qr-generator';
import { getScannerPool } from '@/lib/worker-pool';
import { DesignJsonButtons } from '@/components/shared/DesignJsonButtons';
import { UploadJsonButton } from '@/components/shared/UploadJsonButton';
import {
  ALLOWED_IMAGE_TYPES,
  MAX_FILE_SIZE,
} from '@/lib/scanner-store';
import {
  Upload,
  Palette,
  QrCode,
  Pipette,
  Download,
  Zap,
  Wrench,
  Plus,
  X,
  Copy,
  Check,
  RotateCcw,
  Link2,
  Type,
  User,
  Wifi,
  Mail,
  Phone,
  MessageSquare,
  Shield,
  CheckCircle2,
  Braces,
  Eye,
  Lock,
  Trash2,
  ChevronDown,
  ImageIcon,
  Edit3,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';

// ─── Color Extraction Engine ─────────────────────────────────────────────────

/**
 * Extract foreground and background colors from a QR code image.
 * Strategy:
 *   Background: sample top-left corner grid (likely quiet zone)
 *   Foreground: sample center of top-left finder pattern (dark area)
 */
function extractColors(
  imageData: ImageData,
  width: number,
  height: number
): { fg: string; bg: string } {
  const data = imageData.data;

  // Helper: get pixel RGB at (x, y)
  const getPixel = (x: number, y: number): [number, number, number] => {
    const idx = (y * width + x) * 4;
    return [data[idx], data[idx + 1], data[idx + 2]];
  };

  // Helper: average color of a rectangular region
  const avgColor = (
    x1: number, y1: number, x2: number, y2: number
  ): [number, number, number] => {
    let r = 0, g = 0, b = 0, count = 0;
    const step = Math.max(1, Math.floor((x2 - x1) / 10));
    for (let y = y1; y < y2; y += step) {
      for (let x = x1; x < x2; x += step) {
        const [pr, pg, pb] = getPixel(x, y);
        r += pr; g += pg; b += pb; count++;
      }
    }
    return count > 0
      ? [Math.round(r / count), Math.round(g / count), Math.round(b / count)]
      : [0, 0, 0];
  };

  // Helper: RGB to HEX
  const toHex = (r: number, g: number, b: number): string =>
    '#' + [r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('');

  // Background: top-left corner (quiet zone area)
  const bgSample = avgColor(0, 0, Math.min(width, 40), Math.min(height, 40));
  const bg = toHex(...bgSample);

  // Foreground: sample center of the image (likely finder pattern or dark module area)
  // QR finder patterns are at: top-left, top-right, bottom-left
  // We sample the center of the top-left finder pattern region
  const moduleSize = Math.max(1, Math.floor(Math.min(width, height) / 25));
  const fgCx = moduleSize * 4;
  const fgCy = moduleSize * 4;
  const fgSample = avgColor(
    Math.max(0, fgCx - moduleSize),
    Math.max(0, fgCy - moduleSize),
    Math.min(width, fgCx + moduleSize),
    Math.min(height, fgCy + moduleSize)
  );
  const fg = toHex(...fgSample);

  // Validate: fg should be darker than bg. If not, swap.
  const bgLum = bgSample[0] * 0.299 + bgSample[1] * 0.587 + bgSample[2] * 0.114;
  const fgLum = fgSample[0] * 0.299 + fgSample[1] * 0.587 + fgSample[2] * 0.114;
  if (fgLum > bgLum) {
    return { fg: bg, bg: fg };
  }

  return { fg, bg };
}

/**
 * Downscale image to max dimension for faster processing
 */
function downscaleImage(
  img: HTMLImageElement,
  maxDim: number
): { canvas: HTMLCanvasElement; width: number; height: number } {
  let w = img.naturalWidth;
  let h = img.naturalHeight;
  if (w > maxDim || h > maxDim) {
    const scale = maxDim / Math.max(w, h);
    w = Math.round(w * scale);
    h = Math.round(h * scale);
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
  }
  return { canvas, width: w, height: h };
}

// ─── Style DNA Extractor ─────────────────────────────────────────────────────

interface StyleDNA {
  dotStyle: DotStyle;
  cornerStyle: CornerStyle;
  cornerSquareStyle: CornerSquareStyle;
  cornerDotStyle: CornerDotStyle;
  fgColor: string;
  bgColor: string;
  gradientType: RestyleGradientType;
  gradientStartColor: string;
  gradientEndColor: string;
  gradientRotation: number;
  finderColor: string;
}

/**
 * Extract the visual DNA from an uploaded QR code image.
 * Analyzes actual pixel shapes to reverse-engineer dot style, corner style,
 * and exact foreground/background colors — not just random sampling.
 */
function extractStyleDNA(imageUrl: string, existingFg: string, existingBg: string): Promise<StyleDNA> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({
          dotStyle: 'rounded',
          cornerStyle: 'square',
          cornerSquareStyle: 'square',
          cornerDotStyle: 'square',
          fgColor: existingFg,
          bgColor: existingBg,
          gradientType: 'none',
          gradientStartColor: existingFg,
          gradientEndColor: existingFg,
          gradientRotation: 0,
          finderColor: existingFg,
        });
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);

      const imageData = ctx.getImageData(0, 0, w, h);
      const pixels = imageData.data;
      const size = Math.min(w, h);

      // ── 1. Color Extraction (precise) ──
      // Background: sample the top-left quiet zone (always background)
      const bgSamples: number[][] = [];
      for (let y = 2; y < Math.min(30, h); y += 3) {
        for (let x = 2; x < Math.min(30, w); x += 3) {
          const idx = (y * w + x) * 4;
          bgSamples.push([pixels[idx], pixels[idx + 1], pixels[idx + 2]]);
        }
      }
      // Average background color
      let bgR = 0, bgG = 0, bgB = 0;
      bgSamples.forEach(([r, g, b]) => { bgR += r; bgG += g; bgB += b; });
      const bgCount = bgSamples.length || 1;
      const bgColor = rgbToHex(Math.round(bgR / bgCount), Math.round(bgG / bgCount), Math.round(bgB / bgCount));

      // Foreground: sample the inner part of the top-left finder pattern (always dark)
      const moduleSize = Math.max(1, Math.floor(size / 25));
      const fgCx = Math.floor(moduleSize * 3.5);
      const fgCy = Math.floor(moduleSize * 3.5);
      const fgSamples: number[][] = [];
      for (let dy = -moduleSize; dy <= moduleSize; dy += 2) {
        for (let dx = -moduleSize; dx <= moduleSize; dx += 2) {
          const px = fgCx + dx;
          const py = fgCy + dy;
          if (px >= 0 && px < w && py >= 0 && py < h) {
            const idx = (py * w + px) * 4;
            fgSamples.push([pixels[idx], pixels[idx + 1], pixels[idx + 2]]);
          }
        }
      }
      // Use darkest cluster for foreground (avoid anti-aliased edge pixels)
      fgSamples.sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
      const darkHalf = fgSamples.slice(0, Math.max(1, Math.floor(fgSamples.length / 2)));
      let fgR = 0, fgG = 0, fgB = 0;
      darkHalf.forEach(([r, g, b]) => { fgR += r; fgG += g; fgB += b; });
      const fgCount = darkHalf.length || 1;
      const fgColor = rgbToHex(Math.round(fgR / fgCount), Math.round(fgG / fgCount), Math.round(fgB / fgCount));

      // Validate: fg should be darker than bg. If not, swap.
      const bgLum = bgR / bgCount * 0.299 + bgG / bgCount * 0.587 + bgB / bgCount * 0.114;
      const fgLum = fgR / fgCount * 0.299 + fgG / fgCount * 0.587 + fgB / fgCount * 0.114;
      const [finalFg, finalBg] = fgLum > bgLum ? [bgColor, fgColor] : [fgColor, bgColor];

      // ── 2. Corner Style Detection (Top-Left Finder Pattern) ──
      const cornerStyle = detectCornerStyleFromPixels(pixels, w, h, moduleSize, finalBg);

      // ── 3. Corner Dot Style Detection (Inner dot of finder pattern) ──
      const cornerDotStyle = detectCornerDotStyleFromPixels(pixels, w, h, moduleSize, finalBg);

      // ── 4. Dot Style Detection (Data area modules) ──
      const dotStyle = detectDotStyleFromPixels(pixels, w, h, moduleSize, finalFg, finalBg);

      // ── 5. Gradient Detection ──
      // Sample foreground color at different positions to detect gradients
      const sampleFgAt = (cx: number, cy: number, sampleRadius: number): [number, number, number] => {
        const samples: number[][] = [];
        for (let dy = -sampleRadius; dy <= sampleRadius; dy += 2) {
          for (let dx = -sampleRadius; dx <= sampleRadius; dx += 2) {
            const px = cx + dx;
            const py = cy + dy;
            if (px >= 0 && px < w && py >= 0 && py < h) {
              const idx = (py * w + px) * 4;
              const r = pixels[idx], g = pixels[idx + 1], b = pixels[idx + 2];
              // Only consider dark (foreground) pixels
              const lum = r * 0.299 + g * 0.587 + b * 0.114;
              const bgLum = bgR / bgCount * 0.299 + bgG / bgCount * 0.587 + bgB / bgCount * 0.114;
              if (Math.abs(lum - bgLum) > 40) {
                samples.push([r, g, b]);
              }
            }
          }
        }
        if (samples.length === 0) return [0, 0, 0];
        let sr = 0, sg = 0, sb = 0;
        samples.forEach(([r, g, b]) => { sr += r; sg += g; sb += b; });
        const sc = samples.length;
        return [Math.round(sr / sc), Math.round(sg / sc), Math.round(sb / sc)];
      };

      // Sample at key positions: top-left finder, top-right finder, bottom-left finder, center data
      const finderSampleRadius = Math.max(2, moduleSize);
      const tlColor = sampleFgAt(Math.floor(moduleSize * 3.5), Math.floor(moduleSize * 3.5), finderSampleRadius);
      const trColor = sampleFgAt(Math.floor(w - moduleSize * 3.5), Math.floor(moduleSize * 3.5), finderSampleRadius);
      const blColor = sampleFgAt(Math.floor(moduleSize * 3.5), Math.floor(h - moduleSize * 3.5), finderSampleRadius);
      const centerColor = sampleFgAt(Math.floor(w / 2), Math.floor(h / 2), finderSampleRadius);

      // Delta-E (simplified) between colors
      const colorDist = (a: [number, number, number], b: [number, number, number]): number => {
        const dR = a[0] - b[0], dG = a[1] - b[1], dB = a[2] - b[2];
        return Math.sqrt(dR * dR + dG * dG + dB * dB);
      };

      const topBottomDist = colorDist(tlColor, blColor) + colorDist(trColor, blColor);
      const leftRightDist = colorDist(tlColor, trColor) + colorDist(blColor, trColor);
      const cornersVsCenterDist = colorDist(tlColor, centerColor) + colorDist(trColor, centerColor) + colorDist(blColor, centerColor);

      let gradientType: RestyleGradientType = 'none';
      let gradientStartColor = finalFg;
      let gradientEndColor = finalFg;
      let gradientRotation = 0;

      // If any significant color variation is detected (Delta-E > 30), determine gradient type
      if (topBottomDist > 60 || leftRightDist > 60 || cornersVsCenterDist > 90) {
        if (cornersVsCenterDist > Math.max(topBottomDist, leftRightDist) * 0.8) {
          // Radial gradient — corners differ from center
          gradientType = 'radial';
          gradientStartColor = rgbToHex(...centerColor);
          gradientEndColor = rgbToHex(
            Math.round((tlColor[0] + trColor[0] + blColor[0]) / 3),
            Math.round((tlColor[1] + trColor[1] + blColor[1]) / 3),
            Math.round((tlColor[2] + trColor[2] + blColor[2]) / 3)
          );
          gradientRotation = 0;
        } else if (topBottomDist > leftRightDist) {
          // Linear vertical gradient
          gradientType = 'linear';
          gradientStartColor = rgbToHex(
            Math.round((tlColor[0] + trColor[0]) / 2),
            Math.round((tlColor[1] + trColor[1]) / 2),
            Math.round((tlColor[2] + trColor[2]) / 2)
          );
          gradientEndColor = rgbToHex(...blColor);
          gradientRotation = 180;
        } else {
          // Linear horizontal gradient
          gradientType = 'linear';
          gradientStartColor = rgbToHex(
            Math.round((tlColor[0] + blColor[0]) / 2),
            Math.round((tlColor[1] + blColor[1]) / 2),
            Math.round((tlColor[2] + blColor[2]) / 2)
          );
          gradientEndColor = rgbToHex(...trColor);
          gradientRotation = 0;
        }
      }

      // ── 6. Separate Finder Color Detection ──
      // Compare finder pattern area color vs data area color
      const finderAvgColor = sampleFgAt(Math.floor(moduleSize * 3.5), Math.floor(moduleSize * 3.5), finderSampleRadius);
      const dataAreaColor = sampleFgAt(Math.floor(w / 2), Math.floor(h / 2), finderSampleRadius);
      const finderDataDist = colorDist(finderAvgColor, dataAreaColor);
      let finderColor = finalFg;
      if (finderDataDist > 30) {
        // Finder patterns have a different color than data area
        finderColor = rgbToHex(...finderAvgColor);
      }

      resolve({
        dotStyle,
        cornerStyle,
        cornerSquareStyle: cornerStyle,
        cornerDotStyle,
        fgColor: finalFg,
        bgColor: finalBg,
        gradientType,
        gradientStartColor,
        gradientEndColor,
        gradientRotation,
        finderColor,
      });
    };
    img.onerror = () => {
      resolve({
        dotStyle: 'rounded',
        cornerStyle: 'square',
        cornerSquareStyle: 'square',
        cornerDotStyle: 'square',
        fgColor: existingFg,
        bgColor: existingBg,
        gradientType: 'none',
        gradientStartColor: existingFg,
        gradientEndColor: existingFg,
        gradientRotation: 0,
        finderColor: existingFg,
      });
    };
    img.src = imageUrl;
  });
}

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((c) => Math.max(0, Math.min(255, c)).toString(16).padStart(2, '0')).join('');
}

/** Check if a pixel is close to the background color (with tolerance for anti-aliasing) */
function isPixelBg(pixels: Uint8ClampedArray, x: number, y: number, w: number, bgColor: string, tolerance = 60): boolean {
  const idx = (y * w + x) * 4;
  const r = pixels[idx], g = pixels[idx + 1], b = pixels[idx + 2];
  // Parse bgColor
  const bgR = parseInt(bgColor.slice(1, 3), 16);
  const bgG = parseInt(bgColor.slice(3, 5), 16);
  const bgB = parseInt(bgColor.slice(5, 7), 16);
  const dist = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
  return dist < tolerance;
}

/** Detect the outer ring corner square style from the top-left finder pattern */
function detectCornerStyleFromPixels(
  pixels: Uint8ClampedArray, w: number, h: number, moduleSize: number, bgColor: string
): CornerSquareStyle {
  // The outer ring of the finder pattern starts at (0,0) and is 7 modules wide.
  // If corners are rounded, we'll see bg-colored pixels at the inner corners of the ring.
  // Check the inside corner of the outer ring (around module 6,6 going inward)
  const checkOffset = Math.floor(moduleSize * 5.5);
  const cornerPx = Math.floor(moduleSize * 0.45);

  // Check if the corner of the outer ring is rounded (bg shows at the corner)
  const isCornerRounded = isPixelBg(pixels, checkOffset, checkOffset, w, bgColor, 80);

  if (isCornerRounded) return 'extra-rounded';

  // Check for dot style - if the entire outer ring is circular
  const midRing = Math.floor(moduleSize * 3.5);
  const edgeOffset = Math.floor(moduleSize * 0.15);
  const isEdgeFaded = isPixelBg(pixels, edgeOffset, midRing, w, bgColor, 80) ||
                      isPixelBg(pixels, midRing, edgeOffset, w, bgColor, 80);
  if (isEdgeFaded) return 'dot';

  return 'square';
}

/** Detect the inner dot style inside the finder pattern */
function detectCornerDotStyleFromPixels(
  pixels: Uint8ClampedArray, w: number, h: number, moduleSize: number, bgColor: string
): CornerDotStyle {
  // The inner dot is centered at module (3,3) and is 3x3 modules.
  // Check if the corners of the inner dot are rounded
  const dotCenter = Math.floor(moduleSize * 3.5);
  const dotEdge = Math.floor(moduleSize * 2.2);
  const dotCorner = Math.floor(moduleSize * 0.35);

  // Check corners of the inner dot
  const cornerIsBg = isPixelBg(pixels, dotEdge + dotCorner, dotEdge + dotCorner, w, bgColor, 80);

  if (cornerIsBg) return 'dot';

  // Check for slightly rounded
  const slightRound = isPixelBg(pixels, dotEdge + Math.floor(dotCorner * 0.5), dotEdge + Math.floor(dotCorner * 0.5), w, bgColor, 80);
  if (slightRound) return 'extra-rounded';

  return 'square';
}

/** Detect dot style by analyzing data-area modules (avoiding finder patterns) */
function detectDotStyleFromPixels(
  pixels: Uint8ClampedArray, w: number, h: number, moduleSize: number, fgColor: string, bgColor: string
): DotStyle {
  // Sample data modules in the area between finder patterns
  // Data area starts around module 9 and goes to about module 16
  // We sample several modules and vote on the style

  const samples: DotStyle[] = [];
  const dataStart = moduleSize * 9;
  const dataEnd = moduleSize * 16;

  for (let row = dataStart; row < dataEnd && row < h; row += moduleSize) {
    for (let col = dataStart; col < dataEnd && col < w; col += moduleSize) {
      // Check the center pixel - is this a dark module?
      const centerIdx = ((row + Math.floor(moduleSize / 2)) * w + (col + Math.floor(moduleSize / 2))) * 4;
      const cr = pixels[centerIdx], cg = pixels[centerIdx + 1], cb = pixels[centerIdx + 2];
      const fgR = parseInt(fgColor.slice(1, 3), 16);
      const fgG = parseInt(fgColor.slice(3, 5), 16);
      const fgB = parseInt(fgColor.slice(5, 7), 16);
      const dist = Math.abs(cr - fgR) + Math.abs(cg - fgG) + Math.abs(cb - fgB);

      if (dist < 120) {
        // This is a dark (foreground) module - analyze its shape
        const style = analyzeModuleShape(pixels, w, col, row, moduleSize, bgColor);
        samples.push(style);
      }
    }
  }

  if (samples.length === 0) return 'rounded';

  // Vote: count occurrences
  const votes: Record<string, number> = {};
  samples.forEach((s) => { votes[s] = (votes[s] || 0) + 1; });

  // Return the most common style
  const sorted = Object.entries(votes).sort((a, b) => b[1] - a[1]);
  return sorted[0][0] as DotStyle;
}

/** Analyze the shape of a single QR module by checking corner pixels */
function analyzeModuleShape(
  pixels: Uint8ClampedArray, w: number, x: number, y: number, moduleSize: number, bgColor: string
): DotStyle {
  const pad = Math.floor(moduleSize * 0.2); // Padding from module edge
  const cornerOffset = Math.floor(moduleSize * 0.3); // How far into the corner to check

  // Four corners of the module
  const topLeft = isPixelBg(pixels, x + pad + cornerOffset, y + pad + cornerOffset, w, bgColor, 80);
  const topRight = isPixelBg(pixels, x + moduleSize - pad - cornerOffset, y + pad + cornerOffset, w, bgColor, 80);
  const botLeft = isPixelBg(pixels, x + pad + cornerOffset, y + moduleSize - pad - cornerOffset, w, bgColor, 80);
  const botRight = isPixelBg(pixels, x + moduleSize - pad - cornerOffset, y + moduleSize - pad - cornerOffset, w, bgColor, 80);

  const bgCorners = [topLeft, topRight, botLeft, botRight].filter(Boolean).length;

  // All corners bg → fully circular dot
  if (bgCorners >= 4) return 'dots';

  // 2-3 corners bg → extra-rounded
  if (bgCorners >= 2) return 'extra-rounded';

  // Check for classy / classy-rounded: only bottom corners or only top corners are bg
  if (topLeft && botLeft && !topRight && !botRight) return 'classy';
  if ((topLeft || topRight) && !(botLeft && botRight) && bgCorners >= 1) return 'classy-rounded';

  // 1 corner bg → rounded
  if (bgCorners >= 1) return 'rounded';

  // No corners bg → square
  return 'square';
}

// ─── Upload Zone Component (standalone, used in full-page empty state) ────────

function UploadZone() {
  const setOriginalImageUrl = useRestyleStore((s) => s.setOriginalImageUrl);
  const setExtractedData = useRestyleStore((s) => s.setExtractedData);
  const setEntryMode = useRestyleStore((s) => s.setEntryMode);
  const processing = useRestyleStore((s) => s.processing);
  const setProcessing = useRestyleStore((s) => s.setProcessing);
  const setOriginalStyleMap = useRestyleStore((s) => s.setOriginalStyleMap);
  const setFgColor = useRestyleStore((s) => s.setFgColor);
  const setBgColor = useRestyleStore((s) => s.setBgColor);
  const setDotStyle = useRestyleStore((s) => s.setDotStyle);
  const setCornerStyle = useRestyleStore((s) => s.setCornerStyle);
  const setCornerSquareStyle = useRestyleStore((s) => s.setCornerSquareStyle);
  const setCornerDotStyle = useRestyleStore((s) => s.setCornerDotStyle);
  const setGradientType = useRestyleStore((s) => s.setGradientType);
  const setGradientStartColor = useRestyleStore((s) => s.setGradientStartColor);
  const setGradientEndColor = useRestyleStore((s) => s.setGradientEndColor);
  const setGradientRotation = useRestyleStore((s) => s.setGradientRotation);
  const setFinderColor = useRestyleStore((s) => s.setFinderColor);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

  const processImage = useCallback(async (file: File) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error('Unsupported image format. Use PNG, JPG, WEBP, or SVG.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      toast.error(`File too large (max ${MAX_FILE_SIZE / 1024 / 1024}MB).`);
      return;
    }

    setProcessing(true);
    const objectUrl = URL.createObjectURL(file);

    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = objectUrl;
      });

      // Downscale for faster processing
      const { canvas, width, height } = downscaleImage(img, 800);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas not available');

      const imageData = ctx.getImageData(0, 0, width, height);

      // 1. Extract basic colors first (used as fallback for DNA extractor)
      const { fg, bg } = extractColors(imageData, width, height);

      // 2. Decode data using worker pool
      let decodedText: string | null = null;
      try {
        const pool = getScannerPool();
        await pool.preWarm();
        const results = await pool.scan(imageData, width, height, false);
        if (results.length > 0) {
          decodedText = results[0].content;
        }
      } catch (error) {
        // Worker pool might not be available, try BarcodeDetector
        console.warn('[RestyleApp] worker pool scan failed:', error);
        try {
          if ('BarcodeDetector' in window) {
            const bd = new BarcodeDetector({ formats: ['qr_code'] });
            const detected = await bd.detect(canvas);
            if (detected.length > 0 && detected[0].rawValue) {
              decodedText = detected[0].rawValue;
            }
          }
        } catch { /* fallback silently */ }
      }

      // 3. Extract the full Visual DNA (pixel-perfect style extraction)
      let imageUrlForDNA: string;
      try {
        imageUrlForDNA = canvas.toDataURL('image/png');
      } catch (error) { console.warn('[RestyleApp] canvas toDataURL failed:', error); imageUrlForDNA = objectUrl; }
      const styleDNA = await extractStyleDNA(imageUrlForDNA, fg, bg);

      // 4. Push extracted data + DNA to store (overrides basic color extraction)
      setExtractedData(decodedText, styleDNA.fgColor, styleDNA.bgColor);
      setFgColor(styleDNA.fgColor);
      setBgColor(styleDNA.bgColor);
      setDotStyle(styleDNA.dotStyle);
      setCornerStyle(styleDNA.cornerStyle);
      setCornerSquareStyle(styleDNA.cornerSquareStyle);
      setCornerDotStyle(styleDNA.cornerDotStyle);
      setGradientType(styleDNA.gradientType);
      setGradientStartColor(styleDNA.gradientStartColor);
      setGradientEndColor(styleDNA.gradientEndColor);
      setGradientRotation(styleDNA.gradientRotation);
      setFinderColor(styleDNA.finderColor);

      // Save the DNA map globally — immune to user typing or re-renders
      setOriginalStyleMap({
        dotStyle: styleDNA.dotStyle,
        cornerStyle: styleDNA.cornerStyle,
        cornerSquareStyle: styleDNA.cornerSquareStyle,
        cornerDotStyle: styleDNA.cornerDotStyle,
        gradientType: styleDNA.gradientType,
        gradientStartColor: styleDNA.gradientStartColor,
        gradientEndColor: styleDNA.gradientEndColor,
        gradientRotation: styleDNA.gradientRotation,
        logoUrl: null,
        logoScale: 0.4,
        logoPadding: 0.1,
        bgGradientType: 'none',
        bgGradientStartColor: styleDNA.bgColor,
        bgGradientEndColor: styleDNA.bgColor,
      });

      // 5. Set original image URL for preview
      setOriginalImageUrl(imageUrlForDNA);

      // 5. Smart auto-detect: if not standard format, switch to custom mode
      if (decodedText) {
        const isStandardFormat =
          /^https?:\/\//i.test(decodedText) ||
          /^mailto:/i.test(decodedText) ||
          /^tel:/i.test(decodedText) ||
          /^WIFI:/i.test(decodedText) ||
          /BEGIN:VCARD/i.test(decodedText) ||
          /^smsto:/i.test(decodedText);

        if (!isStandardFormat) {
          // Auto-switch to custom mode — original data shown in "Removed" section
          // Form stays empty for user to enter their new data
          setEntryMode('custom');
        }
      }

      if (decodedText) {
        toast.success('QR decoded & style locked!', {
          description: 'Style preserved. Enter your new data on the right.',
          duration: 3000,
        });
      } else {
        toast.warning('Could not decode QR data', {
          description: 'Style colors were extracted. Enter your own data on the right.',
          duration: 4000,
        });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to process image');
    } finally {
      setProcessing(false);
    }
  }, [setExtractedData, setOriginalImageUrl, setEntryMode, setProcessing, setOriginalStyleMap, setFgColor, setBgColor, setDotStyle, setCornerStyle, setCornerSquareStyle, setCornerDotStyle, setGradientType, setGradientStartColor, setGradientEndColor, setGradientRotation, setFinderColor]);

  // Paste support
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          e.preventDefault();
          const file = item.getAsFile();
          if (file && !processing) processImage(file);
          return;
        }
      }
    };
    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [processImage, processing]);

  return (
    <div className="rounded-2xl overflow-hidden relative aspect-[7/4] shadow-lg shadow-black/5 dark:shadow-black/10 bg-card border-0">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          const file = e.dataTransfer.files?.[0];
          if (file) processImage(file);
        }}
        onClick={() => !processing && fileInputRef.current?.click()}
        className={`
          absolute inset-0 flex flex-col items-center justify-center gap-2
          cursor-pointer transition-all duration-300 p-3 sm:p-5
          rounded-2xl border-2 border-dashed
          ${processing ? 'pointer-events-none cursor-wait' : ''}
          ${dragActive
            ? 'border-primary bg-primary/5 dark:bg-primary/10 scale-[1.005]'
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
        {processing ? (
          <div className="flex flex-col items-center gap-3 relative z-10">
            <div className="h-8 w-8 rounded-lg border-[2px] border-muted-foreground/15 border-t-primary animate-spin" />
            <div className="text-center">
              <p className="text-[11px] font-bold text-foreground">Analyzing...</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">Extracting style</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5 relative z-10">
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
                <Upload className="h-2 w-2 sm:h-2.5 sm:w-2.5 text-white" />
              </div>
            </motion.div>

            <div className="text-center">
              <p className="text-xs sm:text-sm font-bold text-foreground leading-snug">
                {dragActive ? 'Drop QR image here' : 'Drop QR image here, or browse'}
              </p>
              <div className="flex items-center justify-center gap-1 mt-1 text-[10px] sm:text-[11px] text-muted-foreground">
                <span>or paste</span>
                <kbd className="inline-flex items-center justify-center h-5 min-w-[20px] px-1 rounded border border-border bg-background text-[10px] font-mono font-medium text-foreground shadow-sm">Ctrl</kbd>
                <span className="text-muted-foreground/60">/</span>
                <kbd className="inline-flex items-center justify-center h-5 min-w-[20px] px-1 rounded border border-border bg-background text-[10px] font-mono font-medium text-foreground shadow-sm">⌘</kbd>
                <span className="text-muted-foreground/60">+</span>
                <kbd className="inline-flex items-center justify-center h-5 min-w-[20px] px-1 rounded border border-border bg-background text-[10px] font-mono font-medium text-foreground shadow-sm">V</kbd>
              </div>
              <p className="text-[10px] sm:text-[9px] text-muted-foreground/70 mt-1">
                Styled QR codes & screenshots
              </p>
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
    </div>
  );
}

// ─── QR Showcase (gradient background, no scroll — like Generator download page) ─

function QRShowcase() {
  const generatedQrDataUrl = useRestyleStore((s) => s.generatedQrDataUrl);
  const originalImageUrl = useRestyleStore((s) => s.originalImageUrl);
  const bgColor = useRestyleStore((s) => s.bgColor);
  const fgColor = useRestyleStore((s) => s.fgColor);
  const extractedFgColor = useRestyleStore((s) => s.extractedFgColor);
  const extractedBgColor = useRestyleStore((s) => s.extractedBgColor);
  const resetAll = useRestyleStore((s) => s.resetAll);
  const autoGenerating = useRestyleStore((s) => s.autoGenerating);

  const displayUrl = generatedQrDataUrl || originalImageUrl;
  const displayBgColor = generatedQrDataUrl ? bgColor : extractedBgColor;

  return (
    <div className="flex flex-col items-center justify-center w-full h-full relative overflow-hidden py-0 sm:py-4">
      {/* Reset button — top left */}
      <button
        onClick={resetAll}
        className="absolute top-3 left-3 z-20 h-9 w-9 sm:h-7 sm:w-7 rounded-lg bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center hover:bg-white/20 transition-colors min-w-[44px] sm:min-w-0 min-h-[44px] sm:min-h-0"
        aria-label="Start over"
      >
        <RotateCcw className="h-3.5 w-3.5 text-white/80" />
      </button>

      {/* Decorative glow orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-white/8 blur-3xl" />
        <div className="absolute -bottom-20 -right-20 w-64 h-64 rounded-full bg-primary-foreground/10 blur-3xl" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-primary-foreground/6 blur-3xl" />
      </div>

      {/* Top badges */}
      <div className="relative z-10 flex items-center gap-1.5 sm:gap-2 mb-2 sm:mb-3">
        <Badge className="bg-white/15 text-white border-white/20 backdrop-blur-sm text-[10px] sm:text-[10px]">
          <Edit3 className="h-3 w-3 mr-1" />
          STYLE EXTRACTED
        </Badge>
        {autoGenerating && (
          <Badge className="bg-amber-400/20 text-amber-100 border-amber-400/30 backdrop-blur-sm text-[10px] sm:text-[10px] animate-pulse">
            <RefreshCw className="h-3 w-3 mr-1" />
            UPDATING
          </Badge>
        )}
        {generatedQrDataUrl && !autoGenerating && (
          <Badge className="bg-emerald-400/20 text-emerald-100 border-emerald-400/30 backdrop-blur-sm text-[10px] sm:text-[10px]">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            LIVE
          </Badge>
        )}
        <Badge className="bg-primary-foreground/20 text-primary-foreground/80 border-primary-foreground/30 backdrop-blur-sm text-[10px] sm:text-[10px]">
          <Pipette className="h-3 w-3 mr-1" />
          {extractedFgColor}
        </Badge>
      </div>

      {/* QR Code container — fills available space, no scroll */}
      <div className="relative z-10 flex items-center justify-center w-full flex-1 min-h-0 px-3 sm:px-6">
        <div className="relative flex items-center justify-center overflow-hidden"
          style={{
            width: '70%',
            maxWidth: '380px',
            aspectRatio: '1',
          }}>

          {/* Semi-transparent dashed box (like Generator showcase) */}
          <div className="absolute inset-0 rounded-2xl backdrop-blur-sm transition-colors duration-200"
            style={{
              border: '2px dashed rgba(255,255,255,0.22)',
              backgroundColor: 'rgba(255,255,255,0.04)',
            }} />

          {/* QR Code — 88% of box */}
          <div className="relative flex items-center justify-center"
            style={{ width: '88%', height: '88%' }}>
            {/* Glow behind QR */}
            <div className="absolute inset-[-6px] rounded-2xl bg-white/5 blur-lg pointer-events-none" />

            {/* THE QR IMAGE — backgroundColor rendered HERE */}
            <div className="relative w-full h-full rounded-xl shadow-2xl shadow-black/20 overflow-hidden border border-white/20"
              style={{ backgroundColor: displayBgColor }}>
              {displayUrl ? (
                <img
                  src={displayUrl}
                  alt={generatedQrDataUrl ? 'Restyled QR code' : 'Original QR code'}
                  width={512}
                  height={512}
                  className="w-full h-full object-contain p-2 sm:p-3"
                  style={{ imageRendering: 'crisp-edges' }}
                  draggable={false}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <QrCode className="h-12 w-12 text-white/30" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom info strip */}
      <div className="relative z-10 flex items-center gap-2 mt-1 sm:mt-2">
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/15">
          <div className="h-3 w-3 rounded-full" style={{ backgroundColor: fgColor }} />
          <span className="text-[10px] font-medium text-white/70">FG: {fgColor}</span>
        </div>
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/15">
          <div className="h-3 w-3 rounded-full" style={{ backgroundColor: bgColor }} />
          <span className="text-[10px] font-medium text-white/70">BG: {bgColor}</span>
        </div>
      </div>
    </div>
  );
}

// ─── Right Panel: Customization & Generation ─────────────────────────────────

function RightPanel() {
  const entryMode = useRestyleStore((s) => s.entryMode);
  const setEntryMode = useRestyleStore((s) => s.setEntryMode);
  const quickType = useRestyleStore((s) => s.quickType);
  const setQuickType = useRestyleStore((s) => s.setQuickType);
  const fgColor = useRestyleStore((s) => s.fgColor);
  const setFgColor = useRestyleStore((s) => s.setFgColor);
  const bgColor = useRestyleStore((s) => s.bgColor);
  const setBgColor = useRestyleStore((s) => s.setBgColor);
  const dotStyle = useRestyleStore((s) => s.dotStyle);
  const setDotStyle = useRestyleStore((s) => s.setDotStyle);
  const cornerSquareStyle = useRestyleStore((s) => s.cornerSquareStyle);
  const setCornerSquareStyle = useRestyleStore((s) => s.setCornerSquareStyle);
  const cornerDotStyle = useRestyleStore((s) => s.cornerDotStyle);
  const setCornerDotStyle = useRestyleStore((s) => s.setCornerDotStyle);
  const gradientType = useRestyleStore((s) => s.gradientType);
  const setGradientType = useRestyleStore((s) => s.setGradientType);
  const gradientStartColor = useRestyleStore((s) => s.gradientStartColor);
  const setGradientStartColor = useRestyleStore((s) => s.setGradientStartColor);
  const gradientEndColor = useRestyleStore((s) => s.gradientEndColor);
  const setGradientEndColor = useRestyleStore((s) => s.setGradientEndColor);
  const gradientRotation = useRestyleStore((s) => s.gradientRotation);
  const setGradientRotation = useRestyleStore((s) => s.setGradientRotation);
  const finderColor = useRestyleStore((s) => s.finderColor);
  const setFinderColor = useRestyleStore((s) => s.setFinderColor);
  const logoUrl = useRestyleStore((s) => s.logoUrl);
  const setLogoUrl = useRestyleStore((s) => s.setLogoUrl);
  const logoScale = useRestyleStore((s) => s.logoScale);
  const setLogoScale = useRestyleStore((s) => s.setLogoScale);
  const logoPadding = useRestyleStore((s) => s.logoPadding);
  const setLogoPadding = useRestyleStore((s) => s.setLogoPadding);
  const errorCorrection = useRestyleStore((s) => s.errorCorrection);
  const setErrorCorrection = useRestyleStore((s) => s.setErrorCorrection);
  const generatedQrDataUrl = useRestyleStore((s) => s.generatedQrDataUrl);
  const setGeneratedQR = useRestyleStore((s) => s.setGeneratedQR);
  const processing = useRestyleStore((s) => s.processing);
  const extractedData = useRestyleStore((s) => s.extractedData);

  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [gradientOpen, setGradientOpen] = useState(false);
  const [logoOpen, setLogoOpen] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const autoGenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoGenAbortRef = useRef<boolean>(false);
  const setAutoGenerating = useRestyleStore((s) => s.setAutoGenerating);
  const autoGenerating = useRestyleStore((s) => s.autoGenerating);

  // Auto-open gradient section when a gradient is detected from DNA extraction
  useEffect(() => {
    if (gradientType !== 'none') {
      setGradientOpen(true);
    }
  }, [gradientType]);

  // ─── REACTIVE QR GENERATION ENGINE ────────────────────────────────────────
  // Auto-regenerates the QR preview whenever ANY visual or data parameter changes.
  // 350ms debounce prevents excessive re-generation during rapid slider/color edits.
  // Only runs after initial image upload + extraction is complete (processing === false).

  const originalImageUrl = useRestyleStore((s) => s.originalImageUrl);
  const urlData = useRestyleStore((s) => s.urlData);
  const textData = useRestyleStore((s) => s.textData);
  const vcardData = useRestyleStore((s) => s.vcardData);
  const wifiData = useRestyleStore((s) => s.wifiData);
  const emailData = useRestyleStore((s) => s.emailData);
  const phoneData = useRestyleStore((s) => s.phoneData);
  const smsData = useRestyleStore((s) => s.smsData);
  const entryMode_val = useRestyleStore((s) => s.entryMode);
  const quickType_val = useRestyleStore((s) => s.quickType);
  const customSchema = useRestyleStore((s) => s.customSchema);
  const customFormData = useRestyleStore((s) => s.customFormData);

  useEffect(() => {
    // Don't auto-generate before image upload/extraction is done
    if (!originalImageUrl || processing) return;

    // Clear any pending timer
    if (autoGenTimerRef.current) clearTimeout(autoGenTimerRef.current);

    // Debounce: 350ms for style-only changes, 500ms for data changes
    const debounceMs = 350;

    autoGenTimerRef.current = setTimeout(async () => {
      autoGenAbortRef.current = false;
      const store = useRestyleStore.getState();
      const content = compileContent(store);

      // No data = no QR to generate (but keep any existing preview)
      if (!content || !content.trim()) return;

      setAutoGenerating(true);
      try {
        if (autoGenAbortRef.current) return;

        const QRCodeStyling = await getQRCodeStyling();
        if (autoGenAbortRef.current) return;

        const styleMap = store.originalStyleMap;
        const dotType = store.dotStyle || styleMap?.dotStyle || 'rounded';
        const cornerSquareType = store.cornerSquareStyle || styleMap?.cornerSquareStyle || 'square';
        const cornerDotType = store.cornerDotStyle || styleMap?.cornerDotStyle || 'square';
        const useGradient = store.gradientType !== 'none';
        const activeFgColor = store.fgColor || styleMap?.gradientStartColor || '#000000';
        const activeBgColor = store.bgColor || styleMap?.bgGradientStartColor || '#ffffff';
        const activeFinderColor = store.finderColor || activeFgColor;

        const qrStyling = new QRCodeStyling({
          width: 1024,
          height: 1024,
          data: content,
          margin: 10,
          qrOptions: {
            errorCorrectionLevel: store.errorCorrection,
          },
          dotsOptions: {
            type: dotType as string,
            color: useGradient ? undefined : activeFgColor,
            gradient: useGradient ? {
              type: store.gradientType as 'linear' | 'radial',
              rotation: store.gradientRotation * (Math.PI / 180),
              colorStops: [
                { offset: 0, color: store.gradientStartColor },
                { offset: 1, color: store.gradientEndColor },
              ],
            } : undefined,
          },
          backgroundOptions: {
            color: activeBgColor,
          },
          cornersSquareOptions: {
            type: cornerSquareType as string,
            color: activeFinderColor,
          },
          cornersDotOptions: {
            type: cornerDotType as string,
            color: activeFinderColor,
          },
          image: store.logoUrl || undefined,
          imageOptions: {
            hideBackgroundDots: true,
            imageSize: store.logoScale,
            margin: store.logoPadding,
          },
        });

        const svgBlob = await qrStyling.getRawData('svg');
        const svgString = svgBlob ? await svgBlob.text() : null;

        const pngBlob = await qrStyling.getRawData('png');
        let dataUrl: string | null = null;
        if (pngBlob) {
          dataUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(pngBlob);
          });
        }

        if (autoGenAbortRef.current) return;

        if (dataUrl) {
          setGeneratedQR(dataUrl, svgString);
        }
      } catch (err) {
        if (autoGenAbortRef.current) return;
        logger.error('Auto-QR generation error:', err);
        // Fallback to basic generator
        try {
          const result = await generateQR(content, {
            errorCorrectionLevel: store.errorCorrection,
            width: 512,
            color: {
              dark: store.fgColor,
              light: store.bgColor,
            },
          });
          if (result.success && !autoGenAbortRef.current) {
            setGeneratedQR(result.dataUrl ?? null, result.svgString ?? null);
          }
        } catch (fallbackErr) {
          logger.error('Auto-QR fallback error:', fallbackErr);
        }
      } finally {
        setAutoGenerating(false);
      }
    }, debounceMs);

    return () => {
      // Cleanup: abort any in-flight generation on unmount or next effect run
      autoGenAbortRef.current = true;
      if (autoGenTimerRef.current) clearTimeout(autoGenTimerRef.current);
    };
  }, [
    // ─── Watch ALL parameters that should trigger a re-generation ───
    // Style params (colors, shapes, gradient)
    fgColor, bgColor, dotStyle, cornerSquareStyle, cornerDotStyle,
    gradientType, gradientStartColor, gradientEndColor, gradientRotation,
    finderColor, errorCorrection,
    // Logo params
    logoUrl, logoScale, logoPadding,
    // Data params (the content that gets encoded)
    urlData, textData, vcardData, wifiData, emailData, phoneData, smsData,
    entryMode_val, quickType_val, customSchema, customFormData,
    // Gate: only run after upload + extraction
    originalImageUrl, processing,
    // Setter (stable ref)
    setGeneratedQR,
  ]);

  // ─── Manual Generate (force-refresh, bypass debounce) ─────────────────────
  // Kept as a fallback button for cases where auto-gen misses an edge case,
  // or when the user wants explicit control.
  const handleGenerate = useCallback(async () => {
    // Abort any pending auto-generation
    autoGenAbortRef.current = true;
    if (autoGenTimerRef.current) clearTimeout(autoGenTimerRef.current);

    const store = useRestyleStore.getState();
    const content = compileContent(store);

    if (!content || !content.trim()) {
      toast.error('Enter some data first to generate a QR code');
      return;
    }

    setGenerating(true);
    try {
      const QRCodeStyling = await getQRCodeStyling();
      const styleMap = store.originalStyleMap;

      const dotType = store.dotStyle || styleMap?.dotStyle || 'rounded';
      const cornerSquareType = store.cornerSquareStyle || styleMap?.cornerSquareStyle || 'square';
      const cornerDotType = store.cornerDotStyle || styleMap?.cornerDotStyle || 'square';
      const useGradient = store.gradientType !== 'none';
      const activeFgColor = store.fgColor || styleMap?.gradientStartColor || '#000000';
      const activeBgColor = store.bgColor || styleMap?.bgGradientStartColor || '#ffffff';
      const activeFinderColor = store.finderColor || activeFgColor;

      const qrStyling = new QRCodeStyling({
        width: 1024,
        height: 1024,
        data: content,
        margin: 10,
        qrOptions: {
          errorCorrectionLevel: store.errorCorrection,
        },
        dotsOptions: {
          type: dotType as string,
          color: useGradient ? undefined : activeFgColor,
          gradient: useGradient ? {
            type: store.gradientType as 'linear' | 'radial',
            rotation: store.gradientRotation * (Math.PI / 180),
            colorStops: [
              { offset: 0, color: store.gradientStartColor },
              { offset: 1, color: store.gradientEndColor },
            ],
          } : undefined,
        },
        backgroundOptions: {
          color: activeBgColor,
        },
        cornersSquareOptions: {
          type: cornerSquareType as string,
          color: activeFinderColor,
        },
        cornersDotOptions: {
          type: cornerDotType as string,
          color: activeFinderColor,
        },
        image: store.logoUrl || undefined,
        imageOptions: {
          hideBackgroundDots: true,
          imageSize: store.logoScale,
          margin: store.logoPadding,
        },
      });

      const svgBlob = await qrStyling.getRawData('svg');
      const svgString = svgBlob ? await svgBlob.text() : null;

      const pngBlob = await qrStyling.getRawData('png');
      let dataUrl: string | null = null;
      if (pngBlob) {
        dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(pngBlob);
        });
      }

      if (dataUrl) {
        setGeneratedQR(dataUrl, svgString);
        toast.success('QR generated!', { duration: 2000 });
      } else {
        toast.error('Failed to generate styled QR code');
      }
    } catch (err) {
      logger.error('QR generation error:', err);
      try {
        const result = await generateQR(content, {
          errorCorrectionLevel: errorCorrection,
          width: 512,
          color: {
            dark: fgColor,
            light: bgColor,
          },
        });
        if (result.success) {
          setGeneratedQR(result.dataUrl ?? null, result.svgString ?? null);
          toast.success('QR generated (basic fallback)', { duration: 2000 });
        } else {
          toast.error(result.error || 'Failed to generate QR code');
        }
      } catch (error) {
        logger.error('QR generation failed:', error);
        toast.error('QR generation failed unexpectedly');
      }
    } finally {
      setGenerating(false);
      // Re-enable auto-gen after manual gen completes
      autoGenAbortRef.current = false;
    }
  }, [fgColor, bgColor, errorCorrection, setGeneratedQR, gradientType, gradientStartColor, gradientEndColor, gradientRotation, finderColor, logoUrl, logoScale, logoPadding, dotStyle, cornerSquareStyle, cornerDotStyle]);

  const handleDownload = useCallback(() => {
    if (!generatedQrDataUrl) return;
    const link = document.createElement('a');
    link.href = generatedQrDataUrl;
    link.download = 'restyled-qr.png';
    link.click();
  }, [generatedQrDataUrl]);

  const handleCopySvg = useCallback(async () => {
    const svgString = useRestyleStore.getState().generatedQrSvgString;
    if (!svgString) return;
    try {
      await navigator.clipboard.writeText(svgString);
      setCopied(true);
      toast.success('SVG copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.warn('[RestyleApp] copy SVG failed:', error);
      toast.error('Failed to copy SVG');
    }
  }, []);

  return (
    <div className="space-y-5">
      {/* Title — Data Replacement Focus */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <div className="h-6 w-6 rounded-md bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-sm">
            <Palette className="h-3 w-3 text-primary-foreground" />
          </div>
          <h3 className="text-sm font-bold text-foreground">Replace QR Data</h3>
        </div>
        <p className="text-[11px] sm:text-[10px] text-muted-foreground">Same style, new data — your QR design stays untouched</p>
      </div>

      {/* Editable Style Panel */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5">
          <p className="text-[11px] sm:text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Extracted Style</p>
          <Edit3 className="h-3 w-3 text-primary" />
        </div>
        <div className="p-3 rounded-lg bg-muted/30 border border-border/30 space-y-3">
          {/* Colors */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Colors</p>
            <div className="flex gap-3">
              <div className="flex items-center gap-2 flex-1">
                <label className="relative cursor-pointer">
                  <div className="h-6 w-6 rounded-md border border-border/40 shrink-0" style={{ backgroundColor: fgColor }} />
                  <input
                    type="color"
                    value={fgColor}
                    onChange={(e) => setFgColor(e.target.value)}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    aria-label="Foreground color"
                  />
                </label>
                <div className="min-w-0">
                  <p className="text-[10px] font-medium text-muted-foreground">Foreground</p>
                  <p className="text-[10px] font-mono text-foreground">{fgColor}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-1">
                <label className="relative cursor-pointer">
                  <div className="h-6 w-6 rounded-md border border-border/40 shrink-0" style={{ backgroundColor: bgColor }} />
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    aria-label="Background color"
                  />
                </label>
                <div className="min-w-0">
                  <p className="text-[10px] font-medium text-muted-foreground">Background</p>
                  <p className="text-[10px] font-mono text-foreground">{bgColor}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-1">
                <label className="relative cursor-pointer">
                  <div className="h-6 w-6 rounded-md border border-border/40 shrink-0" style={{ backgroundColor: finderColor }} />
                  <input
                    type="color"
                    value={finderColor}
                    onChange={(e) => setFinderColor(e.target.value)}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    aria-label="Finder pattern color"
                  />
                </label>
                <div className="min-w-0">
                  <p className="text-[10px] font-medium text-muted-foreground">Finder</p>
                  <p className="text-[9px] text-muted-foreground/70">Corner squares &amp; dots</p>
                </div>
              </div>
            </div>
          </div>

          {/* Gradient Section (collapsible) */}
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setGradientOpen(!gradientOpen)}
              className="flex items-center gap-1.5 w-full text-left"
            >
              <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Gradient</p>
              <ChevronDown className={`h-3 w-3 text-muted-foreground/50 transition-transform ${gradientOpen ? 'rotate-180' : ''}`} />
              {gradientType !== 'none' && (
                <Badge className="h-4 text-[8px] px-1.5 bg-primary/10 text-primary border-primary/20">{gradientType}</Badge>
              )}
            </button>
            {gradientOpen && (
              <div className="space-y-2 pl-0">
                <Select value={gradientType} onValueChange={(v) => setGradientType(v as RestyleGradientType)}>
                  <SelectTrigger className="h-8 text-[11px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None (Flat)</SelectItem>
                    <SelectItem value="linear">Linear</SelectItem>
                    <SelectItem value="radial">Radial</SelectItem>
                  </SelectContent>
                </Select>
                {gradientType !== 'none' && (
                  <>
                    <div className="flex gap-3">
                      <div className="flex items-center gap-2 flex-1">
                        <label className="relative cursor-pointer">
                          <div className="h-6 w-6 rounded-md border border-border/40 shrink-0" style={{ backgroundColor: gradientStartColor }} />
                          <input
                            type="color"
                            value={gradientStartColor}
                            onChange={(e) => setGradientStartColor(e.target.value)}
                            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                            aria-label="Gradient start color"
                          />
                        </label>
                        <div className="min-w-0">
                          <p className="text-[10px] font-medium text-muted-foreground">Start</p>
                          <p className="text-[10px] font-mono text-foreground">{gradientStartColor}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-1">
                        <label className="relative cursor-pointer">
                          <div className="h-6 w-6 rounded-md border border-border/40 shrink-0" style={{ backgroundColor: gradientEndColor }} />
                          <input
                            type="color"
                            value={gradientEndColor}
                            onChange={(e) => setGradientEndColor(e.target.value)}
                            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                            aria-label="Gradient end color"
                          />
                        </label>
                        <div className="min-w-0">
                          <p className="text-[10px] font-medium text-muted-foreground">End</p>
                          <p className="text-[10px] font-mono text-foreground">{gradientEndColor}</p>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <Label className="text-[10px] font-medium text-muted-foreground">Rotation</Label>
                        <span className="text-[10px] font-mono text-muted-foreground">{gradientRotation}°</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={360}
                        step={5}
                        value={gradientRotation}
                        onChange={(e) => setGradientRotation(Number(e.target.value))}
                        className="w-full h-1.5 bg-muted-foreground/15 rounded-full appearance-none cursor-pointer accent-primary"
                        aria-label="Gradient rotation"
                      />
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Dot & Corner styles (editable) */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Dot &amp; Corner Styles</p>
            <div className="flex gap-3">
              <div className="flex-1 space-y-0.5">
                <Label className="text-[9px] font-medium text-muted-foreground">Dot Style</Label>
                <Select value={dotStyle} onValueChange={(v) => setDotStyle(v as DotStyle)}>
                  <SelectTrigger className="h-7 text-[10px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="square">Square</SelectItem>
                    <SelectItem value="rounded">Rounded</SelectItem>
                    <SelectItem value="dots">Dots</SelectItem>
                    <SelectItem value="classy">Classy</SelectItem>
                    <SelectItem value="classy-rounded">Classy Rounded</SelectItem>
                    <SelectItem value="extra-rounded">Extra Rounded</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1 space-y-0.5">
                <Label className="text-[9px] font-medium text-muted-foreground">Corner Square</Label>
                <Select value={cornerSquareStyle} onValueChange={(v) => setCornerSquareStyle(v as CornerSquareStyle)}>
                  <SelectTrigger className="h-7 text-[10px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="square">Square</SelectItem>
                    <SelectItem value="dot">Dot</SelectItem>
                    <SelectItem value="extra-rounded">Extra Rounded</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1 space-y-0.5">
                <Label className="text-[9px] font-medium text-muted-foreground">Corner Dot</Label>
                <Select value={cornerDotStyle} onValueChange={(v) => setCornerDotStyle(v as CornerDotStyle)}>
                  <SelectTrigger className="h-7 text-[10px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="square">Square</SelectItem>
                    <SelectItem value="dot">Dot</SelectItem>
                    <SelectItem value="extra-rounded">Extra Rounded</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Logo Section (collapsible) */}
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setLogoOpen(!logoOpen)}
              className="flex items-center gap-1.5 w-full text-left"
            >
              <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Logo</p>
              <ChevronDown className={`h-3 w-3 text-muted-foreground/50 transition-transform ${logoOpen ? 'rotate-180' : ''}`} />
              {logoUrl && (
                <Badge className="h-4 text-[8px] px-1.5 bg-emerald-500/10 text-emerald-600 border-emerald-500/20">Active</Badge>
              )}
            </button>
            {logoOpen && (
              <div className="space-y-2 pl-0">
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => logoInputRef.current?.click()}
                    className="h-7 text-[10px] gap-1 flex-1"
                  >
                    <ImageIcon className="h-3 w-3" />
                    Upload Logo
                  </Button>
                  {logoUrl && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setLogoUrl(null)}
                      className="h-7 text-[10px] gap-1 text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-3 w-3" />
                      Remove
                    </Button>
                  )}
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.svg"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const url = URL.createObjectURL(file);
                        setLogoUrl(url);
                      }
                      e.target.value = '';
                    }}
                    className="hidden"
                    aria-hidden="true"
                  />
                </div>
                {logoUrl && (
                  <>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <Label className="text-[10px] font-medium text-muted-foreground">Scale</Label>
                        <span className="text-[10px] font-mono text-muted-foreground">{logoScale.toFixed(2)}</span>
                      </div>
                      <input
                        type="range"
                        min={0.1}
                        max={0.5}
                        step={0.05}
                        value={logoScale}
                        onChange={(e) => setLogoScale(Number(e.target.value))}
                        className="w-full h-1.5 bg-muted-foreground/15 rounded-full appearance-none cursor-pointer accent-primary"
                        aria-label="Logo scale"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <Label className="text-[10px] font-medium text-muted-foreground">Padding</Label>
                        <span className="text-[10px] font-mono text-muted-foreground">{logoPadding.toFixed(2)}</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={0.5}
                        step={0.05}
                        value={logoPadding}
                        onChange={(e) => setLogoPadding(Number(e.target.value))}
                        className="w-full h-1.5 bg-muted-foreground/15 rounded-full appearance-none cursor-pointer accent-primary"
                        aria-label="Logo padding"
                      />
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Original Data Info */}
      {extractedData && (
        <div className="space-y-1.5">
          <p className="text-[11px] sm:text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Original Data (Removed)</p>
          <div className="p-2.5 rounded-lg bg-orange-500/5 dark:bg-orange-500/10 border border-orange-500/15 dark:border-orange-500/20">
            <pre className="text-[10px] sm:text-[11px] font-mono text-orange-600/80 dark:text-orange-400/70 whitespace-pre-wrap break-all max-h-[60px] overflow-y-auto line-through">{extractedData.length > 200 ? extractedData.slice(0, 200) + '...' : extractedData}</pre>
          </div>
        </div>
      )}

      {/* Divider */}
      <div className="border-t border-border/30" />

      {/* Entry Mode Toggle */}
      <div className="flex gap-1.5 p-1 bg-muted/50 rounded-lg border border-border/30">
        <button
          onClick={() => setEntryMode('quick')}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold transition-all ${
            entryMode === 'quick'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
          }`}
        >
          <Zap className="h-3.5 w-3.5" />
          Quick Modes
        </button>
        <button
          onClick={() => setEntryMode('custom')}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold transition-all ${
            entryMode === 'custom'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
          }`}
        >
          <Wrench className="h-3.5 w-3.5" />
          Custom Schema
        </button>
      </div>

      {/* New Data Input */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5">
          <p className="text-[11px] sm:text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">New Data</p>
          <Trash2 className="h-3 w-3 text-orange-500/60" />
        </div>
        {entryMode === 'quick' ? (
          <QuickModeForm />
        ) : (
          <CustomSchemaForm />
        )}
      </div>

      {/* Error Correction */}
      <div className="space-y-1.5">
        <Label className="text-[11px] sm:text-[10px] font-medium text-muted-foreground">Error Correction</Label>
        <Select value={errorCorrection} onValueChange={(v) => setErrorCorrection(v as ErrorCorrection)}>
          <SelectTrigger className="h-10 sm:h-8 text-[11px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="L">Low (7%)</SelectItem>
            <SelectItem value="M">Medium (15%)</SelectItem>
            <SelectItem value="Q">Quartile (25%)</SelectItem>
            <SelectItem value="H">High (30%)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Auto-Update Status Indicator */}
      {originalImageUrl && (
        <div className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-muted/30 border border-border/30">
          {autoGenerating ? (
            <>
              <div className="h-3 w-3 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              <span className="text-[10px] font-medium text-primary">Updating preview...</span>
            </>
          ) : generatedQrDataUrl ? (
            <>
              <CheckCircle2 className="h-3 w-3 text-emerald-500" />
              <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">Preview auto-updates live</span>
            </>
          ) : (
            <>
              <QrCode className="h-3 w-3 text-muted-foreground/50" />
              <span className="text-[10px] font-medium text-muted-foreground">Enter data to see preview</span>
            </>
          )}
        </div>
      )}

      {/* Generate Button (force-refresh fallback) */}
      <Button
        onClick={handleGenerate}
        disabled={generating || processing || autoGenerating}
        variant="outline"
        className="w-full h-10 gap-2 text-sm font-semibold border-primary/30 hover:bg-primary/10"
      >
        {generating ? (
          <>
            <div className="h-4 w-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            Generating...
          </>
        ) : (
          <>
            <RefreshCw className="h-3.5 w-3.5" />
            Force Regenerate
          </>
        )}
      </Button>

      {/* Download & Actions (shown after generation) */}
      {generatedQrDataUrl && (
        <div className="space-y-3">
          <div className="border-t border-border/30" />
          <p className="text-[11px] sm:text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Download & Export</p>
          <div className="flex gap-2">
            <Button
              onClick={handleDownload}
              className="flex-1 gap-1.5 h-11 sm:h-9 text-xs font-semibold bg-primary text-primary-foreground min-h-[44px] sm:min-h-0"
            >
              <Download className="h-4 w-4" />
              PNG
            </Button>
            <Button
              onClick={handleCopySvg}
              variant="outline"
              className="flex-1 gap-1.5 h-11 sm:h-9 text-xs font-semibold min-h-[44px] sm:min-h-0"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              SVG
            </Button>
            <DesignJsonButtons store={useRestyleStore} size="sm" className="h-11 sm:h-9 text-xs min-h-[44px] sm:min-h-0" />
          </div>
        </div>
      )}

      {/* Security notice */}
      <div className="flex items-center justify-center gap-1.5 pt-2">
        <Shield className="h-3 w-3 text-muted-foreground/40" />
        <span className="text-[10px] sm:text-[9px] text-muted-foreground/40 font-medium">100% browser-based · Zero server processing</span>
      </div>
    </div>
  );
}

// ─── Quick Mode Form ─────────────────────────────────────────────────────────

const QUICK_TYPES: Array<{ type: QuickType; icon: React.ElementType; label: string }> = [
  { type: 'url', icon: Link2, label: 'URL' },
  { type: 'text', icon: Type, label: 'Text' },
  { type: 'vcard', icon: User, label: 'vCard' },
  { type: 'wifi', icon: Wifi, label: 'WiFi' },
  { type: 'email', icon: Mail, label: 'Email' },
  { type: 'phone', icon: Phone, label: 'Phone' },
  { type: 'sms', icon: MessageSquare, label: 'SMS' },
];

function QuickModeForm() {
  const quickType = useRestyleStore((s) => s.quickType);
  const setQuickType = useRestyleStore((s) => s.setQuickType);

  return (
    <div className="space-y-3">
      <p className="text-[11px] sm:text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Data Type</p>

      {/* Type Pills */}
      <div className="flex flex-wrap gap-1.5">
        {QUICK_TYPES.map(({ type, icon: Icon, label }) => (
          <button
            key={type}
            onClick={() => setQuickType(type)}
            className={`
              inline-flex items-center gap-1 px-3 py-2 sm:px-2.5 sm:py-1.5 rounded-full text-[11px] sm:text-[10px] font-semibold transition-all
              ${quickType === type
                ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                : 'bg-muted/50 text-muted-foreground hover:text-foreground hover:bg-muted border border-border/30'
              }
            `}
          >
            <Icon className="h-3 w-3" />
            {label}
          </button>
        ))}
      </div>

      {/* Form Fields */}
      <div className="space-y-2.5">
        <QuickTypeFields type={quickType} />
      </div>
    </div>
  );
}

function QuickTypeFields({ type }: { type: QuickType }) {
  const urlData = useRestyleStore((s) => s.urlData);
  const setUrlData = useRestyleStore((s) => s.setUrlData);
  const textData = useRestyleStore((s) => s.textData);
  const setTextData = useRestyleStore((s) => s.setTextData);
  const vcardData = useRestyleStore((s) => s.vcardData);
  const setVcardData = useRestyleStore((s) => s.setVcardData);
  const wifiData = useRestyleStore((s) => s.wifiData);
  const setWifiData = useRestyleStore((s) => s.setWifiData);
  const emailData = useRestyleStore((s) => s.emailData);
  const setEmailData = useRestyleStore((s) => s.setEmailData);
  const phoneData = useRestyleStore((s) => s.phoneData);
  const setPhoneData = useRestyleStore((s) => s.setPhoneData);
  const smsData = useRestyleStore((s) => s.smsData);
  const setSmsData = useRestyleStore((s) => s.setSmsData);

  const fieldClass = 'h-8 text-[11px]';

  switch (type) {
    case 'url':
      return (
        <div className="space-y-1.5">
          <Label className="text-[11px] sm:text-[10px] font-medium text-muted-foreground">Website URL</Label>
          <div className="relative">
            <Link2 className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/50" />
            <Input
              value={urlData}
              onChange={(e) => setUrlData(e.target.value)}
              placeholder="https://example.com"
              className={`${fieldClass} pl-8`}
            />
          </div>
        </div>
      );

    case 'text':
      return (
        <div className="space-y-1.5">
          <Label className="text-[11px] sm:text-[10px] font-medium text-muted-foreground">Text Content</Label>
          <textarea
            value={textData}
            onChange={(e) => setTextData(e.target.value)}
            placeholder="Enter any text..."
            className="w-full min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-[11px] placeholder:text-muted-foreground/50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-none"
          />
        </div>
      );

    case 'vcard':
      return (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-[10px] font-medium text-muted-foreground">First Name</Label>
              <Input value={vcardData.firstName} onChange={(e) => setVcardData({ firstName: e.target.value })} className={fieldClass} placeholder="John" />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] font-medium text-muted-foreground">Last Name</Label>
              <Input value={vcardData.lastName} onChange={(e) => setVcardData({ lastName: e.target.value })} className={fieldClass} placeholder="Doe" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-[10px] font-medium text-muted-foreground">Phone</Label>
              <Input value={vcardData.phone} onChange={(e) => setVcardData({ phone: e.target.value })} className={fieldClass} placeholder="+1234567890" />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] font-medium text-muted-foreground">Email</Label>
              <Input value={vcardData.email} onChange={(e) => setVcardData({ email: e.target.value })} className={fieldClass} placeholder="john@example.com" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-[10px] font-medium text-muted-foreground">Organization</Label>
              <Input value={vcardData.org} onChange={(e) => setVcardData({ org: e.target.value })} className={fieldClass} placeholder="Company" />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] font-medium text-muted-foreground">Website</Label>
              <Input value={vcardData.website} onChange={(e) => setVcardData({ website: e.target.value })} className={fieldClass} placeholder="https://..." />
            </div>
          </div>
        </div>
      );

    case 'wifi':
      return (
        <div className="space-y-2">
          <div className="space-y-1">
            <Label className="text-[10px] font-medium text-muted-foreground">Network Name (SSID)</Label>
            <Input value={wifiData.ssid} onChange={(e) => setWifiData({ ssid: e.target.value })} className={fieldClass} placeholder="MyNetwork" />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] font-medium text-muted-foreground">Password</Label>
            <Input value={wifiData.password} onChange={(e) => setWifiData({ password: e.target.value })} className={fieldClass} placeholder="Password" type="password" />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] font-medium text-muted-foreground">Encryption</Label>
            <Select value={wifiData.encryption} onValueChange={(v) => setWifiData({ encryption: v })}>
              <SelectTrigger className={`${fieldClass}`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="WPA">WPA/WPA2</SelectItem>
                <SelectItem value="WEP">WEP</SelectItem>
                <SelectItem value="nopass">None</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      );

    case 'email':
      return (
        <div className="space-y-2">
          <div className="space-y-1">
            <Label className="text-[10px] font-medium text-muted-foreground">Email Address</Label>
            <Input value={emailData.email} onChange={(e) => setEmailData({ email: e.target.value })} className={fieldClass} placeholder="user@example.com" />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] font-medium text-muted-foreground">Subject</Label>
            <Input value={emailData.subject} onChange={(e) => setEmailData({ subject: e.target.value })} className={fieldClass} placeholder="Hello" />
          </div>
        </div>
      );

    case 'phone':
      return (
        <div className="space-y-1.5">
          <Label className="text-[10px] font-medium text-muted-foreground">Phone Number</Label>
          <Input value={phoneData} onChange={(e) => setPhoneData(e.target.value)} className={fieldClass} placeholder="+1234567890" />
        </div>
      );

    case 'sms':
      return (
        <div className="space-y-2">
          <div className="space-y-1">
            <Label className="text-[10px] font-medium text-muted-foreground">Phone Number</Label>
            <Input value={smsData.phone} onChange={(e) => setSmsData({ phone: e.target.value })} className={fieldClass} placeholder="+1234567890" />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] font-medium text-muted-foreground">Message</Label>
            <Input value={smsData.message} onChange={(e) => setSmsData({ message: e.target.value })} className={fieldClass} placeholder="Hello!" />
          </div>
        </div>
      );

    default:
      return null;
  }
}

// ─── Custom Schema Form ──────────────────────────────────────────────────────

function CustomSchemaForm() {
  const customSchema = useRestyleStore((s) => s.customSchema);
  const customFormData = useRestyleStore((s) => s.customFormData);
  const removeCustomField = useRestyleStore((s) => s.removeCustomField);
  const updateCustomFormData = useRestyleStore((s) => s.updateCustomFormData);

  const [newLabel, setNewLabel] = useState('');

  // Pre-built quick-add templates (5 presets)
  const PRESET_FIELDS = [
    { label: 'URL', key: 'url', icon: Link2, placeholder: 'https://example.com' },
    { label: 'Email', key: 'email', icon: Mail, placeholder: 'user@gmail.com' },
    { label: 'Phone', key: 'phone', icon: Phone, placeholder: '+1234567890' },
    { label: 'Name', key: 'name', icon: User, placeholder: 'John Doe' },
    { label: 'ID', key: 'id', icon: Braces, placeholder: 'Enter ID...' },
  ] as const;

  function handleAddField() {
    const label = newLabel.trim();
    if (!label) return;
    const key = label.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_');
    const store = useRestyleStore.getState();
    if (store.customSchema.some((f) => f.key === key)) return;
    store.addCustomField(label, key);
    // Initialize empty form data so the row renders immediately
    store.updateCustomFormData(key, '');
    setNewLabel('');
  }

  function handleAddPreset(preset: { label: string; key: string }) {
    const store = useRestyleStore.getState();
    if (store.customSchema.some((f) => f.key === preset.key)) return;
    store.addCustomField(preset.label, preset.key);
    // Initialize empty form data so the row renders immediately
    store.updateCustomFormData(preset.key, '');
  }

  // Compute preview string - show what will actually be encoded in the QR
  const entryMode = useRestyleStore((s) => s.entryMode);
  const previewStr = useMemo(() => {
    if (entryMode !== 'custom') return '';
    return compileContent(useRestyleStore.getState());
  }, [entryMode, customSchema, customFormData]);

  return (
    <div className="space-y-3">
      <p className="text-[11px] sm:text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Custom Schema</p>

      {/* Quick Add Presets */}
      <div className="space-y-1.5">
        <p className="text-[10px] sm:text-[9px] font-medium text-muted-foreground/60 uppercase tracking-wider">Quick Add</p>
        {/* Row 1: URL, Email, Phone */}
        <div className="flex flex-wrap gap-1.5">
          {PRESET_FIELDS.slice(0, 3).map((preset) => {
            const Icon = preset.icon;
            const alreadyAdded = customSchema.some((f) => f.key === preset.key);
            return (
              <button
                key={preset.key}
                type="button"
                onClick={() => !alreadyAdded && handleAddPreset(preset)}
                disabled={alreadyAdded}
                className={`
                  inline-flex items-center gap-1 px-3 py-2 sm:px-2.5 sm:py-1.5 rounded-full text-[11px] sm:text-[10px] font-semibold transition-all
                  ${alreadyAdded
                    ? 'bg-primary/10 text-primary/40 border border-primary/10 cursor-default'
                    : 'bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-primary-foreground shadow-sm shadow-primary/10 cursor-pointer active:scale-95'
                  }
                `}
              >
                <Icon className="h-3 w-3" />
                {preset.label}
                {alreadyAdded && <Check className="h-2.5 w-2.5 ml-0.5" />}
              </button>
            );
          })}
        </div>
        {/* Row 2: Name, ID */}
        <div className="flex flex-wrap gap-1.5">
          {PRESET_FIELDS.slice(3).map((preset) => {
            const Icon = preset.icon;
            const alreadyAdded = customSchema.some((f) => f.key === preset.key);
            return (
              <button
                key={preset.key}
                type="button"
                onClick={() => !alreadyAdded && handleAddPreset(preset)}
                disabled={alreadyAdded}
                className={`
                  inline-flex items-center gap-1 px-3 py-2 sm:px-2.5 sm:py-1.5 rounded-full text-[11px] sm:text-[10px] font-semibold transition-all
                  ${alreadyAdded
                    ? 'bg-primary/10 text-primary/40 border border-primary/10 cursor-default'
                    : 'bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-primary-foreground shadow-sm shadow-primary/10 cursor-pointer active:scale-95'
                  }
                `}
              >
                <Icon className="h-3 w-3" />
                {preset.label}
                {alreadyAdded && <Check className="h-2.5 w-2.5 ml-0.5" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Field Input */}
      <div className="space-y-1.5">
        <p className="text-[10px] sm:text-[9px] font-medium text-muted-foreground/60 uppercase tracking-wider">Custom Field</p>
        <div className="flex gap-1.5">
          <Input
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddField(); } }}
            placeholder="Enter field name (e.g. Company, Address)"
            className="h-8 text-[11px] flex-1"
          />
          <button
            type="button"
            onClick={handleAddField}
            className="h-8 w-8 shrink-0 rounded-md flex items-center justify-center border border-input bg-background hover:bg-accent hover:text-accent-foreground transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Field Entries — each with label, input, and remove button */}
      {customSchema.length > 0 && (
      <div className="space-y-2">
        <p className="text-[10px] sm:text-[9px] font-medium text-muted-foreground/60 uppercase tracking-wider">Fields</p>
        {customSchema.map((field) => {
          // Find matching preset for smart placeholder
          const preset = PRESET_FIELDS.find((p) => p.key === field.key);
          return (
            <div key={field.key} className="flex items-end gap-1.5">
              <div className="flex-1 space-y-0.5">
                <Label className="text-[11px] sm:text-[10px] font-medium text-muted-foreground">{field.label}</Label>
                <Input
                  value={customFormData[field.key] || ''}
                  onChange={(e) => updateCustomFormData(field.key, e.target.value)}
                  placeholder={preset?.placeholder || `Enter ${field.label.toLowerCase()}...`}
                  className="h-8 text-[11px]"
                />
              </div>
              <button
                onClick={() => removeCustomField(field.key)}
                className="h-8 w-8 shrink-0 rounded-md flex items-center justify-center text-muted-foreground/50 hover:bg-destructive/10 hover:text-destructive transition-colors border border-border/30"
                title={`Remove ${field.label}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
      )}

      {/* Auto-Preview — only show when there's actual data */}
      {previewStr && previewStr.trim() && (
        <div className="space-y-1">
          <p className="text-[10px] sm:text-[9px] font-medium text-muted-foreground/60 uppercase tracking-wider">QR Content Preview</p>
          <pre className="p-2.5 rounded-lg bg-muted/40 border border-border/30 text-[11px] sm:text-[10px] font-mono text-foreground/70 whitespace-pre-wrap break-all max-h-[80px] overflow-y-auto">
            {previewStr}
          </pre>
        </div>
      )}
    </div>
  );
}

// ─── Main App Component ──────────────────────────────────────────────────────

export function RestyleApp() {
  const originalImageUrl = useRestyleStore((s) => s.originalImageUrl);

  // Pre-warm scanner pool on mount
  useEffect(() => {
    getScannerPool().preWarm();
  }, []);

  // No image uploaded: Full-page upload layout
  if (!originalImageUrl) {
    return (
      <div className="flex-1 flex flex-col min-h-0 relative">
        <div className="px-4 sm:px-6 pt-4 sm:pt-6 pb-4 overflow-y-auto scroll-smooth">
          <div className="max-w-lg mx-auto">
            {/* Header — Trust & Clarity */}
            <div className="text-center mb-4">
              <div className="inline-flex items-center gap-1.5 mb-2">
                <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-md shadow-primary/20"><Palette className="h-3.5 w-3.5 text-white" /></div>
                <h2 className="text-base sm:text-lg font-extrabold text-foreground tracking-tight">QR Restyle</h2>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">Upload any QR code — keep the style, replace the data. Same design, new content.</p>
              <div className="flex items-center justify-center gap-2 mt-2.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:py-0.5 rounded-full bg-primary/10 dark:bg-primary/20 text-[11px] sm:text-[10px] font-medium text-primary border border-primary/20 dark:border-primary/30"><Shield className="h-3 w-3 sm:h-2.5 sm:w-2.5" />100% Secure</span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:py-0.5 rounded-full bg-primary/10 dark:bg-primary/20 text-[11px] sm:text-[10px] font-medium text-primary border border-primary/20 dark:border-primary/30"><Zap className="h-3 w-3 sm:h-2.5 sm:w-2.5" />Instant</span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:py-0.5 rounded-full bg-primary/10 dark:bg-primary/20 text-[11px] sm:text-[10px] font-medium text-primary border border-primary/20 dark:border-primary/30"><Pipette className="h-3 w-3 sm:h-2.5 sm:w-2.5" />Style Extract</span>
              </div>
              <div className="flex justify-center mt-2">
                <UploadJsonButton store={useRestyleStore} label="Restyle" size="sm" className="text-[11px] sm:text-xs" />
              </div>
            </div>

            {/* Upload Zone */}
            <UploadZone />

            {/* How It Works — 3 Steps */}
            <div className="mt-3 space-y-2">
              <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-primary/5 dark:bg-primary/10 border border-primary/10 dark:border-primary/20">
                <div className="h-7 w-7 shrink-0 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-[11px] font-bold">1</div>
                <div>
                  <p className="text-[11px] font-semibold text-foreground">Upload QR Code</p>
                  <p className="text-[10px] text-muted-foreground">Any QR — styled, colored, or plain</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-muted/30 border border-border/20">
                <div className="h-7 w-7 shrink-0 rounded-full bg-muted-foreground/15 text-muted-foreground flex items-center justify-center text-[11px] font-bold">2</div>
                <div>
                  <p className="text-[11px] font-semibold text-foreground">Style Auto-Locked</p>
                  <p className="text-[10px] text-muted-foreground">Colors, dot style, corners — all preserved</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-muted/30 border border-border/20">
                <div className="h-7 w-7 shrink-0 rounded-full bg-muted-foreground/15 text-muted-foreground flex items-center justify-center text-[11px] font-bold">3</div>
                <div>
                  <p className="text-[11px] font-semibold text-foreground">Enter New Data & Download</p>
                  <p className="text-[10px] text-muted-foreground">Same look, different data — ready in seconds</p>
                </div>
              </div>
            </div>

            {/* Supported QR Types */}
            <div className="grid grid-cols-2 gap-2 mt-3">
              <div className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-primary/5 dark:bg-primary/10 border border-primary/10 dark:border-primary/20">
                <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-sm shadow-primary/20">
                  <QrCode className="h-5 w-5 text-white" />
                </div>
                <span className="text-[11px] sm:text-[10px] font-bold text-primary dark:text-foreground uppercase tracking-wider">Quick Modes</span>
                <span className="text-[10px] sm:text-[9px] text-primary/60 dark:text-primary/50 text-center leading-tight">URL · Text · vCard · WiFi</span>
              </div>
              <div className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-muted/40 border border-muted-foreground/10">
                <div className="h-10 w-10 rounded-lg bg-muted-foreground/10 flex items-center justify-center">
                  <Eye className="h-5 w-5 text-muted-foreground/40" />
                </div>
                <span className="text-[11px] sm:text-[10px] font-bold text-muted-foreground/60 uppercase tracking-wider">Custom Schema</span>
                <span className="text-[10px] sm:text-[9px] text-muted-foreground/50 text-center leading-tight">Email · Phone · SMS · Any</span>
              </div>
            </div>

            {/* Info Box — Style is preserved */}
            <div className="mt-3 p-2.5 sm:p-3 rounded-lg bg-primary/5 dark:bg-primary/10 border border-primary/15 dark:border-primary/20">
              <div className="flex items-start gap-2">
                <Lock className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                <p className="text-[10px] sm:text-[11px] text-primary/80 dark:text-primary/70 leading-relaxed">
                  Your QR style is <strong>100% locked</strong> — colors, dot shapes, corner styles all stay the same. Only the data inside gets replaced. Works with <strong>any QR type</strong>: URLs, vCards, WiFi, and more.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Image uploaded: Split layout (matching QR Generator download page exactly)
  // Desktop: 45/43% left (QR showcase, gradient, no scroll) + flex-1 right (controls, scrollable)
  // Mobile: 40vh QR top (no scroll) + rounded card overlay controls (scrollable)
  return (
    <div className="h-full flex flex-col lg:flex-row">
      {/* Left Panel — QR Showcase (gradient background, no scroll, overflow-hidden) */}
      <div className="hidden lg:flex lg:w-[45%] xl:w-[43%] flex-col relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
        <QRShowcase />
      </div>
      {/* Right Panel — Form Controls (subtle gradient, scrollable) */}
      <div className="hidden lg:flex flex-1 flex-col overflow-y-auto scroll-smooth bg-gradient-to-bl from-slate-50 via-white to-primary-gradient-to/30 dark:from-slate-950 dark:via-background dark:to-primary-gradient-to/10 relative">
        <div className="flex-1 flex flex-col justify-center px-8 xl:px-12 py-6">
          <RightPanel />
        </div>
      </div>
      {/* Mobile: QR stays visible at top, controls scroll below */}
      <div className="flex-1 min-h-0 flex flex-col lg:hidden">
        {/* QR area — 40% of viewport (consistent with QR Generator) */}
        <div className="shrink-0 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to relative overflow-hidden" style={{ height: '40vh' }}>
          <QRShowcase />
        </div>
        {/* Controls area — scrolls within remaining space */}
        <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth overscroll-contain bg-background rounded-t-[28px] sm:rounded-t-3xl -mt-5 relative z-10 shadow-[0_-4px_20px_rgba(0,0,0,0.1)]"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          <div className="px-4 sm:px-5 pt-4 sm:pt-5 pb-[max(7rem,env(safe-area-inset-bottom)+6rem)]">
            <RightPanel />
          </div>
        </div>
      </div>
    </div>
  );
}
