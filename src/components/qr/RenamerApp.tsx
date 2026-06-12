'use client';

/**
 * QRForge PRO - QR Renamer App (v1 - Zero-Failure Engineering)
 * Upload or paste any QR code → edit its content → generate new QR
 *
 * Features:
 * - Upload QR image (auto-decode with jsQR + server fallback)
 * - Paste QR content directly
 * - Auto-detect QR type (URL, WiFi, Email, Phone, vCard, SMS, Location, Text)
 * - Type-specific form editors for easy editing
 * - Custom label/name for each QR code
 * - Generate new QR with modified content
 * - Download in PNG, SVG, PDF
 * - Full-screen, no-scroll, premium look
 * - Unlimited renames, 100% browser-based
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import {
  useRenamerStore,
  detectQRType,
  parseWiFiContent,
  buildWiFiContent,
  parseEmailContent,
  buildEmailContent,
  parseSMSContent,
  buildSMSContent,
  type QRContentType,
  type WiFiFields,
  type EmailFields,
  type SMSFields,
} from '@/lib/renamer-store';
import { generateQR, sanitizeFilename } from '@/lib/qr-generator';
import {
  ALLOWED_IMAGE_TYPES,
  MAX_FILE_SIZE,
  MAX_IMAGE_DIMENSION,
} from '@/lib/scanner-store';
import jsQR from 'jsqr';
import {
  Upload,
  ClipboardPaste,
  Link2,
  Wifi,
  Mail,
  Phone,
  MapPin,
  User,
  MessageSquare,
  FileText,
  QrCode,
  Download,
  Copy,
  Check,
  RotateCcw,
  Pencil,
  Tag,
  Zap,
  Shield,
  Infinity,
  ArrowRight,
  ChevronRight,
  Image as ImageLucide,
  XCircle,
  Trash2,
  History,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

// ─── Type helpers ──────────────────────────────────────────────────────────

function getTypeIcon(type: QRContentType, size = 16) {
  const s = size;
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

function getTypeLabel(type: QRContentType) {
  switch (type) {
    case 'url': return 'URL';
    case 'email': return 'Email';
    case 'phone': return 'Phone';
    case 'wifi': return 'WiFi';
    case 'vcard': return 'vCard';
    case 'sms': return 'SMS';
    case 'geo': return 'Location';
    case 'other': return 'Calendar';
    default: return 'Text';
  }
}

function getTypeColor(type: QRContentType) {
  switch (type) {
    case 'url': return 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300';
    case 'email': return 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300';
    case 'phone': return 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300';
    case 'wifi': return 'bg-purple-100 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300';
    case 'vcard': return 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300';
    case 'sms': return 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/40 dark:text-cyan-300';
    case 'geo': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300';
    case 'other': return 'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300';
    default: return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
  }
}

function getTypeAccent(type: QRContentType) {
  switch (type) {
    case 'url': return 'blue';
    case 'email': return 'amber';
    case 'phone': return 'green';
    case 'wifi': return 'purple';
    case 'vcard': return 'rose';
    case 'sms': return 'cyan';
    case 'geo': return 'emerald';
    default: return 'gray';
  }
}

// ─── Image downscale utility ────────────────────────────────────────────────

function downscaleImage(img: HTMLImageElement, maxDim: number) {
  let w = img.naturalWidth;
  let h = img.naturalHeight;
  if (w > maxDim || h > maxDim) {
    const ratio = Math.min(maxDim / w, maxDim / h);
    w = Math.max(1, Math.round(w * ratio));
    h = Math.max(1, Math.round(h * ratio));
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (ctx) ctx.drawImage(img, 0, 0, w, h);
  return { canvas, width: w, height: h };
}

// ─── Import Step ────────────────────────────────────────────────────────────

function ImportStep() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [pasteValue, setPasteValue] = useState('');
  const [activeTab, setActiveTab] = useState<'upload' | 'paste'>('upload');

  const setImportedContent = useRenamerStore((s) => s.setImportedContent);
  const setImportMethod = useRenamerStore((s) => s.setImportMethod);
  const setStep = useRenamerStore((s) => s.setStep);
  const setError = useRenamerStore((s) => s.setError);
  const error = useRenamerStore((s) => s.error);

  const processImage = useCallback(async (file: File) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError('Unsupported file type. Please upload a PNG, JPG, WebP, GIF, or BMP image.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError(`File too large. Maximum size is ${Math.round(MAX_FILE_SIZE / 1024 / 1024)}MB.`);
      return;
    }

    setProcessing(true);
    setError(null);
    let objectUrl: string | null = null;

    try {
      const img = new Image();
      objectUrl = URL.createObjectURL(file);
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image.'));
        img.src = objectUrl;
      });

      const { canvas, width, height } = downscaleImage(img, MAX_IMAGE_DIMENSION);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Canvas not available.');

      const imageData = ctx.getImageData(0, 0, width, height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'attemptBoth',
      });

      if (code?.data) {
        setImportedContent(code.data);
        setImportMethod('upload');
        setStep('edit');
        return;
      }

      // Server fallback
      try {
        const base64 = canvas.toDataURL('image/png').split(',')[1];
        const response = await fetch('/api/scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: base64 }),
        });
        const result = await response.json();
        if (result.success && typeof result.data?.content === 'string') {
          setImportedContent(result.data.content);
          setImportMethod('upload');
          setStep('edit');
          return;
        }
      } catch { /* fallback failed */ }

      setError('No QR code found in this image. Try a clearer image.');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to process image.';
      setError(message);
    } finally {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setProcessing(false);
    }
  }, [setImportedContent, setImportMethod, setStep, setError]);

  const handlePasteSubmit = useCallback(() => {
    const trimmed = pasteValue.trim();
    if (!trimmed) {
      setError('Please paste QR code content first.');
      return;
    }
    setError(null);
    setImportedContent(trimmed);
    setImportMethod('paste');
    setStep('edit');
  }, [pasteValue, setImportedContent, setImportMethod, setStep, setError]);

  return (
    <div className="w-full h-full flex flex-col">
      {/* Tab toggle */}
      <div className="shrink-0 flex items-center gap-0.5 p-0.5 rounded-xl bg-muted/50 border border-border/30 mx-auto mb-4">
        <button
          onClick={() => setActiveTab('upload')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-[11px] font-semibold transition-all ${
            activeTab === 'upload'
              ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Upload className="h-3.5 w-3.5" />
          Upload Image
        </button>
        <button
          onClick={() => setActiveTab('paste')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-[11px] font-semibold transition-all ${
            activeTab === 'paste'
              ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <ClipboardPaste className="h-3.5 w-3.5" />
          Paste Content
        </button>
      </div>

      {/* Upload tab */}
      {activeTab === 'upload' && (
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex-1 min-h-0 flex flex-col"
        >
          <div
            onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const file = e.dataTransfer.files?.[0];
              if (file && ALLOWED_IMAGE_TYPES.includes(file.type)) processImage(file);
            }}
            onClick={() => !processing && fileInputRef.current?.click()}
            className={`
              flex-1 min-h-0 flex flex-col items-center justify-center gap-4
              rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-200
              ${processing ? 'pointer-events-none' : ''}
              ${dragActive
                ? 'border-rose-400 bg-rose-50/80 dark:bg-rose-950/20 scale-[1.005]'
                : 'border-border/50 hover:border-rose-400/40 bg-muted/10 hover:bg-muted/20'
              }
            `}
            role="button"
            tabIndex={0}
            aria-label="Upload QR code image"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
            }}
          >
            {processing ? (
              <div className="flex flex-col items-center gap-3">
                <div className="h-12 w-12 rounded-2xl border-[3px] border-muted-foreground/20 border-t-rose-500 animate-spin" />
                <p className="text-sm font-semibold text-muted-foreground">Decoding QR code...</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 px-6 text-center">
                <div className={`h-14 w-14 rounded-2xl flex items-center justify-center transition-all ${dragActive ? 'bg-rose-100 dark:bg-rose-950/40 scale-110' : 'bg-muted/60'}`}>
                  <Upload className={`h-7 w-7 ${dragActive ? 'text-rose-500' : 'text-muted-foreground'}`} />
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground mb-0.5">
                    {dragActive ? 'Drop Your QR Image' : 'Upload QR Code Image'}
                  </p>
                  <p className="text-xs text-muted-foreground">Drag & drop or click to browse</p>
                  <p className="text-[10px] text-muted-foreground/60 mt-1">PNG, JPG, WebP, GIF, BMP</p>
                </div>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.webp,.gif,.bmp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) processImage(file);
                e.target.value = '';
              }}
              className="hidden"
              aria-hidden="true"
            />
          </div>
        </motion.div>
      )}

      {/* Paste tab */}
      {activeTab === 'paste' && (
        <motion.div
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex-1 min-h-0 flex flex-col gap-3"
        >
          <div className="flex-1 min-h-0 flex flex-col">
            <label className="text-xs font-bold text-foreground mb-1.5 flex items-center gap-1.5">
              <ClipboardPaste className="h-3.5 w-3.5 text-rose-500" />
              Paste QR Code Content
            </label>
            <textarea
              value={pasteValue}
              onChange={(e) => setPasteValue(e.target.value)}
              placeholder="Paste any QR code content here...&#10;&#10;Examples:&#10;https://example.com&#10;WIFI:T:WPA;S:MyWiFi;P:password;;&#10;mailto:hello@example.com&#10;tel:+1234567890&#10;Any text content..."
              className="flex-1 min-h-[120px] w-full rounded-xl border border-border/50 bg-muted/20 px-4 py-3 text-sm font-mono text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-400/50 resize-none transition-all"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handlePasteSubmit();
              }}
            />
          </div>
          <Button
            onClick={handlePasteSubmit}
            disabled={!pasteValue.trim()}
            className="w-full gap-2 bg-rose-500 hover:bg-rose-600 text-white h-10"
          >
            <ArrowRight className="h-4 w-4" />
            Continue to Edit
          </Button>
        </motion.div>
      )}

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mt-3"
            role="alert"
          >
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/30 flex items-start gap-2.5">
              <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
              <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Type-Specific Form Editors ─────────────────────────────────────────────

