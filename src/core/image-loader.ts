/**
 * QREndless — Image Loader
 * ──────────────────────────
 * Loads image files into ImageData and converts ImageData back to Blob.
 * Supports standard formats + HEIC/HEIF via heic2any conversion.
 */

export class ImageLoader {
  /**
   * Load image from File/Blob into ImageData
   */
  static async loadFromFile(file: File): Promise<ImageData> {
    // Validate file
    if (!file.type.startsWith('image/')) {
      throw new Error('File is not an image');
    }

    if (file.size > 50 * 1024 * 1024) { // 50MB
      throw new Error('File too large (max 50MB)');
    }

    // Handle HEIC
    if (file.type === 'image/heic' || file.type === 'image/heif') {
      return this.loadHEIC(file);
    }

    // Standard image loading
    return this.loadStandard(file);
  }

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
   */
  static async imageDataToBlob(
    imageData: ImageData,
    type: string = 'image/png',
    quality: number = 0.95
  ): Promise<Blob> {
    const canvas = document.createElement('canvas');
    canvas.width = imageData.width;
    canvas.height = imageData.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context not available');

    ctx.putImageData(imageData, 0, 0);

    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to create blob'));
        },
        type,
        quality
      );
    });
  }
}
