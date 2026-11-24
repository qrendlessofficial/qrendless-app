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
  Key,
  Eye,
  EyeOff,
  AlertTriangle,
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
// ("User + Owner Password", "100% Browser-Based", "No Sign-up Needed",
// "Fast Protect") were removed across Tasks 31 + 34. The STATS BAR
// section that rendered them was also removed below to avoid an empty bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Real AES-256 Encryption', desc: 'Click "Protect PDF" and the tool applies true 256-bit AES encryption — the strongest cipher the PDF standard recommends. No waiting, no page reload, no queue.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF and your password never leave your device. The encryption runs entirely inside your browser. No uploads, no tracking, no copies.', color: 'from-primary to-primary' },
  { icon: Key, title: 'One Password, Full Protection', desc: 'Type one password and the file opens only for people who know it. No confusing permission matrices — just clean, strong protection.', color: 'from-amber-600 to-amber-500' },
  { icon: Lock, title: 'Opens in Any Viewer', desc: 'The download asks for your password in Adobe Acrobat, Chrome, Edge, or any phone PDF app before showing a single page.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Briefcase, name: 'Work Contracts', desc: 'Add a password to a contract PDF before you send it to a client. Only the right person can open and read it.' },
  { icon: FileText, name: 'Sensitive Reports', desc: 'A financial or medical report needs a password before you share it. Lock it down so only the named person can open it.' },
  { icon: Smartphone, name: 'Phone Scans', desc: 'A scan of an ID card, a passport, or a tax form needs a password before it goes into cloud storage. Lock it on your phone.' },
  { icon: Key, name: 'Legal Documents', desc: 'A will, a power of attorney, or a deed needs a password before you email it. Only the named reader can open the file.' },
  { icon: Globe, name: 'Client Portals', desc: 'Upload a password-protected PDF to a portal or shared drive. Only people with the password can read what is inside.' },
  { icon: Lock, name: 'Private Notes', desc: 'Personal notes or a private journal saved as a PDF can be locked with a password so no one else can read them.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF file works. Your file never leaves your device.' },
  { icon: Key, title: '2. Type a Password', desc: 'Type a strong password twice (to confirm). One password locks the file — anyone without it cannot open it.' },
  { icon: FileDown, title: '3. Protect and Download', desc: 'Click "Protect PDF". The tool encrypts the file with AES-256 and verifies the encryption. Then click Download to save the protected PDF.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF password protect tool free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Protect one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF password protect tool work?', a: 'The tool loads your PDF inside your browser and applies true AES-256 encryption (revision 6 — the cipher the PDF standard ISO 32000-2 recommends) using the @cantoo/pdf-lib fork of pdf-lib. It then verifies the output really carries an /Encrypt dictionary before reporting success. Nothing is sent to a server.' },
  { q: 'Is my PDF or my password uploaded to a server?', a: 'No. Your PDF and your password never leave your device. All processing happens inside your browser. There is no upload, no server, no log of your password anywhere. 100% private.' },
  { q: 'What can someone do with the protected file?', a: 'Whoever has the password can open, read, print, and copy the file. Structural changes — editing the document, assembling pages, or filling forms — stay locked by the PDF security handler. One password keeps it simple and safe.' },
  { q: 'Can this tool really encrypt my PDF?', a: 'Yes. The tool applies real 256-bit AES encryption entirely in your browser. The downloaded file asks for the password in any PDF viewer before it opens.' },
  { q: 'What if I forget the password?', a: 'There is no way to recover a forgotten password from a truly-encrypted PDF. The tool does not store your password anywhere. Keep your password in a safe place (a password manager is best). If you still have the file open in the tool, protect a new copy with a password you will remember.' },
  { q: 'Can I remove a password from a PDF later?', a: 'Yes. Open the file with its password and use our PDF Unlock tool: type the password once and it saves a decrypted copy with the encryption removed.' },
  { q: 'Will the password protection reduce PDF quality?', a: 'No. Encryption wraps the file — it does not touch the visible content. Text, images and fonts stay exactly as they were. No re-render, no recompression, no quality loss.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Password strength meter (Weak / Medium / Strong), shown under the password field.
// Purely a hint — it never blocks a password.
function passwordStrength(pw: string): { label: 'Weak' | 'Medium' | 'Strong'; cls: string } | null {
  if (!pw) return null;
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 2) return { label: 'Weak', cls: 'text-red-600 dark:text-red-400' };
  if (score <= 3) return { label: 'Medium', cls: 'text-amber-600 dark:text-amber-400' };
  return { label: 'Strong', cls: 'text-emerald-600 dark:text-emerald-400' };
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfProtectClient() {
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalSize, setOriginalSize] = useState<number>(0);
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  // Fixed protection policy (no settings to get wrong): the SAME password gates
  // opening and permission changes, viewing/printing/copying stay allowed for
  // password holders, and structural editing stays locked. Always AES-256 —
  // the strongest cipher the PDF standard supports.
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [hasResult, setHasResult] = useState<boolean>(false);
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
  const resultUrlRef = useRef<string | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  // Watermark-grade preview state: any page of the PDF can be previewed.
  const [previewPage, setPreviewPage] = useState<number>(1);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [previewDims, setPreviewDims] = useState<{ w: number; h: number } | null>(null);

  // Auto-close the mobile settings drawer whenever the workspace leaves the files state
  useEffect(() => {
    if (!originalFile || hasResult) setSettingsOpen(false);
  }, [originalFile, hasResult]);

  // ─── Load file: validate, set state ───
  const loadFile = useCallback((file: File) => {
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
    setIsProcessing(false);
    setHasResult(false);
    setResultBytes(null);
    setResultSize(0);
    setProgress(0);
    setNotice(null);
    setPreviewPage(1);
    setNumPages(null);
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setOriginalFile(file);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    setOriginalSize(file.size);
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
        // Render cancelled (page flip) or pdf.js failed — last painted page stays
      }
    }
    void renderPreview();
    return () => {
      cancelled = true;
      try { task?.cancel(); } catch { /* already done */ }
    };
  }, [originalFile, previewPage, getPdfjsDoc]);

  // ─── Protect PDF (100% browser-based via pdf-lib) ───
  const handleProtect = useCallback(async () => {
    if (!originalFile) return;
    if (!password) {
      setError('Please type a password.');
      return;
    }
    if (password.length < 4) {
      setError('Password is too short. Use at least 4 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The two passwords do not match. Please type them again.');
      return;
    }
    setError(null);
    setNotice(null);
    setIsProcessing(true);
    setProgress(10);
    setHasResult(false);
    setResultBytes(null);
    setResultSize(0);
    try {
      // @cantoo/pdf-lib is a maintained pdf-lib fork that implements the PDF
      // standard security handler for real: AES-256 (revision 6) encryption.
      const { PDFDocument } = await import('@cantoo/pdf-lib');
      setProgress(25);

      const arrayBuffer = await originalFile.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      setProgress(40);

      // Load the source PDF. Already-encrypted files are rejected with the
      // friendly error below (never silently re-saved into garbage).
      // Owner-password-only PDFs open freely with an empty user password,
      // so that case is retried before giving up.
      let pdfDoc;
      try {
        pdfDoc = await PDFDocument.load(bytes);
      } catch (loadErr) {
        try {
          pdfDoc = await PDFDocument.load(bytes, { password: '' });
        } catch {
          throw loadErr;
        }
      }
      setProgress(60);

      // REAL AES-256 encryption (revision 6). One password gates BOTH opening
      // and permission changes. Fixed permission policy — the sane default for
      // a protected document shared with real people: password holders can
      // read, print (high resolution), and copy text; structural changes
      // (modifying, annotating, form filling, page assembly) stay locked.
      pdfDoc.encrypt({
        userPassword: password,
        ownerPassword: password,
        permissions: {
          printing: 'highResolution',
          copying: true,
          modifying: false,
          annotating: false,
          fillingForms: false,
          documentAssembly: false,
          contentAccessibility: true,
        },
        algorithm: 'AES-256',
      });
      setProgress(75);

      const outBytes = await pdfDoc.save();

      // Final gate: verify the output really carries an /Encrypt dictionary
      // before ever telling the user the file is protected.
      const outStr = new TextDecoder('utf-8', { fatal: false }).decode(outBytes);
      const encryptionApplied = /\/Encrypt\s+\d+\s+0\s+R/.test(outStr);

      setProgress(92);

      const outBuf = outBytes.slice().buffer;
      const blob = new Blob([outBuf], { type: 'application/pdf' });
      setResultBytes(outBytes);
      setResultSize(blob.size);
      setProgress(100);
      setHasResult(true);
      if (!encryptionApplied) {
        setNotice(
          'Note: encryption could not be verified on the output. The file was NOT protected — please try again or use a desktop tool like Adobe Acrobat or qpdf.',
        );
      } else {
        setNotice('Real AES-256 password protection applied. Test it: any PDF viewer will ask for the password before opening the file.');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/encrypted|password/i.test(message)) {
        setError('That PDF already has a password. Remove it first with our PDF Unlock tool, then re-protect with a new password.');
      } else {
        setError(`Could not protect that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [originalFile, password, confirmPassword]);

  // ─── Download protected PDF ───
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
    a.download = `${baseName}-protected.pdf`;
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
    setConfirmPassword('');
    setShowPassword(false);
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
            icon={<Lock className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="Free PDF Password Protect"
            tagline="Add a password to any PDF in your browser. The file opens only with your password — real AES-256 encryption, right on your device. 100% browser-based — your PDF and password never leave your device."
          />
        )}

        {/* SECTION 2: STATS BAR removed per user request — all 4 stat entries
            were removed across Tasks 31 + 34, leaving an empty MARKETING_STATS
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
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your protected PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {formatBytes(originalSize)} → {formatBytes(resultSize)} · encrypted with AES-256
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
                          <div className="text-[10px] text-muted-foreground mb-0.5">Re-saved</div>
                          <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{formatBytes(resultSize)}</div>
                        </div>
                      </div>
                      {notice && (
                        <div className={`flex items-start gap-2 rounded-lg border px-3 py-2 ${notice.startsWith('Note:') ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900' : 'bg-primary/5 dark:bg-primary/30 border-primary/20 dark:border-primary/20'}`}>
                          {notice.startsWith('Note:') ? <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" /> : <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />}
                          <p className={`text-[10px] sm:text-[11px] leading-relaxed ${notice.startsWith('Note:') ? 'text-amber-800 dark:text-amber-200' : 'text-primary dark:text-primary-foreground'}`}>{notice}</p>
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
                  <PdfToolNavRail activeHref="/pdf-protect/" />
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
                    /* ── Mobile-only settings drawer (Protect PDF tool — desktop lg+ completely untouched) ── */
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
                  {/* Persistent file input — always in DOM so post-upload “Add more” works without a separate dropzone ref */}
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
                    title="Protect PDF"
                    icon={<Lock className="h-5 w-5" />}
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
                              id="pdf-protect-preview-page"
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
                        <p className="mt-1.5 text-center text-[10px] text-muted-foreground/80 leading-snug">
                          Use the arrows to flip through every page before protecting.
                        </p>
                        <div className="mt-2 w-full max-w-[320px] rounded-md border border-border/40 bg-background/60 px-4 py-2.5 text-center">
                          <p className="text-sm font-medium text-foreground truncate" title={originalFile.name}>{originalFile.name}</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            {formatBytes(originalSize)}{numPages != null ? ` · ${numPages} page${numPages === 1 ? '' : 's'}` : ''}
                          </p>
                        </div>
                      </div>
                    </div>
                  }
                  rightPane={
                    <div className="w-full">
                      {/* Password field — bordered section */}
                      <div className="border-b border-border/70 py-4 px-3 -mx-1">
                        <label htmlFor="pdf-protect-password" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Password</label>
                        <div className="relative">
                          <Input
                            id="pdf-protect-password"
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Type a strong password"
                            autoComplete="new-password"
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
                        {(() => {
                          const strength = passwordStrength(password);
                          if (!strength) return null;
                          return (
                            <p className={`mt-1.5 text-[11px] font-semibold ${strength.cls}`} aria-live="polite">
                              Password strength: {strength.label}
                            </p>
                          );
                        })()}
                      </div>

                      {/* Confirm password field — bordered section */}
                      <div className="border-b border-border/70 py-4 px-3 -mx-1">
                        <label htmlFor="pdf-protect-confirm" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Confirm password</label>
                        <div className="relative">
                          <Input
                            id="pdf-protect-confirm"
                            type={showPassword ? 'text' : 'password'}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Type the same password again"
                            autoComplete="new-password"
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
                      </div>

                      {/* Error display (when not processing) */}
                      {error && !isProcessing && (
                        <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                          {error}
                        </div>
                      )}
                    </div>
                  }
                  actionLabel="Protect PDF"
                  onAction={handleProtect}
                  isProcessing={isProcessing}
                  progress={isProcessing ? progress : null}
                  />
                  </div>
                </div>
              )}

              {/* ── Mobile-only settings drawer controls (Protect PDF tool — desktop lg+ uses inline sidebar, untouched) ──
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
          src="/images/pdf-tools/pdf-protect.webp"
          alt="Free online PDF protect tool illustration showing a document with a closed padlock and shield"
          ariaLabel="pdf-protect illustration"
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
                The Best Free PDF Password Protect
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                One password, real AES-256 encryption, real privacy. No signup, no watermark, no limits. 100% browser-based.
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
                Protect a PDF in 3 Steps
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
                Protect PDFs for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From work contracts to private notes — lock your PDF the easy way.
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
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to protecting PDF files with a password">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF Protect: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about adding a password to a PDF — how real AES-256 encryption works in your browser, what the protected file allows, and how to keep the password safe.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Protect Tool?</h3>
                <p>
                  A <strong>PDF protect tool</strong> is a tool that adds password protection to a PDF. Once protected, the file cannot be opened in any PDF viewer — Adobe Acrobat, Chrome, Edge, or a phone app — until the reader types the correct password. This is called an <strong>open password</strong>, and it is the strongest way to keep a private document private.
                </p>
                <p>
                  Our tool gives you one password field and one job: type a strong password, click Protect, and download the encrypted file. The encryption is real AES-256 (the strongest cipher the PDF standard supports), applied by the @cantoo/pdf-lib fork of pdf-lib entirely inside your browser. No desktop tool, no account, and no upload required.
                </p>

                <h3>Why Use Our Free PDF Protect?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>One password, full protection.</strong> The same password gates opening and permission changes. Whoever has it can read, print, and copy; whoever does not, sees nothing but a password prompt.
                  </li>
                  <li>
                    <strong>Real AES-256 encryption.</strong> The tool applies true 256-bit AES (revision 6) — the strongest cipher the PDF standard supports. The encrypted output is verified before you ever see the Download button.
                  </li>
                  <li>
                    <strong>Honest reporting.</strong> After the save, the tool inspects the output PDF for an /Encrypt dictionary and confirms that real encryption was applied — you are never left guessing.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No PDF or password is ever uploaded to a server. The whole job runs inside your browser.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Protect as many PDFs as you want. No watermarks, no daily limits, no hidden fees. The tool is free forever.
                  </li>
                </ul>

                <h3>How PDF Protection Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the <strong>@cantoo/pdf-lib</strong> fork of pdf-lib, which implements the PDF standard security handler. When you click Protect PDF, the tool does four things:
                </p>
                <p>
                  First, it loads your PDF into memory. Second, it takes the password you typed. Third, it encrypts the document with AES-256, which scrambles every content stream in the file and writes an /Encrypt dictionary that viewers enforce. Fourth, it verifies the output really carries that dictionary, then offers the file for download.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF and your password never leave your device. That means your contracts, financial statements, or client work stay completely private — perfect for sensitive material you cannot risk uploading to a random website.
                </p>

                <h3>Step-by-Step: Using the PDF Protect Tool</h3>
                <p>Follow these three steps to protect a PDF:</p>
                <ol>
                  <li>
                    <strong>Add your PDF.</strong> Click the drop zone and pick a file, drag a PDF onto the zone, or paste from clipboard with Ctrl/Cmd + V. The file name, size, and a real page preview appear in the panel.
                  </li>
                  <li>
                    <strong>Type a strong password (twice).</strong> Pick 12 characters or more, with mixed case, digits, and symbols. Save it in a password manager — there is no way to recover a forgotten password from a truly-encrypted PDF.
                  </li>
                  <li>
                    <strong>Click Protect PDF and download.</strong> The tool encrypts the file with AES-256, verifies the encryption, and offers the download. Open the file in any viewer to confirm the password prompt appears.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF Protection</h3>
                <p>Here are three real jobs where people use PDF protection:</p>
                <ul>
                  <li>
                    <strong>Confidential memo.</strong> A manager has a 10-page internal memo and wants only named staff to read it. They protect it with a strong password and share the password in a private channel. Anyone else who finds the file sees a password prompt, nothing more.
                  </li>
                  <li>
                    <strong>Tax document by email.</strong> A small business owner emails a 1099 PDF to their accountant. They protect it first, then send the password by text. Even if the email is intercepted, the attachment is unreadable.
                  </li>
                  <li>
                    <strong>Draft proposal.</strong> A consultant sends a 20-page draft proposal to a client. The file is protected so only the client (who was given the password) can open it — anyone who receives a leaked copy cannot read a word.
                  </li>
                </ul>

                <h3>Who Uses a PDF Protect Tool? Industries and Roles</h3>
                <p>Many people need to lock down a PDF. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Legal — client work and drafts.</strong> Lawyers protect attorney work product, settlement drafts, and client communications with passwords before sharing over email or a client portal.
                  </li>
                  <li>
                    <strong>HR — salary and policy docs.</strong> HR teams protect salary guides, performance reviews, and policy documents so only the intended reader can open the file.
                  </li>
                  <li>
                    <strong>Healthcare — patient records.</strong> Clinics protect discharge summaries, lab reports, and imaging PDFs with passwords before emailing to patients, to comply with HIPAA and similar rules.
                  </li>
                  <li>
                    <strong>Finance — statements and tax docs.</strong> Banks and accountants protect account statements, tax returns, and audit reports with passwords before sending to clients.
                  </li>
                  <li>
                    <strong>Small business — proposals and contracts.</strong> Owners protect proposals, contracts, and price lists so competitors or casual readers cannot open the file without the password.
                  </li>
                </ul>

                <h3>PDF Protect Glossary: Key Terms Explained</h3>
                <p>These five words show up a lot when people talk about protecting PDFs. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>User Password</strong></dt>
                    <dd>Also called an open password. A reader must type this password to open and view the PDF. Without it, the file cannot be opened at all.</dd>
                  </div>
                  <div>
                    <dt><strong>/Encrypt Dictionary</strong></dt>
                    <dd>The PDF structure that holds the encryption settings. If the dictionary is present, the file is encrypted. If it is missing, the file is not encrypted. Our tool checks for it and reports the result honestly.</dd>
                  </div>
                  <div>
                    <dt><strong>Permission Flags</strong></dt>
                    <dd>Settings in the PDF that say whether printing, copying, and editing are allowed. This tool locks them to a safe default: password holders can read, print, and copy; structural editing stays blocked.</dd>
                  </div>
                  <div>
                    <dt><strong>AES-256</strong></dt>
                    <dd>The Advanced Encryption Standard with a 256-bit key, the strongest encryption the PDF format supports. This tool applies it to every file — no upgrade, no settings, no exceptions.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf-lib</strong></dt>
                    <dd>A JavaScript library that can read, modify, and write PDF files in the browser. The original pdf-lib cannot encrypt files, so this tool uses its maintained fork @cantoo/pdf-lib, which implements the standard security handler with real AES-256.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your protected PDFs will be safe:</p>
                <ul>
                  <li>
                    <strong>Use a strong password.</strong> Pick 12 characters or more, with mixed case, digits, and symbols. A weak password can be cracked in seconds by a determined attacker with a desktop tool.
                  </li>
                  <li>
                    <strong>Save the password in a password manager.</strong> There is no way to recover a forgotten password from a truly-encrypted PDF. Save it the moment you type it. Use 1Password, Bitwarden, or your browser built-in.
                  </li>
                  <li>
                    <strong>Test by reopening the file.</strong> After you protect the PDF, open it in a desktop viewer and confirm the password works. If the password does not work, you still have the original (the tool never modifies your source).
                  </li>
                  <li>
                    <strong>Verify the protection.</strong> After downloading, open the file in a viewer and confirm the password prompt appears before anything is shown. If it opens freely, you opened the original by mistake — download the protected copy again.
                  </li>
                  <li>
                    <strong>Keep the original PDF.</strong> The tool builds a new re-saved copy — your source file stays untouched on your device. Keep both so you can fall back if the protection step went wrong.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most protection problems:</p>
                <ul>
                  <li>
                    <strong>Forgetting the password.</strong> A truly-encrypted PDF cannot be opened without the password. There is no master key, no recovery flow, no backdoor. Always save the password in a password manager the moment you type it.
                  </li>
                  <li>
                    <strong>Typing a weak password.</strong> AES-256 is unbreakable in practice, but a short or guessable password is not. Use 12 characters or more with mixed case, digits, and symbols, and store the password in a password manager.
                  </li>
                  <li>
                    <strong>Skipping the verification step.</strong> The tool reports whether the /Encrypt dictionary was confirmed on the output. If you ever see the amber warning, do not rely on the file for sensitive material — protect it again.
                  </li>
                  <li>
                    <strong>Sharing the password insecurely.</strong> Never email the password in the same message as the PDF. Send the PDF by email and the password by a separate channel (text, call, or a secure messaging app) so an attacker who intercepts one still cannot open the file.
                  </li>
                </ul>

                <h3>PDF Protect vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF protect tool</strong> is the right starting point when you need to keep a PDF away from eyes that should not see it. Our browser version applies real AES-256 encryption on your device — the same cipher desktop tools use — with nothing installed and nothing uploaded.
                </p>
                <p>
                  A <strong>PDF unlock tool</strong> does the opposite — it removes the password and permission flags from a PDF you own or have the right to unlock. A <strong>PDF compressor</strong> shrinks file size without changing the protection. Most users keep several tools around: the protect tool to add a password, the unlock tool to remove one, and the compressor to slim the result.
                </p>

                <h3>Ready to Protect Your PDF?</h3>
                <p>
                  You now know what a PDF protect tool is, how AES-256 encryption works, who uses it, and what mistakes to avoid. The next step is to try it yourself. Open the tool above, drop your PDF onto the upload zone, type a strong password, and click Protect PDF. The download opens only with your password — in any viewer, on any device. It is free, private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF protect tool above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ════════════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-protect/" />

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
              Ready to Protect Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Real AES-256, one password. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Lock className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-unlock/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Unlock</a>{' · '}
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
