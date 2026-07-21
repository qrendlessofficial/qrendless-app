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
  const setPlaintext = useProtectStore((s) => s.setPlaintext);
  const bulkItems = useProtectStore((s) => s.bulkItems);
  const setBulkItems = useProtectStore((s) => s.setBulkItems);
  const setDecodedFromUpload = useProtectStore((s) => s.setDecodedFromUpload);
  const setStorePreviewUrl = useProtectStore((s) => s.setUploadedPreviewUrl);
  const setStoreFileName = useProtectStore((s) => s.setUploadedFileName);
  const setBulkSetupFromUpload = useProtectStore((s) => s.setBulkSetupFromUpload);

  const [uploadMode, setUploadMode] = useState<'single' | 'bulk'>('single');
  const [_uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [isDecodingQR, setIsDecodingQR] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isDecodingBulk, setIsDecodingBulk] = useState(false);
  const [decodeProgress, setDecodeProgress] = useState({ current: 0, total: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);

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
        setStoreFileName(file.name);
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

      if (successCount > 0) {
        setBulkSetupFromUpload(true);
        if (failCount === 0) {
          toast.success(`${successCount} QR code${successCount > 1 ? 's' : ''} decoded — set password to encrypt`);
        } else {
          toast.warning(`${successCount} decoded, ${failCount} failed — make sure images contain clear QR codes`);
        }
      } else {
        toast.error('No QR codes could be decoded from the uploaded images');
      }
    },
    [bulkItems, setBulkItems, setBulkSetupFromUpload]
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
                  {uploadMode === 'bulk' ? 'Multiple images — decoded & encrypted together' : 'Screenshots, photos & QR images'}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mode Switching Buttons */}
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

    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// BULK TAB — Left Panel
// ═══════════════════════════════════════════════════════════════════════════════