function WifiEditor() {
  const editedContent = useRenamerStore((s) => s.editedContent);
  const setEditedContent = useRenamerStore((s) => s.setEditedContent);
  const [fields, setFields] = useState<WiFiFields>(() => parseWiFiContent(editedContent));

  const updateField = (key: keyof WiFiFields, value: string | boolean) => {
    const updated = { ...fields, [key]: value };
    setFields(updated);
    setEditedContent(buildWiFiContent(updated));
  };

  return (
    <div className="space-y-3">
      <div>
        <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">Network Name (SSID)</label>
        <input
          type="text"
          value={fields.ssid}
          onChange={(e) => updateField('ssid', e.target.value)}
          className="w-full h-9 rounded-lg border border-border/50 bg-muted/20 px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-400/50 transition-all"
          placeholder="MyWiFi"
        />
      </div>
      <div>
        <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">Password</label>
        <input
          type="text"
          value={fields.password}
          onChange={(e) => updateField('password', e.target.value)}
          className="w-full h-9 rounded-lg border border-border/50 bg-muted/20 px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-400/50 transition-all"
          placeholder="password123"
        />
      </div>
      <div className="flex gap-3">
        <div className="flex-1">
          <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">Encryption</label>
          <select
            value={fields.encryption}
            onChange={(e) => updateField('encryption', e.target.value)}
            className="w-full h-9 rounded-lg border border-border/50 bg-muted/20 px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-400/50 transition-all"
          >
            <option value="WPA">WPA/WPA2</option>
            <option value="WEP">WEP</option>
            <option value="nopass">None</option>
          </select>
        </div>
        <div className="flex items-end gap-2 pb-0.5">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={fields.hidden}
              onChange={(e) => updateField('hidden', e.target.checked)}
              className="h-4 w-4 rounded border-border/50 accent-rose-500"
            />
            <span className="text-[11px] text-muted-foreground">Hidden</span>
          </label>
        </div>
      </div>
    </div>
  );
}

