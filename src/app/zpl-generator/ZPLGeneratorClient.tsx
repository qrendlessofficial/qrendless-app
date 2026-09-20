'use client';

import { useState, useCallback, useRef, useEffect, useMemo, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  Code2,
  Copy,
  Check,
  ExternalLink,
  Zap,
  Shield,
  Star,
  Eye,
  ArrowRight,
  Download,
  Loader2,
  AlertCircle,
  AlertTriangle,
  Image as ImageIcon,
  RotateCw,
  Settings,
  Barcode,
  Package,
  Building2,
  Truck,
  ShoppingCart,
  Hospital,
  Boxes,
  Sparkles,
  Cpu,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Barcode type catalog (10 ZPL II barcode types) ────────────────────────
interface BcType {
  /** ZPL II command code, e.g. "BC" → ^BC */
  cmd: string;
  /** Human-readable name */
  name: string;
  /** bwip-js bcid for the PNG preview */
  bcid: string;
  /** Whether the type uses ^BY for narrow bar width + ratio (1D only) */
  usesBy: boolean;
  /** Whether ^BY height applies (1D only) */
  usesHeight: boolean;
  /** Sample/example data */
  sample: string;
  /** Short format hint */
  hint: string;
  /** Whether to encode data with the QA, prefix for QR Code (^FDQA,{data}) */
  qrPrefix: boolean;
  /** Pattern of parameters that follow orientation in the ^Bxx command */
  paramPattern: 'code128' | 'ean' | 'upca' | 'code39' | 'pdf417' | 'datamatrix' | 'qrcode' | 'databar';
}

const BARCODE_TYPES: BcType[] = [
  { cmd: 'BC', name: 'Code 128', bcid: 'code128', usesBy: true, usesHeight: true, sample: 'ABC-1234', hint: 'Any ASCII text (letters, digits, symbols)', qrPrefix: false, paramPattern: 'code128' },
  { cmd: 'BE', name: 'EAN-13', bcid: 'ean13', usesBy: true, usesHeight: true, sample: '3017620422003', hint: '12 or 13 digits (check digit auto if 12)', qrPrefix: false, paramPattern: 'ean' },
  { cmd: 'B8', name: 'EAN-8', bcid: 'ean8', usesBy: true, usesHeight: true, sample: '01234565', hint: '7 or 8 digits', qrPrefix: false, paramPattern: 'ean' },
  { cmd: 'B9', name: 'UPC-A', bcid: 'upca', usesBy: true, usesHeight: true, sample: '036000291452', hint: '11 or 12 digits', qrPrefix: false, paramPattern: 'upca' },
  { cmd: 'B2', name: 'ITF (Interleaved 2 of 5)', bcid: 'interleaved2of5', usesBy: true, usesHeight: true, sample: '1234567890', hint: 'Even number of digits', qrPrefix: false, paramPattern: 'ean' },
  { cmd: 'B3', name: 'Code 39', bcid: 'code39', usesBy: true, usesHeight: true, sample: 'ABC123', hint: 'A-Z, 0-9, and - . $ / + % SPACE', qrPrefix: false, paramPattern: 'code39' },
  { cmd: 'B7', name: 'PDF417', bcid: 'pdf417', usesBy: false, usesHeight: false, sample: 'BATCH-2025-001', hint: 'Any text (high-density 2D stacked)', qrPrefix: false, paramPattern: 'pdf417' },
  { cmd: 'BX', name: 'Data Matrix', bcid: 'datamatrix', usesBy: false, usesHeight: false, sample: 'ABC123', hint: 'Any text (compact 2D)', qrPrefix: false, paramPattern: 'datamatrix' },
  { cmd: 'BQ', name: 'QR Code', bcid: 'qrcode', usesBy: false, usesHeight: false, sample: 'https://qrendless.pro', hint: 'Any text (URL, vCard, plain)', qrPrefix: true, paramPattern: 'qrcode' },
  { cmd: 'BR', name: 'GS1 DataBar', bcid: 'databar', usesBy: true, usesHeight: true, sample: '(01)01234567890121', hint: 'GS1 Application Identifier + data', qrPrefix: false, paramPattern: 'databar' },
];

// ─── Quick Examples ────────────────────────────────────────────────────────
interface Example {
  id: string;
  label: string;
  cmd: string;
  data: string;
  printWidth: number;
  labelLength: number;
  dpi: 203 | 300 | 600;
  posX: number;
  posY: number;
  barHeight: number;
  narrowBar: number;
  ratio: '2.0' | '2.5' | '3.0';
  caption: string;
  captionFontSize: number;
  captionYOffset: number;
  printLine: boolean;
  printLineAbove: boolean;
}

const EXAMPLES: Example[] = [
  { id: 'code128-standard', label: 'Code 128 Standard', cmd: 'BC', data: 'ABC-1234', printWidth: 812, labelLength: 406, dpi: 203, posX: 50, posY: 50, barHeight: 100, narrowBar: 3, ratio: '2.0', caption: 'ABC-1234', captionFontSize: 30, captionYOffset: 10, printLine: true, printLineAbove: false },
  { id: 'ean13-nutella', label: 'EAN-13 Nutella', cmd: 'BE', data: '3017620422003', printWidth: 812, labelLength: 406, dpi: 203, posX: 50, posY: 50, barHeight: 100, narrowBar: 3, ratio: '2.0', caption: '3017620422003', captionFontSize: 30, captionYOffset: 10, printLine: true, printLineAbove: false },
  { id: 'upca-product', label: 'UPC-A Product', cmd: 'B9', data: '036000291452', printWidth: 812, labelLength: 406, dpi: 203, posX: 50, posY: 50, barHeight: 100, narrowBar: 3, ratio: '2.0', caption: '036000291452', captionFontSize: 30, captionYOffset: 10, printLine: true, printLineAbove: false },
  { id: 'qrcode-url', label: 'QR Code URL', cmd: 'BQ', data: 'https://qrendless.pro', printWidth: 812, labelLength: 406, dpi: 203, posX: 50, posY: 50, barHeight: 100, narrowBar: 3, ratio: '2.0', caption: 'https://qrendless.pro', captionFontSize: 25, captionYOffset: 10, printLine: false, printLineAbove: false },
  { id: 'datamatrix-small', label: 'Data Matrix Small', cmd: 'BX', data: 'ABC123', printWidth: 406, labelLength: 203, dpi: 203, posX: 50, posY: 50, barHeight: 100, narrowBar: 3, ratio: '2.0', caption: 'ABC123', captionFontSize: 30, captionYOffset: 10, printLine: false, printLineAbove: false },
  { id: 'pdf417-logistics', label: 'PDF417 Logistics', cmd: 'B7', data: 'BATCH-2025-001', printWidth: 812, labelLength: 406, dpi: 203, posX: 50, posY: 50, barHeight: 100, narrowBar: 3, ratio: '2.0', caption: 'BATCH-2025-001', captionFontSize: 25, captionYOffset: 10, printLine: false, printLineAbove: false },
];

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Code2, label: 'ZPL II Standard', detail: 'Zebra + Honeywell + TSC compatible' },
  { icon: Shield, label: '100% Browser-Based', detail: 'No server roundtrip' },
  { icon: Star, label: 'No Signup Needed', detail: 'Free forever' },
  { icon: Eye, label: 'Live ZPL + PNG', detail: 'Updates as you type' },
];

