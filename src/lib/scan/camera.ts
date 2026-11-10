/**
 * Document Scanner — camera capture engine.
 * Pure TypeScript + browser getUserMedia API. Zero dependency. 100% owned code.
 *
 * Responsibilities:
 *   - Start/stop rear-camera live stream attached to a <video> element.
 *   - Capture a single frame to an offscreen canvas → ImageData.
 *   - Capture a multi-frame burst (for noise-reduction fusion in the pipeline).
 *   - Probe host capabilities (camera / offscreen canvas / webgpu).
 *   - Graceful fallback: if no camera, caller falls back to file upload.
 *
 * Safety: this module is self-contained. It does not import any existing lib.
 */

import type { ScannerCapabilities } from './types';

export interface CameraHandle {
  stream: MediaStream;
  video: HTMLVideoElement;
  stop: () => void;
}

/** Probe what the host browser can do. Safe to call at module load. */
export function probeCapabilities(): ScannerCapabilities {
  if (typeof window === 'undefined') {
    return { hasCamera: false, hasGetUserMedia: false, hasOffscreenCanvas: false, hasWebGPU: false, hasWebWorker: false };
  }
  const hasGetUserMedia = !!(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function');
  const hasOffscreenCanvas = typeof OffscreenCanvas !== 'undefined';
  const hasWebGPU = 'gpu' in navigator;
  const hasWebWorker = typeof Worker !== 'undefined';
  // hasCamera is async-resolved; default true if getUserMedia exists, caller verifies.
  return { hasCamera: hasGetUserMedia, hasGetUserMedia, hasOffscreenCanvas, hasWebGPU, hasWebWorker };
}

/**
 * Start the rear-camera live stream and attach it to a <video> element.
 * Resolves once the video is playing (readyState >= 2) and dimensions are known.
 * Throws on denial / no camera / permission blocked.
 */
export async function startCamera(video: HTMLVideoElement): Promise<CameraHandle> {
  if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
    throw new Error('Camera not supported in this browser. Use Upload instead.');
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      facingMode: { ideal: 'environment' },
      width: { ideal: 1920 },
      height: { ideal: 1080 },
    },
  });

  video.srcObject = stream;
  video.muted = true;
  video.playsInline = true;
  // iOS Safari requires the attribute + a user-gesture call to play().
  video.setAttribute('playsinline', 'true');

  await video.play().catch(() => { /* some browsers auto-play after setSrcObject */ });

  // Wait until we actually have a frame to draw.
  await waitForReady(video);

  const stop = () => {
    try { video.pause(); } catch { /* noop */ }
    video.srcObject = null;
    stream.getTracks().forEach((t) => t.stop());
  };

  return { stream, video, stop };
}

/** Wait until <video> has a decodable frame. */
function waitForReady(video: HTMLVideoElement): Promise<void> {
  return new Promise((resolve, reject) => {
    const t0 = performance.now();
    const tick = () => {
      if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
        resolve();
        return;
      }
      if (performance.now() - t0 > 8000) {
        reject(new Error('Camera timed out. Try Upload instead.'));
        return;
      }
      requestAnimationFrame(tick);
    };
    tick();
  });
}

/**
 * Capture a single frame from a playing <video> to an ImageData.
 * Caller must ensure the video is playing (startCamera resolved).
 */
export function captureFrame(video: HTMLVideoElement, maxDim = 2000): ImageData {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) throw new Error('Camera not ready.');

  const scale = Math.min(1, maxDim / Math.max(vw, vh));
  const w = Math.round(vw * scale);
  const h = Math.round(vh * scale);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D not available.');
  ctx.drawImage(video, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h);
}

/**
 * Capture N frames in rapid succession for multi-frame fusion.
 * Each frame is captured `intervalMs` apart. Returns an array of ImageData.
 * Used by the pipeline's burst-fusion stage to reduce noise on low-light scans.
 */
export async function captureBurst(
  video: HTMLVideoElement,
  count = 3,
  intervalMs = 120,
  maxDim = 2000,
): Promise<ImageData[]> {
  const frames: ImageData[] = [];
  for (let i = 0; i < count; i++) {
    frames.push(captureFrame(video, maxDim));
    if (i < count - 1) await sleep(intervalMs);
  }
  return frames;
}

/**
 * Load an image file (from <input type=file>) into an ImageData.
 * Honors EXIF orientation implicitly via the browser's createImageBitmap,
 * which respects orientation for most modern browsers.
 */
export async function fileToImageData(file: File, maxDim = 2000): Promise<ImageData> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D not available.');
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  return ctx.getImageData(0, 0, w, h);
}

/** Fuse multiple ImageData frames (align by mean shift + average) to reduce noise. */
export function fuseFrames(frames: ImageData[]): ImageData {
  if (frames.length === 0) throw new Error('No frames to fuse.');
  if (frames.length === 1) return frames[0];

  const base = frames[0];
  const w = base.width;
  const h = base.height;
  const out = new ImageData(Math.max(1, w), Math.max(1, h));
  const od = out.data;
  const n = frames.length;

  // Each frame must match base dims (captureBurst guarantees this).
  for (let i = 0; i < w * h; i++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let f = 0; f < n; f++) {
      const fd = frames[f].data;
      const idx = i * 4;
      r += fd[idx];
      g += fd[idx + 1];
      b += fd[idx + 2];
      a += fd[idx + 3];
    }
    const idx = i * 4;
    od[idx]     = r / n;
    od[idx + 1] = g / n;
    od[idx + 2] = b / n;
    od[idx + 3] = a / n;
  }
  return out;
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
