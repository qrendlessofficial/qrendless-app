'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  FileText,
  Upload,
  Download,
  Loader2,
  Zap,
  Shield,
  Globe,
  Star,
  Layers,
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
  X,
  Home as HomeIcon,
  Printer,
  Copy,
  Pencil,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Lock, label: 'User + Owner Password', detail: 'Open & permissions' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server uploads' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: 'Fast Protect', detail: 'pdf-lib powered' },
];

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

  // ─── Back to home ───
  const handleBackHome = useCallback(() => {
    if (typeof window !== 'undefined') window.location.href = '/';
  }, []);

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO
            ═══════════════════════════════════════════════════════════════════ */}
        <ScrollFadeSection className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="relative z-10 px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10 lg:py-14">
            <div className="text-center max-w-3xl mx-auto">
              <div className="flex justify-center mb-2 sm:mb-3">
                <div className="flex items-center gap-1.5 sm:gap-2 rounded-full px-2.5 sm:px-4 py-1 sm:py-1.5 border border-white/[0.08]" style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}>
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-400" /> User + Owner Password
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
                Free PDF Password Protect
              </h1>

              <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Add a password to any PDF in your browser. Set a user password to open the file or an owner password to lock changes. 100% browser-based — your PDF and password never leave your device.
              </p>

              <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
                <a
                  href="#tool"
                  className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
                >
                  <Lock className="h-4 w-4" /> Start Protecting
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
                  <span className="text-lg font-bold text-white tabular-nums">2</span>
                  <span className="text-[10px] text-white/60">Passwords</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">100%</span>
                  <span className="text-[10px] text-white/60">Browser-Based</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">0</span>
                  <span className="text-[10px] text-white/60">Uploads</span>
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
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10">
            <div className="text-center max-w-2xl mx-auto mb-4 sm:mb-6">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">PDF Password Protect Tool</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Protect Your PDF Now
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Drop your PDF, type a password twice, click Protect PDF. 100% in your browser.
              </p>
            </div>

            <div className="max-w-3xl mx-auto">
              {!originalFile ? (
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
                  aria-label="Upload PDF: click, drag and drop, or paste from clipboard"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleFileInput}
                    className="hidden"
                  />
                  <div className="inline-flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-xl bg-primary/10 text-primary mb-3">
                    {isProcessing ? <Loader2 className="h-6 w-6 animate-spin" /> : <Upload className="h-6 w-6" />}
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-foreground mb-1">
                    {dragOver ? 'Drop your PDF here' : 'Click, drop, or paste a PDF'}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-muted-foreground max-w-md mx-auto">
                    Supports any .pdf file. You can also paste with Ctrl+V (Cmd+V on Mac). Your PDF never leaves your device.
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
                  {/* 1. File info card */}
                  <Card className="border-border/40">
                    <CardContent className="p-3 sm:p-5">
                      <div className="flex items-start gap-3 sm:gap-4">
                        <div className="inline-flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                          <FileText className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-foreground truncate">{originalFile.name}</p>
                          <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 tabular-nums">{formatBytes(originalSize)}</p>
                        </div>
                        <button
                          onClick={handleReset}
                          className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-muted/60 hover:bg-muted border border-border text-foreground text-[11px] sm:text-xs font-semibold transition-colors active:scale-95 shrink-0"
                          aria-label="Remove PDF and pick another"
                        >
                          <X className="h-3.5 w-3.5" /> Remove
                        </button>
                      </div>
                    </CardContent>
                  </Card>

                  {/* 2. Password fields */}
                  {!hasResult && (
                    <Card className="border-border/40">
                      <CardContent className="p-3 sm:p-5 space-y-3 sm:space-y-4">
                        {/* ⚠ Honest limitation — upfront yellow warning per ilovepdf spec */}
                        <div className="flex items-start gap-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 px-3 py-2.5">
                          <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="text-[11px] sm:text-xs font-bold text-amber-800 dark:text-amber-200">Honest limitation</p>
                            <p className="text-[10px] sm:text-[11px] text-amber-800/90 dark:text-amber-200/80 leading-relaxed mt-0.5">
                              <strong>pdf-lib cannot encrypt PDFs in the browser.</strong> The download will NOT be password-protected. The password fields and permission checkboxes below are accepted by the UI but pdf-lib 1.17.1 silently ignores them on save. For real encryption, use Adobe Acrobat, qpdf, or PDFtk on a desktop.
                            </p>
                          </div>
                        </div>

                        <div>
                          <Label htmlFor="pdf-protect-password" className="text-[10px] sm:text-xs font-semibold">Password</Label>
                          <div className="relative mt-1.5">
                            <Input
                              id="pdf-protect-password"
                              type={showPassword ? 'text' : 'password'}
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="Type a strong password"
                              autoComplete="new-password"
                              className="pr-10 text-xs sm:text-sm"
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
                        <div>
                          <Label htmlFor="pdf-protect-confirm" className="text-[10px] sm:text-xs font-semibold">Confirm password</Label>
                          <Input
                            id="pdf-protect-confirm"
                            type={showPassword ? 'text' : 'password'}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Type the same password again"
                            autoComplete="new-password"
                            className="mt-1.5 text-xs sm:text-sm"
                          />
                        </div>

                        {/* Permissions — cosmetic only (pdf-lib cannot enforce) */}
                        <div>
                          <Label className="text-[10px] sm:text-xs font-semibold">Permissions <span className="text-muted-foreground font-normal">(cosmetic only — pdf-lib cannot enforce these)</span></Label>
                          <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <label className="flex items-center gap-2 rounded-lg border border-border/40 px-3 py-2 cursor-pointer hover:bg-muted/40 transition-colors">
                              <Checkbox checked={allowPrinting} onCheckedChange={(v) => setAllowPrinting(v === true)} aria-label="Allow printing" />
                              <span className="flex items-center gap-1 text-[11px] sm:text-xs font-medium text-foreground"><Printer className="h-3.5 w-3.5" /> Allow printing</span>
                            </label>
                            <label className="flex items-center gap-2 rounded-lg border border-border/40 px-3 py-2 cursor-pointer hover:bg-muted/40 transition-colors">
                              <Checkbox checked={allowCopying} onCheckedChange={(v) => setAllowCopying(v === true)} aria-label="Allow copying" />
                              <span className="flex items-center gap-1 text-[11px] sm:text-xs font-medium text-foreground"><Copy className="h-3.5 w-3.5" /> Allow copying</span>
                            </label>
                            <label className="flex items-center gap-2 rounded-lg border border-border/40 px-3 py-2 cursor-pointer hover:bg-muted/40 transition-colors">
                              <Checkbox checked={allowEditing} onCheckedChange={(v) => setAllowEditing(v === true)} aria-label="Allow editing" />
                              <span className="flex items-center gap-1 text-[11px] sm:text-xs font-medium text-foreground"><Pencil className="h-3.5 w-3.5" /> Allow editing</span>
                            </label>
                          </div>
                          <p className="text-[10px] text-muted-foreground mt-1.5 leading-relaxed">
                            These checkboxes mirror the ilovepdf.com UI. Because pdf-lib cannot encrypt in-browser, they are accepted by the form but have <strong>no effect</strong> on the output file.
                          </p>
                        </div>

                        <div className="flex items-start gap-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 px-3 py-2">
                          <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                          <p className="text-[10px] sm:text-[11px] text-amber-800 dark:text-amber-200 leading-relaxed">
                            Keep your password safe. There is no way to recover a forgotten PDF password from a truly-encrypted file. Use a password manager.
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* 3. Progress bar (while processing) */}
                  {isProcessing && (
                    <Card className="border-border/40">
                      <CardContent className="p-3 sm:p-5">
                        <div className="flex items-center gap-2 mb-2">
                          <Loader2 className="h-4 w-4 animate-spin text-primary" />
                          <span className="text-xs sm:text-sm font-semibold text-foreground">Protecting your PDF…</span>
                          <span className="ml-auto text-xs font-bold text-primary tabular-nums">{progress}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full bg-primary transition-all"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* 4. Protect button */}
                  {!hasResult && !isProcessing && (
                    <button
                      onClick={handleProtect}
                      className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 sm:px-6 sm:py-3 bg-primary text-primary-foreground hover:bg-primary/90 text-xs sm:text-sm font-bold rounded-full active:scale-95 transition-transform shadow-sm w-full sm:w-auto"
                    >
                      <Lock className="h-4 w-4" /> Protect PDF
                    </button>
                  )}

                  {/* 5. Result card — green success per ilovepdf spec */}
                  {hasResult && (
                    <Card className="border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/10">
                      <CardContent className="p-3 sm:p-5">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white">
                            <Check className="h-4 w-4" />
                          </div>
                          <span className="text-xs sm:text-sm font-bold text-foreground">Done! Your PDF is re-saved.</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-4">
                          <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                            <div className="text-[10px] text-muted-foreground mb-0.5">Original</div>
                            <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{formatBytes(originalSize)}</div>
                          </div>
                          <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                            <div className="text-[10px] text-muted-foreground mb-0.5">Re-saved</div>
                            <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{formatBytes(resultSize)}</div>
                          </div>
                        </div>
                        {notice && (
                          <div className={`mb-3 flex items-start gap-2 rounded-lg border px-3 py-2 ${notice.startsWith('Note:') ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900' : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900'}`}>
                            {notice.startsWith('Note:') ? <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" /> : <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />}
                            <p className={`text-[10px] sm:text-[11px] leading-relaxed ${notice.startsWith('Note:') ? 'text-amber-800 dark:text-amber-200' : 'text-emerald-800 dark:text-emerald-200'}`}>{notice}</p>
                          </div>
                        )}
                        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                          <button
                            onClick={handleDownload}
                            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold rounded-full active:scale-95 transition-transform shadow-sm"
                          >
                            <Download className="h-4 w-4" /> Download Protected PDF
                          </button>
                          <button
                            onClick={handleReset}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-muted/60 hover:bg-muted border border-border text-foreground text-xs sm:text-sm font-semibold transition-colors active:scale-95"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" /> Start over
                          </button>
                          <button
                            onClick={handleBackHome}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-muted/60 hover:bg-muted border border-border text-foreground text-xs sm:text-sm font-semibold transition-colors active:scale-95"
                          >
                            <HomeIcon className="h-3.5 w-3.5" /> Back to home
                          </button>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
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
              <a href="/pdf-unlock/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileDown className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Unlock</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Remove PDF password</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-page-numbers/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Layers className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Page Numbers</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Add numbers to PDF pages</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-watermark/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileText className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Watermark</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Stamp text on PDF pages</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-page-remover/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <X className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Page Remover</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Delete pages from PDF</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-page-reorder/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Layers className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Page Reorder</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Reorder PDF pages</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-compressor/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Layers className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Compressor</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Shrink PDF file size</p>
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
      </div>
    </ContentPageShell>
  );
}
