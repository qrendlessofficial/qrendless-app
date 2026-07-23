'use client';

import { useCallback, useRef, useState } from 'react';
import { useProtectStore } from '@/lib/qr-protect-store';
import { decrypt, isEncryptedPayload } from '@/lib/qr-crypto';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Unlock,
  Eye,
  EyeOff,
  RefreshCw,
  AlertTriangle,
  Check,
  Copy,
  Upload,
  ShieldCheck,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

export function DecryptPanel() {
  const {
    decryptInput,
    setDecryptInput,
    decryptPassword,
    setDecryptPassword,
    decryptedText,
    setDecryptedText,
    isDecrypting,
    setIsDecrypting,
    decryptError,
    setDecryptError,
  } = useProtectStore();

  const [showPassword, setShowPassword] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isValidPayload = isEncryptedPayload(decryptInput.trim());

  const handleUploadQR = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      try {
        const img = new Image();
        const url = URL.createObjectURL(file);

        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Failed to load image'));
          img.src = url;
        });

        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas not available');
        ctx.drawImage(img, 0, 0);
        URL.revokeObjectURL(url);

        const jsQR = (await import('jsqr')).default;
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const qrResult = jsQR(imageData.data, imageData.width, imageData.height);

        if (qrResult) {
          setDecryptInput(qrResult.data);
          if (isEncryptedPayload(qrResult.data)) {
            toast.success('Encrypted QR detected — enter password to decrypt');
          } else {
            toast.info('QR decoded but it is not a protected QR');
          }
        } else {
          toast.error('No QR code found in the image');
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to read image');
      }

      if (fileInputRef.current) fileInputRef.current.value = '';
    },
    [setDecryptInput]
  );

  const handleDecrypt = useCallback(async () => {
    const input = decryptInput.trim();
    if (!input) {
      setDecryptError('Please enter or upload encrypted data');
      return;
    }
    if (!decryptPassword) {
      setDecryptError('Please enter the decryption password');
      return;
    }
    if (!isEncryptedPayload(input)) {
      setDecryptError('This is not a QREndless encrypted payload. Format: QRP:v1:...');
      return;
    }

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
      console.warn('[DecryptPanel] copy decrypted text failed:', error);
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
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={handleUploadQR}
            className="w-full gap-2 text-xs"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload QR Image
          </Button>
          <div className="relative">
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-[11px] sm:text-[10px] text-muted-foreground/50 bg-muted/10 px-2">or paste below</span>
            </div>
            <div className="border-t border-border/30" />
          </div>
          <Textarea
            placeholder="Paste encrypted payload (QRP:v1:...) or upload a QR image above"
            value={decryptInput}
            onChange={(e) => setDecryptInput(e.target.value)}
            className="min-h-[80px] resize-y text-xs font-mono"
          />
          {decryptInput.trim() && !isValidPayload && (
            <p className="text-[11px] sm:text-[10px] text-amber-600 dark:text-amber-400 flex items-center gap-1">
              <AlertTriangle className="h-3 w-3" />
              Not a valid QREndless encrypted payload
            </p>
          )}
          {isValidPayload && (
            <p className="text-[11px] sm:text-[10px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <ShieldCheck className="h-3 w-3" />
              Valid encrypted payload detected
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
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 sm:h-7 sm:w-7 min-w-[44px] sm:min-w-0 min-h-[44px] sm:min-h-0"
              onClick={() => setShowPassword(!showPassword)}
            >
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
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
            >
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
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 p-3"
          >
            <p className="text-xs text-red-700 dark:text-red-400 flex items-center gap-2">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              {decryptError}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Decrypted Result */}
      <AnimatePresence>
        {decryptedText !== null && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/30 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-6 w-6 rounded-full bg-emerald-500 flex items-center justify-center">
                  <Check className="h-3.5 w-3.5 text-white" />
                </div>
                <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                  Decrypted Content
                </span>
              </div>
              <Button variant="ghost" size="sm" onClick={handleCopyDecrypted} className="gap-1.5 text-xs h-7">
                <Copy className="h-3 w-3" /> Copy
              </Button>
            </div>
            <div className="rounded-md bg-white dark:bg-black/30 p-3 border border-border/50">
              <pre className="text-xs whitespace-pre-wrap break-all font-mono text-foreground">
                {decryptedText}
              </pre>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
