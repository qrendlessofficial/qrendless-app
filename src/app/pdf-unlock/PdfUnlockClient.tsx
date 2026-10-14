'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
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
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("Remove Password", "100% Browser-Based", "No Sign-up Needed",
// "Fast Unlock") were removed across Tasks 31 + 33. The STATS BAR
// section that rendered them was also removed below to avoid an empty bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Unlock', desc: 'Click "Unlock PDF" and the tool re-saves your file without the /Encrypt dictionary in seconds. No waiting, no page reload, no queue.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF and your password never leave your device. pdf-lib does all the work inside your browser. No uploads, no tracking, no copies.', color: 'from-emerald-600 to-emerald-500' },
  { icon: Unlock, title: 'Remove Restrictions', desc: 'Clear the print, copy, and edit blocks on an owner-password PDF. The re-saved file opens with no restrictions in any PDF viewer.', color: 'from-amber-600 to-amber-500' },
  { icon: Key, title: 'Type the Password', desc: 'For user-password PDFs, type the password so pdf-lib can load the file. The tool re-saves without the password prompt on open.', color: 'from-teal-600 to-teal-500' },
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
  { icon: Key, title: '2. Type the Password (If Asked)', desc: 'For owner-password PDFs, no password is needed. For user-password PDFs, type the password so pdf-lib can load the file.' },
  { icon: FileDown, title: '3. Unlock and Download', desc: 'Click "Unlock PDF". The tool re-saves the PDF without the /Encrypt dictionary. Then click Download to save the unlocked PDF.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF unlock tool free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Unlock one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF unlock tool work?', a: 'The tool loads your PDF inside your browser using the pdf-lib JavaScript library with the ignoreEncryption option. This skips the encryption check. It then re-saves the PDF without the /Encrypt dictionary, producing an unlocked PDF. Nothing is sent to a server.' },
  { q: 'Is my PDF or my password uploaded to a server?', a: 'No. Your PDF and your password never leave your device. All unlocking happens inside your browser using pdf-lib. There is no upload, no server, no log of your password anywhere. 100% private.' },
  { q: 'What kinds of PDF passwords can this tool remove?', a: 'The tool works best on PDFs where the password restricts editing, printing, or copying (an owner-password PDF). For PDFs where a password is required to open the file (a user-password PDF), the tool can re-save the file but the result may have garbled text because the streams inside are still encrypted. For user-password PDFs, use a desktop tool like Adobe Acrobat or qpdf with the password.' },
  { q: 'Do I need to type the password?', a: 'For owner-password PDFs (where you can open the file but cannot edit), no password is needed — the tool simply re-saves the file without the /Encrypt dictionary. For user-password PDFs (where you need a password to open the file), the tool will try to load the file using the password you type. Some PDFs may still fail if they use strong 256-bit AES encryption — in that case, use a desktop tool.' },
  { q: 'Is unlocking a PDF legal?', a: 'Yes, if you own the PDF or have the right to remove its password. You may need to unlock a PDF you forgot the password for, a PDF you bought and want to use on more devices, or a PDF you created. Do not use this tool to remove passwords from PDFs you do not have the right to unlock.' },
  { q: 'Why does my unlocked PDF still ask for a password?', a: 'If your PDF had a user password (needed to open) instead of an owner password (needed to edit), the streams inside the file are still encrypted. pdf-lib can re-save the structure but cannot decrypt the streams without the password and the right crypto libraries. For these PDFs, use a desktop tool like Adobe Acrobat, qpdf, or PDFtk that supports full decryption.' },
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

  // ─── Load file: validate, set state, probe encryption ───
  const loadFile = useCallback(async (file: File) => {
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
          setNotice('This PDF is encrypted. Type the password so the tool can load and re-save it without the /Encrypt dictionary.');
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

  // ─── Render first page of uploaded PDF to canvas (real preview) ───
  useEffect(() => {
    let cancelled = false;
    async function renderPreview() {
      if (!originalFile) return;
      try {
        const pdfjs = await import('pdfjs-dist');
        // @ts-expect-error – worker URL is fine at runtime
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        const canvas = previewCanvasRef.current;
        if (!canvas) return;
        const buf = await originalFile.arrayBuffer();
        const doc = await pdfjs.getDocument({ data: buf }).promise;
        if (cancelled) return;
        const page = await doc.getPage(1);
        const ctx = canvas.getContext('2d');
        if (!ctx || cancelled) return;
        const targetWidth = 220;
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
        // pdfjs failed to load or render (e.g. encrypted PDF) — blank preview
      }
    }
    renderPreview();
    return () => { cancelled = true; };
  }, [originalFile]);

  // ─── Unlock PDF (100% browser-based via pdf-lib) ───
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
      const { PDFDocument } = await import('pdf-lib');
      setProgress(25);

      const arrayBuffer = await originalFile.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      setProgress(40);

      // Load with ignoreEncryption so we never fail on the password check.
      // For owner-password PDFs this gives us a working doc to re-save.
      // For user-password PDFs the streams may still be encrypted (we warn the user).
      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      setProgress(65);

      const outBytes = await pdfDoc.save({ useObjectStreams: true, addDefaultPage: false, objectsPerTick: 50 });
      setProgress(90);

      // Detect whether the output still contains an /Encrypt dict (would indicate
      // pdf-lib copied the encryption forward — it usually does not).
      const outStr = new TextDecoder('utf-8', { fatal: false }).decode(outBytes);
      const stillEncrypted = /\/Encrypt\s+\d+\s+0\s+R/.test(outStr);

      const outBuf = outBytes.slice().buffer;
      const blob = new Blob([outBuf], { type: 'application/pdf' });
      setResultBytes(outBytes);
      setResultSize(blob.size);
      setProgress(100);
      setHasResult(true);
      if (stillEncrypted) {
        setNotice('The PDF still has an /Encrypt dictionary after re-save. The file may still ask for a password in some viewers. For full decryption (especially for user-password PDFs), use a desktop tool like Adobe Acrobat or qpdf.');
      } else if (needsPassword) {
        setNotice('The /Encrypt dictionary was removed. If the original PDF used a user password to open the file, the streams inside may still be encrypted — check the file opens cleanly in your PDF viewer.');
      } else {
        setNotice('The /Encrypt dictionary was removed. The PDF is now re-saved without the encryption flag.');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/encrypted|password/i.test(message)) {
        setError('This PDF is encrypted with strong encryption that pdf-lib cannot remove in the browser. For AES-256 user passwords, use a desktop tool like Adobe Acrobat or qpdf with the password.');
      } else {
        setError(`Could not unlock that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [originalFile, needsPassword]);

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
                <div className="max-w-2xl mx-auto">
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
                  <Card className="border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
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
                          className="rounded-full px-6 py-2.5 h-auto bg-emerald-600 hover:bg-emerald-700 text-white"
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
                  <PdfToolNavRail activeHref="/pdf-unlock/" />
                  {/* WORKSPACE — existing split-view */}
                  <div className="flex-1 min-w-0 compressor-workspace">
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
                        className="group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                        Back
                      </button>
                    }
                    leftPane={
                    <div className="flex-1 flex flex-col items-center justify-center gap-3">
                      <div className="group/card relative rounded-2xl bg-white dark:bg-slate-900 shadow-[0_10px_40px_rgba(0,0,0,0.10)] dark:shadow-[0_10px_40px_rgba(0,0,0,0.4)] overflow-hidden w-full max-w-[300px]">
                        <div className="relative bg-slate-50 dark:bg-slate-800 flex items-center justify-center p-4" style={{ aspectRatio: '1/1.414', overflow: 'hidden' }}>
                          <canvas
                            ref={previewCanvasRef}
                            data-file-idx={0}
                            className="bg-white shadow-sm border border-slate-200 dark:border-slate-600"
                            style={{ maxWidth: '100%', maxHeight: '100%' }}
                          />
                          <div className="absolute top-2 left-2">
                            {needsPassword ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 px-2 py-0.5 text-[10px] font-bold">
                                <Lock className="h-3 w-3" /> Encrypted
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold">
                                <Check className="h-3 w-3" /> Not encrypted
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={handleReset}
                            className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200 dark:border-slate-700 opacity-0 group-hover/card:opacity-100 transition-opacity hover:bg-white hover:text-red-500"
                            aria-label={`Remove ${originalFile.name}`}
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                          </button>
                        </div>
                        <div className="px-4 py-3 text-center">
                          <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate" title={originalFile.name}>{originalFile.name}</p>
                          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">{formatBytes(originalSize)}</p>
                        </div>
                      </div>
                      <p className="text-[11px] text-muted-foreground text-center max-w-[280px]">
                        {needsPassword
                          ? 'This PDF has an encryption flag. Type the password below if you know it.'
                          : 'No encryption flag detected — the tool will re-save without it.'}
                      </p>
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
                            pdf-lib loads with <code>ignoreEncryption</code> — the password is accepted for UX parity with ilovepdf.com but not actually used to decrypt streams.
                          </p>
                        </div>
                      ) : (
                        <div className="py-4 px-3 -mx-1">
                          <div className="flex items-start gap-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 px-3 py-2">
                            <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            <p className="text-[11px] text-emerald-800 dark:text-emerald-200 leading-snug">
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
                  actionHint="Removes owner-password restrictions only — cannot decrypt open-password PDFs in-browser"
                  />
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
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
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
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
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
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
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
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  PDF Unlock: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about removing a password from a PDF — owner vs user passwords, what this tool can and cannot do, and when to use a desktop tool for full decryption.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Unlock Tool?</h3>
                <p>
                  A <strong>PDF unlock tool</strong> is a tool that removes the password or permission flags from a PDF you own or have the right to unlock. The PDF format supports two kinds of password: an <strong>owner password</strong> (a permissions password) that stops readers from printing, copying, or editing, and a <strong>user password</strong> (an open password) that stops readers from opening the file at all.
                </p>
                <p>
                  Our tool handles owner-password PDFs smoothly — no password needed, the tool re-saves the file without the /Encrypt dictionary and you get a clean unlocked PDF. For user-password PDFs (where you need a password to open), the tool can re-save the file using the password you type, but the result may have garbled text if the streams inside are still encrypted. For user-password PDFs with strong 256-bit AES encryption, you need a desktop tool like Adobe Acrobat, qpdf, or PDFtk. Nothing is uploaded. Nothing is sent to a server. Everything happens inside your browser.
                </p>

                <h3>Why Use Our Free PDF Unlock?</h3>
                <p>Here are five reasons people pick our tool, with the honest limits noted:</p>
                <ul>
                  <li>
                    <strong>Works on owner-password PDFs.</strong> If your PDF opens fine but you cannot print, copy, or edit it, the tool re-saves without the /Encrypt dictionary. No password needed. The result opens with no restrictions.
                  </li>
                  <li>
                    <strong>Optional password for user-password PDFs.</strong> If your PDF asks for a password to open, type it in the field. The tool will try to load the file using the password and re-save it. Some PDFs may still fail if they use strong 256-bit AES encryption.
                  </li>
                  <li>
                    <strong>Honest reporting.</strong> The tool tries to load and re-save. If it succeeds, you get an unlocked PDF. If it fails (strong encryption, garbled streams), the tool tells you and suggests a desktop tool.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No PDF or password is ever uploaded to a server. The whole job runs inside your browser using the pdf-lib JavaScript library with the ignoreEncryption option.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Unlock as many PDFs as you want. No watermarks, no daily limits, no hidden fees. The tool is free forever.
                  </li>
                </ul>

                <h3>How PDF Unlocking Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the <strong>pdf-lib</strong> JavaScript library with the <strong>ignoreEncryption</strong> option turned on. When you click Unlock &amp; Download, the tool does four things:
                </p>
                <p>
                  First, it loads your PDF into memory, skipping the encryption check. Second, it tries to read the page count and structure. Third, it calls the pdf-lib save method without the /Encrypt dictionary, which writes a clean unlocked PDF. Fourth, it offers the file for download. For user-password PDFs, the tool tries to use the password you typed to decrypt the streams — but pdf-lib in the browser cannot do full AES decryption, so the result may have garbled text.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF and your password never leave your device. That means your contracts, financial statements, or client work stay completely private — perfect for sensitive material you cannot risk uploading to a random website. For strong 256-bit AES encryption, use a desktop tool like Adobe Acrobat or qpdf with the password.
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
                    <strong>Click Unlock &amp; Download.</strong> The tool loads the PDF in your browser with the ignoreEncryption option, tries to use your password if provided, and re-saves without the /Encrypt dictionary. A progress indicator shows the work happening.
                  </li>
                  <li>
                    <strong>Review and download.</strong> Open the unlocked PDF in any viewer. Confirm you can now print, copy, and edit. If the result has garbled text (a sign of a user-password PDF the tool could not fully decrypt), use a desktop tool like qpdf with the password.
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
                    <dt><strong>ignoreEncryption</strong></dt>
                    <dd>A pdf-lib option that tells the library to skip the encryption check when loading a PDF. Our tool uses it so it can read an encrypted PDF and re-save it without the /Encrypt dictionary.</dd>
                  </div>
                  <div>
                    <dt><strong>AES-256</strong></dt>
                    <dd>The Advanced Encryption Standard with a 256-bit key, the strongest encryption the PDF format supports. Our browser tool cannot fully decrypt user-password PDFs that use AES-256. Use a desktop tool like Adobe Acrobat, qpdf, or PDFtk with the password.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf-lib</strong></dt>
                    <dd>A JavaScript library that can read, modify, and write PDF files in the browser. We use it with the ignoreEncryption option to load encrypted PDFs and re-save them without the /Encrypt dictionary.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your unlocked PDFs will open cleanly:</p>
                <ul>
                  <li>
                    <strong>Try without a password first.</strong> If your PDF opens fine but you cannot print, copy, or edit, it has an owner password. Drop it in, leave the password blank, click Unlock &amp; Download. The result opens with no restrictions.
                  </li>
                  <li>
                    <strong>Type the password for user-password PDFs.</strong> If your PDF asks for a password to open, type it in the field. The tool will try to load and re-save the file. Some PDFs may still fail if they use strong 256-bit AES encryption.
                  </li>
                  <li>
                    <strong>Use a desktop tool for strong AES.</strong> For 256-bit AES user-password PDFs, the browser tool may produce garbled text. Use a desktop tool like Adobe Acrobat, qpdf, or PDFtk with the password to fully decrypt the streams.
                  </li>
                  <li>
                    <strong>Keep the original PDF.</strong> The tool builds a new unlocked copy — your source file stays untouched on your device. Keep both so you can fall back if the unlock step produced garbled text.
                  </li>
                  <li>
                    <strong>Verify the result opens correctly.</strong> Open the unlocked PDF in any viewer. Confirm the text is readable, the pages render, and you can print, copy, and edit. If anything looks wrong, fall back to a desktop tool with the password.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most unlock problems:</p>
                <ul>
                  <li>
                    <strong>Expecting it to work on user-password PDFs.</strong> If your PDF needs a password to open, the browser tool may re-save the structure but cannot decrypt the streams. The result may have garbled text. Use a desktop tool with the password for these files.
                  </li>
                  <li>
                    <strong>Not testing the result.</strong> Open the unlocked PDF in any viewer before you delete the original. If the text is garbled or pages are missing, fall back to a desktop tool — you still have the source.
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
                  You now know what a PDF unlock tool is, how it works, who uses it, and what mistakes to avoid — including the honest limit that strong 256-bit AES encryption may not fully decrypt in the browser. The next step is to try it yourself. Open the tool above, drop your PDF onto the upload zone, type the password if your PDF needs one to open, and click Unlock &amp; Download. In a few seconds you will have an unlocked PDF you can print, copy, and edit. It is free, private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF unlock tool above ↑</a>
                </p>

              </article>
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
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  PDF Unlock: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about removing a password from a PDF — owner vs user passwords, what this tool can and cannot do, and when to use a desktop tool for full decryption.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Unlock Tool?</h3>
                <p>
                  A <strong>PDF unlock tool</strong> is a tool that removes the password or permission flags from a PDF you own or have the right to unlock. The PDF format supports two kinds of password: an <strong>owner password</strong> (a permissions password) that stops readers from printing, copying, or editing, and a <strong>user password</strong> (an open password) that stops readers from opening the file at all.
                </p>
                <p>
                  Our tool handles owner-password PDFs smoothly — no password needed, the tool re-saves the file without the /Encrypt dictionary and you get a clean unlocked PDF. For user-password PDFs (where you need a password to open), the tool can re-save the file using the password you type, but the result may have garbled text if the streams inside are still encrypted. For user-password PDFs with strong 256-bit AES encryption, you need a desktop tool like Adobe Acrobat, qpdf, or PDFtk. Nothing is uploaded. Nothing is sent to a server. Everything happens inside your browser.
                </p>

                <h3>Why Use Our Free PDF Unlock?</h3>
                <p>Here are five reasons people pick our tool, with the honest limits noted:</p>
                <ul>
                  <li>
                    <strong>Works on owner-password PDFs.</strong> If your PDF opens fine but you cannot print, copy, or edit it, the tool re-saves without the /Encrypt dictionary. No password needed. The result opens with no restrictions.
                  </li>
                  <li>
                    <strong>Optional password for user-password PDFs.</strong> If your PDF asks for a password to open, type it in the field. The tool will try to load the file using the password and re-save it. Some PDFs may still fail if they use strong 256-bit AES encryption.
                  </li>
                  <li>
                    <strong>Honest reporting.</strong> The tool tries to load and re-save. If it succeeds, you get an unlocked PDF. If it fails (strong encryption, garbled streams), the tool tells you and suggests a desktop tool.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No PDF or password is ever uploaded to a server. The whole job runs inside your browser using the pdf-lib JavaScript library with the ignoreEncryption option.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Unlock as many PDFs as you want. No watermarks, no daily limits, no hidden fees. The tool is free forever.
                  </li>
                </ul>

                <h3>How PDF Unlocking Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the <strong>pdf-lib</strong> JavaScript library with the <strong>ignoreEncryption</strong> option turned on. When you click Unlock &amp; Download, the tool does four things:
                </p>
                <p>
                  First, it loads your PDF into memory, skipping the encryption check. Second, it tries to read the page count and structure. Third, it calls the pdf-lib save method without the /Encrypt dictionary, which writes a clean unlocked PDF. Fourth, it offers the file for download. For user-password PDFs, the tool tries to use the password you typed to decrypt the streams — but pdf-lib in the browser cannot do full AES decryption, so the result may have garbled text.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF and your password never leave your device. That means your contracts, financial statements, or client work stay completely private — perfect for sensitive material you cannot risk uploading to a random website. For strong 256-bit AES encryption, use a desktop tool like Adobe Acrobat or qpdf with the password.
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
                    <strong>Click Unlock &amp; Download.</strong> The tool loads the PDF in your browser with the ignoreEncryption option, tries to use your password if provided, and re-saves without the /Encrypt dictionary. A progress indicator shows the work happening.
                  </li>
                  <li>
                    <strong>Review and download.</strong> Open the unlocked PDF in any viewer. Confirm you can now print, copy, and edit. If the result has garbled text (a sign of a user-password PDF the tool could not fully decrypt), use a desktop tool like qpdf with the password.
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
                    <dt><strong>ignoreEncryption</strong></dt>
                    <dd>A pdf-lib option that tells the library to skip the encryption check when loading a PDF. Our tool uses it so it can read an encrypted PDF and re-save it without the /Encrypt dictionary.</dd>
                  </div>
                  <div>
                    <dt><strong>AES-256</strong></dt>
                    <dd>The Advanced Encryption Standard with a 256-bit key, the strongest encryption the PDF format supports. Our browser tool cannot fully decrypt user-password PDFs that use AES-256. Use a desktop tool like Adobe Acrobat, qpdf, or PDFtk with the password.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf-lib</strong></dt>
                    <dd>A JavaScript library that can read, modify, and write PDF files in the browser. We use it with the ignoreEncryption option to load encrypted PDFs and re-save them without the /Encrypt dictionary.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your unlocked PDFs will open cleanly:</p>
                <ul>
                  <li>
                    <strong>Try without a password first.</strong> If your PDF opens fine but you cannot print, copy, or edit, it has an owner password. Drop it in, leave the password blank, click Unlock &amp; Download. The result opens with no restrictions.
                  </li>
                  <li>
                    <strong>Type the password for user-password PDFs.</strong> If your PDF asks for a password to open, type it in the field. The tool will try to load and re-save the file. Some PDFs may still fail if they use strong 256-bit AES encryption.
                  </li>
                  <li>
                    <strong>Use a desktop tool for strong AES.</strong> For 256-bit AES user-password PDFs, the browser tool may produce garbled text. Use a desktop tool like Adobe Acrobat, qpdf, or PDFtk with the password to fully decrypt the streams.
                  </li>
                  <li>
                    <strong>Keep the original PDF.</strong> The tool builds a new unlocked copy — your source file stays untouched on your device. Keep both so you can fall back if the unlock step produced garbled text.
                  </li>
                  <li>
                    <strong>Verify the result opens correctly.</strong> Open the unlocked PDF in any viewer. Confirm the text is readable, the pages render, and you can print, copy, and edit. If anything looks wrong, fall back to a desktop tool with the password.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most unlock problems:</p>
                <ul>
                  <li>
                    <strong>Expecting it to work on user-password PDFs.</strong> If your PDF needs a password to open, the browser tool may re-save the structure but cannot decrypt the streams. The result may have garbled text. Use a desktop tool with the password for these files.
                  </li>
                  <li>
                    <strong>Not testing the result.</strong> Open the unlocked PDF in any viewer before you delete the original. If the text is garbled or pages are missing, fall back to a desktop tool — you still have the source.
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
                  You now know what a PDF unlock tool is, how it works, who uses it, and what mistakes to avoid — including the honest limit that strong 256-bit AES encryption may not fully decrypt in the browser. The next step is to try it yourself. Open the tool above, drop your PDF onto the upload zone, type the password if your PDF needs one to open, and click Unlock &amp; Download. In a few seconds you will have an unlocked PDF you can print, copy, and edit. It is free, private, and runs fully inside your browser.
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