function EmailEditor() {
  const editedContent = useRenamerStore((s) => s.editedContent);
  const setEditedContent = useRenamerStore((s) => s.setEditedContent);
  const [fields, setFields] = useState<EmailFields>(() => parseEmailContent(editedContent));

  const updateField = (key: keyof EmailFields, value: string) => {
    const updated = { ...fields, [key]: value };
    setFields(updated);
    setEditedContent(buildEmailContent(updated));
  };

  return (
    <div className="space-y-3">
      <div>
        <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">To</label>
        <input
          type="email"
          value={fields.to}
          onChange={(e) => updateField('to', e.target.value)}
          className="w-full h-9 rounded-lg border border-border/50 bg-muted/20 px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-400/50 transition-all"
          placeholder="hello@example.com"
        />
      </div>
      <div>
        <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">Subject</label>
        <input
          type="text"
          value={fields.subject}
          onChange={(e) => updateField('subject', e.target.value)}
          className="w-full h-9 rounded-lg border border-border/50 bg-muted/20 px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-400/50 transition-all"
          placeholder="Hello!"
        />
      </div>
      <div>
        <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">Body</label>
        <textarea
          value={fields.body}
          onChange={(e) => updateField('body', e.target.value)}
          className="w-full h-20 rounded-lg border border-border/50 bg-muted/20 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-400/50 resize-none transition-all"
          placeholder="Message body..."
        />
      </div>
    </div>
  );
}

