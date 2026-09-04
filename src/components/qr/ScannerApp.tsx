'use client';

/**
 * QREndless — Scanner App (v7 — Complete Rewrite)
 * Full-screen QR/barcode scanner with camera, upload, and bulk scanning.
 *
 * KEY FIX over v4/v5/v6 — "Doesn't Update" Reactivity Bug:
 *   The previous versions used ref bridges (addResultRef, addDecodedResultsRef,
 *   setLiveDetectionsRef) to pass store actions into async callbacks. These refs
 *   could go stale and were never properly synchronized, causing scan results to
 *   not appear in the UI.
 *
 *   FIX: All async callbacks (scan loop .then(), timers, devicechange handlers)
 *   now call `useScannerStore.getState()` directly to get the freshest actions.
 *   Only the render path uses individual store selectors.
 *   No more ref bridges. No more stale closures.
 *
 * Architecture:
 *   3 modes via tabs: Upload, Camera, Bulk
 *   - Upload: drag & drop / file select → worker pool → result panel
 *   - Camera: live video → ~24fps frame capture → worker pool → bounding boxes
 *   - Bulk: BulkScanner sub-component (imported, read-only)
 *
 * Camera features:
 *   - Continuous multi-scan (doesn't stop on first code)
 *   - Bounding box overlay with object-cover-aware scaling
 *   - Torch toggle, zoom slider, flip camera
 *   - Dedup: content key + 3-second cooldown Map
 *   - devicechange listener for USB hot-plug
 *   - videoTrack.onended for permission revoke
 *   - Race condition guard (cameraVersionRef)
 *
 * Security & Privacy:
 *   - 100% browser-based — no server upload
 *   - PII masking for display, original content for copy
 *   - CSV injection prevention in exports
 *   - SVG not allowed in image types (XSS risk)
 *   - Safe URL validation before opening links
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import {
  useScannerStore,
  getSafeUrl,
  getSafeGeoUrl,
  sanitizeContent,
  maskSensitiveData,
  MAX_IMAGE_DIMENSION,
  MAX_FILE_SIZE,
  ABSOLUTE_MAX_DIM,
  MAX_CANVAS_BYTES,
  ALLOWED_IMAGE_TYPES,
  type ScanResult,
  type ScanMethod,
  type BarcodeFormat,
} from '@/lib/scanner-store';
import { getScannerPool, resetScannerPoolSingleton, type DecodedResult } from '@/lib/worker-pool';
import jsQR from 'jsqr'; // v53: Direct import — same as enhancer, no async/worker overhead
import { DesignJsonButtons } from '@/components/shared/DesignJsonButtons';
import { UploadJsonButton } from '@/components/shared/UploadJsonButton';
import BulkScanner from '@/components/qr/BulkScanner';
import {
  Camera, Upload, X, Copy, ExternalLink, Check, SwitchCamera,
  Wifi, Mail, Phone, MapPin, User, MessageSquare, Link2, FileText,
  Trash2, History, ChevronDown, Shield, Scan, ImageIcon,
  Share2, AlertTriangle, RotateCcw, QrCode, XCircle,
  Layers, Flashlight, FlashlightOff, ZoomIn, ZoomOut,
  FileSpreadsheet, Braces, ArrowLeft,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';

// ─── Format Label Helper ───────────────────────────────────────────────────

function getFormatLabel(format: BarcodeFormat): string {
  const labels: Record<BarcodeFormat, string> = {
    QR_CODE: 'QR Code',
    DATA_MATRIX: 'Data Matrix',
    AZTEC: 'Aztec',
    PDF_417: 'PDF417',
    CODE_128: 'Code 128',
    CODE_39: 'Code 39',
    CODE_93: 'Code 93',
    EAN_13: 'EAN-13',
    EAN_8: 'EAN-8',
    UPC_A: 'UPC-A',
    UPC_E: 'UPC-E',
    ITF: 'ITF',
    CODABAR: 'Codabar',
    UNKNOWN: 'Barcode',
  };
  return labels[format] || 'Barcode';
}

// ─── Type Helpers ──────────────────────────────────────────────────────────

function getTypeIcon(type: ScanResult['type'], size = 16) {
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

function getTypeLabel(type: ScanResult['type'], format?: BarcodeFormat) {
  if (format && format !== 'QR_CODE' && format !== 'UNKNOWN') {
    return getFormatLabel(format);
  }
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

function getTypeColor(type: ScanResult['type']) {
  switch (type) {
    case 'url': return 'bg-primary/10 text-primary dark:bg-primary/20';
    case 'email': return 'bg-primary/10 text-primary dark:bg-primary/20';
    case 'phone': return 'bg-primary/10 text-primary dark:bg-primary/20';
    case 'wifi': return 'bg-primary/10 text-primary dark:bg-primary/20';
    case 'vcard': return 'bg-primary/10 text-primary dark:bg-primary/20';
    case 'sms': return 'bg-primary/10 text-primary dark:bg-primary/20';
    case 'geo': return 'bg-primary/10 text-primary dark:bg-primary/20';
    case 'other': return 'bg-primary/10 text-primary dark:bg-primary/20';
    default: return 'bg-muted text-muted-foreground';
  }
}

function parseContent(result: ScanResult): { label: string; detail: string; link?: string } {
  const { content, type } = result;
  switch (type) {
    case 'url': {
      const safeUrl = getSafeUrl(content);
      if (safeUrl) {
        try {
          const url = new URL(safeUrl);
          return { label: url.hostname + url.pathname, detail: content, link: safeUrl };
        } catch (error) {
          console.warn('[ScannerApp] URL parse failed:', error);
          return { label: content, detail: content };
        }
      }
      return { label: content, detail: content };
    }
    case 'email':
      return { label: content.replace(/^mailto:/i, '').split('?')[0], detail: content };
    case 'phone':
      return { label: content.replace(/^tel:/i, ''), detail: content };
    case 'wifi': {
      // NOTE: This regex doesn't handle escaped semicolons (\;) in SSIDs per the WiFi QR spec.
      // Most real-world QR generators don't escape semicolons, so this covers 99%+ of cases.
      const ssid = content.match(/S:([^;]*)/)?.[1] || 'WiFi Network';
      return { label: ssid, detail: content };
    }
    case 'vcard': {
      const name = content.match(/^FN:(.+)/m)?.[1] || 'Contact';
      return { label: name, detail: content };
    }
    case 'sms': {
      const num = content.replace(/^smsto:/i, '').split(',')[0];
      return { label: num, detail: content };
    }
    case 'geo': {
      const safeGeo = getSafeGeoUrl(content);
      const coords = content.replace(/^geo:/i, '');
      return { label: coords, detail: content, link: safeGeo || undefined };
    }
    default:
      return { label: content.length > 80 ? content.slice(0, 80) + '...' : content, detail: content };
  }
}

// ─── Clipboard Utility (with fallback) ──────────────────────────────────────

async function safeCopyToClipboard(text: string): Promise<boolean> {
  if (!navigator.clipboard?.writeText) {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      return true;
    } catch (error) {
      console.warn('[ScannerApp] clipboard execCommand fallback failed:', error);
      return false;
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    console.warn('[ScannerApp] clipboard writeText failed:', error);
    return false;
  }
}

// ─── Image Downscale Utility (VECTOR 1 hardened) ─────────────────────────

/**
 * Check if canvas has only fully transparent pixels (no image data at all).
 *
 * PREVIOUS BUG: The old isCanvasBlank() checked for all-black OR all-white
 * samples, which caused FALSE REJECTIONS of valid QR code images.  A QR code
 * that is mostly black modules would have all 5 sample pixels be (0,0,0) →
 * the function incorrectly returned "blank" and the scan was aborted.
 *
 * FIX: Only check for fully transparent pixels (alpha=0).  A real image
 * composited onto the white-fill background will NEVER be fully transparent.
 * Black and white pixels are valid QR code data — don't reject them.
 */
function isCanvasBlank(ctx: CanvasRenderingContext2D, w: number, h: number): boolean {
  if (w === 0 || h === 0) return true;
  // Sample 5 pixels: 4 corners + center
  const points = [
    { x: 0, y: 0 },
    { x: w - 1, y: 0 },
    { x: 0, y: h - 1 },
    { x: w - 1, y: h - 1 },
    { x: Math.floor(w / 2), y: Math.floor(h / 2) },
  ];
  for (const p of points) {
    const d = ctx.getImageData(p.x, p.y, 1, 1).data;
    // If ANY sample pixel has non-zero alpha, the canvas has real image data
    if (d[3] !== 0) return false;
  }
  // All sampled pixels are fully transparent — canvas is truly blank
  return true;
}

/**
 * Progressive downscale for VERY large images (e.g., 4096×4096+ QR codes).
 *
 * PROBLEM: Drawing a 16384×16384 image onto a 4096×4096 canvas in one step
 * causes Chrome to silently produce a BLANK canvas (browser OOM protection).
 * The canvas appears to work but all pixels are transparent.
 *
 * FIX: Downscale in steps — each step halves the dimensions. Browsers handle
 * 2× downscaling reliably. For a 16384×16384 image:
 *   Step 1: 16384 → 8192 (half)
 *   Step 2: 8192 → 4096 (target)
 * Each intermediate canvas is a valid, non-blank image.
 *
 * Memory-safe: Each step's canvas is small enough to avoid OOM.
 * Fast: 2-3 extra drawImage calls take <50ms total.
 */
