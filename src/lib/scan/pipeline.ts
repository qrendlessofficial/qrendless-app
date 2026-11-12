/**
 * Document Scanner — pipeline orchestrator.
 * Pure TypeScript. Zero dependency. 100% owned code.
 *
 * Implements the "smart architecture" that pushes Phase 1 accuracy toward
 * the ~90%+ band WITHOUT custom model training:
 *
 *   1. Multi-frame fusion (optional) — align + average burst frames to cut noise.
 *   2. Document-type heuristic routing — aspect ratio + edge density → type-specific defaults.
 *   3. Multi-pass corner refinement — detect → correct → re-detect → re-correct.
 *   4. Quality-based best-of-N enhancement — run 2-3 enhancement variants, score each
 *      with variance-of-Laplacian × contrast, pick the best.
 *
 * All stages run on plain ImageData, so the whole pipeline can be moved into a
 * Web Worker without code changes (just message-pass the ImageData buffers).
 *
 * Safety: self-contained. No imports from existing libs.
 */

import { fuseFrames } from './camera';
import {
  classifyDocType,
  computeOutputSize,
  detectCorners,
  enhance,
  imageDataToJpeg,
  qualityScore,
  warpPerspective,
} from './image-processing';
import type {
  Corners,
  DocType,
  EnhanceMode,
  EnhanceOptions,
  PipelineOptions,
  ProcessResult,
} from './types';

/**
 * Run the full smart pipeline on one capture (single frame or burst).
 * Returns the processed result ready to become a ScanPage.
 *
 * @param frame   Single ImageData OR an array of burst frames (multi-frame fusion).
 * @param opts    Pipeline + enhancement options.
 */
export async function processDocument(
  frame: ImageData | ImageData[],
  opts: PipelineOptions,
): Promise<ProcessResult> {
  const maxDim = opts.maxOutputDim ?? 2000;
  const refine = opts.refineCorners !== false;
  const pickBest = opts.pickBestEnhance !== false;

  // 1. Multi-frame fusion (if burst provided).
  const source: ImageData = Array.isArray(frame)
    ? frame.length > 1
      ? fuseFrames(frame)
      : frame[0]
    : frame;

  // Guard: source must have valid dimensions.
  if (!source || source.width < 1 || source.height < 1) {
    throw new Error(`Invalid source image: ${source?.width}x${source?.height}`);
  }

  // 2. Detect corners on the source frame.
  let corners: Corners;
  try {
    corners = detectCorners(source);
  } catch (e) {
    throw new Error(`Edge detection failed: ${e instanceof Error ? e.message : String(e)}`);
  }

  // 3. Compute output size + first perspective correction.
  let { w, h } = computeOutputSize(corners, maxDim);
  let corrected: ImageData;
  try {
    corrected = warpPerspective(source, corners, w, h);
  } catch (e) {
    throw new Error(`Perspective warp failed (out ${w}x${h}): ${e instanceof Error ? e.message : String(e)}`);
  }

  // 4. Multi-pass corner refinement: re-detect on the corrected image,
  //    blend the new corners with the originals (weighted), re-warp.
  if (refine) {
    const refinedCorners = detectCorners(corrected);
    // If re-detection finds corners significantly inside the image (not at borders),
    // the first warp over-cropped; re-warp the SOURCE with refined corners mapped back.
    // Simpler robust approach: if refined detection is well inside the corrected image
    // (margins > 2% on all sides), accept the refined crop as the final.
    const marginX = w * 0.02;
    const marginY = h * 0.02;
    const inside =
      refinedCorners.tl.x > marginX && refinedCorners.tl.y > marginY &&
      refinedCorners.tr.x < w - marginX && refinedCorners.tr.y > marginY &&
      refinedCorners.br.x < w - marginX && refinedCorners.br.y < h - marginY &&
      refinedCorners.bl.x > marginX && refinedCorners.bl.y < h - marginY;
    if (inside) {
      const { w: w2, h: h2 } = computeOutputSize(refinedCorners, maxDim);
      corrected = warpPerspective(corrected, refinedCorners, w2, h2);
      w = w2;
      h = h2;
    }
  }

  // 5. Document-type classification (routing-aware).
  let docType: DocType;
  try {
    docType = classifyDocType(source, corners);
  } catch {
    // classifyDocType is heuristic; if it fails, default to 'unknown' and continue.
    docType = 'unknown';
  }

  // 6. Resolve effective enhancement options (mode 'auto' → type-aware default).
  const effectiveOpts = resolveEnhanceOpts(opts.enhance, docType);

  // 7. Enhancement — either single pass or best-of-N.
  let finalImage: ImageData;
  let bestScore: number;
  try {
    if (pickBest && effectiveOpts.mode === 'auto') {
      // Run magic + bw variants, pick the sharper / higher-contrast one.
      const variants: EnhanceOptions[] = [
        { ...effectiveOpts, mode: 'magic' },
        { ...effectiveOpts, mode: 'bw' },
        { ...effectiveOpts, mode: 'magic', contrast: 10, sharpen: 25 },
      ];
      let best = enhance(corrected, variants[0]);
      bestScore = qualityScore(best);
      for (let i = 1; i < variants.length; i++) {
        const cand = enhance(corrected, variants[i]);
        const s = qualityScore(cand);
        if (s > bestScore) {
          best = cand;
          bestScore = s;
        }
      }
      finalImage = best;
    } else {
      finalImage = enhance(corrected, effectiveOpts);
      bestScore = qualityScore(finalImage);
    }
  } catch (e) {
    throw new Error(`Enhancement failed (corrected ${corrected.width}x${corrected.height}): ${e instanceof Error ? e.message : String(e)}`);
  }

  // 8. Encode to JPEG for preview + storage.
  const processedJpeg = imageDataToJpeg(finalImage, 0.85);

  return {
    corners,
    processedImageData: finalImage,
    processedJpeg,
    width: w,
    height: h,
    qualityScore: bestScore,
    docType,
  };
}

