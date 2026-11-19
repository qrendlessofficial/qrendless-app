'use client';

import { pdfSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import {
  RotateCw,
  Download,
  Loader2,
  Settings2,
  Zap,
  Shield,
  ArrowRight,
  MousePointerClick,
  FileDown,
  FileText,
  Eye,
  Smartphone,
  Boxes,
  CheckCircle2,
  ArrowLeft,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("90° · 180° · 270°", "100% Browser-Based", "No Sign-up Needed", "Pick Pages")
// were removed across Tasks 31 + 32. The STATS BAR section that rendered them
// was also removed below to avoid an empty stats bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Rotation', desc: 'Pick an angle and click Rotate. The change is saved inside the PDF in seconds. No waiting, no page reload. Permanent fix.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf-lib does all the work inside your browser. No uploads, no tracking, no copies.', color: 'from-primary to-primary' },
  { icon: RotateCw, title: 'Three Angles', desc: 'Rotate 90° clockwise, 90° counterclockwise, or 180°. The tool adds the rotation to any existing rotation, so 90° + 90° = 180°.', color: 'from-amber-600 to-amber-500' },
  { icon: Eye, title: 'See Thumbnails First', desc: 'Page thumbnails show up after upload so you know exactly which page is upside down. Rotate pages one by one, or all at once.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: RotateCw, name: 'Fix Scanned Pages', desc: 'Some pages from a scanner come out sideways or upside down. Rotate just those pages and keep the rest untouched.' },
  { icon: FileText, name: 'Phone Photos', desc: 'Photos of documents taken in portrait often land sideways in a PDF. Rotate them so the text reads the right way.' },
  { icon: Smartphone, name: 'Fix Email Attachments', desc: 'A PDF you got by email has a page turned the wrong way. Rotate that one page and re-send it. Easy fix.' },
  { icon: Eye, name: 'Landscape Pages', desc: 'A report has a wide table on a landscape page that displays sideways in your viewer. Rotate it so it reads top to bottom.' },
  { icon: FileDown, name: 'Slide Decks', desc: 'Exported slides sometimes come out rotated wrong. Fix every slide in one click with the Rotate all buttons.' },
  { icon: Boxes, name: 'Form Pages', desc: 'A multi-page form was scanned with one page flipped. Rotate only that page. Keep every other page in place.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a PDF, drag and drop, or paste from your clipboard. The tool shows thumbnails of every page. Your file stays on your device.' },
  { icon: Settings2, title: '2. Rotate Pages', desc: 'Turn every page at once with the Rotate all buttons, or click the rotate button on individual thumbnails to turn just those pages.' },
  { icon: FileDown, title: '3. Rotate and Download', desc: 'Click "Rotate PDF". The rotation is saved permanently in the file. Then click "Download" to save the fixed PDF.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF rotator free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Rotate one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF rotator work?', a: 'The tool loads your PDF inside your browser using pdf-lib. You rotate pages with the buttons — all pages at once, or one thumbnail at a time. The tool adds your rotation to the current page rotation and saves the result. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All rotation happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'What rotations can I apply?', a: 'You can rotate by 90° clockwise (right), 90° counterclockwise (left), or 180° (upside down then back, which is the same as flipping). The tool adds your rotation to any existing rotation, so applying 90° twice gives you 180°.' },
  { q: 'Can I rotate only some pages?', a: 'Yes. Click the rotate button on any thumbnail to turn that page 90° clockwise — click again to turn it more. Only the pages you clicked get rotated; the rest stay as they were. Click "Rotate PDF" to save the result.' },
  { q: 'Is the rotation permanent?', a: 'Yes. The rotation is saved inside the PDF file itself. When you download the new PDF and open it in any PDF viewer, the pages will be rotated. The change is permanent — you do not need to re-rotate every time you open the file.' },
  { q: 'What if I rotate a page the wrong way?', a: 'Just upload the original PDF again and pick the correct rotation. You can also apply the opposite rotation (e.g. apply 270° to undo a 90° rotation) to fix a mistake. The tool always works on the original file you upload, so you can start over any time.' },
  { q: 'Will the rotation reduce the PDF quality?', a: 'No. Rotation in a PDF is a metadata change, not a re-render. The tool simply tells the PDF viewer which way to display each page. The text and images inside the PDF stay exactly as they were, with no quality loss.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface Thumb {
  url: string;
  pageNum: number;
  rotation: number; // current rotation of this page in the source PDF
}

// Track per-page user-applied rotation deltas (0/90/180/270) keyed by 1-based page number.
// These are accumulated in the UI without rebuilding the PDF; a single "Rotate PDF" click
// applies them all to the source document in one pass.
const MAX_THUMBS = 16;

// PDFCraft page_rotate filters (subset: all/even/odd page numbers, orientation:
// all/landscape/portrait as displayed). Helpers below mirror engine::page_filter.
function parsePageFilter(input: string, total: number): number[] {
  const out: number[] = [];
  for (const part of input.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const dash = trimmed.indexOf('-');
    if (dash >= 0) {
      const a = parseInt(trimmed.slice(0, dash).trim(), 10);
      const b = parseInt(trimmed.slice(dash + 1).trim(), 10);
      if (Number.isNaN(a) || Number.isNaN(b) || a < 1 || b < 1 || b < a) continue;
      for (let p = a; p <= Math.min(b, total); p += 1) out.push(p);
    } else {
      const n = parseInt(trimmed, 10);
      if (!Number.isNaN(n) && n >= 1 && n <= total) out.push(n);
    }
  }
  return out;
}

// The 1-based pages of `numPages` that pass the range, subset and orientation
// filters. `landscape` holds one display-orientation flag per page (undefined
// when unknown — unknown pages pass the orientation test).
function matchFilterPages(
  rangeText: string,
  subset: 'all' | 'even' | 'odd',
  orientation: 'all' | 'landscape' | 'portrait',
  numPages: number,
  landscape: (boolean | undefined)[],
): number[] {
  const listed = rangeText.trim()
    ? parsePageFilter(rangeText, numPages)
    : Array.from({ length: numPages }, (_, i) => i + 1);
  return listed.filter((p) => {
    if (subset === 'even' && p % 2 !== 0) return false;
    if (subset === 'odd' && p % 2 !== 1) return false;
    if (orientation !== 'all') {
      const isLand = landscape[p - 1];
      if (isLand !== undefined) {
        if (orientation === 'landscape' && !isLand) return false;
        if (orientation === 'portrait' && isLand) return false;
      }
    }
    return true;
  });
}


// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfRotatorClient() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [thumbs, setThumbs] = useState<Thumb[]>([]);
  // Per-page rotation deltas the user has queued up: { [pageNum]: 90 | 180 | 270 | 0 }
  const [pageRotations, setPageRotations] = useState<Record<number, number>>({});
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isGeneratingThumbs, setIsGeneratingThumbs] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false); // mobile-only settings drawer (same pattern as Merge PDF)
  // Instant drawer response: flip the drawer DOM synchronously in the tap frame.
  // React's async commit (measured ~40ms desktop dev; 100-300ms on phones) must
  // never delay the first animation frame. State stays the source of truth — the
  // re-render that follows writes the exact same values, so DOM and state agree.
  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const openSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    if (backdropRef.current) backdropRef.current.style.display = 'block';
    if (closeBtnRef.current) closeBtnRef.current.style.display = 'inline-flex';
    setSettingsOpen(true);
  };
  const closeSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    if (backdropRef.current) backdropRef.current.style.display = 'none';
    if (closeBtnRef.current) closeBtnRef.current.style.display = 'none';
    setSettingsOpen(false);
  };
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultBlobUrlRef = useRef<string | null>(null);
  const thumbUrlsRef = useRef<string[]>([]);
  // Cache the raw source bytes so per-thumbnail rotate can re-render without
  // re-loading the file from disk on every click.
  const srcBytesRef = useRef<Uint8Array | null>(null);
  // Display orientation (landscape?) of every page, read once per file with
  // pdf-lib — powers the PDFCraft page_rotate orientation filter.
  const pageMetaRef = useRef<(boolean | undefined)[] | null>(null);
  // PDFCraft page_rotate filter state: page range text, even/odd, landscape/portrait.
  const [filterRange, setFilterRange] = useState<string>('');
  const [filterSubset, setFilterSubset] = useState<'all' | 'even' | 'odd'>('all');
  const [filterOrientation, setFilterOrientation] = useState<'all' | 'landscape' | 'portrait'>('all');

  // Auto-close the mobile settings drawer whenever the workspace leaves the file state
  useEffect(() => {
    if (!pdfFile || resultBlobUrl) setSettingsOpen(false);
  }, [pdfFile, resultBlobUrl]);

  useEffect(() => { resultBlobUrlRef.current = resultBlobUrl; }, [resultBlobUrl]);
  useEffect(() => { thumbUrlsRef.current = thumbs.map((t) => t.url); }, [thumbs]);
  useEffect(() => {
    return () => {
      if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
      thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    };
  }, []);

  // ─── Render one thumbnail at a given rotation ───
  // Kept as an inner helper so we can re-render a single page after the user
  // clicks the per-thumbnail rotate button without re-loading the whole PDF.
  const renderThumb = useCallback(async (
    pdfBytes: Uint8Array,
    pageNum: number,
    addedRotation: 0 | 90 | 180 | 270,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pdfjsLib: any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pdfDoc: any,
  ): Promise<string | null> => {
    const page = await pdfDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale: 0.4, rotation: addedRotation });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.7));
    try { await page.cleanup(); } catch { /* ignore */ }
    if (!blob) return null;
    return URL.createObjectURL(blob);
  }, []);

  // ─── Load PDF + render thumbnails ───
  const loadPdf = useCallback(async (file: File) => {
    const sizeErr = pdfSizeRejection(file.size, file.name);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Please pick a PDF file (.pdf).');
      return;
    }
    setError(null);
    setIsReading(true);
    setIsGeneratingThumbs(false);
    // clear previous
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setThumbs([]);
    setNumPages(null);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setProgressLabel('');
    setPageRotations({});
    srcBytesRef.current = null;
    pageMetaRef.current = null;
    setFilterRange('');
    setFilterSubset('all');
    setFilterOrientation('all');
    setPdfFile(file);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      srcBytesRef.current = bytes;
      // Hand pdf.js its OWN copy: it may detach the buffer it receives, which
      // would make later buf.slice() calls (thumbnail re-renders) throw silently.
      const loadingTask = pdfjsLib.getDocument({ data: bytes.slice(), disableRange: true, disableStream: true });
      const pdf = await loadingTask.promise;
      setNumPages(pdf.numPages);
      setIsReading(false);
      setIsGeneratingThumbs(true);
      // Render thumbnails for first N pages
      const total = Math.min(pdf.numPages, MAX_THUMBS);
      const newThumbs: Thumb[] = [];
      for (let i = 1; i <= total; i++) {
        const url = await renderThumb(bytes, i, 0, pdfjsLib, pdf);
        if (url) {
          newThumbs.push({ url, pageNum: i, rotation: 0 });
          setThumbs([...newThumbs]);
        }
      }
      try { await pdf.cleanup(); } catch { /* ignore */ }
      // Read each page's display orientation with pdf-lib (width vs height after
      // the page's own /Rotate) so the landscape/portrait filter can be applied.
      try {
        const { PDFDocument } = await import('pdf-lib');
        const libDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        pageMetaRef.current = libDoc.getPages().map((p) => {
          const { width, height } = p.getSize();
          const rot = ((p.getRotation().angle % 360) + 360) % 360;
          return rot === 90 || rot === 270 ? height > width : width > height;
        });
      } catch {
        pageMetaRef.current = null;
      }
    } catch {
      setError('Could not read that PDF. It may be damaged or password-protected.');
      setPdfFile(null);
      setNumPages(null);
      setThumbs([]);
      srcBytesRef.current = null;
    } finally {
      setIsReading(false);
      setIsGeneratingThumbs(false);
    }
  }, [renderThumb]);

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
        if (items[i].type === 'application/pdf') {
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

  // ─── Rotate ONE page 90° clockwise (UI-only — no PDF rebuild) ───
  // Increments the per-page rotation delta in state and re-renders the
  // thumbnail with the new total rotation so the user sees the change.
  const handleRotatePage = useCallback(async (pageNum: number) => {
    if (!srcBytesRef.current) return;
    const newRotation = ((pageRotations[pageNum] || 0) + 90) % 360 as 0 | 90 | 180 | 270;
    setPageRotations((prev) => ({ ...prev, [pageNum]: newRotation }));
    // Re-render just this thumbnail with the new rotation applied
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const buf = srcBytesRef.current;
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf.slice()), disableRange: true, disableStream: true });
      const pdf = await loadingTask.promise;
      const newUrl = await renderThumb(buf, pageNum, newRotation, pdfjsLib, pdf);
      try { await pdf.cleanup(); } catch { /* ignore */ }
      if (newUrl) {
        setThumbs((prev) => prev.map((t) => {
          if (t.pageNum !== pageNum) return t;
          if (t.url.startsWith('blob:')) URL.revokeObjectURL(t.url);
          return { ...t, url: newUrl, rotation: newRotation };
        }));
      }
    } catch {
      // ignore render errors — rotation state already updated
    }
  }, [pageRotations, renderThumb]);

  // ─── Rotate ALL pages by a given delta (UI-only — no PDF rebuild) ───
  const handleRotateAll = useCallback(async (delta: 90 | 180 | 270) => {
    if (!srcBytesRef.current || !numPages) return;
    const newRotations: Record<number, number> = {};
    for (let i = 1; i <= numPages; i++) {
      newRotations[i] = ((pageRotations[i] || 0) + delta) % 360;
    }
    setPageRotations(newRotations);
    // Re-render all thumbnails with their new rotations
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const buf = srcBytesRef.current;
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf.slice()), disableRange: true, disableStream: true });
      const pdf = await loadingTask.promise;
      const total = Math.min(numPages, MAX_THUMBS);
      for (let i = 1; i <= total; i++) {
        const r = newRotations[i] as 0 | 90 | 180 | 270;
        const newUrl = await renderThumb(buf, i, r, pdfjsLib, pdf);
        if (newUrl) {
          setThumbs((prev) => prev.map((t) => {
            if (t.pageNum !== i) return t;
            if (t.url.startsWith('blob:')) URL.revokeObjectURL(t.url);
            return { ...t, url: newUrl, rotation: r };
          }));
        }
      }
      try { await pdf.cleanup(); } catch { /* ignore */ }
    } catch {
      // ignore render errors
    }
  }, [pageRotations, numPages, renderThumb]);

  // ─── Rotate matching pages by a delta (PDFCraft page_rotate parity) ───
  // Applies the quarter/half turn only to pages passing the range, even/odd and
  // landscape/portrait filters, exactly like PDFCraft's Rotate Pages dialog.
  const handleRotateFiltered = useCallback(async (delta: 90 | 180 | 270) => {
    if (!srcBytesRef.current || !numPages) return;
    const matches = matchFilterPages(filterRange, filterSubset, filterOrientation, numPages, pageMetaRef.current ?? []);
    if (matches.length === 0) {
      setError('No pages match the filters.');
      return;
    }
    setError(null);
    const targetSet = new Set<number>(matches);
    const newRotations: Record<number, number> = {};
    for (let i = 1; i <= numPages; i++) {
      if (targetSet.has(i)) {
        newRotations[i] = ((pageRotations[i] || 0) + delta) % 360;
      } else if (pageRotations[i]) {
        newRotations[i] = pageRotations[i];
      }
    }
    setPageRotations(newRotations);
    // Re-render the visible thumbnails that changed, same as handleRotateAll.
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const buf = srcBytesRef.current;
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf.slice()), disableRange: true, disableStream: true });
      const pdf = await loadingTask.promise;
      const total = Math.min(numPages, MAX_THUMBS);
      for (let i = 1; i <= total; i++) {
        if (!targetSet.has(i)) continue;
        const r = (newRotations[i] ?? 0) as 0 | 90 | 180 | 270;
        const newUrl = await renderThumb(buf, i, r, pdfjsLib, pdf);
        if (newUrl) {
          setThumbs((prev) => prev.map((t) => {
            if (t.pageNum !== i) return t;
            if (t.url.startsWith('blob:')) URL.revokeObjectURL(t.url);
            return { ...t, url: newUrl, rotation: r };
          }));
        }
      }
      try { await pdf.cleanup(); } catch { /* ignore */ }
    } catch {
      // ignore render errors — rotation state already updated
    }
  }, [filterRange, filterSubset, filterOrientation, numPages, pageRotations, renderThumb]);

  // ─── Rotate the PDF (apply per-page rotations to source) ───
  const handleRotate = useCallback(async () => {
    if (!pdfFile || !numPages) return;
    // Only apply pages that have a non-zero rotation delta.
    const targetPages = new Set<number>();
    for (let i = 1; i <= numPages; i++) {
      if ((pageRotations[i] || 0) !== 0) targetPages.add(i);
    }
    if (targetPages.size === 0) {
      setError('Pick a rotation first: click rotate on a thumbnail, or use a global "Rotate all" button.');
      return;
    }
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDF...');
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    try {
      const { PDFDocument, degrees } = await import('pdf-lib');
      setProgressLabel('Reading file...');
      setProgress(20);
      const bytes = await pdfFile.arrayBuffer();
      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      if (pdfDoc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      const pages = pdfDoc.getPages();
      setProgressLabel('Rotating pages...');
      setProgress(50);
      for (let i = 0; i < pages.length; i++) {
        const pageNum = i + 1;
        if (targetPages.has(pageNum)) {
          const page = pages[i];
          const current = page.getRotation().angle;
          const delta = pageRotations[pageNum] || 0;
          page.setRotation(degrees((current + delta) % 360));
        }
      }
      setProgressLabel('Saving PDF...');
      const outBytes = await pdfDoc.save();
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultBlobUrl(url);
      resultBlobUrlRef.current = url;
      setResultSize(blob.size);
      setProgress(100);
      setProgressLabel('Done!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while rotating. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [pdfFile, numPages, pageRotations]);

  // ─── Download the result ───
  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !pdfFile) return;
    const link = document.createElement('a');
    const baseName = pdfFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-rotated.pdf`;
    link.href = resultBlobUrl;
    link.click();
  }, [resultBlobUrl, pdfFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    thumbUrlsRef.current.forEach((u) => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    pageMetaRef.current = null;
    setFilterRange('');
    setFilterSubset('all');
    setFilterOrientation('all');
    setPdfFile(null);
    setNumPages(null);
    setThumbs([]);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setProgressLabel('');
    setError(null);
    setPageRotations({});
    srcBytesRef.current = null;
  }, []);

  // Count of pages with a queued rotation delta > 0
  const rotatedCount = Object.values(pageRotations).filter((r) => r !== 0).length;

  // Pages matching the PDFCraft page_rotate filters (live, during render).
  const filteredMatches = numPages
    ? matchFilterPages(filterRange, filterSubset, filterOrientation, numPages, pageMetaRef.current ?? []).length
    : 0;

  return (
    <ContentPageShell>
      <div className={pdfFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (gold-standard small-size pattern from PDF Compressor)
            ═══════════════════════════════════════════════════════════════════ */}
        {!pdfFile && (
          <PdfToolHero
            icon={<RotateCw className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Rotator"
            tagline="Rotate all pages or only the ones you pick by 90°, 180°, or 270°. See thumbnails first. 100% browser-based — your PDF never leaves your device."
          />
        )}

        {/* SECTION 2: STATS BAR removed per user request — all 4 stat entries
            were removed across Tasks 31 + 32, leaving an empty MARKETING_STATS
            array. Removing the whole block to avoid an empty stats bar. */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={pdfFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!pdfFile ? (
                <div className="max-w-3xl mx-auto">
                  {/* ── UPLOAD DROPZONE (ilovepdf pattern: icon + drop text + Select button + hint) ── */}
                  <PdfUploadDropzone
                    fileInputRef={fileInputRef}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onFileInput={handleFileInput}
                    dragOver={dragOver}
                    isProcessing={isReading}
                    error={error}
                    ariaLabel="Upload a PDF: click, drag and drop, or paste from clipboard"
                    accept="application/pdf,.pdf"
                    multiple={false}
                    buttonLabel="Select PDF files"
                  />
                </div>
              ) : resultBlobUrl ? (
                /* ── RESULT CARD (preserved) ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/50/15 text-primary shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your rotated PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {rotatedCount} page{rotatedCount === 1 ? '' : 's'} rotated · {formatBytes(resultSize)}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          <Download className="h-4 w-4" /> Download
                        </Button>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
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
                  {/* LEFT NAV RAIL — shared component, all 40 PDF tools */}
                  <PdfToolNavRail activeHref="/pdf-rotator/" />
                  {/* WORKSPACE — existing split-view */}
                  <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  {/* Scoped style: flat (no curve) + ALL page scroll locked + hidden scrollbar (full scroll feel) + hide divider line */}
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .compressor-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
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
                    /* ── Mobile-only settings drawer (Rotate PDF tool — desktop lg+ completely untouched) ── */
                    @media (max-width: 1023px) {
                      .pdf-mobile-drawer aside {
                        position: fixed !important;
                        top: 57px !important;
                        right: 0 !important;
                        left: auto !important;
                        bottom: auto !important;
                        width: min(85vw, 360px) !important;
                        height: calc(100dvh - 57px) !important;
                        max-height: calc(100dvh - 57px) !important;
                        border-top: 0 !important;
                        border-left: 1px solid rgba(0, 0, 0, 0.12) !important;
                        z-index: 190 !important;
                        transform: translateX(105%) !important;
                        transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1) !important;
                        will-change: transform !important;
                        box-shadow: -10px 0 34px rgba(0, 0, 0, 0.28) !important;
                      }
                      .pdf-mobile-drawer.drawer-open aside { transform: translateX(0) !important; }
                      .pdf-mobile-drawer.drawer-open .pdf-drawer-back { visibility: hidden !important; }
                      .pdf-mobile-drawer aside > div:first-child { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                      .pdf-drawer-backdrop { animation: pdfBackdropIn 0.15s ease both; will-change: opacity; }
                    }
                    @keyframes pdfBackdropIn { from { opacity: 0; } to { opacity: 1; } }
                  `}</style>
                  {/* Persistent file input — always in DOM so post-upload "Add more" works without a separate dropzone ref */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="Rotate PDF"
                    icon={<RotateCw className="h-5 w-5" />}
                    headerBadge={
                      <button
                        type="button"
                        onClick={handleReset}
                        className="pdf-drawer-back group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                        Back
                      </button>
                    }
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                        {numPages && numPages > MAX_THUMBS && (
                          <span className="block mb-2 text-[10px] sm:text-xs text-muted-foreground text-center">
                            Showing first {MAX_THUMBS} of {numPages} pages
                          </span>
                        )}
                        {thumbs.length === 0 ? (
                          <div className="flex items-center justify-center py-6 text-muted-foreground">
                            {isGeneratingThumbs ? (
                              <div className="flex items-center gap-2 text-xs">
                                <Loader2 className="h-4 w-4 animate-spin" /> Generating thumbnails...
                              </div>
                            ) : (
                              <span className="text-xs">No thumbnails.</span>
                            )}
                          </div>
                        ) : (
                          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-3 flex-1 content-start">
                            {thumbs.map((t) => {
                              const applied = pageRotations[t.pageNum] || 0;
                              return (
                                <div key={t.pageNum} className="text-center">
                                  <div
                                    className={`relative aspect-[3/4] bg-muted/30 rounded-md overflow-hidden border ${applied !== 0 ? 'border-primary/60 ring-1 ring-primary/20' : 'border-border/40'} flex items-center justify-center p-1`}
                                  >
                                    {/* The thumbnail URL is already re-rendered by pdf.js at
                                        t.rotation degrees. Apply CSS rotation ONLY for the
                                        remaining difference between the desired rotation and
                                        the rendered rotation — otherwise the image is rotated
                                        twice (pdf.js render + CSS transform), showing e.g.
                                        180° when the user asked for 90°. */}
                                    <img
                                      src={t.url}
                                      alt={`Page ${t.pageNum}`}
                                      className="max-w-full max-h-full object-contain pointer-events-none"
                                      draggable={false}
                                      style={{ transform: `rotate(${((((applied - t.rotation) % 360) + 360) % 360)}deg)` }}
                                    />
                                    {/* Top-right: per-page rotate button (RotateCw) */}
                                    <button
                                      type="button"
                                      onClick={() => handleRotatePage(t.pageNum)}
                                      className="absolute top-1 right-1 z-10 inline-flex items-center justify-center h-6 w-6 rounded-md bg-background/80 backdrop-blur-sm hover:bg-primary/15 hover:text-primary text-foreground transition-colors active:scale-90 shadow-sm border border-border/40"
                                      aria-label={`Rotate page ${t.pageNum} 90 degrees clockwise`}
                                      title="Rotate 90° clockwise"
                                    >
                                      <RotateCw className="h-3.5 w-3.5" />
                                    </button>
                                    {/* Top-left: applied-rotation badge */}
                                    {applied !== 0 && (
                                      <span className="absolute top-1 left-1 z-10 inline-flex items-center gap-0.5 h-6 px-1.5 rounded-md bg-primary text-primary-foreground text-[9px] font-bold tabular-nums shadow-sm">
                                        {applied}°
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10px] mt-1 font-semibold text-foreground">Page {t.pageNum}</div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* Summary — informational always-selected button row */}
                        <button
                          type="button"
                          onClick={() => {}}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors hover:bg-primary/5 -mx-1 bg-primary/5"
                          aria-pressed
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">{rotatedCount > 0 ? `${rotatedCount} page${rotatedCount === 1 ? '' : 's'} queued` : 'No pages queued'}</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug tabular-nums">{numPages ?? '—'} page{(numPages ?? 0) === 1 ? '' : 's'} in source · click thumbnails or use the actions below</p>
                          </div>
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border bg-primary border-primary text-primary-foreground scale-100">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                          </div>
                        </button>

                        {/* Rotate all 90° — action button row */}
                        <button
                          type="button"
                          onClick={() => handleRotateAll(90)}
                          disabled={isProcessing || !numPages}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors hover:bg-primary/5 -mx-1 disabled:opacity-50 disabled:pointer-events-none"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-foreground">Rotate all 90°</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Clockwise quarter turn — every page turns right</p>
                          </div>
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border opacity-0 group-hover:opacity-40 scale-90">
                            <RotateCw className="h-3.5 w-3.5" />
                          </div>
                        </button>

                        {/* Rotate all 180° — action button row */}
                        <button
                          type="button"
                          onClick={() => handleRotateAll(180)}
                          disabled={isProcessing || !numPages}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors hover:bg-primary/5 -mx-1 disabled:opacity-50 disabled:pointer-events-none"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-foreground">Rotate all 180°</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Half-turn — every page is upside down</p>
                          </div>
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border opacity-0 group-hover:opacity-40 scale-90">
                            <RotateCw className="h-3.5 w-3.5" />
                          </div>
                        </button>

                        {/* Rotate all 270° — action button row (last without border-b) */}
                        <button
                          type="button"
                          onClick={() => handleRotateAll(270)}
                          disabled={isProcessing || !numPages}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors hover:bg-primary/5 -mx-1 disabled:opacity-50 disabled:pointer-events-none"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-foreground">Rotate all 270°</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Counter-clockwise quarter turn — every page turns left</p>
                          </div>
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border opacity-0 group-hover:opacity-40 scale-90">
                            <RotateCw className="h-3.5 w-3.5" />
                          </div>
                        </button>

                        {/* Rotate a range or subset — PDFCraft page_rotate parity:
                            pages list ("2-8, 11"), even/odd page numbers, landscape/portrait as displayed */}
                        <div className="py-4 px-3 -mx-1 space-y-2">
                          <p className="text-sm font-bold uppercase tracking-wide text-foreground">Rotate a range or subset</p>
                          <div>
                            <Label htmlFor="rot-filter-range" className="text-[10px] font-semibold">Pages (empty = all pages, e.g. 2-8, 11)</Label>
                            <Input
                              id="rot-filter-range"
                              type="text"
                              value={filterRange}
                              onChange={(e) => setFilterRange(e.target.value)}
                              placeholder={numPages ? `e.g. 2-${Math.min(8, numPages)}` : 'e.g. 2-8, 11'}
                              className="mt-1 h-8 text-xs tabular-nums"
                              autoComplete="off"
                              spellCheck={false}
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <Label htmlFor="rot-filter-subset" className="text-[10px] font-semibold">Page numbers</Label>
                              <select
                                id="rot-filter-subset"
                                value={filterSubset}
                                onChange={(e) => setFilterSubset(e.target.value === 'even' ? 'even' : e.target.value === 'odd' ? 'odd' : 'all')}
                                className="mt-1 h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
                              >
                                <option value="all">All</option>
                                <option value="even">Even</option>
                                <option value="odd">Odd</option>
                              </select>
                            </div>
                            <div>
                              <Label htmlFor="rot-filter-orient" className="text-[10px] font-semibold">Orientation</Label>
                              <select
                                id="rot-filter-orient"
                                value={filterOrientation}
                                onChange={(e) => setFilterOrientation(e.target.value === 'landscape' ? 'landscape' : e.target.value === 'portrait' ? 'portrait' : 'all')}
                                className="mt-1 h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground"
                              >
                                <option value="all">All</option>
                                <option value="landscape">Landscape</option>
                                <option value="portrait">Portrait</option>
                              </select>
                            </div>
                          </div>
                          <p className="text-[10px] text-muted-foreground tabular-nums leading-snug">
                            {numPages
                              ? `${filteredMatches} of ${numPages} page${numPages === 1 ? '' : 's'} match the filters.`
                              : 'Load a PDF to use the filters.'}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleRotateFiltered(90)}
                              disabled={isProcessing || !numPages}
                              className="h-8 rounded-full text-[11px]"
                            >
                              <RotateCw className="h-3 w-3" /> Match 90°
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleRotateFiltered(180)}
                              disabled={isProcessing || !numPages}
                              className="h-8 rounded-full text-[11px]"
                            >
                              <RotateCw className="h-3 w-3" /> Match 180°
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleRotateFiltered(270)}
                              disabled={isProcessing || !numPages}
                              className="h-8 rounded-full text-[11px]"
                            >
                              <RotateCw className="h-3 w-3" /> Match 270°
                            </Button>
                          </div>
                          <p className="text-[10px] text-muted-foreground leading-snug">
                            Turns only the matching pages. Each click adds to that page&apos;s queued rotation — click Rotate PDF to save.
                          </p>
                        </div>
                      </div>
                    }
                    actionLabel={`Rotate PDF${rotatedCount > 0 ? ` (${rotatedCount})` : ''}`}
                    onAction={handleRotate}
                    isProcessing={isProcessing}
                    actionDisabled={!numPages || rotatedCount === 0}
                    progress={isProcessing ? progress : null}
                    actionHint={isProcessing && progressLabel ? progressLabel : 'Use the buttons on the right to rotate every page, or click rotate on individual thumbnails on the left. Each click adds 90°.'}
                  />
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                  </div>
                </div>
              )}

              {/* ── Mobile-only settings drawer controls (Rotate PDF — desktop lg+ uses inline sidebar, untouched) ──
                  GATED: only rendered while the split-view workspace exists (file uploaded, no result yet). */}
              {pdfFile && !resultBlobUrl && (
                <>
                  <div
                    ref={backdropRef}
                    className="pdf-drawer-backdrop lg:hidden fixed inset-0 top-[57px] z-[180] bg-black/45"
                    style={{ display: settingsOpen ? 'block' : 'none' }}
                    onClick={closeSettingsNow}
                    aria-hidden="true"
                  />
                  <button
                    ref={closeBtnRef}
                    type="button"
                    onClick={closeSettingsNow}
                    className="lg:hidden fixed top-[68px] right-3 z-[200] inline-flex h-9 w-9 items-center justify-center rounded-full bg-card/95 dark:bg-slate-800/95 text-foreground dark:text-slate-200 shadow-lg border border-border dark:border-slate-700"
                    style={{ display: settingsOpen ? 'inline-flex' : 'none' }}
                    aria-label="Close settings panel"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                  </button>
                  <button
                    type="button"
                    onClick={openSettingsNow}
                    aria-expanded={settingsOpen}
                    aria-label="Open settings panel"
                    className="lg:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-[3px_3px_0_0_rgba(25,28,35,0.5)] active:scale-95 transition-transform"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><circle cx="9" cy="6" r="2.2" /><line x1="4" y1="12" x2="20" y2="12" /><circle cx="15" cy="12" r="2.2" /><line x1="4" y1="18" x2="20" y2="18" /><circle cx="7" cy="18" r="2.2" /></svg>
                    Settings
                  </button>
                </>
              )}
          </div>
        </section>


        {!pdfFile && (<>
          {/* Demo image — clean text-free illustration with SEO microdata */}
          <ToolDemoImage
          src="/images/pdf-tools/pdf-rotator.webp"
          alt="Free online PDF rotator illustration showing document pages rotating with circular arrows"
          ariaLabel="pdf-rotator illustration"
          eager={false}
          />
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                The Best Free PDF Rotator
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Three angles, per-page control, live thumbnails. No signup, no watermark, no limits. 100% browser-based.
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
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Rotate a PDF in 3 Steps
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
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Rotate PDFs for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From scanned pages to phone photos to slide decks — fix wrong rotations fast.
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
            SECTION 7.5: COMPLETE A-TO-Z GUIDE
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to rotating PDF pages">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF Rotator: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about rotating PDF pages — 90, 180, or 270 degrees, rotate all pages at once or one at a time, and how to make the change permanent.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Rotator?</h3>
                <p>
                  A <strong>PDF rotator</strong> is a tool that changes the orientation of one or more pages in a PDF. Instead of opening the PDF in an editor, rotating each page by hand, and re-exporting, you drop the file onto the tool, turn all pages at once or just the ones you need, click one button, and get back a new PDF with the rotated pages in their new orientation.
                </p>
                <p>
                  Think of it as a digital spin for pages. You tell the tool which pages to spin and by how much, and it adds the rotation to the page metadata so any viewer will display those pages the new way. The change is saved permanently inside the PDF, so the rotated result opens the same way in any reader. Nothing is uploaded. Nothing is sent to a server. Everything happens inside your browser.
                </p>

                <h3>Why Use Our Free PDF Rotator?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Three rotation options.</strong> Pick 90 degrees clockwise (right), 90 degrees counterclockwise (left), or 180 degrees (upside down then back, which is the same as flipping). The tool adds the rotation to any existing rotation, so applying 90 twice gives you 180.
                  </li>
                  <li>
                    <strong>All pages or one at a time.</strong> Use the Rotate all buttons for a uniform spin across the whole document, or click the rotate button on individual thumbnails to turn only those pages. The rest of the pages keep their original orientation.
                  </li>
                  <li>
                    <strong>Permanent change.</strong> The rotation is saved inside the PDF file itself using pdf-lib. When you download the new PDF and open it in any viewer, the pages will be rotated. The change is permanent — you do not need to re-rotate every time you open the file.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No PDF is ever uploaded to a server. The whole job runs inside your browser using the pdf-lib JavaScript library.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Rotate as many PDFs as you want. No watermarks, no daily limits, no hidden fees. The tool is free forever.
                  </li>
                </ul>

                <h3>How PDF Rotation Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the <strong>pdf-lib</strong> JavaScript library. When you click Rotate &amp; Download, the tool does four things:
                </p>
                <p>
                  First, it loads your PDF into memory and reads the rotation value on every page. Second, it reads which pages you rotated with the buttons. Third, for every rotated page, it adds the queued rotation to the existing rotation value on that page. Fourth, it saves the new PDF and offers it for download.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF never leaves your device. That means your contracts, scanned documents, or client work stay completely private — perfect for sensitive material you cannot risk uploading to a random website.
                </p>

                <h3>Step-by-Step: Using the PDF Rotator</h3>
                <p>Follow these four steps to rotate a PDF:</p>
                <ol>
                  <li>
                    <strong>Add your PDF.</strong> Click the drop zone and pick a file, drag a PDF onto the zone, or paste from clipboard with Ctrl/Cmd + V. The file name, page count, and size appear in the panel below.
                  </li>
                  <li>
                    <strong>Pick a rotation.</strong> Use the Rotate all buttons for 90° clockwise, 180°, or 270° (a quarter turn the other way) across the whole document, or the rotate button on a thumbnail to turn one page 90° clockwise per click. Rotations add up, so applying 90 twice gives you 180.
                  </li>
                  <li>
                    <strong>Choose the pages.</strong> Use the Rotate all buttons for a uniform spin across the whole document, or click the rotate button on individual thumbnails to queue just those pages. Only pages with a queued rotation are changed. The rest keep their original orientation.
                  </li>
                  <li>
                    <strong>Click Rotate &amp; Download.</strong> The tool adds the rotation to the chosen pages in your browser, saves the new PDF, and offers it for download. Open it in any PDF viewer to confirm the result.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF Rotation</h3>
                <p>Here are three real jobs where a PDF rotator saves the day:</p>
                <ul>
                  <li>
                    <strong>Fix landscape pages in a portrait PDF.</strong> A student has a 100-page PDF where pages 30 through 45 are landscape charts that came out sideways. Drop the PDF in, click the rotate button on each sideways thumbnail (pages 30 through 45), then click Rotate &amp; Download. The charts now read correctly.
                  </li>
                  <li>
                    <strong>Rotate scanned pages that came out sideways.</strong> A small business owner scanned a 20-page contract on a flatbed scanner and every page came out rotated 90 degrees counterclockwise. Drop it in, click Rotate all 90°, click Rotate &amp; Download. Every page is now upright.
                  </li>
                  <li>
                    <strong>Flip an upside-down fax.</strong> A law office received a 5-page fax that came in upside down. Drop it in, click Rotate all 180°, click Rotate &amp; Download. Every page is now right side up and ready to read or forward.
                  </li>
                </ul>

                <h3>Who Uses a PDF Rotator? Industries and Roles</h3>
                <p>Many people need to fix PDF page orientation. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Office workers — scanned documents.</strong> Knowledge workers rotate scanned contracts, signed forms, and inbound faxes that came through the scanner sideways or upside down.
                  </li>
                  <li>
                    <strong>Education — lecture notes and readings.</strong> Students and teachers rotate lecture slides, chart pages, and textbook scans so every page reads the same way on a laptop or phone screen.
                  </li>
                  <li>
                    <strong>Legal — exhibits and filings.</strong> Paralegals and lawyers rotate scanned exhibits, signed affidavits, and court filings so every page is upright before filing with the court portal or sharing with opposing counsel.
                  </li>
                  <li>
                    <strong>Real estate — listing photos and floor plans.</strong> Agents rotate landscape floor plans, sideways listing photos, and upside-down signature pages so the closing packet reads top to bottom.
                  </li>
                  <li>
                    <strong>Healthcare — patient records.</strong> Clinics rotate scanned lab reports, imaging PDFs, and patient forms that came through the scanner in the wrong orientation before emailing to patients or uploading to a portal.
                  </li>
                </ul>

                <h3>PDF Rotator Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about rotating PDFs. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Rotation</strong></dt>
                    <dd>A change to the orientation of a page. PDF pages store a rotation value (0, 90, 180, or 270 degrees) that tells the viewer which way to display the page.</dd>
                  </div>
                  <div>
                    <dt><strong>Clockwise (CW)</strong></dt>
                    <dd>A turn to the right, like the hands of a clock. 90 degrees clockwise turns the top of the page to the right. Apply twice for 180, three times for 270.</dd>
                  </div>
                  <div>
                    <dt><strong>Counterclockwise (CCW)</strong></dt>
                    <dd>A turn to the left, the opposite of clockwise. 90 degrees counterclockwise turns the top of the page to the left. It is the same as 270 degrees clockwise.</dd>
                  </div>
                  <div>
                    <dt><strong>180 Degrees</strong></dt>
                    <dd>A half turn that flips the page upside down then back, so the top becomes the bottom. Apply 90 twice to get the same result.</dd>
                  </div>
                  <div>
                    <dt><strong>Queued Rotation</strong></dt>
                    <dd>A rotation you applied to a page thumbnail before saving. Queued pages show a degree badge. Only queued pages are changed when you click Rotate PDF; the rest keep their original orientation. Useful when only some pages need a turn.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf-lib</strong></dt>
                    <dd>A JavaScript library that can read, modify, and write PDF files in the browser. We use it to load your PDF, add rotation to chosen pages, and save the rotated copy.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your rotated PDFs will read cleanly:</p>
                <ul>
                  <li>
                    <strong>Apply 90 clockwise twice for a 180 flip.</strong> If you only need to flip a page upside down, clicking Rotate all 180° is the same as applying 90 twice. Use whichever is easier to remember.
                  </li>
                  <li>
                    <strong>Rotate single pages for mixed documents.</strong> If only some pages are sideways (charts in a report, photos in a contract), click the rotate button on just those thumbnails. Leave the rest alone.
                  </li>
                  <li>
                    <strong>Test on one page first.</strong> Drop the PDF, click the rotate button on a single thumbnail, click Rotate &amp; Download, and check the result. If the spin is right, start over and rotate the rest the same way.
                  </li>
                  <li>
                    <strong>Keep the original PDF.</strong> The tool builds a new rotated copy — your source file stays untouched on your device. Keep both so you can fall back if the rotation went the wrong way.
                  </li>
                  <li>
                    <strong>Combine rotation with the merger for tidy results.</strong> If you have many PDFs and each needs a different rotation, rotate them one at a time, then merge the rotated copies into one tidy file with our PDF Merger.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most rotation problems:</p>
                <ul>
                  <li>
                    <strong>Rotating all pages when you wanted a few.</strong> If only some pages are sideways, use the small rotate button on each thumbnail instead of the Rotate all buttons. Rotate all applies the same rotation to every page in the document.
                  </li>
                  <li>
                    <strong>Forgetting cumulative rotation.</strong> The tool adds your rotation to the existing rotation on each page. If a page is already 90 clockwise and you apply 90 clockwise again, you get 180 — not 90. Open the result and verify.
                  </li>
                  <li>
                    <strong>Rotating the wrong direction.</strong> If a page is sideways to the left, you need 90 clockwise to fix it. If it is sideways to the right, you need 90 counterclockwise. Pick the opposite direction if the result looks wrong.
                  </li>
                  <li>
                    <strong>Not checking the result.</strong> Open the rotated PDF in any viewer before you delete the original. If the rotation is wrong, you still have the source file to try again with the opposite direction.
                  </li>
                </ul>

                <h3>PDF Rotator vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF rotator</strong> is the right tool when the orientation of pages is wrong — a scanned page came out sideways, a chart is in landscape while the rest is portrait, or a fax came in upside down. It only changes page metadata, so the visible content stays identical. The trade-off is that file size and content are unchanged.
                </p>
                <p>
                  A <strong>PDF cropper</strong> changes the visible area of pages — useful when there is too much white space or an unwanted border. A <strong>PDF merger</strong> bundles many small PDFs into one. Most users keep several tools around: the rotator for fixing orientation, the cropper for trimming edges, and the merger for combining files. Together they cover almost every layout problem a PDF can have.
                </p>

                <h3>Ready to Rotate Your PDF?</h3>
                <p>
                  You now know what a PDF rotator is, how it works, who uses it, and what mistakes to avoid. The next step is to try it yourself. Open the tool above, drop your PDF onto the upload zone, rotate all pages at once or just the ones you need, and click Rotate &amp; Download. In a few seconds you will have a new PDF with the chosen pages turned to the new orientation. It is free, private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF rotator above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ════════════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-rotator/" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Common Questions
                </h2>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-sm sm:text-base font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">{item.a}</p>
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
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">
              Ready to Rotate Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Rotate all pages or only the ones you pick by 90°, 180°, or 270°. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <RotateCw className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
              <a href="/jpg-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">JPG to PDF</a>{' · '}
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
