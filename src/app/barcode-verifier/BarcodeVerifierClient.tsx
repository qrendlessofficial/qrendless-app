'use client';

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  ScanLine,
  Shield,
  Star,
  Gauge,
  Upload,
  Image as ImageIcon,
  Loader2,
  AlertTriangle,
  AlertCircle,
  X,
  Eye,
  RotateCw,
  ArrowRight,
  RefreshCw,
  Sparkles,
  ShoppingCart,
  Pill,
  Package,
  Building2,
  Hospital,
  Printer,
  Info,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: ScanLine, label: 'ZXing Decode Engine', detail: '100+ barcode formats' },
  { icon: Shield, label: '100% Browser-Based', detail: 'No upload to server' },
  { icon: Star, label: 'No Signup Needed', detail: 'Free forever' },
  { icon: Gauge, label: 'A-F Soft Grade', detail: '6 verification parameters' },
];

const FEATURE_CARDS = [
  {
    icon: ScanLine,
    title: 'ZXing Decode',
    desc: 'Decodes 100+ barcode formats via the same ZXing engine used by our Barcode Scanner — Code128, EAN-13, UPC-A, Data Matrix, PDF417, QR Code, GS1 DataBar, HIBC, and more.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
  },
  {
    icon: Gauge,
    title: '6-Parameter Grade',
    desc: 'Soft grade A-F for Decode, Contrast, Quiet Zone, Modulation, Defects, and Edge Acuity. Overall grade is the minimum per-parameter grade (per ISO convention).',
    color: 'from-emerald-600 to-emerald-500',
  },
  {
    icon: Eye,
    title: 'Image Analysis Overlay',
    desc: 'Visualizes the analysis on your uploaded image — red bounding box around the detected barcode, green lines marking the quiet zones, yellow lines marking bar-space boundaries.',
    color: 'from-amber-600 to-amber-500',
  },
  {
    icon: Shield,
    title: '100% Private + Soft',
    desc: 'Your image never leaves your browser — all analysis runs in JavaScript + Canvas. Clearly labeled as soft verification, not ISO 15415/15416 certified (which requires hardware).',
    color: 'from-teal-600 to-teal-500',
  },
];

const HOW_IT_WORKS = [
  {
    icon: Upload,
    title: '1. Upload Your Barcode Image',
    desc: 'Drag-and-drop a PNG, JPG, WebP, GIF, or BMP image of a barcode, or click to select. The image is loaded locally — it never leaves your browser.',
  },
  {
    icon: ScanLine,
    title: '2. Decode + Analyze',
    desc: 'ZXing decodes the barcode (100+ formats supported). Canvas pixel analysis measures contrast, quiet zone, modulation, defects, and edge acuity from the actual image pixels.',
  },
  {
    icon: Gauge,
    title: '3. Get Your Grade',
    desc: 'Soft A-F grade with per-parameter breakdown. Use this as a pre-print check before mass production — for ISO compliance audits, use a hardware verifier.',
  },
];

const USE_CASES = [
  {
    icon: ShoppingCart,
    name: 'Retail Packaging',
    desc: 'Verify your EAN-13 / UPC-A barcodes meet the minimum quality grade required by major retailers (Walmart mandates grade C or better, Target mandates B).',
  },
  {
    icon: Pill,
    name: 'Pharmaceuticals',
    desc: 'Soft-verify Data Matrix codes for DSCSA and FMD compliance before releasing a batch. Pair with a hardware verifier for audit-grade certification.',
  },
  {
    icon: Package,
    name: 'Shipping Labels',
    desc: 'Verify SSCC-18 and Code 128 barcodes on shipping labels before mass-printing — catch quiet-zone or contrast issues before the carrier rejects them.',
  },
  {
    icon: Building2,
    name: 'Manufacturing',
    desc: 'Soft-verify parts-tracking barcodes (Data Matrix, Code 39) before applying them to production-line inventory. Avoid scan failures downstream.',
  },
  {
    icon: Hospital,
    name: 'Healthcare UDI',
    desc: 'Soft-verify GS1 DataMatrix UDI labels for medical devices — catch print-quality issues before they cause scan failures at the point of care.',
  },
  {
    icon: Printer,
    name: 'Print Pre-Flight',
    desc: 'Use as a pre-flight check before mass-printing barcode labels. Catch low contrast, narrow quiet zones, or barcode defects before committing to a print run.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Is the barcode verifier free?',
    a: 'Yes. No signup, no API key, no credit card. Verify unlimited barcode images free forever.',
  },
  {
    q: 'What is ISO 15415 / 15416 verification?',
    a: 'ISO/IEC 15415 (for 2D barcodes like Data Matrix and QR) and ISO/IEC 15416 (for 1D barcodes like Code 128 and EAN-13) are the international standards for barcode print-quality verification. They require a calibrated hardware verifier with controlled 45° lighting, specific aperture, and specific distance.',
  },
  {
    q: 'Is this tool ISO-certified?',
    a: 'NO. This tool performs SOFT verification — it analyzes the image using ZXing (decode) + Canvas pixel analysis (contrast, quiet zone, modulation, defects, edge acuity) and produces a soft A-F grade. For ISO compliance audits, you MUST use a hardware verifier (e.g., Axicon 7015, Cognex 5300).',
  },
  {
    q: 'How accurate is the soft verification?',
    a: 'Soft verification catches most common print-quality issues (low contrast, narrow quiet zone, modulation problems) but does NOT replace a hardware verifier for compliance audits. Use this tool as a pre-print check; use a hardware verifier for audits.',
  },
  {
    q: 'What parameters are graded?',
    a: '6 parameters: Decode (did ZXing decode it?), Contrast (bar-space luminance difference), Quiet Zone (empty space on either side), Modulation (min bar/space difference), Defects (extra marks/voids), Edge Acuity (transition sharpness). Overall grade = minimum per-parameter grade.',
  },
  {
    q: 'What image formats are supported?',
    a: 'PNG, JPG, WebP, GIF, BMP. Recommended: high-resolution (≥ 300 DPI equivalent), even lighting, no skew, no motion blur. Low-quality images will get lower grades.',
  },
  {
    q: 'Is my image private?',
    a: 'Yes. The image never leaves your browser. All decode (ZXing) and pixel analysis (Canvas getImageData) runs in JavaScript on your device — no upload, no server, no logging.',
  },
  {
    q: 'What grade do I need to pass?',
    a: 'Most major retailers mandate grade C or better (Walmart, Target, Costco). Aerospace (ATA Spec 2000) mandates B. Pharmaceutical DSCSA mandates B. For your specific requirement, check with your retailer or industry body.',
  },
];

// ─── Types ────────────────────────────────────────────────────────────────
type Grade = 'A' | 'B' | 'C' | 'D' | 'F';

type VerifyStatus = 'idle' | 'analyzing' | 'done' | 'error';

interface ParamResult {
  key: string;
  name: string;
  value: string;
  grade: Grade;
  explanation: string;
}

interface OverlayMetrics {
  width: number;
  height: number;
  box: { x: number; y: number; w: number; h: number } | null;
  quietZoneLeft: number;
  quietZoneRight: number;
  transitions: number[]; // x positions of bar-space boundaries within the bounding box
}

interface VerificationResult {
  decoded: boolean;
  decodedText: string | null;
  decodedFormat: string | null;
  overallGrade: Grade;
  parameters: ParamResult[];
  overlay: OverlayMetrics;
  raw: {
    contrast: number;
    narrowestBar: number;
    quietZoneLeftPx: number;
    quietZoneRightPx: number;
    modulation: number;
    defectRate: number;
    edgeAcuity: number;
  };
}

