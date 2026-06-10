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
import { scannerPool } from '@/lib/worker-pool';
import BulkScanner from '@/components/qr/BulkScanner';
import {
  Camera, Upload, X, Copy, ExternalLink, Check, SwitchCamera,
  Wifi, Mail, Phone, MapPin, User, MessageSquare, Link2, FileText,
  Trash2, History, ChevronDown, Zap, Shield, Scan, ImageIcon,
  Share2, AlertTriangle, RotateCcw, QrCode, XCircle,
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

// ─── Image Downscale Utility ────────────────────────────────────────────────

function downscaleImage(
  img: HTMLImageElement,
  maxDim: number
): { canvas: HTMLCanvasElement; width: number; height: number } {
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

  // Start camera when facing changes
  useEffect(() => {
    const raf = requestAnimationFrame(() => startCamera());
    return () => {
      cancelAnimationFrame(raf);
      stopCameraResources();
      useScannerStore.getState().setCameraActive(false);
    };
  }, [startCamera, stopCameraResources]);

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

        scannerPool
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
  }, [cameraFacing, stopCameraResources]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-black">
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className="absolute inset-0 w-full h-full object-cover"
      />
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
          {/* Scan line — ref-based DOM update for performance */}
          {status === 'scanning' && (
            <div
              ref={scanLineRef}
              className="absolute left-2 right-2 h-0.5 z-10"
              style={{ top: '0%' }}
            >
              <div className="w-full h-full bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_20px_4px_rgba(52,211,153,0.4)]" />
            </div>
          )}
          {/* Corner brackets */}
          <div className="absolute top-0 left-0 w-8 h-8 border-t-[3px] border-l-[3px] border-emerald-400 rounded-tl-lg" />
          <div className="absolute top-0 right-0 w-8 h-8 border-t-[3px] border-r-[3px] border-emerald-400 rounded-tr-lg" />
          <div className="absolute bottom-0 left-0 w-8 h-8 border-b-[3px] border-l-[3px] border-emerald-400 rounded-bl-lg" />
          <div className="absolute bottom-0 right-0 w-8 h-8 border-b-[3px] border-r-[3px] border-emerald-400 rounded-br-lg" />
        </div>

        {/* Status indicator — top left */}
        <div className="absolute top-3 left-3 z-20">
          <div className="flex items-center gap-1.5 bg-black/70 backdrop-blur-md rounded-full px-3 py-1.5">
            <div className={`h-2 w-2 rounded-full ${status === 'scanning' ? 'bg-emerald-400 animate-pulse' : 'bg-yellow-400'}`} />
            <span className="text-[11px] text-white font-medium">
              {status === 'scanning' ? 'Scanning...' : 'Ready'}
            </span>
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

      {/* Camera error overlay */}
      {cameraError && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center bg-black/95 p-8 text-center z-30"
          role="alert"
          aria-live="assertive"
        >
          <div className="h-14 w-14 rounded-full bg-red-500/20 flex items-center justify-center mb-4">
            <AlertTriangle className="h-7 w-7 text-red-400" />
          </div>
          <p className="text-white text-sm font-bold mb-2">Camera Unavailable</p>
          <p className="text-white/60 text-xs max-w-xs mb-5 leading-relaxed">{cameraError}</p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={startCamera}
              className="gap-2 text-white border-white/20 hover:bg-white/10"
              aria-label="Retry camera"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Retry
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => useScannerStore.getState().setMethod('upload')}
              className="gap-2 text-emerald-400 border-emerald-400/30 hover:bg-emerald-400/10"
              aria-label="Switch to image upload"
            >
              <ImageIcon className="h-3.5 w-3.5" /> Upload Instead
            </Button>
          </div>
        </div>
      )}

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
    </div>
  );
}

// ─── Upload Scanner ────────────────────────────────────────────────────────

function UploadScanner() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  // Individual store selectors for the render path
  const addDecodedResults = useScannerStore((s) => s.addDecodedResults);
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

      // Downscale if image is too large (prevents OOM)
      const { canvas, width, height } = downscaleImage(img, MAX_IMAGE_DIMENSION);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        throw new Error('Canvas not available. Your browser may not support this feature.');
      }

      const imageData = ctx.getImageData(0, 0, width, height);

      // Scan via worker pool — async, non-blocking, multi-format
      const results = await scannerPool.scan(imageData, width, height, true);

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

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-4">
      {/* Upload zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !processing && fileInputRef.current?.click()}
        className={`
          relative w-full flex-1 min-h-0 flex flex-col items-center justify-center gap-4
          rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-200
          ${processing ? 'pointer-events-none cursor-wait' : ''}
          ${dragActive
            ? 'border-emerald-400 bg-emerald-50/80 dark:bg-emerald-950/20 scale-[1.005]'
            : 'border-border/50 hover:border-emerald-400/40 bg-muted/10 hover:bg-muted/20'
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
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center gap-4"
          >
            <div className="h-14 w-14 rounded-2xl border-[3px] border-muted-foreground/20 border-t-emerald-500 animate-spin" />
            <p className="text-sm font-semibold text-muted-foreground">Scanning image...</p>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="flex flex-col items-center gap-3 px-6 text-center"
          >
            <div className={`h-16 w-16 rounded-2xl flex items-center justify-center transition-all duration-200 ${dragActive ? 'bg-emerald-100 dark:bg-emerald-950/40 scale-110' : 'bg-muted/60'}`}>
              <Upload className={`h-8 w-8 transition-colors ${dragActive ? 'text-emerald-500' : 'text-muted-foreground'}`} />
            </div>
            <div>
              <p className="text-sm font-bold text-foreground mb-0.5">
                {dragActive ? 'Drop Your Image Here' : 'Upload QR Code Image'}
              </p>
              <p className="text-xs text-muted-foreground">
                Drag & drop or click to browse
              </p>
              <p className="text-[10px] text-muted-foreground/60 mt-1">
                PNG, JPG, WebP, GIF, BMP · Max {Math.round(MAX_FILE_SIZE / 1024 / 1024)}MB
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="gap-2 mt-1"
              disabled={processing}
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
            >
              <ImageLucide className="h-4 w-4" />
              Choose Image
            </Button>
          </motion.div>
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

      {/* Error message */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 8, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -8, height: 0 }}
            className="w-full mt-3 overflow-hidden"
          >
            <div
              role="alert"
              aria-live="assertive"
              className="p-3 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/30 flex items-start gap-2.5"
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

