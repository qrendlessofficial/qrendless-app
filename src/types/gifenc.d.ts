/**
 * Type declarations for gifenc@1.0.3 (ships no .d.ts).
 * Only the surface used by the site is declared. See
 * https://github.com/mattdesl/gifenc for the full API.
 */

declare module 'gifenc' {
  export type GifPalette = number[][];

  export interface QuantizeOptions {
    /** Palette format: 'rgb565' (default), 'rgb444', or 'rgba4444' (alpha-aware). */
    format?: 'rgb565' | 'rgb444' | 'rgba4444';
    /** Snap alpha to 0/255 so a single fully transparent palette entry exists. */
    oneBitAlpha?: boolean | number;
    /** Zero out alpha below the threshold (default true when format is rgba4444). */
    clearAlpha?: boolean;
    clearAlphaThreshold?: number;
    clearAlphaColor?: number;
  }

  export interface WriteFrameOptions {
    palette?: GifPalette;
    /** Frame delay in milliseconds. */
    delay?: number;
    transparent?: boolean;
    transparentIndex?: number;
    /** 0 = none, 1 = leave, 2 = restore to background (needed for alpha). */
    dispose?: number;
    /** 0 = loop forever; set on the first frame for animated GIFs. */
    repeat?: number;
    first?: boolean;
  }

  export interface GIFEncoderInstance {
    writeFrame(
      index: Uint8Array,
      width: number,
      height: number,
      options?: WriteFrameOptions,
    ): void;
    finish(): void;
    bytes(): Uint8Array;
    bytesView(): Uint8Array;
    reset(): void;
  }

  export function GIFEncoder(options?: { auto?: boolean; initialCapacity?: number }): GIFEncoderInstance;

  export function quantize(
    data: Uint8Array | Uint8ClampedArray,
    maxColors: number,
    options?: QuantizeOptions,
  ): GifPalette;

  export function applyPalette(
    data: Uint8Array | Uint8ClampedArray,
    palette: GifPalette,
    format?: 'rgb565' | 'rgb444' | 'rgba4444',
  ): Uint8Array;
}