function progressiveDownscale(
  img: HTMLImageElement | HTMLCanvasElement,
  targetMaxDim: number,
  sourceWidth: number,
  sourceHeight: number
): { canvas: HTMLCanvasElement; width: number; height: number } {
  // Calculate target dimensions
  let w = sourceWidth;
  let h = sourceHeight;
  if (w > targetMaxDim || h > targetMaxDim) {
    const ratio = Math.min(targetMaxDim / w, targetMaxDim / h);
    w = Math.max(1, Math.round(w * ratio));
    h = Math.max(1, Math.round(h * ratio));
  }

  // If already within target, just draw directly
  if (sourceWidth <= targetMaxDim && sourceHeight <= targetMaxDim) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return { canvas, width: w, height: h };
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return { canvas, width: w, height: h };
  }

  // Progressive downscale: halve dimensions until close to target
  let current: HTMLImageElement | HTMLCanvasElement = img;
  let currentW = sourceWidth;
  let currentH = sourceHeight;

  while (currentW > targetMaxDim * 2 || currentH > targetMaxDim * 2) {
    const halfW = Math.max(1, Math.round(currentW / 2));
    const halfH = Math.max(1, Math.round(currentH / 2));
    const stepCanvas = document.createElement('canvas');
    stepCanvas.width = halfW;
    stepCanvas.height = halfH;
    const stepCtx = stepCanvas.getContext('2d', { willReadFrequently: true });
    if (!stepCtx) break; // Fallback: try direct draw
    stepCtx.fillStyle = '#FFFFFF';
    stepCtx.fillRect(0, 0, halfW, halfH);
    stepCtx.drawImage(current, 0, 0, halfW, halfH);
    current = stepCanvas;
    currentW = halfW;
    currentH = halfH;
  }

  // Final step to exact target size
  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = w;
  finalCanvas.height = h;
  const finalCtx = finalCanvas.getContext('2d', { willReadFrequently: true });
  if (!finalCtx) return { canvas: finalCanvas, width: w, height: h };
  finalCtx.fillStyle = '#FFFFFF';
  finalCtx.fillRect(0, 0, w, h);
  finalCtx.drawImage(current, 0, 0, w, h);
  return { canvas: finalCanvas, width: w, height: h };
}

function downscaleImage(
  img: HTMLImageElement,
  maxDim: number
): { canvas: HTMLCanvasElement; width: number; height: number; ctx: CanvasRenderingContext2D | null } {
  const w = img.naturalWidth;
  const h = img.naturalHeight;

  // For very large images, use progressive downscaling to avoid browser OOM
  if (w > 4096 || h > 4096) {
    const { canvas, width: outW, height: outH } = progressiveDownscale(img, maxDim, w, h);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return { canvas, width: outW, height: outH, ctx: null };
    // Verify canvas received data
    if (isCanvasBlank(ctx, outW, outH)) {
      return { canvas, width: outW, height: outH, ctx: null };
    }
    return { canvas, width: outW, height: outH, ctx };
  }

  // Standard path for normal-sized images
  let outW = w;
  let outH = h;
  if (outW > maxDim || outH > maxDim) {
    const ratio = Math.min(maxDim / outW, maxDim / outH);
    outW = Math.max(1, Math.round(outW * ratio));
    outH = Math.max(1, Math.round(outH * ratio));
  }
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { canvas, width: outW, height: outH, ctx: null };

  // SAFETY NET: Fill with solid white background FIRST — guarantees zero transparent
  // pixels in the buffer. PNG QR codes with transparent backgrounds will composite
  // correctly onto white instead of becoming "gray sludge" from premultiplied alpha.
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, outW, outH);

  ctx.drawImage(img, 0, 0, outW, outH);

  // Verify the canvas actually received pixel data (not blank)
  if (isCanvasBlank(ctx, outW, outH)) {
    return { canvas, width: outW, height: outH, ctx: null };
  }

  return { canvas, width: outW, height: outH, ctx };
}

// ─── Main-Thread BarcodeDetector (v10 — Critical Reliability Fix) ─────────
// The native BarcodeDetector API works perfectly on HTMLCanvasElement
// in the main thread — that's what it was designed for. Other successful
// QR scanner websites use this directly. It's hardware-accelerated and
// catches QR codes that jsQR and ZXing miss.
// Available in Chrome, Edge, Opera, Android Browser (80%+ of users).

type MainThreadBarcodeDetector = {
  detect(image: HTMLCanvasElement | HTMLImageElement | HTMLVideoElement | Blob | ImageBitmap): Promise<Array<{
    rawValue: string;
    format: string;
    boundingBox: DOMRectReadOnly;
    cornerPoints: Array<{ x: number; y: number }>;
  }>>;
};

let _mainDetector: MainThreadBarcodeDetector | null = null;
let _mainDetectorChecked = false;
let _mainDetectorScanCount = 0;
// v11 FIX: Reset detector every 50 scans to prevent stale state
const MAIN_DETECTOR_RESET_INTERVAL = 50;

function getMainThreadDetector(): MainThreadBarcodeDetector | null {
  _mainDetectorScanCount++;
  if (_mainDetectorScanCount >= MAIN_DETECTOR_RESET_INTERVAL) {
    _mainDetector = null;
    _mainDetectorScanCount = 0;
    _mainDetectorChecked = false;
  }
  if (_mainDetectorChecked) return _mainDetector;
  _mainDetectorChecked = true;
  if (typeof window === 'undefined') return null;
  if (!('BarcodeDetector' in window)) return null;
  try {
    const DetectorClass = BarcodeDetector;
    _mainDetector = new DetectorClass({
      formats: ['qr_code', 'aztec', 'data_matrix', 'pdf417',
        'code_128', 'code_39', 'code_93',
        'ean_13', 'ean_8', 'upc_a', 'upc_e', 'itf', 'codabar'],
    }) as MainThreadBarcodeDetector;
  } catch (error) {
    console.warn('[ScannerApp] BarcodeDetector init failed:', error);
    _mainDetector = null;
  }
  return _mainDetector;
}

// v51 Fix 3: Pre-warm BarcodeDetector with a tiny dummy canvas.
// The first detect() call pays 100-300ms for JIT/library loading.
// By running a dummy detection on mount, we eliminate this cold-start latency.
function preWarmBarcodeDetector() {
  if (typeof window === 'undefined' || !('BarcodeDetector' in window)) return;
  try {
    const detector = getMainThreadDetector();
    if (!detector) return;
    // Create a tiny 1×1 dummy canvas to warm up the detector
    const dummyCanvas = document.createElement('canvas');
    dummyCanvas.width = 1;
    dummyCanvas.height = 1;
    detector.detect(dummyCanvas).catch(() => {});
  } catch {}
}

/** Try the native BarcodeDetector on a canvas element (main thread) */
async function tryMainThreadBarcodeDetector(
  canvas: HTMLCanvasElement
): Promise<Array<{ content: string; format: string; bounds: { x: number; y: number }[] }>> {
  const detector = getMainThreadDetector();
  if (!detector) return [];

  try {
    const detected = await detector.detect(canvas);
    const results: Array<{ content: string; format: string; bounds: { x: number; y: number }[] }> = [];
    for (const barcode of detected) {
      if (!barcode.rawValue) continue;

      const formatMap: Record<string, string> = {
        'qr_code': 'QR_CODE', 'aztec': 'AZTEC', 'data_matrix': 'DATA_MATRIX',
        'pdf417': 'PDF_417', 'code_128': 'CODE_128', 'code_39': 'CODE_39',
        'code_93': 'CODE_93', 'ean_13': 'EAN_13', 'ean_8': 'EAN_8',
        'upc_a': 'UPC_A', 'upc_e': 'UPC_E', 'itf': 'ITF', 'codabar': 'CODABAR',
      };
      const corners = barcode.cornerPoints && barcode.cornerPoints.length >= 4
        ? barcode.cornerPoints.map((pt) => ({ x: Math.round(pt.x * 100) / 100, y: Math.round(pt.y * 100) / 100 }))
        : [
            { x: barcode.boundingBox.x, y: barcode.boundingBox.y },
            { x: barcode.boundingBox.x + barcode.boundingBox.width, y: barcode.boundingBox.y },
            { x: barcode.boundingBox.x + barcode.boundingBox.width, y: barcode.boundingBox.y + barcode.boundingBox.height },
            { x: barcode.boundingBox.x, y: barcode.boundingBox.y + barcode.boundingBox.height },
          ];

      results.push({
        content: barcode.rawValue,
        format: formatMap[barcode.format] || barcode.format.toUpperCase(),
        bounds: corners,
      });
    }
    return results;
  } catch (error) {
    console.warn('[ScannerApp] BarcodeDetector scan failed:', error);
    return [];
  }
}

// ─── Dedup Cooldown ────────────────────────────────────────────────────────
// v51b: Reverted from 500ms back to 1500ms — 500ms caused too many duplicate
// detections flooding the UI (history, sound, flash all fired rapidly).
// 1500ms is a balance: faster than original 3000ms but not flooding.
const DEDUP_COOLDOWN_MS = 1500;

// ─── Camera Scanner ────────────────────────────────────────────────────────

