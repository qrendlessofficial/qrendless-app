'use client';

import { pdfSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import {
  FileText,
  Download,
  Zap,
  Shield,
  Globe,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  FileDown,
  Check,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  AlertTriangle,
  Key,
  Briefcase,
  Smartphone,
  CheckCircle2,
  RotateCw,
  ChevronLeft,
  ChevronRight,
} from '@/components/shared/sprite-icons';
import type { PDFDocumentProxy, PDFDocumentLoadingTask } from 'pdfjs-dist';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("Remove Password", "100% Browser-Based", "No Sign-up Needed",
// "Fast Unlock") were removed across Tasks 31 + 33. The STATS BAR
// section that rendered them was also removed below to avoid an empty bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Unlock', desc: 'Click "Unlock PDF" and the tool fully decrypts your file in seconds — RC4, AES-128 and AES-256 all supported. No waiting, no page reload, no queue.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF and your password never leave your device. The decryption runs entirely inside your browser. No uploads, no tracking, no copies.', color: 'from-primary to-primary' },
  { icon: Unlock, title: 'Remove Restrictions', desc: 'Clear the print, copy, and edit blocks on an owner-password PDF. The decrypted file opens with no restrictions in any PDF viewer.', color: 'from-amber-600 to-amber-500' },
  { icon: Key, title: 'Type the Password', desc: 'For user-password PDFs, type the password — the tool uses it to decrypt the streams for real. The download never asks for a password again.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Briefcase, name: 'Forgotten Owner Password', desc: 'You locked a PDF to stop edits, then forgot the owner password. Use this tool to clear the restriction so you can edit and print again.' },
  { icon: FileText, name: 'Old Work PDFs', desc: 'An old work PDF has a print block. Unlock it so you can print a clean copy for a meeting or a client. No re-buying the source file.' },
  { icon: Smartphone, name: 'Phone PDFs', desc: 'A PDF on your phone has copy disabled and you want to grab the text. Unlock it on the phone, then copy the text out.' },
  { icon: Key, name: 'Purchased E-Books', desc: 'A PDF e-book you bought has restrictions on copy. Unlock it (you have the right) so you can quote short parts in your notes.' },
  { icon: Globe, name: 'Web Forms', desc: 'A downloaded tax form PDF has fill-in fields blocked. Unlock it, fill the form in your reader, save and send.' },
  { icon: Unlock, name: 'Personal Files', desc: 'You made a PDF with a password a year ago and forgot it. Unlock the file to read your own notes without the password prompt every time.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF file works. Your file never leaves your device.' },
  { icon: Key, title: '2. Type the Password (If Asked)', desc: 'For owner-password PDFs, no password is needed. For user-password PDFs, type the password — the tool decrypts the file with it.' },
  { icon: FileDown, title: '3. Unlock and Download', desc: 'Click "Unlock PDF". The tool decrypts the file and removes the encryption. Then click Download to save the unlocked PDF.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF unlock tool free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Unlock one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF unlock tool work?', a: 'The tool loads your PDF inside your browser using the @cantoo/pdf-lib fork of pdf-lib, which implements the standard PDF security handler. When you type the password, it decrypts the file’s encrypted streams for real (RC4, AES-128 and AES-256), then re-saves a clean copy with no /Encrypt dictionary. Nothing is sent to a server.' },
  { q: 'Is my PDF or my password uploaded to a server?', a: 'No. Your PDF and your password never leave your device. All decryption happens inside your browser. There is no upload, no server, no log of your password anywhere. 100% private.' },
  { q: 'What kinds of PDF passwords can this tool remove?', a: 'Both kinds. For owner-password PDFs (restrictions on print, copy, or edit) no password is needed — the tool decrypts with an empty user password. For user-password PDFs (a password required to open), type the password and the tool fully decrypts the streams. A wrong password is rejected with a clear error — never a broken file.' },
  { q: 'Do I need to type the password?', a: 'For owner-password PDFs (where you can open the file but cannot edit), no password is needed — just click Unlock. For user-password PDFs (where you need a password to open the file), type it in the password field and click Unlock. AES-256, AES-128 and RC4 encryption are all supported.' },
  { q: 'Is unlocking a PDF legal?', a: 'Yes, if you own the PDF or have the right to remove its password. You may need to unlock a PDF you forgot the password for, a PDF you bought and want to use on more devices, or a PDF you created. Do not use this tool to remove passwords from PDFs you do not have the right to unlock.' },
  { q: 'Why does my unlocked PDF still ask for a password?', a: 'It should not. The tool fully decrypts the file’s streams with the password you type and saves a clean copy without the /Encrypt dictionary. If you typed a wrong password, the tool tells you instead of producing a broken file. If a viewer still asks for a password, make sure you downloaded the newest output and re-run the unlock.' },
  { q: 'Will unlocking reduce PDF quality?', a: 'No. Unlocking is a structural change — the tool removes the /Encrypt dictionary from the PDF and re-saves. The visible content (text, images, fonts) stays exactly as it was. No re-render, no recompression, no quality loss.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfUnlockClient() {
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalSize, setOriginalSize] = useState<number>(0);
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [needsPassword, setNeedsPassword] = useState<boolean>(false);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [hasResult, setHasResult] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultUrlRef = useRef<string | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  // Watermark-grade preview state: any page of the PDF can be previewed.
  const [previewPage, setPreviewPage] = useState<number>(1);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [previewDims, setPreviewDims] = useState<{ w: number; h: number } | null>(null);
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

  // Auto-close the mobile settings drawer whenever the workspace leaves the files state
  useEffect(() => {
    if (!originalFile || hasResult) setSettingsOpen(false);
  }, [originalFile, hasResult]);

  // ─── Load file: validate, set state, probe encryption ───
  const loadFile = useCallback(async (file: File) => {
    const sizeErr = pdfSizeRejection(file.size, file.name);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (!isPdf) {
      setError('Please pick a PDF file (.pdf).');
      return;
    }
    setError(null);
    setNotice(null);
    setIsProcessing(false);
    setHasResult(false);
    setResultBytes(null);
    setResultSize(0);
    setProgress(0);
    setPassword('');
    setNeedsPassword(false);
    setPreviewPage(1);
    setNumPages(null);
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setOriginalFile(file);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    setOriginalSize(file.size);

    // Probe whether the PDF is encrypted (so we can show the password field)
    try {
      const { PDFDocument } = await import('pdf-lib');
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      // Try plain load (without ignoreEncryption) to see if it throws
      try {
        await PDFDocument.load(bytes, { ignoreEncryption: false });
        // Did not throw → not encrypted, no password needed
        setNeedsPassword(false);
        setNotice(null);
      } catch (probeErr) {
        const probeMsg = probeErr instanceof Error ? probeErr.message : String(probeErr);
        if (/encrypt|password/i.test(probeMsg)) {
          setNeedsPassword(true);
          setNotice('This PDF is encrypted. Type its password to decrypt it — or leave it empty for permission-restricted files and click Unlock.');
        } else {
          setNeedsPassword(false);
          setNotice(null);
        }
      }
    } catch {
      // pdf-lib itself failed to load — will surface again on Unlock click
      setNeedsPassword(false);
    }
  }, []);

  // ─── File input + drag/drop + paste handlers ───
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadFile(file);
    e.target.value = '';
  }, [loadFile]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadFile(file);
  }, [loadFile]);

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
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        if (it.kind === 'file') {
          const file = it.getAsFile();
          if (file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
            loadFile(file);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [loadFile]);

  // Cleanup blob URL on unmount
  useEffect(() => {
    return () => {
      if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(resultUrlRef.current);
      }
    };
  }, []);

  // ─── Watermark-grade preview: cached pdf.js document + ANY-page navigation ───
  // The parsed pdf.js document is cached per File so flipping preview pages
  // never re-parses the file (critical on 1000-page PDFs). Every render cancels
  // the previous task before touching the canvas (pdf.js forbids two concurrent
  // renders on one canvas), and switching files / unmounting destroys the
  // document to free the worker's memory — no leaks even after many page flips.
  // pdf.js v6 destroys the document through its LOADING TASK (the proxy has
  // no public destroy), so the cache keeps the task alongside its promise.
  // Note: for user-password PDFs pdf.js cannot render without the password, so
  // the preview stays on the last painted page (or blank) until unlocked.
  const pdfjsDocEntryRef = useRef<{ key: File; task: PDFDocumentLoadingTask | null; docPromise: Promise<PDFDocumentProxy> } | null>(null);
  const getPdfjsDoc = useCallback((file: File): Promise<PDFDocumentProxy> => {
    const cached = pdfjsDocEntryRef.current;
    if (cached && cached.key === file) return cached.docPromise;
    const pdfjsPromise = (async () => {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      const buf = await file.arrayBuffer();
      return pdfjs.getDocument({ data: buf });
    })();
    const entry: { key: File; task: PDFDocumentLoadingTask | null; docPromise: Promise<PDFDocumentProxy> } = { key: file, task: null, docPromise: null as unknown as Promise<PDFDocumentProxy> };
    entry.docPromise = pdfjsPromise.then((t) => {
      entry.task = t;
      pdfjsDocEntryRef.current = entry;
      return t.promise;
    });
    pdfjsDocEntryRef.current = entry;
    // A failed load clears its own cache entry (the next call retries).
    entry.docPromise.catch(() => {
      if (pdfjsDocEntryRef.current === entry) pdfjsDocEntryRef.current = null;
    });
    // Destroy the previous file's document (frees the pdf.js worker memory).
    if (cached && cached.key !== file && cached.task) {
      cached.task.destroy().catch(() => {});
    }
    return entry.docPromise;
  }, []);
  const destroyPdfjsDoc = useCallback(() => {
    const cached = pdfjsDocEntryRef.current;
    pdfjsDocEntryRef.current = null;
    if (cached?.task) cached.task.destroy().catch(() => {});
  }, []);
  // Free the pdf.js worker document when the component unmounts (memory).
  useEffect(() => () => destroyPdfjsDoc(), [destroyPdfjsDoc]);

  useEffect(() => {
    let cancelled = false;
    let task: { cancel: () => void } | null = null;
    async function renderPreview() {
      if (!originalFile) {
        setPreviewDims(null);
        setNumPages(null);
        return;
      }
      const canvas = previewCanvasRef.current;
      if (!canvas) return;
      try {
        const doc = await getPdfjsDoc(originalFile);
        if (cancelled) return;
        setNumPages(doc.numPages);
        const pageNo = Math.max(1, Math.min(previewPage, doc.numPages));
        const page = await doc.getPage(pageNo);
        if (cancelled) return;
        const ctx = canvas.getContext('2d');
        if (!ctx || cancelled) return;
        // Watermark-grade render (longest side ≤1600, scale ≤2.5) so the page
        // stays crisp at the full-size preview box (same-to-same sizing).
        const viewportBase = page.getViewport({ scale: 1 });
        setPreviewDims({ w: viewportBase.width, h: viewportBase.height });
        const scale = Math.min(2.5, 1600 / Math.max(viewportBase.width, viewportBase.height));
        const viewport = page.getViewport({ scale });
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.style.maxWidth = '100%';
        canvas.style.maxHeight = '100%';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const renderTask = page.render({ canvas, canvasContext: ctx, viewport });
        task = renderTask;
        await renderTask.promise;
      } catch {
        // Render cancelled (page flip) or pdf.js failed (e.g. encrypted PDF) —
        // last painted page stays
      }
    }
    void renderPreview();
    return () => {
      cancelled = true;
      try { task?.cancel(); } catch { /* already done */ }
    };
  }, [originalFile, previewPage, getPdfjsDoc]);

  // ─── Unlock PDF (real in-browser decryption via @cantoo/pdf-lib) ───
  const handleUnlock = useCallback(async () => {
    if (!originalFile) return;
    setError(null);
    setNotice(null);
    setIsProcessing(true);
    setProgress(10);
    setHasResult(false);
    setResultBytes(null);
    setResultSize(0);
    try {
      // @cantoo/pdf-lib implements the standard PDF security handler, so it
      // can decrypt RC4, AES-128 and AES-256 streams with the password.
      const { PDFDocument } = await import('@cantoo/pdf-lib');
      setProgress(25);

      const arrayBuffer = await originalFile.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      setProgress(40);

      // Decrypt with the typed password (empty string covers owner-password
      // PDFs, which open freely). A wrong user password throws below and is
      // reported honestly — we never re-save still-encrypted garbage.
      const pdfDoc = await PDFDocument.load(bytes, { password });
      setProgress(65);

      // Rebuild into a FRESH document instead of re-saving pdfDoc directly.
      // Re-saving the decrypted doc keeps a dangling "/Encrypt N 0 R" reference
      // in the file (the original trailer object survives the save), which
      // strict viewers and even @cantoo itself then treat as still-encrypted.
      // Copying the pages into a brand-new PDFDocument guarantees a clean
      // trailer with no /Encrypt dictionary at all.
      const cleanDoc = await PDFDocument.create();
      const copiedPages = await cleanDoc.copyPages(pdfDoc, pdfDoc.getPageIndices());
      for (const page of copiedPages) cleanDoc.addPage(page);
      const outBytes = await cleanDoc.save();
      setProgress(90);

      // Gate: the output must NOT contain an /Encrypt dictionary.
      const outStr = new TextDecoder('utf-8', { fatal: false }).decode(outBytes);
      const stillEncrypted = /\/Encrypt\s+\d+\s+0\s+R/.test(outStr);

      const outBuf = outBytes.slice().buffer;
      const blob = new Blob([outBuf], { type: 'application/pdf' });
      setResultBytes(outBytes);
      setResultSize(blob.size);
      setProgress(100);
      setHasResult(true);
      if (stillEncrypted) {
        setNotice('The output still carries an /Encrypt dictionary. The file was NOT fully decrypted — please check the password and try again.');
      } else if (needsPassword) {
        setNotice('Decryption complete. The encryption was removed — the downloaded file opens without any password.');
      } else {
        setNotice('The PDF was re-saved cleanly without any encryption flag.');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/password/i.test(message)) {
        setError('That password did not unlock the file. Check for typos (caps lock, similar characters) and try again. Permission-restricted files unlock with an empty password.');
      } else if (/encrypted/i.test(message)) {
        setError('This PDF is encrypted in a way this browser tool could not read. Try the correct password, or use a desktop tool like Adobe Acrobat or qpdf.');
      } else {
        setError(`Could not unlock that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [originalFile, needsPassword, password]);

  // ─── Download unlocked PDF ───
  const handleDownload = useCallback(() => {
    if (!resultBytes || !originalFile) return;
    const outBuf = resultBytes.slice().buffer;
    const blob = new Blob([outBuf], { type: 'application/pdf' });
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
    }
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    const a = document.createElement('a');
    const baseName = originalFile.name.replace(/\.[^.]+$/, '') || 'document';
    a.href = url;
    a.download = `${baseName}-unlocked.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => {
      if (resultUrlRef.current === url) {
        URL.revokeObjectURL(url);
        resultUrlRef.current = null;
      }
    }, 1500);
  }, [resultBytes, originalFile]);

  // ─── Reset (start over) ───
  const handleReset = useCallback(() => {
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setOriginalFile(null);
    setOriginalSize(0);
    setPassword('');
    setShowPassword(false);
    setNeedsPassword(false);
    setPreviewPage(1);
    setNumPages(null);
    setResultBytes(null);
    setResultSize(0);
    setError(null);
    setNotice(null);
    setProgress(0);
    setHasResult(false);
    setIsProcessing(false);
  }, []);

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (gold-standard small-size pattern from PDF Compressor)
            ═══════════════════════════════════════════════════════════════════ */}
        {!originalFile && (
          <PdfToolHero
            icon={<Unlock className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="Free PDF Unlock"
            tagline="Remove a password from a PDF in your browser. Clear print, copy, and edit blocks. Type the password once if needed. 100% browser-based — your PDF and password never leave your device."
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
                    multiple={false}
                    buttonLabel="Select PDF files"
                  />
                </div>
              ) : hasResult ? (
                /* ── RESULT CARD (compressor pattern: icon+title+Download row, stats grid, footer) ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/50/15 text-primary shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your unlocked PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {formatBytes(originalSize)} → {formatBytes(resultSize)} · re-saved without encryption flag
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          <Download className="h-4 w-4" /> Download
                        </Button>
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:gap-3">
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">Original</div>
                          <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{formatBytes(originalSize)}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">Unlocked</div>
                          <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{formatBytes(resultSize)}</div>
                        </div>
                      </div>
                      {notice && (
                        <div className="flex items-start gap-2 rounded-lg border bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900 px-3 py-2">
                          <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                          <p className="text-[10px] sm:text-[11px] text-amber-800 dark:text-amber-200 leading-relaxed">{notice}</p>
                        </div>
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
                  <PdfToolNavRail activeHref="/pdf-unlock/" />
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
                    /* ── Mobile-only settings drawer (Unlock PDF tool — desktop lg+ completely untouched) ── */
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
                    title="Unlock PDF"
                    icon={<Unlock className="h-5 w-5" />}
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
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
                    leftPane={
                    <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                      <div className="flex flex-col items-center justify-center flex-1 py-4">
                        <div
                          className="group/card relative mx-auto rounded-md border border-border/60 bg-white shadow-sm overflow-hidden w-[min(100%,calc(58vh_*_var(--wm-ar,0.75)))] lg:w-[min(100%,calc((100dvh_-_57px_-_6rem)_*_var(--wm-ar,0.75)))]"
                          style={
                            {
                              aspectRatio: previewDims ? `${previewDims.w} / ${previewDims.h}` : '3 / 4',
                              '--wm-ar': previewDims ? (previewDims.w / previewDims.h).toFixed(6) : '0.75',
                            } as React.CSSProperties
                          }
                        >
                          {/* Real page rendered to canvas — watermark-grade preview, same-to-same with the PDF Watermark tool */}
                          <canvas
                            ref={previewCanvasRef}
                            data-file-idx={0}
                            className="absolute inset-0 m-auto bg-white"
                            style={{ maxWidth: '100%', maxHeight: '100%' }}
                          />
                          <div className="absolute top-2 left-2">
                            {needsPassword ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 px-2 py-0.5 text-[10px] font-bold">
                                <Lock className="h-3 w-3" /> Encrypted
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-primary/50/15 text-primary border border-primary/30 px-2 py-0.5 text-[10px] font-bold">
                                <Check className="h-3 w-3" /> Not encrypted
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={handleReset}
                            className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-card/90 dark:bg-slate-800/90 text-muted-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 opacity-0 group-hover/card:opacity-100 transition-opacity hover:bg-white hover:text-red-500"
                            aria-label={`Remove ${originalFile.name}`}
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                          </button>
                        </div>
                        {/* Preview page navigation — flip through ANY page of the uploaded PDF (1000-page files included) */}
                        <div className="mt-2.5 flex items-center justify-center gap-1.5" role="group" aria-label="Preview page navigation">
                          <button
                            type="button"
                            onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                            disabled={previewPage <= 1}
                            aria-label="Previous page"
                            className="inline-flex h-8 w-8 items-center justify-center border border-border/60 text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                          <span className="inline-flex h-8 items-center gap-1 border border-border/60 bg-background pl-2 pr-2.5 text-xs font-bold text-foreground tabular-nums">
                            <input
                              id="pdf-unlock-preview-page"
                              type="number"
                              min={1}
                              max={numPages || 1}
                              value={previewPage}
                              onChange={(e) => {
                                const n = parseInt(e.target.value, 10);
                                if (!isNaN(n)) setPreviewPage(Math.max(1, Math.min(numPages || 1, n)));
                              }}
                              onBlur={(e) => {
                                const n = parseInt(e.target.value, 10);
                                setPreviewPage(Math.max(1, Math.min(numPages || 1, isNaN(n) ? previewPage : n)));
                              }}
                              className="h-6 w-12 bg-transparent text-center text-xs font-bold text-foreground outline-none"
                              aria-label="Preview page number"
                            />
                            <span className="text-muted-foreground font-semibold">of {numPages ?? '…'}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setPreviewPage((p) => Math.min(numPages || 1, p + 1))}
                            disabled={!numPages || previewPage >= numPages}
                            aria-label="Next page"
                            className="inline-flex h-8 w-8 items-center justify-center border border-border/60 text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="mt-2 w-full max-w-[320px] rounded-md border border-border/40 bg-background/60 px-4 py-2.5 text-center">
                          <p className="text-sm font-medium text-foreground truncate" title={originalFile.name}>{originalFile.name}</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            {formatBytes(originalSize)}{numPages != null ? ` · ${numPages} page${numPages === 1 ? '' : 's'}` : ''}
                          </p>
                          <p className="text-[10px] text-muted-foreground/80 mt-1">
                            {needsPassword
                              ? 'Encrypted file — type the password to unlock it.'
                              : 'No encryption flag detected — the tool will re-save without it.'}
                          </p>
                        </div>
                      </div>
                    </div>
                  }
                  rightPane={
                    <div className="w-full">
                      {/* Password field — bordered section (only when encrypted) */}
                      {needsPassword ? (
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <label htmlFor="pdf-unlock-password" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Password (to open the file)</label>
                          <div className="relative">
                            <Input
                              id="pdf-unlock-password"
                              type={showPassword ? 'text' : 'password'}
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="Type the PDF password"
                              autoComplete="current-password"
                              className="pr-10 text-sm h-10"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((v) => !v)}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                          </div>
                          <p className="text-[10px] text-muted-foreground mt-1.5 leading-snug">
                            The password is used for real: it decrypts the file’s streams (AES-256, AES-128 and RC4 supported) entirely in your browser.
                          </p>
                        </div>
                      ) : (
                        <div className="py-4 px-3 -mx-1">
                          <div className="flex items-start gap-2 rounded-lg bg-primary/5 dark:bg-primary/30 border border-primary/20 dark:border-primary/20 px-3 py-2">
                            <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                            <p className="text-[11px] text-primary dark:text-primary-foreground leading-snug">
                              This PDF is not encrypted. Click "Unlock PDF" to re-save it cleanly without any encryption flag.
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Error display (when not processing) */}
                      {error && !isProcessing && (
                        <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                          {error}
                        </div>
                      )}
                    </div>
                  }
                  actionLabel="Unlock PDF"
                  onAction={handleUnlock}
                  isProcessing={isProcessing}
                  progress={isProcessing ? progress : null}
                  actionHint="Real decryption in your browser — type the password and the download opens freely"
                  />
                  </div>
                </div>
              )}

              {/* ── Mobile-only settings drawer controls (Unlock PDF tool — desktop lg+ uses inline sidebar, untouched) ──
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
          src="/images/pdf-tools/pdf-unlock.webp"
          alt="Free online PDF unlock tool illustration showing a document with an open padlock and key"
          ariaLabel="pdf-unlock illustration"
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
                The Best Free PDF Unlock
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Remove restrictions, instant re-save, real privacy. No signup, no watermark, no limits. 100% browser-based.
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
                Unlock a PDF in 3 Steps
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
                Unlock PDFs for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From forgotten passwords to old work files — clear restrictions the easy way.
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
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to unlocking PDF files and removing passwords">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF Unlock: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about removing a password from a PDF — owner vs user passwords, what this tool can and cannot do, and how real in-browser decryption works.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Unlock Tool?</h3>
                <p>
                  A <strong>PDF unlock tool</strong> is a tool that removes the password or permission flags from a PDF you own or have the right to unlock. The PDF format supports two kinds of password: an <strong>owner password</strong> (a permissions password) that stops readers from printing, copying, or editing, and a <strong>user password</strong> (an open password) that stops readers from opening the file at all.
                </p>
                <p>
                  Our tool handles owner-password PDFs smoothly — no password needed, the tool decrypts with an empty user password and you get a clean unlocked PDF. For user-password PDFs (where you need a password to open), type the password and the tool fully decrypts the streams — RC4, AES-128 and AES-256 are all supported. Nothing is uploaded. Nothing is sent to a server. Everything happens inside your browser.
                </p>

                <h3>Why Use Our Free PDF Unlock?</h3>
                <p>Here are five reasons people pick our tool, with the honest limits noted:</p>
                <ul>
                  <li>
                    <strong>Works on owner-password PDFs.</strong> If your PDF opens fine but you cannot print, copy, or edit it, the tool decrypts it with an empty user password and saves a restriction-free copy. No password needed.
                  </li>
                  <li>
                    <strong>Optional password for user-password PDFs.</strong> If your PDF asks for a password to open, type it in the field. The tool decrypts the streams with it (AES-256, AES-128 and RC4 all supported) and saves a clean copy.
                  </li>
                  <li>
                    <strong>Honest reporting.</strong> If the password is wrong, the tool says so instead of producing a broken file. If decryption succeeds, it verifies the output no longer carries an /Encrypt dictionary before calling it done.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No PDF or password is ever uploaded to a server. The whole job runs inside your browser using the @cantoo/pdf-lib fork of pdf-lib.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Unlock as many PDFs as you want. No watermarks, no daily limits, no hidden fees. The tool is free forever.
                  </li>
                </ul>

                <h3>How PDF Unlocking Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the <strong>@cantoo/pdf-lib</strong> fork of pdf-lib, which implements the standard PDF security handler. When you click Unlock &amp; Download, the tool does four things:
                </p>
                <p>
                  First, it loads your PDF into memory with the password you typed (an empty password works for permission-restricted files). Second, it decrypts the encrypted streams for real — RC4, AES-128 and AES-256 are all supported. Third, it calls the save method, which writes a clean PDF without the /Encrypt dictionary. Fourth, it verifies the output and offers the file for download.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF and your password never leave your device. That means your contracts, financial statements, or client work stay completely private — perfect for sensitive material you cannot risk uploading to a random website.
                </p>

                <h3>Step-by-Step: Using the PDF Unlock Tool</h3>
                <p>Follow these four steps to unlock a PDF:</p>
                <ol>
                  <li>
                    <strong>Add your PDF.</strong> Click the drop zone and pick a file, drag a PDF onto the zone, or paste from clipboard with Ctrl/Cmd + V. The file name, page count, and size appear in the panel below.
                  </li>
                  <li>
                    <strong>Type the password (if needed).</strong> If your PDF opens without a password (it just restricts printing, copying, or editing), leave the password blank. If your PDF asks for a password to open, type it here.
                  </li>
                  <li>
                    <strong>Click Unlock &amp; Download.</strong> The tool decrypts the PDF in your browser with the password you typed (an empty password handles permission-restricted files), then saves a clean copy without the /Encrypt dictionary. A progress indicator shows the work happening.
                  </li>
                  <li>
                    <strong>Review and download.</strong> Open the unlocked PDF in any viewer. Confirm it opens without a password prompt and that you can now print, copy, and edit. If you typed a wrong password, the tool said so — just click Unlock again with the correct one.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF Unlocking</h3>
                <p>Here are three real jobs where a PDF unlock tool is exactly the right tool:</p>
                <ul>
                  <li>
                    <strong>Unlock a bought PDF to use on more devices.</strong> A reader bought an ebook that came with an owner password stopping them from copying text or printing pages. They drop the PDF in, leave the password blank, click Unlock &amp; Download. The result has no restrictions and they can copy and print freely.
                  </li>
                  <li>
                    <strong>Remove edit restrictions from your own file.</strong> A small business owner protected an internal policy PDF with an owner password and forgot it. They drop the PDF in, leave the password blank, click Unlock &amp; Download. The result opens with no editing or printing restrictions.
                  </li>
                  <li>
                    <strong>Unlock a forgotten-password PDF (if you remember it).</strong> A consultant forgot the user password on a draft proposal but remembers it was their dog name and birth year. They drop the PDF in, type the password, click Unlock &amp; Download. If the encryption is weak (RC4 or 128-bit AES), the result may open fine. For strong 256-bit AES, use a desktop tool like qpdf with the password.
                  </li>
                </ul>

                <h3>Who Uses a PDF Unlock Tool? Industries and Roles</h3>
                <p>Many people need to remove a password from a PDF they own. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Office workers — internal documents.</strong> Knowledge workers unlock internal policy PDFs, salary guides, and templates that were protected with an owner password so they can edit or print for their own use.
                  </li>
                  <li>
                    <strong>Legal — case files and drafts.</strong> Lawyers unlock case files, settlements, and drafts they created or received (with the right to remove the password) so they can copy text for citations or print for court filings.
                  </li>
                  <li>
                    <strong>Authors and researchers — ebooks and papers.</strong> Authors and researchers unlock bought ebooks and journal PDFs (where the license allows) so they can copy quotes, print pages for notes, or read on more devices.
                  </li>
                  <li>
                    <strong>Small business — proposals and contracts.</strong> Owners unlock proposals, contracts, and price lists they created (and forgot the password for) so they can edit the source and reuse the content for a new client.
                  </li>
                  <li>
                    <strong>HR and finance — policy and statement archives.</strong> HR and finance teams unlock archived policy documents, statements, and audit reports when the original password owner has left the team and the team needs to access the file.
                  </li>
                </ul>

                <h3>PDF Unlock Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about unlocking PDFs. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Owner Password</strong></dt>
                    <dd>Also called a permissions password. Stops readers from printing, copying, or editing the PDF, but the file can still be opened. Our tool removes this kind of password with no password needed.</dd>
                  </div>
                  <div>
                    <dt><strong>User Password</strong></dt>
                    <dd>Also called an open password. Stops readers from opening the PDF at all. Our tool can try to remove this kind of password if you type it, but strong 256-bit AES may fail in the browser.</dd>
                  </div>
                  <div>
                    <dt><strong>/Encrypt Dictionary</strong></dt>
                    <dd>The PDF structure that holds the encryption settings. Our tool removes this dictionary from the saved file, which clears the password and permission flags.</dd>
                  </div>
                  <div>
                    <dt><strong>Password-based decryption</strong></dt>
                    <dd>The decryption step: the password you type is used to unlock the file’s encrypted streams (RC4, AES-128 or AES-256) before the tool saves the clean copy.</dd>
                  </div>
                  <div>
                    <dt><strong>AES-256</strong></dt>
                    <dd>The Advanced Encryption Standard with a 256-bit key, the strongest encryption the PDF format supports. This tool decrypts AES-256 user passwords entirely in your browser when you type the correct password.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf-lib</strong></dt>
                    <dd>A JavaScript library that can read, modify, and write PDF files in the browser. This tool uses the @cantoo fork, which adds full password decryption support on top of it.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your unlocked PDFs will open cleanly:</p>
                <ul>
                  <li>
                    <strong>Try without a password first.</strong> If your PDF opens fine but you cannot print, copy, or edit, it has an owner password. Drop it in, leave the password blank, click Unlock &amp; Download. The result opens with no restrictions.
                  </li>
                  <li>
                    <strong>Type the password for user-password PDFs.</strong> If your PDF asks for a password to open, type it in the field — that password is the decryption key. Empty passwords cover permission-restricted files.
                  </li>
                  <li>
                    <strong>Type the correct password.</strong> This is the only requirement for user-password PDFs. AES-256, AES-128 and RC4 are all decrypted in your browser — no desktop tool needed. If the password is wrong, the tool tells you clearly instead of saving a broken file.
                  </li>
                  <li>
                    <strong>Keep the original PDF.</strong> The tool builds a new unlocked copy — your source file stays untouched on your device. Keep both until you have confirmed the unlocked copy opens cleanly.
                  </li>
                  <li>
                    <strong>Verify the result opens correctly.</strong> Open the unlocked PDF in any viewer. Confirm the text is readable, the pages render, and you can print, copy, and edit. If anything looks wrong, fall back to a desktop tool with the password.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most unlock problems:</p>
                <ul>
                  <li>
                    <strong>Expecting it to work without the password.</strong> If your PDF needs a password to open, you must type that password — it is the decryption key, and nothing can guess it for you. Permission-restricted PDFs (open fine, block printing/copying) unlock with no password at all.
                  </li>
                  <li>
                    <strong>Not testing the result.</strong> Open the unlocked PDF in any viewer before you delete the original. If the pages do not render, re-run the unlock with the correct password — you still have the source.
                  </li>
                  <li>
                    <strong>Forgetting you need the password for opening.</strong> For user-password PDFs, you must know the password. The tool cannot guess it. If you forgot the password, you will need a password recovery tool, not an unlock tool.
                  </li>
                  <li>
                    <strong>Not having the right to unlock.</strong> Unlocking a PDF you do not own or have the right to unlock may be illegal. Only unlock PDFs you created, bought, or have explicit permission to modify. Respect copyright and licensing terms.
                  </li>
                </ul>

                <h3>PDF Unlock vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF unlock tool</strong> is the right starting point when you need to remove a password or permission flags from a PDF you own or have the right to unlock. Our browser version handles owner-password PDFs cleanly and tries user-password PDFs with the password. The trade-off is that strong 256-bit AES encryption may not fully decrypt in the browser.
                </p>
                <p>
                  A <strong>PDF protect tool</strong> does the opposite — it adds a password and permission flags to a PDF. A <strong>PDF compressor</strong> shrinks file size without changing the protection. Most users keep several tools around: the protect tool to add a password, the unlock tool to remove one, and the compressor to slim the result. For strong encryption and decryption, pair the browser tools with a desktop tool like qpdf.
                </p>

                <h3>Ready to Unlock Your PDF?</h3>
                <p>
                  You now know what a PDF unlock tool is, how it works, who uses it, and what mistakes to avoid. The next step is to try it yourself. Open the tool above, drop your PDF onto the upload zone, type the password if your PDF needs one to open, and click Unlock &amp; Download. In a few seconds you will have an unlocked PDF you can print, copy, and edit — decrypted with real RC4, AES-128, or AES-256 support, entirely in your browser. It is free, private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF unlock tool above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ════════════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-unlock/" />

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
              Ready to Unlock Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Clear restrictions in seconds. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Unlock className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-protect/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Protect</a>{' · '}
              <a href="/pdf-page-numbers/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Page Numbers</a>{' · '}
              <a href="/pdf-watermark/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Watermark</a>{' · '}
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
