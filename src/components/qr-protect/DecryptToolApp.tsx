'use client';

/**
 * QREndless — Standalone QR Decrypt Tool
 *
 * Completely separated from the Password Protect tool.
 * Provides drag-and-drop QR image upload + paste for decrypting
 * QREndless-encrypted QR codes.
 *
 * 100% client-side, AES-256-GCM decryption.
 */

import {
  useState,
  useCallback,
  useRef,
  Component,
  type ReactNode,
} from 'react';
import { useDecryptToolStore } from '@/lib/decrypt-tool-store';
import { decrypt, isEncryptedPayload } from '@/lib/qr-crypto';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Unlock,
  Eye,
  EyeOff,
  RefreshCw,
  AlertTriangle,
  Check,
  Copy,
  Upload,
  ImagePlus,
  ShieldCheck,
  RotateCcw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

const ACCEPTED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/bmp'];
const ACCEPTED_EXTENSIONS = '.png,.jpg,.jpeg,.webp,.gif,.bmp';

// ─── QR Decode Helper ──────────────────────────────────────────────────────

async function decodeQRFromFile(file: File): Promise<string | null> {
  const jsQR = (await import('jsqr')).default;
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('Canvas not available'));
        return;
      }
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height);
      resolve(code ? code.data : null);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };
    img.src = url;
  });
}

// ─── Error Boundary ────────────────────────────────────────────────────────

class PageErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="text-center space-y-3">
            <AlertTriangle className="h-8 w-8 text-amber-500 mx-auto" />
            <p className="text-sm text-muted-foreground">Something went wrong. Try refreshing.</p>
            <Button variant="outline" size="sm" onClick={() => this.setState({ hasError: false })}>Retry</Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════════════════════════════════════════

