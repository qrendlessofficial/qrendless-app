'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import {
  PdfToolWorkspace,
} from '@/components/shared/PdfToolWorkspace';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Code2,
  UploadCloud,
  Download,
  Settings2,
  Zap,
  Shield,
  Globe,
  ArrowRight,
  MousePointerClick,
  FileDown,
  Eye,
  Smartphone,
  Boxes,
  RotateCw,
  FileText,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("Clean HTML", "100% Browser-Based", "No Sign-up Needed",
// "One-Click Download") were removed across Tasks 31 + 33. The STATS BAR
// section that rendered them was also removed below to avoid an empty bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Text Extraction', desc: 'pdf.js reads the text layer of every page in seconds. You get one HTML file with all the words, ready to edit. No waiting, no page reload.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf.js does all the reading inside your browser. No uploads, no tracking, no server copy.', color: 'from-emerald-600 to-emerald-500' },
  { icon: FileText, title: 'Clean HTML', desc: 'The output is plain HTML with paragraph and line breaks kept where the PDF has them. Open it in any editor and change the words.', color: 'from-amber-600 to-amber-500' },
  { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Convert PDFs to HTML on the go.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Blog Posts', desc: 'Turn a PDF report or white paper into a draft blog post. Extract the text, then format and publish on your site.' },
  { icon: Eye, name: 'Web Reading', desc: 'Some PDFs are hard to read on small screens. Convert to HTML so the text reflows to fit any phone or tablet.' },
  { icon: Smartphone, name: 'Email Content', desc: 'Pull text out of a PDF so you can paste it into an email. HTML works in most email apps and keeps the line breaks.' },
  { icon: Code2, name: 'Web Scraping', desc: 'Skip the copy-paste step. Get the text out of a PDF as structured HTML so your script or editor can read it fast.' },
  { icon: Boxes, name: 'Searchable Text', desc: 'PDF text extracted to HTML becomes easy to search, copy, and index. Web pages are easier to search than PDFs.' },
  { icon: FileDown, name: 'Reuse Content', desc: 'Have a PDF brochure or flyer? Pull the text out as HTML and reuse it on a landing page, in a doc, or in a slide deck.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. Any page count works. Your file stays on your device.' },
  { icon: Settings2, title: '2. Extract Text to HTML', desc: 'Click "Convert to HTML". pdf.js reads the text layer of every page and rebuilds each as a clean HTML section.' },
  { icon: FileDown, title: '3. Preview and Download', desc: 'See the extracted text on the page. Click "Download HTML" to save one HTML file with all pages in order.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF to HTML converter free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF to HTML converter work?', a: 'The tool loads your PDF inside your browser using pdf.js. For each page, it calls getTextContent() to read the text and its positions, then rebuilds each page as a clean HTML section. All pages are joined into one HTML file. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All text extraction happens inside your browser using pdf.js. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'Does the HTML keep the original PDF layout?', a: 'Not pixel-perfect. This tool extracts text content into clean HTML. It keeps paragraph and line breaks where the PDF has them, but it does not preserve complex multi-column layouts, fonts, colors, or images. For a pixel-perfect snapshot, use our PDF to JPG tool.' },
  { q: 'What about images and tables in the PDF?', a: 'Images are not extracted — only text. Table text is pulled out in reading order. If the PDF is a scanned image with no real text, the HTML will be empty because there is no text layer inside the PDF.' },
  { q: 'Can I edit the HTML after download?', a: 'Yes. The output is plain HTML with standard tags. Open it in any text editor or HTML editor, change the words, restyle with CSS, and reuse the text in a blog post, email, or web page.' },
  { q: 'Will the tool work on a scanned PDF?', a: 'No. Scanned PDFs are images, not text. This tool reads the text layer that real PDFs have inside. If the PDF is just photos of pages, the text layer is empty and the HTML will be empty. Run an OCR tool first to add a text layer, then use this converter.' },
  { q: 'Will the converter work on my phone?', a: 'Yes. The tool works on any modern browser — desktop, tablet, or phone. It is mobile-first and touch-friendly. Just open the page, pick a PDF, and convert.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Minimal HTML escaper to keep the output file safe and valid.
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Group text items on the same horizontal line, then join lines into paragraphs.
interface TextItemLike {
  str: string;
  transform: number[];
  width: number;
  height: number;
  hasEOL?: boolean;
}

function buildPageHtml(items: TextItemLike[], _pageIndex: number, _pageHeight: number): string {
  const filtered: TextItemLike[] = items.filter((it) => it.str !== '' || it.hasEOL);
  if (filtered.length === 0) return '';

  const sorted = [...filtered].sort((x, y) => {
    const yx = x.transform[5];
    const yy = y.transform[5];
    if (Math.abs(yx - yy) > 2) return yy - yx;
    return x.transform[4] - y.transform[4];
  });

  type Line = { y: number; parts: TextItemLike[] };
  const lines: Line[] = [];
  for (const it of sorted) {
    const y = it.transform[5];
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - y) <= 2) {
      last.parts.push(it);
    } else {
      lines.push({ y, parts: [it] });
    }
  }

  const paragraphs: string[] = [];
  for (const line of lines) {
    const real = line.parts.filter((p) => p.str !== '');
    if (real.length === 0) continue;
    real.sort((a, b) => a.transform[4] - b.transform[4]);
    const text = real.map((p) => p.str).join(' ').replace(/\s+/g, ' ').trim();
    if (!text) continue;
    paragraphs.push(`    <p>${escapeHtml(text)}</p>`);
  }

  if (paragraphs.length === 0) return '';
  return paragraphs.join('\n');
}

function buildFullHtml(title: string, pageSections: string[]): string {
  const safeTitle = escapeHtml(title);
  const body = pageSections
    .map((sec, i) => {
      if (!sec) return '';
      return `  <section>\n    <h2>Page ${i + 1}</h2>\n${sec}\n  </section>`;
    })
    .filter(Boolean)
    .join('\n\n');
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${safeTitle}</title>
  <style>
    body { font: 16px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #1a1a1a; max-width: 760px; margin: 0 auto; padding: 24px 16px 80px; }
    h1 { font-size: 24px; margin: 0 0 8px; }
    .meta { color: #666; font-size: 13px; margin-bottom: 24px; }
    section { margin: 0 0 32px; padding: 0 0 16px; border-bottom: 1px solid #e5e5e5; }
    h2 { font-size: 18px; margin: 0 0 12px; color: #4f46e5; }
    p { margin: 0 0 10px; }
  </style>
</head>
<body>
  <h1>${safeTitle}</h1>
  <p class="meta">Extracted from PDF by QREndless — 100% browser-based PDF to HTML converter. <a href="https://qrendless.pro/pdf-to-html/">Open tool</a>.</p>
${body}
</body>
</html>
`;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfToHtmlClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [htmlBlobUrl, setHtmlBlobUrl] = useState<string | null>(null);
  const [htmlSize, setHtmlSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [hasResult, setHasResult] = useState<boolean>(false);
  const [previewRotation, setPreviewRotation] = useState<number>(0);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [rotations, setRotations] = useState<Record<number, number>>({});
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const htmlBlobUrlRef = useRef<string | null>(null);

  // Derived: the primary file for preview (first in the array)
  const originalFile = files[0] ?? null;
  const originalSize = files.reduce((s, f) => s + f.size, 0);

  useEffect(() => { htmlBlobUrlRef.current = htmlBlobUrl; }, [htmlBlobUrl]);
  useEffect(() => {
    return () => {
      if (htmlBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(htmlBlobUrlRef.current);
    };
  }, []);

  // ─── Add files (bulk support — append to array) ───
  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const pdfs = Array.from(newFiles).filter(
      (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
    );
    if (pdfs.length === 0) {
      setError('Please pick PDF files (.pdf).');
      return;
    }
    setError(null);
    setIsProcessing(false);
    setHasResult(false);
    setProgress(0);
    setProgressLabel('');
    setPreviewRotation(0);
    setPageCount(null);
    setRotations({});
    if (htmlBlobUrlRef.current && htmlBlobUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(htmlBlobUrlRef.current);
      htmlBlobUrlRef.current = null;
    }
    setHtmlBlobUrl(null);
    setHtmlSize(0);
    setFiles((prev) => [...prev, ...pdfs]);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  }, []);

  // ─── Render first page of EACH uploaded PDF to its own canvas (single + bulk) ───
  useEffect(() => {
    let cancelled = false;
    async function renderAllPreviews() {
      if (files.length === 0) return;
      try {
        const pdfjs = await import('pdfjs-dist');
        // @ts-expect-error – worker URL is fine at runtime
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        for (let i = 0; i < files.length; i += 1) {
          if (cancelled) return;
          const f = files[i];
          const canvas = (i === 0 && files.length === 1)
            ? previewCanvasRef.current
            : document.querySelector<HTMLCanvasElement>(`canvas[data-file-idx="${i}"]`);
          if (!canvas) continue;
          try {
            const buf = await f.arrayBuffer();
            const doc = await pdfjs.getDocument({ data: buf }).promise;
            if (cancelled) return;
            if (i === 0) setPageCount(doc.numPages);
            const page = await doc.getPage(1);
            const ctx = canvas.getContext('2d');
            if (!ctx || cancelled) continue;
            const targetWidth = 120;
            const viewportBase = page.getViewport({ scale: 1 });
            const scale = targetWidth / viewportBase.width;
            const viewport = page.getViewport({ scale });
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            canvas.style.maxWidth = '100%';
            canvas.style.maxHeight = '100%';
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvasContext: ctx, viewport }).promise;
          } catch {
            // skip files that fail to render
          }
        }
      } catch {
        // pdfjs failed to load
      }
    }
    renderAllPreviews();
    return () => { cancelled = true; };
  }, [files]);

  // ─── File input + drag/drop + paste handlers (bulk) ───
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) addFiles(e.target.files);
    e.target.value = '';
  }, [addFiles]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) addFiles(e.dataTransfer.files);
  }, [addFiles]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const pasted: File[] = [];
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        if (it.kind === 'file') {
          const file = it.getAsFile();
          if (file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
            pasted.push(file);
          }
        }
      }
      if (pasted.length > 0) {
        addFiles(pasted);
        e.preventDefault();
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [addFiles]);

  // ─── Convert: read text from every page, build HTML (single → .html, bulk → .zip) ───
  const handleConvert = useCallback(async () => {
    if (files.length === 0) return;
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDFs...');
    if (htmlBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(htmlBlobUrlRef.current);
    setHtmlBlobUrl(null);
    setHtmlSize(0);
    setHasResult(false);
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const results: { name: string; html: string }[] = [];
      const total = files.length;
      for (let fi = 0; fi < total; fi += 1) {
        const f = files[fi];
        const baseName = (f.name.replace(/\.[^.]+$/, '') || 'pdf').slice(0, 60).replace(/[^\w-]+/g, '_') || 'pdf';
        setProgressLabel(`Reading ${f.name}...`);
        const buf = await f.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
        const pdf = await loadingTask.promise;
        const numPages = pdf.numPages;
        const sections: string[] = [];
        for (let i = 1; i <= numPages; i += 1) {
          setProgressLabel(`Reading page ${i} of ${numPages} in ${f.name}...`);
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale: 1 });
          const textContent = await page.getTextContent();
          const items = (textContent.items as unknown as TextItemLike[]) || [];
          const sectionHtml = buildPageHtml(items, i, viewport.height);
          sections.push(sectionHtml);
          try { await page.cleanup(); } catch { /* ignore */ }
          setProgress(Math.round((((fi + i / numPages) / total) * 90)));
        }
        try { await pdf.cleanup(); } catch { /* ignore */ }
        const fullHtml = buildFullHtml(baseName, sections);
        results.push({ name: `${baseName}.html`, html: fullHtml });
      }
      setProgressLabel('Building output file...');
      let blob: Blob;
      if (results.length === 1) {
        blob = new Blob([results[0].html], { type: 'text/html;charset=utf-8' });
      } else {
        const JSZip = (await import('jszip')).default;
        const zip = new JSZip();
        for (const r of results) {
          zip.file(r.name, r.html);
        }
        const zipBytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
        blob = new Blob([zipBytes.slice().buffer], { type: 'application/zip' });
      }
      const url = URL.createObjectURL(blob);
      htmlBlobUrlRef.current = url;
      setHtmlBlobUrl(url);
      setHtmlSize(blob.size);
      setProgress(100);
      setProgressLabel('Done!');
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while extracting text. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [files]);

  // ─── Download the HTML (single) or ZIP (bulk) ───
  const handleDownload = useCallback(() => {
    if (!htmlBlobUrl || files.length === 0) return;
    const a = document.createElement('a');
    const baseName = files[0].name.replace(/\.[^.]+$/, '') || 'pdf';
    const isBulk = files.length > 1;
    a.href = htmlBlobUrl;
    a.download = isBulk ? `${baseName}-html-bulk.zip` : `${baseName}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [htmlBlobUrl, files]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (htmlBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(htmlBlobUrlRef.current);
    htmlBlobUrlRef.current = null;
    setFiles([]);
    setHtmlBlobUrl(null);
    setHtmlSize(0);
    setError(null);
    setProgress(0);
    setProgressLabel('');
    setHasResult(false);
    setIsProcessing(false);
    setPreviewRotation(0);
    setPageCount(null);
    setRotations({});
  }, []);

  // ─── Remove a single file from the bulk list ───
  const removeFile = useCallback((idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (gold-standard small-size pattern from PDF Compressor)
            ═══════════════════════════════════════════════════════════════════ */}
        {!originalFile && (
          <PdfToolHero
            icon={<Code2 className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF to HTML Converter"
            tagline="Extract text content from PDF pages into clean HTML. One file, all pages in order. 100% browser-based — your PDF never leaves your device."
          />
        )}

        {/* SECTION 2: STATS BAR removed per user request — all 4 stat entries
            were removed across Tasks 31 + 33, leaving an empty MARKETING_STATS
            array. Removing the whole block to avoid an empty stats bar. */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={originalFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!originalFile ? (
                <div className="max-w-2xl mx-auto">
                  {/* ── UPLOAD DROPZONE (ilovepdf pattern) ── */}
                  <PdfUploadDropzone
                    fileInputRef={fileInputRef}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onFileInput={handleFileInput}
                    dragOver={dragOver}
                    isProcessing={isProcessing}
                    error={error}
                    ariaLabel="Upload a PDF: click, drag and drop, or paste from clipboard"
                    accept="application/pdf,.pdf"
                    multiple
                    buttonLabel="Select PDF files"
                  />
                </div>
              ) : hasResult ? (
                /* ── RESULT CARD (green emerald success card) ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your HTML is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {files.length > 1 ? `${files.length} PDFs → ZIP` : `${files.length} PDF → HTML`} · {formatBytes(htmlSize)}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          <Download className="h-4 w-4" /> {files.length > 1 ? 'Download ZIP' : 'Download HTML'}
                        </Button>
                      </div>
                      <div className="grid grid-cols-3 gap-2 sm:gap-3">
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">PDFs</div>
                          <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{files.length}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">Input size</div>
                          <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{formatBytes(originalSize)}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/40">
                          <div className="text-[10px] text-emerald-700 dark:text-emerald-300 mb-0.5">Output</div>
                          <div className="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">{formatBytes(htmlSize)}</div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-emerald-500/20">
                        <Button
                          variant="outline"
                          onClick={handleReset}
                          className="rounded-full px-5 py-2.5 h-auto"
                        >
                          <RotateCw className="h-3.5 w-3.5" /> Start over
                        </Button>
                        <a
                          href="/"
                          className="text-xs sm:text-sm text-muted-foreground hover:text-foreground underline underline-offset-4"
                        >
                          Back to home
                        </a>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                /* ── SPLIT-VIEW DASHBOARD with LEFT NAV RAIL (ilovepdf.com style) ── */
                <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                  {/* LEFT NAV RAIL — shared component, all 22 PDF tools */}
                  <PdfToolNavRail activeHref="/pdf-to-html/" />
                  {/* WORKSPACE — existing split-view */}
                  <div className="flex-1 min-w-0 compressor-workspace">
                  {/* Scoped style: flat (no curve) + ALL page scroll locked + hidden scrollbar (full scroll feel) + hide divider line */}
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .compressor-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    /* Constrain the grid + left pane to viewport height so the bulk grid scrolls internally instead of growing + breaking the layout */
                    .compressor-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                    .compressor-workspace > div > div:first-child,
                    .compressor-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    /* COMPLETELY hide ALL scrollbars — full page scroll feel (scroll works via mouse/touch, ZERO visible bar anywhere) */
                    *::-webkit-scrollbar,
                    html::-webkit-scrollbar,
                    body::-webkit-scrollbar,
                    main::-webkit-scrollbar,
                    .compressor-workspace *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    *, html, body, main, .compressor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    /* Left pane uses full page scroll (whole area scrolls, no bar) */
                    .compressor-workspace [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                  `}</style>
                  {/* Persistent file input — always in DOM so "Add more PDFs" works post-upload */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    multiple
                    onChange={handleFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="PDF to HTML"
                    icon={<Code2 className="h-5 w-5" />}
                    headerBadge={
                      <button
                        type="button"
                        onClick={handleReset}
                        className="group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                        Back
                      </button>
                    }
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                        {files.length === 1 ? (
                          /* ── SINGLE FILE: 1 big preview card + rotate + Add more (centered) ── */
                          <div className="flex-1 flex flex-col items-center justify-center gap-3 py-2 min-h-full">
                            <div className="group/card relative rounded-none bg-white dark:bg-slate-900 shadow-[0_8px_30px_rgba(34,36,212,0.12)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.4)] overflow-hidden w-full max-w-[200px] border border-indigo-100 dark:border-slate-700">
                              <div className="relative bg-slate-50 dark:bg-slate-800 flex items-center justify-center p-3" style={{ minHeight: '160px', maxHeight: '240px', overflow: 'hidden' }}>
                                <canvas
                                  ref={previewCanvasRef}
                                  data-file-idx={0}
                                  className="bg-white rounded-none shadow-sm border border-slate-200 dark:border-slate-600"
                                  style={{ maxWidth: '100%', maxHeight: '200px', transform: `rotate(${previewRotation}deg)`, transition: 'transform 0.3s ease' }}
                                />
                                {pageCount != null && pageCount > 0 ? (
                                  <span className="absolute top-2 left-2 inline-flex items-center justify-center h-6 min-w-6 px-1.5 rounded-full bg-primary text-primary-foreground text-[11px] font-bold tabular-nums">
                                    {pageCount}
                                  </span>
                                ) : null}
                                <button
                                  type="button"
                                  onClick={() => removeFile(0)}
                                  className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-none bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-700 opacity-0 group-hover/card:opacity-100 transition-opacity hover:bg-white hover:text-red-500"
                                  aria-label={`Remove ${originalFile.name}`}
                                >
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                </button>
                              </div>
                              <div className="px-4 py-2.5 text-center">
                                <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate" title={originalFile.name}>{originalFile.name}</p>
                                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                                  {formatBytes(originalSize)}
                                  {pageCount != null ? ` · ${pageCount} page${pageCount === 1 ? '' : 's'}` : ''}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setPreviewRotation((r) => (r + 90) % 360)}
                                className="inline-flex items-center gap-1.5 rounded-none border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 hover:border-white/50 transition-colors backdrop-blur-sm"
                                aria-label="Rotate preview"
                              >
                                <RotateCw className="h-3.5 w-3.5" /> Rotate
                              </button>
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="inline-flex items-center gap-1.5 rounded-none border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 hover:border-white/50 transition-colors backdrop-blur-sm"
                              >
                                <UploadCloud className="h-3.5 w-3.5" /> Add more PDFs
                              </button>
                            </div>
                          </div>
                        ) : (
                          /* ── BULK: grid of equal cards — each card has its OWN canvas + per-card rotate ── */
                          <div className="flex flex-col min-h-0">
                            {/* Grid of equal file cards — with number badge (matches compressor) */}
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                              {files.map((f, idx) => (
                                <div key={idx} className="group/card relative rounded-none bg-white dark:bg-slate-900 shadow-md overflow-hidden border border-indigo-100 dark:border-slate-700 flex flex-col">
                                  {/* Thumbnail — real PDF page render for EVERY card */}
                                  <div className="relative bg-slate-50 dark:bg-slate-800 flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                                    <canvas
                                      data-file-idx={idx}
                                      className="bg-white rounded-none shadow-sm border border-slate-200 dark:border-slate-600"
                                      style={{ maxWidth: '100%', maxHeight: '100%', transform: `rotate(${(rotations[idx] ?? 0)}deg)`, transition: 'transform 0.3s ease' }}
                                    />
                                    {/* Number badge (top-left) — same as compressor */}
                                    <span className="absolute top-1 left-1 inline-flex items-center justify-center h-5 min-w-5 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold tabular-nums">
                                      {idx + 1}
                                    </span>
                                    {/* Hover controls: per-card rotate + remove (top-right) */}
                                    <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover/card:opacity-100 transition-opacity">
                                      <button
                                        type="button"
                                        onClick={() => setRotations((prev) => ({ ...prev, [idx]: ((prev[idx] ?? 0) + 90) % 360 }))}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-700 hover:bg-white hover:text-primary"
                                        aria-label={`Rotate ${f.name}`}
                                      >
                                        <RotateCw className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => removeFile(idx)}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-700 hover:bg-white hover:text-red-500"
                                        aria-label={`Remove ${f.name}`}
                                      >
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                      </button>
                                    </div>
                                  </div>
                                  {/* Filename footer */}
                                  <div className="px-2 py-1">
                                    <p className="text-[11px] font-medium text-slate-700 dark:text-slate-200 truncate" title={f.name}>{f.name}</p>
                                    <p className="text-[10px] text-slate-400 dark:text-slate-500">{formatBytes(f.size)}</p>
                                  </div>
                                </div>
                              ))}
                              {/* Add more card — box type, SAME SIZE/structure as PDF cards (thumbnail area + footer) */}
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="group/card relative rounded-none border-2 border-dashed border-white/30 bg-white/5 hover:bg-white/10 hover:border-white/50 transition-colors text-white/70 hover:text-white flex flex-col"
                              >
                                <div className="relative flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                                  <div className="flex flex-col items-center gap-1">
                                    <UploadCloud className="h-5 w-5" />
                                    <span className="text-[10px] font-semibold">Add more</span>
                                  </div>
                                </div>
                                <div className="px-2 py-1">
                                  <p className="text-[11px] font-medium text-transparent select-none">.</p>
                                  <p className="text-[10px] text-transparent select-none">.</p>
                                </div>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* Informational always-selected button rows (mirrors compressor pattern visually) */}
                        <button
                          type="button"
                          onClick={() => {}}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors last:border-b-0 -mx-1 bg-primary/5"
                          aria-pressed={true}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">HTML output</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">One HTML file per PDF with all pages in order</p>
                          </div>
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {}}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors last:border-b-0 -mx-1 bg-primary/5"
                          aria-pressed={true}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">Text layer only</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Line breaks kept, images not extracted</p>
                          </div>
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {}}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors last:border-b-0 -mx-1 bg-primary/5"
                          aria-pressed={true}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">Per-page sections</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Each page becomes a section with a Page N heading</p>
                          </div>
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                          </div>
                        </button>
                      </div>
                    }
                    actionLabel={files.length > 1 ? `Convert ${files.length} PDFs to HTML` : 'Convert to HTML'}
                    onAction={handleConvert}
                    isProcessing={isProcessing}
                    progress={isProcessing ? progress : null}
                    actionHint={isProcessing && progressLabel ? progressLabel : '100% browser-based · No upload to server'}
                  />
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                </div>
                </div>
              )}
          </div>
        </section>

        {!originalFile && (<>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Features</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Why Pick Our PDF to HTML Tool
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Clean output, real privacy, fast extraction, all in one place. No signup, no watermark, no limits. 100% browser-based.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {FEATURE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <Card key={card.title} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-3 sm:p-5">
                      <div className={`inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-gradient-to-br ${card.color} text-white shadow-sm mb-2 sm:mb-3`}>
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{card.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{card.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 5: HOW IT WORKS
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="how-it-works" className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">How It Works</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Extract PDF Text to HTML in 3 Steps
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              {HOW_IT_WORKS.map((step, i) => {
                const Icon = step.icon;
                return (
                  <Card key={i} className="border-border/40">
                    <CardContent className="p-4 sm:p-5">
                      <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2 sm:mb-3">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{step.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{step.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6: USE CASES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Use Cases</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Turn PDFs into HTML for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From blog drafts to email content to web pages — get text out of any PDF.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {USE_CASES.map((uc) => {
                const Icon = uc.icon;
                return (
                  <Card key={uc.name} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60 shrink-0">
                          <Icon className="h-4 w-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-xs sm:text-sm font-bold text-foreground">{uc.name}</h3>
                          <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed mt-1">{uc.desc}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7.5: COMPLETE A-TO-Z GUIDE (long-form SEO content)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to PDF to HTML conversion">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  PDF to HTML: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about pulling text out of a PDF as clean HTML — how text extraction works, when it shines, and when it does not.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF to HTML Converter?</h3>
                <p>
                  A <strong>PDF to HTML converter</strong> is a tool that reads the text layer
                  inside a PDF file and rebuilds it as a clean HTML page you can open in any
                  browser, edit in any text editor, or paste into a CMS. Instead of taking a
                  screenshot of each page, the tool reaches into the PDF and pulls out the actual
                  words along with their layout positions.
                </p>
                <p>
                  Think of it as a translator. You give the tool a PDF and it hands you back an
                  HTML file with the same paragraphs, line breaks, and reading order — wrapped in
                  standard tags like <code>&lt;p&gt;</code> and <code>&lt;br&gt;</code>. Nothing is
                  uploaded. Nothing is sent to a server. The text is extracted inside your
                  browser with the open-source pdf.js library.
                </p>

                <h3>Why Use Our Free PDF to HTML Converter?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Clean, editable HTML output.</strong> The tool produces plain HTML
                    with standard tags. Open it in any browser to read, or in any editor (VS Code,
                    Sublime, Notion) to change words, restyle with CSS, and reuse the text in a
                    blog post, email, or web page.
                  </li>
                  <li>
                    <strong>Reading order preserved.</strong> The tool uses pdf.js to read every
                    text run along with its position, then groups them into lines and paragraphs
                    in the order they appear on the page. The result reads like the original.
                  </li>
                  <li>
                    <strong>Every page in one file.</strong> Drop a 1-page or a 200-page PDF and
                    the tool joins every page into a single HTML file. Page breaks are marked with
                    a comment so you can split them later if you need to.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No
                    PDF is ever uploaded to a server. All extraction happens inside your browser
                    with pdf.js — perfect for sensitive contracts, NDAs, and bank statements.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Convert as many PDFs as you want. No
                    watermarks. No daily limits. No hidden fees. The tool is free forever for
                    everyone.
                  </li>
                </ul>

                <h3>How PDF to HTML Conversion Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the open-source <strong>pdf.js</strong> library
                  from Mozilla, the same engine that powers the Firefox PDF viewer. When you click
                  Convert, the tool does four things for every page:
                </p>
                <p>
                  First, pdf.js parses the PDF structure and loads one page into memory. Second,
                  it calls <code>getTextContent()</code> on that page, which returns a list of
                  every text run with its position, font size, and style. Third, the tool groups
                  these runs into lines by matching their vertical position, then sorts the lines
                  top-to-bottom and left-to-right to get reading order. Fourth, it wraps each
                  line in <code>&lt;p&gt;</code> tags and writes the result into one HTML file.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF never leaves your
                  device. That means your contracts, financial statements, medical records, or
                  legal documents stay completely private — perfect for sensitive material you do
                  not want to send through a cloud converter.
                </p>

                <h3>Step-by-Step: Using the PDF to HTML Converter</h3>
                <p>Follow these four steps to pull the text out of any PDF:</p>
                <ol>
                  <li>
                    <strong>Upload your PDF.</strong> Click the drop zone and pick a PDF file,
                    drag and drop the file onto the zone, or paste a PDF from your clipboard with
                    Ctrl/Cmd + V. The page count and file size appear below the drop zone.
                  </li>
                  <li>
                    <strong>Click Convert to HTML.</strong> Watch the progress bar move page by
                    page (Extracting text from page 5 of 30…). The tool pulls every text run out
                    of every page, sorts them into reading order, and wraps them in clean HTML.
                  </li>
                  <li>
                    <strong>Preview the HTML.</strong> See a preview of the extracted text below
                    the drop zone. Scroll through to confirm the paragraphs read in the right
                    order and the line breaks look right.
                  </li>
                  <li>
                    <strong>Click Download HTML.</strong> Save the file to your device. Open it
                    in any browser to read, or in any text editor to change the words, restyle
                    with CSS, or paste the content into your blog or CMS.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF to HTML Conversion</h3>
                <p>Here are three real jobs where a PDF to HTML converter saves hours of work:</p>
                <ul>
                  <li>
                    <strong>A 30-page research report for a blog post.</strong> A blogger finds a
                    30-page industry PDF report and wants to quote key paragraphs in a blog post.
                    Instead of re-typing each quote by hand, they drop the PDF in, click Convert,
                    and copy the relevant paragraphs straight out of the HTML. They credit the
                    source and publish in minutes.
                  </li>
                  <li>
                    <strong>A 10-page contract for a client email.</strong> A freelancer needs to
                    pull the key terms out of a 10-page contract and email them to a client in
                    plain text. They drop the PDF in, click Convert, and copy the relevant
                    paragraphs into the email body so the client can read on any device.
                  </li>
                  <li>
                    <strong>A 50-page product manual for a help center.</strong> A support lead
                    wants to move a 50-page product manual into the company help center as
                    searchable HTML. They drop the PDF in, click Convert, copy the HTML into the
                    CMS, fix the heading levels, and publish — no re-typing required.
                  </li>
                </ul>

                <h3>Who Uses a PDF to HTML Converter? Industries and Roles</h3>
                <p>Lots of people need to pull text out of PDFs. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Bloggers &amp; content marketers.</strong> Writers pull quotes,
                    statistics, and key paragraphs out of PDF reports, white papers, and research
                    papers so they can drop them into blog posts, newsletters, and social copy.
                  </li>
                  <li>
                    <strong>Legal &amp; compliance.</strong> Lawyers and paralegals pull
                    paragraphs out of contracts, court filings, and regulations so they can quote
                    them in briefs, redline them in edits, or paste them into case management
                    systems.
                  </li>
                  <li>
                    <strong>Students &amp; researchers.</strong> Students pull quotes and
                    citations out of PDF textbooks, journal articles, and lecture notes so they
                    can drop them into essays, slide decks, and research notes.
                  </li>
                  <li>
                    <strong>Help center &amp; docs teams.</strong> Technical writers move product
                    manuals, user guides, and policy documents out of PDF form into a CMS as
                    searchable, editable HTML.
                  </li>
                  <li>
                    <strong>Web &amp; email marketers.</strong> Marketers turn PDF press
                    releases, case studies, and one-pagers into HTML they can paste into email
                    campaigns and landing pages where PDFs do not display natively.
                  </li>
                </ul>

                <h3>PDF to HTML Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about converting PDFs to HTML. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>PDF</strong></dt>
                    <dd>Portable Document Format. A file format from Adobe that preserves layout,
                    fonts, and images across any device. PDFs contain a text layer (the actual
                    words) and a visual layer (how those words are drawn on the page).</dd>
                  </div>
                  <div>
                    <dt><strong>HTML</strong></dt>
                    <dd>HyperText Markup Language. The standard markup language for web pages.
                    HTML wraps content in tags like &lt;p&gt; for paragraphs and &lt;br&gt; for
                    line breaks. Browsers read HTML and render it as a styled web page.</dd>
                  </div>
                  <div>
                    <dt><strong>Text Layer</strong></dt>
                    <dd>The actual words stored inside a PDF, separate from how they are drawn on
                    the page. Real PDFs have a text layer you can search and copy. Scanned PDFs
                    are just photos of pages and have no text layer.</dd>
                  </div>
                  <div>
                    <dt><strong>Reading Order</strong></dt>
                    <dd>The order in which text is read on a page, usually top-to-bottom and
                    left-to-right (in English). The tool rebuilds reading order by sorting text
                    runs by their vertical and horizontal positions on the page.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf.js</strong></dt>
                    <dd>An open-source JavaScript library from Mozilla that parses and renders
                    PDF files inside a browser. We use it to read the text layer out of each PDF
                    page without sending the file to a server.</dd>
                  </div>
                  <div>
                    <dt><strong>Scanned PDF</strong></dt>
                    <dd>A PDF made by scanning physical pages into images. The result is a PDF
                    full of photos of pages, with no real text layer inside. Our tool cannot
                    extract text from a scanned PDF because there is no text to extract.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your extracted HTML will read clean and look right:</p>
                <ul>
                  <li>
                    <strong>Start with a real PDF, not a scan.</strong> The tool reads the text
                    layer inside the PDF. If the PDF is just photos of pages (a scan), there is no
                    text to extract. Run an OCR tool first to add a text layer, then convert.
                  </li>
                  <li>
                    <strong>Test on a small PDF first.</strong> Drop a 3-page PDF, run the tool,
                    and check the output. Confirm the paragraphs read in the right order and the
                    line breaks look right before you run a 100-page document through.
                  </li>
                  <li>
                    <strong>Expect clean text, not pixel-perfect layout.</strong> The tool
                    rebuilds text in reading order, but it does not preserve fonts, colors,
                    columns, or images. If you need a faithful picture of the page, use our PDF
                    to JPG tool instead.
                  </li>
                  <li>
                    <strong>Clean the HTML in your editor.</strong> The output is plain HTML
                    with standard tags. Open it in VS Code or another editor, fix any heading
                    levels, join broken paragraphs, and apply your own CSS to match your site.
                  </li>
                  <li>
                    <strong>Watch for column layouts.</strong> Multi-column PDFs (like magazines
                    and newsletters) may extract in the wrong reading order because pdf.js reads
                    position-by-position, not column-by-column. Re-order the paragraphs in your
                    editor if needed.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most PDF to HTML problems:</p>
                <ul>
                  <li>
                    <strong>Expecting pixel-perfect output.</strong> The tool pulls out the text
                    layer, not the visual layout. Fonts, colors, images, columns, and page
                    breaks are not preserved. If you need a faithful picture, use PDF to JPG.
                  </li>
                  <li>
                    <strong>Trying to convert a scanned PDF.</strong> A scanned PDF has no text
                    layer — it is just photos of pages. The HTML will be empty. Run an OCR tool
                    first to add a text layer, then convert.
                  </li>
                  <li>
                    <strong>Forgetting to clean the HTML.</strong> The raw output may have odd
                    line breaks from the PDF layout. Open the file in an editor and fix the
                    paragraphs before you publish.
                  </li>
                  <li>
                    <strong>Expecting images to come along.</strong> The tool extracts text only.
                    Images inside the PDF are not pulled out. If you need the images too, take
                    screenshots or use PDF to JPG, then add the images to your HTML by hand.
                  </li>
                </ul>

                <h3>PDF to HTML vs PDF to JPG</h3>
                <p>
                  A <strong>PDF to HTML</strong> converter pulls the actual text layer out of
                  the PDF so you can edit the words, search them, and reuse them in a blog,
                  email, or doc. The trade-off is that layout, fonts, colors, and images are
                  not preserved — you get clean text but not a faithful picture of the page.
                  This tool is best when you need the words themselves.
                </p>
                <p>
                  A <strong>PDF to JPG</strong> converter keeps the visual look of every page
                  intact, including fonts, images, and layout. The trade-off is that the text
                  inside the JPG is locked — you cannot edit it, search it, or copy it. Use PDF
                  to HTML when you need the words; use PDF to JPG when you need a faithful
                  picture of the page. Most writers and marketers use both tools together —
                  HTML for the words, JPG for the visual reference.
                </p>

                <h3>Ready to Convert Your PDF to HTML?</h3>
                <p>
                  You now know what a PDF to HTML converter is, how pdf.js pulls the text layer
                  out inside your browser, who uses it, and what mistakes to avoid. The next step
                  is to try it yourself. Open the tool above, drop your PDF onto the upload zone,
                  click Convert to HTML, and download the result. In a few seconds you will have
                  a single HTML file with every page of your PDF as clean, editable text. It is
                  free, private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF to HTML converter above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7.5: COMPLETE A-TO-Z GUIDE (long-form SEO content)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to PDF to HTML conversion">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  PDF to HTML: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about pulling text out of a PDF as clean HTML — how text extraction works, when it shines, and when it does not.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF to HTML Converter?</h3>
                <p>
                  A <strong>PDF to HTML converter</strong> is a tool that reads the text layer
                  inside a PDF file and rebuilds it as a clean HTML page you can open in any
                  browser, edit in any text editor, or paste into a CMS. Instead of taking a
                  screenshot of each page, the tool reaches into the PDF and pulls out the actual
                  words along with their layout positions.
                </p>
                <p>
                  Think of it as a translator. You give the tool a PDF and it hands you back an
                  HTML file with the same paragraphs, line breaks, and reading order — wrapped in
                  standard tags like <code>&lt;p&gt;</code> and <code>&lt;br&gt;</code>. Nothing is
                  uploaded. Nothing is sent to a server. The text is extracted inside your
                  browser with the open-source pdf.js library.
                </p>

                <h3>Why Use Our Free PDF to HTML Converter?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Clean, editable HTML output.</strong> The tool produces plain HTML
                    with standard tags. Open it in any browser to read, or in any editor (VS Code,
                    Sublime, Notion) to change words, restyle with CSS, and reuse the text in a
                    blog post, email, or web page.
                  </li>
                  <li>
                    <strong>Reading order preserved.</strong> The tool uses pdf.js to read every
                    text run along with its position, then groups them into lines and paragraphs
                    in the order they appear on the page. The result reads like the original.
                  </li>
                  <li>
                    <strong>Every page in one file.</strong> Drop a 1-page or a 200-page PDF and
                    the tool joins every page into a single HTML file. Page breaks are marked with
                    a comment so you can split them later if you need to.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No
                    PDF is ever uploaded to a server. All extraction happens inside your browser
                    with pdf.js — perfect for sensitive contracts, NDAs, and bank statements.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Convert as many PDFs as you want. No
                    watermarks. No daily limits. No hidden fees. The tool is free forever for
                    everyone.
                  </li>
                </ul>

                <h3>How PDF to HTML Conversion Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the open-source <strong>pdf.js</strong> library
                  from Mozilla, the same engine that powers the Firefox PDF viewer. When you click
                  Convert, the tool does four things for every page:
                </p>
                <p>
                  First, pdf.js parses the PDF structure and loads one page into memory. Second,
                  it calls <code>getTextContent()</code> on that page, which returns a list of
                  every text run with its position, font size, and style. Third, the tool groups
                  these runs into lines by matching their vertical position, then sorts the lines
                  top-to-bottom and left-to-right to get reading order. Fourth, it wraps each
                  line in <code>&lt;p&gt;</code> tags and writes the result into one HTML file.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF never leaves your
                  device. That means your contracts, financial statements, medical records, or
                  legal documents stay completely private — perfect for sensitive material you do
                  not want to send through a cloud converter.
                </p>

                <h3>Step-by-Step: Using the PDF to HTML Converter</h3>
                <p>Follow these four steps to pull the text out of any PDF:</p>
                <ol>
                  <li>
                    <strong>Upload your PDF.</strong> Click the drop zone and pick a PDF file,
                    drag and drop the file onto the zone, or paste a PDF from your clipboard with
                    Ctrl/Cmd + V. The page count and file size appear below the drop zone.
                  </li>
                  <li>
                    <strong>Click Convert to HTML.</strong> Watch the progress bar move page by
                    page (Extracting text from page 5 of 30…). The tool pulls every text run out
                    of every page, sorts them into reading order, and wraps them in clean HTML.
                  </li>
                  <li>
                    <strong>Preview the HTML.</strong> See a preview of the extracted text below
                    the drop zone. Scroll through to confirm the paragraphs read in the right
                    order and the line breaks look right.
                  </li>
                  <li>
                    <strong>Click Download HTML.</strong> Save the file to your device. Open it
                    in any browser to read, or in any text editor to change the words, restyle
                    with CSS, or paste the content into your blog or CMS.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF to HTML Conversion</h3>
                <p>Here are three real jobs where a PDF to HTML converter saves hours of work:</p>
                <ul>
                  <li>
                    <strong>A 30-page research report for a blog post.</strong> A blogger finds a
                    30-page industry PDF report and wants to quote key paragraphs in a blog post.
                    Instead of re-typing each quote by hand, they drop the PDF in, click Convert,
                    and copy the relevant paragraphs straight out of the HTML. They credit the
                    source and publish in minutes.
                  </li>
                  <li>
                    <strong>A 10-page contract for a client email.</strong> A freelancer needs to
                    pull the key terms out of a 10-page contract and email them to a client in
                    plain text. They drop the PDF in, click Convert, and copy the relevant
                    paragraphs into the email body so the client can read on any device.
                  </li>
                  <li>
                    <strong>A 50-page product manual for a help center.</strong> A support lead
                    wants to move a 50-page product manual into the company help center as
                    searchable HTML. They drop the PDF in, click Convert, copy the HTML into the
                    CMS, fix the heading levels, and publish — no re-typing required.
                  </li>
                </ul>

                <h3>Who Uses a PDF to HTML Converter? Industries and Roles</h3>
                <p>Lots of people need to pull text out of PDFs. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Bloggers &amp; content marketers.</strong> Writers pull quotes,
                    statistics, and key paragraphs out of PDF reports, white papers, and research
                    papers so they can drop them into blog posts, newsletters, and social copy.
                  </li>
                  <li>
                    <strong>Legal &amp; compliance.</strong> Lawyers and paralegals pull
                    paragraphs out of contracts, court filings, and regulations so they can quote
                    them in briefs, redline them in edits, or paste them into case management
                    systems.
                  </li>
                  <li>
                    <strong>Students &amp; researchers.</strong> Students pull quotes and
                    citations out of PDF textbooks, journal articles, and lecture notes so they
                    can drop them into essays, slide decks, and research notes.
                  </li>
                  <li>
                    <strong>Help center &amp; docs teams.</strong> Technical writers move product
                    manuals, user guides, and policy documents out of PDF form into a CMS as
                    searchable, editable HTML.
                  </li>
                  <li>
                    <strong>Web &amp; email marketers.</strong> Marketers turn PDF press
                    releases, case studies, and one-pagers into HTML they can paste into email
                    campaigns and landing pages where PDFs do not display natively.
                  </li>
                </ul>

                <h3>PDF to HTML Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about converting PDFs to HTML. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>PDF</strong></dt>
                    <dd>Portable Document Format. A file format from Adobe that preserves layout,
                    fonts, and images across any device. PDFs contain a text layer (the actual
                    words) and a visual layer (how those words are drawn on the page).</dd>
                  </div>
                  <div>
                    <dt><strong>HTML</strong></dt>
                    <dd>HyperText Markup Language. The standard markup language for web pages.
                    HTML wraps content in tags like &lt;p&gt; for paragraphs and &lt;br&gt; for
                    line breaks. Browsers read HTML and render it as a styled web page.</dd>
                  </div>
                  <div>
                    <dt><strong>Text Layer</strong></dt>
                    <dd>The actual words stored inside a PDF, separate from how they are drawn on
                    the page. Real PDFs have a text layer you can search and copy. Scanned PDFs
                    are just photos of pages and have no text layer.</dd>
                  </div>
                  <div>
                    <dt><strong>Reading Order</strong></dt>
                    <dd>The order in which text is read on a page, usually top-to-bottom and
                    left-to-right (in English). The tool rebuilds reading order by sorting text
                    runs by their vertical and horizontal positions on the page.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf.js</strong></dt>
                    <dd>An open-source JavaScript library from Mozilla that parses and renders
                    PDF files inside a browser. We use it to read the text layer out of each PDF
                    page without sending the file to a server.</dd>
                  </div>
                  <div>
                    <dt><strong>Scanned PDF</strong></dt>
                    <dd>A PDF made by scanning physical pages into images. The result is a PDF
                    full of photos of pages, with no real text layer inside. Our tool cannot
                    extract text from a scanned PDF because there is no text to extract.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your extracted HTML will read clean and look right:</p>
                <ul>
                  <li>
                    <strong>Start with a real PDF, not a scan.</strong> The tool reads the text
                    layer inside the PDF. If the PDF is just photos of pages (a scan), there is no
                    text to extract. Run an OCR tool first to add a text layer, then convert.
                  </li>
                  <li>
                    <strong>Test on a small PDF first.</strong> Drop a 3-page PDF, run the tool,
                    and check the output. Confirm the paragraphs read in the right order and the
                    line breaks look right before you run a 100-page document through.
                  </li>
                  <li>
                    <strong>Expect clean text, not pixel-perfect layout.</strong> The tool
                    rebuilds text in reading order, but it does not preserve fonts, colors,
                    columns, or images. If you need a faithful picture of the page, use our PDF
                    to JPG tool instead.
                  </li>
                  <li>
                    <strong>Clean the HTML in your editor.</strong> The output is plain HTML
                    with standard tags. Open it in VS Code or another editor, fix any heading
                    levels, join broken paragraphs, and apply your own CSS to match your site.
                  </li>
                  <li>
                    <strong>Watch for column layouts.</strong> Multi-column PDFs (like magazines
                    and newsletters) may extract in the wrong reading order because pdf.js reads
                    position-by-position, not column-by-column. Re-order the paragraphs in your
                    editor if needed.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most PDF to HTML problems:</p>
                <ul>
                  <li>
                    <strong>Expecting pixel-perfect output.</strong> The tool pulls out the text
                    layer, not the visual layout. Fonts, colors, images, columns, and page
                    breaks are not preserved. If you need a faithful picture, use PDF to JPG.
                  </li>
                  <li>
                    <strong>Trying to convert a scanned PDF.</strong> A scanned PDF has no text
                    layer — it is just photos of pages. The HTML will be empty. Run an OCR tool
                    first to add a text layer, then convert.
                  </li>
                  <li>
                    <strong>Forgetting to clean the HTML.</strong> The raw output may have odd
                    line breaks from the PDF layout. Open the file in an editor and fix the
                    paragraphs before you publish.
                  </li>
                  <li>
                    <strong>Expecting images to come along.</strong> The tool extracts text only.
                    Images inside the PDF are not pulled out. If you need the images too, take
                    screenshots or use PDF to JPG, then add the images to your HTML by hand.
                  </li>
                </ul>

                <h3>PDF to HTML vs PDF to JPG</h3>
                <p>
                  A <strong>PDF to HTML</strong> converter pulls the actual text layer out of
                  the PDF so you can edit the words, search them, and reuse them in a blog,
                  email, or doc. The trade-off is that layout, fonts, colors, and images are
                  not preserved — you get clean text but not a faithful picture of the page.
                  This tool is best when you need the words themselves.
                </p>
                <p>
                  A <strong>PDF to JPG</strong> converter keeps the visual look of every page
                  intact, including fonts, images, and layout. The trade-off is that the text
                  inside the JPG is locked — you cannot edit it, search it, or copy it. Use PDF
                  to HTML when you need the words; use PDF to JPG when you need a faithful
                  picture of the page. Most writers and marketers use both tools together —
                  HTML for the words, JPG for the visual reference.
                </p>

                <h3>Ready to Convert Your PDF to HTML?</h3>
                <p>
                  You now know what a PDF to HTML converter is, how pdf.js pulls the text layer
                  out inside your browser, who uses it, and what mistakes to avoid. The next step
                  is to try it yourself. Open the tool above, drop your PDF onto the upload zone,
                  click Convert to HTML, and download the result. In a few seconds you will have
                  a single HTML file with every page of your PDF as clean, editable text. It is
                  free, private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF to HTML converter above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ════════════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-to-html/" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Common Questions
                </h2>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-xs sm:text-sm font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8: FINAL CTA
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">
              Ready to Extract Text from Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Pull the text out of every page as clean HTML. Download one file with all pages in order. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Code2 className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/html-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">HTML to PDF</a>{' · '}
              <a href="/pdf-crop/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Crop</a>{' · '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