function BulkEncryptPanel() {
  const bulkItems = useProtectStore((s) => s.bulkItems);
  const setBulkItems = useProtectStore((s) => s.setBulkItems);
  const setBulkSetupFromUpload = useProtectStore((s) => s.setBulkSetupFromUpload);

  const [isDragOver, setIsDragOver] = useState(false);
  const [isDecodingBulk, setIsDecodingBulk] = useState(false);
  const [decodeProgress, setDecodeProgress] = useState({ current: 0, total: 0 });
  const bulkFileInputRef = useRef<HTMLInputElement>(null);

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

      if (successCount > 0) {
        setBulkSetupFromUpload(true);
        if (failCount === 0) {
          toast.success(`${successCount} QR code${successCount > 1 ? 's' : ''} decoded — set password to encrypt`);
        } else {
          toast.warning(`${successCount} decoded, ${failCount} failed — make sure images contain clear QR codes`);
        }
      } else {
        toast.error('No QR codes could be decoded from the uploaded images');
      }
    },
    [bulkItems, setBulkItems, setBulkSetupFromUpload]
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

  // Paste from clipboard
  useEffect(() => {
    const handler = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          e.preventDefault();
          const file = item.getAsFile();
          if (file) await processBulkFiles([file]);
          return;
        }
      }
    };
    document.addEventListener('paste', handler);
    return () => document.removeEventListener('paste', handler);
  }, [processBulkFiles]);

  const isProcessing = isDecodingBulk;

  return (
    <div className="flex flex-col gap-4">
      {/* Hidden file input */}
      <input
        ref={bulkFileInputRef}
        type="file"
        accept={ACCEPTED_EXTENSIONS}
        multiple
        className="hidden"
        onChange={handleBulkFileChange}
      />

      {/* Scanner-style Upload Container — same as EncryptPanel */}
      <div className="rounded-2xl overflow-hidden relative aspect-[7/4] shadow-lg shadow-black/5 dark:shadow-black/10 bg-card border-0">
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => !isProcessing && bulkFileInputRef.current?.click()}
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
          aria-label="Upload QR images"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              bulkFileInputRef.current?.click();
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
              {/* Folder + Upload Arrow Icon — same as EncryptPanel */}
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
                  {isDragOver ? 'Drop QR images here' : 'Drop QR images here, or browse'}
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
                  Multiple images — decoded & encrypted together
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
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
  const bulkSetupFromUpload = useProtectStore((s) => s.bulkSetupFromUpload);
  const bulkItems = useProtectStore((s) => s.bulkItems);

  // Bulk mode: show multiple QRs decoded
  if (bulkSetupFromUpload) {
    const decodedCount = bulkItems.filter(i => i.status === 'pending' || i.status === 'encrypting' || i.status === 'done').length;
    const doneCount = bulkItems.filter(i => i.status === 'done').length;
    const allDone = doneCount === bulkItems.length && bulkItems.length > 0;

    return (
      <div className="flex flex-col items-center gap-4 w-full">
        {/* Bulk QR icon */}
        <div className="relative">
          <div className="h-48 w-48 sm:h-56 sm:w-56 md:h-64 md:w-64 xl:h-72 xl:w-72 rounded-2xl bg-white/80 dark:bg-white/10 flex items-center justify-center shadow-xl">
            <div className="flex flex-col items-center gap-3">
              <div className="relative">
                <Layers className="h-16 w-16 text-emerald-500/60" />
                <div className="absolute -top-2 -right-2 h-8 w-8 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg">
                  <span className="text-xs font-bold text-white">{decodedCount}</span>
                </div>
              </div>
              <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                {allDone ? 'All Encrypted!' : `${decodedCount} QR Codes`}
              </p>
            </div>
          </div>
        </div>

        {/* Info strip */}
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <span className="text-[10px] sm:text-[11px] text-muted-foreground bg-white/80 dark:bg-white/10 px-2 py-1 rounded-full shadow-sm">
            📁 {decodedCount} decoded
          </span>
          {doneCount > 0 && (
            <span className="text-[10px] sm:text-[11px] text-muted-foreground bg-white/80 dark:bg-white/10 px-2 py-1 rounded-full shadow-sm">
              🔒 {doneCount} encrypted
            </span>
          )}
        </div>

        {/* Status badge */}
        <div className="flex items-center gap-1.5">
          {allDone ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-500" />
              <span className="text-[11px] sm:text-xs font-medium text-emerald-600 dark:text-emerald-400">
                All encrypted — Download below
              </span>
            </>
          ) : (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-500" />
              <span className="text-[11px] sm:text-xs font-medium text-emerald-600 dark:text-emerald-400">
                Decoded — Set password to encrypt all
              </span>
            </>
          )}
        </div>
      </div>
    );
  }

  // Single mode: show uploaded QR image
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

// ─── Bulk Setup Panel — Bulk items + Password + Encrypt All (shown after bulk QR upload) ──

