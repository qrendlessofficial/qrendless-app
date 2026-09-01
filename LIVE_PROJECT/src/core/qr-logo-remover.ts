/**
 * QREndless — QR Logo Remover (v18 — Precise Logo-Only Removal)
 * ────────────────────────────────────────────────────────────────────────
 *
 * v18 CRITICAL REWRITE:
 *
 *   PROBLEM: v17 used "decode and reconstruct" approach — it decoded the QR
 *   payload and regenerated a clean QR from scratch. This DESTROYED the original
 *   QR pattern, style, design, and colors. The output was a COMPLETELY DIFFERENT
 *   QR code (same data but different visual pattern).
 *
 *   FIX: v18 uses "precise logo-only removal" approach:
 *     1. Decode QR (jsQR + ZXing dual engine) — get payload + corner positions
 *     2. Build module grid (using bilinear mapping from jsQR corners)
 *     3. Generate reference QR (for correctBits — used by logo detector)
 *     4. Detect logo regions (UltraLogoDetector — 4-engine consensus)
 *     5. Remove ONLY logo pixels (PreciseLogoRemover — fill with bg color)
 *        - DOES NOT touch any QR pattern, style, design, or color
 *        - Only fills the detected logo bounding box with background color
 *     6. Self-scan verify (re-scan to confirm QR still works)
 *
 *   KEY PRINCIPLE:
 *     The user created the QR first, then added a logo on top.
 *     The QR pattern EXISTS under the logo — we just can't see it
 *     because the logo pixels overwrote them.
 *
 *     Our job: Remove the logo overlay pixels and fill with the
 *     QR's background color (typically white). The QR's error
 *     correction will handle the "missing" modules.
 *
 *     NO REBUILD of QR modules. Just clean removal + self-scan verify.
 *
 * PIPELINE:
 *   Step 1: Load image (or use pre-loaded ImageData)
 *   Step 2: Decode QR (dual engine: jsQR + ZXing)
 *   Step 3: Build module grid (bilinear mapping from corners)
 *   Step 4: Generate reference QR (for correctBits)
 *   Step 5: Detect logos (UltraLogoDetector — 4-engine)
 *   Step 6: Remove ONLY logo pixels (PreciseLogoRemover)
 *   Step 7: Self-scan verify (re-scan to confirm QR works)
 */

import { ImageLoader } from './image-loader';
import { QRDecoder } from './qr-decoder';
import { SelfVerifier } from './self-verifier';
import { ReferenceQR } from './reference-qr';
import { UltraLogoDetector } from './ultra-logo-detector';
import { PreciseLogoRemover } from './precise-logo-remover';
import { ModuleGridBuilder } from '../utils/module-grid';
import QRCode from 'qrcode';
import type {
  ProcessingResult,
  ProcessingStep,
  ProgressCallback,
  LogoPosition,
  QRDecodedData,
  ModuleInfo,
} from './types';

const PROCESS_TIMEOUT_MS = 10000;

function yieldToEventLoop(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 0));
}

export class QRLogoRemover {
  private steps: ProcessingStep[] = [];
  private abortSignal?: AbortSignal;

  setAbortSignal(signal: AbortSignal): void { this.abortSignal = signal; }

  private checkAborted(): void {
    if (this.abortSignal?.aborted) throw new Error('Processing cancelled by user');
  }

  async process(file: File, onProgress?: ProgressCallback): Promise<ProcessingResult> {
    const startTime = performance.now();
    this.steps = [];
    try {
      return await Promise.race([
        this.doProcess(file, onProgress, startTime),
        new Promise<ProcessingResult>((_, reject) => setTimeout(() => reject(new Error('Processing timeout')), PROCESS_TIMEOUT_MS)),
      ]);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      if (msg.includes('timeout')) return this.buildFailure(startTime, msg);
      if (msg.includes('cancelled')) return this.buildFailure(startTime, 'Processing cancelled');
      return this.buildFailure(startTime, msg);
    }
  }

  async processFromImageData(imageData: ImageData, onProgress?: ProgressCallback): Promise<ProcessingResult> {
    const startTime = performance.now();
    this.steps = [];
    try {
      return await Promise.race([
        this.doProcessFromImageData(imageData, onProgress, startTime),
        new Promise<ProcessingResult>((_, reject) => setTimeout(() => reject(new Error('Processing timeout')), PROCESS_TIMEOUT_MS)),
      ]);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      if (msg.includes('timeout')) return this.buildFailure(startTime, msg);
      if (msg.includes('cancelled')) return this.buildFailure(startTime, 'Processing cancelled');
      return this.buildFailure(startTime, msg);
    }
  }