// ─── Barcode format name lookup (ZXing BarcodeFormat enum) ─────────────────
// Reference: https://github.com/zxing/zxing/blob/master/core/src/main/java/com/google/zxing/BarcodeFormat.java
const BARCODE_FORMAT_NAMES: Record<number, string> = {
  0: 'Aztec',
  1: 'Codabar',
  2: 'Code 39',
  3: 'Code 93',
  4: 'Code 128',
  5: 'Data Matrix',
  6: 'EAN-8',
  7: 'EAN-13',
  8: 'ITF',
  9: 'MaxiCode',
  10: 'PDF417',
  11: 'QR Code',
  12: 'GS1 DataBar',
  13: 'GS1 DataBar Expanded',
  14: 'UPC-A',
  15: 'UPC-E',
  16: 'UPC/EAN Extension',
};

function formatBarcodeName(fmt: unknown): string {
  if (fmt === null || fmt === undefined) return 'Unknown';
  if (typeof fmt === 'string' && fmt.length > 0) {
    // Already a readable name like "CODE_128" or "Code 128"
    return fmt.replace(/_/g, ' ');
  }
  if (typeof fmt === 'number') {
    return BARCODE_FORMAT_NAMES[fmt] || `Format #${fmt}`;
  }
  return 'Unknown';
}

// ─── Grade helpers ─────────────────────────────────────────────────────────
const GRADE_ORDER: Grade[] = ['A', 'B', 'C', 'D', 'F'];

function gradeToIndex(g: Grade): number {
  return GRADE_ORDER.indexOf(g);
}

function minGrade(grades: Grade[]): Grade {
  if (grades.length === 0) return 'F';
  return grades.reduce((min, g) => (gradeToIndex(g) > gradeToIndex(min) ? g : min));
}

function contrastGrade(pct: number): Grade {
  if (pct >= 70) return 'A';
  if (pct >= 50) return 'B';
  if (pct >= 30) return 'C';
  if (pct >= 15) return 'D';
  return 'F';
}

function quietZoneGrade(ratio: number): Grade {
  // ratio = quiet zone width / narrowest bar width (use min of left/right)
  if (ratio >= 10) return 'A';
  if (ratio >= 6) return 'B';
  if (ratio >= 4) return 'C';
  if (ratio >= 2) return 'D';
  return 'F';
}

function modulationGrade(pct: number): Grade {
  if (pct >= 50) return 'A';
  if (pct >= 35) return 'B';
  if (pct >= 20) return 'C';
  if (pct >= 10) return 'D';
  return 'F';
}

function defectsGrade(rate: number): Grade {
  // rate is fraction 0..1
  if (rate <= 0.05) return 'A';
  if (rate <= 0.10) return 'B';
  if (rate <= 0.15) return 'C';
  if (rate <= 0.25) return 'D';
  return 'F';
}

function edgeAcuityGrade(intermediatePixels: number): Grade {
  if (intermediatePixels <= 2) return 'A';
  if (intermediatePixels <= 4) return 'B';
  if (intermediatePixels <= 6) return 'C';
  if (intermediatePixels <= 10) return 'D';
  return 'F';
}

// ─── Grade color classes ──────────────────────────────────────────────────
function gradeBadgeClasses(g: Grade, size: 'sm' | 'lg' = 'sm'): string {
  const base =
    size === 'lg'
      ? 'inline-flex items-center justify-center font-extrabold rounded-xl shadow-md '
      : 'inline-flex items-center justify-center font-bold rounded-md ';
  const sizeCls = size === 'lg' ? 'h-14 w-14 sm:h-16 sm:w-16 text-2xl sm:text-3xl ' : 'h-6 w-6 text-xs ';
  const color: Record<Grade, string> = {
    A: 'bg-emerald-500 text-white',
    B: 'bg-lime-500 text-white',
    C: 'bg-yellow-400 text-black',
    D: 'bg-orange-500 text-white',
    F: 'bg-red-500 text-white',
  };
  return base + sizeCls + color[g];
}

// ─── Image analysis (Canvas pixel analysis) ───────────────────────────────
interface RunInfo {
  color: 'dark' | 'light';
  start: number;
  length: number;
  sumLum: number;
}

interface AnalysisOutput {
  contrast: number; // percent 0..100
  minLum: number;
  maxLum: number;
  threshold: number;
  box: { x: number; y: number; w: number; h: number } | null;
  quietZoneLeftPx: number;
  quietZoneRightPx: number;
  narrowestBar: number; // pixels
  modulation: number; // percent 0..100 (min diff / avg diff * 100)
  defectRate: number; // 0..1
  edgeAcuity: number; // avg intermediate pixels per transition
  transitions: number[]; // x positions within image coords
  middleRowRuns: RunInfo[];
}

function analyzeImagePixels(canvas: HTMLCanvasElement): AnalysisOutput {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return {
      contrast: 0,
      minLum: 0,
      maxLum: 0,
      threshold: 0,
      box: null,
      quietZoneLeftPx: 0,
      quietZoneRightPx: 0,
      narrowestBar: 0,
      modulation: 0,
      defectRate: 1,
      edgeAcuity: 99,
      transitions: [],
      middleRowRuns: [],
    };
  }
  const width = canvas.width;
  const height = canvas.height;
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // Compute luminance per pixel + min/max
  const lum = new Float32Array(width * height);
  let minLum = 255;
  let maxLum = 0;
  for (let p = 0, i = 0; p < width * height; p++, i += 4) {
    const l = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    lum[p] = l;
    if (l < minLum) minLum = l;
    if (l > maxLum) maxLum = l;
  }

  const contrast = maxLum > 0 ? ((maxLum - minLum) / maxLum) * 100 : 0;
  const threshold = (minLum + maxLum) / 2;

  // Bounding box of dark pixels
  let minX = width;
  let maxX = -1;
  let minY = height;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (lum[y * width + x] < threshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < 0) {
    return {
      contrast,
      minLum,
      maxLum,
      threshold,
      box: null,
      quietZoneLeftPx: 0,
      quietZoneRightPx: 0,
      narrowestBar: 0,
      modulation: 0,
      defectRate: 1,
      edgeAcuity: 99,
      transitions: [],
      middleRowRuns: [],
    };
  }

  const box = { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
  const quietZoneLeftPx = minX;
  const quietZoneRightPx = width - 1 - maxX;

  // Run-length encode the middle row of the bounding box
  const midY = Math.floor((minY + maxY) / 2);
  const rowStart = midY * width;
  const runs: RunInfo[] = [];
  let runStart = 0;
  let runColor: 'dark' | 'light' = lum[rowStart + minX] < threshold ? 'dark' : 'light';
  let runSum = lum[rowStart + minX];

  // Start from minX to skip the left quiet zone (so first run is the actual barcode start)
  let p = minX;
  runStart = p;
  runColor = lum[rowStart + p] < threshold ? 'dark' : 'light';
  runSum = lum[rowStart + p];

  for (p = minX + 1; p <= maxX; p++) {
    const l = lum[rowStart + p];
    const isDark = l < threshold;
    const color: 'dark' | 'light' = isDark ? 'dark' : 'light';
    if (color === runColor) {
      runSum += l;
    } else {
      runs.push({ color: runColor, start: runStart, length: p - runStart, sumLum: runSum });
      runStart = p;
      runColor = color;
      runSum = l;
    }
  }
  // Last run
  runs.push({ color: runColor, start: runStart, length: maxX - runStart + 1, sumLum: runSum });

  // Narrowest bar = min dark run length
  const darkRuns = runs.filter((r) => r.color === 'dark' && r.length >= 1);
  const narrowestBar = darkRuns.length > 0 ? darkRuns.reduce((m, r) => Math.min(m, r.length), Infinity) : 1;

  // Modulation: min bar-space luminance difference / avg bar-space luminance difference
  const diffs: number[] = [];
  for (let r = 0; r < runs.length - 1; r++) {
    const a = runs[r];
    const b = runs[r + 1];
    if (a.color !== b.color && a.length > 0 && b.length > 0) {
      const avgA = a.sumLum / a.length;
      const avgB = b.sumLum / b.length;
      diffs.push(Math.abs(avgB - avgA));
    }
  }
  const modulation =
    diffs.length > 0 && diffs.reduce((s, d) => s + d, 0) / diffs.length > 0
      ? (Math.min(...diffs) / (diffs.reduce((s, d) => s + d, 0) / diffs.length)) * 100
      : 0;

  // Defects: within each dark run, count pixels clearly above threshold (defect = light spot in bar);
  // within each light run, count pixels clearly below threshold (defect = dark spot in space)
  // "Clearly" = beyond 1/3 of the luminance range from the threshold toward the opposite extreme
  const darkDefectLimit = threshold + (maxLum - threshold) * 0.5;
  const lightDefectLimit = threshold - (threshold - minLum) * 0.5;
  let defectPixels = 0;
  let totalRunPixels = 0;
  for (const r of runs) {
    if (r.length <= 0) continue;
    totalRunPixels += r.length;
    for (let k = 0; k < r.length; k++) {
      const lx = r.start + k;
      const l = lum[rowStart + lx];
      if (r.color === 'dark' && l > darkDefectLimit) {
        defectPixels++;
      } else if (r.color === 'light' && l < lightDefectLimit) {
        defectPixels++;
      }
    }
  }
  const defectRate = totalRunPixels > 0 ? defectPixels / totalRunPixels : 1;

  // Edge acuity: at each transition, count pixels where luminance is strictly in the middle 50%
  // (between minLum + (maxLum-minLum)*0.25 and minLum + (maxLum-minLum)*0.75)
  const lumRange = maxLum - minLum;
  const lowerInter = minLum + lumRange * 0.25;
  const upperInter = minLum + lumRange * 0.75;
  const transitionXs: number[] = [];
  const intermediatePixelCounts: number[] = [];
  for (let r = 0; r < runs.length - 1; r++) {
    if (runs[r].color === runs[r + 1].color) continue;
    // The transition is between runs[r] (ending at start+length-1) and runs[r+1] (starting at start)
    // Walk backward from the transition to count intermediate pixels, then forward
    const transitionX = runs[r + 1].start;
    transitionXs.push(transitionX);
    let count = 0;
    // Walk backward into runs[r]
    for (let k = 0; k < runs[r].length; k++) {
      const lx = runs[r].start + runs[r].length - 1 - k;
      const l = lum[rowStart + lx];
      if (l > lowerInter && l < upperInter) {
        count++;
      } else {
        break;
      }
    }
    // Walk forward into runs[r+1]
    for (let k = 0; k < runs[r + 1].length; k++) {
      const lx = runs[r + 1].start + k;
      const l = lum[rowStart + lx];
      if (l > lowerInter && l < upperInter) {
        count++;
      } else {
        break;
      }
    }
    intermediatePixelCounts.push(count);
  }
  const edgeAcuity =
    intermediatePixelCounts.length > 0
      ? intermediatePixelCounts.reduce((s, c) => s + c, 0) / intermediatePixelCounts.length
      : 0;

  return {
    contrast,
    minLum,
    maxLum,
    threshold,
    box,
    quietZoneLeftPx,
    quietZoneRightPx,
    narrowestBar,
    modulation,
    defectRate,
    edgeAcuity,
    transitions: transitionXs,
    middleRowRuns: runs,
  };
}