const FEATURE_CARDS = [
  {
    icon: Code2,
    title: 'Real ZPL II Output',
    desc: 'Every command (^XA, ^LH, ^FO, ^BY, ^BC, ^FD, ^FS, ^XZ) follows the Zebra Programming Language II spec. The output runs on any Zebra ZT411, Honeywell PC42t, TSC TDP-225, or compatible label printer.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
  },
  {
    icon: Eye,
    title: 'Live ZPL + PNG Preview',
    desc: 'The ZPL text updates as you type, plus a rendered PNG preview shows what the printed label will look like — using bwip-js to render the barcode portion of the label.',
    color: 'from-emerald-600 to-emerald-500',
  },
  {
    icon: Download,
    title: 'Copy + Download .zpl',
    desc: 'Copy the ZPL text to paste into your label-printing software, or download as a .zpl file that you can send directly to the printer via Zebra Setup Utilities, Zebra Print Station, or your own network print spooler.',
    color: 'from-amber-600 to-amber-500',
  },
  {
    icon: Shield,
    title: '100% Private',
    desc: 'All ZPL generation runs in your browser. Your data, label dimensions, and barcode text never leave your device — no server, no logging, no tracking.',
    color: 'from-teal-600 to-teal-500',
  },
];

const HOW_IT_WORKS = [
  {
    icon: Settings,
    title: '1. Configure Your Label',
    desc: 'Pick the label dimensions (print width + label length in dots), DPI (203/300/600), and barcode position (X, Y in dots).',
  },
  {
    icon: Barcode,
    title: '2. Pick Barcode Type + Data',
    desc: 'Choose from 10 ZPL barcode types (Code 128, EAN-13, UPC-A, ITF, Code 39, PDF417, Data Matrix, QR Code, GS1 DataBar, EAN-8). Enter the data the barcode will encode. Set bar height, narrow bar width, ratio.',
  },
  {
    icon: Download,
    title: '3. Copy or Download .zpl',
    desc: 'The ZPL II text appears live. Copy it to paste into your print spooler, or download the .zpl file. Optionally open the Labelary ZPL simulator in a new tab to verify the label renders correctly before printing.',
  },
];

const USE_CASES = [
  { icon: Package, name: 'Warehouse Labels', desc: 'Generate SSCC-18 / Code 128 / Code 39 ZPL labels for Zebra ZT411 printers on every pallet and carton in your warehouse.' },
  { icon: Building2, name: 'Manufacturing Traceability', desc: 'Print Data Matrix codes for parts tracking on Honeywell PC42t industrial printers. Encode serial numbers, lot codes, and production dates.' },
  { icon: Truck, name: 'Shipping & Logistics', desc: 'Generate ITF-14 / GS1-128 ZPL labels for shipping containers, with human-readable captions below the barcode.' },
  { icon: ShoppingCart, name: 'Retail Shelf Labels', desc: 'Print EAN-13 / UPC-A shelf-edge labels for retail. Pair the barcode with a product name caption.' },
  { icon: Hospital, name: 'Healthcare UDI', desc: 'Generate GS1 DataMatrix ZPL labels for Unique Device Identification (UDI) compliance. Encode GTIN + serial + lot + expiry.' },
  { icon: Boxes, name: 'Asset Tagging', desc: 'Print QR Code ZPL labels for asset tracking. Each tag links to a record in your asset-management system.' },
];

const FAQ_ITEMS = [
  { q: 'Is the ZPL generator free?', a: 'Yes. No signup, no API key, no credit card. Generate unlimited ZPL labels free forever.' },
  { q: 'What is ZPL?', a: 'ZPL (Zebra Programming Language) is a page-description language used by Zebra, Honeywell, and TSC industrial label printers. ZPL II is the current version — a text-based format where each command starts with `^` (caret) followed by a 2-letter code and parameters.' },
  { q: 'What printers support ZPL II?', a: 'Zebra (ZT411, ZT421, ZD420, ZD621, GX420, GX421, etc.), Honeywell (PC42t, PC42d, PC43, PD43), TSC (TDP-225, TTP-2443, TTP-2610), and many others. ZPL II is the de-facto standard for industrial thermal label printers.' },
  { q: "What's a 'dot'?", a: "A dot is the smallest printable unit — equivalent to 1/DPI inches. At 203 DPI, 1 dot = 0.0049 inches (~0.125 mm). At 300 DPI, 1 dot = 0.0033 inches (~0.085 mm). At 600 DPI, 1 dot = 0.0017 inches (~0.042 mm)." },
  { q: 'How do I send the .zpl file to my printer?', a: 'Three ways: (1) Zebra Setup Utilities — connect your printer via USB and "Send File". (2) Zebra Print Station mobile app — open the .zpl file from your phone. (3) Network spooler — `COPY yourlabel.zpl \\\\printer-ip\\sharename` from a Windows command prompt, or `lp -d printername yourlabel.zpl` from Linux/macOS.' },
  { q: 'What is Labelary?', a: "Labelary (labelary.com) is a free online ZPL viewer and simulator. We link to it so you can verify your generated ZPL renders correctly before printing — but you don't need to use it; the bwip-js preview in our tool shows the barcode portion of the label already." },
  { q: 'Is my data private?', a: 'Yes. All ZPL generation runs in your browser. Your data, label dimensions, and barcode text never leave your device — no server, no logging, no tracking.' },
  { q: 'What barcode types are supported?', a: '10 ZPL barcode types: Code 128 (^BC), EAN-13 (^BE), EAN-8 (^B8), UPC-A (^B9), ITF/Interleaved 2 of 5 (^B2), Code 39 (^B3), PDF417 (^B7), Data Matrix (^BX), QR Code (^BQ), GS1 DataBar (^BR).' },
];

// ─── Validation helpers ─────────────────────────────────────────────────────
interface ValidationIssue {
  field: string;
  message: string;
}

function validateInputs(opts: {
  posX: number;
  posY: number;
  barHeight: number;
  narrowBar: number;
  ratio: string;
  data: string;
}): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (!Number.isInteger(opts.posX) || opts.posX < 0) {
    issues.push({ field: 'posX', message: 'Position X must be a non-negative integer (in dots).' });
  }
  if (!Number.isInteger(opts.posY) || opts.posY < 0) {
    issues.push({ field: 'posY', message: 'Position Y must be a non-negative integer (in dots).' });
  }
  if (!Number.isInteger(opts.barHeight) || opts.barHeight < 1 || opts.barHeight > 32000) {
    issues.push({ field: 'barHeight', message: 'Bar height must be an integer between 1 and 32000.' });
  }
  if (!Number.isInteger(opts.narrowBar) || opts.narrowBar < 1 || opts.narrowBar > 10) {
    issues.push({ field: 'narrowBar', message: 'Narrow bar width must be an integer between 1 and 10.' });
  }
  if (!['2.0', '2.5', '3.0'].includes(opts.ratio)) {
    issues.push({ field: 'ratio', message: 'Wide-to-narrow ratio must be 2.0, 2.5, or 3.0.' });
  }
  if (!opts.data.trim()) {
    issues.push({ field: 'data', message: 'Data must not be empty.' });
  }
  return issues;
}

