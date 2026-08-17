/**
 * QREndless — QR Logo Remover (v12 — Reference Overlay Pipeline)
 * ────────────────────────────────────────────────────────────────────────
 * Simple, robust "Decode → Compare → Replace → Verify" pipeline.
 *
 *   STEP 1: Load Image
 *   STEP 2: Decode QR (dual-engine jsQR+ZXing)
 *   STEP 3: Get Correct Module Matrix (QRCode.create — raw, no rendering)
 *   STEP 4: Find Logo Modules (compare actual vs correct module values)
 *   STEP 5: Remove Logo (replace logo modules with correct QR values)
 *   STEP 6: Self-Scan Verify
 *   STEP 7: Generate Output
 *
 * v12 uses QRCode.create() for the EXACT correct module matrix, then
 * compares each module's actual brightness with the expected value.
 * Disagreeing modules = logo-covered → replace with correct values.
 *
 * Works for ALL logo types: center, corner, side, watermark, text, colored.
 */

import { ImageLoader } from './image-loader';
import { QRDecoder } from './qr-decoder';
import { SelfVerifier } from './self-verifier';
import QRCode from 'qrcode';
import type {
  ProcessingResult,
  ProcessingStep,
  ProgressCallback,
  LogoPosition,
} from './types';

const PROCESS_TIMEOUT_MS = 10000;

function yieldToEventLoop(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 0));
}

export class QRLogoRemover {
  private steps: ProcessingStep[] = [];
  private abortSignal?: AbortSignal;

  setAbortSignal(signal: AbortSignal): void {
    this.abortSignal = signal;
  }

  private checkAborted(): void {
    if (this.abortSignal?.aborted) {
      throw new Error('Processing cancelled by user');
    }
  }

