/**
 * Document Scanner — PDF input renderer.
 *
 * Renders EVERY page of an uploaded PDF to an ImageData so the scanner
 * pipeline can process each page (edge detect → straighten → enhance).
 *
 * Uses `pdfjs-dist` — which is ALREADY installed in this project (v6.3.289)
 * and already used by 10+ existing PDF tools (pdf-organizer, pdf-merger,
 * pdf-splitter, pdf-crop, pdf-redact, pdf-page-reorder, pdf-metadata,
 * pdf-to-jpg, …). The PDF worker is served locally from /public/pdf-worker.min.mjs
 * (no CDN, PWA/offline-safe — same pattern as every existing PDF tool).
 *
 * This file does NOT add a new dependency. It reuses the project's existing
 * PDF rendering stack for INPUT only. The scanner ENGINE (image processing,
 * edge detection, enhancement, PDF generation) remains 100% hand-written
 * in image-processing.ts / pdf-writer.ts / pipeline.ts.
 *
 * Safety: self-contained new file. Does not modify existing pdf-render.ts.
 */

export interface PdfPageRender {
  imageData: ImageData;
  pageNumber: number;
  width: number;
  height: number;
}

/**
 * Detect whether a File is a PDF (by MIME type or extension).
 */
export function isPdfFile(file: File): boolean {
  return (
    file.type === 'application/pdf' ||
    file.name.toLowerCase().endsWith('.pdf')
  );
}

/**
 * Render ALL pages of a PDF file to an array of ImageData.
 *
 * Each page is rendered at a scale that targets `targetLongEdge` pixels on
 * the long edge (default 2000). This keeps memory bounded for large PDFs
 * while preserving enough resolution for OCR / enhancement.
 *
 * @param file           PDF File object
 * @param targetLongEdge Max pixels on the long edge per page (default 2000)
 * @param onProgress     Optional callback: (currentPage, totalPages) called
 *                       after each page renders. Used to drive the UI
 *                       progress bar.
 */
export async function renderPdfAllPages(
  file: File,
  targetLongEdge = 2000,
  onProgress?: (current: number, total: number) => void,
): Promise<PdfPageRender[]> {
  // Dynamic import — keeps pdf.js out of the initial bundle (same pattern
  // as src/lib/pdf-render.ts and every existing PDF tool client).
  const pdfjs = await import('pdfjs-dist');

  // Use the LOCAL worker served from /public (offline-safe, no CDN).
  const workerUrl = '/pdf-worker.min.mjs';
  if (pdfjs.GlobalWorkerOptions) {
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  }

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(arrayBuffer),
    disableFontFace: false,
    disableRange: true,
    disableStream: true,
  });

  const pdf = await loadingTask.promise;

  if (pdf.numPages === 0) {
    throw new Error('PDF has no pages.');
  }

  const total = pdf.numPages;
  const results: PdfPageRender[] = [];

  try {
    for (let i = 1; i <= total; i++) {
      const page = await pdf.getPage(i);

      // Compute scale so the long edge ≈ targetLongEdge px.
      // Start at scale 1 to read the native viewport, then derive the
      // fitting scale.
      const baseViewport = page.getViewport({ scale: 1 });
      const longEdge = Math.max(baseViewport.width, baseViewport.height);
      const scale = Math.min(2.0, Math.max(0.5, targetLongEdge / longEdge));
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Canvas 2D unavailable for PDF render.');

      // White background so transparent PDF regions render as paper-white.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({
        canvasContext: ctx,
        viewport,
      }).promise;

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      results.push({
        imageData,
        pageNumber: i,
        width: canvas.width,
        height: canvas.height,
      });

      onProgress?.(i, total);

      // Free per-page resources.
      try { page.cleanup(); } catch { /* noop */ }
    }
  } finally {
    // Free document resources (pdfjs-dist v6: cleanup() then destroy()).
    try { await pdf.cleanup(); } catch { /* noop */ }
    try { pdf.destroy?.(); } catch { /* noop */ }
  }

  return results;
}