function BulkSetupPanel() {
  const {
    bulkItems,
    setBulkItems,
    updateBulkItem,
    bulkPassword,
    setBulkPassword,
    useSamePassword,
    setUseSamePassword,
    isBulkProcessing,
    setIsBulkProcessing,
    bulkProgress,
    setBulkProgress,
    setBulkSetupFromUpload,
    removeBulkItem,
  } = useProtectStore();

  const [showPassword, setShowPassword] = useState(false);

  const handleProcessAll = useCallback(async () => {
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

  const handleBack = useCallback(() => {
    setBulkSetupFromUpload(false);
    setBulkItems([]);
  }, [setBulkSetupFromUpload, setBulkItems]);

  const pendingCount = bulkItems.filter(i => i.status === 'pending').length;
  const doneCount = bulkItems.filter(i => i.status === 'done').length;
  const errorCount = bulkItems.filter(i => i.status === 'error').length;
  const allDone = doneCount === bulkItems.length && bulkItems.length > 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Decoded items info */}
      <div className="rounded-xl border border-emerald-200/50 dark:border-emerald-900/30 bg-emerald-50/80 dark:bg-emerald-950/20 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-emerald-200/30 dark:border-emerald-900/20">
          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {bulkItems.length} QR Codes Decoded
          </span>
          <Badge variant="secondary" className="text-[10px] ml-auto">{pendingCount} pending</Badge>
        </div>
        <div className="p-3 max-h-[200px] overflow-y-auto space-y-1">
          {bulkItems.map((item) => (
            <div key={item.id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-white/60 dark:bg-white/5 text-[11px]">
              {item.status === 'done' ? (
                <Check className="h-3 w-3 text-emerald-500 shrink-0" />
              ) : item.status === 'error' ? (
                <AlertTriangle className="h-3 w-3 text-red-500 shrink-0" />
              ) : item.status === 'encrypting' ? (
                <Loader2 className="h-3 w-3 animate-spin text-primary shrink-0" />
              ) : (
                <div className="h-3 w-3 rounded-full border border-muted-foreground/30 shrink-0" />
              )}
              <span className="truncate flex-1 text-foreground/80">{item.label}</span>
              {item.status !== 'done' && (
                <Button variant="ghost" size="icon" className="h-5 w-5 shrink-0" onClick={() => removeBulkItem(item.id)}>
                  <X className="h-2.5 w-2.5" />
                </Button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Progress bar (during encryption) */}
      <AnimatePresence>
        {isBulkProcessing && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="space-y-2">
            <Progress value={bulkProgress} className="h-2" />
            <p className="text-[10px] text-muted-foreground text-center">Encrypting... {bulkProgress}%</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Password Section */}
      {!allDone && (
        <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border/30">
            <Lock className="h-3.5 w-3.5 text-amber-500" />
            <span className="text-xs font-semibold">Shared Encryption Password</span>
          </div>
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between mb-2">
              <Label className="text-[11px]">Use same password for all</Label>
              <Switch checked={useSamePassword} onCheckedChange={setUseSamePassword} />
            </div>
            {useSamePassword ? (
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter shared encryption password"
                  value={bulkPassword}
                  onChange={(e) => setBulkPassword(e.target.value)}
                  className="pr-20 text-sm"
                />
                <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                  <Button variant="ghost" size="icon" className="h-9 w-9 sm:h-7 sm:w-7 min-w-[44px] sm:min-w-0 min-h-[44px] sm:min-h-0" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                    {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-[10px] text-muted-foreground/70">Each item has its own password. Set per-item passwords in the list above.</p>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const result = generatePassword({ length: 16, charsets: { lowercase: true, uppercase: true, numbers: true, symbols: true } });
                setBulkPassword(result.password);
                toast.success('Strong password generated');
              }}
              className="w-full gap-2 text-xs"
            >
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              Generate Strong Password
            </Button>
            <p className="text-[10px] text-muted-foreground/70 leading-relaxed">
              💡 Save your password — it cannot be recovered. AES-256-GCM with 600K PBKDF2 iterations.
            </p>
          </div>
        </div>
      )}

      {/* Encrypt All Button */}
      {!allDone && (
        <Button
          onClick={handleProcessAll}
          disabled={isBulkProcessing || (useSamePassword && !bulkPassword) || pendingCount === 0}
          className="w-full h-12 text-sm font-semibold gap-2 bg-primary text-primary-foreground shadow-lg shadow-primary/25 disabled:opacity-50"
          size="lg"
        >
          {isBulkProcessing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Encrypting {bulkItems.filter(i => i.status === 'encrypting').length + bulkItems.filter(i => i.status === 'done').length} / {bulkItems.length}...
            </>
          ) : (
            <>
              <Shield className="h-4 w-4" />
              Encrypt All ({pendingCount} items)
            </>
          )}
        </Button>
      )}

      {/* Error count */}
      {errorCount > 0 && (
        <div className="rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 p-3">
          <p className="text-xs text-red-700 dark:text-red-400 flex items-center gap-2">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            {errorCount} item{errorCount > 1 ? 's' : ''} failed — check passwords and retry
          </p>
        </div>
      )}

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
  const bulkSetupFromUpload = useProtectStore((s) => s.bulkSetupFromUpload);
  const bulkItems = useProtectStore((s) => s.bulkItems);
  const [showReset, setShowReset] = useState(false);

  // Four sub-states in the side-by-side layout:
  // 1. Setup step: Single QR decoded from upload → show password + encrypt form
  // 2. Bulk setup step: Bulk QRs decoded from upload → show bulk items + password + encrypt all
  // 3. Download step: Single encryption done → show QR preview + download controls
  // 4. Bulk download step: All bulk items encrypted → show bulk QRs + download all
  const isSetupStep = activeTab === 'encrypt' && decodedFromUpload && !encryptedPayload;
  const isBulkSetupStep = (activeTab === 'encrypt' || activeTab === 'bulk') && bulkSetupFromUpload && bulkItems.length > 0;
  const isDownloadStep = activeTab === 'encrypt' && !!encryptedPayload;
  const bulkDoneCount = bulkItems.filter(i => i.status === 'done').length;
  const allBulkDone = bulkDoneCount === bulkItems.length && bulkItems.length > 0;
  const isBulkDownloadStep = (activeTab === 'encrypt' || activeTab === 'bulk') && bulkSetupFromUpload && allBulkDone;
  // When any full-view step is active, use the side-by-side layout
  const isFullViewStep = isSetupStep || isDownloadStep || isBulkSetupStep || isBulkDownloadStep;

  // Download all encrypted bulk QRs as PNGs
  const handleBulkDownloadAll = useCallback(async () => {
    const doneItems = bulkItems.filter(i => i.status === 'done' && i.encryptedPayload);
    if (doneItems.length === 0) return;
    const QRCode = (await import('qrcode')).default;
    const qrCustomization = useProtectStore.getState().qrCustomization;
    for (const item of doneItems) {
      try {
        const payload = item.encryptedPayload;
        if (!payload) continue;
        const dataUrl = await QRCode.toDataURL(payload, {
          width: Math.min(qrCustomization.size, 1024),
          margin: qrCustomization.margin,
          errorCorrectionLevel: qrCustomization.errorCorrection,
          color: { dark: qrCustomization.fgColor, light: qrCustomization.bgColor === 'transparent' ? '#ffffff' : qrCustomization.bgColor },
        });
        downloadDataUrl(dataUrl, `${item.label || 'qr-protected'}.png`);
      } catch {
        // Skip failed downloads
      }
    }
    toast.success(`Downloaded ${doneItems.length} encrypted QR code${doneItems.length > 1 ? 's' : ''}`);
  }, [bulkItems]);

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
                ) : (isSetupStep || isBulkSetupStep) ? (
                  <UploadShowcasePanel />
                ) : isBulkDownloadStep ? (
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
                ) : isBulkDownloadStep ? (
                  <>
                    <BulkQRPreviewPanel />
                    <Button
                      onClick={handleBulkDownloadAll}
                      className="w-full h-12 text-sm font-semibold gap-2 bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                      size="lg"
                    >
                      <Download className="h-4 w-4" /> Download All ({bulkDoneCount} QRs)
                    </Button>
                    <Button variant="outline" onClick={() => { resetAll(); }} className="gap-1.5 text-xs w-full">
                      <RotateCcw className="h-3.5 w-3.5" /> Start Over
                    </Button>
                  </>
                ) : isBulkSetupStep ? (
                  <BulkSetupPanel />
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
                ) : (isSetupStep || isBulkSetupStep) ? (
                  <UploadShowcasePanel />
                ) : isBulkDownloadStep ? (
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
                  ) : isBulkDownloadStep ? (
                    <>
                      <BulkQRPreviewPanel />
                      <Button
                        onClick={handleBulkDownloadAll}
                        className="w-full h-12 text-sm font-semibold gap-2 bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                        size="lg"
                      >
                        <Download className="h-4 w-4" /> Download All ({bulkDoneCount} QRs)
                      </Button>
                      <Button variant="outline" onClick={() => { resetAll(); }} className="gap-1.5 text-xs w-full">
                        <RotateCcw className="h-3.5 w-3.5" /> Start Over
                      </Button>
                    </>
                  ) : isBulkSetupStep ? (
                    <BulkSetupPanel />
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
                  {activeTab === 'bulk' && <BulkEncryptPanel />}
                </motion.div>
              </AnimatePresence>

            </div>
          </div>
        )}
      </div>
    </PageErrorBoundary>
  );
}