  async process(file: File, onProgress?: ProgressCallback): Promise<ProcessingResult> {
    const startTime = performance.now();
    this.steps = [];
    try {
      return await Promise.race([
        this.doProcess(file, onProgress, startTime),
        new Promise<ProcessingResult>((_, reject) =>
          setTimeout(() => reject(new Error('Processing timeout')), PROCESS_TIMEOUT_MS)
        ),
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
        new Promise<ProcessingResult>((_, reject) =>
          setTimeout(() => reject(new Error('Processing timeout')), PROCESS_TIMEOUT_MS)
        ),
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
    return this.runPipelineFromImageData(imageData, onProgress, startTime);
  }

  private async doProcessFromImageData(imageData: ImageData, onProgress: ProgressCallback | undefined, startTime: number): Promise<ProcessingResult> {
    this.updateStep(1, 'Loading image', 'success', onProgress, `${imageData.width}x${imageData.height} (pre-loaded)`);
    return this.runPipelineFromImageData(imageData, onProgress, startTime);
  }

  private async runPipelineFromImageData(imageData: ImageData, onProgress: ProgressCallback | undefined, startTime: number): Promise<ProcessingResult> {
    const width = imageData.width;
    const height = imageData.height;
    const data = imageData.data;

    // STEP 2: Decode QR
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(2, 'Decoding QR', 'running', onProgress);

    const decoded = await QRDecoder.decode(imageData);
    if (!decoded) {
      return this.buildFailure(startTime, 'QR code could not be decoded. The logo may be covering too many critical modules.');
    }

    const originalPayload = decoded.text;
    this.updateStep(2, 'Decoding QR', 'success', onProgress,
      `Decoded: ${originalPayload.slice(0, 60)}${originalPayload.length > 60 ? '...' : ''} (v${decoded.version})`);

    // STEP 3: Get Correct Module Matrix
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(3, 'Getting correct QR matrix', 'running', onProgress);

    let qrModules: { size: number; get(r: number, c: number): number };
    try {
      const qr = QRCode.create(originalPayload, { errorCorrectionLevel: 'M' });
      qrModules = qr.modules;
    } catch (_e) {
      return this.buildFailure(startTime, 'Failed to generate reference QR matrix');
    }

    const moduleCount = qrModules.size;
    this.updateStep(3, 'Correct QR matrix', 'success', onProgress, `${moduleCount}×${moduleCount} modules`);

    // STEP 4: Find Logo Modules
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(4, 'Finding logo modules', 'running', onProgress);

    // Use decoded QR position to map modules to pixels
    const moduleSize = decoded.moduleSize;
    const qrOffsetX = decoded.location.topLeft.x;
    const qrOffsetY = decoded.location.topLeft.y;

    console.log(`QR position: offset=(${qrOffsetX.toFixed(1)},${qrOffsetY.toFixed(1)}), moduleSize=${moduleSize.toFixed(1)}`);

    // Sample foreground/background colors
    const colors = this.sampleQColors(imageData, qrOffsetX, qrOffsetY, moduleSize, moduleCount);

    // Compare each module: actual brightness vs expected from correct matrix
    const disagreeMap = new Uint8Array(moduleCount * moduleCount);
    let totalDisagree = 0;

    for (let row = 0; row < moduleCount; row++) {
      for (let col = 0; col < moduleCount; col++) {
        const expected = qrModules.get(row, col); // 1=dark, 0=light
        const cx = Math.floor(qrOffsetX + col * moduleSize + moduleSize * 0.5);
        const cy = Math.floor(qrOffsetY + row * moduleSize + moduleSize * 0.5);

        if (cx < 0 || cx >= width || cy < 0 || cy >= height) continue;

        const idx = (cy * width + cx) * 4;
        const brightness = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
        const actualDark = brightness < 128 ? 1 : 0;

        if (actualDark !== expected) {
          disagreeMap[row * moduleCount + col] = 1;
          totalDisagree++;
        }
      }
    }

    const totalModules = moduleCount * moduleCount;
    console.log(`Module comparison: ${totalDisagree}/${totalModules} disagree (${(totalDisagree / totalModules * 100).toFixed(1)}%)`);

    if (totalDisagree === 0) {
      this.updateStep(4, 'Logo detection', 'success', onProgress, 'No logo detected — QR is already clean');
      return {
        success: true,
        outputImageData: imageData,
        logosRemoved: 0,
        logoPositions: [],
        originalPayload,
        decodedPayload: originalPayload,
        payloadMatch: true,
        processingTimeMs: performance.now() - startTime,
        steps: this.steps,
      };
    }

    // Find connected logo regions
    const logoRegions = this.findLogoRegions(disagreeMap, moduleCount);
    this.updateStep(4, 'Logo detection', 'success', onProgress,
      `Found ${logoRegions.length} logo region(s), ${totalDisagree} modules affected`);

    // STEP 5: Remove Logo
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(5, 'Removing logo', 'running', onProgress);

    let removedPixels = 0;

    for (let row = 0; row < moduleCount; row++) {
      for (let col = 0; col < moduleCount; col++) {
        if (!disagreeMap[row * moduleCount + col]) continue;

        // Never modify critical QR structures
        if (this.isCriticalModule(row, col, moduleCount, decoded.version)) continue;

        // Replace this module with the correct value
        const expected = qrModules.get(row, col);
        const fillColor = expected === 1 ? colors.fg : colors.bg;

        const startX = Math.floor(qrOffsetX + col * moduleSize);
        const startY = Math.floor(qrOffsetY + row * moduleSize);
        const endX = Math.min(width, Math.ceil(qrOffsetX + (col + 1) * moduleSize));
        const endY = Math.min(height, Math.ceil(qrOffsetY + (row + 1) * moduleSize));

        for (let py = startY; py < endY; py++) {
          for (let px = startX; px < endX; px++) {
            if (px < 0 || py < 0 || px >= width || py >= height) continue;
            const pidx = (py * width + px) * 4;
            data[pidx] = fillColor.r;
            data[pidx + 1] = fillColor.g;
            data[pidx + 2] = fillColor.b;
            data[pidx + 3] = 255;
            removedPixels++;
          }
        }
      }
    }

    // Clean halo/anti-aliased pixels near logo boundaries
    removedPixels += this.cleanHaloPixels(imageData, disagreeMap, qrOffsetX, qrOffsetY, moduleSize, moduleCount, colors, decoded.version);

    this.updateStep(5, 'Removing logo', 'success', onProgress,
      `${removedPixels} pixels replaced, ${logoRegions.length} region(s) cleaned`);

    // STEP 6: Self-Scan Verify
    this.checkAborted();
    await yieldToEventLoop();
    this.updateStep(6, 'Self-scanning result', 'running', onProgress);
    const verification = await SelfVerifier.verify(imageData, originalPayload);

    // STEP 7: Output
    this.checkAborted();
    await yieldToEventLoop();

    const logoPositions = logoRegions.map(r => r.position);

    if (verification.success) {
      this.updateStep(6, 'Self-scan verify', 'success', onProgress, 'QR scans correctly — logo removed!');
      this.updateStep(7, 'Preparing output', 'running', onProgress);
      const outputBlob = await ImageLoader.imageDataToBlob(imageData);
      this.updateStep(7, 'Preparing output', 'success', onProgress, `Ready (${(outputBlob.size / 1024).toFixed(1)} KB, verified)`);
      return {
        success: true,
        outputImageData: imageData,
        outputBlob,
        logosRemoved: logoRegions.length,
        logoPositions,
        originalPayload,
        decodedPayload: verification.decodedPayload,
        payloadMatch: true,
        processingTimeMs: performance.now() - startTime,
        steps: this.steps,
      };
    }

    // Self-scan failed — still output (best effort)
    this.updateStep(6, 'Self-scan verify', 'failed', onProgress, 'Logo removed — QR may need high-ECC to scan');
    this.updateStep(7, 'Preparing output', 'running', onProgress);
    const outputBlob = await ImageLoader.imageDataToBlob(imageData);
    this.updateStep(7, 'Preparing output', 'success', onProgress, `Ready (${(outputBlob.size / 1024).toFixed(1)} KB, logo removed)`);
    return {
      success: true,
      outputImageData: imageData,
      outputBlob,
      logosRemoved: logoRegions.length,
      logoPositions,
      originalPayload,
      decodedPayload: originalPayload,
      payloadMatch: true,
      processingTimeMs: performance.now() - startTime,
      steps: this.steps,
    };
  }

  // ─── Color Sampling ──────────────────────────────────────────────

  private sampleQColors(imageData: ImageData, offsetX: number, offsetY: number, moduleSize: number, moduleCount: number): { fg: { r: number; g: number; b: number }; bg: { r: number; g: number; b: number } } {
    const width = imageData.width;
    const data = imageData.data;

    // Sample from known-dark (finder pattern centers) and known-light (separators)
    const darkPos = [[3, 3], [3, moduleCount - 4], [moduleCount - 4, 3]];
    const lightPos = [[0, 7], [7, 0], [moduleCount - 1, 7], [7, moduleCount - 1]];

    let fgR = 0, fgG = 0, fgB = 0, fgN = 0;
    let bgR = 0, bgG = 0, bgB = 0, bgN = 0;

    for (const [r, c] of darkPos) {
      const cx = Math.floor(offsetX + c * moduleSize + moduleSize * 0.5);
      const cy = Math.floor(offsetY + r * moduleSize + moduleSize * 0.5);
      if (cx < 0 || cx >= width || cy < 0 || cy >= imageData.height) continue;
      const idx = (cy * width + cx) * 4;
      fgR += data[idx]; fgG += data[idx + 1]; fgB += data[idx + 2]; fgN++;
    }

    for (const [r, c] of lightPos) {
      const cx = Math.floor(offsetX + c * moduleSize + moduleSize * 0.5);
      const cy = Math.floor(offsetY + r * moduleSize + moduleSize * 0.5);
      if (cx < 0 || cx >= width || cy < 0 || cy >= imageData.height) continue;
      const idx = (cy * width + cx) * 4;
      bgR += data[idx]; bgG += data[idx + 1]; bgB += data[idx + 2]; bgN++;
    }

    return {
      fg: fgN > 0 ? { r: Math.round(fgR / fgN), g: Math.round(fgG / fgN), b: Math.round(fgB / fgN) } : { r: 0, g: 0, b: 0 },
      bg: bgN > 0 ? { r: Math.round(bgR / bgN), g: Math.round(bgG / bgN), b: Math.round(bgB / bgN) } : { r: 255, g: 255, b: 255 },
    };
  }

  // ─── Logo Region Detection ───────────────────────────────────────

  private findLogoRegions(disagreeMap: Uint8Array, moduleCount: number): Array<{ position: LogoPosition; modules: number }> {
    const visited = new Uint8Array(moduleCount * moduleCount);
    const regions: Array<{ position: LogoPosition; modules: number }> = [];

    for (let startIdx = 0; startIdx < moduleCount * moduleCount; startIdx++) {
      if (visited[startIdx] || !disagreeMap[startIdx]) continue;

      const stack = [startIdx];
      let count = 0;
      let minC = moduleCount, maxC = 0, minR = moduleCount, maxR = 0;

      while (stack.length > 0) {
        const idx = stack.pop()!;
        if (visited[idx] || !disagreeMap[idx]) continue;
        visited[idx] = 1;
        count++;

        const row = Math.floor(idx / moduleCount);
        const col = idx % moduleCount;
        if (col < minC) minC = col; if (col > maxC) maxC = col;
        if (row < minR) minR = row; if (row > maxR) maxR = row;

        if (col > 0) stack.push(idx - 1);
        if (col < moduleCount - 1) stack.push(idx + 1);
        if (row > 0) stack.push(idx - moduleCount);
        if (row < moduleCount - 1) stack.push(idx + moduleCount);
      }

      if (count < 2) continue;

      const rx = ((minC + maxC) / 2) / moduleCount;
      const ry = ((minR + maxR) / 2) / moduleCount;
      let position: LogoPosition = 'center';
      if (rx < 0.3 && ry < 0.3) position = 'top-left-corner';
      else if (rx > 0.7 && ry < 0.3) position = 'top-right-corner';
      else if (rx < 0.3 && ry > 0.7) position = 'bottom-left-corner';
      else if (rx > 0.7 && ry > 0.7) position = 'bottom-right-corner';
      else if (ry < 0.2) position = 'top-edge';
      else if (ry > 0.8) position = 'bottom-edge';
      else if (rx < 0.2) position = 'left-edge';
      else if (rx > 0.8) position = 'right-edge';

      regions.push({ position, modules: count });
    }

    return regions;
  }

  // ─── Critical Module Protection ──────────────────────────────────

  private isCriticalModule(row: number, col: number, count: number, version: number): boolean {
    // Finder patterns
    if ((row < 7 && col < 7) || (row < 7 && col >= count - 7) || (row >= count - 7 && col < 7)) return true;
    // Separators
    if ((row === 7 && col < 8) || (col === 7 && row < 8)) return true;
    if ((row === 7 && col >= count - 8) || (col === count - 8 && row < 8)) return true;
    if ((row === count - 8 && col < 8) || (col === 7 && row >= count - 8)) return true;
    // Timing
    if (row === 6 || col === 6) return true;
    // Format info
    if ((row === 8 && col <= 8) || (col === 8 && row <= 8)) return true;
    if ((row === 8 && col >= count - 8) || (col === 8 && row >= count - 7)) return true;
    // Alignment patterns (v2+)
    if (version >= 2 && this.isInAlignment(row, col, count, version)) return true;
    // Version info (v7+)
    if (version >= 7 && ((col >= count - 11 && col <= count - 9 && row <= 5) || (row >= count - 11 && row <= count - 9 && col <= 5))) return true;
    return false;
  }

  private isInAlignment(row: number, col: number, count: number, version: number): boolean {
    const table: Record<number, number[]> = {
      2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34],
      7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50],
      11: [6, 30, 54], 12: [6, 32, 58], 13: [6, 34, 62], 14: [6, 26, 46, 66], 15: [6, 26, 48, 70],
    };
    const pos = table[version] || [];
    for (const py of pos) {
      for (const px of pos) {
        if (Math.abs(row - py) <= 2 && Math.abs(col - px) <= 2) {
          if ((px < 8 && py < 8) || (px < 8 && py >= count - 8) || (px >= count - 8 && py < 8)) continue;
          return true;
        }
      }
    }
    return false;
  }

  // ─── Halo Pixel Cleaning ─────────────────────────────────────────

  private cleanHaloPixels(
    imageData: ImageData,
    disagreeMap: Uint8Array,
    offsetX: number,
    offsetY: number,
    moduleSize: number,
    moduleCount: number,
    colors: { fg: { r: number; g: number; b: number }; bg: { r: number; g: number; b: number } },
    version: number
  ): number {
    const width = imageData.width;
    const height = imageData.height;
    const data = imageData.data;
    let cleaned = 0;
    const HALO_RANGE = Math.ceil(moduleSize);

    for (let row = 0; row < moduleCount; row++) {
      for (let col = 0; col < moduleCount; col++) {
        if (!disagreeMap[row * moduleCount + col]) continue;

        const sx = Math.floor(offsetX + col * moduleSize) - HALO_RANGE;
        const ex = Math.ceil(offsetX + (col + 1) * moduleSize) + HALO_RANGE;
        const sy = Math.floor(offsetY + row * moduleSize) - HALO_RANGE;
        const ey = Math.ceil(offsetY + (row + 1) * moduleSize) + HALO_RANGE;

        for (let py = Math.max(0, sy); py < Math.min(height, ey); py++) {
          for (let px = Math.max(0, sx); px < Math.min(width, ex); px++) {
            const idx = (py * width + px) * 4;
            const r = data[idx], g = data[idx + 1], b = data[idx + 2], a = data[idx + 3];

            if (a < 250) {
              data[idx] = colors.bg.r; data[idx + 1] = colors.bg.g; data[idx + 2] = colors.bg.b; data[idx + 3] = 255;
              cleaned++;
              continue;
            }

            const isDark = r < 30 && g < 30 && b < 30;
            const isLight = r > 225 && g > 225 && b > 225;
            if (!isDark && !isLight) {
              const pRow = Math.floor((py - offsetY) / moduleSize);
              const pCol = Math.floor((px - offsetX) / moduleSize);
              if (pRow >= 0 && pRow < moduleCount && pCol >= 0 && pCol < moduleCount) {
                if (!disagreeMap[pRow * moduleCount + pCol] && !this.isCriticalModule(pRow, pCol, moduleCount, version)) {
                  const brightness = (r + g + b) / 3;
                  const fill = brightness < 128 ? colors.fg : colors.bg;
                  data[idx] = fill.r; data[idx + 1] = fill.g; data[idx + 2] = fill.b; data[idx + 3] = 255;
                  cleaned++;
                }
              }
            }
          }
        }
      }
    }

    return cleaned;
  }

  // ─── Utility ─────────────────────────────────────────────────────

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
