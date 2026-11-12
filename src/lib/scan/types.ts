/**
 * Document Scanner — shared types.
 * Pure TypeScript, zero dependency, 100% owned code.
 *
 * This module is part of the /document-scanner route.
 * It does NOT touch any existing route, lib, or component.
 */

/** A 2D point in image pixel coordinates. */
export interface Point {
  x: number;
  y: number;
}

/** Four corners of a detected document, in clockwise order starting top-left. */
export interface Corners {
  tl: Point;
  tr: Point;
  br: Point;
  bl: Point;
}

/** Enhancement mode the user can pick. */
export type EnhanceMode =
  | 'auto'        // smart default — picks best of magic-color / b&w by content
  | 'magic'       // Magic Color — CLAHE local tone mapping (CamScanner-style)
  | 'bw'          // pure black & white — Sauvola adaptive threshold
  | 'grayscale'   // grayscale
  | 'original';   // no enhancement, just perspective-corrected

/** Enhancement parameters applied in the pipeline. */
export interface EnhanceOptions {
  mode: EnhanceMode;
  brightness: number;   // -100..100, 0 = neutral
  contrast: number;     // -100..100, 0 = neutral
  removeShadow: boolean;
  sharpen: number;      // 0..100, 0 = off
  autoCrop?: boolean;   // optional — crop to content bounding box after enhancement
}

/** Default enhancement options. */
export const DEFAULT_ENHANCE: EnhanceOptions = {
  mode: 'auto',
  brightness: 0,
  contrast: 0,
  removeShadow: true,
  sharpen: 15,
  autoCrop: false,
};

/** A single scanned page in a multi-page document. */
export interface ScanPage {
  /** Stable unique id for React keys + IndexedDB. */
  id: string;
  /** Original captured frame (kept for re-processing). */
  original: ImageData;
  /** Detected corners on the original frame. */
  corners: Corners;
  /** Final processed (perspective-corrected + enhanced) image as JPEG data URL. */
  processedJpeg: string;
  /** Final processed full-resolution ImageData (for PDF re-encode). */
  processedImageData: ImageData;
  /** Output page width in px (after perspective correction). */
  width: number;
  /** Output page height in px (after perspective correction). */
  height: number;
  /** Enhancement options used to produce the current processed image. */
  enhance: EnhanceOptions;
  /** Computed quality score (higher = sharper + better contrast). */
  qualityScore: number;
  /** Detected document type, for routing-aware defaults. */
  docType: DocType;
  /** Creation timestamp. */
  createdAt: number;
}

/** Document type detected by heuristic, used for routing-aware enhancement defaults. */
export type DocType = 'receipt' | 'document' | 'id' | 'whiteboard' | 'photo' | 'unknown';

/** Result of the full processing pipeline for one frame. */
export interface ProcessResult {
  corners: Corners;
  processedImageData: ImageData;
  processedJpeg: string;
  width: number;
  height: number;
  qualityScore: number;
  docType: DocType;
}

/** Pipeline processing options. */
export interface PipelineOptions {
  enhance: EnhanceOptions;
  /** Max output dimension in px (long edge). Defaults to 2000. */
  maxOutputDim?: number;
  /** Run multi-pass corner refinement. Defaults to true. */
  refineCorners?: boolean;
  /** Run quality-based best-of-N selection on enhancement. Defaults to true. */
  pickBestEnhance?: boolean;
}

/** Capability probe for the scanner host browser. */
export interface ScannerCapabilities {
  hasCamera: boolean;
  hasGetUserMedia: boolean;
  hasOffscreenCanvas: boolean;
  hasWebGPU: boolean;
  hasWebWorker: boolean;
}
