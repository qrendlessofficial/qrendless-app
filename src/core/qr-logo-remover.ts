/**
 * QREndless — QR Logo Remover (Modular v8)
 * ─────────────────────────────────────────
 * Main orchestrator implementing the 9-step pipeline:
 *
 *   STEP 1: Load Image
 *   STEP 2: Decode QR Content
 *   STEP 3: Deep Scan for Logos (full image, any position)
 *   STEP 4: Build Module Grid
 *   STEP 5: Learn QR Pattern (from clean modules)
 *   STEP 6: Build Removal Mask (protect structures)
 *   STEP 7: Rebuild with Learned Pattern
 *   STEP 8: Self-Verify Output (real scan test)
 *   STEP 9: Generate Output Blob
 *
 * KEY GUARANTEES:
 *   - Logo can be ANYWHERE (center, corner, edge, multiple)
 *   - Pattern learned from the SAME QR code → exact style match
 *   - Only logo pixels are modified → everything else pixel-perfect
 *   - Output is self-verified → actually scans with matching payload
 */

import { ImageLoader } from './image-loader';
import { QRDecoder } from './qr-decoder';
import { DeepScanner } from './deep-scanner';
import { PatternLearner } from './pattern-learner';
import { LogoRemover } from './logo-remover';
import { PatternRebuilder } from './pattern-rebuilder';
import { SelfVerifier } from './self-verifier';
import { ModuleGridBuilder } from '../utils/module-grid';
import type {
  ProcessingResult,
  ProcessingStep,
  ProgressCallback,
} from './types';

export class QRLogoRemover {
  private steps: ProcessingStep[] = [];

  /**
   * MAIN ENTRY POINT
   * Complete 9-step pipeline with self-verification
   */
  async process(
    file: File,
    onProgress?: ProgressCallback
  ): Promise<ProcessingResult> {
    const startTime = performance.now();
    this.steps = [];

    try {
      // ═══════════════════════════════════════════
      // STEP 1: Load Image
      // ═══════════════════════════════════════════
      this.updateStep(1, 'Loading image', 'running', onProgress);
      const imageData = await ImageLoader.loadFromFile(file);
      this.updateStep(1, 'Loading image', 'success', onProgress,
        `${imageData.width}x${imageData.height} loaded`);

      // ═══════════════════════════════════════════
      // STEP 2: Decode Original QR
      // ═══════════════════════════════════════════
      this.updateStep(2, 'Decoding QR content', 'running', onProgress);
      const decoded = await QRDecoder.decode(imageData);

      if (!decoded) {
        return this.buildFailure(
          startTime,
          'QR code could not be decoded. Please check the image quality.'
        );
      }

      const originalPayload = decoded.text;
      this.updateStep(2, 'Decoding QR content', 'success', onProgress,
        `Found: ${originalPayload.slice(0, 50)}${originalPayload.length > 50 ? '...' : ''}`);

      // ═══════════════════════════════════════════
      // STEP 3: Deep Scan for Logos
      // ═══════════════════════════════════════════
      this.updateStep(3, 'Deep scanning entire image', 'running', onProgress);
      const logos = DeepScanner.scan(imageData);

      if (logos.length === 0) {
        this.updateStep(3, 'Deep scanning', 'success', onProgress,
          'No logo detected - QR is already clean');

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

      this.updateStep(3, 'Deep scanning', 'success', onProgress,
        `Found ${logos.length} logo(s): ${logos.map(l => l.position).join(', ')}`);

      // ═══════════════════════════════════════════
      // STEP 4: Build Module Grid
      // ═══════════════════════════════════════════
      this.updateStep(4, 'Building module grid', 'running', onProgress);
      const moduleGrid = ModuleGridBuilder.build(decoded);
      ModuleGridBuilder.sampleValues(moduleGrid, imageData);
      this.updateStep(4, 'Building module grid', 'success', onProgress,
        `${moduleGrid.length} modules mapped`);

      // ═══════════════════════════════════════════
      // STEP 5: Learn QR Pattern
      // ═══════════════════════════════════════════
      this.updateStep(5, 'Learning QR pattern', 'running', onProgress);
      const templates = PatternLearner.learn(imageData, moduleGrid, logos);

      if (!templates) {
        this.updateStep(5, 'Learning QR pattern', 'failed', onProgress,
          'Insufficient clean area to learn pattern');
        return this.buildFailure(
          startTime,
          'Insufficient clean area to learn pattern. Logo may be too large.'
        );
      }

      this.updateStep(5, 'Learning QR pattern', 'success', onProgress,
        `Learned from ${templates.sampleCount} clean modules (${(templates.confidence * 100).toFixed(0)}% confidence)`);

      // ═══════════════════════════════════════════
      // STEP 6: Build Removal Mask + Clear Logo Area
      // ═══════════════════════════════════════════
      this.updateStep(6, 'Removing logo pixels', 'running', onProgress);
      const removalMask = LogoRemover.buildRemovalMask(imageData, logos, moduleGrid);
      const removedPixelCount = removalMask.reduce((sum, v) => sum + v, 0);
      this.updateStep(6, 'Removing logo pixels', 'success', onProgress,
        `${removedPixelCount} pixels marked for removal`);

      // ═══════════════════════════════════════════
      // STEP 7: Rebuild with Learned Pattern
      // ═══════════════════════════════════════════
      this.updateStep(7, 'Rebuilding with same pattern', 'running', onProgress);

      // Get correct bit values (from decoded QR grid)
      const correctBits = new Uint8Array(moduleGrid.length);
      moduleGrid.forEach((m, i) => correctBits[i] = m.value);

      const rebuiltModules = PatternRebuilder.rebuild(
        imageData,
        removalMask,
        moduleGrid,
        templates,
        correctBits
      );

      this.updateStep(7, 'Rebuilding with same pattern', 'success', onProgress,
        `${rebuiltModules} modules rebuilt`);

      // ═══════════════════════════════════════════
      // STEP 8: Self-Verify Output
      // ═══════════════════════════════════════════
      this.updateStep(8, 'Self-verifying output', 'running', onProgress);
      const verification = await SelfVerifier.verify(imageData, originalPayload);

      if (!verification.success) {
        this.updateStep(8, 'Self-verifying output', 'failed', onProgress,
          verification.reason || 'Verification failed');

        // Still return the image but mark as unverified
        const outputBlob = await ImageLoader.imageDataToBlob(imageData);
        return {
          success: false,
          outputImageData: imageData,
          outputBlob,
          logosRemoved: logos.length,
          logoPositions: logos.map(l => l.position),
          originalPayload,
          decodedPayload: verification.decodedPayload,
          payloadMatch: false,
          processingTimeMs: performance.now() - startTime,
          steps: this.steps,
          error: verification.reason,
        };
      }

      this.updateStep(8, 'Self-verifying output', 'success', onProgress,
        'Output scans correctly, payload preserved');

      // ═══════════════════════════════════════════
      // STEP 9: Generate Output Blob
      // ═══════════════════════════════════════════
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

    } catch (error: unknown) {
      console.error('Processing error:', error);
      const msg = error instanceof Error ? error.message : 'Unknown error';
      return this.buildFailure(startTime, msg);
    }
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