  private async doProcess(file: File, onProgress: ProgressCallback | undefined, startTime: number): Promise<ProcessingResult> {
    this.checkAborted();
    this.updateStep(1, 'Loading image', 'running', onProgress);
    const imageData = await ImageLoader.loadFromFile(file);
    this.updateStep(1, 'Loading image', 'success', onProgress, `${imageData.width}x${imageData.height} loaded`);
    return this.runPipeline(imageData, onProgress, startTime);
  }

  private async doProcessFromImageData(imageData: ImageData, onProgress: ProgressCallback | undefined, startTime: number): Promise<ProcessingResult> {
    this.updateStep(1, 'Loading image', 'success', onProgress, `${imageData.width}x${imageData.height} (pre-loaded)`);
    return this.runPipeline(imageData, onProgress, startTime);
  }

  private async runPipeline(imageData: ImageData, onProgress: ProgressCallback | undefined, startTime: number): Promise<ProcessingResult> {
    // Clone the image data so we don't mutate the original until we're sure
    const workData = new ImageData(
      new Uint8ClampedArray(imageData.data),
      imageData.width,
      imageData.height
    );

    // STEP 2: Decode QR (dual engine: jsQR + ZXing)
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(2, 'Decoding QR (dual engine)', 'running', onProgress);

    const decoded = await QRDecoder.decode(workData);
    if (!decoded) {
      return this.buildFailure(startTime, 'QR code could not be decoded. The logo may be covering too many critical modules.');
    }

    const originalPayload = decoded.text;
    this.updateStep(2, 'Decoding QR (dual engine)', 'success', onProgress,
      `Decoded: ${originalPayload.slice(0, 60)}${originalPayload.length > 60 ? '...' : ''} (v${decoded.version}, ${decoded.moduleCount}×${decoded.moduleCount})`);

    // STEP 3: Build module grid (bilinear mapping from corners)
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(3, 'Building module grid', 'running', onProgress);

    const moduleGrid = this.buildModuleGridBilinear(decoded, workData.width, workData.height);
    if (moduleGrid.length === 0) {
      return this.buildFailure(startTime, 'Failed to build module grid from decoded QR');
    }

    // Sample module values from image
    ModuleGridBuilder.sampleValues(moduleGrid, workData);

    this.updateStep(3, 'Building module grid', 'success', onProgress,
      `${moduleGrid.length} modules mapped (${decoded.moduleCount}×${decoded.moduleCount})`);

    // STEP 4: Generate reference QR (for correctBits — used by logo detector)
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(4, 'Generating reference QR', 'running', onProgress);

    const refQR = await ReferenceQR.generate(originalPayload, Math.max(workData.width, workData.height));
    if (!refQR) {
      return this.buildFailure(startTime, 'Failed to generate reference QR for logo detection');
    }

    // Build correctBits array using reference QR
    const correctBits = this.buildCorrectBitsFromReference(refQR, moduleGrid, decoded, workData);

    this.updateStep(4, 'Generating reference QR', 'success', onProgress,
      `Reference QR: ${refQR.width}×${refQR.height}px, ${correctBits.length} modules`);

    // STEP 5: Detect logos (UltraLogoDetector — 4-engine consensus)
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(5, 'Detecting logo (4-engine)', 'running', onProgress);

    const logos = UltraLogoDetector.detect(
      workData,
      moduleGrid,
      correctBits,
      Math.max(1, Math.floor(decoded.moduleSize))
    );

    if (logos.length === 0) {
      // No logo detected — return original image unchanged
      this.updateStep(5, 'Detecting logo (4-engine)', 'success', onProgress, 'No logo detected — returning original');
      const outputBlob = await ImageLoader.imageDataToBlob(workData);
      return {
        success: true,
        outputImageData: workData,
        outputBlob,
        logosRemoved: 0,
        logoPositions: [],
        originalPayload,
        decodedPayload: originalPayload,
        payloadMatch: true,
        processingTimeMs: performance.now() - startTime,
        steps: this.steps,
      };
    }

    const logoSummary = logos.map(l => `${l.position} (${l.bounds.width}×${l.bounds.height}px, ${l.pixelCount}px)`).join(', ');
    this.updateStep(5, 'Detecting logo (4-engine)', 'success', onProgress,
      `${logos.length} logo(s) detected: ${logoSummary}`);

    // STEP 6: Remove ONLY logo pixels (PreciseLogoRemover)
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(6, 'Removing logo (preserve QR)', 'running', onProgress);

    const removedPixels = PreciseLogoRemover.remove(workData, logos, moduleGrid);

    this.updateStep(6, 'Removing logo (preserve QR)', 'success', onProgress,
      `${removedPixels} logo pixels removed, QR pattern preserved`);

    // STEP 7: Self-scan verify
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(7, 'Self-scan verifying', 'running', onProgress);

    const verification = await SelfVerifier.verify(workData, originalPayload);

    const outputBlob = await ImageLoader.imageDataToBlob(workData);

    if (verification.success) {
      this.updateStep(7, 'Self-scan verified', 'success', onProgress,
        'QR scans correctly — logo removed, pattern preserved!');
    } else {
      this.updateStep(7, 'Self-scan verify', 'failed', onProgress,
        verification.reason ?? 'QR may need re-scan');
    }

    return {
      success: true,
      outputImageData: workData,
      outputBlob,
      logosRemoved: logos.length,
      logoPositions: logos.map(l => l.position as LogoPosition),
      originalPayload,
      decodedPayload: verification.success ? verification.decodedPayload ?? originalPayload : originalPayload,
      payloadMatch: verification.success,
      processingTimeMs: performance.now() - startTime,
      steps: this.steps,
    };
  }

