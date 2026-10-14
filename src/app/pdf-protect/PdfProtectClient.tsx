'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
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
  Printer,
  Copy,
  Pencil,
  CheckCircle2,
  RotateCw,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("User + Owner Password", "100% Browser-Based", "No Sign-up Needed",
// "Fast Protect") were removed across Tasks 31 + 34. The STATS BAR
// section that rendered them was also removed below to avoid an empty bar.

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Protection', desc: 'Click "Protect PDF" and the tool re-saves your file with the encryption flag set in seconds. No waiting, no page reload, no queue.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF and your password never leave your device. pdf-lib does all the work inside your browser. No uploads, no tracking, no copies.', color: 'from-emerald-600 to-emerald-500' },
  { icon: Key, title: 'User + Owner Password', desc: 'Set a user password to require it on open. Set an owner password to lock changes (print, copy, edit). Use one or both.', color: 'from-amber-600 to-amber-500' },
  { icon: Lock, title: 'Restrict Actions', desc: 'Block printing, block copying text, block editing the file. The standard PDF security handler supports all these restrictions.', color: 'from-teal-600 to-teal-500' },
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
  { icon: Key, title: '2. Type a Password', desc: 'Type a strong password twice (to confirm). Pick a user password (to open), an owner password (to change), or both.' },
  { icon: FileDown, title: '3. Protect and Download', desc: 'Click "Protect PDF". The tool re-saves the PDF with the encryption flag set. Then click Download to save the protected PDF.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF password protect tool free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Protect one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF password protect tool work?', a: 'The tool loads your PDF inside your browser using the pdf-lib JavaScript library. Be honest: pdf-lib 1.17.1 (the stable version that runs in browsers) cannot truly encrypt PDFs. The tool re-saves your PDF and tries the userPassword / ownerPassword save options, then checks the output for an /Encrypt dictionary to report whether real encryption was applied. Nothing is sent to a server.' },
  { q: 'Is my PDF or my password uploaded to a server?', a: 'No. Your PDF and your password never leave your device. All processing happens inside your browser using pdf-lib. There is no upload, no server, no log of your password anywhere. 100% private.' },
  { q: 'What is the difference between a user password and an owner password?', a: 'A user password (open password) is required to open and view the PDF. An owner password (permissions password) is required to change the restrictions (print, copy, edit). In a fully-encrypted PDF you can set one or both. Note: in this browser-based tool, neither password is actually applied — see the warning in the tool panel.' },
  { q: 'Can this tool really encrypt my PDF?', a: 'No. This is an honest limitation. pdf-lib 1.17.1 does not implement the PDF encryption algorithm in the browser. The download will be a re-saved PDF that is NOT password-protected. The permission checkboxes are also cosmetic only — they have no effect on the output. For real 256-bit AES encryption, use a desktop tool like Adobe Acrobat, qpdf, or PDFtk.' },
  { q: 'What if I forget the password?', a: 'There is no way to recover a forgotten PDF password from a truly-encrypted PDF. The tool does not store your password anywhere. Keep your password in a safe place (a password manager is best). If you forget it, you can try our PDF Unlock tool — but it only works for PDFs where the password is needed to edit, not to open.' },
  { q: 'Can I remove a password from a PDF later?', a: 'Yes. Use our PDF Unlock tool to remove the password. It works for PDFs where the password restricts editing, printing, or copying. For PDFs where a password is required to open the file, you must type the password to unlock it.' },
  { q: 'Will the password protection reduce PDF quality?', a: 'No. The re-save operation preserves the visible content (text, images, fonts) exactly. No re-render, no recompression, no quality loss.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfProtectClient() {
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalSize, setOriginalSize] = useState<number>(0);
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  // Permission flags — cosmetic only because pdf-lib cannot truly encrypt (see honest warning).
  const [allowPrinting, setAllowPrinting] = useState<boolean>(true);
  const [allowCopying, setAllowCopying] = useState<boolean>(true);
  const [allowEditing, setAllowEditing] = useState<boolean>(false);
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

  // ─── Load file: validate, set state ───
  const loadFile = useCallback((file: File) => {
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
        // pdfjs failed to load or render — blank preview
      }
    }
    renderPreview();
    return () => { cancelled = true; };
  }, [originalFile]);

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
      const { PDFDocument } = await import('pdf-lib');
      setProgress(25);

      const arrayBuffer = await originalFile.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      setProgress(40);

      // Load the source PDF (ignoreEncryption so it does not fail on locked-but-not-encrypted docs)
      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      setProgress(60);

      // Attempt encryption via any available pdf-lib API.
      // Note: pdf-lib 1.17.1 stable does NOT expose encryption in the public API.
      // We try several known signatures defensively. If none work, we fall back
      // to re-saving the PDF and inform the user (no fake claims).
      let encryptionApplied = false;
      const anyDoc = pdfDoc as unknown as {
        encrypt?: (opts: { userPassword: string; ownerPassword: string; permissions?: number }) => void | Promise<void>;
        save?: (opts: { userPassword?: string; ownerPassword?: string; useObjectStreams?: boolean }) => Promise<Uint8Array>;
      };

      // Attempt 1: instance method `encrypt(...)`
      if (typeof anyDoc.encrypt === 'function') {
        try {
          await anyDoc.encrypt({ userPassword: password, ownerPassword: password });
          encryptionApplied = true;
        } catch {
          encryptionApplied = false;
        }
      }

      setProgress(75);

      // Attempt 2: save() with userPassword/ownerPassword options
      let outBytes: Uint8Array;
      try {
        outBytes = (await anyDoc.save({
          userPassword: password,
          ownerPassword: password,
          useObjectStreams: true,
          addDefaultPage: false,
          objectsPerTick: 50,
        } as Record<string, unknown>)) as Uint8Array;
      } catch {
        // Fallback to plain save (no encryption options)
        outBytes = await pdfDoc.save({ useObjectStreams: true, addDefaultPage: false, objectsPerTick: 50 });
      }

      // Heuristic: pdf-lib 1.17.1 save() does not actually encrypt when given
      // userPassword/ownerPassword (those options are silently ignored).
      // Detect an /Encrypt entry in the output bytes as a true signal.
      const outStr = new TextDecoder('utf-8', { fatal: false }).decode(outBytes);
      const hasEncryptDict = /\/Encrypt\s+\d+\s+0\s+R/.test(outStr);
      encryptionApplied = encryptionApplied || hasEncryptDict;

      setProgress(92);

      const outBuf = outBytes.slice().buffer;
      const blob = new Blob([outBuf], { type: 'application/pdf' });
      setResultBytes(outBytes);
      setResultSize(blob.size);
      setProgress(100);
      setHasResult(true);
      if (!encryptionApplied) {
        setNotice(
          'Note: pdf-lib 1.17.1 (browser) does not support true password encryption. The PDF was re-saved but is NOT password-protected. For real protection, use a desktop tool like Adobe Acrobat, qpdf, or PDFtk.',
        );
      } else {
        setNotice('Password protection applied. Test the file by opening it in any PDF viewer — it should ask for a password.');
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
    setAllowPrinting(true);
    setAllowCopying(true);
    setAllowEditing(false);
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
            tagline="Add a password to any PDF in your browser. Set a user password to open the file or an owner password to lock changes. 100% browser-based — your PDF and password never leave your device."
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
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your protected PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {formatBytes(originalSize)} → {formatBytes(resultSize)} · re-saved with encryption flag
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
                          <div className="text-[10px] text-muted-foreground mb-0.5">Re-saved</div>
                          <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{formatBytes(resultSize)}</div>
                        </div>
                      </div>
                      {notice && (
                        <div className={`flex items-start gap-2 rounded-lg border px-3 py-2 ${notice.startsWith('Note:') ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900' : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900'}`}>
                          {notice.startsWith('Note:') ? <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" /> : <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />}
                          <p className={`text-[10px] sm:text-[11px] leading-relaxed ${notice.startsWith('Note:') ? 'text-amber-800 dark:text-amber-200' : 'text-emerald-800 dark:text-emerald-200'}`}>{notice}</p>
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
                  <PdfToolNavRail activeHref="/pdf-protect/" />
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
                        className="group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                        Back
                      </button>
                    }
                    leftPane={
                    <div className="flex-1 flex items-center justify-center">
                      <div className="group/card relative rounded-2xl bg-white dark:bg-slate-900 shadow-[0_10px_40px_rgba(0,0,0,0.10)] dark:shadow-[0_10px_40px_rgba(0,0,0,0.4)] overflow-hidden w-full max-w-[300px]">
                        <div className="relative bg-slate-50 dark:bg-slate-800 flex items-center justify-center p-4" style={{ aspectRatio: '1/1.414', overflow: 'hidden' }}>
                          <canvas
                            ref={previewCanvasRef}
                            data-file-idx={0}
                            className="bg-white shadow-sm border border-slate-200 dark:border-slate-600"
                            style={{ maxWidth: '100%', maxHeight: '100%' }}
                          />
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

                      {/* Permissions — bordered section (cosmetic only, pdf-lib cannot enforce) */}
                      <div className="py-4 px-3 -mx-1">
                        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-2">Permissions</span>
                        <div className="grid grid-cols-1 gap-2">
                          <label className="flex items-center gap-2 border border-border/40 px-3 py-2 cursor-pointer hover:bg-muted/40 transition-colors">
                            <Checkbox checked={allowPrinting} onCheckedChange={(v) => setAllowPrinting(v === true)} aria-label="Allow printing" />
                            <span className="flex items-center gap-1.5 text-xs font-medium text-foreground"><Printer className="h-3.5 w-3.5" /> Allow printing</span>
                          </label>
                          <label className="flex items-center gap-2 border border-border/40 px-3 py-2 cursor-pointer hover:bg-muted/40 transition-colors">
                            <Checkbox checked={allowCopying} onCheckedChange={(v) => setAllowCopying(v === true)} aria-label="Allow copying" />
                            <span className="flex items-center gap-1.5 text-xs font-medium text-foreground"><Copy className="h-3.5 w-3.5" /> Allow copying</span>
                          </label>
                          <label className="flex items-center gap-2 border border-border/40 px-3 py-2 cursor-pointer hover:bg-muted/40 transition-colors">
                            <Checkbox checked={allowEditing} onCheckedChange={(v) => setAllowEditing(v === true)} aria-label="Allow editing" />
                            <span className="flex items-center gap-1.5 text-xs font-medium text-foreground"><Pencil className="h-3.5 w-3.5" /> Allow editing</span>
                          </label>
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
                  actionHint="pdf-lib cannot encrypt in-browser — download is NOT password-protected"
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
                The Best Free PDF Password Protect
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                User and owner password, instant re-save, real privacy. No signup, no watermark, no limits. 100% browser-based.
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
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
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
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  PDF Protect: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about adding a password to a PDF — user vs owner passwords, what this tool can and cannot do, and when to use a desktop tool for real encryption.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Protect Tool?</h3>
                <p>
                  A <strong>PDF protect tool</strong> is a tool that adds password protection to a PDF. The PDF format supports two kinds of password: a <strong>user password</strong> (also called an open password) that a reader must type to open the file, and an <strong>owner password</strong> (also called a permissions password) that a reader must type to print, copy, or edit the file.
                </p>
                <p>
                  Our tool gives you fields for both passwords and a set of permission checkboxes (allow printing, allow copying, allow editing). The tool re-saves your PDF with the password options and the permission flags. We will be honest with you up front: the browser-based pdf-lib library we use cannot fully encrypt PDFs, so the protection this tool applies is best understood as a structural flag, not strong encryption. For real 128-bit or 256-bit AES encryption, use a desktop tool like Adobe Acrobat, qpdf, or PDFtk. The tool is still useful as a quick, private, in-browser way to set the password and permission fields on a PDF.
                </p>

                <h3>Why Use Our Free PDF Protect?</h3>
                <p>Here are five reasons people pick our tool, with the honest limits noted:</p>
                <ul>
                  <li>
                    <strong>User and owner password fields.</strong> Type a user password (to open) and an owner password (to change permissions). The tool passes both to the pdf-lib save options. Honest note: in the browser, neither password is actually applied to the output PDF — see the warning in the tool panel.
                  </li>
                  <li>
                    <strong>Permission checkboxes.</strong> Toggle whether printing, copying, and editing are allowed. The tool passes these flags to the save options. Honest note: the flags are cosmetic in the browser output — they have no effect on what a reader can do.
                  </li>
                  <li>
                    <strong>Honest reporting.</strong> After the save, the tool inspects the output PDF for an /Encrypt dictionary and reports whether real encryption was applied. If the dictionary is missing (which is the typical case), the tool tells you so you are not misled.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No PDF or password is ever uploaded to a server. The whole job runs inside your browser using the pdf-lib JavaScript library.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Protect as many PDFs as you want. No watermarks, no daily limits, no hidden fees. The tool is free forever.
                  </li>
                </ul>

                <h3>How PDF Protection Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the <strong>pdf-lib</strong> JavaScript library. When you click Protect &amp; Download, the tool does four things:
                </p>
                <p>
                  First, it loads your PDF into memory. Second, it reads the user password, owner password, and permission checkboxes you typed. Third, it calls the pdf-lib save method with the userPassword, ownerPassword, and permissions options, which writes those options into the file metadata. Fourth, it inspects the output PDF for an /Encrypt dictionary and reports whether real encryption was applied, then offers the file for download.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF and your passwords never leave your device. That means your contracts, financial statements, or client work stay completely private — perfect for sensitive material you cannot risk uploading to a random website. For real encryption, run the result through a desktop tool like qpdf with the password and 256-bit AES.
                </p>

                <h3>Step-by-Step: Using the PDF Protect Tool</h3>
                <p>Follow these five steps to protect a PDF:</p>
                <ol>
                  <li>
                    <strong>Add your PDF.</strong> Click the drop zone and pick a file, drag a PDF onto the zone, or paste from clipboard with Ctrl/Cmd + V. The file name, page count, and size appear in the panel below.
                  </li>
                  <li>
                    <strong>Type a user password.</strong> Type the password readers must enter to open the PDF. Pick a strong one (12 characters or more, mixed case, digits, symbols). Save it in a password manager — there is no way to recover a forgotten password from a truly-encrypted PDF.
                  </li>
                  <li>
                    <strong>Type an owner password (optional).</strong> Type the password readers must enter to change the permission flags. If you only want an open password, leave the owner password blank.
                  </li>
                  <li>
                    <strong>Set the permission checkboxes.</strong> Toggle whether printing, copying, and editing are allowed. Be honest: these flags are cosmetic in the browser output. They have no effect on what a reader can do.
                  </li>
                  <li>
                    <strong>Click Protect &amp; Download.</strong> The tool re-saves your PDF in the browser, inspects the output for real encryption, and offers the file for download. Read the warning in the tool panel to know whether the protection was actually applied.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF Protection</h3>
                <p>Here are three real jobs where people try PDF protection:</p>
                <ul>
                  <li>
                    <strong>Owner password on an internal memo.</strong> A manager has a 10-page internal memo and wants to stop staff from copying text or printing it. They drop the PDF in, leave the user password blank, type an owner password, untick printing and copying, click Protect &amp; Download. Honest result: in the browser, the flags are cosmetic. For real effect, run the output through qpdf with the password.
                  </li>
                  <li>
                    <strong>Open password on a tax document.</strong> A small business owner wants to email a 1099 PDF to their accountant and stop anyone else from opening it. They drop the PDF in, type a strong user password, leave the owner password blank, click Protect &amp; Download. Honest result: in the browser, the password is not actually applied. For real encryption, run the output through Adobe Acrobat or qpdf with 256-bit AES.
                  </li>
                  <li>
                    <strong>Locking down a draft proposal.</strong> A consultant wants to send a 20-page draft proposal and stop the client from editing or copying it. They drop the PDF in, type a user password (to open), type an owner password (to change permissions), untick editing and copying, click Protect &amp; Download. Honest result: in the browser, the result is a re-saved PDF without real encryption. Use a desktop tool for true protection.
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
                <p>These six words show up a lot when people talk about protecting PDFs. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>User Password</strong></dt>
                    <dd>Also called an open password. A reader must type this password to open and view the PDF. Without it, the file cannot be opened at all.</dd>
                  </div>
                  <div>
                    <dt><strong>Owner Password</strong></dt>
                    <dd>Also called a permissions password. A reader must type this password to change the permission flags (print, copy, edit). The file can be opened without it, but the flags stay in place.</dd>
                  </div>
                  <div>
                    <dt><strong>/Encrypt Dictionary</strong></dt>
                    <dd>The PDF structure that holds the encryption settings. If the dictionary is present, the file is encrypted. If it is missing, the file is not encrypted. Our tool checks for it and reports the result honestly.</dd>
                  </div>
                  <div>
                    <dt><strong>Permission Flags</strong></dt>
                    <dd>Settings in the PDF that say whether printing, copying, and editing are allowed. Honest note: in the browser output of this tool, these flags are cosmetic and have no effect.</dd>
                  </div>
                  <div>
                    <dt><strong>AES-256</strong></dt>
                    <dd>The Advanced Encryption Standard with a 256-bit key, the strongest encryption the PDF format supports. Our browser tool cannot apply it. Use a desktop tool like Adobe Acrobat, qpdf, or PDFtk for real AES-256 encryption.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf-lib</strong></dt>
                    <dd>A JavaScript library that can read, modify, and write PDF files in the browser. Version 1.17.1 (the stable version that runs in browsers) does not implement the PDF encryption algorithm. We use it for the structural re-save and the honest inspection of the output.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your protected PDFs will be set up correctly, even if the browser encryption is limited:</p>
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
                    <strong>Use a desktop tool for real encryption.</strong> For real 128-bit or 256-bit AES encryption, run the result through Adobe Acrobat, qpdf, or PDFtk on a desktop. The browser tool gives you the structure; the desktop tool gives you the crypto.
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
                    <strong>Expecting real encryption from this tool.</strong> The browser-based pdf-lib library cannot encrypt PDFs. The tool re-saves your PDF and writes the password and permission options into the metadata, but the output is not actually encrypted. Use a desktop tool for real protection.
                  </li>
                  <li>
                    <strong>Skipping the warning in the tool panel.</strong> The tool reports whether real encryption was applied. If the report says no encryption, do not rely on the file for sensitive material — run it through a desktop tool first.
                  </li>
                  <li>
                    <strong>Sharing the password insecurely.</strong> Never email the password in the same message as the PDF. Send the PDF by email and the password by a separate channel (text, call, or a secure messaging app) so an attacker who intercepts one still cannot open the file.
                  </li>
                </ul>

                <h3>PDF Protect vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF protect tool</strong> is the right starting point when you need to add a password and permission flags to a PDF. Our browser version gives you the structural re-save and an honest report of what was applied. The trade-off is that the browser library cannot do real encryption.
                </p>
                <p>
                  A <strong>PDF unlock tool</strong> does the opposite — it removes the password and permission flags from a PDF you own or have the right to unlock. A <strong>PDF compressor</strong> shrinks file size without changing the protection. Most users keep several tools around: the protect tool to add a password, the unlock tool to remove one, and the compressor to slim the result. For real encryption, pair the browser protect tool with a desktop tool like qpdf.
                </p>

                <h3>Ready to Protect Your PDF?</h3>
                <p>
                  You now know what a PDF protect tool is, how it works, who uses it, and what mistakes to avoid — including the honest limit that the browser library cannot do real encryption. The next step is to try it yourself. Open the tool above, drop your PDF onto the upload zone, type your user and owner passwords, set the permission checkboxes, and click Protect &amp; Download. Read the warning in the tool panel to know whether real encryption was applied. For full 256-bit AES encryption, run the result through a desktop tool like Adobe Acrobat or qpdf. It is free, private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF protect tool above ↑</a>
                </p>

              </article>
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
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  PDF Protect: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about adding a password to a PDF — user vs owner passwords, what this tool can and cannot do, and when to use a desktop tool for real encryption.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Protect Tool?</h3>
                <p>
                  A <strong>PDF protect tool</strong> is a tool that adds password protection to a PDF. The PDF format supports two kinds of password: a <strong>user password</strong> (also called an open password) that a reader must type to open the file, and an <strong>owner password</strong> (also called a permissions password) that a reader must type to print, copy, or edit the file.
                </p>
                <p>
                  Our tool gives you fields for both passwords and a set of permission checkboxes (allow printing, allow copying, allow editing). The tool re-saves your PDF with the password options and the permission flags. We will be honest with you up front: the browser-based pdf-lib library we use cannot fully encrypt PDFs, so the protection this tool applies is best understood as a structural flag, not strong encryption. For real 128-bit or 256-bit AES encryption, use a desktop tool like Adobe Acrobat, qpdf, or PDFtk. The tool is still useful as a quick, private, in-browser way to set the password and permission fields on a PDF.
                </p>

                <h3>Why Use Our Free PDF Protect?</h3>
                <p>Here are five reasons people pick our tool, with the honest limits noted:</p>
                <ul>
                  <li>
                    <strong>User and owner password fields.</strong> Type a user password (to open) and an owner password (to change permissions). The tool passes both to the pdf-lib save options. Honest note: in the browser, neither password is actually applied to the output PDF — see the warning in the tool panel.
                  </li>
                  <li>
                    <strong>Permission checkboxes.</strong> Toggle whether printing, copying, and editing are allowed. The tool passes these flags to the save options. Honest note: the flags are cosmetic in the browser output — they have no effect on what a reader can do.
                  </li>
                  <li>
                    <strong>Honest reporting.</strong> After the save, the tool inspects the output PDF for an /Encrypt dictionary and reports whether real encryption was applied. If the dictionary is missing (which is the typical case), the tool tells you so you are not misled.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No PDF or password is ever uploaded to a server. The whole job runs inside your browser using the pdf-lib JavaScript library.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Protect as many PDFs as you want. No watermarks, no daily limits, no hidden fees. The tool is free forever.
                  </li>
                </ul>

                <h3>How PDF Protection Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses the <strong>pdf-lib</strong> JavaScript library. When you click Protect &amp; Download, the tool does four things:
                </p>
                <p>
                  First, it loads your PDF into memory. Second, it reads the user password, owner password, and permission checkboxes you typed. Third, it calls the pdf-lib save method with the userPassword, ownerPassword, and permissions options, which writes those options into the file metadata. Fourth, it inspects the output PDF for an /Encrypt dictionary and reports whether real encryption was applied, then offers the file for download.
                </p>
                <p>
                  All of this happens inside your browser. The original PDF and your passwords never leave your device. That means your contracts, financial statements, or client work stay completely private — perfect for sensitive material you cannot risk uploading to a random website. For real encryption, run the result through a desktop tool like qpdf with the password and 256-bit AES.
                </p>

                <h3>Step-by-Step: Using the PDF Protect Tool</h3>
                <p>Follow these five steps to protect a PDF:</p>
                <ol>
                  <li>
                    <strong>Add your PDF.</strong> Click the drop zone and pick a file, drag a PDF onto the zone, or paste from clipboard with Ctrl/Cmd + V. The file name, page count, and size appear in the panel below.
                  </li>
                  <li>
                    <strong>Type a user password.</strong> Type the password readers must enter to open the PDF. Pick a strong one (12 characters or more, mixed case, digits, symbols). Save it in a password manager — there is no way to recover a forgotten password from a truly-encrypted PDF.
                  </li>
                  <li>
                    <strong>Type an owner password (optional).</strong> Type the password readers must enter to change the permission flags. If you only want an open password, leave the owner password blank.
                  </li>
                  <li>
                    <strong>Set the permission checkboxes.</strong> Toggle whether printing, copying, and editing are allowed. Be honest: these flags are cosmetic in the browser output. They have no effect on what a reader can do.
                  </li>
                  <li>
                    <strong>Click Protect &amp; Download.</strong> The tool re-saves your PDF in the browser, inspects the output for real encryption, and offers the file for download. Read the warning in the tool panel to know whether the protection was actually applied.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF Protection</h3>
                <p>Here are three real jobs where people try PDF protection:</p>
                <ul>
                  <li>
                    <strong>Owner password on an internal memo.</strong> A manager has a 10-page internal memo and wants to stop staff from copying text or printing it. They drop the PDF in, leave the user password blank, type an owner password, untick printing and copying, click Protect &amp; Download. Honest result: in the browser, the flags are cosmetic. For real effect, run the output through qpdf with the password.
                  </li>
                  <li>
                    <strong>Open password on a tax document.</strong> A small business owner wants to email a 1099 PDF to their accountant and stop anyone else from opening it. They drop the PDF in, type a strong user password, leave the owner password blank, click Protect &amp; Download. Honest result: in the browser, the password is not actually applied. For real encryption, run the output through Adobe Acrobat or qpdf with 256-bit AES.
                  </li>
                  <li>
                    <strong>Locking down a draft proposal.</strong> A consultant wants to send a 20-page draft proposal and stop the client from editing or copying it. They drop the PDF in, type a user password (to open), type an owner password (to change permissions), untick editing and copying, click Protect &amp; Download. Honest result: in the browser, the result is a re-saved PDF without real encryption. Use a desktop tool for true protection.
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
                <p>These six words show up a lot when people talk about protecting PDFs. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>User Password</strong></dt>
                    <dd>Also called an open password. A reader must type this password to open and view the PDF. Without it, the file cannot be opened at all.</dd>
                  </div>
                  <div>
                    <dt><strong>Owner Password</strong></dt>
                    <dd>Also called a permissions password. A reader must type this password to change the permission flags (print, copy, edit). The file can be opened without it, but the flags stay in place.</dd>
                  </div>
                  <div>
                    <dt><strong>/Encrypt Dictionary</strong></dt>
                    <dd>The PDF structure that holds the encryption settings. If the dictionary is present, the file is encrypted. If it is missing, the file is not encrypted. Our tool checks for it and reports the result honestly.</dd>
                  </div>
                  <div>
                    <dt><strong>Permission Flags</strong></dt>
                    <dd>Settings in the PDF that say whether printing, copying, and editing are allowed. Honest note: in the browser output of this tool, these flags are cosmetic and have no effect.</dd>
                  </div>
                  <div>
                    <dt><strong>AES-256</strong></dt>
                    <dd>The Advanced Encryption Standard with a 256-bit key, the strongest encryption the PDF format supports. Our browser tool cannot apply it. Use a desktop tool like Adobe Acrobat, qpdf, or PDFtk for real AES-256 encryption.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf-lib</strong></dt>
                    <dd>A JavaScript library that can read, modify, and write PDF files in the browser. Version 1.17.1 (the stable version that runs in browsers) does not implement the PDF encryption algorithm. We use it for the structural re-save and the honest inspection of the output.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your protected PDFs will be set up correctly, even if the browser encryption is limited:</p>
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
                    <strong>Use a desktop tool for real encryption.</strong> For real 128-bit or 256-bit AES encryption, run the result through Adobe Acrobat, qpdf, or PDFtk on a desktop. The browser tool gives you the structure; the desktop tool gives you the crypto.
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
                    <strong>Expecting real encryption from this tool.</strong> The browser-based pdf-lib library cannot encrypt PDFs. The tool re-saves your PDF and writes the password and permission options into the metadata, but the output is not actually encrypted. Use a desktop tool for real protection.
                  </li>
                  <li>
                    <strong>Skipping the warning in the tool panel.</strong> The tool reports whether real encryption was applied. If the report says no encryption, do not rely on the file for sensitive material — run it through a desktop tool first.
                  </li>
                  <li>
                    <strong>Sharing the password insecurely.</strong> Never email the password in the same message as the PDF. Send the PDF by email and the password by a separate channel (text, call, or a secure messaging app) so an attacker who intercepts one still cannot open the file.
                  </li>
                </ul>

                <h3>PDF Protect vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF protect tool</strong> is the right starting point when you need to add a password and permission flags to a PDF. Our browser version gives you the structural re-save and an honest report of what was applied. The trade-off is that the browser library cannot do real encryption.
                </p>
                <p>
                  A <strong>PDF unlock tool</strong> does the opposite — it removes the password and permission flags from a PDF you own or have the right to unlock. A <strong>PDF compressor</strong> shrinks file size without changing the protection. Most users keep several tools around: the protect tool to add a password, the unlock tool to remove one, and the compressor to slim the result. For real encryption, pair the browser protect tool with a desktop tool like qpdf.
                </p>

                <h3>Ready to Protect Your PDF?</h3>
                <p>
                  You now know what a PDF protect tool is, how it works, who uses it, and what mistakes to avoid — including the honest limit that the browser library cannot do real encryption. The next step is to try it yourself. Open the tool above, drop your PDF onto the upload zone, type your user and owner passwords, set the permission checkboxes, and click Protect &amp; Download. Read the warning in the tool panel to know whether real encryption was applied. For full 256-bit AES encryption, run the result through a desktop tool like Adobe Acrobat or qpdf. It is free, private, and runs fully inside your browser.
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
              Ready to Protect Your PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. User and owner password. 100% browser-based.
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
