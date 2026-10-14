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
  FileText,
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
  Code2,
  Copy,
  Check,
  Type as TypeIcon,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("Clean Markdown", "100% Browser-Based", "No Sign-up Needed", "One .md File")
// were removed across Tasks 31 + 32. The STATS BAR section that rendered them
// was also removed below to avoid an empty stats bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Text Extraction', desc: 'pdf.js reads the text layer of every page in seconds. You get one .md file with all the words, ready to edit. No waiting, no page reload.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf.js does all the reading inside your browser. No uploads, no tracking, no server copy.', color: 'from-emerald-600 to-emerald-500' },
  { icon: TypeIcon, title: 'Markdown Output', desc: 'The output is plain Markdown. Headings become # ## ###, bullet points become - items, paragraphs stay as paragraphs. Open in any Markdown app.', color: 'from-amber-600 to-amber-500' },
  { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Convert PDFs to Markdown on the go.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Blog Drafts', desc: 'Turn a PDF report or white paper into a draft blog post. Extract the text, then format and publish on your site.' },
  { icon: Eye, name: 'Web Reading', desc: 'Some PDFs are hard to read on small screens. Convert to Markdown so the text reflows in any note app or web page.' },
  { icon: Smartphone, name: 'Note Apps', desc: 'Pull text out of a PDF and paste it into Notion, Obsidian, or any Markdown note. Headings and lists come through.' },
  { icon: Code2, name: 'GitHub README', desc: 'Skip the copy-paste step. Get the text out of a PDF as Markdown so you can drop it right into a README or a doc file.' },
  { icon: Boxes, name: 'Searchable Text', desc: 'PDF text extracted to Markdown becomes easy to search, copy, and index. Plain text is easier to search than PDFs.' },
  { icon: FileDown, name: 'Reuse Content', desc: 'Have a PDF brochure or flyer? Pull the text out as Markdown and reuse it on a landing page, in a doc, or in a slide deck.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. Any page count works. Your file stays on your device.' },
  { icon: Settings2, title: '2. Convert to Markdown', desc: 'Click "Convert to Markdown". pdf.js reads the text layer of every page and rebuilds each as clean Markdown with headings and lists.' },
  { icon: FileDown, title: '3. Preview and Download', desc: 'See the extracted Markdown on the page. Click "Download .md" to save the file, or "Copy" to send the Markdown to your clipboard.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF to Markdown converter free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF to Markdown converter work?', a: 'The tool loads your PDF inside your browser using pdf.js. For each page, it calls getTextContent() to read the text, its positions, and its font sizes. It groups items into lines, detects headings from larger fonts, detects bullet list items from bullet characters, and keeps paragraph breaks. All pages are joined into one Markdown file. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All text extraction happens inside your browser using pdf.js. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'Does the Markdown keep the original PDF layout?', a: 'Not pixel-perfect. This tool extracts text content into clean Markdown. It keeps paragraph and line breaks where the PDF has them, and it guesses headings from larger fonts, but it does not preserve multi-column layouts, fonts, colors, or images. For a pixel-perfect snapshot, use our PDF to JPG tool.' },
  { q: 'How does the tool detect headings?', a: 'For each page, the tool finds the median (middle) font size of all lines on that page. Lines with a much larger font become H1 (#), H2 (##), or H3 (###) based on how big they are. This is a best-guess. It works well on clean PDFs but may miss headings on PDFs with mixed font sizes.' },
  { q: 'What about images and tables in the PDF?', a: 'Images are not extracted — only text. Table text is pulled out in reading order, but the table structure is not preserved. If the PDF is a scanned image with no real text, the Markdown will be empty because there is no text layer inside the PDF.' },
  { q: 'Can I edit the Markdown after download?', a: 'Yes. The output is plain Markdown text. Open it in any text editor, Notion, Obsidian, GitHub, or any Markdown app. Change the words, fix the heading levels, restyle with bold or links, and reuse the text in a blog, doc, or note.' },
  { q: 'Will the converter work on a scanned PDF?', a: 'No. Scanned PDFs are images, not text. This tool reads the text layer that real PDFs have inside. If the PDF is just photos of pages, the text layer is empty and the Markdown will be empty. Run an OCR tool first to add a text layer, then use this converter.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface TextItemLike {
  str: string;
  transform: number[];
  width: number;
  height: number;
  hasEOL?: boolean;
}

const BULLET_RE = /^[•●▪‣■□○◦‣]\s*(.*)$/;
const MD_TRIM_RE = /^[\s#>*_`\-+]+|[\s]+$/g;

function escapeMdLeading(s: string): string {
  return s.replace(MD_TRIM_RE, (m) => m.replace(/[#>*_`\-+]/g, ''));
}

function buildPageMarkdown(items: TextItemLike[], pageIndex: number): string {
  const filtered: TextItemLike[] = items.filter((it) => it.str !== '' || it.hasEOL);
  if (filtered.length === 0) return '';

  const sorted = [...filtered].sort((x, y) => {
    const yx = x.transform[5];
    const yy = y.transform[5];
    if (Math.abs(yx - yy) > 2) return yy - yx;
    return x.transform[4] - y.transform[4];
  });

  type Line = { y: number; parts: TextItemLike[]; avgHeight: number; text: string };
  const lines: Line[] = [];
  for (const it of sorted) {
    const y = it.transform[5];
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - y) <= 2) {
      last.parts.push(it);
    } else {
      lines.push({ y, parts: [it], avgHeight: 0, text: '' });
    }
  }

  for (const line of lines) {
    const real = line.parts.filter((p) => p.str !== '');
    real.sort((a, b) => a.transform[4] - b.transform[4]);
    const text = real.map((p) => p.str).join(' ').replace(/\s+/g, ' ').trim();
    line.text = text;
    if (real.length > 0) {
      line.avgHeight = real.reduce((s, p) => s + Math.abs(p.height || p.transform[3] || 0), 0) / real.length;
    }
  }

  const realLines = lines.filter((l) => l.text.length > 0);
  if (realLines.length === 0) return '';

  const heights = realLines.map((l) => l.avgHeight).filter((h) => h > 0).sort((a, b) => a - b);
  const medianH = heights.length > 0 ? heights[Math.floor(heights.length / 2)] : 0;

  const out: string[] = [];
  out.push(`\n## Page ${pageIndex + 1}\n`);
  let prevY: number | null = null;
  for (const line of realLines) {
    if (prevY !== null && (prevY - line.y) > Math.max(8, medianH * 1.5)) {
      out.push('');
    }
    prevY = line.y;

    const bulletMatch = line.text.match(BULLET_RE);
    if (bulletMatch) {
      const rest = bulletMatch[1].trim();
      out.push(`- ${rest}`);
      continue;
    }

    if (medianH > 0) {
      const ratio = line.avgHeight / medianH;
      if (ratio >= 1.4) {
        out.push(`# ${escapeMdLeading(line.text)}`);
        continue;
      }
      if (ratio >= 1.2) {
        out.push(`## ${escapeMdLeading(line.text)}`);
        continue;
      }
      if (ratio >= 1.05) {
        out.push(`### ${escapeMdLeading(line.text)}`);
        continue;
      }
    }
    out.push(line.text);
  }

  return out.join('\n');
}

function buildFullMarkdown(title: string, pageSections: string[]): string {
  const safeTitle = title.replace(/[#]/g, '').trim() || 'PDF Document';
  const header = `# ${safeTitle}\n\n_Converted from PDF by [QREndless](https://qrendless.pro/pdf-to-markdown/)_\n`;
  return header + pageSections.join('\n\n') + '\n';
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfToMarkdownClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [fullMarkdown, setFullMarkdown] = useState<string>('');
  const [mdBlobUrl, setMdBlobUrl] = useState<string | null>(null);
  const [mdSize, setMdSize] = useState<number>(0);
  const [totalChars, setTotalChars] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [hasResult, setHasResult] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [previewRotation, setPreviewRotation] = useState<number>(0);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [rotations, setRotations] = useState<Record<number, number>>({});
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mdBlobUrlRef = useRef<string | null>(null);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Derived: the primary file for preview (first in the array)
  const originalFile = files[0] ?? null;
  const originalSize = files.reduce((s, f) => s + f.size, 0);

  useEffect(() => { mdBlobUrlRef.current = mdBlobUrl; }, [mdBlobUrl]);
  useEffect(() => {
    return () => {
      if (mdBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(mdBlobUrlRef.current);
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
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
    setCopied(false);
    setFullMarkdown('');
    setTotalChars(0);
    if (mdBlobUrlRef.current && mdBlobUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(mdBlobUrlRef.current);
      mdBlobUrlRef.current = null;
    }
    setMdBlobUrl(null);
    setMdSize(0);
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

  // ─── Convert: read text from every page, build Markdown (single → .md, bulk → .zip) ───
  const handleConvert = useCallback(async () => {
    if (files.length === 0) return;
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDFs...');
    if (mdBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(mdBlobUrlRef.current);
    setMdBlobUrl(null);
    setMdSize(0);
    setTotalChars(0);
    setFullMarkdown('');
    setCopied(false);
    setHasResult(false);
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const results: { name: string; md: string }[] = [];
      let grandTotalChars = 0;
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
          const textContent = await page.getTextContent();
          const items = (textContent.items as unknown as TextItemLike[]) || [];
          const sectionMd = buildPageMarkdown(items, i);
          sections.push(sectionMd);
          grandTotalChars += items.reduce((sum, it) => sum + (it.str ? it.str.length : 0), 0);
          try { await page.cleanup(); } catch { /* ignore */ }
          setProgress(Math.round((((fi + i / numPages) / total) * 90)));
        }
        try { await pdf.cleanup(); } catch { /* ignore */ }
        const fullMd = buildFullMarkdown(baseName, sections);
        results.push({ name: `${baseName}.md`, md: fullMd });
      }
      setProgressLabel('Building output file...');
      let blob: Blob;
      if (results.length === 1) {
        blob = new Blob([results[0].md], { type: 'text/markdown;charset=utf-8' });
        setFullMarkdown(results[0].md);
      } else {
        const JSZip = (await import('jszip')).default;
        const zip = new JSZip();
        for (const r of results) {
          zip.file(r.name, r.md);
        }
        const zipBytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
        blob = new Blob([zipBytes.slice().buffer], { type: 'application/zip' });
        setFullMarkdown(results.map((r) => r.md).join('\n\n---\n\n'));
      }
      const url = URL.createObjectURL(blob);
      mdBlobUrlRef.current = url;
      setMdBlobUrl(url);
      setMdSize(blob.size);
      setTotalChars(grandTotalChars);
      setProgress(100);
      setProgressLabel('Done!');
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while extracting text. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [files]);

  // ─── Download the .md file (single) or .zip (bulk) ───
  const handleDownload = useCallback(() => {
    if (!mdBlobUrl || files.length === 0) return;
    const a = document.createElement('a');
    const baseName = files[0].name.replace(/\.[^.]+$/, '') || 'pdf';
    const isBulk = files.length > 1;
    a.href = mdBlobUrl;
    a.download = isBulk ? `${baseName}-markdown-bulk.zip` : `${baseName}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [mdBlobUrl, files]);

  // ─── Copy Markdown to clipboard ───
  const handleCopy = useCallback(async () => {
    if (!fullMarkdown) return;
    try {
      await navigator.clipboard.writeText(fullMarkdown);
      setCopied(true);
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy to clipboard. Your browser may have blocked it. You can still download the .md file.');
    }
  }, [fullMarkdown]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (mdBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(mdBlobUrlRef.current);
    mdBlobUrlRef.current = null;
    setFiles([]);
    setMdBlobUrl(null);
    setMdSize(0);
    setTotalChars(0);
    setFullMarkdown('');
    setProgress(0);
    setProgressLabel('');
    setError(null);
    setHasResult(false);
    setIsProcessing(false);
    setPreviewRotation(0);
    setPageCount(null);
    setRotations({});
    setCopied(false);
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
            icon={<FileText className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF to Markdown Converter"
            tagline="Extract text content from PDF pages into clean Markdown with headings, lists, and paragraphs. One file, all pages in order. 100% browser-based."
          />
        )}

        {/* SECTION 2: STATS BAR removed per user request — all 4 stat entries
            were removed across Tasks 31 + 32, leaving an empty MARKETING_STATS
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
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your Markdown is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {files.length > 1 ? `${files.length} PDFs → ZIP` : `${files.length} PDF → .md`} · {formatBytes(mdSize)} · {totalChars.toLocaleString()} chars
                          </div>
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <Button
                            onClick={handleCopy}
                            disabled={!fullMarkdown}
                            variant="outline"
                            className="rounded-full px-5 py-2.5 h-auto"
                            aria-label="Copy Markdown to clipboard"
                          >
                            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                            {copied ? 'Copied!' : 'Copy'}
                          </Button>
                          <Button
                            onClick={handleDownload}
                            className="rounded-full px-6 py-2.5 h-auto bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            <Download className="h-4 w-4" /> {files.length > 1 ? 'Download ZIP' : 'Download .md'}
                          </Button>
                        </div>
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
                          <div className="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">{formatBytes(mdSize)}</div>
                        </div>
                      </div>
                      {/* Live preview: render the full Markdown in a code block */}
                      <pre className="max-h-[280px] overflow-auto rounded-lg border border-border/40 p-3 sm:p-4 bg-muted/20 text-[11px] sm:text-xs leading-relaxed text-foreground/90 whitespace-pre-wrap break-words">
                        {fullMarkdown}
                      </pre>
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
                  <PdfToolNavRail activeHref="/pdf-to-markdown/" />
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
                    title="PDF to Markdown"
                    icon={<FileText className="h-5 w-5" />}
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
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">Markdown output</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">One .md file per PDF with all pages in order</p>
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
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">Heading detection</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Larger fonts become # ## ###, bullets become - items</p>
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
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Images not extracted, paragraphs and line breaks kept</p>
                          </div>
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                          </div>
                        </button>
                      </div>
                    }
                    actionLabel={files.length > 1 ? `Convert ${files.length} PDFs to Markdown` : 'Convert to Markdown'}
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
                Why Pick Our PDF to Markdown Tool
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
                Extract PDF Text to Markdown in 3 Steps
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
                Turn PDFs into Markdown for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From blog drafts to note apps to READMEs — get text out of any PDF.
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
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to PDF to Markdown conversion">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  PDF to Markdown: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about turning a PDF into clean Markdown — heading detection, list parsing, and how to feed the text straight into Notion, Obsidian, or GitHub.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF to Markdown Converter?</h3>
                <p>
                  A <strong>PDF to Markdown converter</strong> is a tool that reads the text
                  layer inside a PDF and rebuilds it as a clean Markdown file with headings,
                  lists, and paragraphs. Instead of just dumping the words out as plain text,
                  the tool inspects each line, looks at its font size to guess which lines are
                  headings, and wraps everything in the right Markdown tags.
                </p>
                <p>
                  Think of it as a translator that speaks both PDF and Markdown. You give the
                  tool a PDF and it hands you back a <code>.md</code> file with <code>#</code>
                  for H1, <code>##</code> for H2, <code>###</code> for H3, dashes for bullet
                  lists, and blank lines between paragraphs. Nothing is uploaded. Nothing is
                  sent to a server. All extraction happens inside your browser with the
                  open-source pdf.js library.
                </p>

                <h3>Why Use Our Free PDF to Markdown Converter?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Clean, structured Markdown output.</strong> The tool produces plain
                    Markdown with headings, bullet lists, and paragraphs. Open it in any Markdown
                    editor — Notion, Obsidian, GitHub, VS Code — and the structure stays
                    intact.
                  </li>
                  <li>
                    <strong>Smart heading detection.</strong> For each page, the tool finds the
                    median font size, then marks lines with a much larger font as H1, H2, or H3.
                    The result reads like a real document outline, not a wall of plain text.
                  </li>
                  <li>
                    <strong>Bullet list parsing.</strong> Lines that start with bullet characters
                    (•, -, *) are wrapped as Markdown bullet list items. Numbered list lines
                    keep their numbers. Lists read cleanly in any Markdown viewer.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No
                    PDF is ever uploaded to a server. All extraction happens inside your browser
                    with pdf.js — perfect for sensitive contracts, NDAs, and research papers.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Convert as many PDFs as you want. No
                    watermarks. No daily limits. No hidden fees. The tool is free forever for
                    everyone.
                  </li>
                </ul>

                <h3>How PDF to Markdown Conversion Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the open-source <strong>pdf.js</strong>
                  library from Mozilla, the same engine that powers the Firefox PDF viewer. When
                  you click Convert, the tool does five things for every page:
                </p>
                <p>
                  First, pdf.js parses the PDF and loads one page into memory. Second, it calls
                  <code>getTextContent()</code> on that page, which returns every text run with
                  its position, font size, and style. Third, the tool groups these runs into
                  lines by matching their vertical position. Fourth, it computes the median
                  (middle) font size on the page and marks any line with a much larger font as
                  a heading — H1 for the largest, H2 for the next, H3 for slightly larger than
                  body text. Fifth, it detects bullet characters at the start of lines and
                  wraps them as Markdown list items. Every page is then joined into one
                  Markdown file with blank lines between paragraphs.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF never leaves your
                  device. That means your contracts, lecture notes, research papers, or
                  sensitive business documents stay completely private — perfect for material
                  you do not want to send through a cloud converter.
                </p>

                <h3>Step-by-Step: Using the PDF to Markdown Converter</h3>
                <p>Follow these four steps to pull structured Markdown out of any PDF:</p>
                <ol>
                  <li>
                    <strong>Upload your PDF.</strong> Click the drop zone and pick a PDF file,
                    drag and drop the file onto the zone, or paste a PDF from your clipboard with
                    Ctrl/Cmd + V. The page count and file size appear below the drop zone.
                  </li>
                  <li>
                    <strong>Click Convert to Markdown.</strong> Watch the progress bar move page
                    by page (Extracting text from page 5 of 30…). The tool pulls every text run,
                    groups them into lines, detects headings from font sizes, and wraps
                    everything in Markdown.
                  </li>
                  <li>
                    <strong>Preview the Markdown.</strong> See a preview of the extracted
                    Markdown below the drop zone. Scroll through to check that the heading
                    levels look right and the bullet lists read in the right order.
                  </li>
                  <li>
                    <strong>Click Download Markdown.</strong> Save the <code>.md</code> file to
                    your device. Open it in Notion, Obsidian, GitHub, VS Code, or any Markdown
                    editor. Tweak the heading levels, fix any odd line breaks, and reuse the
                    text in a blog, doc, or note.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF to Markdown Conversion</h3>
                <p>Here are three real jobs where a PDF to Markdown converter saves hours of work:</p>
                <ul>
                  <li>
                    <strong>A 50-page research paper for an Obsidian vault.</strong> A PhD
                    student finds a 50-page PDF paper they want to add to their Obsidian notes.
                    They drop the PDF in, click Convert, and save the <code>.md</code> file
                    straight into their vault. The headings and bullet lists come through so
                    the note is structured, not just a wall of text.
                  </li>
                  <li>
                    <strong>A 20-page product spec for a GitHub README.</strong> A developer
                    has a 20-page product spec PDF that needs to live on GitHub as a README. They
                    drop the PDF in, click Convert, copy the Markdown into the README, fix a few
                    heading levels, and push. The README is structured and readable.
                  </li>
                  <li>
                    <strong>A 10-page meeting agenda for Notion.</strong> A project manager has
                    a 10-page meeting agenda PDF they want to drop into Notion. They drop the
                    PDF in, click Convert, copy the Markdown into a new Notion page, and the
                    headings and bullet lists render cleanly with no re-typing required.
                  </li>
                </ul>

                <h3>Who Uses a PDF to Markdown Converter? Industries and Roles</h3>
                <p>Lots of people need structured Markdown out of PDFs. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Developers &amp; engineering.</strong> Developers turn PDF specs,
                    API docs, and design briefs into Markdown they can drop into a GitHub README,
                    a docs site, or an internal wiki. The structured output keeps the
                    heading hierarchy intact.
                  </li>
                  <li>
                    <strong>Students &amp; researchers.</strong> Students pull PDF papers,
                    textbook chapters, and lecture notes into Obsidian, Notion, or Logseq as
                    structured notes. The heading detection turns a wall of text into a
                    navigable outline.
                  </li>
                  <li>
                    <strong>Technical writers &amp; docs teams.</strong> Writers move product
                    manuals, user guides, and policy PDFs into Markdown-based docs sites (MkDocs,
                    Docusaurus, Hugo) so the headings, lists, and structure come through
                    cleanly.
                  </li>
                  <li>
                    <strong>Product &amp; project managers.</strong> PMs turn PDF briefs,
                    meeting agendas, and stakeholder notes into Markdown they can paste into
                    Notion, Linear, or GitHub Issues where the rest of the team works.
                  </li>
                  <li>
                    <strong>Bloggers &amp; content marketers.</strong> Writers pull quotes,
                    statistics, and outline structure out of PDF reports so they can drop them
                    into a Markdown-based blog (Hugo, Jekyll, Ghost) with no re-typing.
                  </li>
                </ul>

                <h3>PDF to Markdown Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about converting PDFs to Markdown. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Markdown</strong></dt>
                    <dd>A lightweight markup language created by John Gruber in 2004. Markdown
                    uses plain text characters like # for headings, - for bullets, and * for
                    bold. It is the default format for GitHub READMEs, Notion, Obsidian, and
                    most docs sites.</dd>
                  </div>
                  <div>
                    <dt><strong>PDF</strong></dt>
                    <dd>Portable Document Format. A file format from Adobe that preserves layout,
                    fonts, and images across any device. PDFs contain a text layer (the actual
                    words) and a visual layer (how those words are drawn on the page).</dd>
                  </div>
                  <div>
                    <dt><strong>Heading</strong></dt>
                    <dd>A line that marks the start of a section, usually in a larger font. In
                    Markdown, headings start with one or more # characters — # for H1, ## for H2,
                    ### for H3, and so on. The tool guesses headings from font sizes.</dd>
                  </div>
                  <div>
                    <dt><strong>Median Font Size</strong></dt>
                    <dd>The middle font size on a page, when all text runs are sorted by size.
                    The tool uses the median as a baseline so it can mark any line with a much
                    larger font as a heading. Median is more robust than average against very
                    large headings skewing the result.</dd>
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
                    page, including font size and position data, without sending the file to a
                    server.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your extracted Markdown will be clean and structured:</p>
                <ul>
                  <li>
                    <strong>Start with a real PDF, not a scan.</strong> The tool reads the text
                    layer inside the PDF. If the PDF is just photos of pages (a scan), there is
                    no text to extract. Run an OCR tool first to add a text layer, then convert.
                  </li>
                  <li>
                    <strong>Check the heading levels after.</strong> The tool guesses headings
                    from font sizes, which works well on clean PDFs but can miss headings on
                    PDFs with mixed font sizes. Open the Markdown in your editor and fix any
                    wrong heading levels before you publish.
                  </li>
                  <li>
                    <strong>Test on a small PDF first.</strong> Drop a 3-page PDF, run the tool,
                    and check the output. Confirm the heading detection and bullet list parsing
                    look right before you run a 100-page document through.
                  </li>
                  <li>
                    <strong>Expect clean structure, not pixel-perfect layout.</strong> The tool
                    rebuilds text in reading order with heading and list detection, but it does
                    not preserve fonts, colors, columns, or images. If you need a faithful
                    picture of the page, use our PDF to JPG tool.
                  </li>
                  <li>
                    <strong>Clean the Markdown in your editor.</strong> The raw output may have
                    odd line breaks from the PDF layout or false-positive headings. Open the
                    file in Notion, Obsidian, or VS Code, fix the structure, and apply your own
                    styling.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most PDF to Markdown problems:</p>
                <ul>
                  <li>
                    <strong>Trusting the heading detection blindly.</strong> The tool guesses
                    headings from font sizes. On PDFs with mixed fonts or unusual styling, it
                    may mark a large body text line as a heading, or miss a real heading that
                    uses the same font size as body text. Always check the result.
                  </li>
                  <li>
                    <strong>Trying to convert a scanned PDF.</strong> A scanned PDF has no
                    text layer — it is just photos of pages. The Markdown will be empty. Run
                    an OCR tool first to add a text layer, then convert.
                  </li>
                  <li>
                    <strong>Expecting tables to come through.</strong> The tool reads text in
                    reading order. Table text is pulled out row by row but the table structure
                    (cells, columns) is not preserved. You will need to rebuild the table by
                    hand in your Markdown editor.
                  </li>
                  <li>
                    <strong>Expecting images to come along.</strong> The tool extracts text
                    only. Images inside the PDF are not pulled out. If you need the images too,
                    use PDF to JPG, then add the image links to your Markdown by hand.
                  </li>
                </ul>

                <h3>PDF to Markdown vs PDF to HTML</h3>
                <p>
                  A <strong>PDF to HTML</strong> converter pulls the text layer out as clean
                  HTML with <code>&lt;p&gt;</code>, <code>&lt;br&gt;</code>, and similar tags.
                  The trade-off is that you get a web page file — fine for publishing on a
                  website, but heavy for note-taking or code-based workflows.
                </p>
                <p>
                  A <strong>PDF to Markdown</strong> converter pulls the same text out but wraps
                  it in lightweight Markdown syntax with heading and bullet list detection. The
                  result is plain text you can open in any Markdown editor — Notion, Obsidian,
                  GitHub, VS Code — without fighting HTML tags. Use PDF to Markdown when you
                  want structured text for notes, docs, or code; use PDF to HTML when you want a
                  ready-to-publish web page. Most writers and developers use both tools
                  together — Markdown for the working copy, HTML for the published version.
                </p>

                <h3>Ready to Convert Your PDF to Markdown?</h3>
                <p>
                  You now know what a PDF to Markdown converter is, how pdf.js pulls the text
                  layer out and detects headings inside your browser, who uses it, and what
                  mistakes to avoid. The next step is to try it yourself. Open the tool above,
                  drop your PDF onto the upload zone, click Convert to Markdown, and download
                  the result. In a few seconds you will have a single Markdown file with every
                  page of your PDF as clean, structured text. It is free, private, and runs
                  fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF to Markdown converter above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7.5: COMPLETE A-TO-Z GUIDE (long-form SEO content)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to PDF to Markdown conversion">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  PDF to Markdown: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about turning a PDF into clean Markdown — heading detection, list parsing, and how to feed the text straight into Notion, Obsidian, or GitHub.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF to Markdown Converter?</h3>
                <p>
                  A <strong>PDF to Markdown converter</strong> is a tool that reads the text
                  layer inside a PDF and rebuilds it as a clean Markdown file with headings,
                  lists, and paragraphs. Instead of just dumping the words out as plain text,
                  the tool inspects each line, looks at its font size to guess which lines are
                  headings, and wraps everything in the right Markdown tags.
                </p>
                <p>
                  Think of it as a translator that speaks both PDF and Markdown. You give the
                  tool a PDF and it hands you back a <code>.md</code> file with <code>#</code>
                  for H1, <code>##</code> for H2, <code>###</code> for H3, dashes for bullet
                  lists, and blank lines between paragraphs. Nothing is uploaded. Nothing is
                  sent to a server. All extraction happens inside your browser with the
                  open-source pdf.js library.
                </p>

                <h3>Why Use Our Free PDF to Markdown Converter?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Clean, structured Markdown output.</strong> The tool produces plain
                    Markdown with headings, bullet lists, and paragraphs. Open it in any Markdown
                    editor — Notion, Obsidian, GitHub, VS Code — and the structure stays
                    intact.
                  </li>
                  <li>
                    <strong>Smart heading detection.</strong> For each page, the tool finds the
                    median font size, then marks lines with a much larger font as H1, H2, or H3.
                    The result reads like a real document outline, not a wall of plain text.
                  </li>
                  <li>
                    <strong>Bullet list parsing.</strong> Lines that start with bullet characters
                    (•, -, *) are wrapped as Markdown bullet list items. Numbered list lines
                    keep their numbers. Lists read cleanly in any Markdown viewer.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No
                    PDF is ever uploaded to a server. All extraction happens inside your browser
                    with pdf.js — perfect for sensitive contracts, NDAs, and research papers.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Convert as many PDFs as you want. No
                    watermarks. No daily limits. No hidden fees. The tool is free forever for
                    everyone.
                  </li>
                </ul>

                <h3>How PDF to Markdown Conversion Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the open-source <strong>pdf.js</strong>
                  library from Mozilla, the same engine that powers the Firefox PDF viewer. When
                  you click Convert, the tool does five things for every page:
                </p>
                <p>
                  First, pdf.js parses the PDF and loads one page into memory. Second, it calls
                  <code>getTextContent()</code> on that page, which returns every text run with
                  its position, font size, and style. Third, the tool groups these runs into
                  lines by matching their vertical position. Fourth, it computes the median
                  (middle) font size on the page and marks any line with a much larger font as
                  a heading — H1 for the largest, H2 for the next, H3 for slightly larger than
                  body text. Fifth, it detects bullet characters at the start of lines and
                  wraps them as Markdown list items. Every page is then joined into one
                  Markdown file with blank lines between paragraphs.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF never leaves your
                  device. That means your contracts, lecture notes, research papers, or
                  sensitive business documents stay completely private — perfect for material
                  you do not want to send through a cloud converter.
                </p>

                <h3>Step-by-Step: Using the PDF to Markdown Converter</h3>
                <p>Follow these four steps to pull structured Markdown out of any PDF:</p>
                <ol>
                  <li>
                    <strong>Upload your PDF.</strong> Click the drop zone and pick a PDF file,
                    drag and drop the file onto the zone, or paste a PDF from your clipboard with
                    Ctrl/Cmd + V. The page count and file size appear below the drop zone.
                  </li>
                  <li>
                    <strong>Click Convert to Markdown.</strong> Watch the progress bar move page
                    by page (Extracting text from page 5 of 30…). The tool pulls every text run,
                    groups them into lines, detects headings from font sizes, and wraps
                    everything in Markdown.
                  </li>
                  <li>
                    <strong>Preview the Markdown.</strong> See a preview of the extracted
                    Markdown below the drop zone. Scroll through to check that the heading
                    levels look right and the bullet lists read in the right order.
                  </li>
                  <li>
                    <strong>Click Download Markdown.</strong> Save the <code>.md</code> file to
                    your device. Open it in Notion, Obsidian, GitHub, VS Code, or any Markdown
                    editor. Tweak the heading levels, fix any odd line breaks, and reuse the
                    text in a blog, doc, or note.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF to Markdown Conversion</h3>
                <p>Here are three real jobs where a PDF to Markdown converter saves hours of work:</p>
                <ul>
                  <li>
                    <strong>A 50-page research paper for an Obsidian vault.</strong> A PhD
                    student finds a 50-page PDF paper they want to add to their Obsidian notes.
                    They drop the PDF in, click Convert, and save the <code>.md</code> file
                    straight into their vault. The headings and bullet lists come through so
                    the note is structured, not just a wall of text.
                  </li>
                  <li>
                    <strong>A 20-page product spec for a GitHub README.</strong> A developer
                    has a 20-page product spec PDF that needs to live on GitHub as a README. They
                    drop the PDF in, click Convert, copy the Markdown into the README, fix a few
                    heading levels, and push. The README is structured and readable.
                  </li>
                  <li>
                    <strong>A 10-page meeting agenda for Notion.</strong> A project manager has
                    a 10-page meeting agenda PDF they want to drop into Notion. They drop the
                    PDF in, click Convert, copy the Markdown into a new Notion page, and the
                    headings and bullet lists render cleanly with no re-typing required.
                  </li>
                </ul>

                <h3>Who Uses a PDF to Markdown Converter? Industries and Roles</h3>
                <p>Lots of people need structured Markdown out of PDFs. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Developers &amp; engineering.</strong> Developers turn PDF specs,
                    API docs, and design briefs into Markdown they can drop into a GitHub README,
                    a docs site, or an internal wiki. The structured output keeps the
                    heading hierarchy intact.
                  </li>
                  <li>
                    <strong>Students &amp; researchers.</strong> Students pull PDF papers,
                    textbook chapters, and lecture notes into Obsidian, Notion, or Logseq as
                    structured notes. The heading detection turns a wall of text into a
                    navigable outline.
                  </li>
                  <li>
                    <strong>Technical writers &amp; docs teams.</strong> Writers move product
                    manuals, user guides, and policy PDFs into Markdown-based docs sites (MkDocs,
                    Docusaurus, Hugo) so the headings, lists, and structure come through
                    cleanly.
                  </li>
                  <li>
                    <strong>Product &amp; project managers.</strong> PMs turn PDF briefs,
                    meeting agendas, and stakeholder notes into Markdown they can paste into
                    Notion, Linear, or GitHub Issues where the rest of the team works.
                  </li>
                  <li>
                    <strong>Bloggers &amp; content marketers.</strong> Writers pull quotes,
                    statistics, and outline structure out of PDF reports so they can drop them
                    into a Markdown-based blog (Hugo, Jekyll, Ghost) with no re-typing.
                  </li>
                </ul>

                <h3>PDF to Markdown Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about converting PDFs to Markdown. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Markdown</strong></dt>
                    <dd>A lightweight markup language created by John Gruber in 2004. Markdown
                    uses plain text characters like # for headings, - for bullets, and * for
                    bold. It is the default format for GitHub READMEs, Notion, Obsidian, and
                    most docs sites.</dd>
                  </div>
                  <div>
                    <dt><strong>PDF</strong></dt>
                    <dd>Portable Document Format. A file format from Adobe that preserves layout,
                    fonts, and images across any device. PDFs contain a text layer (the actual
                    words) and a visual layer (how those words are drawn on the page).</dd>
                  </div>
                  <div>
                    <dt><strong>Heading</strong></dt>
                    <dd>A line that marks the start of a section, usually in a larger font. In
                    Markdown, headings start with one or more # characters — # for H1, ## for H2,
                    ### for H3, and so on. The tool guesses headings from font sizes.</dd>
                  </div>
                  <div>
                    <dt><strong>Median Font Size</strong></dt>
                    <dd>The middle font size on a page, when all text runs are sorted by size.
                    The tool uses the median as a baseline so it can mark any line with a much
                    larger font as a heading. Median is more robust than average against very
                    large headings skewing the result.</dd>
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
                    page, including font size and position data, without sending the file to a
                    server.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your extracted Markdown will be clean and structured:</p>
                <ul>
                  <li>
                    <strong>Start with a real PDF, not a scan.</strong> The tool reads the text
                    layer inside the PDF. If the PDF is just photos of pages (a scan), there is
                    no text to extract. Run an OCR tool first to add a text layer, then convert.
                  </li>
                  <li>
                    <strong>Check the heading levels after.</strong> The tool guesses headings
                    from font sizes, which works well on clean PDFs but can miss headings on
                    PDFs with mixed font sizes. Open the Markdown in your editor and fix any
                    wrong heading levels before you publish.
                  </li>
                  <li>
                    <strong>Test on a small PDF first.</strong> Drop a 3-page PDF, run the tool,
                    and check the output. Confirm the heading detection and bullet list parsing
                    look right before you run a 100-page document through.
                  </li>
                  <li>
                    <strong>Expect clean structure, not pixel-perfect layout.</strong> The tool
                    rebuilds text in reading order with heading and list detection, but it does
                    not preserve fonts, colors, columns, or images. If you need a faithful
                    picture of the page, use our PDF to JPG tool.
                  </li>
                  <li>
                    <strong>Clean the Markdown in your editor.</strong> The raw output may have
                    odd line breaks from the PDF layout or false-positive headings. Open the
                    file in Notion, Obsidian, or VS Code, fix the structure, and apply your own
                    styling.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most PDF to Markdown problems:</p>
                <ul>
                  <li>
                    <strong>Trusting the heading detection blindly.</strong> The tool guesses
                    headings from font sizes. On PDFs with mixed fonts or unusual styling, it
                    may mark a large body text line as a heading, or miss a real heading that
                    uses the same font size as body text. Always check the result.
                  </li>
                  <li>
                    <strong>Trying to convert a scanned PDF.</strong> A scanned PDF has no
                    text layer — it is just photos of pages. The Markdown will be empty. Run
                    an OCR tool first to add a text layer, then convert.
                  </li>
                  <li>
                    <strong>Expecting tables to come through.</strong> The tool reads text in
                    reading order. Table text is pulled out row by row but the table structure
                    (cells, columns) is not preserved. You will need to rebuild the table by
                    hand in your Markdown editor.
                  </li>
                  <li>
                    <strong>Expecting images to come along.</strong> The tool extracts text
                    only. Images inside the PDF are not pulled out. If you need the images too,
                    use PDF to JPG, then add the image links to your Markdown by hand.
                  </li>
                </ul>

                <h3>PDF to Markdown vs PDF to HTML</h3>
                <p>
                  A <strong>PDF to HTML</strong> converter pulls the text layer out as clean
                  HTML with <code>&lt;p&gt;</code>, <code>&lt;br&gt;</code>, and similar tags.
                  The trade-off is that you get a web page file — fine for publishing on a
                  website, but heavy for note-taking or code-based workflows.
                </p>
                <p>
                  A <strong>PDF to Markdown</strong> converter pulls the same text out but wraps
                  it in lightweight Markdown syntax with heading and bullet list detection. The
                  result is plain text you can open in any Markdown editor — Notion, Obsidian,
                  GitHub, VS Code — without fighting HTML tags. Use PDF to Markdown when you
                  want structured text for notes, docs, or code; use PDF to HTML when you want a
                  ready-to-publish web page. Most writers and developers use both tools
                  together — Markdown for the working copy, HTML for the published version.
                </p>

                <h3>Ready to Convert Your PDF to Markdown?</h3>
                <p>
                  You now know what a PDF to Markdown converter is, how pdf.js pulls the text
                  layer out and detects headings inside your browser, who uses it, and what
                  mistakes to avoid. The next step is to try it yourself. Open the tool above,
                  drop your PDF onto the upload zone, click Convert to Markdown, and download
                  the result. In a few seconds you will have a single Markdown file with every
                  page of your PDF as clean, structured text. It is free, private, and runs
                  fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF to Markdown converter above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ════════════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-to-markdown/" />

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
              Ready to Extract Markdown from Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Pull the text out of every page as clean Markdown with headings and lists. Download one file with all pages in order. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <FileText className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-to-html/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to HTML</a>{' · '}
              <a href="/pdf-add-text/" className="text-white/80 underline underline-offset-2 hover:text-white">Add Text to PDF</a>{' · '}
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
