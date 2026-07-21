'use client';

/**
 * QREndless — QR Password Protect Tool
 *
 * Complete, self-contained password protection tool for QR codes.
 * AES-256-GCM encryption, PBKDF2 key derivation, 100% client-side.
 *
 * 2 tabs (Encrypt, Bulk) with Single/Bulk upload mode in Encrypt.
 */

import {
  useState,
  useCallback,
  useEffect,
  useRef,
  Component,
  type ReactNode,
} from 'react';
import { useProtectStore, type ProtectTab, type ExportFormat, type BulkItem, type QRCustomization } from '@/lib/qr-protect-store';
import { encrypt, getMaxPlaintextLength } from '@/lib/qr-crypto';
import { downloadBlob } from '@/lib/download-utils';
import { DesignJsonButtons } from '@/components/shared/DesignJsonButtons';
import { UploadJsonButton } from '@/components/shared/UploadJsonButton';
import {
  generatePassword,
  calculateStrength,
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Shield,
  Lock,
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
  X,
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
  FileImage as FileImageLucide,
  Link2,
  Mail,
  Phone,
  Wifi,
  User,
  MessageSquare,
  MapPin,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

// ─── Constants ─────────────────────────────────────────────────────────────────

const ACCEPTED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/bmp'];
const ACCEPTED_EXTENSIONS = '.png,.jpg,.jpeg,.webp,.gif,.bmp';

// ─── Tab Configuration ─────────────────────────────────────────────────────────

interface TabConfig {
  id: ProtectTab;
  label: string;
  icon: React.ElementType;
}

const TABS: TabConfig[] = [
  { id: 'encrypt', label: 'Encrypt', icon: Lock },
  { id: 'bulk', label: 'Bulk', icon: Layers },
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

// ─── Type Helpers — same as Scanner ──────────────────────────────────────────

type ContentType = 'url' | 'email' | 'phone' | 'wifi' | 'vcard' | 'sms' | 'geo' | 'text';

function classifyContentType(data: string): ContentType {
  if (/^https?:\/\//i.test(data)) return 'url';
  if (/^WIFI:/i.test(data)) return 'wifi';
  if (/^BEGIN:VCARD/i.test(data)) return 'vcard';
  if (/^mailto:/i.test(data)) return 'email';
  if (/^tel:/i.test(data)) return 'phone';
  if (/^sms:/i.test(data)) return 'sms';
  if (/^geo:/i.test(data)) return 'geo';
  return 'text';
}

function getTypeColor(data: string): string {
  const type = classifyContentType(data);
  switch (type) {
    case 'url': return 'bg-blue-100 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400';
    case 'email': return 'bg-orange-100 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400';
    case 'phone': return 'bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400';
    case 'wifi': return 'bg-purple-100 dark:bg-purple-950/30 text-purple-600 dark:text-purple-400';
    case 'vcard': return 'bg-rose-100 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400';
    case 'sms': return 'bg-cyan-100 dark:bg-cyan-950/30 text-cyan-600 dark:text-cyan-400';
    case 'geo': return 'bg-amber-100 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400';
    default: return 'bg-muted text-muted-foreground';
  }
}

function getTypeIcon(data: string, size = 16) {
  const s = size;
  const type = classifyContentType(data);
  switch (type) {
    case 'url': return <Link2 style={{ width: s, height: s }} />;
    case 'email': return <Mail style={{ width: s, height: s }} />;
    case 'phone': return <Phone style={{ width: s, height: s }} />;
    case 'wifi': return <Wifi style={{ width: s, height: s }} />;
    case 'vcard': return <User style={{ width: s, height: s }} />;
    case 'sms': return <MessageSquare style={{ width: s, height: s }} />;
    case 'geo': return <MapPin style={{ width: s, height: s }} />;
    default: return <FileText style={{ width: s, height: s }} />;
  }
}

function getTypeLabel(data: string): string {
  const type = classifyContentType(data);
  switch (type) {
    case 'url': return new URL(data).hostname;
    case 'email': return data.replace(/^mailto:/i, '');
    case 'phone': return data.replace(/^tel:/i, '');
    case 'wifi': { const m = data.match(/S:(?:([^;]*)|hidden:([^;]*))/i); return m ? (m[1] || m[2] || 'WiFi Network') : 'WiFi Network'; }
    case 'vcard': { const m = data.match(/FN:(.+)/i); return m ? m[1].trim() : 'Contact'; }
    case 'sms': return 'SMS Message';
    case 'geo': return 'Location';
    default: return data.length > 40 ? data.slice(0, 40) + '...' : data;
  }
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
  const bulkItems = useProtectStore((s) => s.bulkItems);
  const setBulkItems = useProtectStore((s) => s.setBulkItems);
  const setActiveTab = useProtectStore((s) => s.setActiveTab);
  const setDecodedFromUpload = useProtectStore((s) => s.setDecodedFromUpload);
  const setStorePreviewUrl = useProtectStore((s) => s.setUploadedPreviewUrl);
  const setStoreFileName = useProtectStore((s) => s.setUploadedFileName);

  const [showPassword, setShowPassword] = useState(false);
  const [pwStrength, setPwStrength] = useState<PasswordStrength | null>(() =>
    encryptPassword ? calculateStrength(encryptPassword) : null
  );
  const [uploadMode, setUploadMode] = useState<'single' | 'bulk'>('single');
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isDecodingQR, setIsDecodingQR] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isDecodingBulk, setIsDecodingBulk] = useState(false);
  const [decodeProgress, setDecodeProgress] = useState({ current: 0, total: 0 });
  const [contentCopied, setContentCopied] = useState(false);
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
    // eslint-disable-next-line no-console
    console.warn('[QRProtectApp] copy password failed:', error);
      toast.error('Failed to copy');
    }
  }, [encryptPassword]);

  // ─── Copy decoded content ─────────────────────────────────────────────
  const handleCopyContent = useCallback(async () => {
    if (!plaintext) return;
    try {
      await navigator.clipboard.writeText(plaintext);
      setContentCopied(true);
      toast.success('Copied to clipboard!');
      setTimeout(() => setContentCopied(false), 2000);
    } catch {
      toast.error('Failed to copy. Please copy manually.');
    }
  }, [plaintext]);

  // ─── Single file processing ──────────────────────────────────────────────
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
          // Set store-level flags so QRProtectApp can transition to setup layout
          setDecodedFromUpload(true);
          setStorePreviewUrl(previewUrl);
          setStoreFileName(file.name);
          toast.success(`${icon} QR decoded — ${label} content detected (${decoded.length} chars)`);
        } else {
          toast.error('No QR code found in the uploaded image. Make sure the image contains a clear QR code.');
          setUploadedPreview(null);
          setUploadedFileName(null);
          setDecodedFromUpload(false);
          setStorePreviewUrl(null);
          setStoreFileName(null);
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to decode QR image');
        setUploadedPreview(null);
        setUploadedFileName(null);
        setDecodedFromUpload(false);
        setStorePreviewUrl(null);
        setStoreFileName(null);
      } finally {
        setIsDecodingQR(false);
      }
    },
    [setPlaintext, setDecodedFromUpload, setStorePreviewUrl, setStoreFileName]
  );

  // ─── Bulk file processing ────────────────────────────────────────────────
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
          // eslint-disable-next-line no-console
          console.warn('[QRProtectApp] bulk decode entry failed:', error);
          failCount++;
        }
      }

      if (newItems.length > 0) setBulkItems([...bulkItems, ...newItems]);
      setIsDecodingBulk(false);
      setDecodeProgress({ current: 0, total: 0 });

      if (successCount > 0 && failCount === 0) {
        toast.success(`${successCount} QR code${successCount > 1 ? 's' : ''} decoded and added to Bulk tab`);
        setActiveTab('bulk');
      } else if (successCount > 0 && failCount > 0) {
        toast.warning(`${successCount} decoded, ${failCount} failed — make sure images contain clear QR codes`);
        setActiveTab('bulk');
      } else {
        toast.error('No QR codes could be decoded from the uploaded images');
      }
    },
    [bulkItems, setBulkItems, setActiveTab]
  );

  // ─── File input handler (respects Single/Bulk mode) ──────────────────────
  const handleFileInputChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files || files.length === 0) return;

      if (uploadMode === 'bulk') {
        await processBulkFiles(files);
      } else {
        // Single mode — take only the first file
        const file = files[0];
        if (file) await processQRFile(file);
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    },
    [uploadMode, processQRFile, processBulkFiles]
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
      const files = e.dataTransfer.files;
      if (!files || files.length === 0) return;

      if (uploadMode === 'bulk') {
        await processBulkFiles(files);
      } else {
        // Single mode — take only the first file
        const file = files[0];
        if (file) await processQRFile(file);
      }
    },
    [uploadMode, processQRFile, processBulkFiles]
  );

  // ─── Paste from clipboard ────────────────────────────────────────────────
  useEffect(() => {
    const handler = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          e.preventDefault();
          const file = item.getAsFile();
          if (!file) continue;
          if (uploadMode === 'bulk') {
            await processBulkFiles([file]);
          } else {
            await processQRFile(file);
          }
          return;
        }
      }
    };
    document.addEventListener('paste', handler);
    return () => document.removeEventListener('paste', handler);
  }, [uploadMode, processQRFile, processBulkFiles]);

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

  const isProcessing = isDecodingQR || isDecodingBulk;

  return (
    <div className="flex flex-col gap-4">
      {/* ─── Scanner-style Upload Container ─── */}
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_EXTENSIONS}
        multiple={uploadMode === 'bulk'}
        className="hidden"
        onChange={handleFileInputChange}
      />

      {/* Upload Container — same style as Scanner: rounded-2xl, aspect-[7/4], shadow-lg */}
      {!uploadedPreview ? (
        <div className="rounded-2xl overflow-hidden relative aspect-[7/4] shadow-lg shadow-black/5 dark:shadow-black/10 bg-card border-0">
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => !isProcessing && fileInputRef.current?.click()}
            className={`
              absolute inset-0 flex flex-col items-center justify-center gap-2
              cursor-pointer transition-all duration-300 p-3 sm:p-5
              rounded-2xl border-2 border-dashed
              ${isProcessing ? 'pointer-events-none cursor-wait' : ''}
              ${isDragOver
                ? 'border-primary bg-primary/5 dark:bg-primary/10'
                : 'border-muted-foreground/25 bg-muted/20 hover:border-primary/60 hover:bg-primary/5 dark:bg-muted/10 dark:hover:border-primary/40 dark:hover:bg-primary/5'
              }
            `}
            role="button"
            tabIndex={0}
            aria-label="Upload QR image"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
          >
            {isProcessing ? (
              <div className="flex flex-col items-center gap-3 relative z-10">
                {isDecodingBulk && decodeProgress.total > 1 ? (
                  <>
                    <div className="h-8 w-8 rounded-lg border-[2px] border-muted-foreground/15 border-t-primary animate-spin" />
                    <div className="space-y-1.5 w-full max-w-[200px]">
                      <Progress value={(decodeProgress.current / decodeProgress.total) * 100} className="h-1.5" />
                      <p className="text-[11px] text-muted-foreground">Decoding {decodeProgress.current} / {decodeProgress.total}...</p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="h-8 w-8 rounded-lg border-[2px] border-muted-foreground/15 border-t-primary animate-spin" />
                    <div className="text-center">
                      <p className="text-[11px] font-bold text-foreground">Decoding...</p>
                      <p className="text-[8px] text-muted-foreground mt-0.5">Analyzing QR code</p>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1.5 relative z-10">
                {/* Folder + Upload Arrow Icon — same as Scanner */}
                <motion.div
                  animate={isDragOver ? { y: [0, -3, 0], scale: 1.05 } : { y: 0, scale: 1 }}
                  transition={isDragOver ? { duration: 0.6, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
                  className="relative"
                >
                  <div className={`h-8 w-10 sm:h-9 sm:w-11 rounded-md flex items-center justify-center transition-all duration-200 ${
                    isDragOver
                      ? 'bg-primary shadow-lg shadow-primary/30'
                      : 'bg-primary/10 dark:bg-primary/20 border border-primary/20 dark:border-primary/30'
                  }`}>
                    <svg width="18" height="14" viewBox="0 0 28 24" fill="none" className="sm:w-5 sm:h-4">
                      <path d="M2 4C2 2.89543 2.89543 2 4 2H10L12 5H24C25.1046 5 26 5.89543 26 7V20C26 21.1046 25.1046 22 24 22H4C2.89543 22 2 21.1046 2 20V4Z" className={isDragOver ? 'fill-primary' : 'fill-primary/60 dark:fill-primary/70'} />
                      <path d="M2 8H26V20C26 21.1046 25.1046 22 24 22H4C2.89543 22 2 21.1046 2 20V8Z" className={isDragOver ? 'fill-primary/80' : 'fill-primary/30 dark:fill-primary/50'} />
                    </svg>
                  </div>
                  <div className={`absolute -top-1 -right-1 h-4 w-4 sm:h-[18px] sm:w-[18px] rounded-full flex items-center justify-center shadow-sm transition-colors duration-200 ${
                    isDragOver ? 'bg-primary shadow-primary/40' : 'bg-primary shadow-primary/20'
                  }`}>
                    <Upload className="h-2 w-2 sm:h-2.5 sm:w-2.5 text-primary-foreground" />
                  </div>
                </motion.div>

                <div className="text-center">
                  <p className="text-xs sm:text-sm font-bold text-foreground leading-snug">
                    {isDragOver ? 'Drop QR image here' : uploadMode === 'bulk' ? 'Drop QR images here, or browse' : 'Drop QR image here, or browse'}
                  </p>
                  <div className="flex items-center justify-center gap-1 mt-1 text-[10px] sm:text-[11px] text-muted-foreground">
                    <span>or paste</span>
                    <kbd className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] sm:text-[9px] font-mono font-medium text-foreground shadow-sm">Ctrl</kbd>
                    <span className="text-muted-foreground/60">/</span>
                    <kbd className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] sm:text-[9px] font-mono font-medium text-foreground shadow-sm">⌘</kbd>
                    <span className="text-muted-foreground/60">+</span>
                    <kbd className="inline-flex items-center justify-center h-3.5 min-w-[16px] px-0.5 rounded border border-border bg-background text-[8px] sm:text-[9px] font-mono font-medium text-foreground shadow-sm">V</kbd>
                  </div>
                  <p className="text-[8px] sm:text-[9px] text-muted-foreground/70 mt-1">
                    {uploadMode === 'bulk' ? 'Multiple images — decoded & added to Bulk tab' : 'Screenshots, photos & QR images'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* ─── QR Upload Result Preview — same to same Scanner ScanResultPanel ─── */
        <div className="flex items-start justify-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="w-full max-w-sm mx-auto"
            role="status"
            aria-live="polite"
          >
            {/* Success header — same as Scanner */}
            <div className="flex items-center gap-3 mb-4">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', delay: 0.1 }}
                className="h-11 w-11 rounded-xl bg-primary/10 dark:bg-primary/20 flex items-center justify-center"
              >
                <Check className="h-5 w-5 text-primary" />
              </motion.div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-foreground">Code Scanned!</h3>
                <p className="text-[10px] text-muted-foreground">
                  {detectContentType(plaintext).icon} {detectContentType(plaintext).label} · 📁 Upload · {new Date().toLocaleTimeString()}
                </p>
              </div>
            </div>

            {/* Main result card — same structure as Scanner */}
            <div className="p-4 rounded-2xl border border-border/60 bg-card shadow-lg">
              {/* Type icon + label + format badge */}
              <div className="flex items-start gap-3 mb-3">
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${getTypeColor(plaintext)}`}>
                  {getTypeIcon(plaintext, 18)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                    <Badge variant="secondary" className="text-[9px]">{detectContentType(plaintext).label}</Badge>
                    <Badge variant="outline" className="text-[9px] gap-0.5 border-primary/40 text-primary">
                      <Layers className="h-2.5 w-2.5" />
                      QR Code
                    </Badge>
                  </div>
                  <p className="text-sm font-bold text-foreground truncate">{getTypeLabel(plaintext)}</p>
                </div>
              </div>

              {/* Content display — same as Scanner: scrollable, monospace, select-all */}
              <div className="p-3 rounded-xl bg-muted/50 border border-border/30 mb-3 max-h-32 overflow-y-auto overflow-x-auto">
                <p className="text-[11px] text-foreground break-all leading-relaxed font-mono whitespace-pre-wrap select-all">
                  {plaintext}
                </p>
              </div>

              {/* Action buttons — same 2×2 grid as Scanner */}
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" onClick={handleCopyContent} className="gap-1.5 text-xs min-h-[44px]">
                  {contentCopied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
                  {contentCopied ? 'Copied!' : 'Copy'}
                </Button>
                <Button onClick={clearUpload} className="gap-1.5 text-xs min-h-[44px] bg-primary hover:bg-primary/90 text-primary-foreground">
                  <Upload className="h-3.5 w-3.5" /> Upload Again
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Mode Switching Buttons — hidden when preview is showing (same as Scanner) */}
      {!uploadedPreview && (
        <div className="flex items-center justify-center gap-1.5">
          <Button
            variant={uploadMode === 'single' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setUploadMode('single')}
            className={`gap-1.5 rounded-full px-3 min-h-[44px] sm:h-8 text-xs ${
              uploadMode === 'single'
                ? 'bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm shadow-primary/30'
                : 'hover:bg-muted'
            }`}
            aria-label="Single upload mode"
          >
            <Upload className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Single QR</span><span className="sm:hidden">Single</span>
          </Button>
          <Button
            variant={uploadMode === 'bulk' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setUploadMode('bulk')}
            className={`gap-1.5 rounded-full px-3 min-h-[44px] sm:h-8 text-xs ${
              uploadMode === 'bulk'
                ? 'bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm shadow-primary/30'
                : 'hover:bg-muted'
            }`}
            aria-label="Bulk upload mode"
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Bulk Encrypt</span>
          </Button>
        </div>
      )}

      {/* Content to Protect — textarea section */}
      <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border/30">
          <Lock className="h-3.5 w-3.5 text-emerald-500" />
          <span className="text-xs font-semibold">Content to Protect</span>
        </div>
        <div className="p-4 space-y-3">
          <Textarea
            placeholder="Enter URL, text, WiFi credentials, vCard data... anything you want to password-protect"
            value={plaintext}
            onChange={(e) => setPlaintext(e.target.value)}
            className="min-h-[100px] resize-y text-sm"
            maxLength={5000}
          />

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
          // eslint-disable-next-line no-console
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
          <Upload className="h-3.5 w-3.5 text-primary dark:text-foreground" />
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

function QRPreviewPanel({ showcase }: { showcase?: boolean } = {}) {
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
        // eslint-disable-next-line no-console
        console.warn('[QRProtectApp] preview generation failed:', error);
        // Preview generation failed silently
      } finally {
        setIsGeneratingPreview(false);
      }
    }, 150);
    return () => {
      clearTimeout(debounceRef.current);
      // Reset ref so React Strict Mode's double-invoke re-triggers generation
      lastPayloadRef.current = '';
    };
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

  // ─── Showcase mode: Large centered QR with info strip ───
  if (showcase) {
    return (
      <div className="flex flex-col items-center gap-4 w-full">
        {/* QR Image — large, centered */}
        <div className="relative">
          {isGeneratingPreview ? (
            <div className="h-48 w-48 sm:h-56 sm:w-56 rounded-2xl bg-white/80 dark:bg-white/10 flex items-center justify-center shadow-xl">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : previewDataUrl ? (
            <motion.img
              key={previewDataUrl}
              src={previewDataUrl}
              alt="Encrypted QR Code"
              className="h-48 w-48 sm:h-56 sm:w-56 md:h-64 md:w-64 xl:h-72 xl:w-72 rounded-2xl shadow-2xl shadow-black/10"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, type: 'spring', stiffness: 200, damping: 20 }}
            />
          ) : (
            <div className="h-48 w-48 sm:h-56 sm:w-56 rounded-2xl bg-white/80 dark:bg-white/10 flex items-center justify-center shadow-xl">
              <Lock className="h-12 w-12 text-muted-foreground/30" />
            </div>
          )}
        </div>

        {/* Info strip below QR */}
        {encryptedPayload && (
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <span className="text-[10px] sm:text-[11px] text-muted-foreground bg-white/80 dark:bg-white/10 px-2 py-1 rounded-full shadow-sm">🔒 AES-256-GCM</span>
            <span className="text-[10px] sm:text-[11px] text-muted-foreground bg-white/80 dark:bg-white/10 px-2 py-1 rounded-full shadow-sm">{qrCustomization.errorCorrection} ECC</span>
            <span className="text-[10px] sm:text-[11px] text-muted-foreground bg-white/80 dark:bg-white/10 px-2 py-1 rounded-full shadow-sm">{qrCustomization.size}px</span>
          </div>
        )}

        {/* Format Selection */}
        <div className="w-full max-w-sm">
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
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

        {/* Design File Buttons */}
        <DesignJsonButtons
          store={useProtectStore}
          saveDisabled={!encryptedPayload}
          filename="qrendless-protect"
          label="Protect"
          className="grid grid-cols-2 gap-1 sm:gap-1.5 w-full max-w-sm"
        />

        {/* Download Button */}
        <Button
          onClick={handleDownload}
          disabled={!encryptedPayload || isDownloading}
          className="w-full max-w-sm h-12 text-sm font-semibold gap-2 bg-primary text-primary-foreground shadow-lg shadow-primary/25 disabled:opacity-40"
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

  // ─── Default mode: Card-style preview (for inline/form use) ───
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

      {/* ── Design File (Save / Load JSON) ── */}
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
        <img src={dataUrl} alt={`QR: ${item.label}`} width={512} height={512} className="w-full aspect-square rounded-md" />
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

// ═══════════════════════════════════════════════════════════════════════════════
// TAB CONTENT ROUTER
// ═══════════════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN APP COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

// ─── Upload Showcase Panel — Shows uploaded QR image on left side during setup ──

function UploadShowcasePanel() {
  const uploadedPreviewUrl = useProtectStore((s) => s.uploadedPreviewUrl);
  const uploadedFileName = useProtectStore((s) => s.uploadedFileName);
  const plaintext = useProtectStore((s) => s.plaintext);

  const contentType = detectContentType(plaintext);

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      {/* Uploaded QR Image — large, centered */}
      <div className="relative">
        {uploadedPreviewUrl ? (
          <motion.img
            src={uploadedPreviewUrl}
            alt="Uploaded QR code"
            className="h-48 w-48 sm:h-56 sm:w-56 md:h-64 md:w-64 xl:h-72 xl:w-72 rounded-2xl shadow-2xl shadow-black/10 object-cover"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, type: 'spring', stiffness: 200, damping: 20 }}
          />
        ) : (
          <div className="h-48 w-48 sm:h-56 sm:w-56 rounded-2xl bg-white/80 dark:bg-white/10 flex items-center justify-center shadow-xl">
            <Upload className="h-12 w-12 text-muted-foreground/30" />
          </div>
        )}
      </div>

      {/* Info strip below QR */}
      <div className="flex items-center justify-center gap-2 flex-wrap">
        <span className="text-[10px] sm:text-[11px] text-muted-foreground bg-white/80 dark:bg-white/10 px-2 py-1 rounded-full shadow-sm">
          {contentType.icon} {contentType.label}
        </span>
        <span className="text-[10px] sm:text-[11px] text-muted-foreground bg-white/80 dark:bg-white/10 px-2 py-1 rounded-full shadow-sm">
          {plaintext.length} chars
        </span>
        {uploadedFileName && (
          <span className="text-[10px] sm:text-[11px] text-muted-foreground bg-white/80 dark:bg-white/10 px-2 py-1 rounded-full shadow-sm truncate max-w-[140px]">
            {uploadedFileName}
          </span>
        )}
      </div>

      {/* Status badge */}
      <div className="flex items-center gap-1.5">
        <Check className="h-3.5 w-3.5 text-emerald-500" />
        <span className="text-[11px] sm:text-xs font-medium text-emerald-600 dark:text-emerald-400">
          Decoded — Set password to encrypt
        </span>
      </div>
    </div>
  );
}

// ─── Setup Panel — Password + Encrypt controls (shown after QR upload decode) ──

function SetupPanel() {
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
    uploadedFileName,
    setDecodedFromUpload,
    setUploadedPreviewUrl,
    setUploadedFileName,
  } = useProtectStore();

  const [showPassword, setShowPassword] = useState(false);
  const [pwStrength, setPwStrength] = useState(() =>
    encryptPassword ? calculateStrength(encryptPassword) : null
  );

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

  const handleBack = useCallback(() => {
    setDecodedFromUpload(false);
    setUploadedPreviewUrl(null);
    setUploadedFileName(null);
    setPlaintext('');
    setEncryptPassword('');
    setEncryptError(null);
  }, [setDecodedFromUpload, setUploadedPreviewUrl, setUploadedFileName, setPlaintext, setEncryptPassword, setEncryptError]);

  const contentType = detectContentType(plaintext);

  return (
    <div className="flex flex-col gap-5">
      {/* Decoded content info */}
      <div className="rounded-xl border border-emerald-200/50 dark:border-emerald-900/30 bg-emerald-50/80 dark:bg-emerald-950/20 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-emerald-200/30 dark:border-emerald-900/20">
          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">QR Decoded Successfully</span>
        </div>
        <div className="p-4 space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-sm">{contentType.icon}</span>
            <Badge variant="secondary" className="text-[10px]">{contentType.label}</Badge>
            <span className="text-[10px] text-muted-foreground">{plaintext.length} chars</span>
            {uploadedFileName && <span className="text-[10px] text-muted-foreground ml-auto truncate max-w-[120px]">{uploadedFileName}</span>}
          </div>
          <Textarea
            value={plaintext}
            onChange={(e) => setPlaintext(e.target.value)}
            className="min-h-[80px] resize-y text-xs"
            maxLength={5000}
          />
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-muted-foreground">{plaintext.length} / {maxLength} chars</span>
            {isOverLimit && (
              <Badge variant="destructive" className="text-[10px] gap-1">
                <AlertTriangle className="h-3 w-3" /> Too long
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Password Section */}
      <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border/30">
          <Lock className="h-3.5 w-3.5 text-amber-500" />
          <span className="text-xs font-semibold">Set Encryption Password</span>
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

          {/* Password Strength */}
          <AnimatePresence>
            {pwStrength && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="space-y-2">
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

          <Button variant="outline" size="sm" onClick={handleGeneratePassword} className="w-full gap-2 text-xs">
            <Zap className="h-3.5 w-3.5 text-amber-500" />
            Generate Strong Password
            <RefreshCw className="h-3 w-3 ml-auto opacity-50" />
          </Button>
          <p className="text-[10px] text-muted-foreground/70 leading-relaxed">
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
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />{encryptError}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Back button */}
      <Button variant="outline" onClick={handleBack} className="gap-1.5 text-xs w-full">
        <RotateCcw className="h-3.5 w-3.5" /> Back to Upload
      </Button>
    </div>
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
  const decodedFromUpload = useProtectStore((s) => s.decodedFromUpload);
  const uploadedPreviewUrl = useProtectStore((s) => s.uploadedPreviewUrl);
  const [showReset, setShowReset] = useState(false);

  // Two sub-states in the side-by-side layout:
  // 1. Setup step: QR decoded from upload → show password + encrypt form
  // 2. Download step: Encryption done → show QR preview + download controls
  const isSetupStep = activeTab === 'encrypt' && decodedFromUpload && !encryptedPayload;
  const isDownloadStep = activeTab === 'encrypt' && !!encryptedPayload;
  // When either setup or download step is active, use the side-by-side layout
  const isFullViewStep = isSetupStep || isDownloadStep;

  const handleReset = useCallback(() => {
    resetAll();
    setShowReset(false);
  }, [resetAll]);

  // Gradient colors for left panel
  const leftGradient = 'bg-gradient-to-br from-emerald-500/5 via-emerald-500/10 to-primary/5 dark:from-emerald-500/10 dark:via-emerald-500/5 dark:to-primary/10';

  return (
    <PageErrorBoundary>
      {/* When on full-view step, use fixed viewport layout (no page scroll); otherwise scrollable form */}
      <div className={isFullViewStep ? 'h-full flex flex-col md:flex-row' : 'w-full'}>
        {/* ─── FULL VIEW STEP: QR Generator-style side-by-side layout ─── */}
        {isFullViewStep && (
          <>
            {/* ── Desktop/Tablet: Left — QR Showcase ── */}
            <div className={`hidden md:flex md:w-[45%] xl:w-[43%] flex-col relative overflow-hidden ${leftGradient}`}>
              <div className="flex-1 flex flex-col items-center justify-center p-6">
                {isDownloadStep ? (
                  <QRPreviewPanel showcase />
                ) : isSetupStep ? (
                  <UploadShowcasePanel />
                ) : null}
              </div>
            </div>

            {/* ── Desktop/Tablet: Right — Controls ── */}
            <div className="hidden md:flex flex-1 flex-col overflow-y-auto scroll-smooth bg-background relative">
              <div className="flex-1 flex flex-col justify-center px-6 sm:px-8 xl:px-12 py-6 space-y-5">
                {isDownloadStep ? (
                  <>
                    <QRCustomizationPanel />
                    <div className="flex items-center gap-2 pt-2">
                      <Button variant="outline" onClick={() => { resetAll(); }} className="gap-1.5 text-xs">
                        <RotateCcw className="h-3.5 w-3.5" /> Start Over
                      </Button>
                    </div>
                  </>
                ) : isSetupStep ? (
                  <SetupPanel />
                ) : null}
              </div>
            </div>

            {/* ── Mobile: QR at top, controls scroll below ── */}
            <div className="flex-1 min-h-0 flex flex-col md:hidden">
              {/* QR area — 42vh on mobile */}
              <div className={`shrink-0 ${leftGradient} relative overflow-hidden`} style={{ height: '42vh' }}>
                {isDownloadStep ? (
                  <QRPreviewPanel showcase />
                ) : isSetupStep ? (
                  <UploadShowcasePanel />
                ) : null}
              </div>
              {/* Controls area — scrolls within remaining space */}
              <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth overscroll-contain bg-background rounded-t-[28px] sm:rounded-t-3xl -mt-5 relative z-10 shadow-[0_-4px_20px_rgba(0,0,0,0.1)]"
                style={{ WebkitOverflowScrolling: 'touch' }}
              >
                <div className="px-4 sm:px-5 pt-4 sm:pt-5 pb-[max(7rem,env(safe-area-inset-bottom)+6rem)] space-y-4">
                  {isDownloadStep ? (
                    <>
                      <QRCustomizationPanel />
                      <div className="flex items-center gap-2 pt-2">
                        <Button variant="outline" onClick={() => { resetAll(); }} className="gap-1.5 text-xs">
                          <RotateCcw className="h-3.5 w-3.5" /> Start Over
                        </Button>
                      </div>
                    </>
                  ) : isSetupStep ? (
                    <SetupPanel />
                  ) : null}
                </div>
              </div>
            </div>
          </>
        )}

        {/* ─── FORM STEP: Scanner-style centered scrollable layout ─── */}
        {!isFullViewStep && (
          <div className="px-4 sm:px-6 pt-3 sm:pt-5 pb-3">
            <div className="max-w-lg mx-auto">
              {/* ─── Scanner-style Title (centered) ─── */}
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
                  <UploadJsonButton
                    store={useProtectStore}
                    label="Protect"
                    size="sm"
                    className="text-[11px] sm:text-xs"
                  />
                  {/* Reset button */}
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

              {/* ─── Tab Navigation — Scanner-style pill buttons ─── */}
              <div className="flex items-center justify-center gap-1.5 mb-4">
                {TABS.map((tab) => {
                  const isActive = activeTab === tab.id;
                  const Icon = tab.icon;
                  return (
                    <Button
                      key={tab.id}
                      variant={isActive ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setActiveTab(tab.id)}
                      className={`gap-1.5 rounded-full px-3 min-h-[44px] sm:h-8 text-xs ${
                        isActive
                          ? 'bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm shadow-primary/30'
                          : 'hover:bg-muted'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {tab.label}
                    </Button>
                  );
                })}
              </div>

              {/* ─── Tab Content ─── */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.15 }}
                >
                  {activeTab === 'encrypt' && <EncryptPanel />}
                  {activeTab === 'bulk' && (
                    <div className="space-y-4">
                      <BulkEncryptPanel />
                      <BulkQRPreviewPanel />
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

            </div>
          </div>
        )}
      </div>
    </PageErrorBoundary>
  );
}
