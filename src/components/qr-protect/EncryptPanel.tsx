'use client';

import { useCallback, useRef, useState } from 'react';
import { useProtectStore } from '@/lib/qr-protect-store';
import { encrypt, getMaxPlaintextLength } from '@/lib/qr-crypto';
import { generatePassword, calculateStrength, type CharsetKey } from '@/lib/password-utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
// Card components no longer used — using custom border styling
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Shield,
  Lock,
  Eye,
  EyeOff,
  Copy,
  RefreshCw,
  AlertTriangle,
  Check,
  Zap,
  KeyRound,
  Upload,
  ImagePlus,
  X,
  ScanLine,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

const ACCEPTED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/bmp'];
const ACCEPTED_EXTENSIONS = '.png,.jpg,.jpeg,.webp,.gif,.bmp';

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

export function EncryptPanel() {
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
    setDecodedFromUpload,
    setUploadedPreviewUrl: setStorePreviewUrl,
    setUploadedFileName: setStoreFileName,
  } = useProtectStore();

  const [showPassword, setShowPassword] = useState(false);
  const [pwStrength, setPwStrength] = useState(() =>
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
      console.warn('[EncryptPanel] copy password failed:', error);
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
        // Create preview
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

  const handleFileInputChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        await processQRFile(file);
      }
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
      if (file) {
        await processQRFile(file);
      }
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

  return (
    <div className="flex flex-col gap-4">
      {/* Input Section */}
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

              {/* Drag & Drop Zone */}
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
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
                    >
                      <RefreshCw className="h-8 w-8 text-emerald-500" />
                    </motion.div>
                    <p className="text-xs text-muted-foreground">Decoding QR code...</p>
                  </div>
                ) : uploadedPreview ? (
                  <div className="flex flex-col items-center gap-3">
                    <div className="relative group">
                      <img
                        src={uploadedPreview}
                        alt="Uploaded QR code"
                        className="h-24 w-24 rounded-lg object-cover border border-border/50 shadow-sm"
                      />
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute -top-2 -right-2 h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => {
                          e.stopPropagation();
                          clearUpload();
                        }}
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
                      <p className="text-sm font-medium text-foreground">
                        Drop a QR image here or click to browse
                      </p>
                      <p className="text-[11px] sm:text-[10px] text-muted-foreground">
                        PNG, JPG, WebP, GIF, BMP — QR code will be decoded automatically
                      </p>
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
                  <Badge variant="secondary" className="text-[10px] sm:text-[9px] shrink-0">
                    {plaintext.length} chars
                  </Badge>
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
            <span className="text-xs text-muted-foreground">
              {plaintext.length} / {maxLength} characters
            </span>
            {isOverLimit && (
              <Badge variant="destructive" className="text-[11px] sm:text-[10px] gap-1">
                <AlertTriangle className="h-3 w-3" />
                Too long for QR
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
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 sm:h-7 sm:w-7 min-w-[44px] sm:min-w-0 min-h-[44px] sm:min-h-0"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 sm:h-7 sm:w-7 min-w-[44px] sm:min-w-0 min-h-[44px] sm:min-h-0"
                onClick={handleCopyPassword}
                aria-label="Copy password"
              >
                <Copy className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Password Strength Meter */}
          <AnimatePresence>
            {pwStrength && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-2"
              >
                <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pwStrength.percent}%` }}
                    className="h-full rounded-full transition-colors"
                    style={{ backgroundColor: pwStrength.color }}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium" style={{ color: pwStrength.color }}>
                    {pwStrength.label}
                  </span>
                  <span className="text-[11px] sm:text-[10px] text-muted-foreground">
                    {pwStrength.entropy} bits entropy · {pwStrength.crackTime} to crack
                  </span>
                </div>
                {pwStrength.suggestions.length > 0 && (
                  <div className="space-y-0.5">
                    {pwStrength.suggestions.map((s, i) => (
                      <p key={i} className="text-[11px] sm:text-[10px] text-amber-600 dark:text-amber-400">
                        ⚡ {s}
                      </p>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Quick Generate Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleGeneratePassword}
            className="w-full gap-2 text-xs"
          >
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
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
            >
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

      {/* Error Display */}
      <AnimatePresence>
        {encryptError && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 p-3"
          >
            <p className="text-xs text-red-700 dark:text-red-400 flex items-center gap-2">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              {encryptError}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success Display */}
      <AnimatePresence>
        {encryptedPayload && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/30 p-4 space-y-2"
          >
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded-full bg-emerald-500 flex items-center justify-center">
                <Check className="h-3.5 w-3.5 text-white" />
              </div>
              <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                Encrypted Successfully
              </span>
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