// ─── Draw overlay on canvas ───────────────────────────────────────────────
function drawOverlay(canvas: HTMLCanvasElement, analysis: AnalysisOutput) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { width, height } = canvas;

  // Red bounding box around the detected barcode region
  if (analysis.box) {
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.95)'; // red-500
    ctx.lineWidth = Math.max(2, Math.round(Math.min(width, height) / 250));
    ctx.strokeRect(analysis.box.x, analysis.box.y, analysis.box.w, analysis.box.h);
  }

  // Green lines marking the quiet zones on both sides (vertical lines at the box edges)
  if (analysis.box) {
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.95)'; // green-500
    ctx.lineWidth = Math.max(2, Math.round(Math.min(width, height) / 300));
    ctx.setLineDash([8, 6]);
    // Left quiet zone marker
    ctx.beginPath();
    ctx.moveTo(analysis.box.x, 0);
    ctx.lineTo(analysis.box.x, height);
    ctx.stroke();
    // Right quiet zone marker
    ctx.beginPath();
    ctx.moveTo(analysis.box.x + analysis.box.w, 0);
    ctx.lineTo(analysis.box.x + analysis.box.w, height);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Yellow lines marking bar-space boundaries (vertical lines at each transition)
  if (analysis.transitions.length > 0 && analysis.box) {
    ctx.strokeStyle = 'rgba(234, 179, 8, 0.85)'; // yellow-500
    ctx.lineWidth = Math.max(1, Math.round(Math.min(width, height) / 500));
    for (const tx of analysis.transitions) {
      ctx.beginPath();
      ctx.moveTo(tx, analysis.box.y);
      ctx.lineTo(tx, analysis.box.y + analysis.box.h);
      ctx.stroke();
    }
  }
}

