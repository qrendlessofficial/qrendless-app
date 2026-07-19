'use client';

/**
 * QREndless — QR Password Protect Tool
 *
 * Complete, self-contained password protection tool for QR codes.
 * AES-256-GCM encryption, PBKDF2 key derivation, 100% client-side.
 *
 * All 4 tabs (Encrypt, Decrypt, PassGen, Bulk) and all sub-panels
 * are defined in this single file as per project requirements.
 */

import Image from 'next/image';
import {
  useState,
  useCallback,
  useEffect,
  useRef,
  Component,
  type ReactNode,
} from 'react';
import { useProtectStore, type ProtectTab, type ExportFormat, type BulkItem, type QRCustomization } from '@/lib/qr-protect-store';
import { encrypt, decrypt, isEncryptedPayload, getMaxPlaintextLength } from '@/lib/qr-crypto';
import { downloadBlob } from '@/lib/download-utils';
import { DesignJsonButtons } from '@/components/shared/DesignJsonButtons';
import { UploadJsonButton } from '@/components/shared/UploadJsonButton';
import {
  generatePassword,
  calculateStrength,
  PASSWORD_PRESETS,
  type CharsetKey,
  type PasswordStrength,
} from '@/lib/password-utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Shield,
  Lock,
  Unlock,
  KeyRound,
  Layers,
  AlertTriangle,
  RotateCcw,
  Zap,
  Eye,
  EyeOff,
  Copy,
  RefreshCw,
  Check,
  Upload,
  ImagePlus,
  X,
  ScanLine,
  Download,
  Loader2,
  Image as ImageIcon,
  FileText,
  FileCode,
  FileImage,
  Monitor,
  PenTool,
  Palette,
  Plus,
  Trash2,
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  FileImage as FileImageLucide,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

// ─── Constants ─────────────────────────────────────────────────────────────────

const ACCEPTED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/bmp'];
const ACCEPTED_EXTENSIONS = '.png,.jpg,.jpeg,.webp,.gif,.bmp';

const CHARSET_LABELS: Record<CharsetKey, string> = {
  lowercase: 'abc',
  uppercase: 'ABC',
  numbers: '123',
  symbols: '!@#',
};

// ─── Tab Configuration ─────────────────────────────────────────────────────────

interface TabConfig {
  id: ProtectTab;
  label: string;
  icon: React.ElementType;
  gradient: string;
}

const TABS: TabConfig[] = [
  { id: 'encrypt', label: 'Encrypt', icon: Lock, gradient: '' },
  { id: 'decrypt', label: 'Decrypt', icon: Unlock, gradient: '' },
  { id: 'password', label: 'PassGen', icon: KeyRound, gradient: '' },
  { id: 'bulk', label: 'Bulk', icon: Layers, gradient: '' },
];

// ─── Format Options ────────────────────────────────────────────────────────────

const FORMAT_OPTIONS: { id: ExportFormat; label: string; icon: React.ElementType }[] = [
  { id: 'png', label: 'PNG', icon: ImageIcon },
  { id: 'svg', label: 'SVG', icon: FileCode },
  { id: 'pdf', label: 'PDF', icon: FileText },
  { id: 'jpg', label: 'JPG', icon: FileImage },
  { id: 'webp', label: 'WebP', icon: Monitor },
  { id: 'eps', label: 'EPS', icon: PenTool },
];

// ─── Size & ECC Presets ────────────────────────────────────────────────────────

const SIZE_PRESETS = [
  { label: '512px', value: 512 },
  { label: '1K', value: 1024 },
  { label: '2K', value: 2048 },
  { label: '4K', value: 4096 },
];

const ECC_OPTIONS: { level: 'L' | 'M' | 'Q' | 'H'; label: string; percent: string; desc: string }[] = [
  { level: 'L', label: 'Low', percent: '7%', desc: 'More data capacity' },
  { level: 'M', label: 'Medium', percent: '15%', desc: 'Balanced' },
  { level: 'Q', label: 'Quartile', percent: '25%', desc: 'Better recovery' },
  { level: 'H', label: 'High', percent: '30%', desc: 'Max protection' },
];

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

// ─── QR Decode Helper ──────────────────────────────────────────────────────────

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

// ═══════════════════════════════════════════════════════════════════════════════
// ENCRYPT TAB — Left Panel
// ═══════════════════════════════════════════════════════════════════════════════