// ─── ZPL II string builder ──────────────────────────────────────────────────
function buildZpl(opts: {
  bcType: BcType;
  printWidth: number;
  labelLength: number;
  posX: number;
  posY: number;
  barHeight: number;
  narrowBar: number;
  ratio: string;
  printLine: boolean;
  printLineAbove: boolean;
  data: string;
  caption: string;
  captionFontSize: number;
  captionYOffset: number;
  includeCaption: boolean;
}): string {
  const {
    bcType,
    printWidth,
    labelLength,
    posX,
    posY,
    barHeight,
    narrowBar,
    ratio,
    printLine,
    printLineAbove,
    data,
    caption,
    captionFontSize,
    captionYOffset,
    includeCaption,
  } = opts;

  const lines: string[] = [];
  lines.push('^XA');
  lines.push('^LH0,0');
  if (printWidth > 0) lines.push(`^PW${printWidth}`);
  if (labelLength > 0) lines.push(`^LL${labelLength}`);
  lines.push('^CI28');
  lines.push(`^FO${posX},${posY}`);

  // ^BY for narrow bar width + ratio + height (1D types only)
  if (bcType.usesBy) {
    lines.push(`^BY${narrowBar},${ratio},${barHeight}`);
  }

  // ^Bxx barcode command — pattern varies by type per ZPL II spec
  const plYn = printLine ? 'Y' : 'N';
  const plAboveYn = printLineAbove ? 'Y' : 'N';
  switch (bcType.paramPattern) {
    case 'code128':
      // ^BC{orientation},{height},{printInterpretationLine},{printInterpretationLineAbove},{UCCcheckDigit}
      lines.push(`^BCN,${barHeight},${plYn},${plAboveYn},N`);
      break;
    case 'ean':
      // ^BE/^B8/^B2 {orientation},{height},{printInterpretationLine}
      lines.push(`^${bcType.cmd}N,${barHeight},${plYn}`);
      break;
    case 'upca':
      // ^B9 {orientation},{height},{printInterpretationLineAbove}
      lines.push(`^B9N,${barHeight},${plAboveYn}`);
      break;
    case 'code39':
      // ^B3 {orientation},{height},{printInterpretationLineAbove}
      lines.push(`^B3N,${barHeight},${plAboveYn}`);
      break;
    case 'pdf417':
      // ^B7 {orientation},{height},{printInterpretationLine}
      lines.push(`^B7N,${barHeight},${plYn}`);
      break;
    case 'datamatrix':
      // ^BX {orientation},{height},{columns} (height here is the row-dots, columns=auto)
      lines.push(`^BXN,${barHeight},`);
      break;
    case 'qrcode':
      // ^BQ {orientation},{model},{magnification}
      // Magnification 1-10; derive from narrowBar to keep UI honest.
      const mag = Math.min(10, Math.max(1, narrowBar));
      lines.push(`^BQN,2,${mag}`);
      break;
    case 'databar':
      // ^BR {orientation},{height},{printInterpretationLine}
      lines.push(`^BRN,${barHeight},${plYn}`);
      break;
  }

  // ^FD data — for QR Code, use the QA, prefix per ZPL II spec
  if (bcType.qrPrefix) {
    lines.push(`^FDQA,${data}^FS`);
  } else {
    lines.push(`^FD${data}^FS`);
  }

  // Caption (human-readable text) below the barcode
  if (includeCaption && caption.trim()) {
    const captionY = posY + barHeight + captionYOffset;
    lines.push(`^FO${posX},${captionY}`);
    lines.push(`^A0N,${captionFontSize},${captionFontSize}`);
    lines.push(`^FD${caption}^FS`);
  }

  lines.push('^XZ');
  return lines.join('\n');
}

