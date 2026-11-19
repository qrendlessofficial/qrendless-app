'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';

import {
  PdfToolWorkspace,
  PdfFileCard,
} from '@/components/shared/PdfToolWorkspace';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import {
  FileText,
  UploadCloud,
  Download,
  Loader2,
  Zap,
  Shield,
  Globe,
  Star,
  Layers,
  ArrowRight,
  MousePointerClick,
  Settings2,
  FileDown,
  Check,
  Gauge,
  Sparkles,
  Mail,
  HardDrive,
  Briefcase,
  CheckCircle2,
  RotateCw,
  Minimize2,
  ArrowLeft,
  Folder,
  User,
  Type,
  PenTool,
  ArrowLeftRight,
  Grid3x3,
  Scissors,
  Image as ImageIcon,
  Crop,
  Trash2,
  ArrowUpDown,
  Hash,
  Lock,
  Unlock,
  Info,
  EyeOff,
  GitCompare,
  Code2,
  Combine,
  Stamp,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// MARKETING_STATS removed per user request — cleaner hero page

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Compression', desc: 'Re-saves your PDF with compressed object streams in seconds. No waiting, no page reload, no queue.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. The pdf-lib library does all the work inside your browser. No uploads. No tracking.', color: 'from-primary to-primary' },
  { icon: Settings2, title: 'Three Levels', desc: 'Pick Extreme for the smallest file, Recommended for a balance, or Less for safe and gentle compression.', color: 'from-amber-600 to-amber-500' },
  { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Compress PDFs on the go.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Mail, name: 'Email PDFs', desc: 'Shrink a PDF before sending by email. Many email services block attachments over 25 MB. Compress first, send without trouble.' },
  { icon: HardDrive, name: 'Save Storage', desc: 'Cut big PDF reports, books, and scans down to size. Free up space on your phone, tablet, laptop, or cloud drive.' },
  { icon: Briefcase, name: 'Work Documents', desc: 'Compress contracts, invoices, and slide decks before uploading to a job portal, a client portal, or a school system.' },
  { icon: Globe, name: 'Web Uploads', desc: 'Many websites limit PDF upload size. Shrink the file first so the upload goes through the first time.' },
  { icon: Layers, name: 'Batch Prep', desc: 'Compress many PDFs one by one before sharing. Faster page loads, smaller attachments, less waiting for everyone.' },
  { icon: Zap, name: 'Quick Share', desc: 'Smaller PDFs upload and download faster on slow Wi-Fi or mobile data. Share a link or a file in seconds, not minutes.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF file works. Your file never leaves your device.' },
  { icon: Settings2, title: '2. Pick a Compression Level', desc: 'Choose Extreme for the smallest file, Recommended for a good balance, or Less for safe and gentle compression.' },
  { icon: FileDown, title: '3. Download the Compressed PDF', desc: 'Click Compress PDF. See the original and the compressed size. Click Download and the smaller PDF saves to your device.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF compressor free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Compress one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF compressor work?', a: 'The tool scans your PDF inside your browser for pages that draw raster images. Those pages are re-rendered at the chosen DPI and re-encoded as JPEG at the chosen quality, then rebuilt into the PDF. Pages without images are kept exactly as they were. Finally the tool compares the rebuilt file with a pure structure re-save and delivers the smaller one — your file never grows. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All compression happens inside your browser using pdf.js and pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.' },
  { q: 'What is the difference between Extreme, Recommended, and Less?', a: 'The levels control how aggressively image pages are re-encoded: Extreme renders at ~90 DPI with JPEG quality 60 for the smallest file, Recommended at ~120 DPI / quality 75 for a balance, and Less at ~150 DPI / quality 85 for near-original image quality. Extreme also strips extra metadata (Producer, Creator, Subject, Keywords). In Manual mode the quality slider sets the JPEG quality directly.' },
  { q: 'How much can the PDF size be reduced?', a: 'It depends on how the original PDF was made. PDFs exported from Word, PowerPoint, or a scanner often shrink a lot. PDFs already saved with compressed object streams may only shrink a little. You will see the original and the compressed size before you download.' },
  { q: 'Does compression reduce PDF quality?', a: 'Pages without images are untouched — text stays vector-sharp and selectable. Pages that contain images are flattened to a JPEG at the chosen quality: images look great at reading zoom, but text sitting on those pages becomes part of the image (still crisp at 90–150 DPI). If the rebuilt file would be bigger than a plain re-save, the tool automatically delivers the plain re-save instead.' },
  { q: 'Can I compress a password-protected PDF?', a: 'No. The tool cannot open or read password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then compress that copy here.' },
  { q: 'What is the maximum PDF size I can compress?', a: 'Each PDF can be up to 100 MB. This guard protects your browser tab from memory crashes — larger files would exhaust device memory before compression finishes. Split very large PDFs first, then compress the parts.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

type CompressionLevel = 'extreme' | 'recommended' | 'less' | 'mobile';

const LEVEL_META: Record<CompressionLevel, { label: string; desc: string }> = {
  extreme: { label: 'Extreme', desc: 'Smallest file. Strips extra metadata too.' },
  recommended: { label: 'Recommended', desc: 'Good balance. Keeps metadata, compresses structure.' },
  less: { label: 'Less', desc: 'Safest. Re-saves without object streams.' },
  // PDFCraft "Mobile" preset: images downsampled to 96 ppi above 144 ppi, JPEG high quality (80).
  mobile: { label: 'Mobile', desc: 'Screen preset. 96 DPI, JPEG 80 — made for phones and readers.' },
};

// Acrobat's (and PDFCraft's) JPEG quality steps, by name.
const QUALITY_STEPS: { label: string; value: number }[] = [
  { label: 'Minimum', value: 25 },
  { label: 'Low', value: 45 },
  { label: 'Medium', value: 60 },
  { label: 'High', value: 80 },
  { label: 'Maximum', value: 95 },
];

// PDFCraft doc_optimize target_bytes ladder: progressively stronger image
// settings — downsample to at most these DPI values, JPEG quality capped at
// these values — retried until the copy fits the target size.
const TARGET_LADDER: { dpi: number; quality: number }[] = [
  { dpi: 110, quality: 45 },
  { dpi: 96, quality: 35 },
  { dpi: 72, quality: 28 },
  { dpi: 54, quality: 20 },
  { dpi: 36, quality: 12 },
];

// Parse "1-5, 8" into a sorted list of page numbers within 1..max.
function parsePageList(input: string, max: number): number[] | null {
  const s = input.trim();
  if (!s) return null;
  const out = new Set<number>();
  for (const part of s.split(',')) {
    const p = part.trim();
    if (!p) continue;
    const m = p.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!m) return null;
    const a = parseInt(m[1], 10);
    const b = m[2] ? parseInt(m[2], 10) : a;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    if (lo < 1 || hi > max) return null;
    for (let n = lo; n <= hi; n += 1) out.add(n);
  }
  return out.size > 0 ? Array.from(out).sort((x, y) => x - y) : null;
}

// Honest compression-hint shown below the level selector. Image pages are
// really re-encoded (JPEG at the chosen quality); text-only pages are kept.
const COMPRESSION_HINT =
  'Re-encodes image pages as JPEG at the chosen quality, keeps text-only pages untouched, and delivers the smaller of both results — your file never grows.';

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfCompressorClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [level, setLevel] = useState<CompressionLevel>('recommended');
  const [quality, setQuality] = useState<number>(70); // 1-100 quality slider
  const [mode, setMode] = useState<'preset' | 'manual'>('preset'); // preset = 3 levels, manual = slider
  // PDFCraft parity options (PDF Optimizer):
  const [manualDpi, setManualDpi] = useState<number>(120); // Manual mode target DPI (downsample to)
  const [targetSizeMb, setTargetSizeMb] = useState<string>(''); // optional target file size in MB
  const [removeMetadata, setRemoveMetadata] = useState<boolean>(false); // Discard document information and metadata
  const [removeAnnotations, setRemoveAnnotations] = useState<boolean>(false); // Discard comments (annotations)
  const [removeBookmarks, setRemoveBookmarks] = useState<boolean>(false); // Discard bookmarks
  const [removeThumbnails, setRemoveThumbnails] = useState<boolean>(false); // Discard embedded page thumbnails
  const [pages, setPages] = useState<string>(''); // page range to compress (empty = all)
  const [targetNote, setTargetNote] = useState<string | null>(null); // target-size outcome note
  const [compressedBytes, setCompressedBytes] = useState<Uint8Array | null>(null);
  const [compressedSize, setCompressedSize] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [hasResult, setHasResult] = useState<boolean>(false);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [rotations, setRotations] = useState<Record<number, number>>({}); // card rotate buttons — bake into the output (same-to-same with Merge PDF)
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
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const compressedUrlRef = useRef<string | null>(null);
  // Derived: the primary file for preview (first in the array)
  const originalFile = files[0] ?? null;
  const originalSize = files.reduce((s, f) => s + f.size, 0);

  // Auto-close the mobile settings drawer whenever the workspace leaves the files state
  useEffect(() => {
    if (files.length === 0 || hasResult) setSettingsOpen(false);
  }, [files.length, hasResult]);

  // ─── Add files (bulk support — append to array) ───
  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const pdfs = Array.from(newFiles).filter(
      (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
    );
    const sizeErr = pdfBatchSizeRejection(pdfs);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    if (pdfs.length === 0) {
      setError('Please pick PDF files (.pdf).');
      return;
    }
    setError(null);
    setIsProcessing(false);
    setHasResult(false);
    setCompressedBytes(null);
    setCompressedSize(0);
    setProgress(0);
    setTargetNote(null);
    setPageCount(null);
    setRotations({});
    if (compressedUrlRef.current && compressedUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(compressedUrlRef.current);
      compressedUrlRef.current = null;
    }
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
        // Render each file's first page to its canvas (queried by data attribute)
        for (let i = 0; i < files.length; i += 1) {
          if (cancelled) return;
          const f = files[i];
          // For single-file mode, use the ref; for bulk, query by data-idx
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

  // ─── File input + drag/drop + paste handlers (bulk — accept multiple) ───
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

  // Paste from clipboard (window-level listener)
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

  // Cleanup blob URL on unmount
  useEffect(() => {
    return () => {
      if (compressedUrlRef.current && compressedUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(compressedUrlRef.current);
      }
    };
  }, []);

  // ─── Compress PDFs (real image recompression + structure re-save; bulk → ZIP) ───
  const handleCompress = useCallback(async () => {
    if (files.length === 0) return;
    setError(null);
    setIsProcessing(true);
    setProgress(5);
    setHasResult(false);
    setCompressedBytes(null);
    setCompressedSize(0);
    setTargetNote(null);
    try {
      const { PDFDocument, PDFName, degrees } = await import('pdf-lib');
      const results: { name: string; bytes: Uint8Array }[] = [];
      const total = files.length;
      const targetBytes = targetSizeMb.trim()
        ? Math.max(1, Math.round(parseFloat(targetSizeMb) * 1024 * 1024))
        : null;
      for (let i = 0; i < total; i += 1) {
        const f = files[i];
        const arrayBuffer = await f.arrayBuffer();
        const bytes = new Uint8Array(arrayBuffer);
        const isExtreme = level === 'extreme';
        const useObjectStreams = level !== 'less';
        // Card rotate buttons bake into the output — same-to-same with Merge PDF:
        // the preview Rotate spins the card AND the compressed PDF keeps that rotation.
        const cardRotation = ((rotations[i] ?? 0) % 360 + 360) % 360;

        // Settings: preset levels map to render DPI + JPEG quality; manual mode
        // uses the quality slider (real effect) and the DPI chosen below.
        const dpi = mode === 'manual' ? Math.min(2400, Math.max(9, manualDpi)) : level === 'extreme' ? 90 : level === 'mobile' ? 96 : level === 'recommended' ? 120 : 150;
        const jpegQ = mode === 'manual'
          ? Math.min(0.95, Math.max(0.3, quality / 100))
          : level === 'extreme' ? 0.6 : level === 'mobile' ? 0.8 : level === 'recommended' ? 0.75 : 0.85;
        // Candidate A: structure re-save (never loses anything).
        const structDoc = await PDFDocument.load(bytes.slice(0), { ignoreEncryption: true });
        if (structDoc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
        if (cardRotation !== 0) {
          for (const pg of structDoc.getPages()) {
            pg.setRotation(degrees((pg.getRotation().angle + cardRotation) % 360));
          }
        }
        if (isExtreme || removeMetadata) {
          try {
            structDoc.setProducer('');
            structDoc.setCreator('');
            structDoc.setSubject('');
            structDoc.setKeywords([]);
          } catch { /* no-op */ }
        }
        // PDFCraft "Discard User Data / Discard Objects" toggles, applied on the
        // structure copy only (the rasterized candidate is rebuilt from scratch).
        if (removeAnnotations) {
          try {
            for (const pg of structDoc.getPages()) pg.node.delete(PDFName.of('Annots'));
          } catch { /* keep going */ }
        }
        if (removeBookmarks) {
          try {
            structDoc.catalog.delete(PDFName.of('Outlines'));
          } catch { /* keep going */ }
        }
        if (removeThumbnails) {
          try {
            for (const pg of structDoc.getPages()) pg.node.delete(PDFName.of('Thumb'));
          } catch { /* keep going */ }
        }
        const structBytes = await structDoc.save({ useObjectStreams, addDefaultPage: false, objectsPerTick: 50 });

        // Scan pages for real raster images (masks excluded so text pages with
        // a small logo mask stay vector). Only image pages need re-encoding.
        const pdfjsLib = await import('pdfjs-dist');
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        }
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(bytes.slice(0)), disableRange: true, disableStream: true });
        const pdf = await loadingTask.promise;
        const OPS = pdfjsLib.OPS;
        const paintOps = new Set<number>(
          [OPS.paintImageXObject, OPS.paintInlineImageXObject, OPS.paintJpegXObject].filter((o): o is number => typeof o === 'number'),
        );
        const imagePages = new Set<number>();
        const scope = pages.trim() ? parsePageList(pages, pdf.numPages) : null;
        const scopeSet = scope ? new Set(scope) : null;
        for (let p = 1; p <= pdf.numPages; p += 1) {
          if (scopeSet && !scopeSet.has(p)) continue; // pages outside the range stay untouched
          try {
            const page = await pdf.getPage(p);
            const ops = await page.getOperatorList();
            const fnArray = (ops.fnArray || []) as number[];
            for (const fn of fnArray) {
              if (paintOps.has(fn)) { imagePages.add(p); break; }
            }
            try { await page.cleanup(); } catch { /* ignore */ }
          } catch { /* keep scanning */ }
        }

        let finalBytes = structBytes;
        if (imagePages.size > 0) {
          // Candidate B: rebuild with image pages flattened at the chosen
          // quality. Text-only pages and pages outside the range are copied
          // through untouched.
          const rebuildWith = async (useDpi: number, useQ: number): Promise<Uint8Array | null> => {
            try {
            const rebuilt = await PDFDocument.create();
            const scale = useDpi / 72;
            for (let p = 1; p <= pdf.numPages; p += 1) {
              if (!imagePages.has(p) || (scopeSet && !scopeSet.has(p))) {
                const [copied] = await rebuilt.copyPages(structDoc, [p - 1]);
                rebuilt.addPage(copied);
              } else {
                const page = await pdf.getPage(p);
                const baseViewport = page.getViewport({ scale: 1 });
                const viewport = page.getViewport({ scale });
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.ceil(viewport.width));
                canvas.height = Math.max(1, Math.ceil(viewport.height));
                const ctx = canvas.getContext('2d');
                if (!ctx) throw new Error('Canvas not supported');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                await page.render({ canvasContext: ctx, viewport }).promise;
                const dataUrl = canvas.toDataURL('image/jpeg', useQ);
                const b64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
                const bin = atob(b64);
                const jpgBytes = new Uint8Array(bin.length);
                for (let bi = 0; bi < bin.length; bi += 1) jpgBytes[bi] = bin.charCodeAt(bi);
                const jpg = await rebuilt.embedJpg(jpgBytes);
                const np = rebuilt.addPage([baseViewport.width, baseViewport.height]);
                np.drawImage(jpg, { x: 0, y: 0, width: baseViewport.width, height: baseViewport.height });
                if (cardRotation !== 0) {
                  // The raster was rendered from the ORIGINAL page box — the card
                  // rotation is applied on top so the page displays rotated.
                  np.setRotation(degrees(cardRotation));
                }
                canvas.width = 0;
                canvas.height = 0;
                try { await page.cleanup(); } catch { /* ignore */ }
              }
              setProgress(5 + Math.round(((i + p / pdf.numPages) / total) * 80));
            }
            const rebuiltBytes = await rebuilt.save({ useObjectStreams: true, addDefaultPage: false });
            return rebuiltBytes;
            } catch {
              // rebuild failed — the structure-only result stays (safe fallback)
              return null;
            }
          };
          const rebuiltBytes = await rebuildWith(dpi, jpegQ);
          // Never-bigger guarantee: deliver whichever candidate is smaller.
          if (rebuiltBytes && rebuiltBytes.length < structBytes.length) {
            finalBytes = rebuiltBytes;
          }
          // PDFCraft target_bytes: if a target size was set and the copy is still
          // bigger, retry with up to 5 progressively stronger image settings and
          // stop at the first copy that fits (keeping the smallest otherwise).
          if (targetBytes != null && finalBytes.length > targetBytes && rebuiltBytes) {
            let best = finalBytes;
            let reached = false;
            for (const step of TARGET_LADDER) {
              const stepDpi = Math.min(dpi, step.dpi);
              const stepQ = Math.min(jpegQ, step.quality / 100);
              const attempt = await rebuildWith(stepDpi, stepQ);
              if (attempt && attempt.length < best.length) best = attempt;
              if (attempt && attempt.length <= targetBytes) { reached = true; break; }
            }
            if (reached || best.length < finalBytes.length) finalBytes = best;
            setTargetNote(reached
              ? `Target size met (${targetSizeMb.trim()} MB).`
              : `Target size not reached — this is the smallest result possible with the chosen settings.`);
          } else if (targetBytes != null) {
            setTargetNote(finalBytes.length <= targetBytes
              ? `Target size met (${targetSizeMb.trim()} MB).`
              : `Target size not reached — this is the smallest result possible with the chosen settings.`);
          }
        } else if (targetBytes != null) {
          setTargetNote(finalBytes.length <= targetBytes
            ? `Target size met (${targetSizeMb.trim()} MB).`
            : `Target size not reached — this is the smallest result possible with the chosen settings.`);
        }
        try { await pdf.cleanup(); } catch { /* ignore */ }
        // Final never-bigger guarantee vs the ORIGINAL file too: a re-save can
        // inflate an already well-compressed PDF, so the original bytes win
        // whenever they are the smallest option (honest "saved 0%" result).
        // A card rotation is an explicit user edit — the original (unrotated)
        // bytes may NOT override it, so the guarantee only applies unrotated.
        if (cardRotation === 0 && bytes.length <= finalBytes.length) {
          finalBytes = bytes.slice(0);
        }
        results.push({ name: f.name, bytes: finalBytes });
        setProgress(5 + Math.round(((i + 1) / total) * 90));
      }
      // Single file → direct PDF; multiple → ZIP
      if (results.length === 1) {
        const outBytes = results[0].bytes;
        const outBuf = outBytes.slice().buffer;
        const blob = new Blob([outBuf], { type: 'application/pdf' });
        setCompressedBytes(outBytes);
        setCompressedSize(blob.size);
      } else {
        const JSZip = (await import('jszip')).default;
        const zip = new JSZip();
        for (const r of results) {
          const baseName = r.name.replace(/\.[^.]+$/, '') || 'document';
          zip.file(`${baseName}-compressed.pdf`, r.bytes);
        }
        const zipBytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
        const blob = new Blob([zipBytes.slice().buffer], { type: 'application/zip' });
        setCompressedBytes(zipBytes);
        setCompressedSize(blob.size);
      }
      setProgress(100);
      setHasResult(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not compress that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [files, level, mode, quality, manualDpi, targetSizeMb, removeMetadata, removeAnnotations, removeBookmarks, removeThumbnails, pages, rotations]);

  // ─── Download compressed output (PDF for single, ZIP for bulk) ───
  const handleDownload = useCallback(() => {
    if (!compressedBytes || files.length === 0) return;
    const isBulk = files.length > 1;
    const mime = isBulk ? 'application/zip' : 'application/pdf';
    const ext = isBulk ? 'zip' : 'pdf';
    const blob = new Blob([compressedBytes.slice().buffer], { type: mime });
    if (compressedUrlRef.current && compressedUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(compressedUrlRef.current);
    }
    const url = URL.createObjectURL(blob);
    compressedUrlRef.current = url;
    const a = document.createElement('a');
    const baseName = files[0].name.replace(/\.[^.]+$/, '') || 'document';
    a.href = url;
    a.download = isBulk ? `${baseName}-compressed-bulk.zip` : `${baseName}-compressed.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => {
      if (compressedUrlRef.current === url) {
        URL.revokeObjectURL(url);
        compressedUrlRef.current = null;
      }
    }, 1500);
  }, [compressedBytes, files]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (compressedUrlRef.current && compressedUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(compressedUrlRef.current);
      compressedUrlRef.current = null;
    }
    setFiles([]);
    setCompressedBytes(null);
    setCompressedSize(0);
    setError(null);
    setProgress(0);
    setHasResult(false);
    setIsProcessing(false);
    setPageCount(null);
    setRotations({});
  }, []);

  // ─── Remove a single file from the bulk list ───
  const removeFile = useCallback((idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const savedPercent = originalSize > 0 && compressedSize > 0
    ? Math.max(0, Math.round((1 - compressedSize / originalSize) * 100))
    : 0;

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (ilovepdf-style: white bg, icon + title + tagline)
            ═══════════════════════════════════════════════════════════════════ */}
        {!originalFile && (
          <PdfToolHero
            icon={<Minimize2 className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Compressor"
            tagline="Reduce PDF size in your browser. Pick a level, see the new size, download. 100% browser-based — your PDF never leaves your device."
          />
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={originalFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!originalFile ? (
                <div className="max-w-3xl mx-auto">
                  {/* ── UPLOAD DROPZONE (ilovepdf pattern: icon + drop text + Select button + hint) ── */}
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
                /* ── RESULT CARD (preserved) ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/50/15 text-primary shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your compressed PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {formatBytes(originalSize)} → {formatBytes(compressedSize)} · saved {savedPercent}%
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          <Download className="h-4 w-4" /> Download
                        </Button>
                      </div>
                      <div className="grid grid-cols-3 gap-2 sm:gap-3">
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">Original</div>
                          <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{formatBytes(originalSize)}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">Compressed</div>
                          <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{formatBytes(compressedSize)}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-primary/10 border border-primary/40">
                          <div className="text-[10px] text-primary mb-0.5">Saved</div>
                          <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{savedPercent}%</div>
                        </div>
                      </div>
                      {targetNote && (
                        <p className="text-[10px] sm:text-xs text-muted-foreground text-center">{targetNote}</p>
                      )}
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
                  <PdfToolNavRail activeHref="/pdf-compressor/" />
                  {/* WORKSPACE — existing split-view */}
                  <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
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
                    /* ── Mobile-only settings drawer (Compress PDF tool — desktop lg+ completely untouched) ── */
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
                    title="Compress PDF"
                    icon={<Minimize2 className="h-5 w-5" />}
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
                        {files.length === 1 ? (
                          /* ── SINGLE FILE: 1 big preview card + rotate + Add more (centered) ── */
                          <div className="flex-1 flex flex-col items-center justify-center gap-3 py-2 min-h-full">
                            <div className="group/card relative rounded-none bg-card dark:bg-slate-900 shadow-[3px_3px_0_0_rgba(25,28,35,0.25)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.4)] overflow-hidden w-full max-w-[200px] border border-border dark:border-slate-700 transition-shadow hover:shadow-[5px_5px_0_0_rgba(25,28,35,0.3)]">
                              <div className="relative bg-muted/60 dark:bg-slate-800 flex items-center justify-center p-3" style={{ minHeight: '160px', maxHeight: '240px', overflow: 'hidden' }}>
                                <canvas
                                  ref={previewCanvasRef}
                                  data-file-idx={0}
                                  className="bg-white rounded-none shadow-sm border border-slate-200 dark:border-slate-600"
                                  style={{ maxWidth: '100%', maxHeight: '200px', transform: `rotate(${(rotations[0] ?? 0)}deg)`, transition: 'transform 0.3s ease' }}
                                />
                                {pageCount != null && pageCount > 0 ? (
                                  <span className="absolute top-2 left-2 inline-flex items-center justify-center h-6 min-w-6 px-1.5 rounded-full bg-primary text-primary-foreground text-[11px] font-bold tabular-nums">
                                    {pageCount}
                                  </span>
                                ) : null}
                                <button
                                  type="button"
                                  onClick={() => removeFile(0)}
                                  className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-none bg-card/90 dark:bg-slate-800/90 text-muted-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 opacity-0 group-hover/card:opacity-100 transition-opacity hover:bg-white hover:text-red-500"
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
                                onClick={() => setRotations((prev) => ({ ...prev, [0]: ((prev[0] ?? 0) + 90) % 360 }))}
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
                            {/* Grid of equal file cards — with number badge (matches splitter) */}
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                              {files.map((f, idx) => (
                                <div key={idx} className="group/card relative rounded-none bg-white dark:bg-slate-900 shadow-md overflow-hidden border border-indigo-100 dark:border-slate-700 flex flex-col">
                                  {/* Thumbnail — real PDF page render for EVERY card */}
                                  <div className="relative bg-muted/60 dark:bg-slate-800 flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                                    <canvas
                                      data-file-idx={idx}
                                      className="bg-white rounded-none shadow-sm border border-slate-200 dark:border-slate-600"
                                      style={{ maxWidth: '100%', maxHeight: '100%', transform: `rotate(${(rotations[idx] ?? 0)}deg)`, transition: 'transform 0.3s ease' }}
                                    />
                                    {/* Number badge (top-left) — same as splitter */}
                                    <span className="absolute top-1 left-1 inline-flex items-center justify-center h-5 min-w-5 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold tabular-nums">
                                      {idx + 1}
                                    </span>
                                    {/* Hover controls: per-card rotate + remove (top-right) */}
                                    <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover/card:opacity-100 transition-opacity">
                                      <button
                                        type="button"
                                        onClick={() => setRotations((prev) => ({ ...prev, [idx]: ((prev[idx] ?? 0) + 90) % 360 }))}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-card/90 dark:bg-slate-800/90 text-muted-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 hover:bg-white hover:text-primary"
                                        aria-label={`Rotate ${f.name}`}
                                      >
                                        <RotateCw className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => removeFile(idx)}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-card/90 dark:bg-slate-800/90 text-muted-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 hover:bg-white hover:text-red-500"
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
                        {(Object.keys(LEVEL_META) as CompressionLevel[]).map((lv) => {
                          const meta = LEVEL_META[lv];
                          const subtitle =
                            lv === 'extreme'
                              ? 'Less quality, high compression'
                              : lv === 'recommended'
                                ? 'Good quality, good compression'
                                : lv === 'mobile'
                                  ? '96 DPI, JPEG 80 — sized for screens'
                                  : 'High quality, less compression';
                          const active = mode === 'preset' && level === lv;
                          return (
                            <button
                              key={lv}
                              type="button"
                              onClick={() => { setMode('preset'); setLevel(lv); }}
                              className={`group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors last:border-b-0 hover:bg-primary/5 -mx-1 ${active ? 'bg-primary/5' : ''}`}
                              aria-pressed={active}
                            >
                              <div className="min-w-0 flex-1">
                                <p className={`text-sm font-bold uppercase tracking-wide ${active ? 'text-primary' : 'text-foreground'}`}>{meta.label} compression</p>
                                <p className="mt-0.5 text-xs text-muted-foreground leading-snug">{subtitle}</p>
                              </div>
                              {/* Indigo check circle */}
                              <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${active ? 'bg-primary border-primary text-primary-foreground scale-100' : 'border-border opacity-0 group-hover:opacity-40 scale-90'}`}>
                                {active ? (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M20 6 9 17l-5-5" />
                                  </svg>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}
                        {/* Manual quality option — 4th choice. Activates the slider. */}
                        <button
                          type="button"
                          onClick={() => setMode('manual')}
                          className={`group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors hover:bg-primary/5 -mx-1 ${mode === 'manual' ? 'bg-primary/5' : ''}`}
                          aria-pressed={mode === 'manual'}
                        >
                          <div className="min-w-0 flex-1">
                            <p className={`text-sm font-bold uppercase tracking-wide ${mode === 'manual' ? 'text-primary' : 'text-foreground'}`}>Manual quality</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Set quality yourself with the slider</p>
                          </div>
                          <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${mode === 'manual' ? 'bg-primary border-primary text-primary-foreground scale-100' : 'border-border opacity-0 group-hover:opacity-40 scale-90'}`}>
                            {mode === 'manual' ? (
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                            ) : null}
                          </div>
                        </button>
                        {/* Quality slider — ONLY active when Manual mode is selected. OFF (dimmed) when a preset is selected. */}
                        <div className={`mt-4 pt-4 border-t border-border/40 transition-opacity ${mode === 'manual' ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold uppercase tracking-wide text-foreground">Quality</span>
                            <span className="text-xs font-bold text-primary">{quality}%</span>
                          </div>
                          <input
                            type="range"
                            min={1}
                            max={100}
                            value={quality}
                            onChange={(e) => setQuality(Number(e.target.value))}
                            disabled={mode !== 'manual'}
                            className="w-full h-2 cursor-pointer appearance-none bg-muted rounded-none accent-primary disabled:cursor-not-allowed"
                          />
                          {/* Acrobat quality steps (PDFCraft QUALITIES) — tap to set the slider */}
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {QUALITY_STEPS.map((s) => (
                              <button
                                key={s.label}
                                type="button"
                                onClick={() => { setMode('manual'); setQuality(s.value); }}
                                disabled={mode !== 'manual'}
                                className={`px-2 py-1 text-[10px] font-semibold border transition-colors disabled:cursor-not-allowed ${quality === s.value && mode === 'manual' ? 'border-primary bg-primary/10 text-primary' : 'border-border/60 text-muted-foreground hover:bg-muted/50'}`}
                                aria-pressed={quality === s.value && mode === 'manual'}
                              >
                                {s.label} {s.value}
                              </button>
                            ))}
                          </div>
                          {/* Target resolution — PDFCraft "Downsample to" ppi */}
                          <div className="mt-3">
                            <label htmlFor="pc-dpi" className="block text-[10px] font-bold uppercase tracking-wide text-foreground mb-1">
                              Downsample to (DPI)
                            </label>
                            <input
                              id="pc-dpi"
                              type="number"
                              min={9}
                              max={2400}
                              value={manualDpi}
                              onChange={(e) => setManualDpi(Math.min(2400, Math.max(9, Number(e.target.value) || 120)))}
                              disabled={mode !== 'manual'}
                              className="w-24 h-8 rounded-md border border-border bg-background px-2 text-xs tabular-nums disabled:opacity-50"
                              aria-label="Target resolution in DPI for image pages in manual mode"
                            />
                            <p className="mt-1 text-[10px] text-muted-foreground">Image pages are re-rendered at this resolution in manual mode.</p>
                          </div>
                          {/* Honest pre-compression note — exact result shown after compressing */}
                          {originalSize > 0 ? (
                            <div className="mt-2 text-[10px] text-muted-foreground leading-snug">
                              Image-heavy PDFs shrink the most; the exact result size shows after you compress.
                            </div>
                          ) : null}
                        </div>

                        {/* ── PDFCraft parity: target size, page range and discard options ── */}
                        <div className="mt-4 pt-4 border-t border-border/40 space-y-3">
                          <div>
                            <label htmlFor="pc-target" className="block text-[10px] font-bold uppercase tracking-wide text-foreground mb-1">
                              Target file size (MB)
                            </label>
                            <input
                              id="pc-target"
                              type="number"
                              min={0.1}
                              step={0.1}
                              value={targetSizeMb}
                              onChange={(e) => setTargetSizeMb(e.target.value)}
                              placeholder="No target"
                              className="w-28 h-8 rounded-md border border-border bg-background px-2 text-xs tabular-nums"
                              aria-label="Target file size in megabytes, left empty for no target"
                            />
                            <p className="mt-1 text-[10px] text-muted-foreground leading-snug">
                              Optional. If the result is bigger, compression is retried up to five times with stronger settings until it fits.
                            </p>
                          </div>
                          <div>
                            <label htmlFor="pc-pages" className="block text-[10px] font-bold uppercase tracking-wide text-foreground mb-1">
                              Pages
                            </label>
                            <input
                              id="pc-pages"
                              type="text"
                              value={pages}
                              onChange={(e) => setPages(e.target.value)}
                              placeholder="All pages"
                              className="w-32 h-8 rounded-md border border-border bg-background px-2 text-xs"
                              aria-label="Page range to compress, for example 1-5, 8"
                            />
                            {pages.trim() && parsePageList(pages, pageCount ?? 1) === null ? (
                              <p className="mt-1 text-[10px] text-red-500">Enter page numbers like 1-5, 8.</p>
                            ) : (
                              <p className="mt-1 text-[10px] text-muted-foreground">Only pages in the range are re-encoded; every other page stays untouched.</p>
                            )}
                          </div>
                          <div>
                            <span className="block text-[10px] font-bold uppercase tracking-wide text-foreground mb-1">Remove before saving</span>
                            <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer py-0.5">
                              <input type="checkbox" checked={removeMetadata} onChange={(e) => setRemoveMetadata(e.target.checked)} className="h-3 w-3" aria-label="Remove document metadata" />
                              Metadata (author, producer, keywords)
                            </label>
                            <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer py-0.5">
                              <input type="checkbox" checked={removeAnnotations} onChange={(e) => setRemoveAnnotations(e.target.checked)} className="h-3 w-3" aria-label="Remove comments and annotations" />
                              Comments and annotations
                            </label>
                            <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer py-0.5">
                              <input type="checkbox" checked={removeBookmarks} onChange={(e) => setRemoveBookmarks(e.target.checked)} className="h-3 w-3" aria-label="Remove bookmarks" />
                              Bookmarks
                            </label>
                            <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer py-0.5">
                              <input type="checkbox" checked={removeThumbnails} onChange={(e) => setRemoveThumbnails(e.target.checked)} className="h-3 w-3" aria-label="Remove embedded page thumbnails" />
                              Embedded page thumbnails
                            </label>
                          </div>
                        </div>
                      </div>
                    }
                    actionLabel={files.length > 1 ? `Compress ${files.length} PDFs` : 'Compress PDF'}
                    onAction={handleCompress}
                    isProcessing={isProcessing}
                    progress={isProcessing ? progress : null}
                  />
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                </div>
                </div>
              )}

              {/* ── Mobile-only settings drawer controls (Compress PDF — desktop lg+ uses inline sidebar, untouched) ──
                  GATED: only rendered while the split-view workspace exists (file uploaded, no result yet). */}
              {originalFile && !hasResult && (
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


        {!originalFile && (<>
          {/* Demo image — clean text-free illustration with SEO microdata */}
          <ToolDemoImage
          src="/images/pdf-tools/pdf-compressor.webp"
          alt="Free online PDF compressor illustration showing a large document shrinking into a smaller one"
          ariaLabel="pdf-compressor illustration"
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
                The Best Free PDF Compressor
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Three compression levels, instant preview, real savings. No signup, no watermark, no limits. 100% browser-based.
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
                Compress a PDF in 3 Steps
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
                Compress PDFs for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From email attachments to web uploads — shrink your PDFs the easy way.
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
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to compressing PDF files">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF Compressor: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about shrinking PDF file size — compression levels, what gets reduced, and how to keep documents readable.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Compressor?</h3>
                <p>
                  A <strong>PDF compressor</strong> is a tool that takes one PDF file and produces a new copy with a smaller file size. Instead of opening the PDF in an editor and removing pages or stripping images by hand, you drop the file onto the tool, pick a compression level, click one button, and get back a leaner PDF that opens faster, uploads quicker, and uses less storage.
                </p>
                <p>
                  Think of it as a tidy-up pass for a PDF. The tool does not change what the document looks like to a reader — the text, fonts, and images stay exactly where they were. Instead, it re-saves the file using a more compact internal structure, removes redundant objects, and produces a smaller version that any PDF viewer can open without a problem.
                </p>

                <h3>Why Use Our Free PDF Compressor?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Three compression levels.</strong> Pick Extreme for the smallest file (strips extra metadata), Recommended for a clean balance, or Less for the safest re-save. You see exactly how much each level shaves off before you download.
                  </li>
                  <li>
                    <strong>Before and after size shown.</strong> The result card shows the original size, the compressed size, and the percentage saved. You always know the trade-off before you commit.
                  </li>
                  <li>
                    <strong>Smart compression.</strong> The tool first re-saves the PDF structure, then flattens image-heavy pages at a sensible DPI and re-encodes them as JPEG. Your final download is the smallest of the candidates, so the file never gets bigger.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No PDF is ever uploaded to a server. The whole job runs inside your browser using the pdf-lib JavaScript library.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Compress as many PDFs as you want. No watermarks, no daily limits, no hidden fees. The tool is free forever.
                  </li>
                </ul>

                <h3>How PDF Compression Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the <strong>pdf-lib</strong> JavaScript library. When you click Compress, the tool does four things to your PDF:
                </p>
                <p>
                  First, it loads the PDF into memory and reads the structure — every object, every cross-reference, every metadata field. Second, it picks a compression level (Extreme, Recommended, or Less). Third, it re-saves the PDF using compressed object streams and a compact cross-reference table, removing redundant objects and shrinking the internal index. Fourth, it shows you the new file size next to the original so you can confirm the result before downloading.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF never leaves your device. That means your contracts, bank statements, medical records, or client work stay completely private — perfect for sensitive documents you cannot send to a random website.
                </p>

                <h3>Step-by-Step: Using the PDF Compressor</h3>
                <p>Follow these four steps to compress a PDF:</p>
                <ol>
                  <li>
                    <strong>Add your PDF.</strong> Click the drop zone and pick a file, drag a PDF onto the zone, or paste from clipboard with Ctrl/Cmd + V. The file name and original size appear in the panel below.
                  </li>
                  <li>
                    <strong>Pick a compression level.</strong> Choose Extreme (smallest, strips metadata), Recommended (balanced, keeps metadata), or Less (safest, no object streams). For most PDFs, Recommended is the right default.
                  </li>
                  <li>
                    <strong>Click Compress.</strong> The tool runs through the PDF in your browser and re-saves it with the chosen level. A progress indicator shows the work happening.
                  </li>
                  <li>
                    <strong>Review and download.</strong> See the original size, the compressed size, and the percentage saved. Click Download to save the new PDF to your device, or Start over to try a different level on the same file.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF Compression</h3>
                <p>Here are three real jobs where a PDF compressor saves the day:</p>
                <ul>
                  <li>
                    <strong>Email attachment over the 25 MB limit.</strong> A scanned contract is 38 MB and the mail server rejects it. Drop it in the tool, pick Extreme, get back a 9 MB PDF that opens the same way. Send it without the bounce-back.
                  </li>
                  <li>
                    <strong>Course pack of 200 pages.</strong> A teacher has a 45 MB PDF of lecture notes for the semester. Pick Recommended, get back an 18 MB version. Upload to the learning portal in seconds and save storage on the school server.
                  </li>
                  <li>
                    <strong>Yearly invoice bundle.</strong> A freelancer keeps 60 PDF invoices at 1.5 MB each. Run each one through Extreme, average drops to 350 KB. The whole year now fits in 21 MB instead of 90 MB.
                  </li>
                </ul>

                <h3>Who Uses a PDF Compressor? Industries and Roles</h3>
                <p>Many people need a smaller PDF. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Office workers — email and storage.</strong> Knowledge workers shrink 30 MB reports before sending them as attachments, or trim old archives to free up cloud storage. A compressor is a daily tool.
                  </li>
                  <li>
                    <strong>Legal — court filings.</strong> Law firms compress case bundles, exhibits, and motions before uploading to court portals that cap file size. The text must stay readable — Recommended level is the safe default.
                  </li>
                  <li>
                    <strong>Education — handouts and packets.</strong> Teachers and professors compress scanned chapters and lecture notes before uploading to Canvas, Blackboard, or Google Classroom so students on slow connections can download them.
                  </li>
                  <li>
                    <strong>Healthcare — patient records.</strong> Clinics compress discharge summaries, lab reports, and imaging PDFs before emailing to patients or uploading to a portal. Smaller files move faster over hospital Wi-Fi.
                  </li>
                  <li>
                    <strong>Freelancers and small business — invoices.</strong> Solo operators compress invoices, proposals, and contracts before sending. Smaller files look more professional and load instantly on phones.
                  </li>
                </ul>

                <h3>PDF Compressor Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about compressing PDFs. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Object Streams</strong></dt>
                    <dd>A way to pack many small PDF objects into one compressed block. Re-saving with object streams can shrink the file by 30 to 60 percent on PDFs that were saved the old way.</dd>
                  </div>
                  <div>
                    <dt><strong>Cross-Reference Table</strong></dt>
                    <dd>The index at the end of a PDF that tells the viewer where each object lives. A compact version saves space and lets the viewer open the file faster.</dd>
                  </div>
                  <div>
                    <dt><strong>Metadata</strong></dt>
                    <dd>Hidden fields like Producer, Creator, and Trapped that describe how the PDF was made. Extreme level strips these for a slightly smaller file.</dd>
                  </div>
                  <div>
                    <dt><strong>Recompression</strong></dt>
                    <dd>Re-encoding the images inside a PDF to make them smaller. Our tool re-encodes image-heavy pages as JPEG at a quality level matched to your chosen compression level.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf-lib</strong></dt>
                    <dd>A JavaScript library that can read, modify, and write PDF files in the browser. We use it to load your PDF, re-save the structure, and produce the compressed copy.</dd>
                  </div>
                  <div>
                    <dt><strong>Compression Level</strong></dt>
                    <dd>The three options: Extreme (smallest, strips metadata), Recommended (balanced, keeps metadata), Less (safest, no object streams). Pick the one that fits your file.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your compressed PDFs will be small and load fast:</p>
                <ul>
                  <li>
                    <strong>Start with Recommended for everyday PDFs.</strong> It keeps metadata, uses object streams, and gives a solid size reduction without risk. Switch to Extreme only if you need the smallest possible file.
                  </li>
                  <li>
                    <strong>Try Extreme for scanned documents.</strong> Scanner software often saves PDFs without object streams, so Extreme can shrink them by half or more. Always check that the result opens correctly.
                  </li>
                  <li>
                    <strong>Check the saved percentage before you download.</strong> If Extreme only saves 2 percent more than Recommended, stick with Recommended — the metadata is not worth losing for so little.
                  </li>
                  <li>
                    <strong>Compress before you attach, not after.</strong> Compressing a 40 MB PDF down to 8 MB takes a few seconds in the browser. Doing it before you email means faster uploads and no bounce-back.
                  </li>
                  <li>
                    <strong>Keep your original somewhere safe.</strong> The tool builds a new compressed copy — your source file stays untouched on your device. Keep both so you can fall back if you need to.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most compression problems:</p>
                <ul>
                  <li>
                    <strong>Expecting image-heavy PDFs to shrink dramatically.</strong> This tool re-saves the structure but does not recompress images. A 50 MB PDF full of high-resolution photos may only drop to 48 MB. For image-heavy PDFs, recompress the source images first.
                  </li>
                  <li>
                    <strong>Stripping metadata you actually need.</strong> Extreme removes Producer, Creator, and Trapped. If your workflow relies on those fields (for audit, version tracking, or sign-off), pick Recommended instead.
                  </li>
                  <li>
                    <strong>Picking Less when you want a smaller file.</strong> Less re-saves without object streams — it is the safest but gives the smallest reduction. Use it only when Recommended produces a file that does not open in an old viewer.
                  </li>
                  <li>
                    <strong>Trying to compress an already-compressed PDF.</strong> If the file was saved with object streams already on, even Extreme may only shave a few percent. That is normal — the structure is already efficient.
                  </li>
                </ul>

                <h3>PDF Compressor vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF compressor</strong> is the right tool when the file is too big to email or upload but the content itself is fine. It only rewrites the structure, so the file gets smaller and nothing else changes. The trade-off is that the reduction is modest if the PDF already uses object streams.
                </p>
                <p>
                  A <strong>PDF splitter</strong> is the better choice when a single PDF contains many sections and you only need one or two. Splitting a 200-page course pack into a 12-page chapter gives you a much smaller file because you are removing pages, not just re-saving structure. A <strong>PDF merger</strong> does the opposite — it bundles many small PDFs into one. Most users keep all three tools around: the compressor for shaving bytes off a finished file, the splitter for pulling out a section, and the merger for combining many files. Together they cover almost every size and shape problem a PDF can have.
                </p>

                <h3>Ready to Compress Your PDF?</h3>
                <p>
                  You now know what a PDF compressor is, how it works, who uses it, and what mistakes to avoid. The next step is to try it yourself. Open the tool above, drop your PDF onto the upload zone, pick a compression level, and click Compress. In a few seconds you will see the original size, the compressed size, and the percentage saved — and you can download the leaner copy. It is free, private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF compressor above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ═══════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-compressor/" />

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
              Ready to Shrink Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Three compression levels. See the new size before you download. 100% browser-based.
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
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>{' · '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
              <a href="/jpg-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">JPG to PDF</a>{' · '}
              <a href="/pdf-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Rotator</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
