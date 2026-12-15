/**
 * QREndless — Image Loader (Worker-Safe)
 * ─────────────────────────────────────────
 * Loads image files into ImageData and converts ImageData back to Blob.
 * Supports standard formats + HEIC/HEIF via heic2any conversion.
 *
 * WORKER SAFETY:
 *   - Detects Web Worker context (typeof document === 'undefined')
 *   - Uses createImageBitmap + OffscreenCanvas in workers
 *   - Uses Image + HTMLCanvasElement on main thread (better compat)
 *   - imageDataToBlob() uses OffscreenCanvas in all contexts
 */

/**
 * Check if we're running in a Web Worker (no DOM access)
 */
function isWorkerContext(): boolean {
  return typeof document === 'undefined';
}

export class ImageLoader {
  /**
   * Load image from File/Blob into ImageData
   * Works in both main thread and Web Worker
   */
  static async loadFromFile(file: File): Promise<ImageData> {
    // Validate file
    if (!file.type.startsWith('image/')) {
      throw new Error('File is not an image');
    }

    if (file.size > 50 * 1024 * 1024) { // 50MB
      throw new Error('File too large (max 50MB)');
    }

    // Handle HEIC — only works on main thread
    if (file.type === 'image/heic' || file.type === 'image/heif') {
      if (isWorkerContext()) {
        throw new Error('HEIC files must be converted before sending to worker. Please convert to PNG/JPG first.');
      }
      return this.loadHEIC(file);
    }

    // Choose worker-safe or DOM path
    if (isWorkerContext()) {
      return this.loadInWorker(file);
    }
    return this.loadStandard(file);
  }

  /**
   * Worker-safe image loading using createImageBitmap + OffscreenCanvas
   * No DOM APIs (Image, document, URL.createObjectURL) needed
   */
  private static async loadInWorker(file: File | Blob): Promise<ImageData> {
    // createImageBitmap works in Web Workers!
    const bitmap = await createImageBitmap(file);

    // OffscreenCanvas works in Web Workers!
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    if (!ctx) {
      bitmap.close();
      throw new Error('Cannot get 2D context from OffscreenCanvas');
    }

    ctx.drawImage(bitmap, 0, 0);

    const imageData = ctx.getImageData(0, 0, bitmap.width, bitmap.height);

    // Clean up the bitmap
    bitmap.close();

    return imageData;
  }

  /**
   * Main-thread image loading using standard DOM APIs
   * Better browser compatibility for non-worker contexts
   */
  private static async loadStandard(file: File): Promise<ImageData> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(url);

        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;

        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          reject(new Error('Canvas context not available'));
          return;
        }

        ctx.drawImage(img, 0, 0);

        try {
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          resolve(imageData);
        } catch {
          reject(new Error('Failed to extract image data'));
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Failed to load image'));
      };

      img.src = url;
    });
  }

  private static async loadHEIC(file: File): Promise<ImageData> {
    try {
      // @ts-ignore - dynamic import
      const heic2any = await import('heic2any');
      const convertedBlob = await heic2any.default({
        blob: file,
        toType: 'image/png',
      }) as Blob;

      const convertedFile = new File([convertedBlob], 'converted.png', { type: 'image/png' });
      return this.loadStandard(convertedFile);
    } catch {
      throw new Error('HEIC decoding failed. Please convert to PNG/JPG first.');
    }
  }

  /**
   * Convert ImageData to Blob
   * WORKER-SAFE: Uses OffscreenCanvas in all contexts
   * (OffscreenCanvas works in both main thread and workers)
   */
  static async imageDataToBlob(
    imageData: ImageData,
    type: string = 'image/png',
    quality: number = 0.95
  ): Promise<Blob> {
    // OffscreenCanvas works in BOTH main thread and Web Workers
    const canvas = new OffscreenCanvas(imageData.width, imageData.height);
    const ctx = canvas.getContext('2d');

    if (!ctx) throw new Error('Cannot get 2D context from OffscreenCanvas');

    ctx.putImageData(imageData, 0, 0);

    // OffscreenCanvas.convertToBlob() is the worker-safe equivalent of canvas.toBlob()
    return await canvas.convertToBlob({ type, quality });
  }
}
