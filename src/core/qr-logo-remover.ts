/**
 * QREndless — QR Logo Remover (v10 — Ultra Decode, Find, Remove, Scan)
 * ────────────────────────────────────────────────────────────────────────
 * Main orchestrator implementing the "Decode → Find → Remove → Scan" pipeline:
 *
 *   STEP 1: Load Image
 *   STEP 2: Ultra Decode QR (dual-engine jsQR+ZXing, 80+ strategies)
 *   STEP 3: Find Logo (4-engine detection: structural + pixel + color + edge)
 *   STEP 4: Remove Logo Only (fill with background, DON'T touch QR pattern)
 *   STEP 5: Self-Scan Verify (re-scan to confirm QR still works)
 *   STEP 6: If pass → Output; If fail → Rebuild fallback
 *   STEP 7: Generate Output Blob
 *
 * v10 KEY PHILOSOPHY: "Remove only the logo, don't rebuild QR"
 *   - The QR was created first, then logo was placed on top
 *   - QR error correction allows decoding even with logo covering modules
 *   - Remove ONLY the logo pixels → fill with background color
 *   - The QR's error correction handles the "missing" modules
 *   - Self-scan verifies the result actually works
 *   - ONLY if self-scan fails → rebuild as fallback
 *
 * v10 ENGINES:
 *   Decode: jsQR + ZXing (dual-engine, 80+ attempts)
 *   Find: Structural + PixelAnomaly + ColorRegion + EdgeDensity (4 engines)
 *   Remove: PreciseLogoRemover (logo-only, preserve QR)
 *   Verify: SelfVerifier (real scan test)
 *
 * v10 SAFETY:
 *   - Never touches finder/timing/alignment/separator patterns
 *   - Only modifies pixels inside detected logo bounding box
 *   - Original QR pixels outside logo are 100% preserved
 *   - Hard timeout (10s) prevents infinite hangs
 *   - Cancel support via AbortSignal
 *   - All processing runs in Web Worker
 */

import { ImageLoader } from './image-loader';
import { QRDecoder } from './qr-decoder';
import { UltraLogoDetector } from './ultra-logo-detector';
import { PreciseLogoRemover } from './precise-logo-remover';
import { SelfVerifier } from './self-verifier';
import { ModuleGridBuilder } from '../utils/module-grid';
import { ReferenceQR } from './reference-qr';
import { PatternLearner } from './pattern-learner';
import { PatternRebuilder } from './pattern-rebuilder';
import type {
  ProcessingResult,
  ProcessingStep,
  ProgressCallback,
  ModuleInfo,
  LogoRegion,
} from './types';

// Hard timeout for the entire pipeline (ms)
const PROCESS_TIMEOUT_MS = 10000;

/**
 * Yield to the browser/event loop between heavy steps.
 */
function yieldToEventLoop(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 0));
}

export class QRLogoRemover {
  private steps: ProcessingStep[] = [];
  private abortSignal?: AbortSignal;

  /**
   * Set abort signal for cancellation support
   */
  setAbortSignal(signal: AbortSignal): void {
    this.abortSignal = signal;
  }

  /**
   * Check if processing has been cancelled
   */
  private checkAborted(): void {
    if (this.abortSignal?.aborted) {
      throw new Error('Processing cancelled by user');
    }
  }

  /**
   * MAIN ENTRY POINT (from File)
   */
  async process(
    file: File,
    onProgress?: ProgressCallback
  ): Promise<ProcessingResult> {
    const startTime = performance.now();
    this.steps = [];

    try {
      return await Promise.race([
        this.doProcess(file, onProgress, startTime),
        new Promise<ProcessingResult>((_, reject) =>
          setTimeout(
            () => reject(new Error('Processing timeout — QR code is too complex. Try a simpler or smaller image.')),
            PROCESS_TIMEOUT_MS
          )
        ),
      ]);
    } catch (error: unknown) {
      console.error('Processing error:', error);
      const msg = error instanceof Error ? error.message : 'Unknown error';

      if (msg.includes('timeout')) {
        return this.buildFailure(startTime, msg);
      }
      if (msg.includes('cancelled')) {
        return this.buildFailure(startTime, 'Processing cancelled');
      }

      return this.buildFailure(startTime, msg);
    }
  }

