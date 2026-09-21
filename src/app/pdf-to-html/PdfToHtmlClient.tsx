'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  Code2,
  Upload,
  Download,
  Loader2,
  Settings2,
  Zap,
  Shield,
  Globe,
  Star,
  Layers,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  FileDown,
  Eye,
  Smartphone,
  Boxes,
  RotateCw,
  FileText,
  FileImage,
  Scissors,
  Minimize2,
  Merge,
  Crop,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Code2, label: 'Clean HTML', detail: 'Plain readable tags' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server uploads' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: 'One-Click Download', detail: 'All pages in one file' },
];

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
  // Filter out empty strings — keep EOL markers though.
  const filtered: TextItemLike[] = items.filter((it) => it.str !== '' || it.hasEOL);
  if (filtered.length === 0) return '';

  // pdf.js transform = [a, b, c, d, e, f]; e = x, f = y (PDF coords, origin bottom-left).
  // Sort by Y (descending in PDF coords = top of page first), then X (ascending).
  const sorted = [...filtered].sort((x, y) => {
    const yx = x.transform[5];
    const yy = y.transform[5];
    if (Math.abs(yx - yy) > 2) return yy - yx; // higher Y first (top of page)
    return x.transform[4] - y.transform[4]; // left first
  });

  // Group into lines: items whose Y is within 2pt of each other are the same line.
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

  // Render each line as a <p> tag. Joining word fragments by a single space.
  const paragraphs: string[] = [];
  for (const line of lines) {
    // Skip pure-EOL markers.
    const real = line.parts.filter((p) => p.str !== '');
    if (real.length === 0) continue;
    // Sort parts left-to-right within a line (already sorted, but be safe).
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
  <p class="meta">Extracted from PDF by QREndlessPro — 100% browser-based PDF to HTML converter. <a href="https://qrendless.pro/pdf-to-html/">Open tool</a>.</p>
${body}
</body>
</html>
`;
}

interface PagePreview {
  pageNumber: number;
  html: string; // inner HTML (sections only)
  lineCount: number;
  charCount: number;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfToHtmlClient() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [pagePreviews, setPagePreviews] = useState<PagePreview[]>([]);
  const [htmlBlobUrl, setHtmlBlobUrl] = useState<string | null>(null);
  const [htmlSize, setHtmlSize] = useState<number>(0);
  const [totalChars, setTotalChars] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const htmlBlobUrlRef = useRef<string | null>(null);

  useEffect(() => { htmlBlobUrlRef.current = htmlBlobUrl; }, [htmlBlobUrl]);
  useEffect(() => {
    return () => {
      if (htmlBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(htmlBlobUrlRef.current);
    };
  }, []);

  // ─── Load PDF: validate and read page count ───
  const loadPdf = useCallback(async (file: File) => {
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Please pick a PDF file (.pdf).');
      return;
    }
    setError(null);
    setIsReading(true);
    if (htmlBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(htmlBlobUrlRef.current);
    setHtmlBlobUrl(null);
    setHtmlSize(0);
    setPagePreviews([]);
    setNumPages(null);
    setTotalChars(0);
    setPdfFile(file);
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const buf = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
      const pdf = await loadingTask.promise;
      setNumPages(pdf.numPages);
      try { await pdf.cleanup(); } catch { /* ignore */ }
    } catch {
      setError('Could not read that PDF. It may be damaged or password-protected.');
      setPdfFile(null);
      setNumPages(null);
    } finally {
      setIsReading(false);
    }
  }, []);

  // ─── File input + drag/drop + paste handlers ───
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadPdf(file);
    e.target.value = '';
  }, [loadPdf]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadPdf(file);
  }, [loadPdf]);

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
      for (let i = 0; i < items.length; i++) {
        if (items[i].type === 'application/pdf' || items[i].type.startsWith('application/pdf')) {
          const file = items[i].getAsFile();
          if (file) {
            loadPdf(file);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [loadPdf]);

  // ─── Convert: read text from every page, build HTML ───
  const handleConvert = useCallback(async () => {
    if (!pdfFile || !numPages) return;
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDF...');
    if (htmlBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(htmlBlobUrlRef.current);
    setPagePreviews([]);
    setHtmlBlobUrl(null);
    setHtmlSize(0);
    setTotalChars(0);
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const buf = await pdfFile.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
      const pdf = await loadingTask.promise;
      const total = pdf.numPages;
      const baseName = (pdfFile.name.replace(/\.[^.]+$/, '') || 'pdf').slice(0, 60).replace(/[^\w-]+/g, '_') || 'pdf';
      const sections: string[] = [];
      const previews: PagePreview[] = [];
      let grandTotalChars = 0;
      for (let i = 1; i <= total; i++) {
        setProgressLabel(`Reading page ${i} of ${total}...`);
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 1 });
        const textContent = await page.getTextContent();
        // pdfjs-dist v6 TextItem type is loose; cast to our local interface.
        const items = (textContent.items as unknown as TextItemLike[]) || [];
        const sectionHtml = buildPageHtml(items, i, viewport.height);
        sections.push(sectionHtml);
        const lineCount = sectionHtml ? (sectionHtml.match(/<p>/g) || []).length : 0;
        const charCount = items.reduce((sum, it) => sum + (it.str ? it.str.length : 0), 0);
        grandTotalChars += charCount;
        previews.push({
          pageNumber: i,
          html: sectionHtml,
          lineCount,
          charCount,
        });
        setProgress(Math.round((i / total) * 90));
        try { await page.cleanup(); } catch { /* ignore */ }
      }
      setProgressLabel('Building HTML file...');
      try { await pdf.cleanup(); } catch { /* ignore */ }
      const fullHtml = buildFullHtml(baseName, sections);
      const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      setPagePreviews(previews);
      setTotalChars(grandTotalChars);
      htmlBlobUrlRef.current = url;
      setHtmlBlobUrl(url);
      setHtmlSize(blob.size);
      setProgress(100);
      setProgressLabel('Done!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while extracting text. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [pdfFile, numPages]);

  // ─── Download the HTML ───
  const handleDownload = useCallback(() => {
    if (!htmlBlobUrl || !pdfFile) return;
    const link = document.createElement('a');
    const baseName = pdfFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}.html`;
    link.href = htmlBlobUrl;
    link.click();
  }, [htmlBlobUrl, pdfFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (htmlBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(htmlBlobUrlRef.current);
    setPdfFile(null);
    setNumPages(null);
    setPagePreviews([]);
    setHtmlBlobUrl(null);
    setHtmlSize(0);
    setTotalChars(0);
    setProgress(0);
    setProgressLabel('');
    setError(null);
  }, []);

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (marketing landing)
            ═══════════════════════════════════════════════════════════════════ */}
        <ScrollFadeSection className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="relative z-10 px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10 lg:py-14">
            <div className="text-center max-w-3xl mx-auto">
              <div className="flex justify-center mb-2 sm:mb-3">
                <div className="flex items-center gap-1.5 sm:gap-2 rounded-full px-2.5 sm:px-4 py-1 sm:py-1.5 border border-white/[0.08]" style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}>
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-400" /> Clean HTML
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Shield className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> Free · No Signup
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-emerald-300/90 font-semibold">
                    <Zap className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> No Watermark
                  </span>
                </div>
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1] mb-2 sm:mb-3">
                Free PDF to HTML Converter
              </h1>

              <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Extracts text content from PDF pages into clean HTML. One file, all pages in order. 100% browser-based — your PDF never leaves your device.
              </p>

              <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
                <a
                  href="#tool"
                  className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
                >
                  <Code2 className="h-4 w-4" /> Convert Now
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </a>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-white/10 border-2 border-white/30 text-white hover:bg-white/20 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-all no-underline"
                >
                  <Layers className="h-4 w-4" /> How It Works
                </a>
              </div>

              <div className="hidden lg:grid mt-6 pt-4 border-t border-white/10 grid-cols-4 gap-4 w-full max-w-xs mx-auto">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">HTML</span>
                  <span className="text-[10px] text-white/60">Output Format</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">100%</span>
                  <span className="text-[10px] text-white/60">Browser-Based</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">All</span>
                  <span className="text-[10px] text-white/60">Pages in One File</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">$0</span>
                  <span className="text-[10px] text-white/60">Cost Forever</span>
                </div>
              </div>
            </div>
          </div>
        </ScrollFadeSection>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 2: STATS BAR
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-4 sm:py-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
              {MARKETING_STATS.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="flex items-center gap-2 sm:gap-2.5 p-2 sm:p-3 rounded-lg bg-muted/30 border border-border/20">
                    <div className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md bg-muted/60 shrink-0">
                      <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] sm:text-xs font-semibold text-foreground block leading-tight">{stat.label}</span>
                      <span className="text-[8px] sm:text-[10px] text-muted-foreground/70 block leading-tight hidden sm:block">{stat.detail}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL (the actual PDF to HTML UI)
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10">
            <div className="text-center max-w-2xl mx-auto mb-4 sm:mb-6">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">PDF to HTML Tool</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Extract Text from Your PDF
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Drop your PDF, click convert, preview the text, then download one HTML file. 100% in your browser.
              </p>
              <p className="mt-2 text-[10px] sm:text-[11px] text-amber-700 dark:text-amber-400/90 leading-relaxed">
                Note: This tool extracts the text content of the PDF into clean HTML. It does not preserve complex multi-column layouts, fonts, colors, or images.
              </p>
            </div>

            <div className="max-w-5xl mx-auto">
              {!pdfFile ? (
                /* ── UPLOAD AREA ── */
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                  className={`cursor-pointer rounded-2xl border-2 border-dashed transition-all p-8 sm:p-12 text-center ${dragOver ? 'border-primary bg-primary/5' : 'border-border/60 hover:border-border bg-muted/20'}`}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  aria-label="Upload a PDF: click, drag and drop, or paste from clipboard"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleFileInput}
                    className="hidden"
                  />
                  <div className="inline-flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-xl bg-primary/10 text-primary mb-3">
                    {isReading ? <Loader2 className="h-6 w-6 animate-spin" /> : <Upload className="h-6 w-6" />}
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-foreground mb-1">
                    {dragOver ? 'Drop your PDF here' : 'Click, drop, or paste a PDF'}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-muted-foreground max-w-md mx-auto">
                    Supports any PDF with a real text layer. You can also paste a copied PDF with Ctrl+V (Cmd+V on Mac). Your file never leaves your device.
                  </p>
                  {error && (
                    <div className="mt-3 inline-block text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-1.5">
                      {error}
                    </div>
                  )}
                </div>
              ) : (
                /* ── FULL TOOL UI ── */
                <div className="space-y-4 sm:space-y-6">
                  {/* 1. PDF info card */}
                  <Card className="border-border/40">
                    <CardContent className="p-3 sm:p-5">
                      <div className="flex items-center gap-3 sm:gap-4">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 shrink-0">
                          <FileText className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground truncate">{pdfFile.name}</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 flex items-center gap-2 flex-wrap">
                            <span>{formatBytes(pdfFile.size)}</span>
                            <span className="text-border/60">·</span>
                            <span>{isReading ? 'Reading...' : (numPages ? `${numPages} page${numPages === 1 ? '' : 's'}` : '—')}</span>
                          </div>
                        </div>
                        <button
                          onClick={handleReset}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-muted/60 hover:bg-muted border border-border text-foreground text-[11px] sm:text-xs font-semibold transition-colors active:scale-95 shrink-0"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Pick Another</span>
                        </button>
                      </div>
                    </CardContent>
                  </Card>

                  {/* 2. Convert action */}
                  <Card className="border-border/40">
                    <CardContent className="p-3 sm:p-5">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <Label className="text-[10px] sm:text-xs font-semibold">Step 1 — Extract text</Label>
                        <span className="text-[10px] sm:text-[11px] text-muted-foreground">Output: one HTML file</span>
                      </div>
                      <div className="mt-2 flex flex-col sm:flex-row gap-2 sm:gap-3 sm:items-center">
                        <button
                          onClick={handleConvert}
                          disabled={isProcessing || !numPages}
                          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed text-xs sm:text-sm font-bold rounded-xl active:scale-95 transition-transform shadow-sm"
                        >
                          {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Code2 className="h-4 w-4" />}
                          {isProcessing ? 'Converting...' : `Convert ${numPages ? `${numPages} Page${numPages === 1 ? '' : 's'}` : ''} to HTML`}
                        </button>
                        <button
                          onClick={handleReset}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground text-xs sm:text-sm font-semibold transition-colors active:scale-95"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" /> Pick Another PDF
                        </button>
                      </div>
                      {isProcessing && (
                        <div className="mt-4">
                          <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1.5">
                            <span>{progressLabel}</span>
                            <span className="tabular-nums font-semibold text-foreground">{progress}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-muted overflow-hidden">
                            <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                          </div>
                        </div>
                      )}
                      {error && (
                        <div className="mt-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                          {error}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* 3. Results: preview + download */}
                  {pagePreviews.length > 0 && (
                    <Card className="border-border/40">
                      <CardContent className="p-3 sm:p-5">
                        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] sm:text-xs font-bold text-foreground uppercase tracking-wider">
                              {pagePreviews.length} Page{pagePreviews.length === 1 ? '' : 's'} Extracted
                            </span>
                            <span className="text-[10px] sm:text-xs text-muted-foreground">
                              HTML: {formatBytes(htmlSize)} · {totalChars.toLocaleString()} chars
                            </span>
                          </div>
                          <button
                            onClick={handleDownload}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold rounded-xl active:scale-95 transition-transform shadow-sm"
                          >
                            <Download className="h-4 w-4" /> Download HTML
                          </button>
                        </div>

                        {/* Live preview: render each page section */}
                        <div className="space-y-3 max-h-[420px] overflow-y-auto rounded-lg border border-border/40 p-3 sm:p-4 bg-muted/20">
                          {pagePreviews.map((p) => (
                            <div key={p.pageNumber} className="rounded-lg border border-border/40 bg-background p-3 sm:p-4">
                              <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                                <h4 className="text-[11px] sm:text-xs font-bold text-primary uppercase tracking-wider">Page {p.pageNumber}</h4>
                                <span className="text-[10px] sm:text-[11px] text-muted-foreground">
                                  {p.lineCount} line{p.lineCount === 1 ? '' : 's'} · {p.charCount.toLocaleString()} chars
                                </span>
                              </div>
                              {p.html ? (
                                <div
                                  className="prose prose-sm max-w-none text-foreground/90 text-[11px] sm:text-xs leading-relaxed [&_p]:my-1 [&_p]:m-0 [&_p]:mb-1"
                                  dangerouslySetInnerHTML={{ __html: p.html }}
                                />
                              ) : (
                                <p className="text-[11px] sm:text-xs italic text-muted-foreground">
                                  No text layer found on this page. The page may be a scanned image.
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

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
            SECTION 6.5: RELATED PDF TOOLS (internal links)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Related PDF Tools</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                More Free PDF Tools
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                All free, all browser-based. Pick the right tool for the job.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 max-w-4xl mx-auto">
              <a href="/html-to-pdf/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Code2 className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">HTML to PDF</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Web page to PDF</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-crop/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Crop className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Crop</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Trim PDF margins</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-to-jpg/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileImage className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF to JPG</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">PDF pages as images</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-compressor/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Minimize2 className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Compressor</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Shrink PDF file size</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-merger/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Merge className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Merger</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Join many PDFs into one</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-splitter/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Scissors className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Splitter</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Split one PDF into many</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-rotator/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <RotateCw className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Rotator</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Rotate PDF pages</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/jpg-to-pdf/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileText className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">JPG to PDF</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Images to one PDF</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/image-resizer/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileImage className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">Image Resizer</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Resize images fast</p>
                  </CardContent>
                </Card>
              </a>
            </div>
          </div>
        </section>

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
      </div>
    </ContentPageShell>
  );
}