function SMSEditor() {
  const editedContent = useRenamerStore((s) => s.editedContent);
  const setEditedContent = useRenamerStore((s) => s.setEditedContent);
  const [fields, setFields] = useState<SMSFields>(() => parseSMSContent(editedContent));

  const updateField = (key: keyof SMSFields, value: string) => {
    const updated = { ...fields, [key]: value };
    setFields(updated);
    setEditedContent(buildSMSContent(updated));
  };

  return (
    <div className="space-y-3">
      <div>
        <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">Phone Number</label>
        <input
          type="tel"
          value={fields.phone}
          onChange={(e) => updateField('phone', e.target.value)}
          className="w-full h-9 rounded-lg border border-border/50 bg-muted/20 px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-400/50 transition-all"
          placeholder="+1234567890"
        />
      </div>
      <div>
        <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">Message</label>
        <textarea
          value={fields.message}
          onChange={(e) => updateField('message', e.target.value)}
          className="w-full h-20 rounded-lg border border-border/50 bg-muted/20 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-400/50 resize-none transition-all"
          placeholder="Your message..."
        />
      </div>
    </div>
  );
}

function SimpleEditor({ label, placeholder, prefix }: { label: string; placeholder: string; prefix: string }) {
  const editedContent = useRenamerStore((s) => s.editedContent);
  const setEditedContent = useRenamerStore((s) => s.setEditedContent);
  const [value, setValue] = useState(() => editedContent.replace(new RegExp(`^${prefix}`, 'i'), ''));

  return (
    <div>
      <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setEditedContent(prefix + e.target.value);
        }}
        className="w-full h-9 rounded-lg border border-border/50 bg-muted/20 px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-400/50 transition-all"
        placeholder={placeholder}
      />
    </div>
  );
}

function RawEditor() {
  const editedContent = useRenamerStore((s) => s.editedContent);
  const setEditedContent = useRenamerStore((s) => s.setEditedContent);

  return (
    <div>
      <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">Content</label>
      <textarea
        value={editedContent}
        onChange={(e) => setEditedContent(e.target.value)}
        className="w-full h-28 rounded-lg border border-border/50 bg-muted/20 px-3 py-2 text-sm font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-400/50 resize-none transition-all"
      />
    </div>
  );
}

function TypeEditor() {
  const detectedType = useRenamerStore((s) => s.detectedType);

  switch (detectedType) {
    case 'wifi': return <WifiEditor />;
    case 'email': return <EmailEditor />;
    case 'sms': return <SMSEditor />;
    case 'url': return <SimpleEditor label="URL" placeholder="https://example.com" prefix="" />;
    case 'phone': return <SimpleEditor label="Phone Number" placeholder="+1234567890" prefix="tel:" />;
    case 'geo': return <SimpleEditor label="Location" placeholder="40.7128,-74.0060" prefix="geo:" />;
    default: return <RawEditor />;
  }
}

// ─── Edit Step ──────────────────────────────────────────────────────────────