  /**
   * MAIN ENTRY POINT (from ImageData — for Web Worker)
   */
  async processFromImageData(
    imageData: ImageData,
    onProgress?: ProgressCallback
  ): Promise<ProcessingResult> {
    const startTime = performance.now();
    this.steps = [];

    try {
      return await Promise.race([
        this.doProcessFromImageData(imageData, onProgress, startTime),
        new Promise<ProcessingResult>((_, reject) =>
          setTimeout(
            () => reject(new Error('Processing timeout — QR code is too complex. Try a simpler or smaller image.')),
            PROCESS_TIMEOUT_MS
          )
        ),
      ]);
    } catch (error: unknown) {
      console.error('Processing error:', error);
      const msg = error instanceof Error ? error.message : 'Unknown error';

      if (msg.includes('timeout')) {
        return this.buildFailure(startTime, msg);
      }
      if (msg.includes('cancelled')) {
        return this.buildFailure(startTime, 'Processing cancelled');
      }

      return this.buildFailure(startTime, msg);
    }
  }

  /**
   * Internal pipeline implementation (from File — runs Step 1)
   */
  private async doProcess(
    file: File,
    onProgress: ProgressCallback | undefined,
    startTime: number
  ): Promise<ProcessingResult> {
    // ═══════════════════════════════════════════
    // STEP 1: Load Image
    // ═══════════════════════════════════════════
    this.checkAborted();
    this.updateStep(1, 'Loading image', 'running', onProgress);
    const imageData = await ImageLoader.loadFromFile(file);
    this.updateStep(1, 'Loading image', 'success', onProgress,
      `${imageData.width}x${imageData.height} loaded`);

    return this.runPipelineFromImageData(imageData, onProgress, startTime);
  }

  /**
   * Internal pipeline implementation (from ImageData — skips Step 1)
   */
  private async doProcessFromImageData(
    imageData: ImageData,
    onProgress: ProgressCallback | undefined,
    startTime: number
  ): Promise<ProcessingResult> {
    this.updateStep(1, 'Loading image', 'success', onProgress,
      `${imageData.width}x${imageData.height} (pre-loaded)`);

    return this.runPipelineFromImageData(imageData, onProgress, startTime);
  }

