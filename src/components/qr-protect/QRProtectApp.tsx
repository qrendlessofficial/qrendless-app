'use client';

/**
 * QREndless — QR Password Protect Tool
 *
 * Simple flow: Input data → Set password → Encrypt → Choose format → Download
 * AES-256-GCM encryption, PBKDF2 key derivation, 100% client-side.
 */

import {
  useState,
  useCallback,
  useEffect,
  useRef,
  Component,
  type ReactNode,
} from 'react';
import { useProtectStore, type ExportFormat } from '@/lib/qr-protect-store';
import { encrypt, getMaxPlaintextLength } from '@/lib/qr-crypto';
import { downloadBlob } from '@/lib/download-utils';
import {
  generatePassword,
  calculateStrength,
} from '@/lib/password-utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Shield,
  Lock,
  AlertTriangle,
  RotateCcw,
  Zap,
  Eye,
  EyeOff,
  Copy,
  RefreshCw,
  Check,
  Download,
  Loader2,
  FileText,
  FileCode,
  FileImage,
  Monitor,
  PenTool,
  Image as ImageIcon,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

// ─── Format Options ────────────────────────────────────────────────────────────

const FORMAT_OPTIONS: { id: ExportFormat; label: string; icon: React.ElementType; desc: string; color: string }[] = [
  { id: 'png', label: 'PNG', icon: ImageIcon, desc: 'Raster', color: 'text-primary' },
  { id: 'jpg', label: 'JPG', icon: FileImage, desc: 'Social', color: 'text-amber-600' },
  { id: 'webp', label: 'WebP', icon: Monitor, desc: 'Modern', color: 'text-primary' },
  { id: 'png-transparent', label: 'Trans.', icon: Eye, desc: 'No BG', color: 'text-primary' },
  { id: 'svg', label: 'SVG', icon: FileCode, desc: 'Vector', color: 'text-orange-500' },
  { id: 'pdf', label: 'PDF', icon: FileText, desc: 'Print', color: 'text-red-500' },
  { id: 'eps', label: 'EPS', icon: PenTool, desc: 'Pro', color: 'text-primary' },
];

// ─── Accent colors ──────────────────────────────────────────────────────────────

const AC = {
  border: 'border-primary',
  bg: 'bg-primary/5 dark:bg-primary/10',
  text: 'text-primary dark:text-foreground',
  textSub: 'text-primary dark:text-foreground',
  hover: 'hover:border-primary/30',
};

// ─── Download Helpers ──────────────────────────────────────────────────────────

function downloadDataUrl(dataUrl: string, filename: string) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  requestAnimationFrame(() => {
    setTimeout(() => {
      try { document.body.removeChild(link); } catch {}
    }, 100);
  });
}

// ─── SVG to EPS Helper ─────────────────────────────────────────────────────────

function svgToEpsFragment(svgString: string, size: number): string {
  const pathMatch = svgString.match(/d="([^"]+)"/g);
  if (!pathMatch) return `% SVG content: ${svgString.length} bytes`;
  let eps = 'gsave\n';
  eps += `${size} ${size} scale\n`;
  eps += '0 0 1 1 rectclip\n';
  const fillMatch = svgString.match(/fill="([^"]+)"/);
  if (fillMatch) {
    const color = fillMatch[1];
    if (color === '#000000' || color === 'black') {
      eps += '0 0 0 setrgbcolor\n';
    } else if (color.startsWith('#')) {
      const r = parseInt(color.slice(1, 3), 16) / 255;
      const g = parseInt(color.slice(3, 5), 16) / 255;
      const b = parseInt(color.slice(5, 7), 16) / 255;
      eps += `${r} ${g} ${b} setrgbcolor\n`;
    }
  }
  eps += 'grestore\n';
  return eps;
}

// ─── Error Boundary ────────────────────────────────────────────────────────────

interface ErrorBoundaryState { hasError: boolean; }

class PageErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(): ErrorBoundaryState { return { hasError: true }; }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-background text-foreground gap-4 p-6">
          <div className="h-16 w-16 rounded-full bg-red-100 dark:bg-red-950/30 flex items-center justify-center">
            <AlertTriangle className="h-8 w-8 text-red-500" />
          </div>
          <h2 className="text-lg font-bold">Something went wrong</h2>
          <p className="text-sm text-muted-foreground max-w-md text-center">
            The application encountered an unexpected error. Try refreshing the page.
          </p>
          <Button onClick={() => { this.setState({ hasError: false }); useProtectStore.getState().resetAll(); }} className="gap-2">
            <RotateCcw className="h-4 w-4" /> Start Over
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}

// ─── Content Detection ──────────────────────────────────────────────────────────

function detectContentType(data: string): { label: string; icon: string } {
  if (/^https?:\/\//i.test(data)) return { label: 'URL', icon: '🔗' };
  if (/^WIFI:/i.test(data)) return { label: 'WiFi', icon: '📶' };
  if (/^BEGIN:VCARD/i.test(data)) return { label: 'vCard', icon: '👤' };
  if (/^mailto:/i.test(data)) return { label: 'Email', icon: '📧' };
  if (/^tel:/i.test(data)) return { label: 'Phone', icon: '📞' };
  if (/^sms:/i.test(data)) return { label: 'SMS', icon: '💬' };
  if (/^BEGIN:VEVENT/i.test(data)) return { label: 'Event', icon: '📅' };
  if (/^geo:/i.test(data)) return { label: 'Location', icon: '📍' };
  return { label: 'Text', icon: '📝' };
}

// ═══════════════════════════════════════════════════════════════════════════════
// QR DOWNLOAD HANDLER — shared download logic
// ═══════════════════════════════════════════════════════════════════════════════

async function handleQRDownload(
  encryptedPayload: string,
  downloadFormat: ExportFormat,
  qrSize: number,
  ecc: 'L' | 'M' | 'Q' | 'H',
  margin: number,
  fgColor: string,
  bgColor: string,
  setIsDownloading: (v: boolean) => void,
) {
  setIsDownloading(true);
  try {
    const QRCode = (await import('qrcode')).default;
    const filename = `qr-protected-${Date.now()}`;
    const opts = {
      errorCorrectionLevel: ecc,
      margin,
      color: {
        dark: fgColor,
        light: bgColor === 'transparent' ? '#ffffff' : bgColor,
      },
    };

    switch (downloadFormat) {
      case 'png': {
        const dataUrl = await QRCode.toDataURL(encryptedPayload, { ...opts, width: qrSize });
        downloadDataUrl(dataUrl, `${filename}.png`);
        break;
      }
      case 'svg': {
        const svgString = await QRCode.toString(encryptedPayload, { ...opts, type: 'svg' });
        downloadBlob(new Blob([svgString], { type: 'image/svg+xml' }), `${filename}.svg`);
        break;
      }
      case 'pdf': {
        const { default: jsPDF } = await import('jspdf');
        const dataUrl = await QRCode.toDataURL(encryptedPayload, { ...opts, width: qrSize });
        const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        const pageW = doc.internal.pageSize.getWidth();
        const pageH = doc.internal.pageSize.getHeight();
        const qrSizeMM = 80;
        const x = (pageW - qrSizeMM) / 2;
        const y = (pageH - qrSizeMM) / 2 - 5;
        doc.setFillColor(255, 255, 255);
        doc.rect(x - 2, y - 2, qrSizeMM + 4, qrSizeMM + 4, 'F');
        doc.addImage(dataUrl, 'PNG', x, y, qrSizeMM, qrSizeMM);
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text(`Generated by QREndless | ${new Date().toLocaleString()}`, pageW / 2, pageH - 10, { align: 'center' });
        doc.save(`${filename}.pdf`);
        break;
      }
      case 'jpg': {
        const canvas = await QRCode.toCanvas(encryptedPayload, { ...opts, width: qrSize, color: { ...opts.color, light: '#ffffff' } });
        canvas.toBlob((blob) => { if (blob) downloadBlob(blob, `${filename}.jpg`); }, 'image/jpeg', 0.92);
        break;
      }
      case 'webp': {
        const canvas = await QRCode.toCanvas(encryptedPayload, { ...opts, width: qrSize });
        canvas.toBlob((blob) => { if (blob) downloadBlob(blob, `${filename}.webp`); }, 'image/webp', 0.9);
        break;
      }
      case 'eps': {
        const svgString = await QRCode.toString(encryptedPayload, { ...opts, type: 'svg' });
        const epsContent = `%!PS-Adobe-3.0 EPSF-3.0\n%%Title: ${filename}\n%%Creator: QREndless\n%%BoundingBox: 0 0 ${qrSize} ${qrSize}\n%%EndComments\n\n${svgToEpsFragment(svgString, qrSize)}\n%%EOF`;
        downloadBlob(new Blob([epsContent], { type: 'application/postscript' }), `${filename}.eps`);
        break;
      }
      case 'png-transparent': {
        const canvas = await QRCode.toCanvas(encryptedPayload, { ...opts, width: qrSize, color: { ...opts.color, light: '#00000000' } });
        canvas.toBlob((blob) => { if (blob) downloadBlob(blob, `${filename}.png`); }, 'image/png');
        break;
      }
    }
    toast.success(`Downloaded as ${downloadFormat.toUpperCase()}`);
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Download failed');
  } finally {
    setIsDownloading(false);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN APP COMPONENT — Simple 3-step flow
// Step 1: Input data + Set password
// Step 2: Encrypt
// Step 3: Choose format + Download
// ═══════════════════════════════════════════════════════════════════════════════

export default function QRProtectApp() {
  const {
    plaintext,
    setPlaintext,
    encryptPassword,
    setEncryptPassword,
    encryptedPayload,
    setEncryptedPayload,
    isEncrypting,
    setIsEncrypting,
    encryptError,
    setEncryptError,
    qrCustomization,
    downloadFormat,
    setDownloadFormat,
    isDownloading,
    setIsDownloading,
    previewDataUrl,
    setPreviewDataUrl,
    isGeneratingPreview,
    setIsGeneratingPreview,
    resetAll,
    setGeneratedPassword,
    pwLength,
    setPwLength,
    pwCharsets,
    setPwCharsets,
  } = useProtectStore();

  const [showPassword, setShowPassword] = useState(false);
  const [pwStrength, setPwStrength] = useState(() =>
    encryptPassword ? calculateStrength(encryptPassword) : null
  );
  const [showReset, setShowReset] = useState(false);

  const lastPayloadRef = useRef<string>('');
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  const maxLength = getMaxPlaintextLength(qrCustomization.errorCorrection);
  const isOverLimit = plaintext.length > maxLength;
  const isEncrypted = !!encryptedPayload;
  const contentType = detectContentType(plaintext);

  // ─── Live QR preview generation ─────────────────────────────────────
  useEffect(() => {
    if (!encryptedPayload) { setPreviewDataUrl(null); lastPayloadRef.current = ''; return; }
    if (encryptedPayload === lastPayloadRef.current) return;
    lastPayloadRef.current = encryptedPayload;

    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setIsGeneratingPreview(true);
      try {
        const QRCode = (await import('qrcode')).default;
        const url = await QRCode.toDataURL(encryptedPayload, {
          width: Math.min(qrCustomization.size, 1024),
          margin: qrCustomization.margin,
          errorCorrectionLevel: qrCustomization.errorCorrection,
          color: {
            dark: qrCustomization.fgColor,
            light: qrCustomization.bgColor === 'transparent' ? '#ffffff' : qrCustomization.bgColor,
          },
        });
        setPreviewDataUrl(url);
      } catch (error) {
        // eslint-disable-next-line no-console
        console.warn('[QRProtectApp] preview generation failed:', error);
      } finally {
        setIsGeneratingPreview(false);
      }
    }, 150);
    return () => {
      clearTimeout(debounceRef.current);
      lastPayloadRef.current = '';
    };
  }, [encryptedPayload, qrCustomization, setPreviewDataUrl, setIsGeneratingPreview]);

  // ─── Handlers ────────────────────────────────────────────────────────
  const handlePasswordChange = useCallback(
    (pw: string) => {
      setEncryptPassword(pw);
      setPwStrength(pw ? calculateStrength(pw) : null);
    },
    [setEncryptPassword]
  );

  const handleGeneratePassword = useCallback(() => {
    const result = generatePassword({
      length: pwLength,
      charsets: pwCharsets,
    });
    handlePasswordChange(result.password);
    setGeneratedPassword(result.password);
    toast.success('Strong password generated');
  }, [pwLength, pwCharsets, handlePasswordChange, setGeneratedPassword]);

  const handleCopyPassword = useCallback(async () => {
    if (!encryptPassword) return;
    try {
      await navigator.clipboard.writeText(encryptPassword);
      toast.success('Password copied to clipboard');
    } catch {
      toast.error('Failed to copy');
    }
  }, [encryptPassword]);

  const handleEncrypt = useCallback(async () => {
    if (!plaintext.trim()) {
      setEncryptError('Please enter content to encrypt');
      return;
    }
    if (!encryptPassword) {
      setEncryptError('Please set a password');
      return;
    }
    if (isOverLimit) {
      setEncryptError(`Content too long for QR code (max ${maxLength} chars at ${qrCustomization.errorCorrection} error correction)`);
      return;
    }

    setIsEncrypting(true);
    setEncryptError(null);

    try {
      const result = await encrypt(plaintext, encryptPassword);
      if (result.success && result.payload) {
        setEncryptedPayload(result.payload);
        toast.success(`Encrypted in ${result.timeMs}ms — AES-256-GCM`);
      } else {
        setEncryptError(result.error ?? 'Encryption failed');
      }
    } catch (err) {
      setEncryptError(err instanceof Error ? err.message : 'Encryption failed');
    } finally {
      setIsEncrypting(false);
    }
  }, [plaintext, encryptPassword, isOverLimit, maxLength, qrCustomization.errorCorrection, setIsEncrypting, setEncryptError, setEncryptedPayload]);

  const handleDownload = useCallback(async () => {
    if (!encryptedPayload) return;
    await handleQRDownload(
      encryptedPayload,
      downloadFormat,
      qrCustomization.size,
      qrCustomization.errorCorrection as 'L' | 'M' | 'Q' | 'H',
      qrCustomization.margin,
      qrCustomization.fgColor,
      qrCustomization.bgColor,
      setIsDownloading,
    );
  }, [encryptedPayload, downloadFormat, qrCustomization, setIsDownloading]);

  const handleBack = useCallback(() => {
    setPlaintext('');
    setEncryptPassword('');
    setEncryptedPayload(null);
    setEncryptError(null);
    setPreviewDataUrl(null);
    lastPayloadRef.current = '';
  }, [setPlaintext, setEncryptPassword, setEncryptedPayload, setEncryptError, setPreviewDataUrl]);

  const handleReset = useCallback(() => {
    resetAll();
    setShowReset(false);
    lastPayloadRef.current = '';
  }, [resetAll]);

  // ─── Determine which step we're on ──────────────────────────────────
  // Step 1 (form): not encrypted yet
  // Step 2 (result): encrypted, show QR + format + download

  return (
    <PageErrorBoundary>
      <div className="w-full px-4 sm:px-6 pt-3 sm:pt-5 pb-3">
        <div className="max-w-lg mx-auto">

          {/* ─── Title ─── */}
          <div className="text-center mb-3">
            <div className="inline-flex items-center gap-1.5 mb-1.5">
              <div className="h-6 w-6 rounded-md bg-gradient-to-br from-emerald-500 to-emerald-600 dark:from-emerald-600 dark:to-emerald-700 flex items-center justify-center shadow-sm shadow-emerald-500/20">
                <Shield className="h-3 w-3 text-white" />
              </div>
              <h2 className="text-sm sm:text-base font-extrabold text-foreground tracking-tight">
                QR Password Protect
              </h2>
            </div>
            <p className="text-[10px] sm:text-[11px] text-muted-foreground max-w-sm mx-auto">
              Encrypt QR codes with AES-256 password protection. Only authorized viewers can scan.
            </p>
            <div className="flex items-center justify-center gap-1.5 mt-2.5">
              {!showReset ? (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="sm" onClick={() => setShowReset(true)}
                        className="h-7 w-7 p-0 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                        <RotateCcw className="h-3 w-3" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="text-xs">Reset all</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              ) : (
                <div className="flex items-center gap-1">
                  <Button variant="destructive" size="sm" onClick={handleReset} className="h-7 text-[10px] px-2">Yes</Button>
                  <Button variant="ghost" size="sm" onClick={() => setShowReset(false)} className="h-7 text-[10px] px-2">No</Button>
                </div>
              )}
            </div>
          </div>

          {/* ═══════════════════════════════════════════════════════════════
              STEP 1: Data Input + Password + Encrypt
              ═══════════════════════════════════════════════════════════════ */}
          <AnimatePresence mode="wait">
            {!isEncrypted ? (
              <motion.div
                key="form-step"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                {/* ── Content to Protect ── */}
                <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border/30">
                    <Lock className="h-3.5 w-3.5 text-emerald-500" />
                    <span className="text-xs font-semibold">Content to Protect</span>
                    {plaintext && (
                      <Badge variant="secondary" className="text-[9px] ml-auto gap-1">
                        {contentType.icon} {contentType.label}
                      </Badge>
                    )}
                  </div>
                  <div className="p-4 space-y-2">
                    <Textarea
                      placeholder="Enter URL, text, WiFi credentials, vCard data... anything you want to password-protect"
                      value={plaintext}
                      onChange={(e) => setPlaintext(e.target.value)}
                      className="min-h-[100px] resize-y text-sm"
                      maxLength={5000}
                    />
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-muted-foreground">
                        {plaintext.length} / {maxLength} characters
                      </span>
                      {isOverLimit && (
                        <Badge variant="destructive" className="text-[10px] gap-1">
                          <AlertTriangle className="h-3 w-3" /> Too long
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                {/* ── Password Section ── */}
                <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border/30">
                    <Lock className="h-3.5 w-3.5 text-amber-500" />
                    <span className="text-xs font-semibold">Encryption Password</span>
                  </div>
                  <div className="p-4 space-y-3">
                    <div className="relative">
                      <Input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Enter encryption password"
                        value={encryptPassword}
                        onChange={(e) => handlePasswordChange(e.target.value)}
                        className="pr-20 text-sm"
                      />
                      <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                        <Button variant="ghost" size="icon" className="h-9 w-9 sm:h-7 sm:w-7 min-w-[44px] sm:min-w-0 min-h-[44px] sm:min-h-0"
                          onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                          {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </Button>
                        <Button variant="ghost" size="icon" className="h-9 w-9 sm:h-7 sm:w-7 min-w-[44px] sm:min-w-0 min-h-[44px] sm:min-h-0"
                          onClick={handleCopyPassword} aria-label="Copy password">
                          <Copy className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* Password Strength */}
                    <AnimatePresence>
                      {pwStrength && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="space-y-1.5">
                          <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                            <motion.div initial={{ width: 0 }} animate={{ width: `${pwStrength.percent}%` }} className="h-full rounded-full transition-colors" style={{ backgroundColor: pwStrength.color }} />
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-medium" style={{ color: pwStrength.color }}>{pwStrength.label}</span>
                            <span className="text-[10px] text-muted-foreground">{pwStrength.entropy} bits · {pwStrength.crackTime}</span>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Generate Password Options */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-[11px] text-muted-foreground">Password Length</Label>
                        <Badge variant="secondary" className="text-[10px] tabular-nums px-1.5">{pwLength}</Badge>
                      </div>
                      <div className="grid grid-cols-5 gap-1">
                        {[8, 12, 16, 20, 32].map((len) => (
                          <button key={len} type="button" aria-pressed={pwLength === len}
                            onClick={() => setPwLength(len)}
                            className={`flex flex-col items-center justify-center py-1.5 rounded-lg border transition-all duration-100 min-h-[36px] ${
                              pwLength === len ? `${AC.border} ${AC.bg}` : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95'
                            }`}>
                            <span className={`text-[11px] font-bold tabular-nums ${pwLength === len ? AC.text : 'text-foreground'}`}>{len}</span>
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {(['lowercase', 'uppercase', 'numbers', 'symbols'] as const).map((key) => (
                          <label key={key} className="flex items-center gap-1 text-[10px] text-muted-foreground cursor-pointer">
                            <Switch
                              checked={pwCharsets[key] ?? false}
                              onCheckedChange={(v) => setPwCharsets({ ...pwCharsets, [key]: v })}
                              className="scale-75"
                            />
                            <span className="capitalize">{key}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <Button variant="outline" size="sm" onClick={handleGeneratePassword} className="w-full gap-2 text-xs">
                      <Zap className="h-3.5 w-3.5 text-amber-500" />
                      Generate Strong Password
                      <RefreshCw className="h-3 w-3 ml-auto opacity-50" />
                    </Button>
                    <p className="text-[10px] text-muted-foreground/70 leading-relaxed">
                      Save your password — it cannot be recovered. AES-256-GCM with 600K PBKDF2 iterations.
                    </p>
                  </div>
                </div>

                {/* ── Encrypt Button ── */}
                <Button
                  onClick={handleEncrypt}
                  disabled={isEncrypting || !plaintext.trim() || !encryptPassword || isOverLimit}
                  className="w-full h-12 text-sm font-semibold gap-2 bg-primary text-primary-foreground shadow-lg shadow-primary/25 disabled:opacity-50"
                  size="lg"
                >
                  {isEncrypting ? (
                    <>
                      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}>
                        <RefreshCw className="h-4 w-4" />
                      </motion.div>
                      Encrypting with AES-256-GCM...
                    </>
                  ) : (
                    <>
                      <Shield className="h-4 w-4" />
                      Encrypt & Generate QR
                    </>
                  )}
                </Button>

                {/* Error */}
                <AnimatePresence>
                  {encryptError && (
                    <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                      className="rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 p-3">
                      <p className="text-xs text-red-700 dark:text-red-400 flex items-center gap-2">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />{encryptError}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ) : (
              /* ═══════════════════════════════════════════════════════════════
                  STEP 2: Encrypted QR + Format Selection + Download
                  ═══════════════════════════════════════════════════════════════ */
              <motion.div
                key="result-step"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                {/* ── Encrypted QR Preview ── */}
                <div className="rounded-xl border border-emerald-200/50 dark:border-emerald-900/30 bg-emerald-50/80 dark:bg-emerald-950/20 overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-2.5 border-b border-emerald-200/30 dark:border-emerald-900/20">
                    <Lock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Encrypted QR</span>
                    {isGeneratingPreview && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground ml-1" />}
                    <Badge variant="secondary" className="text-[9px] ml-auto gap-1">
                      <Check className="h-2.5 w-2.5" /> AES-256-GCM
                    </Badge>
                  </div>
                  <div className="flex items-center justify-center bg-[length:16px_16px] bg-[linear-gradient(45deg,#80808012_25%,transparent_25%,transparent_75%,#80808012_75%,#80808012),linear-gradient(45deg,#80808012_25%,transparent_25%,transparent_75%,#80808012_75%,#80808012)] bg-[0_0,8px_8px] p-6">
                    {previewDataUrl ? (
                      <motion.img key={previewDataUrl} src={previewDataUrl} alt="Encrypted QR Code"
                        className="max-w-[220px] sm:max-w-[260px] rounded-lg shadow-lg" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3 }} />
                    ) : (
                      <div className="h-[150px] flex items-center justify-center text-muted-foreground">
                        <Loader2 className="h-6 w-6 animate-spin" />
                      </div>
                    )}
                  </div>
                  {/* Info strip */}
                  <div className="flex items-center justify-center gap-2 py-2 border-t border-emerald-200/20 dark:border-emerald-900/10">
                    <span className="text-[10px] sm:text-[9px] text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded">AES-256-GCM</span>
                    <span className="text-[10px] sm:text-[9px] text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded">{qrCustomization.errorCorrection} ECC</span>
                    <span className="text-[10px] sm:text-[9px] text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded">{qrCustomization.size}px</span>
                  </div>
                </div>

                {/* ── Content Summary ── */}
                <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-2 border-b border-border/30">
                    <span className="text-[11px] font-semibold">Original Content</span>
                  </div>
                  <div className="p-3 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{contentType.icon}</span>
                      <Badge variant="secondary" className="text-[10px]">{contentType.label}</Badge>
                      <span className="text-[10px] text-muted-foreground">{plaintext.length} chars</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate" title={plaintext}>
                      {plaintext.length > 80 ? plaintext.slice(0, 80) + '...' : plaintext}
                    </p>
                  </div>
                </div>

                {/* ── Export Format Selection ── */}
                <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
                  <div className="flex items-center px-4 py-2 border-b border-border/30">
                    <span className="text-[11px] font-semibold">Export Format</span>
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-1 sm:gap-1.5 p-3">
                    {FORMAT_OPTIONS.map((fmt) => {
                      const Icon = fmt.icon;
                      const isActive = downloadFormat === fmt.id;
                      return (
                        <button key={fmt.id} type="button" aria-pressed={isActive}
                          onClick={() => setDownloadFormat(fmt.id)}
                          className={`flex flex-col items-center justify-center gap-0.5 py-2.5 sm:py-1.5 rounded-lg border transition-all duration-100 min-h-[44px] sm:min-h-0 ${
                            isActive
                              ? `${AC.border} ${AC.bg}`
                              : 'border-border hover:border-primary/30 hover:bg-muted/50 active:scale-95'
                          }`}>
                          <Icon className={`h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 ${isActive ? 'text-primary dark:text-foreground' : fmt.color}`} />
                          <span className={`text-[11px] sm:text-[11px] font-bold leading-tight ${isActive ? AC.text : 'text-foreground'}`}>
                            {fmt.label}
                          </span>
                          <span className={`text-[9px] leading-tight hidden sm:block ${isActive ? 'text-foreground' : 'text-muted-foreground'}`}>
                            {fmt.desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* ── Download Button ── */}
                <Button
                  onClick={handleDownload}
                  disabled={isDownloading || !previewDataUrl}
                  className="w-full h-12 text-sm font-semibold gap-2 bg-primary text-primary-foreground shadow-lg shadow-primary/25 disabled:opacity-40"
                  size="lg"
                >
                  {isDownloading ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> Downloading...</>
                  ) : (
                    <><Download className="h-4 w-4" /> Download {downloadFormat.toUpperCase()}</>
                  )}
                </Button>

                {/* ── Re-encrypt / Start Over ── */}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={handleEncrypt}
                    disabled={isEncrypting}
                    className="flex-1 gap-1.5 text-xs"
                  >
                    <Shield className="h-3.5 w-3.5" /> Re-encrypt
                  </Button>
                  <Button variant="outline" onClick={handleBack} className="flex-1 gap-1.5 text-xs">
                    <RotateCcw className="h-3.5 w-3.5" /> Start Over
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </div>
    </PageErrorBoundary>
  );
}