function CameraScanner() {
  // Refs for DOM elements and scan loop state
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const lastScanTime = useRef<number>(0);
  const lastVideoDimensions = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const scanLoopActive = useRef(false);
  const cameraVersionRef = useRef(0);
  const scanLineRef = useRef<HTMLDivElement>(null);
  const bdInFlightRef = useRef(false);
  const workerInFlightRef = useRef(false);
  const previousDetectionKeysRef = useRef<Map<string, number>>(new Map());
  const videoTrackRef = useRef<MediaStreamTrack | null>(null);
  // VECTOR 4: Dropped frame counter for monitoring worker pool backlog
  const droppedFrameCountRef = useRef<number>(0);
  const lastDroppedFrameLogRef = useRef<number>(0);
  // v51 Fix 2: Early-cancel flag — when BD finds a code, skip the worker scan
  // for that frame (saves 50-200ms of wasted worker work).
  const bdFoundThisFrameRef = useRef(false);

  // Individual store selectors for the render path
  const cameraFacing = useScannerStore((s) => s.cameraFacing);
  const cameraError = useScannerStore((s) => s.cameraError);
  const status = useScannerStore((s) => s.status);
  const scanCount = useScannerStore((s) => s.scanCount);
  const liveDetections = useScannerStore((s) => s.liveDetections);
  const torchActive = useScannerStore((s) => s.torchActive);
  const zoomLevel = useScannerStore((s) => s.zoomLevel);

  // Capabilities state
  const [torchCapable, setTorchCapable] = useState(false);
  const [zoomRange, setZoomRange] = useState<{ min: number; max: number } | null>(null);

  // ─── Camera start/stop ──────────────────────────────────────────────────

  const stopCameraResources = useCallback(() => {
    scanLoopActive.current = false;
    bdInFlightRef.current = false;
    workerInFlightRef.current = false;
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = 0;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.onended = null;
        track.stop();
      });
      streamRef.current = null;
    }
    videoTrackRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    ctxRef.current = null;
    lastVideoDimensions.current = { w: 0, h: 0 };
    previousDetectionKeysRef.current.clear();
    // Use getState() to avoid stale closure on these store actions
    useScannerStore.getState().setLiveDetections([]);
    useScannerStore.getState().setTorchActive(false);
    useScannerStore.getState().setZoom(1);
  }, []);

  const startCamera = useCallback(async () => {
    // Race condition guard: increment version to invalidate stale requests
    const version = ++cameraVersionRef.current;
    stopCameraResources();
    useScannerStore.getState().setCameraError(null);

    // Check if getUserMedia is available
    if (!navigator.mediaDevices?.getUserMedia) {
      useScannerStore.getState().setCameraError(
        'Camera not available. Your browser may not support camera access, or this page may not be served over HTTPS. Try image upload instead.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: cameraFacing,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });

      // If a newer request was made while we waited, discard this stream
      if (version !== cameraVersionRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;

      const videoTrack = stream.getVideoTracks()[0] || null;
      videoTrackRef.current = videoTrack;

      // Detect mid-stream permission revoke
      if (videoTrack) {
        videoTrack.onended = () => {
          if (version !== cameraVersionRef.current) return;
          stopCameraResources();
          const store = useScannerStore.getState();
          store.setCameraActive(false);
          store.setCameraError('Camera access was revoked.');
          store.setTorchActive(false);
          store.setZoom(1);
          store.setStatus('idle');
        };
      }

      // Check torch/zoom capabilities
      if (videoTrack) {
        try {
          const capabilities = videoTrack.getCapabilities?.() as Record<string, unknown> | undefined;
          setTorchCapable(!!(capabilities && 'torch' in capabilities));
          const zoom = capabilities?.zoom as { min: number; max: number } | undefined;
          setZoomRange(zoom ? { min: zoom.min, max: zoom.max } : null);
        } catch (error) {
          console.warn('[ScannerApp] camera capabilities query failed:', error);
          setTorchCapable(false);
          setZoomRange(null);
        }
      }

      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }
      const store = useScannerStore.getState();
      store.setCameraActive(true);
      store.setStatus('scanning');
    } catch (err: unknown) {
      if (version !== cameraVersionRef.current) return;

      useScannerStore.getState().setCameraActive(false);

      if (err instanceof DOMException) {
        const msg = err.name === 'NotAllowedError'
          ? 'Camera permission denied. Please allow camera access in your browser settings and try again.'
          : err.name === 'NotFoundError'
            ? 'No camera found. Please connect a camera or use image upload instead.'
            : err.name === 'NotReadableError'
              ? 'Camera is already in use by another application. Please close it and try again.'
              : err.name === 'OverconstrainedError'
                ? 'Requested camera type not available. Try switching camera or use image upload.'
                : `Camera error: ${err.message}. Try image upload instead.`;
        useScannerStore.getState().setCameraError(msg);
      } else if (err instanceof TypeError) {
        useScannerStore.getState().setCameraError('Camera not supported in this browser. Try image upload instead.');
      } else {
        useScannerStore.getState().setCameraError('Camera error. Try image upload instead.');
      }
    }
  }, [cameraFacing, stopCameraResources]);

  // Start camera when facing changes AND camera is already active
  // (Don't auto-start on mount — user clicks the dashed area to start)
  useEffect(() => {
    if (status !== 'scanning') return;
    const raf = requestAnimationFrame(() => startCamera());
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [cameraFacing, startCamera, status]);

  // ─── devicechange listener for USB camera hot-plug ─────────────────────

  useEffect(() => {
    if (!navigator.mediaDevices?.addEventListener) return;

    const handleDeviceChange = () => {
      navigator.mediaDevices.enumerateDevices().then((devices) => {
        const videoDevices = devices.filter((d) => d.kind === 'videoinput');
        if (videoDevices.length > 0) {
          const hasActiveStream = streamRef.current && streamRef.current.active;
          toast.info(hasActiveStream ? 'Camera device change detected. Switch cameras if needed.' : 'New camera detected. Start scanning to use it.');
        } else {
          toast.warning('Camera disconnected. No cameras available.');
        }
      }).catch(() => { /* ignore */ });
    };

    navigator.mediaDevices.addEventListener('devicechange', handleDeviceChange);
    return () => {
      navigator.mediaDevices.removeEventListener('devicechange', handleDeviceChange);
    };
  }, []);

  // ─── Torch Control ──────────────────────────────────────────────────────

  const handleToggleTorch = useCallback(async () => {
    const track = videoTrackRef.current;
    if (!track) return;
    try {
      const newState = !useScannerStore.getState().torchActive;
      await track.applyConstraints({ advanced: [{ torch: newState } as unknown as MediaTrackConstraintSet] });
      useScannerStore.getState().setTorchActive(newState);
    } catch (error) {
      console.warn('[ScannerApp] torch toggle failed:', error);
      toast.error('Failed to toggle torch');
    }
  }, []);

  // ─── Zoom Control ───────────────────────────────────────────────────────

  const handleZoomChange = useCallback(async (level: number) => {
    const track = videoTrackRef.current;
    if (!track) return;
    try {
      const maxZoom = zoomRange?.max ?? 5;
      const clamped = Math.max(1, Math.min(level, maxZoom));
      await track.applyConstraints({ advanced: [{ zoom: clamped } as unknown as MediaTrackConstraintSet] });
      useScannerStore.getState().setZoom(clamped);
    } catch (error) {
      console.warn('[ScannerApp] zoom change failed:', error);
      toast.error('Failed to adjust zoom');
    }
  }, [zoomRange]);

  // ─── Bounding Box Drawing (object-cover aware) ─────────────────────────

  const drawBoundingBoxes = useCallback((detections: ScanResult[]) => {
    const overlayCanvas = overlayCanvasRef.current;
    const video = videoRef.current;
    if (!overlayCanvas || !video) return;

    const rect = video.getBoundingClientRect();
    overlayCanvas.width = rect.width;
    overlayCanvas.height = rect.height;

    const octx = overlayCanvas.getContext('2d');
    if (!octx) return;

    octx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (vw === 0 || vh === 0) return;

    // object-cover uses the LARGER scale factor and centers the result
    const coverScale = Math.max(rect.width / vw, rect.height / vh);
    const scaledW = vw * coverScale;
    const scaledH = vh * coverScale;
    const offsetX = (rect.width - scaledW) / 2;
    const offsetY = (rect.height - scaledH) / 2;

    for (const det of detections) {
      if (!det.bounds || det.bounds.length < 2) continue;

      octx.strokeStyle = 'hsl(265, 70%, 55%)'; // primary color
      octx.lineWidth = 2;
      octx.fillStyle = 'hsla(265, 70%, 55%, 0.08)';

      octx.beginPath();
      octx.moveTo(det.bounds[0].x * coverScale + offsetX, det.bounds[0].y * coverScale + offsetY);
      for (let i = 1; i < det.bounds.length; i++) {
        octx.lineTo(det.bounds[i].x * coverScale + offsetX, det.bounds[i].y * coverScale + offsetY);
      }
      octx.closePath();
      octx.fill();
      octx.stroke();
    }
  }, []);

  // Redraw bounding boxes when liveDetections changes
  useEffect(() => {
    drawBoundingBoxes(liveDetections);
  }, [liveDetections, drawBoundingBoxes]);

  // ─── Stop scanning handler ──────────────────────────────────────────────

  const handleStopScanning = useCallback(() => {
    stopCameraResources();
    const store = useScannerStore.getState();
    store.setCameraActive(false);
    store.setStatus('idle');
  }, [stopCameraResources]);

  // ─── Scan loop (v13 — INSTANT) ───────────────────────────────────────
  // KEY ARCHITECTURE CHANGE: BarcodeDetector and Worker Pool now run
  // INDEPENDENTLY instead of being coupled by scanInFlightRef.
  //
  // OLD (v12): scanInFlightRef blocked ALL scanning (BD + worker).
  //   If worker took 100ms, BD couldn't scan for 100ms — it was forced
  //   to skip frames even though BD only takes ~5ms. Camera was effectively
  //   scanning at 10fps instead of 30fps.
  //
  // NEW (v13): Two independent channels:
  //   Channel 1: BarcodeDetector on EVERY frame (~5ms, hardware-accelerated)
  //     - bdInFlightRef gates BD dispatch only
  //     - BD can fire every ~5ms, effectively ~30fps
  //   Channel 2: Worker Pool when available (~50-200ms, jsQR+ZXing)
  //     - workerInFlightRef gates worker dispatch only
  //     - Worker fires when previous worker scan completes
  //
  // Both channels write results to the same store. The dedup cooldown
  // Map prevents duplicate entries. No frame is wasted waiting.
  //
  // Uses useScannerStore.getState() inside .then() callbacks
  // instead of ref bridges to eliminate stale closure issues.

  // Shared helper: process decoded results from any engine, update store
  const processCameraResults = useCallback((results: DecodedResult[]) => {
    if (results.length === 0) return;
    if (!scanLoopActive.current) return;
    const store = useScannerStore.getState();
    const scanResults = store.addDecodedResults(results, 'camera');
    store.setLiveDetections(scanResults);
    // Auto-add NEW codes to history (deduplicate by content + cooldown)
    const nowMs = Date.now();
    for (const result of scanResults) {
      const key = result.content;
      const lastTime = previousDetectionKeysRef.current.get(key);
      if (lastTime !== undefined && (nowMs - lastTime) < DEDUP_COOLDOWN_MS) continue;
      previousDetectionKeysRef.current.set(key, nowMs);
      store.addResult(result.content, 'camera', result.format, result.bounds);
    }
    if (previousDetectionKeysRef.current.size > 500) {
      const entries = Array.from(previousDetectionKeysRef.current.entries());
      entries.sort((a, b) => a[1] - b[1]);
      previousDetectionKeysRef.current = new Map(entries.slice(-250));
    }
  }, []);

  useEffect(() => {
    if (status !== 'scanning') {
      scanLoopActive.current = false;
      return;
    }

    scanLoopActive.current = true;

    // v51 Fix 3: Pre-warm BarcodeDetector on scan start (eliminates cold-start)
    preWarmBarcodeDetector();

    // v53: jsQR is statically imported at top of file — always available, no async loading
    const tick = () => {
      if (!scanLoopActive.current) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < video.HAVE_ENOUGH_DATA) {
        animationRef.current = requestAnimationFrame(tick);
        return;
      }

      // v51b: Fixed throttle at 42ms (~24fps)
      const now = performance.now();
      const minInterval = 42;
      if (now - lastScanTime.current < minInterval) {
        animationRef.current = requestAnimationFrame(tick);
        return;
      }
      lastScanTime.current = now;

      // v55 Fix C1: Reset early-cancel flag at the START of each frame.
      // Without this, jsQR was permanently disabled after first BD success.
      bdFoundThisFrameRef.current = false;

      // Only resize canvas when video dimensions actually change
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      if (vw !== lastVideoDimensions.current.w || vh !== lastVideoDimensions.current.h) {
        // v52: Cap canvas at 720px max dimension for getImageData speed.
        // Full 1080p = 8.3MB per getImageData → 200MB/sec at 24fps → main thread
        // freezes. Capping at 720px = 2MB per getImageData — 4× faster.
        const MAX_SCAN_DIMENSION = 720;
        let cw = vw, ch = vh;
        if (Math.max(vw, vh) > MAX_SCAN_DIMENSION) {
          const scale = MAX_SCAN_DIMENSION / Math.max(vw, vh);
          cw = Math.round(vw * scale);
          ch = Math.round(vh * scale);
        }
        canvas.width = cw;
        canvas.height = ch;
        lastVideoDimensions.current = { w: vw, h: vh };
        ctxRef.current = canvas.getContext('2d', { willReadFrequently: true });
      }

      const ctx = ctxRef.current;
      if (!ctx) {
        animationRef.current = requestAnimationFrame(tick);
        return;
      }

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const w = canvas.width;
      const h = canvas.height;

      // ── Channel 1: BarcodeDetector on EVERY frame ──
      // Hardware-accelerated, ~5ms, works on HTMLCanvasElement directly.
      // This is the primary engine for live scanning.
      if (!bdInFlightRef.current) {
        const detector = getMainThreadDetector();
        if (detector) {
          bdInFlightRef.current = true;
          detector.detect(canvas)
            .then((detected) => {
              bdInFlightRef.current = false;
              if (!scanLoopActive.current) return;

              if (detected.length > 0) {
                bdFoundThisFrameRef.current = true;

                const formatMap: Record<string, string> = {
                  'qr_code': 'QR_CODE', 'aztec': 'AZTEC', 'data_matrix': 'DATA_MATRIX',
                  'pdf417': 'PDF_417', 'code_128': 'CODE_128', 'code_39': 'CODE_39',
                  'code_93': 'CODE_93', 'ean_13': 'EAN_13', 'ean_8': 'EAN_8',
                  'upc_a': 'UPC_A', 'upc_e': 'UPC_E', 'itf': 'ITF', 'codabar': 'CODABAR',
                };
                const decodedResults: DecodedResult[] = detected.filter(b => b.rawValue).map(b => {
                  const corners = b.cornerPoints && b.cornerPoints.length >= 4
                    ? b.cornerPoints.map((pt) => ({ x: Math.round(pt.x * 100) / 100, y: Math.round(pt.y * 100) / 100 }))
                    : [
                        { x: b.boundingBox.x, y: b.boundingBox.y },
                        { x: b.boundingBox.x + b.boundingBox.width, y: b.boundingBox.y },
                        { x: b.boundingBox.x + b.boundingBox.width, y: b.boundingBox.y + b.boundingBox.height },
                        { x: b.boundingBox.x, y: b.boundingBox.y + b.boundingBox.height },
                      ];
                  return {
                    content: b.rawValue,
                    format: formatMap[b.format] || b.format.toUpperCase(),
                    bounds: corners,
                  };
                });
                if (decodedResults.length > 0) {
                  processCameraResults(decodedResults);
                }
              }
            })
            .catch(() => { bdInFlightRef.current = false; });
        }
      }

      // v53: Direct jsQR call — same as enhancer, no worker pool overhead.
      // jsQR is <5ms for standard QRs, runs synchronously on main thread.
      if (!bdFoundThisFrameRef.current) {
        try {
          const imageData = ctx.getImageData(0, 0, w, h);
          const code = jsQR(imageData.data, w, h, {
            inversionAttempts: 'attemptBoth',
          });
          if (code?.data) {
            bdFoundThisFrameRef.current = true;
            processCameraResults([{
              content: code.data,
              format: 'QR_CODE',
              bounds: [
                { x: code.location.topLeftCorner.x, y: code.location.topLeftCorner.y },
                { x: code.location.topRightCorner.x, y: code.location.topRightCorner.y },
                { x: code.location.bottomRightCorner.x, y: code.location.bottomRightCorner.y },
                { x: code.location.bottomLeftCorner.x, y: code.location.bottomLeftCorner.y },
              ],
            }]);
          }
        } catch {
          // jsQR failed — silently continue (BD may still find it)
        }
      }

      // Keep scanning — DON'T stop on first result
      animationRef.current = requestAnimationFrame(tick);
    };

    animationRef.current = requestAnimationFrame(tick);

    // v55 Fix H1: Pause scanning when tab is hidden to save battery + prevent camera lock
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        scanLoopActive.current = false;
      } else if (document.visibilityState === 'visible' && status === 'scanning') {
        // Resume scanning when tab becomes visible again
        scanLoopActive.current = true;
        lastScanTime.current = 0; // Reset throttle
        animationRef.current = requestAnimationFrame(tick);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      scanLoopActive.current = false;
      bdInFlightRef.current = false;
      workerInFlightRef.current = false;
      bdFoundThisFrameRef.current = false;
      document.removeEventListener('visibilitychange', handleVisibility);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = 0;
      }
    };
  }, [status]);

  // ─── Scan line animation (ref-based DOM update for performance) ──────────

  useEffect(() => {
    if (status !== 'scanning') return;
    let frame: number;
    let y = 0;
    let dir = 1;
    const animate = () => {
      y += dir * 1.5;
      if (y > 100) { y = 100; dir = -1; }
      if (y < 0) { y = 0; dir = 1; }
      if (scanLineRef.current) {
        scanLineRef.current.style.top = `${y}%`;
      }
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [status]);

  const handleFlipCamera = useCallback(() => {
    stopCameraResources();
    useScannerStore.getState().setCameraActive(false);
    useScannerStore.getState().setCameraFacing(
      cameraFacing === 'environment' ? 'user' : 'environment'
    );
    // Restart camera with new facing after a tick
    requestAnimationFrame(() => startCamera());
  }, [cameraFacing, stopCameraResources, startCamera]);

  const isCameraLive = status === 'scanning';

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Camera idle state — same design as Upload (dashed border, icon, keyboard shortcuts) */}
      {!isCameraLive && !cameraError && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-2
            cursor-pointer transition-all duration-300 p-3 sm:p-5
            rounded-2xl border-2 border-dashed
            border-muted-foreground/25 bg-muted/20 hover:border-primary/60 hover:bg-primary/5
            dark:bg-muted/10 dark:hover:border-primary/40 dark:hover:bg-primary/5"
          onClick={startCamera}
          role="button"
          tabIndex={0}
          aria-label="Start camera scanning"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              startCamera();
            }
          }}
        >
          <div className="flex flex-col items-center gap-1.5 relative z-10">
            {/* Camera + Scan Icon */}
            <motion.div
              className="relative"
            >
              {/* Camera body */}
              <div className="h-8 w-10 sm:h-9 sm:w-11 rounded-md flex items-center justify-center transition-all duration-200
                bg-primary/10 dark:bg-primary/20 border border-primary/20 dark:border-primary/30">
                <Camera className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-primary" />
              </div>
              {/* Green scan overlay */}
              <div className="absolute -top-1 -right-1 h-4 w-4 sm:h-[18px] sm:w-[18px] rounded-full flex items-center justify-center shadow-sm
                bg-primary shadow-primary/20">
                <Scan className="h-2 w-2 sm:h-2.5 sm:w-2.5 text-primary-foreground" />
              </div>
            </motion.div>

            <div className="text-center">
              {/* Main headline */}
              <p className="text-xs sm:text-sm font-bold text-foreground leading-snug">
                Open camera to scan
              </p>
              {/* Hint line */}
              <div className="flex items-center justify-center gap-1.5 mt-1 text-[10px] sm:text-[11px] text-muted-foreground">
                <span>Point at any QR code or barcode</span>
              </div>
              {/* Supporting text */}
              <p className="text-[8px] sm:text-[9px] text-muted-foreground/70 mt-1">
                Multi-scan · Auto-detect · Torch & zoom
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Camera active state — live video with overlay */}
      {isCameraLive && (
        <>
          <div className="absolute inset-0 bg-black">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="absolute inset-0 w-full h-full object-cover"
            />
          </div>
          <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

          {/* Bounding box overlay canvas */}
          <canvas
            ref={overlayCanvasRef}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none z-[5]"
            aria-hidden="true"
          />

          {/* Overlay — scan area with dark borders */}
          <div className="absolute inset-0 pointer-events-none">
            {/* Dark borders */}
            <div className="absolute top-0 left-0 right-0 h-[10%] bg-black/60" />
            <div className="absolute bottom-0 left-0 right-0 h-[10%] bg-black/60" />
            <div className="absolute top-[10%] bottom-[10%] left-0 w-[8%] bg-black/60" />
            <div className="absolute top-[10%] bottom-[10%] right-0 w-[8%] bg-black/60" />

            {/* Scan area */}
            <div className="absolute top-[10%] left-[8%] right-[8%] bottom-[10%]">
              {/* Scan line */}
              <div
                ref={scanLineRef}
                className="absolute left-2 right-2 h-0.5 z-10"
                style={{ top: '0%' }}
              >
                <div className="w-full h-full bg-gradient-to-r from-transparent via-primary to-transparent shadow-[0_0_20px_4px_hsl(265_70%_55%/0.4)]" />
              </div>
              {/* Corner brackets */}
              <div className="absolute top-0 left-0 w-8 h-8 border-t-[3px] border-l-[3px] border-primary rounded-tl-lg" />
              <div className="absolute top-0 right-0 w-8 h-8 border-t-[3px] border-r-[3px] border-primary rounded-tr-lg" />
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b-[3px] border-l-[3px] border-primary rounded-bl-lg" />
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-[3px] border-r-[3px] border-primary rounded-br-lg" />
            </div>

            {/* Status indicator — top left */}
            <div className="absolute top-3 left-3 z-20">
              <div data-mobile-solid-bg className="flex items-center gap-1.5 bg-black/70 backdrop-blur-md rounded-full px-3 py-1.5">
                <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                <span className="text-[11px] text-white font-medium">Scanning...</span>
              </div>
            </div>

            {/* Scan count — top right */}
            <div className="absolute top-3 right-3 z-20">
              <div data-mobile-solid-bg className="flex items-center gap-1.5 bg-black/70 backdrop-blur-md rounded-full px-3 py-1.5">
                <QrCode className="h-3 w-3 text-primary" />
                <span className="text-[11px] text-white font-medium tabular-nums">
                  {scanCount} scans
                </span>
              </div>
            </div>
          </div>

          {/* Camera controls — bottom */}
          <div className="absolute bottom-4 left-0 right-0 flex flex-col items-center gap-2 z-20 pointer-events-auto">
            {/* Zoom slider */}
            {zoomRange && (
              <div data-mobile-solid-bg className="flex items-center gap-2 bg-black/60 backdrop-blur-md rounded-full px-3 py-1.5">
                <button
                  onClick={() => handleZoomChange(Math.max(zoomRange.min, zoomLevel - 0.5))}
                  className="h-7 w-7 rounded-full text-white flex items-center justify-center hover:bg-white/10 transition-all"
                  aria-label="Zoom out"
                  disabled={zoomLevel <= zoomRange.min}
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <input
                  type="range"
                  min={zoomRange.min}
                  max={zoomRange.max}
                  step={0.1}
                  value={zoomLevel}
                  onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
                  className="w-24 h-1 accent-primary cursor-pointer"
                  aria-label={`Zoom: ${zoomLevel.toFixed(1)}x`}
                />
                <button
                  onClick={() => handleZoomChange(Math.min(zoomRange.max, zoomLevel + 0.5))}
                  className="h-7 w-7 rounded-full text-white flex items-center justify-center hover:bg-white/10 transition-all"
                  aria-label="Zoom in"
                  disabled={zoomLevel >= zoomRange.max}
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <span className="text-[10px] text-white tabular-nums min-w-[32px] text-center">{zoomLevel.toFixed(1)}x</span>
              </div>
            )}

            {/* Main controls row */}
            <div className="flex items-center justify-center gap-3">
              {/* Torch toggle */}
              {torchCapable && (
                <button
                  onClick={handleToggleTorch}
                  data-mobile-solid-bg
                  className={`h-12 w-12 rounded-full backdrop-blur-md text-white flex items-center justify-center transition-all border ${
                    torchActive
                      ? 'bg-primary/60 border-primary/40 hover:bg-primary/80'
                      : 'bg-black/60 border-white/10 hover:bg-black/80'
                  } active:scale-90`}
                  aria-label={torchActive ? 'Turn off torch' : 'Turn on torch'}
                >
                  {torchActive ? <FlashlightOff className="h-5 w-5" /> : <Flashlight className="h-5 w-5" />}
                </button>
              )}

              {/* Flip camera */}
              <button
                onClick={handleFlipCamera}
                data-mobile-solid-bg
                className="h-12 w-12 rounded-full bg-black/60 backdrop-blur-md text-white flex items-center justify-center hover:bg-black/80 active:scale-90 transition-all border border-white/10"
                aria-label="Switch camera"
              >
                <SwitchCamera className="h-5 w-5" />
              </button>

              {/* Stop scanning */}
              <button
                onClick={handleStopScanning}
                data-mobile-solid-bg
                className="h-12 w-12 rounded-full bg-red-500/70 backdrop-blur-md text-white flex items-center justify-center hover:bg-red-500/90 active:scale-90 transition-all border border-red-400/30"
                aria-label="Stop scanning"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
        </>
      )}

      {/* Camera error overlay — same design as idle state with error styling */}
      {cameraError && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center
            p-3 sm:p-5 rounded-2xl border-2 border-dashed
            border-red-300/50 bg-red-50/80 dark:bg-red-950/20 text-center z-30"
          role="alert"
          aria-live="assertive"
        >
          <div className="flex flex-col items-center gap-1.5 relative z-10">
            {/* Error icon */}
            <div className="relative">
              <div className="h-8 w-10 sm:h-9 sm:w-11 rounded-md flex items-center justify-center
                bg-red-100 dark:bg-red-900/40 border border-red-200 dark:border-red-800/50">
                <AlertTriangle className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-red-500 dark:text-red-400" />
              </div>
              <div className="absolute -top-1 -right-1 h-4 w-4 sm:h-[18px] sm:w-[18px] rounded-full flex items-center justify-center shadow-sm
                bg-red-500 shadow-red-500/20">
                <X className="h-2 w-2 sm:h-2.5 sm:w-2.5 text-white" />
              </div>
            </div>

            <div className="text-center">
              <p className="text-xs sm:text-sm font-bold text-foreground leading-snug">
                Camera Unavailable
              </p>
              <p className="text-[10px] sm:text-[11px] text-muted-foreground mt-1 max-w-xs leading-relaxed">{cameraError}</p>
              <div className="flex items-center justify-center gap-2 mt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={startCamera}
                  className="gap-2 text-xs"
                  aria-label="Retry camera"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Retry
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => useScannerStore.getState().setMethod('upload')}
                  className="gap-2 text-primary dark:text-foreground border-primary/30 hover:bg-primary/10 text-xs"
                  aria-label="Switch to image upload"
                >
                  <ImageIcon className="h-3.5 w-3.5" /> Upload Instead
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Upload Scanner ────────────────────────────────────────────────────────