  /**
   * Core Pipeline: Decode → Find → Remove → Scan → Done
   */
  private async runPipelineFromImageData(
    imageData: ImageData,
    onProgress: ProgressCallback | undefined,
    startTime: number
  ): Promise<ProcessingResult> {
    // ═══════════════════════════════════════════════════════════════
    // STEP 2: Ultra Decode QR (Dual-Engine, 80+ Strategies)
    // ═══════════════════════════════════════════════════════════════
    // Uses jsQR + ZXing with 12 strategies × 2 scales × 2 engines
    // = ~80 decode attempts. Ultra-powerful decoding.
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(2, 'Ultra decoding QR (dual-engine)', 'running', onProgress);

    const decoded = await QRDecoder.decode(imageData);

    if (!decoded) {
      return this.buildFailure(
        startTime,
        'QR code could not be decoded. The logo may be covering too many critical modules. Try using "Generate Clean QR" with the original URL.'
      );
    }

    const originalPayload = decoded.text;
    this.updateStep(2, 'Ultra decoding QR', 'success', onProgress,
      `Decoded: ${originalPayload.slice(0, 60)}${originalPayload.length > 60 ? '...' : ''} (v${decoded.version}, EC-${decoded.ecLevel})`);

    // ═══════════════════════════════════════════════════════════════
    // STEP 3: Find Logo (4-Engine Detection)
    // ═══════════════════════════════════════════════════════════════
    // Engine 1: Structural comparison (actual vs reference QR)
    // Engine 2: Pixel anomaly (non-BW, semi-transparent, colored)
    // Engine 3: Color region (solid-color logos, brand marks)
    // Engine 4: Edge density (smooth vs QR pattern)
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(3, 'Finding logo (4-engine detection)', 'running', onProgress);

    // Step 3a: Build module grid from decoded QR
    const moduleGrid = ModuleGridBuilder.build(decoded);
    ModuleGridBuilder.sampleValues(moduleGrid, imageData);

    // Step 3b: Generate reference QR for structural comparison
    const correctBits = await this.buildCorrectBitsFromReference(
      originalPayload, moduleGrid, decoded.moduleSize, decoded.moduleCount
    );

    // Step 3c: Run all 4 detection engines and merge results
    const logos = UltraLogoDetector.detect(
      imageData, moduleGrid, correctBits, decoded.moduleSize
    );

    if (logos.length === 0) {
      this.updateStep(3, 'Logo detection', 'success', onProgress,
        'No logo detected — QR is already clean');

      // Return original unchanged — no logo found
      const outputBlob = await ImageLoader.imageDataToBlob(imageData);
      return {
        success: true,
        outputImageData: imageData,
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

    this.updateStep(3, 'Logo detection', 'success', onProgress,
      `Found ${logos.length} logo region(s): ${logos.map(l => `${l.position} (${l.bounds.width}x${l.bounds.height})`).join(', ')}`);

    // ═══════════════════════════════════════════════════════════════
    // STEP 4: Remove Logo Only
    // ═══════════════════════════════════════════════════════════════
    // Remove ONLY the logo pixels. Fill with background color.
    // DO NOT touch any QR pattern, color, or data pixels.
    // QR error correction handles the "missing" modules.
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(4, 'Removing logo (preserving QR)', 'running', onProgress);

    const removedPixels = PreciseLogoRemover.remove(imageData, logos, moduleGrid);

    this.updateStep(4, 'Removing logo', 'success', onProgress,
      `${removedPixels} logo pixels removed, ${logos.length} region(s) cleared`);

    // ═══════════════════════════════════════════════════════════════
    // STEP 5: Self-Scan Verify
    // ═══════════════════════════════════════════════════════════════
    // Re-scan the result to confirm the QR still works.
    // If the QR's error correction is sufficient, this will pass.
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(5, 'Self-scanning result', 'running', onProgress);

    const verification = await SelfVerifier.verify(imageData, originalPayload);

    if (verification.success) {
      // ═══════════════════════════════════════════════════════════
      // SUCCESS! Logo removed, QR still scans correctly.
      // NO REBUILD NEEDED. Provide result directly to user.
      // ═══════════════════════════════════════════════════════════
      this.updateStep(5, 'Self-scan verify', 'success', onProgress,
        'QR scans correctly — logo removed successfully!');

      // ═══════════════════════════════════════════════════════════
      // STEP 6: Generate Output
      // ═══════════════════════════════════════════════════════════
      this.checkAborted();
      await yieldToEventLoop();
      this.updateStep(6, 'Preparing output', 'running', onProgress);
      const outputBlob = await ImageLoader.imageDataToBlob(imageData);
      this.updateStep(6, 'Preparing output', 'success', onProgress,
        `Ready (${(outputBlob.size / 1024).toFixed(1)} KB)`);

      const totalTime = performance.now() - startTime;
      console.log(`Processing complete in ${totalTime.toFixed(0)}ms — logo removed, no rebuild needed`);

      return {
        success: true,
        outputImageData: imageData,
        outputBlob,
        logosRemoved: logos.length,
        logoPositions: logos.map(l => l.position),
        originalPayload,
        decodedPayload: verification.decodedPayload,
        payloadMatch: true,
        processingTimeMs: totalTime,
        steps: this.steps,
      };
    }

    // ═══════════════════════════════════════════════════════════════
    // SELF-SCAN FAILED → Rebuild Fallback
    // ═══════════════════════════════════════════════════════════════
    // The logo was too large for QR error correction to handle.
    // We need to REBUILD the missing QR modules from the reference QR.
    this.updateStep(5, 'Self-scan verify', 'failed', onProgress,
      verification.reason || 'Scan failed after logo removal — trying rebuild...');

    console.log('Self-scan failed after simple removal. Logo too large for error correction. Falling back to rebuild...');

    return this.fallbackRebuild(
      imageData, originalPayload, moduleGrid, correctBits, logos,
      startTime, onProgress
    );
  }

  /**
   * FALLBACK: Rebuild QR modules in the logo area.
   *
   * This is ONLY called when simple logo removal + self-scan fails.
   * It means the logo was too large for QR error correction to handle
   * the missing modules. We need to rebuild them from the reference QR.
   *
   * Steps:
   *   1. Learn QR visual style from clean surrounding modules
   *   2. Build removal mask for the logo area
   *   3. Rebuild QR modules in the erased area using correct bits
   *   4. Self-verify the rebuilt result
   *   5. If still fails → regenerate clean QR from payload
   */
  private async fallbackRebuild(
    imageData: ImageData,
    originalPayload: string,
    moduleGrid: ModuleInfo[],
    correctBits: Uint8Array,
    logos: LogoRegion[],
    startTime: number,
    onProgress?: ProgressCallback,
  ): Promise<ProcessingResult> {
    // Step 5b: Learn QR pattern
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(5, 'Learning QR pattern (rebuild fallback)', 'running', onProgress);

    const templates = PatternLearner.learn(imageData, moduleGrid, logos);

    if (!templates) {
      this.updateStep(5, 'Learning QR pattern', 'failed', onProgress,
        'Insufficient clean area — trying full regeneration');

      return this.fallbackRegenerate(originalPayload, startTime, logos, onProgress);
    }

    this.updateStep(5, 'Learning QR pattern', 'success', onProgress,
      `Learned from ${templates.sampleCount} modules (${(templates.confidence * 100).toFixed(0)}% confidence)`);

    // Step 5c: Build removal mask and rebuild
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(5, 'Rebuilding QR modules', 'running', onProgress);

    // Re-clear the logo area with background for clean rebuild
    const { LogoRemover } = await import('./logo-remover');
    const removalMask = LogoRemover.buildRemovalMask(imageData, logos, moduleGrid);

    const rebuiltModules = PatternRebuilder.rebuild(
      imageData, removalMask, moduleGrid, templates, correctBits
    );

    this.updateStep(5, 'Rebuilding QR modules', 'success', onProgress,
      `${rebuiltModules} modules rebuilt from reference QR`);

    // Step 5d: Self-verify the rebuilt result
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(5, 'Verifying rebuilt result', 'running', onProgress);

    const rebuildVerify = await SelfVerifier.verify(imageData, originalPayload);

    if (rebuildVerify.success) {
      this.updateStep(5, 'Verifying rebuilt result', 'success', onProgress,
        'Rebuilt QR scans correctly!');

      // Generate output
      this.checkAborted();
      await yieldToEventLoop();
      this.updateStep(6, 'Preparing output', 'running', onProgress);
      const outputBlob = await ImageLoader.imageDataToBlob(imageData);
      this.updateStep(6, 'Preparing output', 'success', onProgress,
        `Ready (${(outputBlob.size / 1024).toFixed(1)} KB, rebuilt)`);

      return {
        success: true,
        outputImageData: imageData,
        outputBlob,
        logosRemoved: logos.length,
        logoPositions: logos.map(l => l.position),
        originalPayload,
        decodedPayload: rebuildVerify.decodedPayload,
        payloadMatch: true,
        processingTimeMs: performance.now() - startTime,
        steps: this.steps,
      };
    }

    // Rebuild also failed → try full regeneration
    this.updateStep(5, 'Verifying rebuilt result', 'failed', onProgress,
      'Rebuild failed verification — trying clean regeneration');

    return this.fallbackRegenerate(originalPayload, startTime, logos, onProgress);
  }

  /**
   * LAST RESORT: Regenerate a completely clean QR from the decoded payload.
   */
  private async fallbackRegenerate(
    payload: string,
    startTime: number,
    logos: LogoRegion[],
    onProgress?: ProgressCallback,
  ): Promise<ProcessingResult> {
    this.updateStep(6, 'Regenerating clean QR', 'running', onProgress);

    try {
      const refData = await ReferenceQR.generate(payload, 1024);

      if (refData) {
        this.updateStep(6, 'Regenerating clean QR', 'success', onProgress,
          'Clean QR regenerated from decoded data');

        // Self-verify
        const verification = await SelfVerifier.verify(refData, payload);

        if (verification.success) {
          const outputBlob = await ImageLoader.imageDataToBlob(refData);
          this.updateStep(6, 'Preparing output', 'success', onProgress,
            `Ready (${(outputBlob.size / 1024).toFixed(1)} KB, regenerated)`);

          return {
            success: true,
            outputImageData: refData,
            outputBlob,
            logosRemoved: logos.length,
            logoPositions: logos.map(l => l.position),
            originalPayload: payload,
            decodedPayload: verification.decodedPayload,
            payloadMatch: true,
            processingTimeMs: performance.now() - startTime,
            steps: this.steps,
          };
        }
      }
    } catch (e) {
      console.warn('Fallback regeneration failed:', e);
    }

    return this.buildFailure(
      startTime,
      'Could not produce a valid clean QR. The logo may be covering too many critical modules. Try "Generate Clean QR" with the original URL.'
    );
  }

  /**
   * Build correctBits from a reference QR generated from decoded payload.
   */
  private async buildCorrectBitsFromReference(
    payload: string,
    moduleGrid: ModuleInfo[],
    moduleSize: number,
    moduleCount: number,
  ): Promise<Uint8Array> {
    const refSize = Math.max(moduleCount * Math.ceil(moduleSize), 400);
    const refData = await ReferenceQR.generate(payload, refSize);

    if (refData) {
      const refModuleSize = refSize / (moduleCount + 4);
      const refOffset = 2 * refModuleSize;

      console.log(`Reference QR: ${refData.width}x${refData.height}, refModuleSize=${refModuleSize.toFixed(1)}`);

      const correctBits = new Uint8Array(moduleGrid.length);
      for (let i = 0; i < moduleGrid.length; i++) {
        const mod = moduleGrid[i];
        const refX = refOffset + mod.gridX * refModuleSize;
        const refY = refOffset + mod.gridY * refModuleSize;
        correctBits[i] = ReferenceQR.sampleModuleValue(
          refData, refX, refY, refModuleSize, refModuleSize
        );
      }

      let diffCount = 0;
      for (let i = 0; i < moduleGrid.length; i++) {
        if (correctBits[i] !== moduleGrid[i].value) diffCount++;
      }
      console.log(`Reference vs original: ${diffCount} modules differ`);

      return correctBits;
    }

    // Fallback: use original sampled values
    console.warn('Could not generate reference QR, using original sampled values');
    const correctBits = new Uint8Array(moduleGrid.length);
    moduleGrid.forEach((m, i) => correctBits[i] = m.value);
    return correctBits;
  }

  private updateStep(
    stepNum: number,
    name: string,
    status: ProcessingStep['status'],
    onProgress?: ProgressCallback,
    message: string = ''
  ): void {
    const existingIdx = this.steps.findIndex(s => s.step === stepNum);
    const step: ProcessingStep = {
      step: stepNum,
      name,
      status,
      message,
      timeMs: performance.now(),
    };

    if (existingIdx >= 0) {
      this.steps[existingIdx] = step;
    } else {
      this.steps.push(step);
    }

    if (onProgress) onProgress(step);
    console.log(`[Step ${stepNum}] ${status.toUpperCase()}: ${name} - ${message}`);
  }

  private buildFailure(startTime: number, error: string): ProcessingResult {
    return {
      success: false,
      logosRemoved: 0,
      logoPositions: [],
      payloadMatch: false,
      processingTimeMs: performance.now() - startTime,
      steps: this.steps,
      error,
    };
  }
}
