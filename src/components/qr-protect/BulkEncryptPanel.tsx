'use client';

import { useCallback, useRef, useState } from 'react';
import { useProtectStore, type BulkItem } from '@/lib/qr-protect-store';
import { encrypt } from '@/lib/qr-crypto';
import { generatePassword, type CharsetKey } from '@/lib/password-utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Shield,
  Plus,
  Trash2,
  Play,
  RefreshCw,
  Check,
  AlertTriangle,
  X,
  Upload,
  Layers,
  Zap,
  ImagePlus,
  ScanLine,
  FileImage,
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

export function BulkEncryptPanel() {
  const {
    bulkItems,
    setBulkItems,
    addBulkItem,
    removeBulkItem,
    updateBulkItem,
    bulkPassword,
    setBulkPassword,
    useSamePassword,
    setUseSamePassword,
    isBulkProcessing,
    setIsBulkProcessing,
    bulkProgress,
    setBulkProgress,
  } = useProtectStore();

  const csvInputRef = useRef<HTMLTextAreaElement>(null);
  const bulkFileInputRef = useRef<HTMLInputElement>(null);
  const [csvMode, setCsvMode] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [isDecodingBulk, setIsDecodingBulk] = useState(false);
  const [decodeProgress, setDecodeProgress] = useState({ current: 0, total: 0 });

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
      const imageFiles = Array.from(files).filter((f) =>
        ACCEPTED_IMAGE_TYPES.includes(f.type)
      );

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

            newItems.push({
              id: crypto.randomUUID(),
              data: decoded,
              password: '',
              label: `${icon} ${label}: ${displayData}`,
              status: 'pending',
            });
            successCount++;
          } else {
            failCount++;
          }
        } catch (error) {
          console.warn('[BulkEncryptPanel] bulk decode entry failed:', error);
          failCount++;
        }
      }

      if (newItems.length > 0) {
        setBulkItems([...bulkItems, ...newItems]);
      }

      setIsDecodingBulk(false);
      setDecodeProgress({ current: 0, total: 0 });

      if (successCount > 0 && failCount === 0) {
        toast.success(`${successCount} QR code${successCount > 1 ? 's' : ''} decoded and added`);
      } else if (successCount > 0 && failCount > 0) {
        toast.warning(`${successCount} decoded, ${failCount} failed — make sure images contain clear QR codes`);
      } else {
        toast.error('No QR codes could be decoded from the uploaded images');
      }
    },
    [bulkItems, setBulkItems]
  );

  const handleBulkFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        await processBulkFiles(files);
      }
      if (bulkFileInputRef.current) bulkFileInputRef.current.value = '';
    },
    [processBulkFiles]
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
      if (files && files.length > 0) {
        await processBulkFiles(files);
      }
    },
    [processBulkFiles]
  );

  const handleProcessAll = useCallback(async () => {
    if (bulkItems.length === 0) {
      toast.error('Add items to process');
      return;
    }

    const pendingItems = bulkItems.filter(
      (i) => i.status === 'pending' || i.status === 'error'
    );
    if (pendingItems.length === 0) {
      toast.info('All items already processed');
      return;
    }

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
        updateBulkItem(item.id, {
          status: 'error',
          error: err instanceof Error ? err.message : 'Failed',
        });
      }

      completed++;
      setBulkProgress(Math.round((completed / pendingItems.length) * 100));
    }

    setIsBulkProcessing(false);
    const doneCount = bulkItems.filter((i) => i.status === 'done').length;
    toast.success(`Bulk encryption complete: ${doneCount} / ${bulkItems.length} items`);
  }, [bulkItems, bulkPassword, useSamePassword, setIsBulkProcessing, setBulkProgress, updateBulkItem]);

  const handleParseCSV = useCallback(() => {
    if (!csvText.trim()) {
      toast.error('Paste CSV data first');
      return;
    }

    const lines = csvText.trim().split('\n');
    const newItems: BulkItem[] = [];

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      const parts = trimmed.includes('\t') ? trimmed.split('\t') : trimmed.split(',');
      const data = parts.length >= 2 ? parts[1].trim() : parts[0].trim();
      const label = parts.length >= 2 ? parts[0].trim() : `Item ${newItems.length + 1}`;
      const password = parts.length >= 3 ? parts[2].trim() : '';

      if (data) {
        newItems.push({
          id: crypto.randomUUID(),
          data,
          password,
          label,
          status: 'pending',
        });
      }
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
          <Badge variant="secondary" className="text-[9px] ml-auto">
            {bulkItems.length} items
          </Badge>
        </div>
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-xs">Use same password for all</Label>
            <Switch
              checked={useSamePassword}
              onCheckedChange={setUseSamePassword}
            />
          </div>

          {useSamePassword && (
            <Input
              placeholder="Enter password for all items"
              value={bulkPassword}
              onChange={(e) => setBulkPassword(e.target.value)}
              className="text-sm"
              type="password"
            />
          )}
        </div>
      </div>

      {/* Bulk QR Image Upload */}
      <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border/30">
          <ImagePlus className="h-3.5 w-3.5 text-primary dark:text-foreground" />
          <span className="text-xs font-semibold">Upload QR Images</span>
        </div>
        <div className="p-4">
          <input
            ref={bulkFileInputRef}
            type="file"
            accept={ACCEPTED_EXTENSIONS}
            multiple
            className="hidden"
            onChange={handleBulkFileChange}
          />

          <motion.div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => !isDecodingBulk && bulkFileInputRef.current?.click()}
            className={`
              relative cursor-pointer rounded-xl border-2 border-dashed p-5
              transition-all duration-200 text-center
              ${isDragOver
                ? 'border-amber-500 bg-amber-50/50 dark:bg-amber-950/20 scale-[1.02]'
                : 'border-border/60 hover:border-amber-400/60 hover:bg-muted/30'
              }
              ${isDecodingBulk ? 'pointer-events-none opacity-60' : ''}
            `}
          >
            {isDecodingBulk ? (
              <div className="flex flex-col items-center gap-3">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
                >
                  <RefreshCw className="h-8 w-8 text-amber-500" />
                </motion.div>
                <div className="space-y-1.5 w-full max-w-[200px]">
                  <Progress
                    value={(decodeProgress.current / decodeProgress.total) * 100}
                    className="h-1.5"
                  />
                  <p className="text-xs text-muted-foreground">
                    Decoding {decodeProgress.current} / {decodeProgress.total}...
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <div className="h-12 w-12 rounded-full bg-amber-100 dark:bg-amber-950/40 flex items-center justify-center">
                  <FileImage className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-foreground">
                    Drop multiple QR images or click to browse
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    Each image will be decoded and added as a separate item
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>

      {/* Add Items */}
      <div className="rounded-xl border border-border/40 bg-muted/10 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-border/30">
          <span className="text-xs font-semibold">Items</span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" onClick={() => setCsvMode(!csvMode)} className="text-[10px] h-7 gap-1">
              <Upload className="h-3 w-3" />
              CSV
            </Button>
            <Button variant="outline" size="sm" onClick={addItem} className="text-[10px] h-7 gap-1">
              <Plus className="h-3 w-3" />
              Add
            </Button>
          </div>
        </div>
        <div className="p-4 space-y-2">
          {/* CSV Input */}
          <AnimatePresence>
            {csvMode && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-2"
              >
                <Textarea
                  ref={csvInputRef}
                  placeholder="Paste CSV data: label,content,password (one per line)"
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  className="min-h-[80px] text-xs font-mono"
                />
                <Button size="sm" onClick={handleParseCSV} className="w-full text-xs gap-1">
                  <Upload className="h-3 w-3" />
                  Import CSV
                </Button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Items List */}
          {bulkItems.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Layers className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p className="text-xs">No items yet. Upload QR images, add items, or import from CSV.</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {bulkItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-border/40 p-2.5 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="Label"
                      value={item.label}
                      onChange={(e) =>
                        updateBulkItem(item.id, { label: e.target.value })
                      }
                      className="h-7 text-xs flex-1"
                    />
                    <div className="shrink-0">
                      {item.status === 'done' && (
                        <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-0 text-[9px] gap-0.5">
                          <Check className="h-2.5 w-2.5" /> Done
                        </Badge>
                      )}
                      {item.status === 'encrypting' && (
                        <Badge className="bg-primary/10 text-primary dark:bg-primary/20 dark:text-foreground border-0 text-[9px] gap-0.5">
                          <RefreshCw className="h-2.5 w-2.5 animate-spin" /> Working
                        </Badge>
                      )}
                      {item.status === 'error' && (
                        <Badge className="bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300 border-0 text-[9px] gap-0.5">
                          <AlertTriangle className="h-2.5 w-2.5" /> Error
                        </Badge>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 shrink-0"
                      onClick={() => removeBulkItem(item.id)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                  <Input
                    placeholder="Content to encrypt"
                    value={item.data}
                    onChange={(e) =>
                      updateBulkItem(item.id, { data: e.target.value })
                    }
                    className="h-7 text-xs"
                  />
                  {!useSamePassword && (
                    <Input
                      placeholder="Password for this item"
                      value={item.password}
                      onChange={(e) =>
                        updateBulkItem(item.id, { password: e.target.value })
                      }
                      className="h-7 text-xs"
                      type="password"
                    />
                  )}
                  {item.error && (
                    <p className="text-[10px] text-red-600 dark:text-red-400">{item.error}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Progress */}
      <AnimatePresence>
        {(isBulkProcessing || bulkProgress > 0) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-1.5"
          >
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
            <RefreshCw className="h-4 w-4 animate-spin" />
            Encrypting... {bulkProgress}%
          </>
        ) : (
          <>
            <Shield className="h-4 w-4" />
            Encrypt All ({bulkItems.length} items)
          </>
        )}
      </Button>
    </div>
  );
}