export default function DecryptToolApp() {
  const decryptInput = useDecryptToolStore((s) => s.decryptInput);
  const setDecryptInput = useDecryptToolStore((s) => s.setDecryptInput);
  const decryptPassword = useDecryptToolStore((s) => s.decryptPassword);
  const setDecryptPassword = useDecryptToolStore((s) => s.setDecryptPassword);
  const decryptedText = useDecryptToolStore((s) => s.decryptedText);
  const setDecryptedText = useDecryptToolStore((s) => s.setDecryptedText);
  const isDecrypting = useDecryptToolStore((s) => s.isDecrypting);
  const setIsDecrypting = useDecryptToolStore((s) => s.setIsDecrypting);
  const decryptError = useDecryptToolStore((s) => s.decryptError);
  const setDecryptError = useDecryptToolStore((s) => s.setDecryptError);
  const resetAll = useDecryptToolStore((s) => s.resetAll);

  const [showPassword, setShowPassword] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isDecoding, setIsDecoding] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isValidPayload = isEncryptedPayload(decryptInput.trim());

  // ─── Process uploaded QR file ─────────────────────────────────────────
  const processDecryptFile = useCallback(
    async (file: File) => {
      if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
        toast.error('Unsupported file type. Please upload a PNG, JPG, WebP, GIF, or BMP image.');
        return;
      }
      setIsDecoding(true);
      try {
        const decoded = await decodeQRFromFile(file);
        if (decoded) {
          setDecryptInput(decoded);
          if (isEncryptedPayload(decoded)) {
            toast.success('Encrypted QR detected — enter password to decrypt');
          } else {
            toast.info('QR decoded but it is not a protected QR');
          }
        } else {
          toast.error('No QR code found in the image');
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to read image');
      } finally {
        setIsDecoding(false);
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    },
    [setDecryptInput]
  );

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) await processDecryptFile(file);
    },
    [processDecryptFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file) await processDecryptFile(file);
    },
    [processDecryptFile]
  );

  // ─── Paste from clipboard ────────────────────────────────────────────
  const handlePaste = useCallback(async (e: ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) await processDecryptFile(file);
        return;
      }
    }
  }, [processDecryptFile]);

  // Register paste listener
  useState(() => {
    if (typeof document !== 'undefined') {
      document.addEventListener('paste', handlePaste);
      return () => document.removeEventListener('paste', handlePaste);
    }
  });

  // ─── Decrypt handler ─────────────────────────────────────────────────
  const handleDecrypt = useCallback(async () => {
    const input = decryptInput.trim();
    if (!input) { setDecryptError('Please enter or upload encrypted data'); return; }
    if (!decryptPassword) { setDecryptError('Please enter the decryption password'); return; }
    if (!isEncryptedPayload(input)) { setDecryptError('This is not a QREndless encrypted payload. Format: QRP:v1:...'); return; }
    setIsDecrypting(true);
    setDecryptError(null);
    setDecryptedText(null);
    try {
      const result = await decrypt(input, decryptPassword);
      if (result.success && result.plaintext !== undefined) {
        setDecryptedText(result.plaintext);
        toast.success(`Decrypted in ${result.timeMs}ms`);
      } else {
        setDecryptError(result.error ?? 'Decryption failed');
      }
    } catch (err) {
      setDecryptError(err instanceof Error ? err.message : 'Decryption failed');
    } finally {
      setIsDecrypting(false);
    }
  }, [decryptInput, decryptPassword, setIsDecrypting, setDecryptError, setDecryptedText]);

  const handleCopyDecrypted = useCallback(async () => {
    if (!decryptedText) return;
    try {
      await navigator.clipboard.writeText(decryptedText);
      toast.success('Decrypted content copied');
    } catch (error) {
      console.warn('[DecryptToolApp] copy failed:', error);
      toast.error('Failed to copy');
    }
  }, [decryptedText]);

  const handleReset = useCallback(() => {
    resetAll();
    setShowReset(false);
  }, [resetAll]);

  // Show SEO hero only in initial state
  const isInitialState = !decryptedText && !decryptInput.trim();

  return (
    <PageErrorBoundary>
      <div className="flex-1 min-h-0 flex flex-col bg-background text-foreground overflow-hidden">
        {/* ─── SEO Hero H1 (initial state only) ─── */}
        {isInitialState && (
          <section className="py-8 sm:py-12 px-4 sm:px-6 bg-gradient-to-b from-background to-muted/30">
            <div className="mx-auto max-w-7xl text-center">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground mb-3">
                QR Code Decrypt Tool
              </h1>
              <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
                Decrypt QREndless password-protected QR codes. Upload an encrypted QR image or paste the payload, enter your password, and recover the original content. 100% browser-based, AES-256-GCM.
              </p>
            </div>
          </section>
        )}

        {/* ─── Tool Title Bar ─── */}
        <div className="shrink-0 px-3 sm:px-4 lg:px-5 pt-2 sm:pt-3 pb-1">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 flex items-center justify-center shadow-lg">
              <Unlock className="h-4 w-4 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm font-bold text-foreground">Decrypt QR Code</h2>
              <p className="text-[10px] sm:text-[9px] text-muted-foreground truncate">Decrypt password-protected QR codes</p>
            </div>
            <div className="flex-1" />
            <div className="hidden sm:flex items-center gap-1.5">
              <Badge variant="secondary" className="text-[10px] sm:text-[9px] gap-0.5 px-1.5">
                <ShieldCheck className="h-2.5 w-2.5 text-sky-500" /> AES-256
              </Badge>
            </div>
            {/* Reset button */}
            {!showReset ? (
              <Button variant="ghost" size="icon" onClick={() => setShowReset(true)}
                className="h-9 w-9 sm:h-7 sm:w-7 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 min-w-[44px] sm:min-w-0 min-h-[44px] sm:min-h-0">
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <div className="flex items-center gap-1">
                <Button variant="destructive" size="sm" onClick={handleReset} className="min-h-[44px] h-11 sm:h-6 text-[11px] sm:text-[10px] px-3 sm:px-2">Yes</Button>
                <Button variant="ghost" size="sm" onClick={() => setShowReset(false)} className="min-h-[44px] h-11 sm:h-6 text-[11px] sm:text-[10px] px-3 sm:px-2">No</Button>
              </div>
            )}
          </div>
        </div>

        {/* ─── Main Content ─── */}
        <main className="flex-1 min-h-0 flex flex-col lg:flex-row gap-0 overflow-hidden">
          {/* Left Panel: Form */}
          <div className="w-full lg:w-[420px] xl:w-[460px] shrink-0 overflow-y-auto scrollbar-none p-3 sm:p-4 lg:p-5 space-y-3 lg:space-y-4">
            {/* Upload or Paste */}
            <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border/30">
                <Upload className="h-3.5 w-3.5 text-sky-500" />
                <span className="text-xs font-semibold">Encrypted QR Data</span>
              </div>
              <div className="p-4 space-y-3">
                <input ref={fileInputRef} type="file" accept={ACCEPTED_EXTENSIONS} className="hidden" onChange={handleFileChange} />

                {/* Drag & Drop Zone — matching Decoder style */}
                <motion.div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => !isDecoding && fileInputRef.current?.click()}
                  className={`
                    relative cursor-pointer rounded-xl border-2 border-dashed p-4
                    transition-all duration-200 text-center
                    ${isDragOver
                      ? 'border-sky-500 bg-sky-50/50 dark:bg-sky-950/20 scale-[1.02]'
                      : 'border-border/60 hover:border-sky-400/60 hover:bg-muted/30'
                    }
                    ${isDecoding ? 'pointer-events-none opacity-60' : ''}
                  `}
                  role="button"
                  tabIndex={0}
                  aria-label="Upload encrypted QR image"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                >
                  {isDecoding ? (
                    <div className="flex flex-col items-center gap-2">
                      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}>
                        <RefreshCw className="h-6 w-6 text-sky-500" />
                      </motion.div>
                      <p className="text-xs text-muted-foreground">Decoding QR code...</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-1.5">
                      <div className="h-9 w-9 rounded-full bg-sky-100 dark:bg-sky-950/40 flex items-center justify-center">
                        <ImagePlus className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                      </div>
                      <p className="text-xs font-medium text-foreground">Drop encrypted QR image here, or browse</p>
                      <div className="flex items-center justify-center gap-1 text-[10px] text-muted-foreground">
                        <span>or paste</span>
                        <kbd className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] font-mono font-medium text-foreground shadow-sm">Ctrl</kbd>
                        <span className="text-muted-foreground/60">/</span>
                        <kbd className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] font-mono font-medium text-foreground shadow-sm">⌘</kbd>
                        <span className="text-muted-foreground/60">+</span>
                        <kbd className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] font-mono font-medium text-foreground shadow-sm">V</kbd>
                      </div>
                      <p className="text-[9px] text-muted-foreground/70">PNG, JPG, WebP, GIF, BMP</p>
                    </div>
                  )}
                </motion.div>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-[10px] text-muted-foreground/50 bg-muted/10 px-2">or paste below</span>
                  </div>
                  <div className="border-t border-border/30" />
                </div>

                <Textarea
                  placeholder="Paste encrypted payload (QRP:v1:...) or upload a QR image above"
                  value={decryptInput}
                  onChange={(e) => setDecryptInput(e.target.value)}
                  className="min-h-[80px] resize-y text-xs font-mono"
                />

                {/* Payload validity indicator */}
                {decryptInput.trim() && !isValidPayload && (
                  <p className="text-[11px] sm:text-[10px] text-amber-600 dark:text-amber-400 flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3" /> Not a valid QREndless encrypted payload
                  </p>
                )}
                {isValidPayload && (
                  <p className="text-[11px] sm:text-[10px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3" /> Valid encrypted payload detected
                  </p>
                )}
              </div>
            </div>

            {/* Password */}
            <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border/30">
                <Unlock className="h-3.5 w-3.5 text-amber-500" />
                <span className="text-xs font-semibold">Decryption Password</span>
              </div>
              <div className="p-4">
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter password to decrypt"
                    value={decryptPassword}
                    onChange={(e) => setDecryptPassword(e.target.value)}
                    className="pr-10 text-sm"
                  />
                  <Button variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 sm:h-7 sm:w-7 min-w-[44px] sm:min-w-0 min-h-[44px] sm:min-h-0" onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </div>
            </div>

            {/* Decrypt Button */}
            <Button
              onClick={handleDecrypt}
              disabled={isDecrypting || !decryptInput.trim() || !decryptPassword}
              className="w-full h-12 text-sm font-semibold gap-2 bg-primary text-primary-foreground shadow-lg shadow-primary/25 disabled:opacity-50"
              size="lg"
            >
              {isDecrypting ? (
                <>
                  <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}>
                    <RefreshCw className="h-4 w-4" />
                  </motion.div>
                  Decrypting...
                </>
              ) : (
                <>
                  <Unlock className="h-4 w-4" />
                  Decrypt QR Code
                </>
              )}
            </Button>

            {/* Error */}
            <AnimatePresence>
              {decryptError && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                  className="rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 p-3">
                  <p className="text-xs text-red-700 dark:text-red-400 flex items-center gap-2">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> {decryptError}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Decrypted Result */}
            <AnimatePresence>
              {decryptedText !== null && (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                  className="rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/30 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-full bg-emerald-500 flex items-center justify-center">
                        <Check className="h-3.5 w-3.5 text-white" />
                      </div>
                      <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Decrypted Content</span>
                    </div>
                    <Button variant="ghost" size="sm" onClick={handleCopyDecrypted} className="gap-1.5 text-xs h-7">
                      <Copy className="h-3 w-3" /> Copy
                    </Button>
                  </div>
                  <div className="rounded-md bg-white dark:bg-black/30 p-3 border border-border/50">
                    <pre className="text-xs whitespace-pre-wrap break-all font-mono text-foreground">{decryptedText}</pre>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Divider */}
          <div className="hidden lg:block w-px bg-border/20 shrink-0" />

          {/* Right Panel: Info */}
          <div className="flex-1 min-w-0 overflow-y-auto scrollbar-none p-3 sm:p-4 lg:p-5 space-y-3 lg:space-y-4">
            <div className="rounded-xl border border-border/40 bg-muted/10 p-5 max-w-md mx-auto w-full">
              <div className="flex items-center gap-2 mb-3">
                <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 flex items-center justify-center">
                  <Unlock className="h-4 w-4 text-white" />
                </div>
                <span className="text-sm font-bold">How Decryption Works</span>
              </div>
              <div className="space-y-2.5">
                {[
                  { step: '1', text: 'Upload or paste an encrypted QR code' },
                  { step: '2', text: 'Enter the password used during encryption' },
                  { step: '3', text: 'AES-256-GCM decrypts & verifies authenticity' },
                  { step: '4', text: 'Original content is revealed — never sent to any server' },
                ].map((item) => (
                  <div key={item.step} className="flex items-start gap-2">
                    <div className="h-5 w-5 rounded-full bg-sky-100 dark:bg-sky-950/40 flex items-center justify-center shrink-0">
                      <span className="text-[10px] sm:text-[9px] font-bold text-sky-600 dark:text-sky-400">{item.step}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.text}</p>
                  </div>
                ))}
              </div>
              <div className="mt-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 p-2.5">
                <p className="text-[11px] sm:text-[10px] text-amber-700 dark:text-amber-400 flex items-start gap-1.5">
                  <AlertTriangle className="h-3 w-3 shrink-0 mt-0.5" />
                  Wrong password? GCM authentication fails instantly — no data is revealed. Tampered payloads are also detected and rejected.
                </p>
              </div>
            </div>
          </div>
        </main>

        {/* ─── Footer ─── */}
        <div className="shrink-0 px-3 sm:px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] border-t border-border/20">
          <div className="flex items-center justify-center gap-1.5 text-muted-foreground/40">
            <ShieldCheck className="h-2.5 w-2.5" />
            <p className="text-[10px] sm:text-[9px]">AES-256-GCM · PBKDF2 600K · 100% Client-Side · Zero Data Leaves Browser</p>
          </div>
        </div>
      </div>
    </PageErrorBoundary>
  );
}
