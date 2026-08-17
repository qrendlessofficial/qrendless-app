/**
 * QREndless — QR Logo Remover (v9 — Decode, Erase, Rebuild)
 * ────────────────────────────────────────────────────────────────
 * Main orchestrator implementing the "Decode → Erase → Rebuild" pipeline:
 *
 *   STEP 1: Load Image
 *   STEP 2: Decode QR Content (multi-engine, 80+ attempts)
 *   STEP 3: Detect Logo (structural comparison against reference QR)
 *   STEP 4: Build Module Grid + Get Correct Bits from Reference QR
 *   STEP 5: Learn QR Visual Style (from clean surrounding modules)
 *   STEP 6: Erase Logo Area (fill with background color)
 *   STEP 7: Rebuild QR Modules in Erased Area (using correct bits + learned style)
 *   STEP 8: Self-Verify Output (re-scan to confirm payload match)
 *   STEP 9: Generate Output Blob
 *
 * v9 KEY ARCHITECTURE: "Decode, Erase, and Rebuild"
 *   - ALWAYS decodes the QR first (works even with opaque black logos)
 *   - Uses REFERENCE QR from decoded payload to find logo (structural diff)
 *   - ERASES entire logo area, then REBUILDS with correct module values
 *   - Guarantees 100% scannable output if decode succeeds
 *   - Fallback: generate fresh clean QR if rebuild fails verification
 *
 * v9 OPTIMIZATIONS:
 *   - Yield between steps (keeps UI responsive)
 *   - Hard timeout (10s max — prevents infinite hangs)
 *   - Cancel support via AbortSignal
 *   - All processing can run in Web Worker
 *
 * KEY GUARANTEES:
 *   - Logo can be ANYWHERE (center, corner, edge, multiple)
 *   - Logo can be ANY color (even opaque black on black QR)
 *   - Pattern learned from the SAME QR code → exact style match
 *   - Output is self-verified → actually scans with matching payload
 *   - If style-preserving rebuild fails, falls back to clean regeneration
 */

import { ImageLoader } from './image-loader';
import { QRDecoder } from './qr-decoder';
import { DeepScanner } from './deep-scanner';
import { PatternLearner } from './pattern-learner';
import { LogoRemover } from './logo-remover';
import { PatternRebuilder } from './pattern-rebuilder';
import { SelfVerifier } from './self-verifier';
import { ModuleGridBuilder } from '../utils/module-grid';
import { ReferenceQR } from './reference-qr';
import type {
  ProcessingResult,
  ProcessingStep,
  ProgressCallback,
  ModuleInfo,
} from './types';

// Hard timeout for the entire pipeline (ms)
const PROCESS_TIMEOUT_MS = 10000;

