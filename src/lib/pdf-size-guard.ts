/**
 * QREndless — PDF input size guard (client-side safety net)
 *
 * Purpose: reject PDF inputs large enough to blow up the browser tab's memory
 * before processing starts. pdf-lib builds a full JS object graph at roughly
 * 4-10x the file size, so a 150 MB PDF can OOM-kill the tab — an OOM kill
 * cannot be caught by try/catch, so the only safe fix is refusing the input
 * up front with a friendly message.
 *
 * Guarantees:
 *   - ADD-ONLY safety layer: no engine, no processing logic, no URL/SEO, and
 *     no behavior changes for files under the limit. Files under 100 MB behave
 *     exactly as before.
 *   - Pure function, zero dependencies, O(1) per file — no performance impact.
 *   - 100% client-side: files still never leave the device.
 */

/** Maximum size accepted for a single PDF input file. */
export const PDF_MAX_FILE_BYTES = 100 * 1024 * 1024; // 100 MB

/** Maximum combined size for a multi-file batch (merger etc.). */
export const PDF_MAX_TOTAL_BYTES = 300 * 1024 * 1024; // 300 MB

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

/**
 * Returns a friendly error string if the single file exceeds the per-file
 * limit, or null when the file is acceptable.
 */
export function pdfSizeRejection(sizeBytes: number, fileName?: string): string | null {
  if (sizeBytes <= PDF_MAX_FILE_BYTES) return null;
  const name = fileName ? `"${fileName}" ` : '';
  return `${name}is too large (${formatBytes(sizeBytes)}). Maximum is 100 MB per PDF file — this keeps your browser tab safe from memory crashes. Try splitting the file first with the PDF Splitter.`;
}

/**
 * Returns a friendly error string if any file in the batch exceeds the
 * per-file limit, or the combined batch exceeds the total limit, else null.
 * Safe to use for single-file tools as well (a single file under the limit
 * always passes the total check too).
 */
export function pdfBatchSizeRejection(files: Array<{ name: string; size: number }>): string | null {
  for (const f of files) {
    const single = pdfSizeRejection(f.size, f.name);
    if (single) return single;
  }
  if (files.length > 1) {
    const total = files.reduce((sum, f) => sum + f.size, 0);
    if (total > PDF_MAX_TOTAL_BYTES) {
      return `Batch is too large (${formatBytes(total)} total across ${files.length} files). Maximum is 300 MB combined per batch — this keeps your browser tab safe from memory crashes. Process the files in smaller groups.`;
    }
  }
  return null;
}
