'use client';

/**
 * QRForge PRO — Scanner App (v7 — Complete Rewrite)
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

import { useEffect, useRef, useState, useCallback, memo } from 'react';
import {
  useScannerStore,
  getSafeUrl,
  getSafeGeoUrl,
  sanitizeContent,
  maskSensitiveData,
  MAX_IMAGE_DIMENSION,
  MAX_FILE_SIZE,
  ALLOWED_IMAGE_TYPES,
  type ScanResult,
  type ScanMethod,
  type BarcodeFormat,
} from '@/lib/scanner-store';
import { getScannerPool } from '@/lib/worker-pool';
import { DesignJsonButtons } from '@/components/shared/DesignJsonButtons';
import { UploadJsonButton } from '@/components/shared/UploadJsonButton';
import BulkScanner from '@/components/qr/BulkScanner';
import {
  Camera, Upload, X, Copy, ExternalLink, Check, SwitchCamera,
  Wifi, Mail, Phone, MapPin, User, MessageSquare, Link2, FileText,
  Trash2, History, ChevronDown, Zap, Shield, Scan, ImageIcon,
  Share2, AlertTriangle, RotateCcw, QrCode, XCircle, Eye,
  Image as ImageLucide, Layers, Flashlight, FlashlightOff, ZoomIn, ZoomOut,
  Download, FileSpreadsheet, Braces,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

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

function parseContent(result: ScanResult): { label: string; detail: string; link?: string } {
  const { content, type } = result;
  switch (type) {
    case 'url': {
      const safeUrl = getSafeUrl(content);
      if (safeUrl) {
        try {
          const url = new URL(safeUrl);
          return { label: url.hostname + url.pathname, detail: content, link: safeUrl };
        } catch {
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
    } catch {
      return false;
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// ─── Image Downscale Utility (VECTOR 1 hardened) ─────────────────────────

/**
 * VECTOR 1 FIX: Verify canvas has non-blank pixel data after drawImage.
 * Samples 4 pixels from corners + center. If all are (0,0,0,0) or
 * (255,255,255,255), the canvas is likely blank (white canvas race condition).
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
  let allBlack = true;
  let allWhite = true;
  let allTransparent = true;
  for (const p of points) {
    const d = ctx.getImageData(p.x, p.y, 1, 1).data;
    if (d[0] !== 0 || d[1] !== 0 || d[2] !== 0) allBlack = false;
    if (d[0] !== 255 || d[1] !== 255 || d[2] !== 255) allWhite = false;
    if (d[3] !== 0) allTransparent = false;
  }
  // If all samples are fully transparent, all black, or all white — likely blank
  return allTransparent || allBlack || allWhite;
}

function downscaleImage(
  img: HTMLImageElement,
  maxDim: number
): { canvas: HTMLCanvasElement; width: number; height: number; ctx: CanvasRenderingContext2D | null } {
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
  if (!ctx) return { canvas, width: w, height: h, ctx: null };

  // SAFETY NET: Fill with solid white background FIRST — guarantees zero transparent
  // pixels in the buffer. PNG QR codes with transparent backgrounds will composite
  // correctly onto white instead of becoming "gray sludge" from premultiplied alpha.
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  // VECTOR 1: Draw the image to canvas (on top of white background)
  ctx.drawImage(img, 0, 0, w, h);

  // VECTOR 1: Verify the canvas actually received pixel data (not blank)
  // This catches the race condition where drawImage is called before the
  // image has fully decoded (e.g., slow network, browser decode delay)
  if (isCanvasBlank(ctx, w, h)) {
    // Canvas is blank — likely a race condition. Don't return usable ctx.
    return { canvas, width: w, height: h, ctx: null };
  }

  return { canvas, width: w, height: h, ctx };
}

// ─── Dedup Cooldown ────────────────────────────────────────────────────────

const DEDUP_COOLDOWN_MS = 3000;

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
  const scanInFlightRef = useRef(false);
  const previousDetectionKeysRef = useRef<Map<string, number>>(new Map());
  const videoTrackRef = useRef<MediaStreamTrack | null>(null);
  // VECTOR 4: Dropped frame counter for monitoring worker pool backlog
  const droppedFrameCountRef = useRef<number>(0);
  const lastDroppedFrameLogRef = useRef<number>(0);

  // Individual store selectors for the render path
  const cameraFacing = useScannerStore((s) => s.cameraFacing);
  const setCameraActive = useScannerStore((s) => s.setCameraActive);
  const setCameraError = useScannerStore((s) => s.setCameraError);
  const cameraError = useScannerStore((s) => s.cameraError);
  const status = useScannerStore((s) => s.status);
  const setStatus = useScannerStore((s) => s.setStatus);
  const scanCount = useScannerStore((s) => s.scanCount);
  const liveDetections = useScannerStore((s) => s.liveDetections);
  const setLiveDetections = useScannerStore((s) => s.setLiveDetections);
  const torchActive = useScannerStore((s) => s.torchActive);
  const setTorchActive = useScannerStore((s) => s.setTorchActive);
  const zoomLevel = useScannerStore((s) => s.zoomLevel);
  const setZoom = useScannerStore((s) => s.setZoom);

  // Capabilities state
  const [torchCapable, setTorchCapable] = useState(false);
  const [zoomRange, setZoomRange] = useState<{ min: number; max: number } | null>(null);

  // ─── Camera start/stop ──────────────────────────────────────────────────

  const stopCameraResources = useCallback(() => {
    scanLoopActive.current = false;
    scanInFlightRef.current = false;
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
          const capabilities = videoTrack.getCapabilities?.();
          setTorchCapable(!!capabilities?.torch);
          setZoomRange(capabilities?.zoom ? { min: capabilities.zoom.min, max: capabilities.zoom.max } : null);
        } catch {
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
      await track.applyConstraints({ advanced: [{ torch: newState }] });
      useScannerStore.getState().setTorchActive(newState);
    } catch {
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
      await track.applyConstraints({ advanced: [{ zoom: clamped }] });
      useScannerStore.getState().setZoom(clamped);
    } catch {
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

      octx.strokeStyle = '#34d399'; // emerald-400
      octx.lineWidth = 2;
      octx.fillStyle = 'rgba(52, 211, 153, 0.08)';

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

  // ─── Scan loop ──────────────────────────────────────────────────────────
  // KEY FIX: Uses useScannerStore.getState() inside .then() callbacks
  // instead of ref bridges. This eliminates stale closure issues that
  // caused scan results to not update the UI.

  useEffect(() => {
    if (status !== 'scanning') {
      scanLoopActive.current = false;
      return;
    }

    scanLoopActive.current = true;

    const tick = () => {
      if (!scanLoopActive.current) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < video.HAVE_ENOUGH_DATA) {
        animationRef.current = requestAnimationFrame(tick);
        return;
      }

      // Throttle to ~24fps
      const now = performance.now();
      if (now - lastScanTime.current < 42) {
        animationRef.current = requestAnimationFrame(tick);
        return;
      }
      lastScanTime.current = now;

      // Only resize canvas when video dimensions actually change
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      if (vw !== lastVideoDimensions.current.w || vh !== lastVideoDimensions.current.h) {
        canvas.width = vw;
        canvas.height = vh;
        lastVideoDimensions.current = { w: vw, h: vh };
        ctxRef.current = canvas.getContext('2d', { willReadFrequently: true });
      }

      const ctx = ctxRef.current;
      if (!ctx) {
        animationRef.current = requestAnimationFrame(tick);
        return;
      }

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Only dispatch if previous scan isn't still in flight
      if (!scanInFlightRef.current) {
        scanInFlightRef.current = true;
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const w = canvas.width;
        const h = canvas.height;

        // VECTOR 4: Log if worker pool is falling behind
        if (process.env.NODE_ENV === 'development' && !getScannerPool().isKeepingUp) {
          droppedFrameCountRef.current++;
          const now = performance.now();
          if (now - lastDroppedFrameLogRef.current > 5000) {
            console.warn(
              `[QRForge Camera] VECTOR 4: ${droppedFrameCountRef.current} frames skipped — worker pool queue depth: ${getScannerPool().queueDepth}, busy: ${getScannerPool().busyCount}/${getScannerPool().workerCount}`
            );
            lastDroppedFrameLogRef.current = now;
            droppedFrameCountRef.current = 0;
          }
        }

        getScannerPool()
          .scan(imageData, w, h, true)
          .then((results) => {
            scanInFlightRef.current = false;

            if (!scanLoopActive.current) return;

            // KEY FIX: Use getState() to get fresh store actions — no stale closures
            const store = useScannerStore.getState();

            if (results.length > 0) {
              // Convert DecodedResults to ScanResults and update live detections
              const scanResults = store.addDecodedResults(results, 'camera');

              // Update live detections for bounding box drawing
              store.setLiveDetections(scanResults);

              // Auto-add NEW codes to history (deduplicate by content + cooldown)
              const nowMs = Date.now();
              for (const result of scanResults) {
                const key = result.content;
                const lastTime = previousDetectionKeysRef.current.get(key);
                if (lastTime !== undefined && (nowMs - lastTime) < DEDUP_COOLDOWN_MS) {
                  continue;
                }
                previousDetectionKeysRef.current.set(key, nowMs);
                store.addResult(result.content, 'camera', result.format, result.bounds);
              }

              // Keep detection map bounded (max 500 unique keys)
              if (previousDetectionKeysRef.current.size > 500) {
                const entries = Array.from(previousDetectionKeysRef.current.entries());
                entries.sort((a, b) => a[1] - b[1]);
                previousDetectionKeysRef.current = new Map(entries.slice(-250));
              }
            } else {
              // No codes found — clear bounding boxes
              store.setLiveDetections([]);
            }
          })
          .catch(() => {
            scanInFlightRef.current = false;
            // Worker pool errors are non-fatal — just retry next frame
          });
      }

      // Keep scanning — DON'T stop on first result
      animationRef.current = requestAnimationFrame(tick);
    };

    animationRef.current = requestAnimationFrame(tick);

    return () => {
      scanLoopActive.current = false;
      scanInFlightRef.current = false;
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
            border-muted-foreground/25 bg-muted/20 hover:border-emerald-400/60 hover:bg-emerald-50/30
            dark:bg-muted/10 dark:hover:border-emerald-500/40 dark:hover:bg-emerald-950/10"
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
                bg-amber-100 dark:bg-amber-900/40 border border-amber-200 dark:border-amber-800/50">
                <Camera className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-amber-500 dark:text-amber-400" />
              </div>
              {/* Green scan overlay */}
              <div className="absolute -top-1 -right-1 h-4 w-4 sm:h-[18px] sm:w-[18px] rounded-full flex items-center justify-center shadow-sm
                bg-emerald-500 shadow-emerald-500/20">
                <Scan className="h-2 w-2 sm:h-2.5 sm:w-2.5 text-white" />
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
                <div className="w-full h-full bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_20px_4px_rgba(52,211,153,0.4)]" />
              </div>
              {/* Corner brackets */}
              <div className="absolute top-0 left-0 w-8 h-8 border-t-[3px] border-l-[3px] border-emerald-400 rounded-tl-lg" />
              <div className="absolute top-0 right-0 w-8 h-8 border-t-[3px] border-r-[3px] border-emerald-400 rounded-tr-lg" />
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b-[3px] border-l-[3px] border-emerald-400 rounded-bl-lg" />
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-[3px] border-r-[3px] border-emerald-400 rounded-br-lg" />
            </div>

            {/* Status indicator — top left */}
            <div className="absolute top-3 left-3 z-20">
              <div className="flex items-center gap-1.5 bg-black/70 backdrop-blur-md rounded-full px-3 py-1.5">
                <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[11px] text-white font-medium">Scanning...</span>
              </div>
            </div>

            {/* Scan count — top right */}
            <div className="absolute top-3 right-3 z-20">
              <div className="flex items-center gap-1.5 bg-black/70 backdrop-blur-md rounded-full px-3 py-1.5">
                <QrCode className="h-3 w-3 text-emerald-400" />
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
              <div className="flex items-center gap-2 bg-black/60 backdrop-blur-md rounded-full px-3 py-1.5">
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
                  className="w-24 h-1 accent-emerald-400 cursor-pointer"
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
                  className={`h-12 w-12 rounded-full backdrop-blur-md text-white flex items-center justify-center transition-all border ${
                    torchActive
                      ? 'bg-amber-500/60 border-amber-400/50 hover:bg-amber-500/80'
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
                className="h-12 w-12 rounded-full bg-black/60 backdrop-blur-md text-white flex items-center justify-center hover:bg-black/80 active:scale-90 transition-all border border-white/10"
                aria-label="Switch camera"
              >
                <SwitchCamera className="h-5 w-5" />
              </button>

              {/* Stop scanning */}
              <button
                onClick={handleStopScanning}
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
                  className="gap-2 text-emerald-600 dark:text-emerald-400 border-emerald-400/30 hover:bg-emerald-400/10 text-xs"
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
  const setError = useScannerStore((s) => s.setError);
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

    let objectUrl: string | null = null;

    try {
      const img = new Image();
      objectUrl = URL.createObjectURL(file);

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error(
          'Failed to load image. The file may be corrupted, or a non-image file may have been renamed with an image extension.'
        ));
        img.src = objectUrl;
      });

      // PENTEST FIX 1.1: Decompression Bomb Defense (v2 — Smarter threshold)
      // Check decompressed dimensions BEFORE allocating canvas memory.
      //
      // v1 bug: The old check rejected images where pixelArea > 16.7M (2048²×4),
      // which blocked valid 8192×8192 images (67M pixels) from modern phones.
      // The downscaleImage function can handle these just fine.
      //
      // v2 fix: Only reject truly dangerous images:
      //   - Invalid dimensions (≤0)
      //   - Either dimension > 16384 (browser canvas limit on most devices)
      //   - Suspiciously small file size for huge pixel count (decompression bomb)
      //     e.g., a 50KB file that decompresses to 16000×16000 = 1GB RAM
      const pixelArea = img.naturalWidth * img.naturalHeight;
      const ABSOLUTE_MAX_DIM = 16384; // Browser canvas hard limit
      const SUSPICIOUS_RATIO = 0.5; // < 0.5 bytes per pixel = likely bomb
      const minExpectedBytes = pixelArea * SUSPICIOUS_RATIO;

      if (img.naturalWidth <= 0 || img.naturalHeight <= 0) {
        throw new Error('Invalid image dimensions. The file may be corrupted.');
      }
      if (img.naturalWidth > ABSOLUTE_MAX_DIM || img.naturalHeight > ABSOLUTE_MAX_DIM) {
        throw new Error(
          `Image dimensions too large (${img.naturalWidth}×${img.naturalHeight}). ` +
          `Maximum supported dimension is ${ABSOLUTE_MAX_DIM}px. ` +
          `This may be a decompression bomb — the file is small but expands to an enormous image.`
        );
      }
      if (file.size < minExpectedBytes && pixelArea > 4_000_000) {
        throw new Error(
          `Image dimensions too large (${img.naturalWidth}×${img.naturalHeight}). ` +
          `The file size (${(file.size / 1024).toFixed(0)}KB) is suspiciously small for ${pixelArea.toLocaleString()} pixels. ` +
          `This may be a decompression bomb.`
        );
      }

      // Downscale if image is too large (prevents OOM)
      // VECTOR 1: downscaleImage now returns ctx directly (or null if canvas is blank)
      const { canvas, width, height, ctx } = downscaleImage(img, MAX_IMAGE_DIMENSION);
      if (!ctx) {
        throw new Error(
          'Canvas not available or image appears blank. This may be a browser timing issue — ' +
          'the image may not have fully decoded before scanning. Please try again.'
        );
      }

      const imageData = ctx.getImageData(0, 0, width, height);

      // Scan via worker pool — async, non-blocking, multi-format
      const results = await getScannerPool().scan(imageData, width, height, true);

      if (results.length > 0) {
        // Use getState() for the freshest action
        useScannerStore.getState().addDecodedResults(results, 'upload');
        return;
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
            ? 'border-emerald-400 bg-emerald-50/80 dark:bg-emerald-950/20'
            : 'border-muted-foreground/25 bg-muted/20 hover:border-emerald-400/60 hover:bg-emerald-50/30 dark:bg-muted/10 dark:hover:border-emerald-500/40 dark:hover:bg-emerald-950/10'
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
            <div className="h-8 w-8 rounded-lg border-[2px] border-muted-foreground/15 border-t-emerald-500 animate-spin" />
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
                  ? 'bg-amber-400 shadow-lg shadow-amber-500/30'
                  : 'bg-amber-100 dark:bg-amber-900/40 border border-amber-200 dark:border-amber-800/50'
              }`}>
                <svg width="18" height="14" viewBox="0 0 28 24" fill="none" className="sm:w-5 sm:h-4">
                  {/* Folder shape */}
                  <path d="M2 4C2 2.89543 2.89543 2 4 2H10L12 5H24C25.1046 5 26 5.89543 26 7V20C26 21.1046 25.1046 22 24 22H4C2.89543 22 2 21.1046 2 20V4Z" className={dragActive ? 'fill-amber-600' : 'fill-amber-400 dark:fill-amber-600'} />
                  <path d="M2 8H26V20C26 21.1046 25.1046 22 24 22H4C2.89543 22 2 21.1046 2 20V8Z" className={dragActive ? 'fill-amber-500' : 'fill-amber-300 dark:fill-amber-700'} />
                </svg>
              </div>
              {/* Green upload arrow overlay */}
              <div className={`absolute -top-1 -right-1 h-4 w-4 sm:h-[18px] sm:w-[18px] rounded-full flex items-center justify-center shadow-sm transition-colors duration-200 ${
                dragActive
                  ? 'bg-emerald-500 shadow-emerald-500/40'
                  : 'bg-emerald-500 shadow-emerald-500/20'
              }`}>
                <Upload className="h-2 w-2 sm:h-2.5 sm:w-2.5 text-white" />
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
                <kbd className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] sm:text-[9px] font-mono font-medium text-foreground shadow-sm">
                  Ctrl
                </kbd>
                <span className="text-muted-foreground/60">/</span>
                <kbd className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] sm:text-[9px] font-mono font-medium text-foreground shadow-sm">
                  ⌘
                </kbd>
                <span className="text-muted-foreground/60">+</span>
                <kbd className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] sm:text-[9px] font-mono font-medium text-foreground shadow-sm">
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
      } catch {
        // User cancelled share — not an error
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
          className="h-11 w-11 rounded-xl bg-emerald-100 dark:bg-emerald-950/40 flex items-center justify-center"
        >
          <Check className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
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
                <Badge variant="outline" className="text-[9px] gap-0.5 border-emerald-400/40 text-emerald-600 dark:text-emerald-400">
                  <Layers className="h-2.5 w-2.5" />
                  {getFormatLabel(result.format)}
                </Badge>
              )}
            </div>
            <p className="text-sm font-bold text-foreground truncate">{parsed.label}</p>
          </div>
        </div>

        {/* Content — PII-masked for display, original for copy */}
        <div className="p-3 rounded-xl bg-muted/50 border border-border/30 mb-3 max-h-32 overflow-y-auto">
          <p className="text-[11px] text-foreground break-all leading-relaxed font-mono whitespace-pre-wrap select-all">
            {maskSensitiveData(sanitizeContent(result.content))}
          </p>
        </div>

        {/* Action buttons */}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={handleCopy} className="gap-1.5 text-xs h-9">
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied!' : 'Copy'}
          </Button>
          {parsed.link && (
            <Button variant="outline" onClick={handleOpen} className="gap-1.5 text-xs h-9">
              <ExternalLink className="h-3.5 w-3.5" /> Open
            </Button>
          )}
          <Button variant="outline" onClick={handleShare} className="gap-1.5 text-xs h-9">
            <Share2 className="h-3.5 w-3.5" /> Share
          </Button>
          <Button onClick={onScanAgain} className="gap-1.5 text-xs h-9 bg-emerald-600 hover:bg-emerald-700 text-white">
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
          className="flex items-center gap-1.5 hover:opacity-80 transition-opacity"
        >
          <History className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-[11px] font-bold text-foreground">History</span>
          <Badge variant="secondary" className="text-[9px] px-1.5 py-0">{history.length}</Badge>
          <ChevronDown className={`h-3 w-3 text-muted-foreground transition-transform ${historyOpen ? 'rotate-180' : ''}`} />
        </button>
        <div className="flex items-center gap-1">
          <button
            onClick={exportToCSV}
            className="h-6 w-6 rounded flex items-center justify-center hover:bg-muted transition-colors"
            aria-label="Export as CSV"
            title="Export CSV"
          >
            <FileSpreadsheet className="h-3 w-3 text-muted-foreground" />
          </button>
          <button
            onClick={exportToJSON}
            className="h-6 w-6 rounded flex items-center justify-center hover:bg-muted transition-colors"
            aria-label="Export as JSON"
            title="Export JSON"
          >
            <Braces className="h-3 w-3 text-muted-foreground" />
          </button>
          {history.length > 0 && (
            <button
              onClick={(e) => { e.stopPropagation(); clearHistory(); }}
              className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-destructive transition-colors px-1.5 py-0.5 rounded hover:bg-destructive/10"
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
        filename="qrforge-scanner"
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
            <div className="space-y-0.5 max-h-40 overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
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
                      <Badge variant="outline" className="text-[8px] px-1 py-0 h-4 shrink-0 border-emerald-400/30 text-emerald-600 dark:text-emerald-400">
                        {getFormatLabel(entry.format)}
                      </Badge>
                    )}
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        onClick={async () => {
                          const ok = await safeCopyToClipboard(entry.content);
                          toast[ok ? 'success' : 'error'](ok ? 'Copied!' : 'Copy failed');
                        }}
                        className="h-7 w-7 rounded flex items-center justify-center
                          opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100
                          focus:opacity-100 hover:bg-muted transition-all"
                        aria-label="Copy content"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => removeFromHistory(entry.id)}
                        className="h-7 w-7 rounded flex items-center justify-center
                          opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100
                          focus:opacity-100 hover:bg-destructive/10 hover:text-destructive transition-all"
                        aria-label="Remove from history"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            {history.length > 5 && !expanded && (
              <button
                onClick={() => setExpanded(true)}
                className="w-full mt-1 text-[10px] text-muted-foreground hover:text-foreground py-1 transition-colors"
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
  const status = useScannerStore((s) => s.status);
  const setStatus = useScannerStore((s) => s.setStatus);
  const currentResult = useScannerStore((s) => s.currentResult);
  const setCurrentResult = useScannerStore((s) => s.setCurrentResult);
  const setError = useScannerStore((s) => s.setError);
  const scanCount = useScannerStore((s) => s.scanCount);
  const flashActive = useScannerStore((s) => s.flashActive);
  const [faqOpen, setFaqOpen] = useState<string | undefined>(undefined);

  // Terminate worker pool when scanner app unmounts
  useEffect(() => {
    return () => {
      getScannerPool().terminate();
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
    <main itemScope itemType="https://schema.org/WebApplication" className="w-full">
      <meta itemProp="name" content="QRForge PRO Scanner" />
      <meta itemProp="applicationCategory" content="UtilitiesApplication" />
      <meta itemProp="operatingSystem" content="Any" />
      <h1 className="sr-only" itemProp="name">Enterprise QR Code & Barcode Scanner</h1>
      <h2 className="sr-only">Scan Multiple QR Codes at Once — 100% Browser-Based</h2>
      <h3 className="sr-only">Secure Zero-Trust Scanning: No images leave your device</h3>

      {/* Flash effect on successful scan */}
      <AnimatePresence>
        {flashActive && (
          <motion.div
            initial={{ opacity: 0.6 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="fixed inset-0 z-[100] bg-emerald-400 pointer-events-none"
          />
        )}
      </AnimatePresence>

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* SECTION A: Scanner Tool Area                                            */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      <section className="px-4 sm:px-6 pt-3 sm:pt-5 pb-3">
        <div className="max-w-lg mx-auto">
          {/* Scanner Title */}
          <div className="text-center mb-3">
            <div className="inline-flex items-center gap-1.5 mb-1.5">
              <div className="h-6 w-6 rounded-md bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center shadow-sm shadow-emerald-500/20">
                <Scan className="h-3 w-3 text-white" />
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

          {/* Scanner Container — consistent size for all modes */}
          {!currentResult && (
            <div className="rounded-2xl overflow-hidden relative aspect-[7/4] shadow-lg shadow-black/5 dark:shadow-black/10 bg-card border-0">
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
                    className="absolute inset-0"
                  >
                    <BulkScanner onMethodChange={handleMethodChange} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Mode Switching Buttons — below scanner container */}
          {!currentResult && (
            <div className="flex items-center justify-center gap-1.5 mt-2">
              <Button
                variant={method === 'upload' ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleMethodChange('upload')}
                className={`gap-1.5 rounded-full px-3 h-8 text-xs ${
                  method === 'upload'
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/30'
                    : 'hover:bg-muted'
                }`}
                aria-label="Upload QR image"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload QR</span>
              </Button>
              <Button
                variant={method === 'camera' ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleMethodChange('camera')}
                className={`gap-1.5 rounded-full px-3 h-8 text-xs ${
                  method === 'camera'
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/30'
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
                className={`gap-1.5 rounded-full px-3 h-8 text-xs ${
                  method === 'bulk'
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/30'
                    : 'hover:bg-muted'
                }`}
                aria-label="Bulk scan"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Bulk Scan</span>
              </Button>
            </div>
          )}

          {/* Scan History Panel */}
          <ScanHistoryPanel />

          {/* QR Type Pills — what types the scanner can detect */}
          {!currentResult && (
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

          {/* Privacy Badge */}
          {!currentResult && (
            <div className="flex items-center justify-center mt-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                <Shield className="h-3.5 w-3.5" />
                100% Browser-Based · Zero Server Processing · Zero Tracking
              </span>
            </div>
          )}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* SECTION B: Hero — Dark gradient banner                                  */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      <section className="bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-950 py-16 sm:py-20 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight leading-tight mb-4">
            QRForge PRO: The Ultimate Enterprise
            <br className="hidden sm:block" />{' '}
            <span className="text-emerald-400">QR Code & Barcode Scanner</span>
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed mb-8">
            Stop uploading sensitive documents to random servers. The world&apos;s first 100% browser-based, Zero-Trust Enterprise Scanner is here — and it&apos;s completely free.
          </p>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <Shield className="h-3.5 w-3.5" /> Zero-Upload Privacy
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
              <Zap className="h-3.5 w-3.5" /> Advanced Decoding Engine
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-sky-500/20 text-sky-300 border border-sky-500/30">
              <Layers className="h-3.5 w-3.5" /> 13+ Barcode Formats
            </span>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* SECTION C: Why This Isn't Just Another Scanner                          */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      <section className="py-14 sm:py-16 px-4 sm:px-6 bg-muted/30">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <h3 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight mb-3">
              Why This Isn&apos;t Just Another Scanner
            </h3>
            <p className="text-sm text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Most online QR code scanners quietly upload your images to remote servers for processing. That means your sensitive QR codes — boarding passes, payment links, personal contacts — travel across the internet to a server you don&apos;t control. We built QRForge PRO differently.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Card 1 */}
            <div className="p-5 rounded-xl border border-border bg-card">
              <div className="h-10 w-10 rounded-lg bg-amber-100 dark:bg-amber-950/40 flex items-center justify-center mb-3">
                <Zap className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <h4 className="text-sm font-bold text-foreground mb-1.5">Advanced Decoding Engine</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                A compiled binary decoding module delivers near-native decoding speed right in your browser — no server round-trips, no waiting for uploads.
              </p>
            </div>

            {/* Card 2 */}
            <div className="p-5 rounded-xl border border-border bg-card">
              <div className="h-10 w-10 rounded-lg bg-sky-100 dark:bg-sky-950/40 flex items-center justify-center mb-3">
                <Layers className="h-5 w-5 text-sky-600 dark:text-sky-400" />
              </div>
              <h4 className="text-sm font-bold text-foreground mb-1.5">Multi-Threaded Processing</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Background scanning via a multi-worker pool means your browser never freezes. Scanning happens in parallel threads while you keep browsing.
              </p>
            </div>

            {/* Card 3 */}
            <div className="p-5 rounded-xl border border-border bg-card">
              <div className="h-10 w-10 rounded-lg bg-emerald-100 dark:bg-emerald-950/40 flex items-center justify-center mb-3">
                <Shield className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h4 className="text-sm font-bold text-foreground mb-1.5">Zero-Upload Privacy (Zero-Trust)</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                All processing happens locally in your browser. Zero data leaves your device. No server uploads, no cloud processing, no tracking — ever.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* SECTION D: Unmatched Features                                           */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      <section className="py-14 sm:py-16 px-4 sm:px-6 bg-background">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <h3 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight mb-2">
              Unmatched Features
            </h3>
            <p className="text-sm text-muted-foreground">Built for professionals who demand reliability and speed.</p>
          </div>

          <div className="space-y-8">
            {/* Enterprise Bulk Scanner */}
            <div className="p-6 rounded-xl border border-border bg-card">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-9 w-9 rounded-lg bg-emerald-100 dark:bg-emerald-950/40 flex items-center justify-center shrink-0">
                  <Layers className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <h4 className="text-base font-bold text-foreground">Enterprise Bulk Scanner</h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  'Concurrent Processing with Multi-Worker Pool',
                  'Zero-Copy Memory with Transferable Arrays',
                  'Visual Progress Grid with Live Thumbnails',
                  'One-Click Export to CSV and JSON',
                ].map((feature) => (
                  <div key={feature} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span className="text-xs text-muted-foreground leading-relaxed">{feature}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Multi-Code Camera Scanning */}
            <div className="p-6 rounded-xl border border-border bg-card">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-9 w-9 rounded-lg bg-sky-100 dark:bg-sky-950/40 flex items-center justify-center shrink-0">
                  <Camera className="h-4.5 w-4.5 text-sky-600 dark:text-sky-400" />
                </div>
                <h4 className="text-base font-bold text-foreground">Multi-Code Camera Scanning</h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  'Multi-ROI Decoder — scan multiple codes in one frame',
                  'Live Bounding Boxes with Green Rectangles',
                ].map((feature) => (
                  <div key={feature} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span className="text-xs text-muted-foreground leading-relaxed">{feature}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Universal Format Support */}
            <div className="p-6 rounded-xl border border-border bg-card">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-9 w-9 rounded-lg bg-amber-100 dark:bg-amber-950/40 flex items-center justify-center shrink-0">
                  <QrCode className="h-4.5 w-4.5 text-amber-600 dark:text-amber-400" />
                </div>
                <h4 className="text-base font-bold text-foreground">Universal Format Support</h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-semibold text-foreground mb-2">2D Codes</p>
                  <div className="flex flex-wrap gap-1.5">
                    {['QR Code', 'Micro QR', 'Data Matrix', 'Aztec', 'PDF417'].map((f) => (
                      <Badge key={f} variant="secondary" className="text-[10px] font-medium">{f}</Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground mb-2">1D Codes</p>
                  <div className="flex flex-wrap gap-1.5">
                    {['Code 128', 'Code 39', 'EAN-13', 'UPC-A', 'ITF', 'Codabar'].map((f) => (
                      <Badge key={f} variant="secondary" className="text-[10px] font-medium">{f}</Badge>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Extreme Distortion & Blur Tolerance */}
            <div className="p-6 rounded-xl border border-border bg-card">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-9 w-9 rounded-lg bg-rose-100 dark:bg-rose-950/40 flex items-center justify-center shrink-0">
                  <Scan className="h-4.5 w-4.5 text-rose-600 dark:text-rose-400" />
                </div>
                <h4 className="text-base font-bold text-foreground">Extreme Distortion & Blur Tolerance</h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  'Dual-Inversion Scanning — tries both light-on-dark and dark-on-light',
                  'Advanced Error Correction with optimized binarization',
                ].map((feature) => (
                  <div key={feature} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span className="text-xs text-muted-foreground leading-relaxed">{feature}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* SECTION E: Professional Camera Hardware Integration                     */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      <section className="py-14 sm:py-16 px-4 sm:px-6 bg-muted/30">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <h3 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight mb-2">
              Professional Camera Hardware Integration
            </h3>
            <p className="text-sm text-muted-foreground">Full control over your camera hardware for demanding environments.</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              { icon: Flashlight, label: 'Torch / Flashlight Toggle', desc: 'Illuminate codes in low-light environments' },
              { icon: ZoomIn, label: 'Hardware Zoom', desc: 'Pinch-to-zoom with native camera optics' },
              { icon: Scan, label: 'Smart Deduplication', desc: 'Auto-ignores duplicate scans within cooldown' },
              { icon: Camera, label: 'Hot-Plug USB Detection', desc: 'Detect USB cameras as they connect' },
              { icon: RotateCcw, label: 'Instant Permission Recovery', desc: 'Graceful handling of camera permission changes' },
            ].map((item) => (
              <div key={item.label} className="p-4 rounded-xl border border-border bg-card text-center">
                <div className="h-9 w-9 rounded-lg bg-emerald-100 dark:bg-emerald-950/40 flex items-center justify-center mx-auto mb-2.5">
                  <item.icon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                </div>
                <p className="text-xs font-bold text-foreground mb-1">{item.label}</p>
                <p className="text-[10px] text-muted-foreground leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* SECTION F: Security & Data Privacy                                       */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      <section className="py-14 sm:py-16 px-4 sm:px-6 bg-background">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <h3 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight mb-2">
              Uncompromising Security & Data Privacy
            </h3>
            <p className="text-sm text-muted-foreground">Every design decision prioritizes your data protection.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { icon: Shield, label: '100% Client-Side Processing', desc: 'All decoding happens in your browser. No images are ever uploaded to any server — period.' },
              { icon: Eye, label: 'PII Visual Masking', desc: 'Sensitive data like credit card numbers are automatically masked in the UI while preserving the original for copying.' },
              { icon: FileSpreadsheet, label: 'CSV Injection Prevention', desc: 'Export files are sanitized against formula injection attacks that could compromise spreadsheet applications.' },
              { icon: AlertTriangle, label: 'SVG & Zero-Byte Blocking', desc: 'Dangerous file types (SVG for XSS, zero-byte files for DoS) are blocked before processing begins.' },
            ].map((item) => (
              <div key={item.label} className="flex items-start gap-3 p-4 rounded-xl border border-border bg-card">
                <div className="h-9 w-9 rounded-lg bg-emerald-100 dark:bg-emerald-950/40 flex items-center justify-center shrink-0">
                  <item.icon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <p className="text-xs font-bold text-foreground mb-1">{item.label}</p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* SECTION G: Who Is This Built For?                                       */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      <section className="py-14 sm:py-16 px-4 sm:px-6 bg-muted/30">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <h3 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight mb-2">
              Who Is This Built For?
            </h3>
            <p className="text-sm text-muted-foreground">From enterprise workflows to everyday convenience.</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              { icon: '📦', label: 'Logistics & Warehousing', desc: 'Batch-scan inventory codes at receiving docks' },
              { icon: '🏥', label: 'Healthcare & Pharma', desc: 'Trace medication serials without exposing PHI' },
              { icon: '🎟️', label: 'Event Management', desc: 'Validate hundreds of tickets per minute' },
              { icon: '🛒', label: 'Retail & E-Commerce', desc: 'Look up product barcodes instantly in-store' },
              { icon: '👤', label: 'Everyday Users', desc: 'Scan any QR code safely, no app install needed' },
            ].map((item) => (
              <div key={item.label} className="p-4 rounded-xl border border-border bg-card text-center">
                <span className="text-2xl mb-2.5 block">{item.icon}</span>
                <p className="text-xs font-bold text-foreground mb-1">{item.label}</p>
                <p className="text-[10px] text-muted-foreground leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* SECTION H: FAQ                                                          */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      <section className="py-14 sm:py-16 px-4 sm:px-6 bg-background">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-10">
            <h3 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight mb-2">
              Frequently Asked Questions
            </h3>
            <p className="text-sm text-muted-foreground">Quick answers to common questions about QRForge PRO Scanner.</p>
          </div>

          <div className="rounded-xl border border-border bg-card overflow-hidden divide-y divide-border">
            {[
              {
                q: 'Can I scan multiple QR codes at once?',
                a: 'Yes! QRForge PRO offers two ways to scan multiple codes. The Bulk Scanner lets you upload and process dozens of images simultaneously with a visual progress grid. The Camera Scanner can detect multiple QR codes in a single video frame, displaying live bounding boxes around each detected code.',
              },
              {
                q: 'Is my data safe when scanning QR codes online?',
                a: 'Absolutely. QRForge PRO is 100% browser-based with zero-trust architecture. Your images and scanned data never leave your device — all decoding happens locally in your browser. There are no server uploads, no cloud processing, and no tracking. Your sensitive QR codes (boarding passes, payment links, personal contacts) stay completely private.',
              },
              {
                q: 'What barcode formats are supported?',
                a: 'QRForge PRO supports 13+ barcode formats including 2D codes (QR Code, Micro QR, Data Matrix, Aztec, PDF417) and 1D codes (Code 128, Code 39, Code 93, EAN-13, EAN-8, UPC-A, UPC-E, ITF, Codabar). This covers virtually every barcode format used in logistics, retail, healthcare, and everyday life.',
              },
              {
                q: 'Why does this scanner work when others fail on blurry images?',
                a: 'QRForge PRO uses a dual-inversion scanning approach that tries both light-on-dark and dark-on-light patterns, combined with advanced error correction and optimized image binarization. This allows it to decode QR codes and barcodes from blurry, distorted, or poorly lit images where other scanners give up.',
              },
              {
                q: 'Can I export scanned barcodes to Excel?',
                a: 'Yes! QRForge PRO provides one-click export to both CSV and JSON formats. The CSV export includes UTF-8 BOM encoding for correct rendering in Excel and Google Sheets, and all cells are sanitized against CSV injection attacks for your safety.',
              },
            ].map((faq, index) => (
              <div key={index}>
                <button
                  onClick={() => setFaqOpen(faqOpen === String(index) ? undefined : String(index))}
                  className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left hover:bg-muted/30 transition-colors"
                  aria-expanded={faqOpen === String(index)}
                >
                  <span className="text-sm font-semibold text-foreground">{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200 ${
                      faqOpen === String(index) ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence>
                  {faqOpen === String(index) && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-4">
                        <p className="text-xs text-muted-foreground leading-relaxed">{faq.a}</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* SECTION I: Footer CTA                                                    */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      <section className="py-10 sm:py-12 px-4 sm:px-6 bg-muted/30 border-t border-border/40">
        <div className="max-w-3xl mx-auto text-center">
          <p className="text-xs text-muted-foreground leading-relaxed">
            QRForge PRO Scanner — Free, private, and powerful. No sign-up required. No data collected.
            <br className="hidden sm:block" />
            Scan QR codes, barcodes, and more — all processing happens in your browser.
          </p>
        </div>
      </section>
    </main>
  );
}