function EncryptPanel() {
  const plaintext = useProtectStore((s) => s.plaintext);
  const setPlaintext = useProtectStore((s) => s.setPlaintext);
  const encryptPassword = useProtectStore((s) => s.encryptPassword);
  const setEncryptPassword = useProtectStore((s) => s.setEncryptPassword);
  const encryptedPayload = useProtectStore((s) => s.encryptedPayload);
  const setEncryptedPayload = useProtectStore((s) => s.setEncryptedPayload);
  const isEncrypting = useProtectStore((s) => s.isEncrypting);
  const setIsEncrypting = useProtectStore((s) => s.setIsEncrypting);
  const encryptError = useProtectStore((s) => s.encryptError);
  const setEncryptError = useProtectStore((s) => s.setEncryptError);
  const qrCustomization = useProtectStore((s) => s.qrCustomization);

  const [showPassword, setShowPassword] = useState(false);
  const [pwStrength, setPwStrength] = useState<PasswordStrength | null>(() =>
    encryptPassword ? calculateStrength(encryptPassword) : null
  );
  const [inputMode, setInputMode] = useState<'upload' | 'type'>('type');
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isDecodingQR, setIsDecodingQR] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const maxLength = getMaxPlaintextLength(qrCustomization.errorCorrection);
  const isOverLimit = plaintext.length > maxLength;

  const handlePasswordChange = useCallback(
    (pw: string) => {
      setEncryptPassword(pw);
      setPwStrength(pw ? calculateStrength(pw) : null);
    },
    [setEncryptPassword]
  );

  const handleGeneratePassword = useCallback(() => {
    const result = generatePassword({
      length: 16,
      charsets: { lowercase: true, uppercase: true, numbers: true, symbols: true },
    });
    handlePasswordChange(result.password);
    toast.success('Strong password generated');
  }, [handlePasswordChange]);

  const handleCopyPassword = useCallback(async () => {
    if (!encryptPassword) return;
    try {
      await navigator.clipboard.writeText(encryptPassword);
      toast.success('Password copied to clipboard');
    } catch (error) {
      console.warn('[QRProtectApp] copy password failed:', error);
      toast.error('Failed to copy');
    }
  }, [encryptPassword]);

  const processQRFile = useCallback(
    async (file: File) => {
      if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
        toast.error('Unsupported file type. Please upload a PNG, JPG, WebP, GIF, or BMP image.');
        return;
      }
      setIsDecodingQR(true);
      try {
        const previewUrl = URL.createObjectURL(file);
        setUploadedPreview(previewUrl);
        setUploadedFileName(file.name);
        const decoded = await decodeQRFromFile(file);
        if (decoded) {
          const { label, icon } = detectContentType(decoded);
          setPlaintext(decoded);
          setInputMode('type');
          toast.success(`${icon} QR decoded — ${label} content detected (${decoded.length} chars)`);
        } else {
          toast.error('No QR code found in the uploaded image. Make sure the image contains a clear QR code.');
          setUploadedPreview(null);
          setUploadedFileName(null);
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to decode QR image');
        setUploadedPreview(null);
        setUploadedFileName(null);
      } finally {
        setIsDecodingQR(false);
      }
    },
    [setPlaintext]
  );

  const handleFileInputChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) await processQRFile(file);
      if (fileInputRef.current) fileInputRef.current.value = '';
    },
    [processQRFile]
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
      if (file) await processQRFile(file);
    },
    [processQRFile]
  );

  const clearUpload = useCallback(() => {
    if (uploadedPreview) URL.revokeObjectURL(uploadedPreview);
    setUploadedPreview(null);
    setUploadedFileName(null);
    setPlaintext('');
  }, [uploadedPreview, setPlaintext]);

  const handleEncrypt = useCallback(async () => {
    if (!plaintext.trim()) { setEncryptError('Please enter content to encrypt'); return; }
    if (!encryptPassword) { setEncryptError('Please set a password'); return; }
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

  return (
    <div className="flex flex-col gap-4">
      {/* Content to Protect */}
      <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border/30">
          <KeyRound className="h-3.5 w-3.5 text-emerald-500" />
          <span className="text-xs font-semibold">Content to Protect</span>
        </div>
        <div className="p-4 space-y-3">
          <Tabs value={inputMode} onValueChange={(v) => setInputMode(v as 'upload' | 'type')} className="w-full">
            <TabsList className="w-full">
              <TabsTrigger value="upload" className="flex-1 gap-1.5 text-xs">
                <ImagePlus className="h-3.5 w-3.5" />
                Upload QR Image
              </TabsTrigger>
              <TabsTrigger value="type" className="flex-1 gap-1.5 text-xs">
                <ScanLine className="h-3.5 w-3.5" />
                Type Content
              </TabsTrigger>
            </TabsList>

            <TabsContent value="upload" className="mt-3">
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_EXTENSIONS}
                className="hidden"
                onChange={handleFileInputChange}
              />
              <motion.div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => !isDecodingQR && fileInputRef.current?.click()}
                className={`
                  relative cursor-pointer rounded-xl border-2 border-dashed p-6
                  transition-all duration-200 text-center
                  ${isDragOver
                    ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20 scale-[1.02]'
                    : 'border-border/60 hover:border-emerald-400/60 hover:bg-muted/30'
                  }
                  ${isDecodingQR ? 'pointer-events-none opacity-60' : ''}
                `}
              >
                {isDecodingQR ? (
                  <div className="flex flex-col items-center gap-2">
                    <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}>
                      <RefreshCw className="h-8 w-8 text-emerald-500" />
                    </motion.div>
                    <p className="text-xs text-muted-foreground">Decoding QR code...</p>
                  </div>
                ) : uploadedPreview ? (
                  <div className="flex flex-col items-center gap-3">
                    <div className="relative group">
                      <Image src={uploadedPreview} alt="Uploaded QR code" width={96} height={96} unoptimized={true} className="h-24 w-24 rounded-lg object-cover border border-border/50 shadow-sm" />
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute -top-2 -right-2 h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => { e.stopPropagation(); clearUpload(); }}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-xs font-medium text-foreground">{uploadedFileName}</p>
                      <p className="text-[11px] sm:text-[10px] text-muted-foreground">QR decoded ✓ — Content filled in text area</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <div className="h-12 w-12 rounded-full bg-emerald-100 dark:bg-emerald-950/40 flex items-center justify-center">
                      <Upload className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-sm font-medium text-foreground">Drop a QR image here or click to browse</p>
                      <p className="text-[11px] sm:text-[10px] text-muted-foreground">PNG, JPG, WebP, GIF, BMP — QR code will be decoded automatically</p>
                    </div>
                  </div>
                )}
              </motion.div>

              {/* Show decoded content info */}
              {uploadedPreview && plaintext && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200/50 dark:border-emerald-900/30 p-2.5"
                >
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                      {detectContentType(plaintext).icon} {detectContentType(plaintext).label} detected
                    </p>
                    <p className="text-[11px] sm:text-[10px] text-emerald-600/70 dark:text-emerald-400/70 truncate">
                      {plaintext.length > 80 ? plaintext.slice(0, 80) + '...' : plaintext}
                    </p>
                  </div>
                  <Badge variant="secondary" className="text-[10px] sm:text-[9px] shrink-0">{plaintext.length} chars</Badge>
                </motion.div>
              )}
            </TabsContent>

            <TabsContent value="type" className="mt-3">
              <Textarea
                placeholder="Enter URL, text, WiFi credentials, vCard data... anything you want to password-protect"
                value={plaintext}
                onChange={(e) => setPlaintext(e.target.value)}
                className="min-h-[100px] resize-y text-sm"
                maxLength={5000}
              />
            </TabsContent>
          </Tabs>

          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">{plaintext.length} / {maxLength} characters</span>
            {isOverLimit && (
              <Badge variant="destructive" className="text-[11px] sm:text-[10px] gap-1">
                <AlertTriangle className="h-3 w-3" /> Too long for QR
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Password Section */}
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
              <Button variant="ghost" size="icon" className="h-9 w-9 sm:h-7 sm:w-7 min-w-[44px] sm:min-w-0 min-h-[44px] sm:min-h-0" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </Button>
              <Button variant="ghost" size="icon" className="h-9 w-9 sm:h-7 sm:w-7 min-w-[44px] sm:min-w-0 min-h-[44px] sm:min-h-0" onClick={handleCopyPassword} aria-label="Copy password">
                <Copy className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Password Strength Meter */}
          <AnimatePresence>
            {pwStrength && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="space-y-2">
                <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${pwStrength.percent}%` }} className="h-full rounded-full transition-colors" style={{ backgroundColor: pwStrength.color }} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium" style={{ color: pwStrength.color }}>{pwStrength.label}</span>
                  <span className="text-[11px] sm:text-[10px] text-muted-foreground">{pwStrength.entropy} bits entropy · {pwStrength.crackTime} to crack</span>
                </div>
                {pwStrength.suggestions.length > 0 && (
                  <div className="space-y-0.5">
                    {pwStrength.suggestions.map((s, i) => (
                      <p key={i} className="text-[11px] sm:text-[10px] text-amber-600 dark:text-amber-400">⚡ {s}</p>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Quick Generate */}
          <Button variant="outline" size="sm" onClick={handleGeneratePassword} className="w-full gap-2 text-xs">
            <Zap className="h-3.5 w-3.5 text-amber-500" />
            Generate Strong Password
            <RefreshCw className="h-3 w-3 ml-auto opacity-50" />
          </Button>

          <p className="text-[11px] sm:text-[10px] text-muted-foreground/70 leading-relaxed">
            💡 Save your password — it cannot be recovered. AES-256-GCM with 600K PBKDF2 iterations.
          </p>
        </div>
      </div>

      {/* Encrypt Button */}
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
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> {encryptError}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success */}
      <AnimatePresence>
        {encryptedPayload && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            className="rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/30 p-4 space-y-2">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded-full bg-emerald-500 flex items-center justify-center">
                <Check className="h-3.5 w-3.5 text-white" />
              </div>
              <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Encrypted Successfully</span>
            </div>
            <p className="text-[11px] sm:text-[10px] text-muted-foreground">
              Your QR code now contains an AES-256-GCM encrypted payload. Anyone scanning it will need the password to decrypt.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// DECRYPT TAB — Left Panel
// ═══════════════════════════════════════════════════════════════════════════════

function DecryptPanel() {
  const decryptInput = useProtectStore((s) => s.decryptInput);
  const setDecryptInput = useProtectStore((s) => s.setDecryptInput);
  const decryptPassword = useProtectStore((s) => s.decryptPassword);
  const setDecryptPassword = useProtectStore((s) => s.setDecryptPassword);
  const decryptedText = useProtectStore((s) => s.decryptedText);
  const setDecryptedText = useProtectStore((s) => s.setDecryptedText);
  const isDecrypting = useProtectStore((s) => s.isDecrypting);
  const setIsDecrypting = useProtectStore((s) => s.setIsDecrypting);
  const decryptError = useProtectStore((s) => s.decryptError);
  const setDecryptError = useProtectStore((s) => s.setDecryptError);

  const [showPassword, setShowPassword] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isDecoding, setIsDecoding] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isValidPayload = isEncryptedPayload(decryptInput.trim());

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
      console.warn('[QRProtectApp] copy decrypted text failed:', error);
      toast.error('Failed to copy');
    }
  }, [decryptedText]);

  return (
    <div className="flex flex-col gap-4">
      {/* Upload or Paste */}
      <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border/30">
          <Upload className="h-3.5 w-3.5 text-primary dark:text-foreground" />
          <span className="text-xs font-semibold">Encrypted QR Data</span>
        </div>
        <div className="p-4 space-y-3">
          <input ref={fileInputRef} type="file" accept={ACCEPTED_EXTENSIONS} className="hidden" onChange={handleFileChange} />

          {/* Drag & Drop Zone for Decrypt */}
          <motion.div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => !isDecoding && fileInputRef.current?.click()}
            className={`
              relative cursor-pointer rounded-xl border-2 border-dashed p-4
              transition-all duration-200 text-center
              ${isDragOver
                ? 'border-primary bg-primary/5 dark:bg-primary/10 scale-[1.02]'
                : 'border-border/60 hover:border-primary/60 hover:bg-muted/30'
              }
              ${isDecoding ? 'pointer-events-none opacity-60' : ''}
            `}
          >
            {isDecoding ? (
              <div className="flex flex-col items-center gap-2">
                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}>
                  <RefreshCw className="h-6 w-6 text-primary dark:text-foreground" />
                </motion.div>
                <p className="text-xs text-muted-foreground">Decoding QR code...</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1.5">
                <div className="h-9 w-9 rounded-full bg-primary/10 dark:bg-primary/20 flex items-center justify-center">
                  <ImagePlus className="h-4 w-4 text-primary dark:text-foreground" />
                </div>
                <p className="text-xs font-medium text-foreground">Drop encrypted QR image or click to browse</p>
                <p className="text-[10px] sm:text-[9px] text-muted-foreground">PNG, JPG, WebP, GIF, BMP</p>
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
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PASSGEN TAB — Left Panel
// ═══════════════════════════════════════════════════════════════════════════════

function PassGenPanel() {
  const generatedPassword = useProtectStore((s) => s.generatedPassword);
  const setGeneratedPassword = useProtectStore((s) => s.setGeneratedPassword);
  const pwLength = useProtectStore((s) => s.pwLength);
  const setPwLength = useProtectStore((s) => s.setPwLength);
  const pwCharsets = useProtectStore((s) => s.pwCharsets);
  const setPwCharsets = useProtectStore((s) => s.setPwCharsets);

  const [copied, setCopied] = useState(false);
  const [strength, setStrength] = useState<PasswordStrength | null>(null);

  const handleGenerate = useCallback(() => {
    const result = generatePassword({
      length: pwLength,
      charsets: pwCharsets as Record<CharsetKey, boolean>,
    });
    setGeneratedPassword(result.password);
    setStrength(result.strength);
  }, [pwLength, pwCharsets, setGeneratedPassword]);

  const handleCopy = useCallback(async () => {
    if (!generatedPassword) return;
    try {
      await navigator.clipboard.writeText(generatedPassword);
      setCopied(true);
      toast.success('Password copied');
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.warn('[QRProtectApp] copy generated password failed:', error);
      toast.error('Failed to copy');
    }
  }, [generatedPassword]);

  const handleCharsetToggle = useCallback(
    (key: CharsetKey) => {
      const current = { ...pwCharsets };
      const activeCount = Object.values(current).filter(Boolean).length;
      if (current[key] && activeCount <= 1) {
        toast.error('At least one character type must be selected');
        return;
      }
      current[key] = !current[key];
      setPwCharsets(current);
    },
    [pwCharsets, setPwCharsets]
  );

  const handleUsePassword = useCallback(() => {
    if (!generatedPassword) return;
    useProtectStore.getState().setEncryptPassword(generatedPassword);
    useProtectStore.getState().setActiveTab('encrypt');
    toast.success('Password applied to Encrypt tab');
  }, [generatedPassword]);

  const StrengthIcon = strength
    ? strength.score >= 4
      ? ShieldCheck
      : strength.score >= 3
        ? Shield
        : strength.score >= 2
          ? ShieldAlert
          : ShieldX
    : ShieldX;

  return (
    <div className="flex flex-col gap-4">
      {/* Generated Password Display */}
      <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border/30">
          <KeyRound className="h-3.5 w-3.5 text-primary dark:text-foreground" />
          <span className="text-xs font-semibold">Generated Password</span>
        </div>
        <div className="p-4 space-y-3">
          <div className="relative">
            <div className="rounded-lg border border-border bg-muted/30 p-3 pr-20 min-h-[44px] flex items-center">
              <code className="text-sm font-mono break-all select-all leading-relaxed">
                {generatedPassword || 'Click Generate to create a password'}
              </code>
            </div>
            <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
              <Button variant="ghost" size="icon" className="h-9 w-9 sm:h-7 sm:w-7 min-w-[44px] sm:min-w-0 min-h-[44px] sm:min-h-0" onClick={handleCopy} disabled={!generatedPassword}>
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </Button>
              <Button variant="ghost" size="icon" className="h-9 w-9 sm:h-7 sm:w-7 min-w-[44px] sm:min-w-0 min-h-[44px] sm:min-h-0" onClick={handleGenerate}>
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Strength Meter */}
          <AnimatePresence>
            {strength && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-2">
                <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${strength.percent}%` }} className="h-full rounded-full transition-colors" style={{ backgroundColor: strength.color }} />
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <StrengthIcon className="h-3.5 w-3.5" style={{ color: strength.color }} />
                    <span className="text-xs font-medium" style={{ color: strength.color }}>{strength.label}</span>
                  </div>
                  <span className="text-[10px] text-muted-foreground">{strength.entropy} bits · {strength.crackTime} to crack</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Configuration */}
      <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
        <div className="flex items-center px-4 py-2.5 border-b border-border/30">
          <span className="text-xs font-semibold">Configuration</span>
        </div>
        <div className="p-4 space-y-5">
          {/* Length Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Length</Label>
              <Badge variant="secondary" className="text-[10px] tabular-nums px-1.5">{pwLength}</Badge>
            </div>
            <Slider value={[pwLength]} onValueChange={([v]) => setPwLength(v)} min={4} max={64} step={1} className="w-full" />
            <div className="flex justify-between text-[10px] sm:text-[9px] text-muted-foreground/50">
              <span>4</span><span>16</span><span>32</span><span>64</span>
            </div>
          </div>

          {/* Charset Toggles */}
          <div className="space-y-2">
            <Label className="text-xs">Character Types</Label>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(CHARSET_LABELS) as CharsetKey[]).map((key) => (
                <button
                  key={key}
                  onClick={() => handleCharsetToggle(key)}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-all active:scale-95 ${
                    pwCharsets[key]
                      ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                      : 'border-border/50 bg-muted/20 text-muted-foreground'
                  }`}
                >
                  <div className={`h-5 w-5 sm:h-4 sm:w-4 rounded border flex items-center justify-center text-[10px] sm:text-[8px] transition-colors ${
                    pwCharsets[key] ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-border'
                  }`}>
                    {pwCharsets[key] && <Check className="h-2.5 w-2.5" />}
                  </div>
                  <span className="font-mono text-[11px] sm:text-[10px]">{CHARSET_LABELS[key]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Presets */}
      <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
        <div className="flex items-center px-4 py-2.5 border-b border-border/30">
          <span className="text-xs font-semibold">Quick Presets</span>
        </div>
        <div className="p-3">
          <div className="grid grid-cols-1 gap-1.5">
            {PASSWORD_PRESETS.map((preset) => (
              <button
                key={preset.name}
                onClick={() => {
                  setPwLength(preset.options.length);
                  setPwCharsets(preset.options.charsets as Record<string, boolean>);
                }}
                className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2 text-left hover:bg-accent/50 transition-all active:scale-[0.98]"
              >
                <div>
                  <span className="text-xs font-medium">{preset.name}</span>
                  <span className="text-[11px] sm:text-[10px] text-muted-foreground ml-2">{preset.description}</span>
                </div>
                <Zap className="h-3 w-3 text-amber-500 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <Button onClick={handleGenerate} className="flex-1 gap-2 bg-primary text-primary-foreground">
          <RefreshCw className="h-3.5 w-3.5" /> Generate
        </Button>
        <Button variant="outline" onClick={handleUsePassword} disabled={!generatedPassword} className="flex-1 gap-2">
          <Shield className="h-3.5 w-3.5" /> Use for Encrypt
        </Button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// BULK TAB — Left Panel
// ═══════════════════════════════════════════════════════════════════════════════

function BulkEncryptPanel() {
  const bulkItems = useProtectStore((s) => s.bulkItems);
  const setBulkItems = useProtectStore((s) => s.setBulkItems);
  const addBulkItem = useProtectStore((s) => s.addBulkItem);
  const removeBulkItem = useProtectStore((s) => s.removeBulkItem);
  const updateBulkItem = useProtectStore((s) => s.updateBulkItem);
  const bulkPassword = useProtectStore((s) => s.bulkPassword);
  const setBulkPassword = useProtectStore((s) => s.setBulkPassword);
  const useSamePassword = useProtectStore((s) => s.useSamePassword);
  const setUseSamePassword = useProtectStore((s) => s.setUseSamePassword);
  const isBulkProcessing = useProtectStore((s) => s.isBulkProcessing);
  const setIsBulkProcessing = useProtectStore((s) => s.setIsBulkProcessing);
  const bulkProgress = useProtectStore((s) => s.bulkProgress);
  const setBulkProgress = useProtectStore((s) => s.setBulkProgress);

  const [csvMode, setCsvMode] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [isDecodingBulk, setIsDecodingBulk] = useState(false);
  const [decodeProgress, setDecodeProgress] = useState({ current: 0, total: 0 });
  const bulkFileInputRef = useRef<HTMLInputElement>(null);

  const addItem = useCallback(() => {
    const item: BulkItem = {
      id: crypto.randomUUID(),
      data: '',
      password: '',
      label: `Item ${bulkItems.length + 1}`,
      status: 'pending',
    };
    addBulkItem(item);
  }, [bulkItems.length, addBulkItem]);

  const processBulkFiles = useCallback(
    async (files: FileList | File[]) => {
      const imageFiles = Array.from(files).filter((f) => ACCEPTED_IMAGE_TYPES.includes(f.type));
      if (imageFiles.length === 0) {
        toast.error('No supported image files found. Use PNG, JPG, WebP, GIF, or BMP.');
        return;
      }
      setIsDecodingBulk(true);
      setDecodeProgress({ current: 0, total: imageFiles.length });
      const newItems: BulkItem[] = [];
      let successCount = 0;
      let failCount = 0;

      for (let i = 0; i < imageFiles.length; i++) {
        const file = imageFiles[i];
        setDecodeProgress({ current: i + 1, total: imageFiles.length });
        try {
          const decoded = await decodeQRFromFile(file);
          if (decoded) {
            const { label, icon } = detectContentType(decoded);
            const displayData = decoded.length > 50 ? decoded.slice(0, 50) + '...' : decoded;
            newItems.push({ id: crypto.randomUUID(), data: decoded, password: '', label: `${icon} ${label}: ${displayData}`, status: 'pending' });
            successCount++;
          } else {
            failCount++;
          }
        } catch (error) {
          console.warn('[QRProtectApp] bulk decode entry failed:', error);
          failCount++;
        }
      }

      if (newItems.length > 0) setBulkItems([...bulkItems, ...newItems]);
      setIsDecodingBulk(false);
      setDecodeProgress({ current: 0, total: 0 });

      if (successCount > 0 && failCount === 0) toast.success(`${successCount} QR code${successCount > 1 ? 's' : ''} decoded and added`);
      else if (successCount > 0 && failCount > 0) toast.warning(`${successCount} decoded, ${failCount} failed — make sure images contain clear QR codes`);
      else toast.error('No QR codes could be decoded from the uploaded images');
    },
    [bulkItems, setBulkItems]
  );

  const handleBulkFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) await processBulkFiles(files);
      if (bulkFileInputRef.current) bulkFileInputRef.current.value = '';
    },
    [processBulkFiles]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setIsDragOver(true); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setIsDragOver(false); }, []);

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault(); e.stopPropagation(); setIsDragOver(false);
      const files = e.dataTransfer.files;
      if (files && files.length > 0) await processBulkFiles(files);
    },
    [processBulkFiles]
  );

  const handleProcessAll = useCallback(async () => {
    if (bulkItems.length === 0) { toast.error('Add items to process'); return; }
    const pendingItems = bulkItems.filter((i) => i.status === 'pending' || i.status === 'error');
    if (pendingItems.length === 0) { toast.info('All items already processed'); return; }
    setIsBulkProcessing(true);
    setBulkProgress(0);
    let completed = 0;

    for (const item of pendingItems) {
      if (!item.data.trim()) {
        updateBulkItem(item.id, { status: 'error', error: 'Empty content' });
        completed++;
        setBulkProgress(Math.round((completed / pendingItems.length) * 100));
        continue;
      }
      const password = useSamePassword ? bulkPassword : item.password;
      if (!password) {
        updateBulkItem(item.id, { status: 'error', error: 'No password set' });
        completed++;
        setBulkProgress(Math.round((completed / pendingItems.length) * 100));
        continue;
      }
      updateBulkItem(item.id, { status: 'encrypting' });
      try {
        const result = await encrypt(item.data, password);
        if (result.success && result.payload) {
          updateBulkItem(item.id, { status: 'done', encryptedPayload: result.payload });
        } else {
          updateBulkItem(item.id, { status: 'error', error: result.error ?? 'Failed' });
        }
      } catch (err) {
        updateBulkItem(item.id, { status: 'error', error: err instanceof Error ? err.message : 'Failed' });
      }
      completed++;
      setBulkProgress(Math.round((completed / pendingItems.length) * 100));
    }

    setIsBulkProcessing(false);
    const doneCount = bulkItems.filter((i) => i.status === 'done').length;
    toast.success(`Bulk encryption complete: ${doneCount} / ${bulkItems.length} items`);
  }, [bulkItems, bulkPassword, useSamePassword, setIsBulkProcessing, setBulkProgress, updateBulkItem]);

  const handleParseCSV = useCallback(() => {
    if (!csvText.trim()) { toast.error('Paste CSV data first'); return; }
    const lines = csvText.trim().split('\n');
    const newItems: BulkItem[] = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const parts = trimmed.includes('\t') ? trimmed.split('\t') : trimmed.split(',');
      const data = parts.length >= 2 ? parts[1].trim() : parts[0].trim();
      const label = parts.length >= 2 ? parts[0].trim() : `Item ${newItems.length + 1}`;
      const password = parts.length >= 3 ? parts[2].trim() : '';
      if (data) newItems.push({ id: crypto.randomUUID(), data, password, label, status: 'pending' });
    }
    if (newItems.length > 0) {
      setBulkItems([...bulkItems, ...newItems]);
      setCsvText('');
      setCsvMode(false);
      toast.success(`Added ${newItems.length} items from CSV`);
    } else {
      toast.error('No valid items found');
    }
  }, [csvText, bulkItems, setBulkItems]);

  const doneCount = bulkItems.filter((i) => i.status === 'done').length;
  const errorCount = bulkItems.filter((i) => i.status === 'error').length;

  return (
    <div className="flex flex-col gap-4">
      {/* Bulk Settings */}
      <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border/30">
          <Layers className="h-3.5 w-3.5 text-amber-500" />
          <span className="text-xs font-semibold">Bulk Encryption</span>
          <Badge variant="secondary" className="text-[10px] sm:text-[9px] ml-auto">{bulkItems.length} items</Badge>
        </div>
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-xs">Use same password for all</Label>
            <Switch checked={useSamePassword} onCheckedChange={setUseSamePassword} />
          </div>
          {useSamePassword && (
            <Input placeholder="Enter password for all items" value={bulkPassword} onChange={(e) => setBulkPassword(e.target.value)} className="text-sm" type="password" />
          )}
        </div>
      </div>

      {/* Upload QR Images */}
      <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border/30">
          <ImagePlus className="h-3.5 w-3.5 text-primary dark:text-foreground" />
          <span className="text-xs font-semibold">Upload QR Images</span>
        </div>
        <div className="p-4">
          <input ref={bulkFileInputRef} type="file" accept={ACCEPTED_EXTENSIONS} multiple className="hidden" onChange={handleBulkFileChange} />
          <motion.div
            onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
            onClick={() => !isDecodingBulk && bulkFileInputRef.current?.click()}
            className={`
              relative cursor-pointer rounded-xl border-2 border-dashed p-5
              transition-all duration-200 text-center
              ${isDragOver ? 'border-amber-500 bg-amber-50/50 dark:bg-amber-950/20 scale-[1.02]' : 'border-border/60 hover:border-amber-400/60 hover:bg-muted/30'}
              ${isDecodingBulk ? 'pointer-events-none opacity-60' : ''}
            `}
          >
            {isDecodingBulk ? (
              <div className="flex flex-col items-center gap-3">
                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}>
                  <RefreshCw className="h-8 w-8 text-amber-500" />
                </motion.div>
                <div className="space-y-1.5 w-full max-w-[200px]">
                  <Progress value={(decodeProgress.current / decodeProgress.total) * 100} className="h-1.5" />
                  <p className="text-xs text-muted-foreground">Decoding {decodeProgress.current} / {decodeProgress.total}...</p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <div className="h-12 w-12 rounded-full bg-amber-100 dark:bg-amber-950/40 flex items-center justify-center">
                  <FileImageLucide className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-foreground">Drop multiple QR images or click to browse</p>
                  <p className="text-[10px] text-muted-foreground">Each image will be decoded and added as a separate item</p>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>

      {/* Items List */}
      <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-border/30">
          <span className="text-xs font-semibold">Items</span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" onClick={() => setCsvMode(!csvMode)} className="text-[10px] h-7 gap-1">
              <Upload className="h-3 w-3" /> CSV
            </Button>
            <Button variant="outline" size="sm" onClick={addItem} className="text-[10px] h-7 gap-1">
              <Plus className="h-3 w-3" /> Add
            </Button>
          </div>
        </div>
        <div className="p-4 space-y-2">
          <AnimatePresence>
            {csvMode && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="space-y-2">
                <Textarea placeholder="Paste CSV data: label,content,password (one per line)" value={csvText} onChange={(e) => setCsvText(e.target.value)} className="min-h-[80px] text-xs font-mono" />
                <Button size="sm" onClick={handleParseCSV} className="w-full text-xs gap-1"><Upload className="h-3 w-3" /> Import CSV</Button>
              </motion.div>
            )}
          </AnimatePresence>

          {bulkItems.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Layers className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p className="text-xs">No items yet. Upload QR images, add items, or import from CSV.</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {bulkItems.map((item) => (
                <div key={item.id} className="rounded-lg border border-border/40 p-2.5 space-y-2">
                  <div className="flex items-center gap-2">
                    <Input placeholder="Label" value={item.label} onChange={(e) => updateBulkItem(item.id, { label: e.target.value })} className="h-7 text-xs flex-1" />
                    <div className="shrink-0">
                      {item.status === 'done' && <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-0 text-[10px] sm:text-[9px] gap-0.5"><Check className="h-2.5 w-2.5" /> Done</Badge>}
                      {item.status === 'encrypting' && <Badge className="bg-primary/10 text-primary dark:bg-primary/20 dark:text-foreground border-0 text-[10px] sm:text-[9px] gap-0.5"><RefreshCw className="h-2.5 w-2.5 animate-spin" /> Working</Badge>}
                      {item.status === 'error' && <Badge className="bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300 border-0 text-[10px] sm:text-[9px] gap-0.5"><AlertTriangle className="h-2.5 w-2.5" /> Error</Badge>}
                    </div>
                    <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={() => removeBulkItem(item.id)}>
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                  <Input placeholder="Content to encrypt" value={item.data} onChange={(e) => updateBulkItem(item.id, { data: e.target.value })} className="h-7 text-xs" />
                  {!useSamePassword && (
                    <Input placeholder="Password for this item" value={item.password} onChange={(e) => updateBulkItem(item.id, { password: e.target.value })} className="h-7 text-xs" type="password" />
                  )}
                  {item.error && <p className="text-[10px] text-red-600 dark:text-red-400">{item.error}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Progress */}
      <AnimatePresence>
        {(isBulkProcessing || bulkProgress > 0) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-1.5">
            <Progress value={bulkProgress} className="h-2" />
            <p className="text-[10px] text-muted-foreground text-center">
              {isBulkProcessing ? `Processing... ${bulkProgress}%` : `Complete: ${doneCount} done, ${errorCount} errors`}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Process Button */}
      <Button
        onClick={handleProcessAll}
        disabled={isBulkProcessing || bulkItems.length === 0}
        className="w-full h-12 text-sm font-semibold gap-2 bg-primary text-primary-foreground shadow-lg shadow-primary/25 disabled:opacity-50"
        size="lg"
      >
        {isBulkProcessing ? (
          <>
            <RefreshCw className="h-4 w-4 animate-spin" /> Encrypting... {bulkProgress}%
          </>
        ) : (
          <>
            <Shield className="h-4 w-4" /> Encrypt All ({bulkItems.length} items)
          </>
        )}
      </Button>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// RIGHT PANELS
// ═══════════════════════════════════════════════════════════════════════════════

// ─── QR Preview Panel (Encrypt tab right) ──────────────────────────────────────

function QRPreviewPanel() {
  const encryptedPayload = useProtectStore((s) => s.encryptedPayload);
  const qrCustomization = useProtectStore((s) => s.qrCustomization);
  const previewDataUrl = useProtectStore((s) => s.previewDataUrl);
  const setPreviewDataUrl = useProtectStore((s) => s.setPreviewDataUrl);
  const isGeneratingPreview = useProtectStore((s) => s.isGeneratingPreview);
  const setIsGeneratingPreview = useProtectStore((s) => s.setIsGeneratingPreview);
  const downloadFormat = useProtectStore((s) => s.downloadFormat);
  const setDownloadFormat = useProtectStore((s) => s.setDownloadFormat);
  const isDownloading = useProtectStore((s) => s.isDownloading);
  const setIsDownloading = useProtectStore((s) => s.setIsDownloading);

  const lastPayloadRef = useRef<string>('');
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  // Live QR preview generation with debounce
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
        console.warn('[QRProtectApp] preview generation failed:', error);
        // Preview generation failed silently
      } finally {
        setIsGeneratingPreview(false);
      }
    }, 150);
    return () => clearTimeout(debounceRef.current);
  }, [encryptedPayload, qrCustomization, setPreviewDataUrl, setIsGeneratingPreview]);

  const handleDownload = useCallback(async () => {
    if (!encryptedPayload) return;
    setIsDownloading(true);
    try {
      const QRCode = (await import('qrcode')).default;
      const filename = `qr-protected-${Date.now()}`;
      const opts = {
        errorCorrectionLevel: qrCustomization.errorCorrection as 'L' | 'M' | 'Q' | 'H',
        margin: qrCustomization.margin,
        color: {
          dark: qrCustomization.fgColor,
          light: qrCustomization.bgColor === 'transparent' ? '#ffffff' : qrCustomization.bgColor,
        },
      };

      switch (downloadFormat) {
        case 'png': {
          const dataUrl = await QRCode.toDataURL(encryptedPayload, { ...opts, width: qrCustomization.size });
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
          const dataUrl = await QRCode.toDataURL(encryptedPayload, { ...opts, width: qrCustomization.size });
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
          const canvas = await QRCode.toCanvas(encryptedPayload, { ...opts, width: qrCustomization.size, color: { ...opts.color, light: '#ffffff' } });
          canvas.toBlob((blob) => { if (blob) downloadBlob(blob, `${filename}.jpg`); }, 'image/jpeg', 0.92);
          break;
        }
        case 'webp': {
          const canvas = await QRCode.toCanvas(encryptedPayload, { ...opts, width: qrCustomization.size });
          canvas.toBlob((blob) => { if (blob) downloadBlob(blob, `${filename}.webp`); }, 'image/webp', 0.9);
          break;
        }
        case 'eps': {
          const svgString = await QRCode.toString(encryptedPayload, { ...opts, type: 'svg' });
          const epsContent = `%!PS-Adobe-3.0 EPSF-3.0\n%%Title: ${filename}\n%%Creator: QREndless\n%%BoundingBox: 0 0 ${qrCustomization.size} ${qrCustomization.size}\n%%EndComments\n\n${svgToEpsFragment(svgString, qrCustomization.size)}\n%%EOF`;
          downloadBlob(new Blob([epsContent], { type: 'application/postscript' }), `${filename}.eps`);
          break;
        }
      }
      toast.success(`Downloaded as ${downloadFormat.toUpperCase()}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Download failed');
    } finally {
      setIsDownloading(false);
    }
  }, [encryptedPayload, qrCustomization, downloadFormat, setIsDownloading]);

  return (
    <div className="flex flex-col gap-3">
      {/* QR Preview Card */}
      <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border/30">
          <Lock className="h-3.5 w-3.5 text-emerald-500" />
          <span className="text-xs font-semibold">Protected QR Preview</span>
          {isGeneratingPreview && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground ml-1" />}
        </div>
        <div className="flex items-center justify-center bg-[length:16px_16px] bg-[linear-gradient(45deg,#80808012_25%,transparent_25%,transparent_75%,#80808012_75%,#80808012),linear-gradient(45deg,#80808012_25%,transparent_25%,transparent_75%,#80808012_75%,#80808012)] bg-[0_0,8px_8px] p-4 min-h-[200px]">
          {previewDataUrl ? (
            <motion.img key={previewDataUrl} src={previewDataUrl} alt="Encrypted QR Code"
              className="max-w-full max-h-[260px] rounded-lg" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3 }} />
          ) : (
            <div className="text-center text-muted-foreground">
              <Lock className="h-10 w-10 mx-auto mb-2 opacity-20" />
              <p className="text-xs">Encrypt content to see QR preview</p>
            </div>
          )}
        </div>
        {encryptedPayload && (
          <div className="flex items-center justify-center gap-2 py-2 border-t border-border/20">
            <span className="text-[10px] sm:text-[9px] text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded">AES-256-GCM</span>
            <span className="text-[10px] sm:text-[9px] text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded">{qrCustomization.errorCorrection} ECC</span>
            <span className="text-[10px] sm:text-[9px] text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded">{qrCustomization.size}px</span>
          </div>
        )}
      </div>

      {/* Format Selection */}
      <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
        <div className="flex items-center px-4 py-2 border-b border-border/30">
          <span className="text-[11px] font-semibold">Export Format</span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 p-3">
          {FORMAT_OPTIONS.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setDownloadFormat(id)}
              className={`flex flex-col items-center gap-1 rounded-lg border px-2 py-2 transition-all active:scale-95 ${
                downloadFormat === id
                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                  : 'border-border/50 hover:bg-accent/50 text-muted-foreground'
              }`}>
              <Icon className="h-3.5 w-3.5" />
              <span className="text-[10px] sm:text-[9px] font-medium">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Design File (Save / Load JSON) ──
          Universal shared component — saves protect settings (QR
          customization, format, password) as a re-loadable .json file.
          100% browser-based, zero server calls. Same format as every other
          tool, so designs are portable. */}
      <DesignJsonButtons
        store={useProtectStore}
        saveDisabled={!encryptedPayload}
        filename="qrendless-protect"
        label="Protect"
        className="grid grid-cols-2 gap-1 sm:gap-1.5"
      />

      {/* Download Button */}
      <Button
        onClick={handleDownload}
        disabled={!encryptedPayload || isDownloading}
        className="w-full h-11 text-sm font-semibold gap-2 bg-primary text-primary-foreground shadow-lg shadow-primary/25 disabled:opacity-40"
      >
        {isDownloading ? (
          <><Loader2 className="h-4 w-4 animate-spin" /> Downloading...</>
        ) : (
          <><Download className="h-4 w-4" /> Download {downloadFormat.toUpperCase()}</>
        )}
      </Button>
    </div>
  );
}