function EditStep() {
  const importedContent = useRenamerStore((s) => s.importedContent);
  const editedContent = useRenamerStore((s) => s.editedContent);
  const detectedType = useRenamerStore((s) => s.detectedType);
  const customLabel = useRenamerStore((s) => s.customLabel);
  const setCustomLabel = useRenamerStore((s) => s.setCustomLabel);
  const qrGenerating = useRenamerStore((s) => s.qrGenerating);
  const qrGenerated = useRenamerStore((s) => s.qrGenerated);
  const qrDataUrl = useRenamerStore((s) => s.qrDataUrl);
  const setStep = useRenamerStore((s) => s.setStep);
  const setQRGenerating = useRenamerStore((s) => s.setQRGenerating);
  const setQRResult = useRenamerStore((s) => s.setQRResult);
  const clearQRResult = useRenamerStore((s) => s.clearQRResult);
  const setError = useRenamerStore((s) => s.setError);
  const addToHistory = useRenamerStore((s) => s.addToHistory);
  const foregroundColor = useRenamerStore((s) => s.foregroundColor);
  const backgroundColor = useRenamerStore((s) => s.backgroundColor);
  const errorCorrectionLevel = useRenamerStore((s) => s.errorCorrectionLevel);
  const filename = useRenamerStore((s) => s.filename);
  const setFilename = useRenamerStore((s) => s.setFilename);
  const downloadSize = useRenamerStore((s) => s.downloadSize);
  const setDownloadSize = useRenamerStore((s) => s.setDownloadSize);
  const downloadFormat = useRenamerStore((s) => s.downloadFormat);
  const setDownloadFormat = useRenamerStore((s) => s.downloadFormat);
  const setForegroundColor = useRenamerStore((s) => s.setForegroundColor);
  const setBackgroundColor = useRenamerStore((s) => s.setBackgroundColor);
  const setErrorCorrectionLevel = useRenamerStore((s) => s.setErrorCorrectionLevel);

  const [copied, setCopied] = useState(false);

  const hasChanges = editedContent !== importedContent;

  const handleGenerate = useCallback(async () => {
    if (!editedContent.trim()) {
      setError('Content cannot be empty.');
      return;
    }
    setQRGenerating(true);
    setError(null);
    try {
      const result = await generateQR(editedContent, {
        errorCorrectionLevel,
        width: downloadSize,
        color: { dark: foregroundColor, light: backgroundColor },
      });
      if (result.success && result.dataUrl && result.svgString) {
        setQRResult({ dataUrl: result.dataUrl, svgString: result.svgString });
        const label = customLabel.trim() || getTypeLabel(detectedType);
        addToHistory({
          label,
          originalContent: importedContent,
          editedContent,
          type: detectedType,
          qrDataUrl: result.dataUrl,
          qrSvgString: result.svgString,
        });
      } else {
        setError(result.error || 'Failed to generate QR code.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Generation failed.');
    }
  }, [editedContent, errorCorrectionLevel, downloadSize, foregroundColor, backgroundColor, customLabel, detectedType, importedContent, setQRGenerating, setQRResult, setError, addToHistory]);

  const handleDownload = useCallback(async () => {
    if (!editedContent.trim()) return;
    try {
      const { downloadPNG, downloadSVG, downloadPDF } = await import('@/lib/qr-generator');
      const opts = {
        errorCorrectionLevel,
        width: downloadSize,
        color: { dark: foregroundColor, light: backgroundColor },
        filename: sanitizeFilename(filename || 'renamed-qr-code'),
      };
      if (downloadFormat === 'png') await downloadPNG(editedContent, opts);
      else if (downloadFormat === 'svg') await downloadSVG(editedContent, opts);
      else await downloadPDF(editedContent, opts);
      toast.success(`Downloaded as ${downloadFormat.toUpperCase()}`);
    } catch {
      toast.error('Download failed.');
    }
  }, [editedContent, downloadFormat, downloadSize, errorCorrectionLevel, foregroundColor, backgroundColor, filename]);

  const handleCopyImage = useCallback(async () => {
    if (!qrDataUrl) return;
    try {
      const { copyToClipboard } = await import('@/lib/qr-generator');
      await copyToClipboard(editedContent, {
        errorCorrectionLevel,
        width: downloadSize,
        color: { dark: foregroundColor, light: backgroundColor },
      });
      setCopied(true);
      toast.success('Copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Copy failed.');
    }
  }, [qrDataUrl, editedContent, errorCorrectionLevel, downloadSize, foregroundColor, backgroundColor]);

  // Track previous values to detect changes
  const prevContentRef = useRef(editedContent);
  const prevFgRef = useRef(foregroundColor);
  const prevBgRef = useRef(backgroundColor);
  const prevEccRef = useRef(errorCorrectionLevel);

  useEffect(() => {
    const changed = (
      editedContent !== prevContentRef.current ||
      foregroundColor !== prevFgRef.current ||
      backgroundColor !== prevBgRef.current ||
      errorCorrectionLevel !== prevEccRef.current
    );
    prevContentRef.current = editedContent;
    prevFgRef.current = foregroundColor;
    prevBgRef.current = backgroundColor;
    prevEccRef.current = errorCorrectionLevel;

    if (changed && qrGenerated) {
      clearQRResult();
    }
  }, [editedContent, foregroundColor, backgroundColor, errorCorrectionLevel, qrGenerated, clearQRResult]);

  return (
    <div className="w-full h-full flex flex-col overflow-y-auto">
      <div className="flex-1 min-h-0 space-y-4">
        {/* Detected type badge */}
        <div className="flex items-center gap-2">
          <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${getTypeColor(detectedType)}`}>
            {getTypeIcon(detectedType, 16)}
          </div>
          <Badge variant="secondary" className="text-[10px]">{getTypeLabel(detectedType)}</Badge>
          {hasChanges && (
            <Badge className="bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-0 text-[9px] gap-0.5">
              <Pencil className="h-2.5 w-2.5" /> Modified
            </Badge>
          )}
        </div>

        {/* Custom label / name */}
        <div>
          <label className="text-[11px] font-semibold text-muted-foreground mb-1 flex items-center gap-1.5">
            <Tag className="h-3 w-3 text-rose-500" />
            QR Code Name
          </label>
          <input
            type="text"
            value={customLabel}
            onChange={(e) => setCustomLabel(e.target.value)}
            placeholder={`My ${getTypeLabel(detectedType)} QR Code`}
            className="w-full h-9 rounded-lg border border-border/50 bg-muted/20 px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-400/50 transition-all"
          />
        </div>

        {/* Type-specific editor */}
        <TypeEditor />

        {/* Original content reference (collapsible) */}
        <details className="group">
          <summary className="text-[10px] font-semibold text-muted-foreground cursor-pointer hover:text-foreground transition-colors flex items-center gap-1">
            <ChevronRight className="h-3 w-3 transition-transform group-open:rotate-90" />
            Original content (read-only)
          </summary>
          <div className="mt-1.5 p-2.5 rounded-lg bg-muted/20 border border-border/20">
            <p className="text-[10px] font-mono text-muted-foreground break-all whitespace-pre-wrap leading-relaxed">
              {importedContent}
            </p>
          </div>
        </details>

        {/* Advanced options */}
        <details className="group">
          <summary className="text-[10px] font-semibold text-muted-foreground cursor-pointer hover:text-foreground transition-colors flex items-center gap-1">
            <ChevronRight className="h-3 w-3 transition-transform group-open:rotate-90" />
            Advanced Options
          </summary>
          <div className="mt-2 space-y-3 p-3 rounded-xl bg-muted/10 border border-border/20">
            {/* Colors */}
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="text-[10px] font-semibold text-muted-foreground mb-1 block">Foreground</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={foregroundColor} onChange={(e) => setForegroundColor(e.target.value)} className="h-7 w-7 rounded cursor-pointer border-0" />
                  <span className="text-[10px] font-mono text-muted-foreground">{foregroundColor}</span>
                </div>
              </div>
              <div className="flex-1">
                <label className="text-[10px] font-semibold text-muted-foreground mb-1 block">Background</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={backgroundColor} onChange={(e) => setBackgroundColor(e.target.value)} className="h-7 w-7 rounded cursor-pointer border-0" />
                  <span className="text-[10px] font-mono text-muted-foreground">{backgroundColor}</span>
                </div>
              </div>
            </div>
            {/* ECC */}
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground mb-1 block">Error Correction</label>
              <div className="flex gap-1">
                {(['L', 'M', 'Q', 'H'] as const).map((level) => (
                  <button
                    key={level}
                    onClick={() => setErrorCorrectionLevel(level)}
                    className={`flex-1 py-1.5 rounded-md text-[10px] font-semibold transition-all ${
                      errorCorrectionLevel === level
                        ? 'bg-rose-500 text-white'
                        : 'bg-muted/40 text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
            {/* Size + Format */}
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="text-[10px] font-semibold text-muted-foreground mb-1 block">Size</label>
                <select
                  value={downloadSize}
                  onChange={(e) => setDownloadSize(Number(e.target.value))}
                  className="w-full h-7 rounded-md border border-border/50 bg-muted/20 px-2 text-[11px] text-foreground"
                >
                  <option value={256}>256px</option>
                  <option value={512}>512px</option>
                  <option value={1024}>1024px</option>
                  <option value={1536}>1536px</option>
                  <option value={2048}>2048px</option>
                  <option value={3840}>3840px (4K)</option>
                </select>
              </div>
              <div className="flex-1">
                <label className="text-[10px] font-semibold text-muted-foreground mb-1 block">Format</label>
                <select
                  value={downloadFormat}
                  onChange={(e) => setDownloadFormat(e.target.value as 'png' | 'svg' | 'pdf')}
                  className="w-full h-7 rounded-md border border-border/50 bg-muted/20 px-2 text-[11px] text-foreground"
                >
                  <option value="png">PNG</option>
                  <option value="svg">SVG</option>
                  <option value="pdf">PDF</option>
                </select>
              </div>
            </div>
            {/* Filename */}
            <div>
              <label className="text-[10px] font-semibold text-muted-foreground mb-1 block">Filename</label>
              <input
                type="text"
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                className="w-full h-7 rounded-md border border-border/50 bg-muted/20 px-2 text-[11px] text-foreground focus:outline-none focus:ring-1 focus:ring-rose-500/30"
              />
            </div>
          </div>
        </details>

        {/* QR Preview (after generation) */}
        {qrGenerated && qrDataUrl && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center gap-3 p-4 rounded-xl bg-muted/10 border border-border/20"
          >
            <img
              src={qrDataUrl}
              alt="Generated QR code"
              className="w-40 h-40 rounded-lg"
            />
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleCopyImage} className="gap-1.5 text-[11px] h-8">
                {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                {copied ? 'Copied!' : 'Copy'}
              </Button>
              <Button size="sm" onClick={handleDownload} className="gap-1.5 text-[11px] h-8 bg-rose-500 hover:bg-rose-600 text-white">
                <Download className="h-3 w-3" />
                Download {downloadFormat.toUpperCase()}
              </Button>
            </div>
          </motion.div>
        )}
      </div>

      {/* Action buttons - sticky bottom */}
      <div className="shrink-0 pt-3 flex items-center gap-2 border-t border-border/20">
        <Button
          variant="outline"
          onClick={() => {
            clearQRResult();
            setStep('import');
          }}
          className="gap-1.5 text-xs h-9"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Back
        </Button>
        <div className="flex-1" />
        <Button
          onClick={handleGenerate}
          disabled={qrGenerating || !editedContent.trim()}
          className="gap-1.5 text-xs h-9 bg-rose-500 hover:bg-rose-600 text-white min-w-[140px]"
        >
          {qrGenerating ? (
            <div className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
          ) : (
            <QrCode className="h-3.5 w-3.5" />
          )}
          {qrGenerating ? 'Generating...' : 'Generate QR Code'}
        </Button>
      </div>
    </div>
  );
}

// ─── History Panel ──────────────────────────────────────────────────────────

function RenamerHistory() {
  const history = useRenamerStore((s) => s.history);
  const removeFromHistory = useRenamerStore((s) => s.removeFromHistory);
  const clearHistory = useRenamerStore((s) => s.clearHistory);
  const renameCount = useRenamerStore((s) => s.renameCount);
  const [open, setOpen] = useState(false);

  if (history.length === 0 && renameCount === 0) return null;

  return (
    <div className="w-full">
      <div className="flex items-center justify-between">
        <button
          onClick={() => setOpen(!open)}
          className="flex items-center gap-1.5 hover:opacity-80 transition-opacity"
          aria-expanded={open}
        >
          <History className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-[11px] font-bold text-foreground">History</span>
          {renameCount > 0 && (
            <Badge variant="secondary" className="text-[9px] px-1.5 py-0">{renameCount}</Badge>
          )}
          <ChevronRight className={`h-3 w-3 text-muted-foreground transition-transform ${open ? 'rotate-90' : ''}`} />
        </button>
        {history.length > 0 && (
          <button
            onClick={(e) => { e.stopPropagation(); clearHistory(); }}
            className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-destructive transition-colors px-1.5 py-0.5 rounded hover:bg-destructive/10"
          >
            <Trash2 className="h-3 w-3" /> Clear
          </button>
        )}
      </div>
      <AnimatePresence>
        {open && history.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="space-y-0.5 mt-2 max-h-32 overflow-y-auto">
              {history.slice(0, 10).map((entry) => (
                <div key={entry.id} className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-muted/50 transition-colors group">
                  <div className={`h-6 w-6 rounded-md flex items-center justify-center shrink-0 ${getTypeColor(entry.type)}`}>
                    {getTypeIcon(entry.type, 10)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-semibold text-foreground truncate">{entry.label}</p>
                    <p className="text-[8px] text-muted-foreground">
                      {getTypeLabel(entry.type)} · {new Date(entry.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                  <button
                    onClick={() => removeFromHistory(entry.id)}
                    className="h-5 w-5 rounded flex items-center justify-center opacity-60 hover:opacity-100 hover:bg-destructive/10 hover:text-destructive transition-all"
                  >
                    <XCircle className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Main Renamer App ──────────────────────────────────────────────────────

export function RenamerApp() {
  const step = useRenamerStore((s) => s.step);
  const resetAll = useRenamerStore((s) => s.resetAll);
  const renameCount = useRenamerStore((s) => s.renameCount);
  const error = useRenamerStore((s) => s.error);

  return (
    <div className="flex-1 flex flex-col min-h-0 relative overflow-hidden">
      <div className="flex-1 min-h-0 flex flex-col px-3 sm:px-4 pt-2 sm:pt-3">
        {/* Top bar */}
        <div className="shrink-0 flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
          <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-gradient-to-br from-rose-500 to-rose-600 flex items-center justify-center shadow-lg shadow-rose-500/20">
            <Pencil className="h-4 w-4 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xs sm:text-sm font-bold text-foreground">QR Renamer</h1>
            <p className="text-[9px] sm:text-[10px] text-muted-foreground truncate">
              {renameCount > 0 ? `${renameCount} renamed · ` : ''}Edit any QR code content
            </p>
          </div>
          <div className="flex-1" />
          <div className="hidden sm:flex items-center gap-1.5">
            <Badge variant="secondary" className="text-[9px] gap-0.5 px-1.5">
              <Zap className="h-2.5 w-2.5 text-amber-500" /> Fast
            </Badge>
            <Badge variant="secondary" className="text-[9px] gap-0.5 px-1.5">
              <Shield className="h-2.5 w-2.5 text-emerald-500" /> Secure
            </Badge>
            <Badge variant="secondary" className="text-[9px] gap-0.5 px-1.5">
              <Infinity className="h-2.5 w-2.5 text-blue-500" /> Unlimited
            </Badge>
          </div>
        </div>

        {/* Step indicator */}
        <div className="shrink-0 flex items-center gap-1 mb-4">
          {[
            { key: 'import', label: 'Import', icon: Upload },
            { key: 'edit', label: 'Edit & Rename', icon: Pencil },
          ].map((s, i) => {
            const stepOrder = ['import', 'edit'] as const;
            const currentIndex = stepOrder.indexOf(step as typeof stepOrder[number]);
            const thisIndex = i;
            const isActive = step === s.key;
            const isDone = currentIndex > thisIndex;
            return (
              <div key={s.key} className="flex items-center gap-1">
                <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold transition-all ${
                  isActive ? 'bg-rose-500 text-white' :
                  isDone ? 'bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300' :
                  'bg-muted/40 text-muted-foreground'
                }`}>
                  {isDone ? <Check className="h-3 w-3" /> : <s.icon className="h-3 w-3" />}
                  {s.label}
                </div>
                {i < 1 && (
                  <ChevronRight className="h-3 w-3 text-muted-foreground/40" />
                )}
              </div>
            );
          })}
        </div>

        {/* Main content */}
        <div className="flex-1 min-h-0">
          {step === 'import' && <ImportStep />}
          {step === 'edit' && <EditStep />}
        </div>
      </div>

      {/* Bottom section */}
      <div className="shrink-0 px-4 pb-3 pt-2 space-y-2">
        {/* Supported types */}
        <div className="flex items-center justify-center gap-3 flex-wrap">
          {[
            { icon: Link2, label: 'URL', color: 'text-blue-500' },
            { icon: Wifi, label: 'WiFi', color: 'text-purple-500' },
            { icon: Mail, label: 'Email', color: 'text-amber-500' },
            { icon: Phone, label: 'Phone', color: 'text-green-500' },
            { icon: User, label: 'vCard', color: 'text-rose-500' },
            { icon: MessageSquare, label: 'SMS', color: 'text-cyan-500' },
            { icon: MapPin, label: 'Location', color: 'text-emerald-500' },
            { icon: FileText, label: 'Text', color: 'text-gray-500' },
          ].map((t) => (
            <div key={t.label} className="flex items-center gap-1">
              <t.icon className={`h-3 w-3 ${t.color}`} />
              <span className="text-[9px] text-muted-foreground">{t.label}</span>
            </div>
          ))}
        </div>

        {/* History */}
        <RenamerHistory />

        {/* Privacy note */}
        <div className="flex items-center justify-center gap-1 text-muted-foreground/40">
          <Shield className="h-2.5 w-2.5" />
          <p className="text-[8px]">Primarily browser-based · Zero tracking · Unlimited renames</p>
        </div>
      </div>
    </div>
  );
}
