/**
 * PDF → Image rendering utility (100% browser-based, uses pdf.js)
 * ─────────────────────────────────────────────────────────────────────────────
 * Renders the first page of a PDF file to an ImageData object so jsQR can
 * decode any QR code embedded in the PDF.
 *
 * Used by the QR Expiry Checker to support PDF uploads (print-quality QR codes
 * are often distributed as PDF files).
 *
 * Architecture:
 *   - pdfjs-dist is dynamically imported (only loaded when a PDF is uploaded)
 *     to keep the initial JS bundle small.
 *   - The PDF worker is loaded from a LOCAL copy (/pdf-worker.min.mjs served
 *     from /public — same pattern as the PDF tool clients). Local keeps the
 *     tool fully offline/PWA-capable and removes the third-party CDN
 *     (jsdelivr) dependency.
 *   - The first page is rendered at 2x scale for better QR detection accuracy.
 */


export interface PdfRenderResult {
  imageData: ImageData;
  dataUrl: string;
  width: number;
  height: number;
}

/**
 * Render the first page of a PDF file to ImageData.
 * @param file — The PDF File object
 * @returns ImageData + data URL for preview, or throws on error
 */
export async function renderPdfFirstPage(file: File): Promise<PdfRenderResult> {
  // Dynamic import — keeps pdf.js out of the initial bundle
  const pdfjs = await import('pdfjs-dist');

  // Configure the worker — use the LOCAL worker served from /public
  // (/pdf-worker.min.mjs, same pattern as all PDF tool clients). Local worker
  // keeps this tool fully offline/PWA-capable (works under the service worker)
  // and removes the third-party CDN (jsdelivr) dependency.
  const workerUrl = '/pdf-worker.min.mjs';

  if (pdfjs.GlobalWorkerOptions) {
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  }

  // Read the file as ArrayBuffer
  const arrayBuffer = await file.arrayBuffer();

  // Load the PDF document
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(arrayBuffer),
    // Disable font loading from network (avoids CORS issues)
    disableFontFace: false,
    // Disable range requests (we have the full file already)
    disableRange: true,
    // Disable streaming (we have the full file already)
    disableStream: true,
  });

  const pdf = await loadingTask.promise;

  if (pdf.numPages === 0) {
    throw new Error('PDF has no pages.');
  }

  // Get the first page
  const page = await pdf.getPage(1);

  // Render at 2x scale for better QR detection (PDFs are vector, so scaling
  // up improves QR code resolution without quality loss)
  const viewport = page.getViewport({ scale: 2.0 });

  // Create a canvas to render the PDF page
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not get canvas context for PDF rendering.');
  }

  canvas.width = viewport.width;
  canvas.height = viewport.height;

  // Render the PDF page to the canvas
  const renderContext = {
    canvasContext: ctx,
    viewport: viewport,
  };

  await page.render(renderContext).promise;

  // Extract ImageData for jsQR
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const dataUrl = canvas.toDataURL('image/png');

  // Clean up PDF resources (pdfjs-dist v6: use cleanup(), not destroy())
  try {
    await pdf.cleanup();
  } catch {
    // cleanup() may not exist in all versions — try destroy() as fallback
    try {
      pdf.destroy?.();
    } catch {
      // Silently ignore — the PDF document will be garbage-collected
    }
  }

  return {
    imageData,
    dataUrl,
    width: canvas.width,
    height: canvas.height,
  };
}

/**
 * Check if a file is a PDF based on MIME type or extension.
 */
export function isPdfFile(file: File): boolean {
  return (
    file.type === 'application/pdf' ||
    file.name.toLowerCase().endsWith('.pdf')
  );
}

/**
 * Check if a file is an EPS (Encapsulated PostScript) based on extension.
 * EPS cannot be rendered in the browser — there's no reliable JS EPS parser.
 */
export function isEpsFile(file: File): boolean {
  const name = file.name.toLowerCase();
  return name.endsWith('.eps') || name.endsWith('.ai');
}