function UploadScanner() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  // Individual store selectors for the render path
  const error = useScannerStore((s) => s.error);

  const processImage = useCallback(async (file: File) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      useScannerStore.getState().setError('Unsupported file type. Please upload a PNG, JPG, WebP, GIF, or BMP image.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      useScannerStore.getState().setError(`File too large. Maximum size is ${Math.round(MAX_FILE_SIZE / 1024 / 1024)}MB.`);
      return;
    }
    if (file.size === 0) {
      useScannerStore.getState().setError('Empty file. Please select a valid image.');
      return;
    }

    setProcessing(true);
    useScannerStore.getState().setError(null);

    let objectUrl: string = '';

    try {
      const img = document.createElement('img');
      objectUrl = URL.createObjectURL(file);

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error(
          'Failed to load image. The file may be corrupted, or a non-image file may have been renamed with an image extension.'
        ));
        img.src = objectUrl;
      });

      // ── Smart Image Validation (v12 — No False Positives) ──
      // OLD BUG: SUSPICIOUS_RATIO = 0.5 rejected legitimate large PNG QR codes.
      // A 4096×4096 black-and-white QR code compresses to ~375KB in PNG (ratio=0.02),
      // which is FAR below the 0.5 threshold. PNG is incredibly efficient on 2-color images.
      //
      // NEW APPROACH: Use canvas memory limit instead of file-size ratio.
      // - ABSOLUTE_MAX_DIM (32768px) = hard browser limit to prevent crash
      // - MAX_CANVAS_BYTES (256MB) = actual memory defense against decompression bombs
      // - Progressive downscale handles any size safely without OOM
      //
      // A real decompression bomb would need >256MB of canvas memory, which is
      // caught by the canvas byte limit. A 4096×4096 QR code only needs 67MB.
      const pixelArea = img.naturalWidth * img.naturalHeight;
      const canvasBytes = pixelArea * 4; // RGBA = 4 bytes per pixel

      if (img.naturalWidth <= 0 || img.naturalHeight <= 0) {
        throw new Error('Invalid image dimensions. The file may be corrupted.');
      }
      if (img.naturalWidth > ABSOLUTE_MAX_DIM || img.naturalHeight > ABSOLUTE_MAX_DIM) {
        throw new Error(
          `Image dimensions too large (${img.naturalWidth}×${img.naturalHeight}). ` +
          `Maximum supported dimension is ${ABSOLUTE_MAX_DIM.toLocaleString()}px.`
        );
      }
      if (canvasBytes > MAX_CANVAS_BYTES) {
        throw new Error(
          `Image requires too much memory (${(canvasBytes / 1024 / 1024).toFixed(0)}MB). ` +
          `Maximum is ${MAX_CANVAS_BYTES / 1024 / 1024}MB. Try a smaller image.`
        );
      }

      // ── Step 2: Prepare canvas at optimal size (progressive downscale for huge images)
      const scanResult = downscaleImage(img, MAX_IMAGE_DIMENSION);
      if (!scanResult.ctx) {
        throw new Error(
          'Canvas not available or image appears blank. This may be a browser timing issue — ' +
          'the image may not have fully decoded before scanning. Please try again.'
        );
      }

      // ── INSTANT SCAN: Multi-resolution jsQR + BD (same as bulk scanner) ──
      // Strategy: Try jsQR at multiple resolutions (1280 → full-size → contrast → white)
      // for maximum detection accuracy. Same proven approach as BulkScanner.
      const scanCanvas = scanResult.canvas;
      const scanW = scanResult.width;
      const scanH = scanResult.height;

      const scanImageData = scanResult.ctx.getImageData(0, 0, scanW, scanH);
      // Verify imageData has non-zero buffer before sending to worker
      if (scanImageData.data.buffer.byteLength === 0) {
        throw new Error('Canvas image data is empty — cannot scan.');
      }

      // v90: Same multi-resolution approach as BulkScanner (proven to work)
      const MAX_JSQR_DIM = 1280; // 1280px for better dense-QR detection
      let jsqrW = scanW;
      let jsqrH = scanH;
      let jsqrCanvas: HTMLCanvasElement | null = null;

      if (Math.max(scanW, scanH) > MAX_JSQR_DIM) {
        const jsqrScale = MAX_JSQR_DIM / Math.max(scanW, scanH);
        jsqrW = Math.round(scanW * jsqrScale);
        jsqrH = Math.round(scanH * jsqrScale);
        jsqrCanvas = document.createElement('canvas');
        jsqrCanvas.width = jsqrW;
        jsqrCanvas.height = jsqrH;
        const jsqrCtx = jsqrCanvas.getContext('2d', { willReadFrequently: true });
        if (jsqrCtx) {
          jsqrCtx.drawImage(scanCanvas, 0, 0, jsqrW, jsqrH);
        } else {
          jsqrCanvas = null; // fallback to full canvas
        }
      }

      const tryDecode = (data: Uint8ClampedArray, w: number, h: number, invert: boolean = true): DecodedResult[] | null => {
        try {
          const code = jsQR(data, w, h, { inversionAttempts: invert ? 'attemptBoth' : 'dontInvert' });
          if (code?.data) {
            return [{
              content: code.data,
              format: 'QR_CODE',
              bounds: [
                { x: code.location.topLeftCorner.x, y: code.location.topLeftCorner.y },
                { x: code.location.topRightCorner.x, y: code.location.topRightCorner.y },
                { x: code.location.bottomRightCorner.x, y: code.location.bottomRightCorner.y },
                { x: code.location.bottomLeftCorner.x, y: code.location.bottomLeftCorner.y },
              ],
            }];
          }
        } catch { /* try next */ }
        return null;
      };

      // Run BD + jsQR in parallel (both fast)
      const bdPromise = (async (): Promise<DecodedResult[]> => {
        const bdResults = await tryMainThreadBarcodeDetector(scanCanvas);
        return bdResults.map(r => ({ content: r.content, format: r.format, bounds: r.bounds }));
      })();

      const jsqrPromise = (async (): Promise<DecodedResult[]> => {
        // Resolution 1: 1280px canvas with attemptBoth (fast + thorough)
        if (jsqrCanvas) {
          const jsqrCtx = jsqrCanvas.getContext('2d', { willReadFrequently: true });
          if (jsqrCtx) {
            const imgData = jsqrCtx.getImageData(0, 0, jsqrW, jsqrH);
            const result = tryDecode(imgData.data, jsqrW, jsqrH);
            if (result) return result;
          }
        }

        // Resolution 2: Full-size canvas (up to 4096px) with dontInvert (fast)
        if (Math.max(scanW, scanH) <= 4096) {
          const result2 = tryDecode(scanImageData.data, scanW, scanH, false);
          if (result2) return result2;
        }

        // Resolution 3: Contrast-enhanced 1280px (for low-contrast/scanned QR codes)
        try {
          if (jsqrCanvas) {
            const jsqrCtx = jsqrCanvas.getContext('2d', { willReadFrequently: true });
            if (jsqrCtx) {
              const enhanced = jsqrCtx.getImageData(0, 0, jsqrW, jsqrH);
              // Inline contrast enhancement (histogram stretch)
              const data = enhanced.data;
              let min = 255, max = 0;
              for (let i = 0; i < data.length; i += 16) {
                const lum = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) | 0;
                if (lum < min) min = lum;
                if (lum > max) max = lum;
              }
              if (max - min >= 10) {
                const scale = 255 / (max - min);
                for (let i = 0; i < data.length; i += 4) {
                  const lum = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
                  const v = Math.max(0, Math.min(255, (lum - min) * scale)) | 0;
                  data[i] = v; data[i + 1] = v; data[i + 2] = v;
                }
                const result3 = tryDecode(enhanced.data, jsqrW, jsqrH);
                if (result3) return result3;
              }
            }
          }
        } catch { /* try next */ }

        // Resolution 4: White-composited 1280px (for transparent PNGs)
        try {
          const wW = jsqrCanvas ? jsqrW : Math.min(scanW, 1280);
          const wH = jsqrCanvas ? jsqrH : Math.min(scanH, 1280);
          const whiteCanvas = document.createElement('canvas');
          whiteCanvas.width = wW;
          whiteCanvas.height = wH;
          const whiteCtx = whiteCanvas.getContext('2d', { willReadFrequently: true });
          if (whiteCtx) {
            whiteCtx.fillStyle = '#FFFFFF';
            whiteCtx.fillRect(0, 0, wW, wH);
            whiteCtx.drawImage(img, 0, 0, wW, wH);
            const whiteData = whiteCtx.getImageData(0, 0, wW, wH);
            const result4 = tryDecode(whiteData.data, wW, wH);
            if (result4) return result4;
            whiteCanvas.width = 0;
            whiteCanvas.height = 0;
          }
        } catch { /* BD may still find it */ }

        return [];
      })();

      // Race: first engine to find codes wins
      const raceResult = await Promise.race([
        bdPromise.then(r => ({ source: 'bd' as const, results: r })),
        jsqrPromise.then(r => ({ source: 'jsqr' as const, results: r })),
      ]);

      let decodedResults: DecodedResult[] = raceResult.results;

      // If the first engine found nothing, use the other engine's result
      if (decodedResults.length === 0) {
        const otherResult = raceResult.source === 'bd'
          ? await jsqrPromise
          : await bdPromise;
        decodedResults = otherResult;
      }

      // Clean up jsqrCanvas if created
      if (jsqrCanvas) {
        jsqrCanvas.width = 0;
        jsqrCanvas.height = 0;
      }

      // v90: Worker pool (ZXing) fallback — same as bulk scanner
      // This is the ONLY path that can decode EAN-13, Code128, UPC, etc.
      // when both BD and jsQR fail. 2-second timeout prevents hanging.
      if (decodedResults.length === 0) {
        try {
          const workerScanPromise = getScannerPool().scan(
            scanImageData, scanW, scanH, true, new AbortController().signal
          );
          const timeoutPromise = new Promise<DecodedResult[]>((resolve) =>
            setTimeout(() => resolve([] as DecodedResult[]), 2000)
          );
          decodedResults = await Promise.race([workerScanPromise, timeoutPromise]);
        } catch {
          // Worker failed — leave as no-code
        }
      }

      if (decodedResults.length > 0) {
        useScannerStore.getState().addDecodedResults(decodedResults, 'upload');
        return;
      }

      // ── Step 3: Quadrant scan for very large images (optimized) ──
      // Only for images >2000px where the QR code might be off-center and
      // downscaling may have destroyed it. For smaller images, the parallel
      // race above (BarcodeDetector + full-image worker scan) is sufficient.
      //
      // Optimization: Only try BarcodeDetector on quadrants (hardware-accelerated,
      // ~5ms each). Skip worker pool per quadrant — the initial full-image worker
      // scan already covered the entire image, so re-scanning quadrants with the
      // worker adds 200-1000ms with negligible additional coverage.
      {
        const origW = img.naturalWidth;
        const origH = img.naturalHeight;
        if (origW > 2000 || origH > 2000) {
          const quadrantSize = Math.min(origW, origH, MAX_IMAGE_DIMENSION);
          const regions = [
            { x: 0, y: 0, w: Math.min(origW, quadrantSize), h: Math.min(origH, quadrantSize) },
            { x: Math.max(0, origW - quadrantSize), y: 0, w: Math.min(origW, quadrantSize), h: Math.min(origH, quadrantSize) },
            { x: 0, y: Math.max(0, origH - quadrantSize), w: Math.min(origW, quadrantSize), h: Math.min(origH, quadrantSize) },
            { x: Math.max(0, origW - quadrantSize), y: Math.max(0, origH - quadrantSize), w: Math.min(origW, quadrantSize), h: Math.min(origH, quadrantSize) },
          ];
          for (const region of regions) {
            const regionCanvas = document.createElement('canvas');
            regionCanvas.width = region.w;
            regionCanvas.height = region.h;
            const regionCtx = regionCanvas.getContext('2d', { willReadFrequently: true });
            if (!regionCtx) continue;
            regionCtx.fillStyle = '#FFFFFF';
            regionCtx.fillRect(0, 0, region.w, region.h);
            regionCtx.drawImage(img, region.x, region.y, region.w, region.h, 0, 0, region.w, region.h);

            // Only try BarcodeDetector on each quadrant (fast, ~5ms)
            // Skip worker pool per quadrant — initial full-image worker scan already covered it
            const regionMainThread = await tryMainThreadBarcodeDetector(regionCanvas);
            if (regionMainThread.length > 0) {
              const decodedResults: DecodedResult[] = regionMainThread.map(r => ({
                content: r.content, format: r.format, bounds: r.bounds,
              }));
              useScannerStore.getState().addDecodedResults(decodedResults, 'upload');
              return;
            }
          }
        }
      }

      useScannerStore.getState().setError('No barcode or QR code found in this image. Try a clearer image with better contrast and lighting.');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to process image.';
      useScannerStore.getState().setError(message);
    } finally {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setProcessing(false);
    }
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processImage(file);
    e.target.value = ''; // Reset so same file can be re-selected
  }, [processImage]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file && ALLOWED_IMAGE_TYPES.includes(file.type)) {
      processImage(file);
    } else if (file) {
      useScannerStore.getState().setError('Please drop a PNG, JPG, WebP, GIF, or BMP image.');
    }
  }, [processImage]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  }, []);

  // ─── Paste from clipboard ──────────────────────────────────────────────
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (processing) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          e.preventDefault();
          const file = item.getAsFile();
          if (file) processImage(file);
          return;
        }
      }
    };
    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [processing, processImage]);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center relative">
      {/* Upload drop zone — fills the entire aspect-[4/3] container */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !processing && fileInputRef.current?.click()}
        className={`
          absolute inset-0 flex flex-col items-center justify-center gap-2
          cursor-pointer transition-all duration-300 p-3 sm:p-5
          rounded-2xl border-2 border-dashed
          ${processing ? 'pointer-events-none cursor-wait' : ''}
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
        {processing ? (
          <div className="flex flex-col items-center gap-3 relative z-10">
            <div className="h-8 w-8 rounded-lg border-[2px] border-muted-foreground/15 border-t-primary animate-spin" />
            <div className="text-center">
              <p className="text-[11px] font-bold text-foreground">Scanning...</p>
              <p className="text-[8px] text-muted-foreground mt-0.5">Analyzing for codes</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5 relative z-10">
            {/* Folder + Upload Arrow Icon */}
            <motion.div
              animate={dragActive ? { y: [0, -3, 0], scale: 1.05 } : { y: 0, scale: 1 }}
              transition={dragActive ? { duration: 0.6, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
              className="relative"
            >
              {/* Folder body */}
              <div className={`h-8 w-10 sm:h-9 sm:w-11 rounded-md flex items-center justify-center transition-all duration-200 ${
                dragActive
                  ? 'bg-primary shadow-lg shadow-primary/30'
                  : 'bg-primary/10 dark:bg-primary/20 border border-primary/20 dark:border-primary/30'
              }`}>
                <svg width="18" height="14" viewBox="0 0 28 24" fill="none" className="sm:w-5 sm:h-4">
                  {/* Folder shape */}
                  <path d="M2 4C2 2.89543 2.89543 2 4 2H10L12 5H24C25.1046 5 26 5.89543 26 7V20C26 21.1046 25.1046 22 24 22H4C2.89543 22 2 21.1046 2 20V4Z" className={dragActive ? 'fill-primary' : 'fill-primary/60 dark:fill-primary/70'} />
                  <path d="M2 8H26V20C26 21.1046 25.1046 22 24 22H4C2.89543 22 2 21.1046 2 20V8Z" className={dragActive ? 'fill-primary/80' : 'fill-primary/30 dark:fill-primary/50'} />
                </svg>
              </div>
              {/* Primary upload arrow overlay */}
              <div className={`absolute -top-1 -right-1 h-4 w-4 sm:h-[18px] sm:w-[18px] rounded-full flex items-center justify-center shadow-sm transition-colors duration-200 ${
                dragActive
                  ? 'bg-primary shadow-primary/40'
                  : 'bg-primary shadow-primary/20'
              }`}>
                <Upload className="h-2 w-2 sm:h-2.5 sm:w-2.5 text-primary-foreground" />
              </div>
            </motion.div>

            <div className="text-center">
              {/* Main headline */}
              <p className="text-xs sm:text-sm font-bold text-foreground leading-snug">
                {dragActive ? 'Drop QR image here' : 'Drop QR image here, or browse'}
              </p>
              {/* Paste shortcut line */}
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
              {/* Supporting text */}
              <p className="text-[8px] sm:text-[9px] text-muted-foreground/70 mt-1">
                Screenshots, photos & QR images
              </p>
            </div>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".png,.jpg,.jpeg,.webp,.gif,.bmp"
          onChange={handleFileSelect}
          className="hidden"
          aria-hidden="true"
        />
      </div>

      {/* Error message — overlaid at bottom of container */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="absolute bottom-3 left-3 right-3 z-20"
          >
            <div
              role="alert"
              aria-live="assertive"
              className="p-3 rounded-xl bg-red-50/95 dark:bg-red-950/90 backdrop-blur-sm border border-red-200 dark:border-red-800/30 flex items-start gap-2.5"
            >
              <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Scan Result Panel ────────────────────────────────────────────────────

function ScanResultPanel({ result, onScanAgain }: { result: ScanResult; onScanAgain: () => void }) {
  const [copied, setCopied] = useState(false);
  const parsed = parseContent(result);

  const handleCopy = async () => {
    // Copy ORIGINAL unmasked content so user gets real data
    const success = await safeCopyToClipboard(result.content);
    if (success) {
      setCopied(true);
      toast.success('Copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error('Failed to copy. Please copy manually.');
    }
  };

  const handleOpen = () => {
    if (parsed.link) {
      const safeUrl = getSafeUrl(parsed.link);
      if (safeUrl) {
        window.open(safeUrl, '_blank', 'noopener,noreferrer');
      } else {
        toast.error('This URL may be unsafe and cannot be opened.');
      }
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'QR Scan Result',
          text: result.content,
          ...(parsed.link ? { url: parsed.link } : {}),
        });
      } catch (error) {
        // User cancelled share — not an error
        console.warn('[ScannerApp] share cancelled or failed:', error);
      }
    } else {
      handleCopy();
    }
  };

  const methodLabel = result.method === 'camera' ? '📷 Camera' : result.method === 'bulk' ? '📦 Bulk' : '📁 Upload';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      className="w-full max-w-sm mx-auto"
      role="status"
      aria-live="polite"
    >
      {/* Success header */}
      <div className="flex items-center gap-3 mb-4">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', delay: 0.1 }}
          className="h-11 w-11 rounded-xl bg-primary/10 dark:bg-primary/20 flex items-center justify-center"
        >
          <Check className="h-5 w-5 text-primary" />
        </motion.div>
        <div className="min-w-0">
          <h3 className="text-base font-bold text-foreground">Code Scanned!</h3>
          <p className="text-[10px] text-muted-foreground">
            {getTypeLabel(result.type, result.format)} · {methodLabel} · {new Date(result.timestamp).toLocaleTimeString()}
          </p>
        </div>
      </div>

      {/* Main result card */}
      <div className="p-4 rounded-2xl border border-border/60 bg-card shadow-lg">
        {/* Type + label + format badge */}
        <div className="flex items-start gap-3 mb-3">
          <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${getTypeColor(result.type)}`}>
            {getTypeIcon(result.type, 18)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 mb-1 flex-wrap">
              <Badge variant="secondary" className="text-[9px]">{getTypeLabel(result.type)}</Badge>
              {result.format && result.format !== 'UNKNOWN' && (
                <Badge variant="outline" className="text-[9px] gap-0.5 border-primary/40 text-primary">
                  <Layers className="h-2.5 w-2.5" />
                  {getFormatLabel(result.format)}
                </Badge>
              )}
            </div>
            <p className="text-sm font-bold text-foreground truncate">{parsed.label}</p>
          </div>
        </div>

        {/* Content — PII-masked for display, original for copy */}
        <div className="p-3 rounded-xl bg-muted/50 border border-border/30 mb-3 max-h-32 overflow-y-auto overscroll-y-contain overflow-x-auto">
          <p className="text-[11px] text-foreground break-all leading-relaxed font-mono whitespace-pre-wrap select-all">
            {maskSensitiveData(sanitizeContent(result.content))}
          </p>
        </div>

        {/* Action buttons */}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={handleCopy} className="gap-1.5 text-xs min-h-[44px]">
            {copied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied!' : 'Copy'}
          </Button>
          {parsed.link && (
            <Button variant="outline" onClick={handleOpen} className="gap-1.5 text-xs min-h-[44px]">
              <ExternalLink className="h-3.5 w-3.5" /> Open
            </Button>
          )}
          <Button variant="outline" onClick={handleShare} className="gap-1.5 text-xs min-h-[44px]">
            <Share2 className="h-3.5 w-3.5" /> Share
          </Button>
          <Button onClick={onScanAgain} className="gap-1.5 text-xs min-h-[44px] bg-primary hover:bg-primary/90 text-primary-foreground">
            <Scan className="h-3.5 w-3.5" /> Scan Again
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Scan History Panel ────────────────────────────────────────────────────

function ScanHistoryPanel() {
  const history = useScannerStore((s) => s.history);
  const removeFromHistory = useScannerStore((s) => s.removeFromHistory);
  const clearHistory = useScannerStore((s) => s.clearHistory);
  const historyOpen = useScannerStore((s) => s.historyOpen);
  const setHistoryOpen = useScannerStore((s) => s.setHistoryOpen);
  const exportToCSV = useScannerStore((s) => s.exportToCSV);
  const exportToJSON = useScannerStore((s) => s.exportToJSON);
  const [expanded, setExpanded] = useState(false);

  if (history.length === 0) return null;

  const displayed = expanded ? history : history.slice(0, 5);

  return (
    <div className="w-full">
      {/* Header with toggle and actions */}
      <div className="flex items-center justify-between mb-2">
        <button
          onClick={() => setHistoryOpen(!historyOpen)}
          aria-expanded={historyOpen}
          aria-controls="scan-history-panel"
          className="flex items-center gap-1.5 hover:opacity-80 transition-opacity min-h-[44px]"
        >
          <History className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-[11px] font-bold text-foreground">History</span>
          <Badge variant="secondary" className="text-[9px] px-1.5 py-0">{history.length}</Badge>
          <ChevronDown className={`h-3 w-3 text-muted-foreground transition-transform ${historyOpen ? 'rotate-180' : ''}`} />
        </button>
        <div className="flex items-center gap-1">
          <button
            onClick={exportToCSV}
            className="h-9 w-9 sm:h-6 sm:w-6 rounded flex items-center justify-center hover:bg-muted transition-colors"
            aria-label="Export as CSV"
            title="Export CSV"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 sm:h-3 sm:w-3 text-muted-foreground" />
          </button>
          <button
            onClick={exportToJSON}
            className="h-9 w-9 sm:h-6 sm:w-6 rounded flex items-center justify-center hover:bg-muted transition-colors"
            aria-label="Export as JSON"
            title="Export JSON"
          >
            <Braces className="h-3.5 w-3.5 sm:h-3 sm:w-3 text-muted-foreground" />
          </button>
          {history.length > 0 && (
            <button
              onClick={(e) => { e.stopPropagation(); clearHistory(); }}
              className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-destructive transition-colors px-1.5 py-1.5 sm:py-0.5 rounded hover:bg-destructive/10 min-h-[44px] sm:min-h-0"
            >
              <Trash2 className="h-3 w-3" /> Clear
            </button>
          )}
        </div>
      </div>

      {/* ── Design File (Save / Load JSON) ──
          Universal shared component — saves scanner session settings as a
          re-loadable .json file. 100% browser-based, zero server calls. */}
      <DesignJsonButtons
        store={useScannerStore}
        filename="qrendlesspro-scanner"
        label="Scanner"
        className="grid grid-cols-2 gap-1 sm:gap-1.5"
      />

      <AnimatePresence>
        {historyOpen && (
          <motion.div
            id="scan-history-panel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="space-y-0.5 max-h-40 overflow-y-auto overscroll-y-contain overflow-x-hidden" style={{ scrollbarWidth: 'thin' }}>
              {displayed.map((entry) => {
                const parsed = parseContent(entry);
                return (
                  <div
                    key={entry.id}
                    className="flex items-center gap-2 p-2 rounded-lg hover:bg-muted/50 transition-colors group"
                  >
                    <div className={`h-7 w-7 rounded-lg flex items-center justify-center shrink-0 ${getTypeColor(entry.type)}`}>
                      {getTypeIcon(entry.type, 12)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold text-foreground truncate">{parsed.label}</p>
                      <p className="text-[9px] text-muted-foreground">
                        {getTypeLabel(entry.type, entry.format)} · {new Date(entry.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                    {entry.format && entry.format !== 'QR_CODE' && entry.format !== 'UNKNOWN' && (
                      <Badge variant="outline" className="text-[8px] px-1 py-0 h-4 shrink-0 border-primary/30 text-primary">
                        {getFormatLabel(entry.format)}
                      </Badge>
                    )}
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        onClick={async () => {
                          const ok = await safeCopyToClipboard(entry.content);
                          toast[ok ? 'success' : 'error'](ok ? 'Copied!' : 'Copy failed');
                        }}
                        className="h-9 w-9 sm:h-7 sm:w-7 rounded flex items-center justify-center
                          opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100
                          focus:opacity-100 hover:bg-muted transition-all"
                        aria-label="Copy content"
                      >
                        <Copy className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                      </button>
                      <button
                        onClick={() => removeFromHistory(entry.id)}
                        className="h-9 w-9 sm:h-7 sm:w-7 rounded flex items-center justify-center
                          opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100
                          focus:opacity-100 hover:bg-destructive/10 hover:text-destructive transition-all"
                        aria-label="Remove from history"
                      >
                        <X className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            {history.length > 5 && !expanded && (
              <button
                onClick={() => setExpanded(true)}
                className="w-full mt-1 text-[10px] text-muted-foreground hover:text-foreground py-2 min-h-[44px] transition-colors"
              >
                Show all {history.length} scans
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Main Scanner App — Full Landing Page with Scanner Tool ────────────────

export function ScannerApp() {
  const method = useScannerStore((s) => s.method);
  const setMethod = useScannerStore((s) => s.setMethod);
  const setStatus = useScannerStore((s) => s.setStatus);
  const currentResult = useScannerStore((s) => s.currentResult);
  const setCurrentResult = useScannerStore((s) => s.setCurrentResult);
  const setError = useScannerStore((s) => s.setError);
  const flashActive = useScannerStore((s) => s.flashActive);
  // v65: Track bulk jobs so the scanner container can EXPAND naturally (no aspect ratio)
  // when bulk mode has uploaded files. This keeps the bulk results INLINE as part of
  // the page flow — not a cramped tiny box, not a floating modal covering the header.
  const bulkJobCount = useScannerStore((s) => s.bulkJobs.length);
  const bulkHasFiles = method === 'bulk' && bulkJobCount > 0;
  // v84: When true, BulkScanner fills the screen (full-height, no title/buttons).
  // Used to keep BulkScanner in a STABLE tree position — prevents unmount/remount
  // when bulkHasFiles flips on first upload (which previously revoked all blob URLs
  // via the unmount cleanup, breaking preview images).
  const isBulkExpanded = bulkHasFiles && !currentResult;

  // INSTANT: Pre-warm worker pool on mount — eliminates 100-300ms cold-start
  // penalty on first scan. Workers are lightweight until actively decoding.
  useEffect(() => {
    getScannerPool().preWarm();
  }, []);

  // Terminate worker pool when scanner app unmounts
  // v11 FIX: Use resetScannerPoolSingleton() instead of just terminate().
  // The old terminate() set this.terminated=true but never reset the _scannerPool
  // singleton to null, so getScannerPool() kept returning the dead pool forever.
  // resetScannerPoolSingleton() calls terminate() AND sets _scannerPool = null.
  useEffect(() => {
    return () => {
      resetScannerPoolSingleton();
      // Also reset main-thread BarcodeDetector singleton
      _mainDetector = null;
      _mainDetectorChecked = false;
      _mainDetectorScanCount = 0;
    };
  }, []);

  const handleScanAgain = useCallback(() => {
    setCurrentResult(null);
    setError(null);
    setStatus('idle');
  }, [setCurrentResult, setError, setStatus]);

  const handleMethodChange = useCallback((newMethod: ScanMethod) => {
    setMethod(newMethod);
    setError(null);
    setStatus('idle');
  }, [setMethod, setError, setStatus]);

  return (
    <div className="w-full h-full flex flex-col">
      {/* Flash effect on successful scan */}
      <AnimatePresence>
        {flashActive && (
          <motion.div
            initial={{ opacity: 0.6 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="fixed inset-0 z-[100] bg-primary pointer-events-none"
          />
        )}
      </AnimatePresence>

      {/* ── v84: SINGLE ADAPTIVE LAYOUT — prevents BulkScanner unmount/remount ── */}
      {/* Previously, two mutually exclusive branches rendered <BulkScanner/> in */}
      {/* different tree positions. When bulkHasFiles flipped (false→true on first */}
      {/* upload), React unmounted the small-box BulkScanner and mounted a fresh */}
      {/* full-layout instance. The unmount cleanup revoked ALL blob URLs, leaving */}
      {/* the store's bulkJobs[].previewUrl dangling → broken preview images. */}
      {/* Now: ONE branch, adaptive CSS. BulkScanner stays at the same tree position. */}
      <div className={isBulkExpanded ? "flex-1 min-h-0 overflow-hidden" : "px-4 sm:px-6 pt-3 sm:pt-5 pb-3"}>
        <div className={isBulkExpanded ? "h-full" : "max-w-lg mx-auto"}>
          {/* Scanner Title — hidden when bulk is expanded */}
          {!isBulkExpanded && (
            <div className="text-center mb-3">
              <div className="inline-flex items-center gap-1.5 mb-1.5">
                <div className="h-6 w-6 rounded-md bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-sm shadow-primary/20">
                  <Scan className="h-3 w-3 text-primary-foreground" />
                </div>
                <h2 className="text-sm sm:text-base font-extrabold text-foreground tracking-tight">
                  QR & Barcode Scanner
                </h2>
              </div>
              <p className="text-[10px] sm:text-[11px] text-muted-foreground max-w-sm mx-auto">
                Scan any QR code or barcode — upload, camera, or batch-process.
              </p>
              <div className="flex justify-center mt-2.5">
                <UploadJsonButton
                  store={useScannerStore}
                  label="Scanner"
                  size="sm"
                  className="text-[11px] sm:text-xs"
                />
              </div>
            </div>
          )}

          {/* Scan result overlay — appears over scanner area */}
          <AnimatePresence>
            {currentResult && (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.2 }}
                className="mb-4"
              >
                <div className="flex items-start justify-center">
                  <ScanResultPanel result={currentResult} onScanAgain={handleScanAgain} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Scanner Container — adaptive: full-height when bulk expanded, aspect-[7/4] otherwise */}
          {!currentResult && (
            <div className={`overflow-hidden relative ${
              isBulkExpanded
                ? 'h-full'
                : 'rounded-2xl shadow-lg shadow-black/5 dark:shadow-black/10 bg-card border-0 aspect-[7/4]'
            }`}>
              <AnimatePresence mode="wait">
                {method === 'upload' && (
                  <motion.div
                    key="upload"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="absolute inset-0"
                  >
                    <UploadScanner />
                  </motion.div>
                )}
                {method === 'camera' && (
                  <motion.div
                    key="camera"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="absolute inset-0"
                  >
                    <CameraScanner />
                  </motion.div>
                )}
                {method === 'bulk' && (
                  <motion.div
                    key="bulk"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    // v84: When bulk expanded, fill container (relative h-full).
                    // When empty (drop zone only), fill small box (absolute inset-0).
                    className={isBulkExpanded ? 'relative w-full h-full' : 'absolute inset-0'}
                  >
                    <BulkScanner />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Mode Switching Buttons — hidden when bulk is expanded */}
          {!isBulkExpanded && !currentResult && (
            <div className="flex items-center justify-center gap-1.5 mt-2">
              <Button
                variant={method === 'upload' ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleMethodChange('upload')}
                className={`gap-1.5 rounded-full px-3 min-h-[44px] sm:h-8 text-xs ${
                  method === 'upload'
                    ? 'bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm shadow-primary/30'
                    : 'hover:bg-muted'
                }`}
                aria-label="Upload QR image"
              >
                <Upload className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Upload QR</span><span className="sm:hidden">Upload</span>
              </Button>
              <Button
                variant={method === 'camera' ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleMethodChange('camera')}
                className={`gap-1.5 rounded-full px-3 min-h-[44px] sm:h-8 text-xs ${
                  method === 'camera'
                    ? 'bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm shadow-primary/30'
                    : 'hover:bg-muted'
                }`}
                aria-label="Camera scan"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>Camera</span>
              </Button>
              <Button
                variant={method === 'bulk' ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleMethodChange('bulk')}
                className={`gap-1.5 rounded-full px-3 min-h-[44px] sm:h-8 text-xs ${
                  method === 'bulk'
                    ? 'bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm shadow-primary/30'
                    : 'hover:bg-muted'
                }`}
                aria-label="Bulk scan"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Bulk Scan</span>
              </Button>
            </div>
          )}

          {/* Scan History Panel — hidden when bulk is expanded */}
          {!isBulkExpanded && <ScanHistoryPanel />}

          {/* QR Type Pills — hidden when bulk is expanded */}
          {!isBulkExpanded && !currentResult && (
            <div className="flex items-center justify-center gap-2 flex-wrap mt-4">
              {[
                { icon: Wifi, label: 'WiFi' },
                { icon: Mail, label: 'Email' },
                { icon: Phone, label: 'Phone' },
                { icon: User, label: 'vCard' },
                { icon: MessageSquare, label: 'SMS' },
                { icon: MapPin, label: 'Location' },
                { icon: FileText, label: 'Text' },
              ].map((t) => (
                <span
                  key={t.label}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-muted/50 border border-border/50 text-foreground"
                >
                  <t.icon className="h-3 w-3 text-muted-foreground" />
                  {t.label}
                </span>
              ))}
            </div>
          )}

          {/* Privacy Badge — hidden when bulk is expanded */}
          {!isBulkExpanded && !currentResult && (
            <div className="flex items-center justify-center mt-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium bg-primary/5 dark:bg-primary/10 text-primary border border-primary/20 dark:border-primary/30">
                <Shield className="h-3.5 w-3.5" />
                100% Browser-Based · Zero Server Processing · Zero Tracking
              </span>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