// ─── Main Scanner App ──────────────────────────────────────────────────────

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

  // Terminate worker pool when scanner app unmounts
  useEffect(() => {
    return () => {
      scannerPool.terminate();
    };
  }, []);

  const handleScanAgain = useCallback(() => {
    setCurrentResult(null);
    setError(null);
    setStatus('idle');
  }, [setCurrentResult, setError, setStatus]);

  return (
    <main itemScope itemType="https://schema.org/WebApplication" className="flex-1 flex flex-col min-h-0 relative overflow-hidden">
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

      {/* Top bar: method toggle + badges */}
      {!currentResult && (
        <div className="shrink-0 px-3 sm:px-4 pt-2 sm:pt-3 pb-1 sm:pb-2">
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Method toggle: Upload | Camera | Bulk */}
            <div className="flex items-center gap-0.5 p-0.5 rounded-xl bg-muted/50 border border-border/30">
              <button
                onClick={() => { setMethod('upload'); setError(null); setStatus('idle'); }}
                className={`flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-[10px] sm:text-[11px] font-semibold transition-all ${
                  method === 'upload'
                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                aria-label="Upload image method"
              >
                <Upload className="h-3.5 w-3.5" />
                Upload
              </button>
              <button
                onClick={() => { setMethod('camera'); setError(null); setStatus('idle'); }}
                className={`flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-[10px] sm:text-[11px] font-semibold transition-all ${
                  method === 'camera'
                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                aria-label="Camera scan method"
              >
                <Camera className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                Camera
              </button>
              <button
                onClick={() => { setMethod('bulk'); setError(null); setStatus('idle'); }}
                className={`flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-[10px] sm:text-[11px] font-semibold transition-all ${
                  method === 'bulk'
                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                aria-label="Bulk scan method"
              >
                <Layers className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                Bulk
              </button>
            </div>

            {/* Badges — hidden on small screens to save space */}
            <div className="hidden sm:flex items-center gap-1.5 flex-1 justify-end">
              <Badge variant="secondary" className="text-[9px] gap-0.5 px-1.5">
                <Zap className="h-2.5 w-2.5 text-amber-500" /> Fast
              </Badge>
              <Badge variant="secondary" className="text-[9px] gap-0.5 px-1.5">
                <Shield className="h-2.5 w-2.5 text-emerald-500" /> Secure
              </Badge>
              {scanCount > 0 && (
                <Badge variant="secondary" className="text-[9px] gap-0.5 px-1.5 tabular-nums">
                  <QrCode className="h-2.5 w-2.5" /> {scanCount}
                </Badge>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 min-h-0 px-4 overflow-hidden">
        {currentResult ? (
          <div className="h-full flex items-start justify-center pt-4 overflow-y-auto">
            <ScanResultPanel result={currentResult} onScanAgain={handleScanAgain} />
          </div>
        ) : method === 'camera' ? (
          <div className="h-full rounded-2xl overflow-hidden">
            <CameraScanner />
          </div>
        ) : method === 'bulk' ? (
          <div className="h-full overflow-y-auto py-2">
            <BulkScanner />
          </div>
        ) : (
          <UploadScanner />
        )}
      </div>

      {/* Bottom section: supported types + history + privacy badge */}
      {!currentResult && method !== 'bulk' && (
        <div className="shrink-0 px-4 pb-3 pt-2 space-y-2">
          {/* Supported types — inline compact */}
          <div className="flex items-center justify-center gap-3 flex-wrap">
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
              <div key={t.label} className="flex items-center gap-1">
                <t.icon className={`h-3 w-3 ${t.color}`} />
                <span className="text-[9px] text-muted-foreground">{t.label}</span>
              </div>
            ))}
          </div>

          {/* History */}
          <ScanHistoryPanel />

          {/* Privacy Shield Badge — 100% browser-based */}
          <div className="flex items-center justify-center gap-1.5 text-muted-foreground/40">
            <Shield className="h-2.5 w-2.5" />
            <p className="text-[8px]">100% Browser-Based · Zero Server Processing · Zero Tracking</p>
          </div>
        </div>
      )}
    </main>
  );
}