// ─── ZPL syntax highlighter (regex-based, no external lib) ───────────────────
function highlightZpl(zpl: string): ReactNode {
  const parts: ReactNode[] = [];
  // Match ^XX (caret + 2 chars alphanumeric)
  const regex = /(\^[A-Za-z0-9]{1,2})/g;
  let lastIdx = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = regex.exec(zpl)) !== null) {
    if (m.index > lastIdx) {
      parts.push(
        <span key={`t-${key++}`} className="text-foreground/80">
          {zpl.slice(lastIdx, m.index)}
        </span>,
      );
    }
    parts.push(
      <span key={`c-${key++}`} className="text-primary font-bold">
        {m[0]}
      </span>,
    );
    lastIdx = regex.lastIndex;
  }
  if (lastIdx < zpl.length) {
    parts.push(
      <span key={`t-${key++}`} className="text-foreground/80">
        {zpl.slice(lastIdx)}
      </span>,
    );
  }
  return <>{parts}</>;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function ZPLGeneratorClient() {
  // ── Label dimensions ──
  const [printWidth, setPrintWidth] = useState(812);
  const [labelLength, setLabelLength] = useState(406);
  const [dpi, setDpi] = useState<203 | 300 | 600>(203);

  // ── Barcode config ──
  const [posX, setPosX] = useState(50);
  const [posY, setPosY] = useState(50);
  const [bcCmd, setBcCmd] = useState('BC');
  const [barHeight, setBarHeight] = useState(100);
  const [narrowBar, setNarrowBar] = useState(3);
  const [ratio, setRatio] = useState<'2.0' | '2.5' | '3.0'>('2.0');
  const [printLine, setPrintLine] = useState(true);
  const [printLineAbove, setPrintLineAbove] = useState(false);

  // ── Data input ──
  const [data, setData] = useState('ABC-1234');

  // ── Caption below barcode ──
  const [includeCaption, setIncludeCaption] = useState(true);
  const [caption, setCaption] = useState('ABC-1234');
  const [captionFontSize, setCaptionFontSize] = useState(30);
  const [captionYOffset, setCaptionYOffset] = useState(10);

  // ── bwip-js engine state ──
  const [bwipReady, setBwipReady] = useState(false);
  const [bwipError, setBwipError] = useState<string | null>(null);
  const [renderStatus, setRenderStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [renderError, setRenderError] = useState<string | null>(null);

  // ── UI state ──
  const [copiedZpl, setCopiedZpl] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bwipjsRef = useRef<unknown>(null);

  const bcType = useMemo(
    () => BARCODE_TYPES.find((t) => t.cmd === bcCmd) ?? BARCODE_TYPES[0],
    [bcCmd],
  );

  // ── Load bwip-js dynamically on mount ──
  useEffect(() => {
    let cancelled = false;
    import('bwip-js')
      .then((mod) => {
        if (cancelled) return;
        bwipjsRef.current = mod.default || mod;
        setBwipReady(true);
      })
      .catch((e) => {
        if (cancelled) return;
        setBwipError(
          e instanceof Error
            ? `Failed to load the barcode engine: ${e.message}`
            : 'Failed to load the barcode engine. Please refresh the page.',
        );
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // ── Validation (live, derived) ──
  const validationIssues = useMemo(
    () =>
      validateInputs({
        posX,
        posY,
        barHeight,
        narrowBar,
        ratio,
        data,
      }),
    [posX, posY, barHeight, narrowBar, ratio, data],
  );
  const hasValidationIssues = validationIssues.length > 0;

  // ── Build the ZPL II string (live, derived) ──
  const zpl = useMemo(
    () =>
      buildZpl({
        bcType,
        printWidth,
        labelLength,
        posX,
        posY,
        barHeight,
        narrowBar,
        ratio,
        printLine,
        printLineAbove,
        data,
        caption,
        captionFontSize,
        captionYOffset,
        includeCaption,
      }),
    [
      bcType,
      printWidth,
      labelLength,
      posX,
      posY,
      barHeight,
      narrowBar,
      ratio,
      printLine,
      printLineAbove,
      data,
      caption,
      captionFontSize,
      captionYOffset,
      includeCaption,
    ],
  );

  // ── Dot-to-mm conversion (for the dimensions hint) ──
  const dotSizeMm = useMemo(() => {
    // 1 inch = 25.4 mm; 1 dot = 25.4/DPI mm
    return 25.4 / dpi;
  }, [dpi]);
  const labelWidthMm = (printWidth * dotSizeMm).toFixed(1);
  const labelLengthMm = (labelLength * dotSizeMm).toFixed(1);

  // ── Apply a quick example (overrides all settings) ──
  const applyExample = useCallback((ex: Example) => {
    setPrintWidth(ex.printWidth);
    setLabelLength(ex.labelLength);
    setDpi(ex.dpi);
    setPosX(ex.posX);
    setPosY(ex.posY);
    setBcCmd(ex.cmd);
    setBarHeight(ex.barHeight);
    setNarrowBar(ex.narrowBar);
    setRatio(ex.ratio);
    setPrintLine(ex.printLine);
    setPrintLineAbove(ex.printLineAbove);
    setData(ex.data);
    setCaption(ex.caption);
    setCaptionFontSize(ex.captionFontSize);
    setCaptionYOffset(ex.captionYOffset);
    setIncludeCaption(true);
  }, []);

  // ── Reset to defaults ──
  const handleReset = useCallback(() => {
    setPrintWidth(812);
    setLabelLength(406);
    setDpi(203);
    setPosX(50);
    setPosY(50);
    setBcCmd('BC');
    setBarHeight(100);
    setNarrowBar(3);
    setRatio('2.0');
    setPrintLine(true);
    setPrintLineAbove(false);
    setData('ABC-1234');
    setIncludeCaption(true);
    setCaption('ABC-1234');
    setCaptionFontSize(30);
    setCaptionYOffset(10);
  }, []);

  // ── Render PNG preview via bwip-js ──
  const renderPreview = useCallback(async () => {
    if (!bwipjsRef.current || !canvasRef.current) return;
    if (!data.trim()) {
      setRenderStatus('error');
      setRenderError('Enter data to encode.');
      return;
    }
    if (hasValidationIssues) {
      setRenderStatus('error');
      setRenderError(validationIssues[0].message);
      return;
    }
    setRenderStatus('loading');
    setRenderError(null);
    try {
      // Yield to the browser so the "loading" badge can paint before the
      // synchronous bwip-js render call blocks the main thread briefly.
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      const bwipjs = bwipjsRef.current as {
        toCanvas: (canvas: HTMLCanvasElement, opts: Record<string, unknown>) => void;
      };
      // bwip-js options — keep height for 1D types only.
      const opts: Record<string, unknown> = {
        bcid: bcType.bcid,
        text: data,
      };
      if (bcType.usesHeight) {
        // bwip-js height is in millimeters; ZPL bar height is in dots.
        // Convert: barHeight (dots) * (25.4/dpi) = mm.
        opts.height = (barHeight * dotSizeMm).toFixed(2);
      }
      // Scale: keep the preview readable.
      opts.scaleX = 2;
      opts.scaleY = 2;
      if (bcType.usesBy || bcType.paramPattern === 'code128' || bcType.paramPattern === 'ean' || bcType.paramPattern === 'upca' || bcType.paramPattern === 'code39' || bcType.paramPattern === 'databar') {
        opts.includetext = printLine;
      }
      bwipjs.toCanvas(canvasRef.current, opts);

      // Overlay the caption text below the rendered barcode (so the PNG
      // preview visually matches what the ZPL label will look like).
      if (includeCaption && caption.trim() && canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          const w = canvasRef.current.width;
          const h = canvasRef.current.height;
          // Caption font size — convert ZPL dots to canvas pixels using the
          // same scale as the barcode (dots * scale).
          const fontSizePx = Math.max(8, Math.round(captionFontSize * 0.5));
          ctx.fillStyle = '#000000';
          ctx.font = `${fontSizePx}px monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(caption, w / 2, h - fontSizePx - 6);
        }
      }

      setRenderStatus('success');
    } catch (e) {
      setRenderStatus('error');
      const msg = e instanceof Error ? e.message : String(e);
      setRenderError(
        msg || "Failed to render the preview. Check that your data matches the barcode type's format.",
      );
    }
  }, [
    bcType,
    data,
    barHeight,
    dotSizeMm,
    printLine,
    includeCaption,
    caption,
    captionFontSize,
    hasValidationIssues,
    validationIssues,
  ]);

  // ── Re-render the PNG preview whenever inputs change (debounced 300ms) ──
  useEffect(() => {
    if (!bwipReady) return;
    const t = setTimeout(renderPreview, 300);
    return () => clearTimeout(t);
  }, [renderPreview, bwipReady]);

  // ── Copy ZPL to clipboard ──
  const copyToClipboard = useCallback(async (text: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        return true;
      } catch {
        return false;
      }
    }
  }, []);

  const handleCopyZpl = useCallback(async () => {
    const ok = await copyToClipboard(zpl);
    if (ok) {
      setCopiedZpl(true);
      setTimeout(() => setCopiedZpl(false), 1500);
    }
  }, [copyToClipboard, zpl]);

  // ── Download .zpl file ──
  const handleDownloadZpl = useCallback(() => {
    const blob = new Blob([zpl], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `label-${bcType.cmd.toLowerCase()}-${data.replace(/[^a-zA-Z0-9-]/g, '_').slice(0, 30) || 'zpl'}.zpl`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [zpl, bcType, data]);

  // ── Open Labelary ZPL simulator in a new tab (POST form with the ZPL) ──
  // Labelary's viewer accepts a POST body with the ZPL payload — we build a
  // hidden form that targets _blank so it works without any client-side fetch.
  const labelaryFormRef = useRef<HTMLFormElement>(null);
  const handleOpenLabelary = useCallback(() => {
    // Use Labelary's public viewer URL with the ZPL as a POST body.
    // We use a hidden form to avoid CORS / popup-blocker issues.
    if (labelaryFormRef.current) {
      const zplInput = labelaryFormRef.current.querySelector(
        'input[name="file"]',
      ) as HTMLInputElement | null;
      if (zplInput) zplInput.value = zpl;
      labelaryFormRef.current.submit();
    }
  }, [zpl]);

  // ── Derived display state ──
  const isRendering = renderStatus === 'loading';
  const hasResult = renderStatus === 'success';
  const showRenderError = renderStatus === 'error' && !!renderError;
  const showCaptionCard = bcType.usesBy || bcType.usesHeight || bcType.paramPattern === 'pdf417' || bcType.paramPattern === 'datamatrix' || bcType.paramPattern === 'qrcode';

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
              {/* Badge */}
              <div className="flex justify-center mb-2 sm:mb-3">
                <div
                  className="flex items-center gap-1.5 sm:gap-2 rounded-full px-2.5 sm:px-4 py-1 sm:py-1.5 border border-white/[0.08]"
                  style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}
                >
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Cpu className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    ZPL II Standard
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Barcode className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    Zebra + Honeywell + TSC
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-emerald-300/90 font-semibold">
                    <Zap className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    Unlimited
                  </span>
                </div>
              </div>

              {/* Headline */}
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1] mb-2 sm:mb-3">
                Free ZPL Generator
              </h1>

              {/* Subtitle */}
              <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Generate Zebra Programming Language (ZPL II) labels for Zebra, Honeywell, and TSC
                industrial label printers. Configure label size + barcode type + position + caption,
                copy the ZPL text or download the .zpl file. 100% browser-based, no signup.
              </p>

              {/* Stats row */}
              <div className="hidden lg:grid mt-6 pt-4 border-t border-white/10 grid-cols-4 gap-4 w-full max-w-md mx-auto">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">10</span>
                  <span className="text-[10px] text-white/60">Barcode Types</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">100%</span>
                  <span className="text-[10px] text-white/60">Browser-Based</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">∞</span>
                  <span className="text-[10px] text-white/60">Labels</span>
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
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" id="tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  ZPL Generator
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Configure Your ZPL II Label
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Pick an example or configure manually. The ZPL text + PNG preview update live as you type.
                  Copy the ZPL, download the .zpl file, or open the Labelary ZPL simulator.
                </p>
              </div>

              {/* Quick Examples */}
              <div className="mb-4 sm:mb-6">
                <div className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Sparkles className="h-3 w-3" aria-hidden="true" /> Try Examples
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {EXAMPLES.map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => applyExample(ex)}
                      title={`${ex.label} — data: ${ex.data}`}
                      className="px-2.5 py-1 rounded-md text-[10px] font-medium transition-colors bg-muted/40 hover:bg-primary/10 hover:text-primary text-foreground"
                    >
                      {ex.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Main grid: settings (left) | ZPL + PNG + actions (right) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                {/* ── LEFT: Label dimensions + Barcode config + Data + Caption ── */}
                <div className="space-y-4">
                  {/* Label dimensions */}
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
                        <Settings className="h-4 w-4" aria-hidden="true" /> Label Dimensions
                      </h3>
                      <div className="space-y-3">
                        {/* Print width + label length */}
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label htmlFor="zpl-pw" className="text-[10px] font-semibold">
                              Print width (dots)
                            </Label>
                            <Input
                              id="zpl-pw"
                              type="number"
                              min={1}
                              max={32000}
                              value={printWidth}
                              onChange={(e) =>
                                setPrintWidth(Math.min(32000, Math.max(0, parseInt(e.target.value || '0', 10) || 0)))
                              }
                              className="mt-1 text-xs sm:text-sm h-9"
                            />
                          </div>
                          <div>
                            <Label htmlFor="zpl-ll" className="text-[10px] font-semibold">
                              Label length (dots)
                            </Label>
                            <Input
                              id="zpl-ll"
                              type="number"
                              min={1}
                              max={32000}
                              value={labelLength}
                              onChange={(e) =>
                                setLabelLength(Math.min(32000, Math.max(0, parseInt(e.target.value || '0', 10) || 0)))
                              }
                              className="mt-1 text-xs sm:text-sm h-9"
                            />
                          </div>
                        </div>
                        {/* DPI selector */}
                        <div>
                          <Label htmlFor="zpl-dpi" className="text-[10px] font-semibold">
                            Print resolution (DPI)
                          </Label>
                          <div className="mt-1 grid grid-cols-3 gap-2">
                            {([203, 300, 600] as const).map((d) => (
                              <button
                                key={d}
                                type="button"
                                onClick={() => setDpi(d)}
                                className={`h-9 rounded-md border text-xs font-semibold transition-colors ${
                                  dpi === d
                                    ? 'border-primary bg-primary/10 text-primary'
                                    : 'border-border hover:border-primary/60 text-foreground'
                                }`}
                                aria-pressed={dpi === d}
                              >
                                {d} DPI
                              </button>
                            ))}
                          </div>
                          <p className="mt-1 text-[9px] text-muted-foreground/70 leading-snug">
                            At {dpi} DPI: label ≈ {labelWidthMm}×{labelLengthMm} mm · 1 dot = {dotSizeMm.toFixed(4)} mm
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Barcode config */}
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
                        <Barcode className="h-4 w-4" aria-hidden="true" /> Barcode Config
                      </h3>
                      <div className="space-y-3">
                        {/* Position X, Y */}
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label htmlFor="zpl-x" className="text-[10px] font-semibold">
                              Position X (dots)
                            </Label>
                            <Input
                              id="zpl-x"
                              type="number"
                              min={0}
                              max={32000}
                              value={posX}
                              onChange={(e) =>
                                setPosX(Math.min(32000, Math.max(0, parseInt(e.target.value || '0', 10) || 0)))
                              }
                              className="mt-1 text-xs sm:text-sm h-9"
                            />
                          </div>
                          <div>
                            <Label htmlFor="zpl-y" className="text-[10px] font-semibold">
                              Position Y (dots)
                            </Label>
                            <Input
                              id="zpl-y"
                              type="number"
                              min={0}
                              max={32000}
                              value={posY}
                              onChange={(e) =>
                                setPosY(Math.min(32000, Math.max(0, parseInt(e.target.value || '0', 10) || 0)))
                              }
                              className="mt-1 text-xs sm:text-sm h-9"
                            />
                          </div>
                        </div>
                        {/* Barcode type dropdown */}
                        <div>
                          <Label htmlFor="zpl-type" className="text-[10px] font-semibold">
                            Barcode type (10 ZPL II types)
                          </Label>
                          <select
                            id="zpl-type"
                            value={bcCmd}
                            onChange={(e) => setBcCmd(e.target.value)}
                            className="mt-1 w-full h-9 rounded-md border border-input bg-background px-2 text-xs sm:text-sm"
                          >
                            {BARCODE_TYPES.map((t) => (
                              <option key={t.cmd} value={t.cmd}>
                                {t.name} (^{t.cmd})
                              </option>
                            ))}
                          </select>
                          <p className="mt-1 text-[9px] text-muted-foreground/70 leading-snug">
                            {bcType.hint}
                          </p>
                        </div>
                        {/* Bar height + narrow bar width + ratio (only for 1D) */}
                        {bcType.usesBy && (
                          <div className="grid grid-cols-3 gap-2 sm:gap-3">
                            <div>
                              <Label htmlFor="zpl-bh" className="text-[10px] font-semibold">
                                Bar height (dots)
                              </Label>
                              <Input
                                id="zpl-bh"
                                type="number"
                                min={1}
                                max={32000}
                                value={barHeight}
                                onChange={(e) =>
                                  setBarHeight(Math.min(32000, Math.max(1, parseInt(e.target.value || '1', 10) || 1)))
                                }
                                className="mt-1 text-xs sm:text-sm h-9"
                              />
                            </div>
                            <div>
                              <Label htmlFor="zpl-nb" className="text-[10px] font-semibold">
                                Narrow bar (1-10)
                              </Label>
                              <Input
                                id="zpl-nb"
                                type="number"
                                min={1}
                                max={10}
                                value={narrowBar}
                                onChange={(e) =>
                                  setNarrowBar(Math.min(10, Math.max(1, parseInt(e.target.value || '1', 10) || 1)))
                                }
                                className="mt-1 text-xs sm:text-sm h-9"
                              />
                            </div>
                            <div>
                              <Label htmlFor="zpl-ratio" className="text-[10px] font-semibold">
                                Ratio (W:N)
                              </Label>
                              <select
                                id="zpl-ratio"
                                value={ratio}
                                onChange={(e) => setRatio(e.target.value as '2.0' | '2.5' | '3.0')}
                                className="mt-1 w-full h-9 rounded-md border border-input bg-background px-2 text-xs sm:text-sm"
                              >
                                <option value="2.0">2.0</option>
                                <option value="2.5">2.5</option>
                                <option value="3.0">3.0</option>
                              </select>
                            </div>
                          </div>
                        )}
                        {/* Bar height for 2D types that take a height param (PDF417, Data Matrix uses ^BY only) */}
                        {!bcType.usesBy && (bcType.paramPattern === 'pdf417' || bcType.paramPattern === 'datamatrix') && (
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <Label htmlFor="zpl-bh2d" className="text-[10px] font-semibold">
                                {bcType.paramPattern === 'datamatrix' ? 'Cell size (dots)' : 'Row height (dots)'}
                              </Label>
                              <Input
                                id="zpl-bh2d"
                                type="number"
                                min={1}
                                max={32000}
                                value={barHeight}
                                onChange={(e) =>
                                  setBarHeight(Math.min(32000, Math.max(1, parseInt(e.target.value || '1', 10) || 1)))
                                }
                                className="mt-1 text-xs sm:text-sm h-9"
                              />
                            </div>
                            {bcType.paramPattern === 'datamatrix' && (
                              <div>
                                <Label htmlFor="zpl-mag2d" className="text-[10px] font-semibold">
                                  Magnification (1-10)
                                </Label>
                                <Input
                                  id="zpl-mag2d"
                                  type="number"
                                  min={1}
                                  max={10}
                                  value={narrowBar}
                                  onChange={(e) =>
                                    setNarrowBar(Math.min(10, Math.max(1, parseInt(e.target.value || '1', 10) || 1)))
                                  }
                                  className="mt-1 text-xs sm:text-sm h-9"
                                />
                              </div>
                            )}
                          </div>
                        )}
                        {/* QR code magnification */}
                        {bcType.paramPattern === 'qrcode' && (
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <Label htmlFor="zpl-qrmag" className="text-[10px] font-semibold">
                                Magnification (1-10)
                              </Label>
                              <Input
                                id="zpl-qrmag"
                                type="number"
                                min={1}
                                max={10}
                                value={narrowBar}
                                onChange={(e) =>
                                  setNarrowBar(Math.min(10, Math.max(1, parseInt(e.target.value || '1', 10) || 1)))
                                }
                                className="mt-1 text-xs sm:text-sm h-9"
                              />
                              <p className="mt-1 text-[9px] text-muted-foreground/70 leading-snug">
                                QR Code uses ^BQN,2,{mag} — 1 = smallest, 10 = largest.
                              </p>
                            </div>
                          </div>
                        )}
                        {/* Print interpretation line + above — for 1D types */}
                        {bcType.usesHeight && (
                          <div className="grid grid-cols-2 gap-3">
                            <label
                              htmlFor="zpl-pl"
                              className="flex items-center gap-1.5 text-[10px] font-semibold cursor-pointer h-9 px-2 rounded-md border border-input bg-background"
                            >
                              <input
                                id="zpl-pl"
                                type="checkbox"
                                checked={printLine}
                                onChange={(e) => setPrintLine(e.target.checked)}
                                className="h-3 w-3"
                              />
                              Interpretation line
                            </label>
                            <label
                              htmlFor="zpl-pla"
                              className="flex items-center gap-1.5 text-[10px] font-semibold cursor-pointer h-9 px-2 rounded-md border border-input bg-background"
                            >
                              <input
                                id="zpl-pla"
                                type="checkbox"
                                checked={printLineAbove}
                                onChange={(e) => setPrintLineAbove(e.target.checked)}
                                className="h-3 w-3"
                              />
                              Line above barcode
                            </label>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Data input */}
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
                        <Code2 className="h-4 w-4" aria-hidden="true" /> Field Data
                      </h3>
                      <Label htmlFor="zpl-data" className="text-[10px] font-semibold">
                        Data to encode (^FD value)
                      </Label>
                      <Input
                        id="zpl-data"
                        value={data}
                        onChange={(e) => setData(e.target.value)}
                        placeholder={bcType.sample}
                        className="mt-1 text-xs sm:text-sm font-mono h-9"
                        aria-describedby="zpl-data-hint"
                      />
                      <p id="zpl-data-hint" className="mt-1 text-[9px] text-muted-foreground/70 leading-snug">
                        {bcType.hint}. For QR Code, the data is prefixed with QA, automatically.
                      </p>
                    </CardContent>
                  </Card>

                  {/* Caption below barcode */}
                  {showCaptionCard && (
                    <Card className="border-border/40 shadow-sm">
                      <CardContent className="p-4 sm:p-6">
                        <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
                          <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                            <Eye className="h-4 w-4" aria-hidden="true" /> Caption Below Barcode
                          </h3>
                          <label
                            htmlFor="zpl-cap-on"
                            className="flex items-center gap-1.5 text-[10px] font-semibold cursor-pointer"
                          >
                            <input
                              id="zpl-cap-on"
                              type="checkbox"
                              checked={includeCaption}
                              onChange={(e) => setIncludeCaption(e.target.checked)}
                              className="h-3 w-3"
                            />
                            Include caption
                          </label>
                        </div>
                        {includeCaption && (
                          <div className="space-y-3">
                            <div>
                              <Label htmlFor="zpl-cap" className="text-[10px] font-semibold">
                                Caption text
                              </Label>
                              <Input
                                id="zpl-cap"
                                value={caption}
                                onChange={(e) => setCaption(e.target.value)}
                                placeholder="Defaults to barcode data"
                                className="mt-1 text-xs sm:text-sm font-mono h-9"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <Label htmlFor="zpl-cap-fs" className="text-[10px] font-semibold">
                                  Font size (10-100)
                                </Label>
                                <Input
                                  id="zpl-cap-fs"
                                  type="number"
                                  min={10}
                                  max={100}
                                  value={captionFontSize}
                                  onChange={(e) =>
                                    setCaptionFontSize(Math.min(100, Math.max(10, parseInt(e.target.value || '30', 10) || 30)))
                                  }
                                  className="mt-1 text-xs sm:text-sm h-9"
                                />
                              </div>
                              <div>
                                <Label htmlFor="zpl-cap-yo" className="text-[10px] font-semibold">
                                  Y offset (dots)
                                </Label>
                                <Input
                                  id="zpl-cap-yo"
                                  type="number"
                                  min={0}
                                  max={32000}
                                  value={captionYOffset}
                                  onChange={(e) =>
                                    setCaptionYOffset(Math.min(32000, Math.max(0, parseInt(e.target.value || '0', 10) || 0)))
                                  }
                                  className="mt-1 text-xs sm:text-sm h-9"
                                />
                              </div>
                            </div>
                            <p className="text-[9px] text-muted-foreground/70 leading-snug">
                              Uses ^A0N font with size {captionFontSize}×{captionFontSize}, positioned {captionYOffset} dots below the barcode.
                            </p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  {/* Validation issues (live) */}
                  {hasValidationIssues && (
                    <div className="p-3 rounded-lg border border-amber-300/60 bg-amber-50 dark:bg-amber-950/20 flex items-start gap-2" role="alert">
                      <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] font-semibold text-amber-800 dark:text-amber-200 mb-0.5">Validation issues:</p>
                        <ul className="text-[10px] text-amber-700 dark:text-amber-300 list-disc list-inside space-y-0.5">
                          {validationIssues.map((iss, i) => (
                            <li key={i}>{iss.message}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {/* Reset */}
                  <div className="flex justify-end">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleReset}
                      className="text-[10px] h-7 px-2"
                    >
                      <RotateCw className="h-3 w-3 mr-1.5" aria-hidden="true" /> Reset to defaults
                    </Button>
                  </div>
                </div>

                {/* ── RIGHT: ZPL preview + PNG preview + actions ── */}
                <div className="space-y-4">
                  {/* PNG preview */}
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                          <ImageIcon className="h-4 w-4" aria-hidden="true" /> PNG Preview
                        </h3>
                        <div className="flex items-center gap-1.5">
                          {isRendering && (
                            <Badge variant="outline" className="text-[10px] gap-1">
                              <Loader2 className="h-2.5 w-2.5 animate-spin" aria-hidden="true" /> Rendering…
                            </Badge>
                          )}
                          {hasResult && !isRendering && (
                            <Badge variant="outline" className="text-[10px] gap-1 text-emerald-600 dark:text-emerald-400">
                              <Check className="h-2.5 w-2.5" aria-hidden="true" /> {bcType.name}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div
                        className="flex flex-col items-center justify-center min-h-[200px] bg-white rounded-lg border border-border/40 p-4 relative overflow-hidden"
                        style={{ aspectRatio: '3 / 2' }}
                      >
                        {/* bwip-js engine load error */}
                        {bwipError && !bwipReady && (
                          <div className="text-center p-3" role="alert">
                            <AlertCircle className="h-6 w-6 text-red-500 mx-auto mb-1" aria-hidden="true" />
                            <p className="text-[11px] text-red-700 dark:text-red-300 leading-relaxed">{bwipError}</p>
                          </div>
                        )}
                        {/* Loading engine */}
                        {!bwipReady && !bwipError && (
                          <div className="flex flex-col items-center gap-2 text-muted-foreground">
                            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                            <p className="text-[10px]">Loading bwip-js barcode engine…</p>
                          </div>
                        )}
                        {/* Canvas */}
                        <canvas
                          ref={canvasRef}
                          className={`max-w-full max-h-[300px] ${hasResult ? '' : 'hidden'}`}
                          aria-label={`PNG preview of ${bcType.name} barcode encoding ${data}`}
                          role="img"
                        />
                        {/* Loading shimmer */}
                        {isRendering && bwipReady && (
                          <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] flex items-center justify-center">
                            <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden="true" />
                          </div>
                        )}
                        {/* Render error */}
                        {showRenderError && (
                          <div className="text-center p-3" role="alert">
                            <AlertTriangle className="h-5 w-5 text-amber-500 mx-auto mb-1" aria-hidden="true" />
                            <p className="text-[11px] text-amber-700 dark:text-amber-300 leading-relaxed">
                              {renderError}
                            </p>
                            <p className="text-[9px] text-muted-foreground mt-1 leading-relaxed">
                              Try an example chip above or check the barcode type&apos;s format hint.
                            </p>
                          </div>
                        )}
                      </div>
                      <p className="mt-2 text-[10px] text-muted-foreground text-center leading-relaxed">
                        Rendered by <a href="https://github.com/metafloor/bwip-js" target="_blank" rel="noopener noreferrer" className="text-primary/80 hover:text-primary underline underline-offset-2">bwip-js</a> — shows the barcode portion of the label. For full label rendering, open the Labelary ZPL simulator.
                      </p>
                    </CardContent>
                  </Card>

                  {/* ZPL text preview */}
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                          <Code2 className="h-4 w-4" aria-hidden="true" /> ZPL II Text
                        </h3>
                        <Button
                          size="sm"
                          onClick={handleCopyZpl}
                          disabled={hasValidationIssues}
                          className="gap-1.5 h-7 text-[11px]"
                          aria-label="Copy ZPL text"
                        >
                          {copiedZpl ? (
                            <>
                              <Check className="h-3 w-3" aria-hidden="true" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" aria-hidden="true" /> Copy ZPL
                            </>
                          )}
                        </Button>
                      </div>
                      <pre
                        className="text-[9px] sm:text-[10px] leading-relaxed font-mono text-foreground p-3 bg-muted/30 border border-border/40 rounded-lg overflow-x-auto whitespace-pre-wrap break-all max-h-72 custom-scrollbar"
                        role="region"
                        aria-label="Generated ZPL II text"
                      >
                        {highlightZpl(zpl)}
                      </pre>
                      <p className="mt-2 text-[10px] text-muted-foreground leading-relaxed">
                        {zpl.split('\n').length} lines · {zpl.length} chars · starts with <code className="px-1 py-0.5 rounded bg-muted font-mono text-[9px]">^XA</code>, ends with <code className="px-1 py-0.5 rounded bg-muted font-mono text-[9px]">^XZ</code>.
                      </p>
                    </CardContent>
                  </Card>

                  {/* Output actions */}
                  <Card className="border-border/40 shadow-sm">
                    <CardContent className="p-4 sm:p-6">
                      <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
                        <Download className="h-4 w-4" aria-hidden="true" /> Output Actions
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <Button
                          variant="default"
                          size="sm"
                          onClick={handleCopyZpl}
                          disabled={hasValidationIssues}
                          className="gap-1.5 h-9 text-xs"
                          aria-label="Copy ZPL text to clipboard"
                        >
                          {copiedZpl ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" /> Copy ZPL
                            </>
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleDownloadZpl}
                          disabled={hasValidationIssues}
                          className="gap-1.5 h-9 text-xs"
                          aria-label="Download .zpl file"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" /> Download .zpl
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleOpenLabelary}
                          disabled={hasValidationIssues}
                          className="gap-1.5 h-9 text-xs"
                          aria-label="Open ZPL in Labelary simulator (new tab)"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> Labelary
                        </Button>
                      </div>
                      <p className="mt-2 text-[10px] text-muted-foreground leading-relaxed">
                        Send the .zpl file to your printer via Zebra Setup Utilities (USB), Zebra Print Station (mobile),
                        or a network spooler (<code className="px-1 py-0.5 rounded bg-muted font-mono text-[9px]">COPY label.zpl \\\\printer\\share</code> / <code className="px-1 py-0.5 rounded bg-muted font-mono text-[9px]">lp -d printer label.zpl</code>).
                      </p>
                      {/* Hidden form to POST the ZPL to Labelary's viewer (opens _blank) */}
                      <form
                        ref={labelaryFormRef}
                        action="https://api.labelary.com/v1/printers/8dpmm/labels/203dpi/4x2/0/"
                        method="post"
                        encType="application/octet-stream"
                        target="_blank"
                        style={{ display: 'none' }}
                        aria-hidden="true"
                      >
                        <input type="hidden" name="file" value="" />
                      </form>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3.5: HERO IMAGE (Google Discover friendly)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background" aria-label="ZPL generator illustration">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-8">
            <div className="max-w-4xl mx-auto">
              <figure className="rounded-2xl overflow-hidden border border-border/40 shadow-sm bg-muted/20">
                <img
                  src="/images/barcode-tools/zpl-generator.png"
                  alt="Free ZPL II generator online creating Zebra printer label commands with barcode preview — ZPL code creator for thermal label printers"
                  width={1344}
                  height={768}
                  loading="eager"
                  decoding="async"
                  className="w-full h-auto object-cover"
                />
                <figcaption className="sr-only">Illustration: generate ZPL II printer commands for Zebra and other thermal label printers — Code 128, EAN-13, UPC-A, QR Code, live PNG preview.</figcaption>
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
                The Best Free ZPL Generator
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Real ZPL II text for Zebra, Honeywell, and TSC industrial label printers — fast, free, no signup.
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
                Three Steps to a Print-Ready ZPL Label
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 max-w-4xl mx-auto">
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
                ZPL Labels for Every Industry
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From warehouse pallets to hospital UDI codes — ZPL II is the de-facto label language for industrial printers.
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
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to ZPL generator">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  ZPL Generator: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about ZPL II label commands, Zebra thermal printers, and how to generate labels free.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is ZPL?</h3>
                <p>
                  ZPL stands for <strong>Zebra Programming Language</strong>. It is a small text-based command
                  language used to print labels on <strong>Zebra thermal printers</strong> and other industrial
                  label printers like Honeywell and TSC. The current version is called <strong>ZPL II</strong>.
                  A ZPL label is just a short list of text lines. Each line is one command that tells the printer
                  what to do — like draw a barcode, print a line of text, or move to a new spot on the label.
                </p>
                <p>
                  Every ZPL command starts with the <code>^</code> symbol (called a caret) and then two letters.
                  For example, <code>^XA</code> means <em>start the label</em>, <code>^FD</code> means
                  <em>field data</em> (the text or numbers you want to print), and <code>^XZ</code> means
                  <em>end the label</em>. A whole ZPL label is usually only a few lines long. You can write
                  ZPL code by hand, but a <strong>ZPL generator</strong> makes the code for you in seconds.
                </p>

                <h3>Why Use Our Free ZPL Generator?</h3>
                <p>
                  Our free ZPL generator was built to be the simplest way to make ZPL II label code online.
                  Here is what you get:
                </p>
                <ul>
                  <li><strong>Generate ZPL II code instantly</strong> — type your data and copy the ready-to-print ZPL text.</li>
                  <li><strong>Live PNG preview</strong> — see a real image of your barcode before you print anything.</li>
                  <li><strong>10 barcode types</strong> — Code 128, EAN-13, UPC-A, ITF, Code 39, PDF417, Data Matrix, QR Code, GS1 DataBar, and EAN-8.</li>
                  <li><strong>Runs in your browser</strong> — 100% client-side. Your data never leaves your device.</li>
                  <li><strong>Free forever, no signup</strong> — no account, no email, no API key, no watermarks.</li>
                </ul>

                <h3>How ZPL Works: A Simple Explanation</h3>
                <p>
                  ZPL is a list of short text commands. Every command starts with the <code>^</code> caret symbol
                  followed by two letters and then some numbers or text. The numbers tell the printer
                  <strong>where</strong> and <strong>how big</strong> to print, and the text says
                  <strong>what</strong> to print. The printer reads each line one by one, top to bottom, and
                  prints the label exactly as told.
                </p>
                <p>
                  Here are the four commands you will see in almost every ZPL label:
                </p>
                <ul>
                  <li><code>^XA</code> — <strong>start the label</strong>. Always the first line.</li>
                  <li><code>^FO20,50</code> — <strong>field origin</strong>. Tells the printer the x (across) and y (down) position in dots. <code>^FO20,50</code> means 20 dots from the left edge and 50 dots from the top.</li>
                  <li><code>^FDHello^FS</code> — <strong>field data</strong>. The actual text or barcode value to print. <code>^FS</code> means <em>field separator</em> (end of this field).</li>
                  <li><code>^XZ</code> — <strong>end the label</strong>. Always the last line.</li>
                </ul>
                <p>
                  That is the whole idea. The ZPL generator builds these lines for you so you do not have to
                  remember the codes by heart.
                </p>

                <h3>Step-by-Step: Using the ZPL Generator</h3>
                <p>
                  Follow these four steps to generate a working ZPL label:
                </p>
                <ol>
                  <li><strong>Pick your barcode type.</strong> Choose Code 128 for shipping, EAN-13 for retail products, UPC-A for North American retail, or QR Code for asset tags and URLs.</li>
                  <li><strong>Enter your data.</strong> Type the numbers or text you want the barcode to encode — for example a 12-digit UPC number or a tracking ID.</li>
                  <li><strong>Set label size and position.</strong> Tell the tool how wide and tall the label stock is (in dots) and where the barcode and caption should sit using x and y values.</li>
                  <li><strong>Copy the ZPL code or print the PNG preview.</strong> Click <em>Copy</em> to grab the ZPL text and send it to your printer, or save the PNG image to verify the layout visually first.</li>
                </ol>

                <h3>Real-World Examples of ZPL Labels</h3>
                <p>Here are three common labels that a ZPL generator makes easy:</p>
                <ul>
                  <li><strong>Shipping label with Code 128 + address</strong> — used by parcel carriers. The barcode carries a long tracking number (up to 30+ characters) and the human-readable address sits below.</li>
                  <li><strong>Retail label with EAN-13 + price</strong> — used on store shelves worldwide. The 13-digit EAN-13 barcode encodes the product GTIN and the caption shows the price and product name.</li>
                  <li><strong>Asset tag with QR code + serial</strong> — used for IT equipment tracking. The QR code links to a maintenance page and the printed serial number helps workers read the tag without a scanner.</li>
                </ul>

                <h3>Who Uses a ZPL Generator? Industries and Roles</h3>
                <p>
                  ZPL II is the de-facto label language for industrial thermal label printers. Many fields rely
                  on it every day:
                </p>
                <ul>
                  <li><strong>Logistics &amp; Shipping</strong> — parcel labels, packing slips, and carrier-compliant shipping labels.</li>
                  <li><strong>Retail</strong> — shelf-edge price labels, product stickers, and weight labels for fresh goods.</li>
                  <li><strong>Manufacturing</strong> — work-in-progress tags, part labels, and carton labels on the production line.</li>
                  <li><strong>Healthcare</strong> — patient wristbands, specimen tube labels, and pharmacy unit-dose labels.</li>
                  <li><strong>Warehousing</strong> — bin labels, location labels, and pallet SSCC labels for stock control.</li>
                </ul>

                <h3>ZPL Glossary: Key Terms Explained</h3>
                <dl>
                  <dt><strong>ZPL</strong></dt>
                  <dd>Zebra Programming Language — the original text-based command language for Zebra printers.</dd>
                  <dt><strong>ZPL II</strong></dt>
                  <dd>The modern version of ZPL. Adds faster printing and more commands. Almost every Zebra printer in use today speaks ZPL II.</dd>
                  <dt><strong>Zebra Printer</strong></dt>
                  <dd>A brand of industrial thermal label printer. Zebra models include the ZT411, ZT421, ZD420, ZD621, GX420, and many others.</dd>
                  <dt><strong>Thermal Label</strong></dt>
                  <dd>A label printed using heat, not ink. Either direct thermal (heat-sensitive paper) or thermal transfer (a heated ribbon melts wax or resin onto the label).</dd>
                  <dt><strong>^FO (Field Origin)</strong></dt>
                  <dd>The ZPL command that sets the x and y position of the next field, measured in dots from the top-left corner of the label.</dd>
                  <dt><strong>^FD (Field Data)</strong></dt>
                  <dd>The ZPL command that holds the actual text or barcode value you want to print. Closed by ^FS.</dd>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Keep these five tips in mind and your ZPL labels will print cleanly every time:</p>
                <ul>
                  <li><strong>Know your printer model.</strong> Each Zebra model has a fixed DPI (203, 300, or 600). The DPI decides how many dots make one inch, so pick the right one in the tool.</li>
                  <li><strong>Set label width (^PW) and length (^LL) to match stock.</strong> Wrong sizes make the printer cut the label in the wrong spot or waste media.</li>
                  <li><strong>Use ^CI28 for UTF-8 text.</strong> This tells the printer to expect international characters and symbols, which is needed for non-English labels.</li>
                  <li><strong>Preview before printing.</strong> Always check the PNG preview first. It saves labels, ribbon, and time.</li>
                  <li><strong>Save ZPL as .prn files.</strong> Many print spoolers expect the <code>.prn</code> extension for raw ZPL files. Rename your <code>.zpl</code> to <code>.prn</code> if your spooler complains.</li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>Four mistakes cause most ZPL printing problems. Skip them and you will save hours:</p>
                <ul>
                  <li><strong>Forgetting ^XA at the start and ^XZ at the end.</strong> Without these, the printer will not see a complete label and will skip it.</li>
                  <li><strong>Mixing up x and y coordinates.</strong> In <code>^FO</code> the first number is x (across) and the second is y (down). Swap them and your field lands in the wrong place.</li>
                  <li><strong>Wrong DPI scaling.</strong> If your label was designed at 203 DPI but the printer is 300 DPI, the barcode will look stretched. Always match the tool's DPI to the printer.</li>
                  <li><strong>Using unsupported characters.</strong> Some special symbols are not in the default ZPL font table. Use <code>^CI28</code> for UTF-8 or switch to a TrueType font with <code>^A@</code>.</li>
                </ul>

                <h3>ZPL Generator vs Label Design Software</h3>
                <p>
                  Paid label design software like <strong>BarTender</strong>, <strong>ZebraDesigner</strong>,
                  and <strong>NiceLabel</strong> gives you drag-and-drop design, database connections, and
                  print automation. They are great if you print thousands of varying labels every day across
                  a big factory. The downside is cost (hundreds of dollars per seat), install time, and
                  learning curve.
                </p>
                <p>
                  Our free ZPL generator is the right pick when you need a quick, correct ZPL II label without
                  installing anything. It covers the most common barcode types and label sizes, runs in any
                  browser, and never charges you. For one-off labels, prototype testing, or learning how
                  ZPL commands work, the free tool is faster and easier than the paid suites.
                </p>

                <h3>Ready to Generate Your ZPL Label?</h3>
                <p>
                  You now know what ZPL is, how ZPL commands work, who uses ZPL labels, and the common mistakes
                  to dodge. Pick a barcode type, type your data, copy the ZPL II code, and print it on your
                  Zebra, Honeywell, or TSC thermal label printer. It is free, private, and takes about ten
                  seconds. <a href="#tool">Jump back to the generator above ↑</a>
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
            SECTION 8: FINAL CTA (primary gradient)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">
              Ready to Generate ZPL Labels?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no rate limit. 10 ZPL barcode types. Live ZPL text + PNG preview. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Code2 className="h-4 w-4" /> Open the Generator
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              Want more?{' '}
              <a
                href="/barcode-generator/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Open the full Barcode Generator
              </a>{' '}
              ·{' '}
              <a
                href="/barcode-labels/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Generate Printable Barcode Labels
              </a>{' '}
              ·{' '}
              <a
                href="/barcode-embed/"
                className="text-white/80 underline underline-offset-2 hover:text-white"
              >
                Embed Barcodes on a Website
              </a>
            </div>
          </div>
        </section>

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