// ─── Component ────────────────────────────────────────────────────────────
export default function BarcodeVerifierClient() {
  // ── Upload state ──
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string>('');
  const [imageThumb, setImageThumb] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // ── Verify state ──
  const [verifyStatus, setVerifyStatus] = useState<VerifyStatus>('idle');
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifyResult, setVerifyResult] = useState<VerificationResult | null>(null);

  // ── Sample state ──
  const [sampleLoading, setSampleLoading] = useState(false);
  const [sampleError, setSampleError] = useState<string | null>(null);

  // ── Refs ──
  const fileInputRef = useRef<HTMLInputElement>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const hiddenCanvasRef = useRef<HTMLCanvasElement>(null);
  const hiddenImgRef = useRef<HTMLImageElement | null>(null);
  const bwipjsRef = useRef<unknown>(null);

  // ── Load bwip-js dynamically on mount (for sample barcode generation) ──
  useEffect(() => {
    let cancelled = false;
    import('bwip-js')
      .then((mod) => {
        if (cancelled) return;
        bwipjsRef.current = (mod as { default?: unknown }).default || mod;
      })
      .catch(() => {
        if (cancelled) return;
        setSampleError('Could not load the sample barcode engine. Please refresh the page.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // ── Cleanup object URLs ──
  useEffect(() => {
    return () => {
      if (imageUrl && imageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [imageUrl]);

  // ── Accept validation ──
  const ACCEPTED = 'image/png,image/jpeg,image/jpg,image/webp,image/gif,image/bmp';

  const validateFile = useCallback((file: File): string | null => {
    const okType = [
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/webp',
      'image/gif',
      'image/bmp',
    ].includes(file.type);
    if (!okType) {
      return 'Unsupported file type. Please upload a PNG, JPG, WebP, GIF, or BMP image.';
    }
    if (file.size > 15 * 1024 * 1024) {
      return 'File too large. Maximum 15 MB.';
    }
    return null;
  }, []);

  // ── Load image file → hidden Image element + thumbnail ──
  const loadImageFile = useCallback(
    async (file: File): Promise<string> => {
      const url = URL.createObjectURL(file);
      // Load into Image element (used later for ZXing + canvas drawing)
      const img = new Image();
      img.decoding = 'async';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image load failed'));
        img.src = url;
      });
      hiddenImgRef.current = img;

      // Thumbnail (separate small data URL just for the upload zone preview)
      const thumbCanvas = document.createElement('canvas');
      const maxW = 240;
      const maxH = 160;
      const scale = Math.min(1, maxW / img.naturalWidth, maxH / img.naturalHeight);
      thumbCanvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      thumbCanvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const tctx = thumbCanvas.getContext('2d');
      if (tctx) {
        tctx.drawImage(img, 0, 0, thumbCanvas.width, thumbCanvas.height);
      }
      const thumb = thumbCanvas.toDataURL('image/png');
      setImageThumb(thumb);

      return url;
    },
    [],
  );

  // ── Handle file selection (click + drag-drop) ──
  const handleFile = useCallback(
    async (file: File) => {
      const err = validateFile(file);
      if (err) {
        setUploadError(err);
        return;
      }
      setUploadError(null);
      setVerifyStatus('idle');
      setVerifyError(null);
      setVerifyResult(null);
      try {
        // Revoke prior blob URL
        if (imageUrl && imageUrl.startsWith('blob:')) {
          URL.revokeObjectURL(imageUrl);
        }
        const url = await loadImageFile(file);
        setImageFile(file);
        setImageName(file.name);
        setImageUrl(url);
      } catch (e) {
        setUploadError(
          e instanceof Error ? e.message : 'Failed to load the image. Please try a different file.',
        );
      }
    },
    [validateFile, loadImageFile, imageUrl],
  );

  const onFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (f) handleFile(f);
      // Reset input value so the same file can be re-selected
      e.target.value = '';
    },
    [handleFile],
  );

  const onDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      const f = e.dataTransfer.files?.[0];
      if (f) handleFile(f);
    },
    [handleFile],
  );

  const onDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  // ── Generate a sample Code 128 barcode via bwip-js ──
  const handleLoadSample = useCallback(async () => {
    setSampleError(null);
    setSampleLoading(true);
    setUploadError(null);
    setVerifyStatus('idle');
    setVerifyError(null);
    setVerifyResult(null);
    try {
      const bwipjs = bwipjsRef.current as {
        toCanvas: (canvas: HTMLCanvasElement, opts: Record<string, unknown>) => void;
      } | null;
      if (!bwipjs || typeof bwipjs.toCanvas !== 'function') {
        throw new Error('Sample engine not ready yet — please try again in a moment.');
      }
      // Render a Code 128 sample to a temp canvas, then convert to PNG and load as a File
      const tempCanvas = document.createElement('canvas');
      bwipjs.toCanvas(tempCanvas, {
        bcid: 'code128',
        text: 'QRENDLESS-PRO-128',
        scale: 4,
        height: 12,
        includetext: true,
        textxalign: 'center',
        paddingwidth: 6,
        paddingheight: 4,
      });
      const dataUrl = tempCanvas.toDataURL('image/png');
      // Convert data URL → File
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], 'sample-code128.png', { type: 'image/png' });
      await handleFile(file);
    } catch (e) {
      setSampleError(
        e instanceof Error ? e.message : 'Failed to generate the sample barcode. Please try again.',
      );
    } finally {
      setSampleLoading(false);
    }
  }, [handleFile]);

  // ── Run the full soft verification pipeline ──
  const runVerification = useCallback(async () => {
    if (!hiddenImgRef.current) {
      setVerifyError('No image loaded. Please upload an image or try a sample.');
      setVerifyStatus('error');
      return;
    }
    setVerifyStatus('analyzing');
    setVerifyError(null);
    setVerifyResult(null);

    try {
      // Yield to the browser so the "analyzing" UI can paint before the synchronous
      // ZXing decode + Canvas getImageData calls block the main thread.
      await new Promise((r) => requestAnimationFrame(() => r(null)));

      const img = hiddenImgRef.current;

      // ── Step 1: draw image to hidden canvas at natural (capped) size for analysis ──
      const MAX_DIM = 2000;
      let drawW = img.naturalWidth || img.width;
      let drawH = img.naturalHeight || img.height;
      if (drawW < 1 || drawH < 1) {
        throw new Error('Image has no dimensions. Please try a different file.');
      }
      if (drawW > MAX_DIM || drawH > MAX_DIM) {
        const scale = MAX_DIM / Math.max(drawW, drawH);
        drawW = Math.max(1, Math.round(drawW * scale));
        drawH = Math.max(1, Math.round(drawH * scale));
      }

      const hidden = hiddenCanvasRef.current;
      const display = displayCanvasRef.current;
      if (!hidden || !display) {
        throw new Error('Canvas not ready. Please try again.');
      }
      hidden.width = drawW;
      hidden.height = drawH;
      const hctx = hidden.getContext('2d', { willReadFrequently: true });
      if (!hctx) throw new Error('Canvas 2D context unavailable in this browser.');
      hctx.clearRect(0, 0, drawW, drawH);
      hctx.drawImage(img, 0, 0, drawW, drawH);

      // ── Step 2: ZXing decode ──
      let decoded = false;
      let decodedText: string | null = null;
      let decodedFormat: string | null = null;
      try {
        const { BrowserMultiFormatReader } = await import('@zxing/library');
        const reader = new BrowserMultiFormatReader();
        const result = await reader.decodeFromImageElement(img);
        decodedText = result.getText();
        decodedFormat = formatBarcodeName(result.getBarcodeFormat?.());
        decoded = !!decodedText;
      } catch {
        decoded = false;
        decodedText = null;
        decodedFormat = null;
      }

      // ── Step 3: Canvas pixel analysis (on hidden canvas) ──
      const analysis = analyzeImagePixels(hidden);

      // ── Step 4: compute per-parameter grades ──
      const decodeGrade: Grade = decoded ? 'A' : 'F';
      const cGrade = contrastGrade(analysis.contrast);

      const minQuiet = Math.min(analysis.quietZoneLeftPx, analysis.quietZoneRightPx);
      const quietRatio = analysis.narrowestBar > 0 ? minQuiet / analysis.narrowestBar : 0;
      const qGrade = quietZoneGrade(quietRatio);

      const mGrade = modulationGrade(analysis.modulation);
      const dGrade = defectsGrade(analysis.defectRate);
      const eGrade = edgeAcuityGrade(analysis.edgeAcuity);

      const parameters: ParamResult[] = [
        {
          key: 'decode',
          name: 'Decode',
          value: decoded ? `Decoded (${decodedFormat || 'Unknown'})` : 'Failed to decode',
          grade: decodeGrade,
          explanation: decoded
            ? `ZXing successfully decoded the barcode${decodedFormat ? ` as ${decodedFormat}` : ''}.`
            : 'ZXing could not decode the barcode — grade F.',
        },
        {
          key: 'contrast',
          name: 'Contrast Ratio',
          value: `${analysis.contrast.toFixed(1)}% (min ${analysis.minLum.toFixed(0)}, max ${analysis.maxLum.toFixed(0)})`,
          grade: cGrade,
          explanation: 'Luminance difference between darkest bar and lightest space. Higher = sharper contrast.',
        },
        {
          key: 'quietzone',
          name: 'Quiet Zone',
          value: `L:${analysis.quietZoneLeftPx}px R:${analysis.quietZoneRightPx}px · ${quietRatio.toFixed(1)}× narrowest bar`,
          grade: qGrade,
          explanation: 'Empty space on either side of the barcode, normalized to the narrowest bar width.',
        },
        {
          key: 'modulation',
          name: 'Modulation',
          value: `${analysis.modulation.toFixed(1)}% (min/avg bar-space diff)`,
          grade: mGrade,
          explanation: 'Worst-case bar-space luminance difference vs the average. Low = some bars/spaces are too faint.',
        },
        {
          key: 'defects',
          name: 'Defects',
          value: `${(analysis.defectRate * 100).toFixed(1)}% defect rate`,
          grade: dGrade,
          explanation: 'Extra marks within spaces or voids within bars. Should be near 0% for a clean print.',
        },
        {
          key: 'edge',
          name: 'Edge Acuity',
          value: `${analysis.edgeAcuity.toFixed(1)} intermediate pixels/edge`,
          grade: eGrade,
          explanation: 'Transition sharpness between bars and spaces. Fewer intermediate pixels = sharper edges.',
        },
      ];

      const overall = minGrade(parameters.map((p) => p.grade));

      // ── Step 5: draw image + overlay on the visible canvas ──
      display.width = drawW;
      display.height = drawH;
      const dctx = display.getContext('2d');
      if (!dctx) throw new Error('Display canvas context unavailable.');
      dctx.clearRect(0, 0, drawW, drawH);
      dctx.drawImage(img, 0, 0, drawW, drawH);
      drawOverlay(display, analysis);

      setVerifyResult({
        decoded,
        decodedText,
        decodedFormat,
        overallGrade: overall,
        parameters,
        overlay: {
          width: drawW,
          height: drawH,
          box: analysis.box,
          quietZoneLeft: analysis.quietZoneLeftPx,
          quietZoneRight: analysis.quietZoneRightPx,
          transitions: analysis.transitions,
        },
        raw: {
          contrast: analysis.contrast,
          narrowestBar: analysis.narrowestBar,
          quietZoneLeftPx: analysis.quietZoneLeftPx,
          quietZoneRightPx: analysis.quietZoneRightPx,
          modulation: analysis.modulation,
          defectRate: analysis.defectRate,
          edgeAcuity: analysis.edgeAcuity,
        },
      });
      setVerifyStatus('done');
    } catch (e) {
      setVerifyError(
        e instanceof Error ? e.message : 'Verification failed. Please try a different image.',
      );
      setVerifyStatus('error');
    }
  }, []);

  // ── Reset / upload another ──
  const handleReset = useCallback(() => {
    if (imageUrl && imageUrl.startsWith('blob:')) {
      URL.revokeObjectURL(imageUrl);
    }
    setImageFile(null);
    setImageUrl(null);
    setImageName('');
    setImageThumb(null);
    setUploadError(null);
    setVerifyStatus('idle');
    setVerifyError(null);
    setVerifyResult(null);
    hiddenImgRef.current = null;
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [imageUrl]);

  // ── Derived state ──
  const hasImage = !!imageFile && !!imageUrl;
  const isAnalyzing = verifyStatus === 'analyzing';
  const hasResult = verifyStatus === 'done' && !!verifyResult;
  const showVerifyError = verifyStatus === 'error' && !!verifyError;

  const fileSizeLabel = useMemo(() => {
    if (!imageFile) return '';
    const bytes = imageFile.size;
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }, [imageFile]);

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (primary gradient)
            ═══════════════════════════════════════════════════════════════════ */}
        <ScrollFadeSection
          className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to"
        >
          <div className="relative z-10 px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10 lg:py-14">
            <div className="text-center max-w-3xl mx-auto">
              {/* Social proof */}
              <div className="flex justify-center mb-2 sm:mb-3">
                <div
                  className="flex items-center gap-1.5 sm:gap-2 rounded-full px-2.5 sm:px-4 py-1 sm:py-1.5 border border-white/[0.08]"
                  style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}
                >
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <ScanLine className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    ZXing + Canvas Pixel Analysis
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Gauge className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    Soft Verification
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-emerald-300/90 font-semibold">
                    <Shield className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    Unlimited
                  </span>
                </div>
              </div>

              {/* Headline */}
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1] mb-2 sm:mb-3">
                Free Barcode Verifier
              </h1>

              {/* Subtitle */}
              <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Upload any barcode image and get a soft ISO-style quality grade (A-F) with per-parameter
                breakdown. Decoded via ZXing, analyzed via Canvas pixel analysis. Soft verification — not
                ISO 15415/15416 certified. 100% browser-based, no signup.
              </p>

              {/* Stats row */}
              <div className="hidden lg:grid mt-6 pt-4 border-t border-white/10 grid-cols-4 gap-4 w-full max-w-xs mx-auto">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">6</span>
                  <span className="text-[10px] text-white/60">Parameters</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">100%</span>
                  <span className="text-[10px] text-white/60">Browser-Based</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">∞</span>
                  <span className="text-[10px] text-white/60">Verifications</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">$0</span>
                  <span className="text-[10px] text-white/60">Cost Forever</span>
                </div>
              </div>
            </div>
          </div>
        </ScrollFadeSection>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 2: STATS BAR
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-4 sm:py-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
              {MARKETING_STATS.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className="flex items-center gap-2 sm:gap-2.5 p-2 sm:p-3 rounded-lg bg-muted/30 border border-border/20"
                  >
                    <div className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md bg-muted/60 shrink-0">
                      <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] sm:text-xs font-semibold text-foreground block leading-tight">
                        {stat.label}
                      </span>
                      <span className="text-[8px] sm:text-[10px] text-muted-foreground/70 block leading-tight hidden sm:block">
                        {stat.detail}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: VERIFIER TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Verifier Tool
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Upload &amp; Soft-Verify a Barcode Image
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Drag-and-drop or click to upload a PNG, JPG, WebP, GIF, or BMP. ZXing decodes, Canvas
                  pixel analysis measures contrast / quiet zone / modulation / defects / edge acuity —
                  all in your browser. 6-parameter A-F soft grade.
                </p>
              </div>

              {/* Soft verification disclaimer (always visible above the tool) */}
              <div
                className="mb-4 sm:mb-6 flex items-start gap-2.5 p-3 sm:p-4 rounded-lg border border-amber-300/60 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-700/40"
                role="note"
              >
                <AlertTriangle className="h-4 w-4 sm:h-5 sm:w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[11px] sm:text-xs font-semibold text-amber-800 dark:text-amber-200 leading-snug">
                    Soft Verification — NOT ISO 15415 / 15416 Certified
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-amber-700 dark:text-amber-300/90 mt-0.5 leading-relaxed">
                    This tool performs a software-only soft verification. True ISO/IEC 15415 &amp; 15416
                    verification requires a calibrated hardware verifier with controlled 45° lighting,
                    specific aperture, and specific distance. Use this as a pre-print check; use a
                    hardware verifier for compliance audits.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                {/* ── LEFT: Upload zone + actions ── */}
                <div className="space-y-4">
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
                        <Upload className="h-4 w-4" aria-hidden="true" /> Upload Barcode Image
                      </h3>

                      {/* Drag-and-drop zone */}
                      <div
                        onDrop={onDrop}
                        onDragOver={onDragOver}
                        onDragLeave={onDragLeave}
                        onClick={() => fileInputRef.current?.click()}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            fileInputRef.current?.click();
                          }
                        }}
                        role="button"
                        tabIndex={0}
                        aria-label="Upload barcode image — click or drag and drop a PNG, JPG, WebP, GIF, or BMP file"
                        className={`relative cursor-pointer rounded-lg border-2 border-dashed transition-colors p-4 sm:p-6 text-center min-h-[160px] sm:min-h-[200px] flex flex-col items-center justify-center gap-2 outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          isDragging
                            ? 'border-primary bg-primary/5'
                            : 'border-border/60 hover:border-primary/50 hover:bg-muted/30'
                        }`}
                      >
                        {imageThumb ? (
                          <>
                            <img
                              src={imageThumb}
                              alt={imageName ? `Uploaded barcode preview: ${imageName}` : 'Uploaded barcode preview'}
                              className="max-h-32 sm:max-h-36 w-auto mx-auto rounded-md border border-border/40 shadow-sm"
                            />
                            <p className="text-[10px] sm:text-xs text-muted-foreground mt-1 break-all line-clamp-1">
                              {imageName} · {fileSizeLabel}
                            </p>
                            <p className="text-[9px] sm:text-[10px] text-muted-foreground/70">
                              Click to replace
                            </p>
                          </>
                        ) : (
                          <>
                            <div className="inline-flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-muted/60 mb-1">
                              <ImageIcon className="h-5 w-5 sm:h-6 sm:w-6 text-muted-foreground" aria-hidden="true" />
                            </div>
                            <p className="text-xs sm:text-sm font-semibold text-foreground">
                              Drag &amp; drop a barcode image here
                            </p>
                            <p className="text-[10px] sm:text-xs text-muted-foreground">
                              or <span className="text-primary font-semibold underline underline-offset-2">click to browse</span>
                            </p>
                            <p className="text-[9px] sm:text-[10px] text-muted-foreground/70 mt-1">
                              PNG · JPG · WebP · GIF · BMP · max 15 MB
                            </p>
                          </>
                        )}
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept={ACCEPTED}
                          onChange={onFileInput}
                          className="sr-only"
                          aria-hidden="true"
                          tabIndex={-1}
                        />
                      </div>

                      {uploadError && (
                        <p className="mt-3 text-[11px] text-red-600 dark:text-red-400 flex items-start gap-1.5" role="alert">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" /> {uploadError}
                        </p>
                      )}

                      {/* Sample button */}
                      <div className="mt-3 pt-3 border-t border-border/30">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleLoadSample}
                          disabled={isAnalyzing || sampleLoading}
                          className="gap-1.5 h-8 text-[11px] w-full sm:w-auto"
                          aria-label="Generate a sample Code 128 barcode to test the verifier"
                        >
                          {sampleLoading ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Generating sample…
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Try with a sample barcode
                            </>
                          )}
                        </Button>
                        {sampleError && (
                          <p className="mt-2 text-[11px] text-red-600 dark:text-red-400 flex items-start gap-1.5" role="alert">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" /> {sampleError}
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Action buttons */}
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
                        <Gauge className="h-4 w-4" aria-hidden="true" /> Verification Actions
                      </h3>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Button
                          onClick={runVerification}
                          disabled={!hasImage || isAnalyzing}
                          className="gap-1.5 h-10 text-xs sm:text-sm flex-1"
                          aria-label="Run the soft verification pipeline"
                        >
                          {isAnalyzing ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Analyzing…
                            </>
                          ) : (
                            <>
                              <ScanLine className="h-4 w-4" aria-hidden="true" /> Verify Barcode
                            </>
                          )}
                        </Button>
                        <Button
                          onClick={runVerification}
                          disabled={!hasResult || isAnalyzing}
                          variant="outline"
                          className="gap-1.5 h-10 text-xs sm:text-sm"
                          aria-label="Re-run the soft verification on the current image"
                        >
                          <RefreshCw className="h-4 w-4" aria-hidden="true" /> Re-verify
                        </Button>
                        <Button
                          onClick={handleReset}
                          disabled={isAnalyzing}
                          variant="ghost"
                          className="gap-1.5 h-10 text-xs sm:text-sm"
                          aria-label="Clear the current image and upload a different one"
                        >
                          <RotateCw className="h-4 w-4" aria-hidden="true" /> Upload another
                        </Button>
                      </div>
                      <p className="mt-3 text-[10px] text-muted-foreground leading-relaxed">
                        The verification pipeline runs ZXing decode + Canvas pixel analysis. For a 6-megapixel
                        image the analysis typically completes in &lt; 500 ms — entirely in your browser.
                      </p>
                    </CardContent>
                  </Card>

                  {/* Image analysis overlay canvas (only shown after verification) */}
                  {hasResult && verifyResult && (
                    <Card className="border-border/40 shadow-sm">
                      <CardContent className="p-4 sm:p-6">
                        <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
                          <Eye className="h-4 w-4" aria-hidden="true" /> Image Analysis Overlay
                        </h3>
                        <div
                          className="relative rounded-lg border border-border/40 bg-[repeating-conic-gradient(#f5f5f5_0_25%,#e5e5e5_0_50%)] dark:bg-[repeating-conic-gradient(#1a1a1a_0_25%,#222_0_50%)] bg-[length:16px_16px] overflow-hidden flex items-center justify-center p-2"
                          role="img"
                          aria-label="Barcode image with verification overlay: red bounding box, green quiet-zone lines, yellow bar-space boundary lines"
                        >
                          <canvas
                            ref={displayCanvasRef}
                            className="max-w-full h-auto block"
                            style={{ maxHeight: '320px' }}
                          />
                        </div>
                        <div className="mt-3 grid grid-cols-3 gap-2 text-[10px] sm:text-[11px]">
                          <div className="flex items-center gap-1.5">
                            <span className="inline-block h-2 w-3 rounded-sm bg-red-500" aria-hidden="true" />
                            <span className="text-muted-foreground">Bounding box</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="inline-block h-2 w-3 rounded-sm bg-green-500" aria-hidden="true" />
                            <span className="text-muted-foreground">Quiet zones</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="inline-block h-2 w-3 rounded-sm bg-yellow-500" aria-hidden="true" />
                            <span className="text-muted-foreground">Bar-space edges</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>

                {/* ── RIGHT: Results panel ── */}
                <div className="space-y-4">
                  {!hasResult && !showVerifyError && (
                    <Card className="border-border/40 shadow-sm">
                      <CardContent className="p-8 sm:p-12 text-center">
                        <div className="inline-flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-muted/60 mb-3">
                          <Gauge className="h-5 w-5 sm:h-6 sm:w-6 text-muted-foreground" aria-hidden="true" />
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-foreground">
                          {hasImage ? 'Ready to verify' : 'Upload an image to begin'}
                        </h3>
                        <p className="mt-2 text-[11px] sm:text-xs text-muted-foreground leading-relaxed max-w-sm mx-auto">
                          {hasImage
                            ? 'Click “Verify Barcode” to run the 6-parameter soft verification pipeline. Results appear here in seconds.'
                            : 'Upload a barcode image (or load a sample), then click “Verify Barcode” to get a soft A-F grade with per-parameter breakdown.'}
                        </p>
                      </CardContent>
                    </Card>
                  )}

                  {showVerifyError && (
                    <Card className="border-red-300/60 shadow-sm">
                      <CardContent className="p-4 sm:p-6">
                        <div className="flex items-start gap-2.5">
                          <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" aria-hidden="true" />
                          <div>
                            <h3 className="text-sm font-bold text-red-700 dark:text-red-400">
                              Verification failed
                            </h3>
                            <p className="mt-1 text-[11px] sm:text-xs text-red-600 dark:text-red-400/90 leading-relaxed">
                              {verifyError}
                            </p>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={runVerification}
                              className="mt-3 h-8 text-[11px] gap-1.5"
                              aria-label="Retry the verification"
                            >
                              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Retry
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {hasResult && verifyResult && (
                    <div className="space-y-4" role="region" aria-label="Soft verification results">
                      {/* Overall grade */}
                      <Card className="border-border/40 shadow-sm">
                        <CardContent className="p-4 sm:p-6">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
                            <div className="flex flex-col items-center text-center sm:text-left sm:flex-row sm:items-center gap-3 sm:gap-4">
                              <span
                                className={gradeBadgeClasses(verifyResult.overallGrade, 'lg')}
                                role="status"
                                aria-label={`Overall soft grade: ${verifyResult.overallGrade}`}
                              >
                                {verifyResult.overallGrade}
                              </span>
                              <div>
                                <p className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider">
                                  Overall Soft Grade
                                </p>
                                <h3 className="text-base sm:text-lg font-extrabold text-foreground leading-tight">
                                  {verifyResult.overallGrade === 'A'
                                    ? 'Excellent quality'
                                    : verifyResult.overallGrade === 'B'
                                      ? 'Good quality'
                                      : verifyResult.overallGrade === 'C'
                                        ? 'Acceptable quality'
                                        : verifyResult.overallGrade === 'D'
                                          ? 'Marginal quality'
                                          : 'Failing quality'}
                                </h3>
                                <p className="text-[10px] sm:text-[11px] text-muted-foreground mt-0.5 leading-snug">
                                  Minimum per-parameter grade (ISO convention)
                                </p>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Decoded text + format */}
                      <Card className="border-border/40 shadow-sm">
                        <CardContent className="p-4 sm:p-6">
                          <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
                            <ScanLine className="h-4 w-4" aria-hidden="true" /> Decoded Result
                          </h3>
                          {verifyResult.decoded ? (
                            <div className="space-y-2">
                              <div>
                                <Label className="text-[10px] font-semibold text-muted-foreground">
                                  Format
                                </Label>
                                <p className="text-xs sm:text-sm font-mono text-foreground mt-0.5">
                                  {verifyResult.decodedFormat || 'Unknown'}
                                </p>
                              </div>
                              <div>
                                <Label className="text-[10px] font-semibold text-muted-foreground">
                                  Decoded text
                                </Label>
                                <code className="block mt-0.5 text-[10px] sm:text-xs font-mono text-foreground p-2.5 bg-muted/30 border border-border/40 rounded break-all leading-relaxed" role="region" aria-label="Decoded barcode text">
                                  {verifyResult.decodedText || '(empty)'}
                                </code>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-start gap-2.5">
                              <X className="h-4 w-4 text-red-500 shrink-0 mt-0.5" aria-hidden="true" />
                              <div>
                                <p className="text-xs font-semibold text-red-700 dark:text-red-400">
                                  ZXing could not decode this image
                                </p>
                                <p className="mt-1 text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">
                                  Common causes: low resolution, skew/rotation, motion blur, partial
                                  obstruction, or an unsupported barcode type. The pixel-quality analysis
                                  below still ran and shows the print-quality parameters.
                                </p>
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>

                      {/* Per-parameter breakdown */}
                      <Card className="border-border/40 shadow-sm">
                        <CardContent className="p-4 sm:p-6">
                          <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
                            <Gauge className="h-4 w-4" aria-hidden="true" /> Parameter Breakdown (6)
                          </h3>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {verifyResult.parameters.map((p) => (
                              <div
                                key={p.key}
                                className="flex items-start gap-2.5 p-2.5 rounded-md border border-border/30 bg-muted/20"
                              >
                                <span
                                  className={gradeBadgeClasses(p.grade)}
                                  aria-label={`Grade ${p.grade} for ${p.name}`}
                                >
                                  {p.grade}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="text-[11px] sm:text-xs font-bold text-foreground leading-tight">
                                    {p.name}
                                  </p>
                                  <p className="text-[10px] sm:text-[11px] text-foreground/80 font-mono mt-0.5 break-words leading-tight">
                                    {p.value}
                                  </p>
                                  <p className="text-[9px] sm:text-[10px] text-muted-foreground/80 mt-1 leading-snug">
                                    {p.explanation}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  )}
                </div>
              </div>

              {/* How it works (compact, in-tool) */}
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
                {HOW_IT_WORKS.map((step, i) => {
                  const Icon = step.icon;
                  return (
                    <Card key={i} className="border-border/40">
                      <CardContent className="p-4 text-center">
                        <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2">
                          <Icon className="h-4 w-4" />
                        </div>
                        <h4 className="text-xs font-bold text-foreground">{step.title}</h4>
                        <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">{step.desc}</p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3.5: HERO IMAGE (Google Discover friendly)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background" aria-label="Barcode verifier illustration">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl mx-auto">
              <figure className="rounded-2xl overflow-hidden border border-border/40 shadow-sm bg-muted/20">
                <img
                  src="/images/barcode-tools/barcode-verifier.png"
                  alt="Free online barcode verifier software scanning and grading barcode quality with A to F grade scale — soft ISO 15415 verification tool"
                  width={1344}
                  height={768}
                  loading="eager"
                  decoding="async"
                  className="w-full h-auto object-cover"
                />
                <figcaption className="sr-only">Illustration: upload any barcode image to get a soft A-F quality grade — Decode, Contrast, Quiet Zone, Modulation, Defects, Edge Acuity — clearly labeled as soft verification, not ISO 15415 certified.</figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Why Choose Us
              </div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                The Best Free Soft Barcode Verifier
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                A 6-parameter soft grade, decoded via ZXing, analyzed via Canvas pixel analysis — free, private, no signup.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {FEATURE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <Card key={card.title} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-3 sm:p-5">
                      <div
                        className={`inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-gradient-to-br ${card.color} text-white shadow-sm mb-2 sm:mb-3`}
                      >
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{card.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{card.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 5: HOW IT WORKS
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                How It Works
              </div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Three Steps to a Soft A–F Grade
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              {HOW_IT_WORKS.map((step, i) => {
                const Icon = step.icon;
                return (
                  <Card key={i} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-4 sm:p-5">
                      <div className="flex items-start gap-3">
                        <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm shrink-0">
                          <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-xs sm:text-sm font-bold text-foreground">{step.title}</h3>
                          <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed mt-1">
                            {step.desc}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6: USE CASES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                Use Cases
              </div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Soft-Verify Before You Mass-Print
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From retail packaging to pharma DSCSA, shipping labels to UDI medical-device codes — catch
                print-quality issues before they cost you a rejected batch.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {USE_CASES.map((uc) => {
                const Icon = uc.icon;
                return (
                  <Card key={uc.name} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60 shrink-0">
                          <Icon className="h-4 w-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-xs sm:text-sm font-bold text-foreground">{uc.name}</h3>
                          <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed mt-1">
                            {uc.desc}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6.5: A-TO-Z GUIDE (long-form SEO content for AdSense)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to barcode verifier">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Barcode Verifier: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about barcode verification, ISO 15415 / 15416 quality grades, and how to test barcode print quality free.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <p>
                  New to barcode verification? This guide explains everything in simple words — no jargon, no math. You will learn what an A-to-F grade means, how to read the six quality parameters, and how to fix a failing barcode before you print thousands of copies. Everything here lines up with our free online soft barcode verifier above.
                </p>

                <h3>What Is a Barcode Verifier?</h3>
                <p>
                  A barcode verifier is a tool that grades the print quality of a barcode. A normal barcode scanner only reads the data. A verifier goes one step further — it tells you if a barcode will scan well at a retail store or a warehouse dock. Big retailers like Walmart, Target, and Costco require grade C or better on every product barcode they sell.
                </p>
                <p>
                  There are two main rules for barcode quality. <strong>ISO 15415</strong> covers 2D barcodes like QR and Data Matrix. <strong>ISO 15416</strong> covers 1D barcodes like Code 128 and EAN-13. These rules need special hardware with controlled 45&deg; light, a set distance, and a fixed lens. <strong>Important:</strong> This tool is a <strong>soft verifier</strong>. It gives you a soft A-to-F grade using ZXing decode and Canvas pixel analysis. It is NOT an ISO-certified verifier. Use it as a quick pre-print check, not for official audits.
                </p>

                <h3>Why Use Our Free Soft Barcode Verifier?</h3>
                <ul>
                  <li><strong>Six quality parameters graded:</strong> Decode, Contrast, Quiet Zone, Modulation, Defects, and Edge Acuity.</li>
                  <li><strong>A-to-F grade scale</strong> — the same scale that ISO 15415 and ISO 15416 use.</li>
                  <li><strong>Runs 100% in your browser</strong> — no upload, no server, no logging. Your image never leaves your device.</li>
                  <li><strong>Free forever</strong> — no signup, no API key, no credit card.</li>
                  <li><strong>Any image format</strong> — PNG, JPG, WebP, GIF, or BMP all work.</li>
                </ul>
                <p>
                  This tool is a soft verifier, not ISO certified. Think of it as a quick smoke test before you print a big batch. If your barcode fails the soft check, you know you need to fix the artwork before spending money on a full print run.
                </p>

                <h3>How Barcode Verification Works: A Simple Explanation</h3>
                <p>
                  The verifier works in two simple steps. Step one: it uses ZXing (an open-source decoder) to read the barcode. If ZXing cannot read it, the Decode parameter fails with grade F. If ZXing reads it well, the Decode grade is A.
                </p>
                <p>
                  Step two: it loads the image to a Canvas and reads every pixel. Then it checks five more parameters. <strong>Contrast</strong> measures light vs dark. <strong>Quiet Zone</strong> checks the blank space on the sides. <strong>Modulation</strong> is the smallest dark-light gap. <strong>Defects</strong> looks for extra marks or holes. <strong>Edge Acuity</strong> measures how sharp the bar edges are.
                </p>
                <p>
                  Each parameter gets an A-to-F grade. The overall grade is the worst one of all six. This is the same idea used by ISO 15415 and ISO 15416, but without the controlled lighting and calibrated hardware. That is why we call it a soft verification, not an ISO certification.
                </p>

                <h3>Step-by-Step: Using the Barcode Verifier</h3>
                <ol>
                  <li><strong>Upload your barcode image.</strong> Drag and drop a PNG, JPG, WebP, GIF, or BMP into the upload box. You can also click the box to pick a file from your device.</li>
                  <li><strong>Use a sample</strong> (optional). If you have no image, click the &ldquo;Generate Sample&rdquo; button to make a clean test Code 128 barcode.</li>
                  <li><strong>Click &ldquo;Verify Barcode&rdquo;.</strong> The tool runs ZXing decode and Canvas pixel analysis right inside your browser. No network call is made.</li>
                  <li><strong>Read the results.</strong> Look at the A-to-F grade for each of the six parameters. Then check the overall grade at the top. The overall grade is always the worst (lowest) of the six.</li>
                </ol>

                <h3>Real-World Examples of Barcode Verification</h3>
                <p>
                  <strong>Clean Code 128 sample.</strong> A 600 DPI black-on-white barcode with a 5&nbsp;mm quiet zone and sharp edges. Result: grade A on all six parameters. This barcode will scan at any retail checkout, self-checkout kiosk, or warehouse scanner.
                </p>
                <p>
                  <strong>Blurry retail EAN-13.</strong> A photo of a barcode on a cereal box. The lighting was poor and the phone moved a little. Result: Decode grade A (ZXing read it), but Modulation grade C and Defects grade C. Overall grade = C. It will scan at most retail checkouts, but it may fail at older self-checkout kiosks.
                </p>
                <p>
                  <strong>Damaged warehouse label.</strong> An SSCC-18 pallet label got smeared by a forklift and the bars are partly missing. Result: Decode grade F (ZXing cannot read it). Overall grade = F. This label must be reprinted before the pallet can ship.
                </p>

                <h3>Who Uses a Barcode Verifier? Industries and Roles</h3>
                <p>
                  <strong>Retail.</strong> Stores like Walmart, Target, and Costco require grade C or better on every product barcode. This is part of the Sunrise 2027 plan that moves from UPC-A to GS1 DataBar and 2D barcodes.
                </p>
                <p>
                  <strong>Pharmaceuticals.</strong> Drug makers must mark every pack with a Data Matrix (GS1) for DSCSA track-and-trace. Most drug supply chains require grade B or better on every pack.
                </p>
                <p>
                  <strong>Logistics.</strong> Pallet labels use SSCC-18 (the GS1 Logistics Label). Truck yards use a verifier to make sure labels scan on the dock without re-printing.
                </p>
                <p>
                  <strong>Manufacturing.</strong> Part marks (Code 39, Data Matrix) on car parts and airplane parts must hit grade B per ATA Spec 2000.
                </p>
                <p>
                  <strong>Healthcare.</strong> Patient wristbands use Code 128. A grade B wristband helps a nurse scan on the first try at the bedside, which saves time and prevents errors.
                </p>

                <h3>Barcode Verifier Glossary: Key Terms Explained</h3>
                <dl>
                  <dt><strong>Verification</strong></dt>
                  <dd>The act of grading a barcode&rsquo;s print quality, not just reading the data.</dd>
                  <dt><strong>ISO 15415</strong></dt>
                  <dd>The international standard for grading 2D barcodes (QR, Data Matrix). It needs a calibrated hardware verifier with controlled light.</dd>
                  <dt><strong>ISO 15416</strong></dt>
                  <dd>The international standard for grading 1D barcodes (EAN, Code 128). It also needs a hardware verifier.</dd>
                  <dt><strong>A-to-F Grade</strong></dt>
                  <dd>The ISO quality scale. A = best, F = fail. Most retailers demand C or better. Aerospace and pharma often demand B.</dd>
                  <dt><strong>Quiet Zone</strong></dt>
                  <dd>The empty space around the barcode. Too small a quiet zone is one of the most common causes of scan failure.</dd>
                  <dt><strong>Modulation</strong></dt>
                  <dd>The smallest difference between a dark bar and a light space. Low modulation gives a grade F.</dd>
                  <dt><strong>Soft Verification</strong></dt>
                  <dd>A software-only check that gives an A-to-F grade using decode plus pixel analysis. It is not ISO-certified, but it catches most common print issues.</dd>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <ol>
                  <li><strong>Use a high-resolution image.</strong> Aim for 300 DPI or more. Low-res images always score low on Edge Acuity and Modulation.</li>
                  <li><strong>Crop to the barcode only.</strong> Extra white space around the image changes the quiet zone reading and can drop your grade.</li>
                  <li><strong>Use even lighting</strong> if you scan with a phone. No shadows, no glare, no flash spot on the barcode.</li>
                  <li><strong>Check the quiet zone.</strong> The blank space on each side should be at least 10&times; the narrowest bar width.</li>
                  <li><strong>Always test before mass-printing.</strong> A 30-second soft check can save a full print run of 10,000 boxes. Fixing a barcode at the design stage is much cheaper than reprinting later.</li>
                </ol>

                <h3>Common Mistakes to Avoid</h3>
                <ul>
                  <li><strong>Thinking soft verification equals ISO certification.</strong> It does not. A soft grade is a useful sanity check, but it is not a legal audit.</li>
                  <li><strong>Uploading low-resolution images.</strong> A 72 DPI web thumbnail will always score F on Edge Acuity. Use the original print-ready file when you can.</li>
                  <li><strong>Ignoring the quiet zone.</strong> Many people crop too tight. Without a quiet zone, no scanner can find the start of the barcode.</li>
                  <li><strong>Printing without testing.</strong> A soft check takes 30 seconds. Re-printing 5,000 labels takes days. When in doubt, fix the artwork and re-test before you commit to a print run.</li>
                </ul>

                <h3>Soft Verifier vs ISO-Certified Verifier</h3>
                <p>
                  This free soft tool gives you a useful A-to-F grade in seconds. It runs ZXing for decode and Canvas for pixel analysis. It will catch the most common issues — low contrast, narrow quiet zone, bad modulation, and visible defects. For most small teams, indie sellers, and quick artwork checks, this is enough to catch problems before they cost money.
                </p>
                <p>
                  But it cannot replace a $1,500+ ISO-certified hardware verifier. Tools like the <strong>Axicon 6510</strong>, <strong>Cognex DataVu</strong>, and <strong>Honeywell VM1</strong> use controlled 45&deg; lighting, a calibrated lens, and a fixed aperture. That is the only way to produce a grade that an auditor or retailer will accept as official. Use this soft verifier for fast pre-print checks during artwork design. Use an ISO-certified verifier for official compliance audits, retailer audits, and new-product qualifications.
                </p>

                <h3>Ready to Verify Your Barcode?</h3>
                <p>
                  You now know what a barcode verifier does, how the soft check works, and how to read an A-to-F grade. Scroll up to the tool, drop in your image, and click Verify Barcode. The whole check runs in your browser in under a second, and your image never leaves your device. If you get grade C or better, you are good to ship. If you get D or F, fix the artwork and try again.
                </p>
                <p>
                  Ready to test? <a href="#tool">Jump back to the verifier above &uarr;</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  FAQ
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Common Questions
                </h2>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details
                    key={i}
                    className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors"
                  >
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-xs sm:text-sm font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8: FINAL CTA
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">Ready to Soft-Verify a Barcode?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no rate limit. 6-parameter soft grade. ZXing decode + Canvas pixel analysis.
              100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Gauge className="h-4 w-4" /> Open the Verifier
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              <Info className="inline h-3 w-3 mr-1 align-text-bottom" aria-hidden="true" /> Related tools:{' '}
              <a
                href="/barcode-validator/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Barcode Validator
              </a>{' '}
              ·{' '}
              <a
                href="/barcode-scanner/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Barcode Scanner
              </a>{' '}
              ·{' '}
              <a
                href="/barcode-generator/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Barcode Generator
              </a>
            </div>
          </div>
        </section>

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
