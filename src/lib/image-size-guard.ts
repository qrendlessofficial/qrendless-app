/**
 * QREndless — image input size guard (client-side safety net)
 *
 * Purpose: reject image inputs large enough to crash the browser tab before
 * processing starts. A decoded photo costs width x height x 4 bytes of RAM,
 * and pipelines typically hold several copies — a 100 MB image can OOM-kill
 * the tab before any try/catch can run.
 *
 * Guarantees:
 *   - ADD-ONLY safety layer: no engine, no processing logic, no URL/SEO, and
 *     no behavior changes for files under the limit. Files under 50 MB behave
 *     exactly as before.
 *   - Matches the 50 MB per-image convention already used by Image Resizer,
 *     Image Collage, Image Combiner, and Image to PDF.
 *   - Pure function, zero dependencies, O(1) per file — no performance impact.
 *   - 100% client-side: files still never leave the device.
 */

/** Maximum size accepted for a single image input file. */
export const IMAGE_MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB

/**
 * Returns a friendly error string if the file exceeds the per-file image
 * limit, or null when the file is acceptable.
 */
export function imageSizeRejection(sizeBytes: number, fileName?: string): string | null {
  if (sizeBytes <= IMAGE_MAX_FILE_BYTES) return null;
  const name = fileName ? `"${fileName}" ` : '';
  return `${name}is too large (over 50 MB). This limit keeps your browser tab safe from memory crashes — compress or resize the image first, then try again.`;
}