  // ─── Bilinear Module Grid Builder ──────────────────────────────────────

  /**
   * Build module grid using bilinear interpolation from jsQR corners.
   * This accurately maps each module (row, col) to its pixel position,
   * handling rotation and skew.
   */
  private buildModuleGridBilinear(decoded: QRDecodedData, imgWidth: number, imgHeight: number): ModuleInfo[] {
    // Access the corners stored by QRDecoder.buildFromJsQR
    const corners = (decoded as QRDecodedData & { _corners?: {
      tl: { x: number; y: number };
      tr: { x: number; y: number };
      bl: { x: number; y: number };
      br: { x: number; y: number };
    } })._corners;

    if (!corners) {
      // Fallback: use topLeft + moduleSize (simple grid)
      return this.buildModuleGridSimple(decoded, imgWidth, imgHeight);
    }

    const modules: ModuleInfo[] = [];
    const moduleCount = decoded.moduleCount;
    const moduleSize = decoded.moduleSize;

    for (let gy = 0; gy < moduleCount; gy++) {
      for (let gx = 0; gx < moduleCount; gx++) {
        const index = gy * moduleCount + gx;
        // Get pixel bounds for this module using bilinear interpolation
        const bounds = QRDecoder.moduleToPixelBounds(corners, moduleCount, gy, gx);

        modules.push({
          index,
          gridX: gx,
          gridY: gy,
          pixelX: bounds.minX,
          pixelY: bounds.minY,
          pixelWidth: Math.max(1, bounds.maxX - bounds.minX),
          pixelHeight: Math.max(1, bounds.maxY - bounds.minY),
          value: 0,
          type: this.classifyModule(gx, gy, moduleCount, decoded.version),
        });
      }
    }

    return modules;
  }

  /**
   * Fallback: simple grid using topLeft + moduleSize (no rotation handling)
   */
  private buildModuleGridSimple(decoded: QRDecodedData, _imgWidth: number, _imgHeight: number): ModuleInfo[] {
    return ModuleGridBuilder.build(decoded);
  }

  /**
   * Classify module type by position
   */
  private classifyModule(x: number, y: number, count: number, version: number): ModuleInfo['type'] {
    // Finder patterns (7x7 in three corners)
    if (this.isInFinderPattern(x, y, count)) return 'finder';
    // Separators (around finder patterns)
    if (this.isInSeparator(x, y, count)) return 'separator';
    // Timing patterns (row 6 and column 6)
    if (x === 6 || y === 6) return 'timing';
    // Alignment patterns (version 2+)
    if (version >= 2 && this.isInAlignmentPattern(x, y, count, version)) return 'alignment';
    // Format info areas
    if (this.isInFormatInfo(x, y, count)) return 'format';
    // Version info (version 7+)
    if (version >= 7 && this.isInVersionInfo(x, y, count)) return 'version';
    return 'data';
  }