/**
 * Re-process an existing ScanPage when the user adjusts enhancement controls.
 * Reuses the stored original frame + corners (no re-detection), only re-runs
 * enhancement. Fast — used by the UI slider callbacks.
 */
export function reprocessPage(
  original: ImageData,
  corners: Corners,
  opts: EnhanceOptions,
  maxDim = 2000,
): ProcessResult {
  const { w, h } = computeOutputSize(corners, maxDim);
  const corrected = warpPerspective(original, corners, w, h);
  const finalImage = enhance(corrected, opts);
  const processedJpeg = imageDataToJpeg(finalImage, 0.85);
  const score = qualityScore(finalImage);
  const docType: DocType = classifyDocType(original, corners);
  return {
    corners,
    processedImageData: finalImage,
    processedJpeg,
    width: w,
    height: h,
    qualityScore: score,
    docType,
  };
}

/** Resolve 'auto' mode → type-aware concrete mode. */
function resolveEnhanceOpts(opts: EnhanceOptions, docType: DocType): EnhanceOptions {
  if (opts.mode !== 'auto') return opts;
  // For text-heavy receipts/documents → bw is typically best for OCR + legibility.
  // For id/whiteboard/photo → magic color preserves content.
  switch (docType) {
    case 'receipt':    return { ...opts, mode: 'bw' as EnhanceMode, contrast: 10, sharpen: 25 };
    case 'document':   return { ...opts, mode: 'magic' as EnhanceMode, contrast: 5, sharpen: 15 };
    case 'id':         return { ...opts, mode: 'magic' as EnhanceMode, contrast: 10, sharpen: 20 };
    case 'whiteboard': return { ...opts, mode: 'magic' as EnhanceMode, contrast: 15, sharpen: 10 };
    case 'photo':      return { ...opts, mode: 'original' as EnhanceMode, removeShadow: false };
    default:           return { ...opts, mode: 'magic' as EnhanceMode };
  }
}