// ─── QR Customization Panel (Encrypt tab right) ────────────────────────────────

function QRCustomizationPanel() {
  const qrCustomization = useProtectStore((s) => s.qrCustomization);
  const setQRCustomization = useProtectStore((s) => s.setQRCustomization);

  const handleBgChange = useCallback((value: string) => { setQRCustomization({ bgColor: value }); }, [setQRCustomization]);

  return (
    <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border/30">
        <Palette className="h-3.5 w-3.5 text-pink-500" />
        <span className="text-xs font-semibold">QR Customization</span>
      </div>
      <div className="p-4 space-y-4">
        {/* Resolution */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs">Resolution</Label>
            <Badge variant="secondary" className="text-[10px] sm:text-[9px] tabular-nums px-1.5">{qrCustomization.size}px</Badge>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {SIZE_PRESETS.map((preset) => (
              <button key={preset.value} onClick={() => setQRCustomization({ size: preset.value })}
                className={`rounded-md border px-2 py-2.5 sm:py-1.5 text-[11px] sm:text-[10px] font-medium transition-all active:scale-95 ${
                  qrCustomization.size === preset.value
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                    : 'border-border/50 hover:bg-accent/50 text-muted-foreground'
                }`}>
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Error Correction */}
        <div className="space-y-2">
          <Label className="text-xs">Error Correction</Label>
          <div className="grid grid-cols-2 gap-1">
            {ECC_OPTIONS.map((opt) => (
              <button key={opt.level} onClick={() => setQRCustomization({ errorCorrection: opt.level })}
                className={`rounded-md border px-2 py-1.5 text-left transition-all active:scale-95 ${
                  qrCustomization.errorCorrection === opt.level
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30'
                    : 'border-border/50 hover:bg-accent/50'
                }`}>
                <div className="flex items-center gap-1.5">
                  <span className={`text-[11px] sm:text-[10px] font-bold ${qrCustomization.errorCorrection === opt.level ? 'text-emerald-700 dark:text-emerald-300' : 'text-muted-foreground'}`}>{opt.level}</span>
                  <span className="text-[10px] sm:text-[9px] text-muted-foreground">{opt.percent}</span>
                </div>
                <span className="text-[10px] sm:text-[8px] text-muted-foreground/70">{opt.desc}</span>
              </button>
            ))}
          </div>
          <p className="text-[10px] sm:text-[9px] text-amber-600 dark:text-amber-400">⚡ Use H (High) for password-protected QRs — better scan reliability after encryption</p>
        </div>

        {/* Colors */}
        <div className="space-y-2">
          <Label className="text-xs">Colors</Label>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <span className="text-[11px] sm:text-[10px] text-muted-foreground">Foreground</span>
              <div className="flex items-center gap-1.5">
                <input type="color" value={qrCustomization.fgColor} onChange={(e) => setQRCustomization({ fgColor: e.target.value })} className="h-10 w-10 sm:h-7 sm:w-7 rounded border border-border/50 cursor-pointer" />
                <Input value={qrCustomization.fgColor} onChange={(e) => setQRCustomization({ fgColor: e.target.value })} className="h-10 sm:h-7 text-[11px] sm:text-[10px] font-mono flex-1" />
              </div>
            </div>
            <div className="space-y-1">
              <span className="text-[11px] sm:text-[10px] text-muted-foreground">Background</span>
              <div className="flex items-center gap-1.5">
                <input type="color" value={qrCustomization.bgColor === 'transparent' ? '#ffffff' : qrCustomization.bgColor} onChange={(e) => handleBgChange(e.target.value)} className="h-10 w-10 sm:h-7 sm:w-7 rounded border border-border/50 cursor-pointer" />
                <Input value={qrCustomization.bgColor} onChange={(e) => handleBgChange(e.target.value)} className="h-10 sm:h-7 text-[11px] sm:text-[10px] font-mono flex-1" placeholder="#ffffff or transparent" />
              </div>
            </div>
          </div>
        </div>

        {/* Margin */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs">Margin (quiet zone)</Label>
            <Badge variant="secondary" className="text-[10px] sm:text-[9px] tabular-nums px-1.5">{qrCustomization.margin} modules</Badge>
          </div>
          <Slider value={[qrCustomization.margin]} onValueChange={([v]) => setQRCustomization({ margin: v })} min={0} max={8} step={1} />
        </div>
      </div>
    </div>
  );
}

// ─── Bulk QR Preview Panel (Bulk tab right) ────────────────────────────────────

function BulkQRCard({ item, qrCustomization }: { item: { id: string; label: string; encryptedPayload?: string }; qrCustomization: QRCustomization }) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!item.encryptedPayload) return;
    let cancelled = false;
    (async () => {
      try {
        const QRCode = (await import('qrcode')).default;
        const url = await QRCode.toDataURL(item.encryptedPayload, {
          width: 256,
          margin: qrCustomization.margin,
          errorCorrectionLevel: qrCustomization.errorCorrection,
          color: { dark: qrCustomization.fgColor, light: qrCustomization.bgColor === 'transparent' ? '#ffffff' : qrCustomization.bgColor },
        });
        if (!cancelled) { setDataUrl(url); setLoading(false); }
      } catch {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [item.encryptedPayload, qrCustomization]);

  const handleDownload = useCallback(() => {
    if (!dataUrl) return;
    downloadDataUrl(dataUrl, `${item.label || 'qr-protected'}.png`);
  }, [dataUrl, item.label]);

  return (
    <div className="rounded-lg border border-border/30 p-2 space-y-1.5 text-center bg-background/60">
      {loading ? (
        <div className="h-[80px] flex items-center justify-center">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-emerald-500" />
        </div>
      ) : dataUrl ? (
        <Image src={dataUrl} alt={`QR: ${item.label}`} width={512} height={512} unoptimized={true} className="w-full aspect-square rounded-md" />
      ) : (
        <div className="h-[80px] flex items-center justify-center text-xs text-red-500">Failed</div>
      )}
      <p className="text-[10px] font-medium truncate">{item.label}</p>
      <Button variant="outline" size="sm" onClick={handleDownload} className="w-full text-[10px] sm:text-[9px] min-h-[44px] h-11 sm:h-6">PNG</Button>
    </div>
  );
}

function BulkQRPreviewPanel() {
  const bulkItems = useProtectStore((s) => s.bulkItems);
  const qrCustomization = useProtectStore((s) => s.qrCustomization);
  const doneItems = bulkItems.filter((i) => i.status === 'done' && i.encryptedPayload);

  if (doneItems.length === 0) {
    return (
      <div className="rounded-xl border border-border/40 bg-muted/10 flex items-center justify-center min-h-[300px]">
        <div className="text-center text-muted-foreground">
          <Layers className="h-10 w-10 mx-auto mb-2 opacity-20" />
          <p className="text-xs">Encrypt items to see QR previews here</p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border/30">
        <span className="text-xs font-semibold">Encrypted QR Codes</span>
        <Badge variant="secondary" className="text-[10px] sm:text-[9px]">{doneItems.length} ready</Badge>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 max-h-[400px] overflow-y-auto">
        {doneItems.map((item) => (
          <BulkQRCard key={item.id} item={item} qrCustomization={qrCustomization} />
        ))}
      </div>
    </div>
  );
}

// ─── Decrypt Info Panel (Decrypt tab right) ────────────────────────────────────

function DecryptInfoPanel() {
  return (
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
            <div className="h-5 w-5 rounded-full bg-primary/10 dark:bg-primary/20 flex items-center justify-center shrink-0">
              <span className="text-[10px] sm:text-[9px] font-bold text-primary dark:text-foreground">{item.step}</span>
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
  );
}

// ─── Password Info Panel (PassGen tab right) ───────────────────────────────────

function PasswordInfoPanel() {
  return (
    <div className="rounded-xl border border-border/40 bg-muted/10 p-5 max-w-md mx-auto w-full">
      <div className="flex items-center gap-2 mb-3">
        <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
          <KeyRound className="h-4 w-4 text-primary-foreground" />
        </div>
        <span className="text-sm font-bold">Cryptographic Security</span>
      </div>
      <div className="space-y-2">
        {[
          'All randomness from crypto.getRandomValues() — no Math.random()',
          'Rejection sampling for uniform distribution',
          'Fisher-Yates shuffle with crypto-grade randomness',
          'Entropy calculation: length × log₂(pool size)',
          'Crack time estimated at 10B guesses/second (GPU cluster)',
        ].map((text, i) => (
          <div key={i} className="flex items-start gap-2">
            <Shield className="h-3 w-3 text-emerald-500 shrink-0 mt-0.5" />
            <p className="text-xs text-muted-foreground">{text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// TAB CONTENT ROUTER
// ═══════════════════════════════════════════════════════════════════════════════

function TabContent() {
  const activeTab = useProtectStore((s) => s.activeTab);

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.15 }}
        className="flex-1 min-h-0 flex flex-col lg:flex-row gap-0 overflow-hidden"
      >
        {/* Left Panel: Form */}
        <div className="w-full lg:w-[420px] xl:w-[460px] shrink-0 overflow-y-auto scrollbar-none p-3 sm:p-4 lg:p-5 space-y-3 lg:space-y-4">
          {activeTab === 'encrypt' && <EncryptPanel />}
          {activeTab === 'decrypt' && <DecryptPanel />}
          {activeTab === 'password' && <PassGenPanel />}
          {activeTab === 'bulk' && <BulkEncryptPanel />}
        </div>

        {/* Divider */}
        <div className="hidden lg:block w-px bg-border/20 shrink-0" />

        {/* Right Panel: Preview + Customization / Info */}
        <div className="flex-1 min-w-0 overflow-y-auto scrollbar-none p-3 sm:p-4 lg:p-5 space-y-3 lg:space-y-4">
          {activeTab === 'encrypt' && (
            <>
              <QRPreviewPanel />
              <QRCustomizationPanel />
            </>
          )}
          {activeTab === 'bulk' && <BulkQRPreviewPanel />}
          {activeTab === 'decrypt' && <DecryptInfoPanel />}
          {activeTab === 'password' && <PasswordInfoPanel />}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN APP COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export default function QRProtectApp() {
  const activeTab = useProtectStore((s) => s.activeTab);
  const setActiveTab = useProtectStore((s) => s.setActiveTab);
  const resetAll = useProtectStore((s) => s.resetAll);
  const encryptedPayload = useProtectStore((s) => s.encryptedPayload);
  const decryptedText = useProtectStore((s) => s.decryptedText);
  const bulkItems = useProtectStore((s) => s.bulkItems);
  const [showReset, setShowReset] = useState(false);

  const currentTab = TABS.find((t) => t.id === activeTab) ?? TABS[0];
  const CurrentIcon = currentTab.icon;

  // Show SEO hero only in initial state — no encryption/decryption activity yet
  const isInitialState = !encryptedPayload && !decryptedText && bulkItems.length === 0;

  const handleReset = useCallback(() => {
    resetAll();
    setShowReset(false);
  }, [resetAll]);

  return (
    <PageErrorBoundary>
      <div className="flex-1 min-h-0 flex flex-col bg-background text-foreground overflow-hidden">
        {/* ─── SEO Hero H1 (initial state only) ─── */}
        {isInitialState && (
          <section className="py-8 sm:py-12 px-4 sm:px-6 bg-gradient-to-b from-background to-muted/30">
            <div className="mx-auto max-w-7xl text-center">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground mb-3">
                QR Code Password Protect
              </h1>
              <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
                Encrypt QR codes with AES-256 password protection. Only authorized viewers can scan. Bulk encryption, password generator, and decrypt tool included. 100% browser-based, no sign-up.
              </p>
            </div>
          </section>
        )}

        {/* ─── Tool Title Bar ─── */}
        <div className="shrink-0 px-3 sm:px-4 lg:px-5 pt-2 sm:pt-3 pb-1">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className={`h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-gradient-to-br ${currentTab.gradient} flex items-center justify-center shadow-lg transition-all duration-300`}>
              <CurrentIcon className="h-4 w-4 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm font-bold text-foreground">Encrypt QR Code</h2>
              <p className="text-[10px] sm:text-[9px] text-muted-foreground truncate">Encrypt, decrypt & secure QR codes</p>
            </div>
            <div className="flex-1" />
            <div className="hidden sm:flex items-center gap-1.5">
              <Badge variant="secondary" className="text-[10px] sm:text-[9px] gap-0.5 px-1.5">
                <Shield className="h-2.5 w-2.5 text-emerald-500" /> AES-256
              </Badge>
              <Badge variant="secondary" className="text-[10px] sm:text-[9px] gap-0.5 px-1.5">
                <Zap className="h-2.5 w-2.5 text-amber-500" /> Zero Server
              </Badge>
            </div>
            <UploadJsonButton
              store={useProtectStore}
              label="Protect"
              size="sm"
              className="text-[11px] sm:text-xs shrink-0"
            />
            {/* Reset button */}
            {!showReset ? (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" onClick={() => setShowReset(true)}
                      className="h-9 w-9 sm:h-7 sm:w-7 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 min-w-[44px] sm:min-w-0 min-h-[44px] sm:min-h-0">
                      <RotateCcw className="h-3.5 w-3.5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="text-xs">Reset all</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ) : (
              <div className="flex items-center gap-1">
                <Button variant="destructive" size="sm" onClick={handleReset} className="min-h-[44px] h-11 sm:h-6 text-[11px] sm:text-[10px] px-3 sm:px-2">Yes</Button>
                <Button variant="ghost" size="sm" onClick={() => setShowReset(false)} className="min-h-[44px] h-11 sm:h-6 text-[11px] sm:text-[10px] px-3 sm:px-2">No</Button>
              </div>
            )}
          </div>

          {/* ─── Tab Navigation ─── */}
          <div className="flex items-center gap-1 mt-2 overflow-x-auto scrollbar-none pb-1">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all whitespace-nowrap shrink-0 active:scale-95 ${
                    isActive
                      ? `bg-gradient-to-r ${tab.gradient} text-white shadow-md`
                      : 'bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted/60'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ─── Main Content ─── */}
        <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <TabContent />
        </main>

        {/* ─── Footer ─── */}
        <div className="shrink-0 px-3 sm:px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] border-t border-border/20">
          <div className="flex items-center justify-center gap-1.5 text-muted-foreground/40">
            <Shield className="h-2.5 w-2.5" />
            <p className="text-[10px] sm:text-[9px]">AES-256-GCM · PBKDF2 600K · 100% Client-Side · Zero Data Leaves Browser</p>
          </div>
        </div>
      </div>
    </PageErrorBoundary>
  );
}