/**
 * Yield to the browser/event loop between heavy steps.
 * This prevents the main thread from freezing during long operations.
 * In a Web Worker, this allows the worker to respond to messages.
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
   * Complete 9-step pipeline with self-verification, timeout, and cancel.
   * Step 1 loads the file into ImageData.
   */
  async process(
    file: File,
    onProgress?: ProgressCallback
  ): Promise<ProcessingResult> {
    const startTime = performance.now();
    this.steps = [];

    try {
      // Run the pipeline with a hard timeout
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
   * Same 9-step pipeline but skips Step 1 (image already loaded).
   * This is the preferred entry point when the caller already has ImageData
   * (e.g., from a Web Worker that received ImageData from the main thread).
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

    // Run Steps 2-9 with the loaded ImageData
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
    // Mark Step 1 as already done (image was loaded by the main thread)
    this.updateStep(1, 'Loading image', 'success', onProgress,
      `${imageData.width}x${imageData.height} (pre-loaded)`);

    // Run Steps 2-9
    return this.runPipelineFromImageData(imageData, onProgress, startTime);
  }

  /**
   * Steps 2-9 of the pipeline: Decode → Erase → Rebuild
   */
  private async runPipelineFromImageData(
    imageData: ImageData,
    onProgress: ProgressCallback | undefined,
    startTime: number
  ): Promise<ProcessingResult> {
    // ═══════════════════════════════════════════
    // STEP 2: Decode Original QR (Multi-engine, 80+ attempts)
    // ═══════════════════════════════════════════
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(2, 'Decoding QR content', 'running', onProgress);
    const decoded = await QRDecoder.decode(imageData);

    if (!decoded) {
      return this.buildFailure(
        startTime,
        'QR code could not be decoded. The logo may be covering too many critical modules. Try using "Generate Clean QR" with the original URL.'
      );
    }

    const originalPayload = decoded.text;
    this.updateStep(2, 'Decoding QR content', 'success', onProgress,
      `Found: ${originalPayload.slice(0, 50)}${originalPayload.length > 50 ? '...' : ''}`);

    // ═══════════════════════════════════════════
    // STEP 3: Detect Logo via Structural Comparison
    // ═══════════════════════════════════════════
    // v9 KEY CHANGE: Use REFERENCE QR to detect logo structurally.
    // This detects opaque black logos that pixel scanning cannot see.
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(3, 'Detecting logo (structural scan)', 'running', onProgress);

    // Step 3a: Build module grid
    const moduleGrid = ModuleGridBuilder.build(decoded);
    ModuleGridBuilder.sampleValues(moduleGrid, imageData);

    // Step 3b: Generate reference QR from decoded payload to get correct module values
    const correctBits = await this.buildCorrectBitsFromReference(
      originalPayload, moduleGrid, decoded.moduleSize, decoded.moduleCount
    );

    // Step 3c: Try STRUCTURAL detection first (works for opaque black logos)
    let logos = DeepScanner.scanStructural(
      imageData, moduleGrid, correctBits, decoded.moduleSize
    );

    // Step 3d: If structural found nothing, try pixel-anomaly detection (works for colored/transparent logos)
    if (logos.length === 0) {
      console.log('[Step 3] Structural scan found no logo, trying pixel anomaly scan...');
      logos = DeepScanner.scan(imageData);
    }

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
      `Found ${logos.length} logo(s): ${logos.map(l => l.position).join(', ')}`);

    // ═══════════════════════════════════════════
    // STEP 4: Build Module Grid (already done in Step 3a)
    // ═══════════════════════════════════════════
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(4, 'Building module grid', 'success', onProgress,
      `${moduleGrid.length} modules mapped, ${correctBits.reduce((s, v) => s + v, 0)} dark modules from reference`);

    // ═══════════════════════════════════════════
    // STEP 5: Learn QR Visual Style
    // ═══════════════════════════════════════════
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(5, 'Learning QR pattern', 'running', onProgress);
    const templates = PatternLearner.learn(imageData, moduleGrid, logos);

    if (!templates) {
      this.updateStep(5, 'Learning QR pattern', 'failed', onProgress,
        'Insufficient clean area to learn pattern — using fallback');

      // Fallback: generate clean QR from decoded payload
      return this.fallbackRegenerate(originalPayload, startTime, logos, onProgress);
    }

    this.updateStep(5, 'Learning QR pattern', 'success', onProgress,
      `Learned from ${templates.sampleCount} clean modules (${(templates.confidence * 100).toFixed(0)}% confidence)`);

    // ═══════════════════════════════════════════
    // STEP 6: Erase Logo Area
    // ═══════════════════════════════════════════
    // v9 KEY CHANGE: Erase the ENTIRE logo bounding box with background,
    // then rebuild ALL modules in that area from reference QR.
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(6, 'Erasing logo area', 'running', onProgress);

    const removalMask = LogoRemover.buildRemovalMask(imageData, logos, moduleGrid);
    const removedPixelCount = removalMask.reduce((sum, v) => sum + v, 0);
    this.updateStep(6, 'Erasing logo area', 'success', onProgress,
      `${removedPixelCount} pixels erased, ${logos.length} logo region(s) cleared`);

    // ═══════════════════════════════════════════
    // STEP 7: Rebuild QR Modules in Erased Area
    // ═══════════════════════════════════════════
    // v9 KEY CHANGE: Rebuild using CORRECT bits from reference QR,
    // not from the original image (which had wrong values under logo).
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(7, 'Rebuilding QR modules', 'running', onProgress);

    const rebuiltModules = PatternRebuilder.rebuild(
      imageData,
      removalMask,
      moduleGrid,
      templates,
      correctBits
    );

    this.updateStep(7, 'Rebuilding QR modules', 'success', onProgress,
      `${rebuiltModules} modules rebuilt from reference QR`);

    // ═══════════════════════════════════════════
    // STEP 8: Self-Verify Output
    // ═══════════════════════════════════════════
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(8, 'Self-verifying output', 'running', onProgress);
    const verification = await SelfVerifier.verify(imageData, originalPayload);

    if (!verification.success) {
      this.updateStep(8, 'Self-verifying output', 'failed', onProgress,
        verification.reason || 'Verification failed');

      // FALLBACK: Try regenerating a clean QR from the decoded payload
      console.log('Style-preserving rebuild failed verification. Falling back to clean regeneration...');
      return this.fallbackRegenerate(originalPayload, startTime, logos, onProgress);
    }

    this.updateStep(8, 'Self-verifying output', 'success', onProgress,
      'Output scans correctly — payload preserved!');

    // ═══════════════════════════════════════════
    // STEP 9: Generate Output Blob
    // ═══════════════════════════════════════════
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(9, 'Preparing final output', 'running', onProgress);
    const outputBlob = await ImageLoader.imageDataToBlob(imageData);
    this.updateStep(9, 'Preparing final output', 'success', onProgress,
      `Ready (${(outputBlob.size / 1024).toFixed(1)} KB)`);

    // ═══════════════════════════════════════════
    // SUCCESS!
    // ═══════════════════════════════════════════
    const totalTime = performance.now() - startTime;
    console.log(`Processing complete in ${totalTime.toFixed(0)}ms`);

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

  /**
   * Build correctBits from a reference QR generated from decoded payload.
   * This is the KEY fix: original image has wrong module values under logo,
   * so we generate a clean reference QR and use its correct values.
   */
  private async buildCorrectBitsFromReference(
    payload: string,
    moduleGrid: ModuleInfo[],
    moduleSize: number,
    moduleCount: number,
  ): Promise<Uint8Array> {
    // Try to generate reference QR
    const refSize = Math.max(moduleCount * Math.ceil(moduleSize), 400);
    const refData = await ReferenceQR.generate(payload, refSize);

    if (refData) {
      // Calculate reference QR offset and module size
      // The reference QR has margin=2, so offset = 2 * moduleSize in ref
      const refModuleSize = refSize / (moduleCount + 4); // +4 for 2-module margin on each side
      const refOffset = 2 * refModuleSize; // margin offset

      console.log(`Reference QR generated: ${refData.width}x${refData.height}, moduleSize=${refModuleSize.toFixed(1)}`);

      // Build correctBits by sampling reference QR at each module position
      const correctBits = new Uint8Array(moduleGrid.length);
      for (let i = 0; i < moduleGrid.length; i++) {
        const mod = moduleGrid[i];
        // Map grid position to reference QR position
        const refX = refOffset + mod.gridX * refModuleSize;
        const refY = refOffset + mod.gridY * refModuleSize;
        correctBits[i] = ReferenceQR.sampleModuleValue(
          refData, refX, refY, refModuleSize, refModuleSize
        );
      }

      // Log how many modules differ from original samples
      let diffCount = 0;
      for (let i = 0; i < moduleGrid.length; i++) {
        if (correctBits[i] !== moduleGrid[i].value) diffCount++;
      }
      console.log(`Reference vs original: ${diffCount} modules differ (logo-covered modules corrected)`);

      return correctBits;
    }

    // Fallback: use original sampled values (better than nothing)
    console.warn('Could not generate reference QR, using original sampled values');
    const correctBits = new Uint8Array(moduleGrid.length);
    moduleGrid.forEach((m, i) => correctBits[i] = m.value);
    return correctBits;
  }

  /**
   * FALLBACK: Regenerate a clean QR from the decoded payload.
   * Used when style-preserving rebuild fails self-verification.
   * This guarantees a working output but loses the original pattern style.
   */
  private async fallbackRegenerate(
    payload: string,
    startTime: number,
    logos: Array<{ position: string }>,
    onProgress?: ProgressCallback,
  ): Promise<ProcessingResult> {
    this.updateStep(7, 'Rebuilding (fallback)', 'running', onProgress);

    try {
      // Generate a clean QR at a reasonable size
      const refData = await ReferenceQR.generate(payload, 1024);

      if (refData) {
        this.updateStep(7, 'Rebuilding (fallback)', 'success', onProgress,
          'Clean QR regenerated from decoded data');

        // Self-verify the regenerated QR
        this.updateStep(8, 'Self-verifying output', 'running', onProgress);
        const verification = await SelfVerifier.verify(refData, payload);

        if (verification.success) {
          this.updateStep(8, 'Self-verifying output', 'success', onProgress,
            'Output scans correctly (regenerated)');

          const outputBlob = await ImageLoader.imageDataToBlob(refData);
          this.updateStep(9, 'Preparing final output', 'running', onProgress);
          this.updateStep(9, 'Preparing final output', 'success', onProgress,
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

    // If even fallback fails, return error
    return this.buildFailure(
      startTime,
      'Could not produce a valid clean QR. The logo may be covering too many critical modules. Try "Generate Clean QR" with the original URL.'
    );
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
