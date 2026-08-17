/**
 * QREndless — QR Logo Remover Core Types
 * ─────────────────────────────────────────
 * Shared type definitions for the modular QR Logo Remover engine.
 */

export interface ProcessingResult {
  success: boolean;
  outputImageData?: ImageData;
  outputBlob?: Blob;
  logosRemoved: number;
  logoPositions: LogoPosition[];
  originalPayload?: string;
  decodedPayload?: string;
  payloadMatch: boolean;
  processingTimeMs: number;
  steps: ProcessingStep[];
  error?: string;
}

export interface ProcessingStep {
  step: number;
  name: string;
  status: 'pending' | 'running' | 'success' | 'failed';
  message: string;
  timeMs?: number;
}

export interface LogoRegion {
  id: number;
  pixels: Pixel[];
  bounds: BoundingBox;
  centerX: number;
  centerY: number;
  position: LogoPosition;
  pixelCount: number;
}

export interface Pixel {
  x: number;
  y: number;
}

export interface BoundingBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
}

export type LogoPosition =
  | 'center'
  | 'top-left-corner'
  | 'top-right-corner'
  | 'bottom-left-corner'
  | 'bottom-right-corner'
  | 'top-edge'
  | 'bottom-edge'
  | 'left-edge'
  | 'right-edge';

export interface QRDecodedData {
  text: string;
  version: number;
  ecLevel: 'L' | 'M' | 'Q' | 'H';
  moduleSize: number;
  moduleCount: number;
  location: {
    topLeft: Pixel;
    topRight: Pixel;
    bottomLeft: Pixel;
    bottomRight: Pixel;
  };
}

export interface ModuleInfo {
  index: number;
  gridX: number;
  gridY: number;
  pixelX: number;
  pixelY: number;
  pixelWidth: number;
  pixelHeight: number;
  value: 0 | 1;
  type: 'data' | 'finder' | 'timing' | 'alignment' | 'format' | 'version' | 'separator';
}

export interface PatternTemplate {
  black: Uint8ClampedArray;
  white: Uint8ClampedArray;
  moduleWidth: number;
  moduleHeight: number;
  sampleCount: number;
  confidence: number;
}

export interface ProgressCallback {
  (step: ProcessingStep): void;
}

export interface VerificationResult {
  success: boolean;
  scanned: boolean;
  payloadMatched: boolean;
  decodedPayload?: string;
  originalPayload: string;
  reason?: string;
}
