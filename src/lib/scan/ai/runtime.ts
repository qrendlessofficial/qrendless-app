/**
 * Document Scanner — AI runtime (ONNX Runtime Web).
 *
 * Lazy-loads onnxruntime-web (MIT, already installed) and provides a shared
 * inference session factory. Sessions are cached so the model is loaded once.
 *
 * Execution providers: tries WebGPU first (fast), falls back to WASM
 * (universal). The WASM binaries are loaded from jsdelivr CDN for the test
 * build; for production they should be copied to /public/wasm/ for offline
 * use (same pattern as the pdf.js worker).
 *
 * Model files are fetched from HuggingFace on first use and cached by the
 * browser's HTTP cache. For production, host the model on Cloudflare R2
 * (zero egress, 10 GB free) and update the MODEL_URL below.
 *
 * License: onnxruntime-web = MIT. Models = Apache-2.0 (see per-model docs).
 *
 * Safety: self-contained new file. Does not modify any existing lib.
 */

import type * as OrtType from 'onnxruntime-web';

export type Ort = typeof OrtType;

/** Model URLs — Apache-2.0 licensed, fetched from HuggingFace. */
export const MODEL_URLS = {
  // MODNet — foreground/background matting. Apache-2.0. 25.8 MB.
  modnet: 'https://huggingface.co/Xenova/modnet/resolve/main/onnx/model.onnx',
  // IS-Net general-use — salient object segmentation. Apache-2.0. 176 MB.
  isnet: 'https://huggingface.co/onnx-community/ISNet-ONNX/resolve/main/onnx/model.onnx',
} as const;

export type ModelKey = keyof typeof MODEL_URLS;

/** WASM binary paths — served from jsdelivr CDN (onnxruntime-web dist). */
const WASM_CDN = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';

let ortModule: Ort | null = null;
let ortLoadPromise: Promise<Ort> | null = null;

const sessionCache = new Map<string, OrtType.InferenceSession>();
const sessionPromises = new Map<string, Promise<OrtType.InferenceSession>>();

/** Get the ORT module (lazy-loaded). Configures WASM paths + threading. */
export async function getOrt(): Promise<Ort> {
  if (ortModule) return ortModule;
  if (ortLoadPromise) return ortLoadPromise;

  ortLoadPromise = (async () => {
    const ort = await import('onnxruntime-web');
    if (ort.env && ort.env.wasm) {
      ort.env.wasm.wasmPaths = WASM_CDN;
      ort.env.wasm.proxy = false;
    }
    ortModule = ort;
    return ort;
  })();
  return ortLoadPromise;
}

/** Detect whether WebGPU is available. */
export function hasWebGPU(): boolean {
  if (typeof navigator === 'undefined') return false;
  return 'gpu' in navigator;
}

/** Create (or return cached) an inference session. WebGPU → WASM fallback. */
export async function getSession(
  modelKey: ModelKey,
  onUpdate?: (status: string) => void,
): Promise<OrtType.InferenceSession> {
  const cached = sessionCache.get(modelKey);
  if (cached) return cached;
  const inflight = sessionPromises.get(modelKey);
  if (inflight) return inflight;

  const promise = (async () => {
    onUpdate?.('Loading AI runtime…');
    const ort = await getOrt();
    const url = MODEL_URLS[modelKey];
    const providers: string[] = hasWebGPU() ? ['webgpu', 'wasm'] : ['wasm'];
    onUpdate?.(`Downloading model (${modelKey})…`);
    const session = await ort.InferenceSession.create(url, {
      executionProviders: providers,
      graphOptimizationLevel: 'all',
      executionMode: 'sequential',
    });
    sessionCache.set(modelKey, session);
    onUpdate?.('Model ready.');
    return session;
  })();

  sessionPromises.set(modelKey, promise);
  return promise;
}

/** Check if a model session is already loaded. */
export function isModelLoaded(modelKey: ModelKey): boolean {
  return sessionCache.has(modelKey);
}

/** Clear all cached sessions. */
export function clearSessions() {
  sessionCache.clear();
  sessionPromises.clear();
}
