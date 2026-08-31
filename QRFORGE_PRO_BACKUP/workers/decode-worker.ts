/**
 * QRForge PRO — Decode Worker
 *
 * Moves jsQR decoding off the main thread so the UI stays responsive
 * during QR code scanning. The worker receives raw ImageData (pixels),
 * runs jsQR synchronously (which is CPU-intensive), and posts the
 * decoded result back.
 *
 * This is the primary fix for BUG 2 (slow upload): jsQR can take
 * 50-200ms to scan a QR image, which would block the main thread
 * and prevent the instant preview from painting.
 */

// We need to import jsQR inside the Worker.
// Since this is a module Worker (type: 'module'), we can use dynamic import.
let jsQR: typeof import('jsqr').default | null = null;

async function loadJsQR() {
  if (!jsQR) {
    const mod = await import('jsqr');
    jsQR = mod.default;
  }
  return jsQR!;
}

export interface DecodeWorkerInput {
  type: 'decode';
  id: string;
  imageData: ImageData;
}

export interface DecodeWorkerResult {
  type: 'result';
  id: string;
  content: string | null;
  moduleCount: number;
}

export interface DecodeWorkerError {
  type: 'error';
  id: string;
  message: string;
}

const ctx = self as unknown as Worker;

ctx.onmessage = async (e: MessageEvent<DecodeWorkerInput>) => {
  const msg = e.data;
  if (!msg || msg.type !== 'decode' || !msg.id) return;

  try {
    const jsqrFn = await loadJsQR();
    const { imageData, id } = msg;

    const code = jsqrFn(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: 'attemptBoth',
    });

    ctx.postMessage({
      type: 'result',
      id,
      content: code?.data ?? null,
      moduleCount: code?.location?.topLeftCorner ? 0 : 0, // jsQR doesn't expose moduleCount directly
    } satisfies DecodeWorkerResult);
  } catch (err) {
    ctx.postMessage({
      type: 'error',
      id: msg.id,
      message: err instanceof Error ? err.message : 'Decode worker failed',
    } satisfies DecodeWorkerError);
  }
};

export {};