  private isInFinderPattern(x: number, y: number, count: number): boolean {
    if (x < 7 && y < 7) return true;
    if (x >= count - 7 && y < 7) return true;
    if (x < 7 && y >= count - 7) return true;
    return false;
  }

  private isInSeparator(x: number, y: number, count: number): boolean {
    if ((x === 7 && y < 8) || (y === 7 && x < 8)) return true;
    if ((x === count - 8 && y < 8) || (y === 7 && x >= count - 8)) return true;
    if ((x === 7 && y >= count - 8) || (y === count - 8 && x < 8)) return true;
    return false;
  }

  private isInAlignmentPattern(x: number, y: number, count: number, version: number): boolean {
    const positions = this.getAlignmentPositions(version);
    for (const py of positions) {
      for (const px of positions) {
        if (Math.abs(x - px) <= 2 && Math.abs(y - py) <= 2) {
          if (px < 8 && py < 8) continue;
          if (px < 8 && py >= count - 8) continue;
          if (px >= count - 8 && py < 8) continue;
          return true;
        }
      }
    }
    return false;
  }

  private getAlignmentPositions(version: number): number[] {
    const table: Record<number, number[]> = {
      1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34],
      7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50],
      11: [6, 30, 54], 12: [6, 32, 58], 13: [6, 34, 62],
      14: [6, 26, 46, 66], 15: [6, 26, 48, 70],
    };
    return table[version] || [];
  }

  private isInFormatInfo(x: number, y: number, count: number): boolean {
    if (x === 8 && y <= 8) return true;
    if (y === 8 && x <= 8) return true;
    if (y === 8 && x >= count - 8) return true;
    if (x === 8 && y >= count - 7) return true;
    return false;
  }

  private isInVersionInfo(x: number, y: number, count: number): boolean {
    if (x >= count - 11 && x <= count - 9 && y <= 5) return true;
    if (y >= count - 11 && y <= count - 9 && x <= 5) return true;
    return false;
  }

  // ─── Correct Bits from Reference QR ────────────────────────────────────

  /**
   * Build correctBits array by sampling from reference QR.
   * This gives us the TRUE module values even for logo-covered areas.
   */
  private buildCorrectBitsFromReference(
    refData: ImageData,
    moduleGrid: ModuleInfo[],
    decoded: QRDecodedData,
    _origData: ImageData
  ): Uint8Array {
    const correctBits = new Uint8Array(moduleGrid.length);

    // The reference QR has margin=2 modules, so we need to offset
    const refModuleCount = decoded.moduleCount;
    const refTotalModules = refModuleCount + 4; // +4 for 2-module margin each side
    const refModuleSize = Math.floor(refData.width / refTotalModules);
    const refMarginOffset = 2 * refModuleSize;

    // For each module in the grid, sample the corresponding position in the reference QR
    for (let i = 0; i < moduleGrid.length; i++) {
      const mod = moduleGrid[i];
      // Map grid position to reference QR pixel position
      const refX = refMarginOffset + mod.gridX * refModuleSize + Math.floor(refModuleSize / 2);
      const refY = refMarginOffset + mod.gridY * refModuleSize + Math.floor(refModuleSize / 2);

      if (refX < 0 || refX >= refData.width || refY < 0 || refY >= refData.height) {
        correctBits[i] = 0;
        continue;
      }

      const idx = (refY * refData.width + refX) * 4;
      const r = refData.data[idx];
      const g = refData.data[idx + 1];
      const b = refData.data[idx + 2];
      const brightness = (r + g + b) / 3;
      correctBits[i] = brightness < 128 ? 1 : 0;
    }

    return correctBits;
  }

  // ─── Utility ─────────────────────────────────────────────────────────────

  private updateStep(stepNum: number, name: string, status: ProcessingStep['status'], onProgress?: ProgressCallback, message: string = ''): void {
    const existingIdx = this.steps.findIndex(s => s.step === stepNum);
    const step: ProcessingStep = { step: stepNum, name, status, message, timeMs: performance.now() };
    if (existingIdx >= 0) { this.steps[existingIdx] = step; } else { this.steps.push(step); }
    if (onProgress) onProgress(step);
    console.log(`[Step ${stepNum}] ${status.toUpperCase()}: ${name} - ${message}`);
  }

  private buildFailure(startTime: number, error: string): ProcessingResult {
    return { success: false, logosRemoved: 0, logoPositions: [], payloadMatch: false, processingTimeMs: performance.now() - startTime, steps: this.steps, error };
  }
}
