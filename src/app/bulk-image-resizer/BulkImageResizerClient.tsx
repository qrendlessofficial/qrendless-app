'use client';

import { IMAGE_MAX_FILE_BYTES } from '@/lib/image-size-guard';
import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import JSZip from 'jszip';
import ContentPageShell from '@/components/shared/ContentPageShell';
import ImageToolNavRail from '@/components/shared/ImageToolNavRail';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import {
  Loader2,
  Upload,
  Settings2,
  Zap,
  Shield,
  Package,
  ShoppingCart,
  Building2,
  Smartphone,
  Users,
  Boxes,
  ArrowRight,
  ArrowLeft,
  Archive,
  Image as ImageIcon,
  AlertCircle,
  X,
  Trash2,
  Percent,
  Globe,
  FileImage,
  Maximize,
  ClipboardPaste,
} from '@/components/shared/sprite-icons';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList, RelatedToolGrid } from '@/components/shared/ToolLanding';
import { DEFAULT_RELATED_TOOLS } from '@/components/shared/ImageToolShell';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';

// ─── Types ──────────────────────────────────────────────────────────────────
interface UploadedImage {
  id: string;
  file: File;
  url: string; // object URL for thumbnail
  origWidth: number;
  origHeight: number;
  origSize: number; // bytes
}

interface ProcessedImage {
  id: string;
  sourceId: string;
  name: string;
  url: string; // object URL for preview
  width: number;
  height: number;
  size: number;
  origWidth: number;
  origHeight: number;
  origSize: number;
}

interface FailedImage {
  id: string;
  name: string;
  message: string;
}

type ResizeMode = 'pixels' | 'percent';
type OutputFormat = 'original' | 'png' | 'jpeg' | 'webp';

// Resolve the export mime + extension for an output format.
// 'original' keeps each file's OWN format (JPG stays JPG, PNG stays PNG,
// WebP stays WebP) — no format change unless the user picks one on purpose.
// GIF/BMP/unknown → PNG fallback (the canvas cannot encode GIF/BMP).
function mimeFor(file: File, format: OutputFormat): { mime: string; ext: string } {
  if (format === 'png') return { mime: 'image/png', ext: 'png' };
  if (format === 'jpeg') return { mime: 'image/jpeg', ext: 'jpg' };
  if (format === 'webp') return { mime: 'image/webp', ext: 'webp' };
  const t = file.type;
  if (t === 'image/jpeg') return { mime: 'image/jpeg', ext: 'jpg' };
  if (t === 'image/webp') return { mime: 'image/webp', ext: 'webp' };
  if (t === 'image/png') return { mime: 'image/png', ext: 'png' };
  return { mime: 'image/png', ext: 'png' };
}

// ─── Marketing data ──────────────────────────────────────────────────────────
const FEATURE_CARDS = [
  {
    icon: Zap,
    title: 'Instant Bulk Resize',
    desc: 'Drop 10, 50, or 200 images and resize them all at once in seconds. Every image is processed on an HTML5 canvas — no server round-trip, no waiting in a queue.',
    color: 'from-primary-gradient-from to-primary-gradient-to',
  },
  {
    icon: Archive,
    title: 'Download as ZIP',
    desc: 'All resized images are bundled into a single ZIP archive by JSZip and saved in one click. No manual download of 50 files — one click, one ZIP, done.',
    color: 'from-emerald-600 to-emerald-500',
  },
  {
    icon: Settings2,
    title: 'Pixels or Percentage',
    desc: 'Resize by exact width and height in pixels, or drag a percentage slider from 10% to 200%. Maintain aspect ratio to scale proportionally, or stretch to exact dims.',
    color: 'from-amber-600 to-amber-500',
  },
  {
    icon: FileImage,
    title: 'PNG · JPG · WebP',
    desc: 'Output to any of three formats. Tune JPG and WebP quality from 50% to 100% to balance file size against sharpness. PNG keeps full transparency.',
    color: 'from-teal-600 to-teal-500',
  },
];

const HOW_IT_WORKS = [
  {
    icon: Upload,
    title: '1. Add Your Images',
    desc: 'Click the drop zone, drag and drop many files in, or paste from your clipboard. Thumbnails, filenames, and original dimensions appear instantly in the list below.',
  },
  {
    icon: Settings2,
    title: '2. Set Resize Options',
    desc: 'Pick pixels or percentage. Enter a target width (and height, or keep aspect ratio). Choose PNG, JPG, or WebP output. Drag the quality slider for JPG / WebP.',
  },
  {
    icon: Archive,
    title: '3. Process & Download ZIP',
    desc: 'Click Process. Watch the progress bar move image by image. See before / after dimensions and file sizes. Download all resized images as a single ZIP archive.',
  },
];

const USE_CASES = [
  { icon: ShoppingCart, name: 'E-commerce Catalogs', desc: 'Resize 100 product photos to 800×800 for your shop. Drop the whole folder, set 800px width, Process & ZIP — every photo ready for upload.' },
  { icon: Package, name: 'Blog & CMS Images', desc: 'Bulk-resize article images to 1200px wide before publishing. Keeps page weight low, layout consistent, and Core Web Vitals fast.' },
  { icon: Building2, name: 'Real Estate Listings', desc: 'Resize 50 listing photos to a uniform 1600×1200 for the MLS. Maintain aspect ratio, output as quality-85 JPG, download one ZIP.' },
  { icon: Smartphone, name: 'App & Web Thumbnails', desc: 'Generate thumbnails at 200×200 from full-size photos. Percentage mode at 25% gives a quick preview set without doing the math.' },
  { icon: Users, name: 'School & Event Photos', desc: 'Batch resize class photos or event galleries to 1024px before uploading to a shared drive — saves bandwidth and storage space.' },
  { icon: Boxes, name: 'Email & Messaging', desc: 'Shrink oversized camera photos to a friendly size before emailing or sharing. Quality-70 WebP keeps them sharp but small enough to send.' },
];

const FAQ_ITEMS = [
  {
    q: 'Is the bulk image resizer free?',
    a: 'Yes. No signup, no API key, no watermark. Resize as many images as you want in one batch — 10, 50, 200 — all for free, all in your browser.',
  },
  {
    q: 'How many images can I resize at once?',
    a: 'The tool processes as many images as your browser can hold in memory. For best performance, keep batches under ~200 images. Each image is resized on an HTML5 canvas, then bundled into a single ZIP you download in one click.',
  },
  {
    q: 'What image formats can I resize in bulk?',
    a: 'You can upload JPG, PNG, WebP, GIF, and BMP files. For output, pick PNG, JPG, or WebP. The tool resizes every image to the same settings and bundles them into one ZIP archive.',
  },
  {
    q: 'Can I resize by percentage instead of pixels?',
    a: 'Yes. Switch the resize mode to Percentage and drag the slider from 10% to 200%. Each image is resized by that percent of its own original size, so a 4000px image becomes 800px at 20% while a 2000px image becomes 400px — each keeps its own aspect ratio.',
  },
  {
    q: 'Does the tool maintain aspect ratio?',
    a: 'Yes. Toggle Maintain Aspect Ratio on, and the tool locks the width-to-height ratio per image. Enter a target width and each image gets that width with the height auto-computed from its own aspect ratio. Turn it off to stretch all images to exact width × height.',
  },
  {
    q: 'Is my data safe?',
    a: 'Yes. Every image is resized 100% in your browser via the HTML5 Canvas API. No image is uploaded to any server. The ZIP is generated client-side with JSZip. Your photos stay private on your device.',
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function loadImageFromFile(file: File): Promise<{ img: HTMLImageElement; url: string }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to decode image'));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('Canvas toBlob returned null'));
      },
      type,
      quality,
    );
  });
}

// ─── Output safety caps ──────────────────────────────────────────────────
// A 20000px input at 200% scale would create a 40000px canvas and freeze or
// OOM-kill the tab. Any scaled output larger than these caps is refused
// BEFORE any decode/canvas work and reported as a per-file failure instead.
const MAX_OUTPUT_DIM = 8192; // no output side may exceed 8192px
const MAX_OUTPUT_PIXELS = 40_000_000; // ~40 MP total budget per output image

let idCounter = 0;
function nextId(): string {
  idCounter += 1;
  return `ir-${Date.now().toString(36)}-${idCounter}`;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function BulkImageResizerClient() {
  // ── Upload state ──
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Resize settings ──
  const [resizeMode, setResizeMode] = useState<ResizeMode>('pixels');
  const [targetWidth, setTargetWidth] = useState<number>(800);
  const [targetHeight, setTargetHeight] = useState<number>(600);
  const [maintainAspect, setMaintainAspect] = useState<boolean>(true);
  const [lockDimension, setLockDimension] = useState<'width' | 'height'>('width');
  const [percent, setPercent] = useState<number>(50);
  // Default "Original" — every image downloads in its own format, no silent
  // format change. PNG/JPG/WebP convert only when the user picks them.
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('original');
  // Quality fixed at 92% for JPG/WebP — visually lossless for resizing.
  const quality = 92;

  // ── Preview selection (grid ↔ single enlarged view) ──
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // ── Processing state ──
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number }>({ current: 0, total: 0 });
  const [results, setResults] = useState<ProcessedImage[]>([]);
  const [zipUrl, setZipUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [failures, setFailures] = useState<FailedImage[]>([]);

  // ── Track object URLs we create so we can revoke them on cleanup ──
  const objectUrlsRef = useRef<Set<string>>(new Set());

  // ── Add files (shared by click + drag + paste) ──
  const addFiles = useCallback((fileList: FileList | File[] | null) => {
    if (!fileList) return;
    const incoming = Array.from(fileList).filter(
      (f) => f.type.startsWith('image/') && f.size <= IMAGE_MAX_FILE_BYTES
    );
    const sizeSkipped = Array.from(fileList).filter(
      (f) => f.type.startsWith('image/') && f.size > IMAGE_MAX_FILE_BYTES
    );
    const sizeMsg = sizeSkipped.length > 0
      ? `${sizeSkipped.length} image${sizeSkipped.length === 1 ? ' was' : 's were'} skipped — over the 50 MB per-image limit (largest: ${sizeSkipped[0].name}).`
      : null;
    if (incoming.length === 0) {
      if (sizeMsg) setError(sizeMsg);
      return;
    }
    setError(null);
    if (sizeMsg) setError(sizeMsg);

    void Promise.all(
      incoming.map(
        (file): Promise<UploadedImage | null> =>
          new Promise((resolve) => {
            const url = URL.createObjectURL(file);
            objectUrlsRef.current.add(url);
            const img = new Image();
            img.onload = () => {
              resolve({
                id: nextId(),
                file,
                url,
                origWidth: img.naturalWidth || img.width,
                origHeight: img.naturalHeight || img.height,
                origSize: file.size,
              });
            };
            img.onerror = () => {
              URL.revokeObjectURL(url);
              objectUrlsRef.current.delete(url);
              resolve(null);
            };
            img.src = url;
          }),
      ),
    ).then((resolved) => {
      const ok = resolved.filter((x): x is UploadedImage => x !== null);
      if (ok.length === 0) {
        setError('No valid images were found in the selection.');
        return;
      }
      setImages((prev) => [...prev, ...ok]);
    });
  }, []);

  // ── File input change ──
  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      addFiles(e.target.files);
      if (fileInputRef.current) fileInputRef.current.value = '';
    },
    [addFiles],
  );

  // ── Drag-drop ──
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
  }, []);
  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setDragOver(false);
      addFiles(e.dataTransfer.files);
    },
    [addFiles],
  );

  // ── Paste (window-level, only when there are images in clipboard) ──
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const data = e.clipboardData;
      if (!data) return;
      const files: File[] = [];
      for (let i = 0; i < data.items.length; i += 1) {
        const it = data.items[i];
        if (it.kind === 'file') {
          const f = it.getAsFile();
          if (f && f.type.startsWith('image/')) files.push(f);
        }
      }
      if (files.length > 0) {
        e.preventDefault();
        addFiles(files);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [addFiles]);

  // ── Cleanup all object URLs on unmount ──
  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    };
  }, []);

  // ── Remove one image from the list ──
  const removeImage = useCallback((id: string) => {
    setSelectedId((sel) => (sel === id ? null : sel));
    setImages((prev) => {
      const target = prev.find((x) => x.id === id);
      if (target) {
        URL.revokeObjectURL(target.url);
        objectUrlsRef.current.delete(target.url);
      }
      return prev.filter((x) => x.id !== id);
    });
  }, []);

  // ── Clear all images ──
  const clearAll = useCallback(() => {
    setSelectedId(null);
    setImages((prev) => {
      prev.forEach((x) => {
        URL.revokeObjectURL(x.url);
        objectUrlsRef.current.delete(x.url);
      });
      return [];
    });
    setResults((prev) => {
      prev.forEach((r) => {
        URL.revokeObjectURL(r.url);
        objectUrlsRef.current.delete(r.url);
      });
      return [];
    });
    if (zipUrl) {
      URL.revokeObjectURL(zipUrl);
      objectUrlsRef.current.delete(zipUrl);
      setZipUrl(null);
    }
    setError(null);
    setFailures([]);
    setProgress({ current: 0, total: 0 });
  }, [zipUrl]);

  // ── Edit width / height (with maintain-aspect lock) ──
  const onWidthChange = useCallback(
    (val: number) => {
      setTargetWidth(val);
      if (maintainAspect) setLockDimension('width');
    },
    [maintainAspect],
  );
  const onHeightChange = useCallback(
    (val: number) => {
      setTargetHeight(val);
      if (maintainAspect) setLockDimension('height');
    },
    [maintainAspect],
  );

  // ── Toggle maintain aspect ──
  const toggleMaintainAspect = useCallback(() => {
    setMaintainAspect((prev) => !prev);
  }, []);

  // ── Total uploaded bytes & dimensions ──
  const totals = useMemo(() => {
    const bytes = images.reduce((s, i) => s + i.origSize, 0);
    const minW = images.length ? Math.min(...images.map((i) => i.origWidth)) : 0;
    const maxW = images.length ? Math.max(...images.map((i) => i.origWidth)) : 0;
    const minH = images.length ? Math.min(...images.map((i) => i.origHeight)) : 0;
    const maxH = images.length ? Math.max(...images.map((i) => i.origHeight)) : 0;
    return { bytes, minW, maxW, minH, maxH };
  }, [images]);

  const totalSaved = useMemo(() => {
    if (results.length === 0) return 0;
    const before = results.reduce((s, r) => s + r.origSize, 0);
    const after = results.reduce((s, r) => s + r.size, 0);
    return before - after;
  }, [results]);

  // ── Compute target dims for a given image (for display + processing) ──
  const computeDims = useCallback(
    (img: { origWidth: number; origHeight: number }): { w: number; h: number } => {
      const { origWidth: ow, origHeight: oh } = img;
      if (resizeMode === 'percent') {
        return {
          w: Math.max(1, Math.round((ow * percent) / 100)),
          h: Math.max(1, Math.round((oh * percent) / 100)),
        };
      }
      // pixels mode
      if (maintainAspect) {
        if (lockDimension === 'width' && targetWidth > 0) {
          return { w: targetWidth, h: Math.max(1, Math.round((targetWidth * oh) / ow)) };
        }
        if (lockDimension === 'height' && targetHeight > 0) {
          return { h: targetHeight, w: Math.max(1, Math.round((targetHeight * ow) / oh)) };
        }
      }
      return {
        w: targetWidth > 0 ? targetWidth : ow,
        h: targetHeight > 0 ? targetHeight : oh,
      };
    },
    [resizeMode, percent, maintainAspect, lockDimension, targetWidth, targetHeight],
  );

  // ── The big one: process + zip ──
  const handleProcessAndZip = useCallback(async () => {
    if (images.length === 0) {
      setError('Add at least one image first.');
      return;
    }
    setError(null);
    setFailures([]);
    setProcessing(true);
    setProgress({ current: 0, total: images.length });
    // Clean up previous results
    setResults((prev) => {
      prev.forEach((r) => {
        URL.revokeObjectURL(r.url);
        objectUrlsRef.current.delete(r.url);
      });
      return [];
    });
    if (zipUrl) {
      URL.revokeObjectURL(zipUrl);
      objectUrlsRef.current.delete(zipUrl);
      setZipUrl(null);
    }

    const zip = new JSZip();
    const usedNames = new Set<string>();
    const outResults: ProcessedImage[] = [];
    const outFailures: FailedImage[] = [];

    for (let i = 0; i < images.length; i += 1) {
      const up = images[i];
      // Output pixel-budget guard — checked BEFORE any decode/canvas work so a
      // gigantic output can never freeze or OOM the tab. Reported per-file.
      const { w: outW, h: outH } = computeDims(up);
      if (outW > MAX_OUTPUT_DIM || outH > MAX_OUTPUT_DIM || outW * outH > MAX_OUTPUT_PIXELS) {
        outFailures.push({
          id: `${up.id}-f`,
          name: up.file.name,
          message: `Output too large: ${outW}×${outH} — reduce scale or dimensions`,
        });
      } else {
        try {
          // Resolve the export mime per file — 'original' keeps each file's
          // own format (no silent format change).
          const { mime, ext } = mimeFor(up.file, outputFormat);
          const { img, url } = await loadImageFromFile(up.file);
          try {
            const canvas = document.createElement('canvas');
            canvas.width = outW;
            canvas.height = outH;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Canvas 2D context unavailable in this browser.');
            if (mime === 'image/jpeg') {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, outW, outH);
            }
            ctx.drawImage(img, 0, 0, outW, outH);

            const blob = await canvasToBlob(canvas, mime, quality / 100);
            const resultUrl = URL.createObjectURL(blob);
            objectUrlsRef.current.add(resultUrl);

            const baseName = up.file.name.replace(/\.[^/.]+$/, '') || `image-${i + 1}`;
            let name = `${baseName}_${outW}x${outH}.${ext}`;
            let n = 1;
            while (usedNames.has(name)) {
              n += 1;
              name = `${baseName}_${outW}x${outH}_${n}.${ext}`;
            }
            usedNames.add(name);
            zip.file(name, blob);

            outResults.push({
              id: `${up.id}-r`,
              sourceId: up.id,
              name,
              url: resultUrl,
              width: outW,
              height: outH,
              size: blob.size,
              origWidth: up.origWidth,
              origHeight: up.origHeight,
              origSize: up.origSize,
            });
          } finally {
            // Always release the decode URL, even if canvas/encoding threw.
            URL.revokeObjectURL(url);
          }
        } catch (err) {
          // Skip this image but keep going — surface the reason per file
          // (badge in the results list) instead of failing silently.
          outFailures.push({
            id: `${up.id}-f`,
            name: up.file.name,
            message: err instanceof Error ? err.message : 'Failed to process this image.',
          });
        }
      }
      setProgress({ current: i + 1, total: images.length });
      // Yield to the event loop after EVERY image so the UI thread never
      // freezes for long during bulk processing (progress stays animated).
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }

    setResults(outResults);
    setFailures(outFailures);

    if (outResults.length === 0) {
      const firstFail = outFailures[0];
      setError(
        firstFail
          ? `No images were resized — ${outFailures.length} of ${images.length} failed. Example: ${firstFail.name}: ${firstFail.message}`
          : 'No images could be resized. Check that your files are valid image formats (JPG, PNG, WebP, GIF, BMP).'
      );
      setProcessing(false);
      return;
    }

    if (outFailures.length > 0) {
      setError(
        `${outResults.length} processed · ${outFailures.length} failed — failed files were excluded from the ZIP.`
      );
    }

    try {
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const zUrl = URL.createObjectURL(zipBlob);
      objectUrlsRef.current.add(zUrl);
      setZipUrl(zUrl);
    } catch (e) {
      setError(e instanceof Error ? `ZIP creation failed: ${e.message}` : 'ZIP creation failed');
    }

    setProcessing(false);
  }, [images, outputFormat, quality, computeDims, zipUrl]);

  // ── Download the ZIP (trigger a click on an <a>) ──
  const handleDownloadZip = useCallback(() => {
    if (!zipUrl) return;
    const a = document.createElement('a');
    a.href = zipUrl;
    a.download = `bulk-resized-${Date.now()}.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [zipUrl]);

  // ── Derived: preview of first image's target dims (for display when maintainAspect) ──
  const previewFirstDims = useMemo(() => {
    if (images.length === 0) return { w: 0, h: 0 };
    return computeDims(images[0]);
  }, [images, computeDims]);

  // Enlarged preview target (grid ↔ single view)
  const selectedImage = useMemo(
    () => images.find((i) => i.id === selectedId) ?? null,
    [images, selectedId],
  );


  // ── Whether images have been uploaded — drives the split-view workspace layout ──
  const hasImages = images.length > 0;

  // ── Mobile-only settings drawer — same-to-same pattern as ImageToolShell
  // (Settings pill → right drawer slides in; ✕ button or backdrop tap closes).
  // Desktop (md+) is untouched: all drawer CSS is scoped to max-width: 767px.
  const [settingsOpen, setSettingsOpen] = useState(false);
  const drawerRootRef = useRef<HTMLElement | null>(null);
  const drawerBackdropRef = useRef<HTMLDivElement | null>(null);
  const drawerCloseRef = useRef<HTMLButtonElement | null>(null);
  // Instant drawer response: flip the drawer DOM synchronously in the tap
  // frame (React's async commit must never delay the first paint).
  const openSettingsNow = () => {
    if (drawerRootRef.current) drawerRootRef.current.classList.add('drawer-open');
    if (drawerBackdropRef.current) drawerBackdropRef.current.style.display = 'block';
    if (drawerCloseRef.current) drawerCloseRef.current.style.display = 'inline-flex';
    setSettingsOpen(true);
  };
  const closeSettingsNow = () => {
    if (drawerRootRef.current) drawerRootRef.current.classList.remove('drawer-open');
    if (drawerBackdropRef.current) drawerBackdropRef.current.style.display = 'none';
    if (drawerCloseRef.current) drawerCloseRef.current.style.display = 'none';
    setSettingsOpen(false);
  };
  // Auto-close whenever the workspace goes away (Back / clear / new upload)
  useEffect(() => {
    if (hasImages) return;
    if (drawerRootRef.current) drawerRootRef.current.classList.remove('drawer-open');
    if (drawerBackdropRef.current) drawerBackdropRef.current.style.display = 'none';
    if (drawerCloseRef.current) drawerCloseRef.current.style.display = 'none';
    setSettingsOpen(false);
  }, [hasImages]);

  return (
    <ContentPageShell>
      <div className={hasImages ? 'flex h-full flex-col overflow-hidden' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: UPLOAD + BULK TOOL
            (Hero + Stats Bar sections removed per premium-upload redesign —
             upload section with 'Resize Your Images Now' is now first.)
            ═══════════════════════════════════════════════════════════════════ */}
        {!hasImages && (
        <section className="bg-background scroll-mt-14" id="bulk-tool">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="mb-4 flex items-center gap-3.5 sm:mb-6">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground sm:h-11 sm:w-11">
                <Maximize className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-left text-2xl font-bold tracking-[-0.025em] text-foreground leading-[1.15] sm:text-3xl">
                  Resize Your Images Now
                </h1>
                <p className="mt-1 text-[13px] text-muted-foreground leading-relaxed">
                  Drop your images, pick a size, download. 100% in your browser.
                </p>
              </div>
            </div>

            <div className="w-full">
              {error && (
                <div className="mb-4 rounded-lg border border-red-200 bg-red-50 dark:border-red-900/40 dark:bg-red-950/30 p-3">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-red-700 dark:text-red-300 leading-relaxed">{error}</p>
                  </div>
                </div>
              )}

              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileInputRef.current?.click()}
                className={`group relative cursor-pointer overflow-hidden rounded-xl border-2 px-6 py-14 text-center transition-colors duration-200 sm:px-10 sm:py-16 ${
                  dragOver
                    ? 'border-primary bg-primary/5 scale-[1.01]'
                    : 'border-dashed border-border bg-white dark:bg-card shadow-sm hover:border-primary/60'
                }`}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                aria-label="Upload images: click, drag and drop, or paste from clipboard"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />

                {/* Icon tile — soft surface, signal-orange line glyph */}
                <div className={`inline-flex items-center justify-center rounded-xl border p-4 transition-transform duration-200 ${dragOver ? 'scale-110 border-primary bg-primary/10' : 'border-border bg-background group-hover:scale-105'}`}>
                  <ImageIcon className="h-9 w-9 text-signal" />
                </div>

                <h3 className="mt-4 mb-2.5 text-xl font-bold leading-snug tracking-[-0.01em] text-foreground sm:text-2xl">
                  {dragOver ? 'Drop your images here' : 'Click to upload, or drag & drop'}
                </h3>
                <p className="font-mono text-xs text-muted-foreground sm:text-sm">
                  PNG · JPEG · WebP · GIF · BMP · processed locally, never uploaded
                </p>
              </div>
            </div>
          </div>
        </section>
        )}
        {hasImages && (
        <div className="flex w-full flex-1 min-h-0">
        <ImageToolNavRail activeHref="/bulk-image-resizer/" />
        <section ref={drawerRootRef} className={'img-settings-root relative flex-1 min-w-0 min-h-0 flex flex-col md:flex-row bg-background' + (settingsOpen ? ' drawer-open' : '')} id="bulk-tool">
            {/* Scoped style: mobile-only right-side settings drawer — identical
                pattern to ImageToolShell tools. Desktop (md+) ignores every
                rule below (all scoped inside the max-width media query). */}
            <style>{`
              @media (max-width: 767px) {
                .img-settings-root .img-settings-pane {
                  position: fixed !important;
                  top: 57px !important;
                  right: 0 !important;
                  left: auto !important;
                  bottom: auto !important;
                  width: min(85vw, 360px) !important;
                  height: calc(100dvh - 57px) !important;
                  max-height: calc(100dvh - 57px) !important;
                  border-top: 0 !important;
                  border-left: 1px solid rgba(0, 0, 0, 0.12) !important;
                  z-index: 190 !important;
                  transform: translateX(105%) !important;
                  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1) !important;
                  will-change: transform !important;
                  box-shadow: -10px 0 34px rgba(0, 0, 0, 0.28) !important;
                }
                .img-settings-root.drawer-open .img-settings-pane { transform: translateX(0) !important; }
                .img-settings-root .img-settings-scroll { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                .img-drawer-backdrop { animation: imgBackdropIn 0.15s ease both; will-change: opacity; }
              }
              @keyframes imgBackdropIn { from { opacity: 0; } to { opacity: 1; } }
            `}</style>
            {/* NOTE: no title/Back header above the preview (removed by design) —
                title + Back live only in the settings sidebar/drawer. */}
                  {/* ── LEFT PANE: thumbnail grid on gradient bg ── */}
                  <div
                    className="flex-1 md:min-h-0 flex flex-col relative overflow-hidden bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to"
                    style={{ minHeight: '45vh' }}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                  >
                    {/* Decorative blobs */}
                    <div className="pointer-events-none absolute -top-10 -left-10 w-40 h-40 rounded-full bg-white/10 blur-3xl" aria-hidden="true" />
                    <div className="pointer-events-none absolute bottom-0 right-0 w-48 h-48 rounded-full bg-white/5 blur-3xl" aria-hidden="true" />

                    {/* Header — count + add more + clear all + hidden file input */}
                    <div className="shrink-0 relative z-10 px-3 sm:px-5 pt-3 pb-2 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-white/85">
                        <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" /> Uploaded
                        <span className="inline-flex items-center justify-center rounded-full bg-white/15 border border-white/20 px-2 py-0.5 text-[10px] text-white font-mono ml-1">
                          {images.length}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold text-white/90 bg-white/10 border border-white/20 hover:bg-white/20 transition-colors no-underline"
                          aria-label="Add more images"
                        >
                          <Upload className="h-3 w-3" aria-hidden="true" /> Add more
                        </button>
                        <button
                          type="button"
                          onClick={clearAll}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold text-white/80 hover:text-white hover:bg-white/10 transition-colors no-underline"
                          aria-label="Clear all images"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" /> Clear
                        </button>
                      </div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,.png,.jpg,.jpeg,.webp,.gif,.bmp"
                        multiple
                        onChange={handleFileChange}
                        className="hidden"
                        id="bulk-image-upload"
                      />
                    </div>

                    {/* Preview area — adaptive grid, PDF-rotator-thumbnail style.
                        1 image → single large preview · 2–4 → 2-col grid · 5+ →
                        3-col grid. Tap a thumbnail to enlarge it full-size; the
                        enlarged view has a Back-to-grid button. */}
                    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-5 pt-0 relative z-10">
                      {selectedImage ? (
                        <div className="h-full flex flex-col items-center justify-center gap-3">
                          <img
                            src={selectedImage.url}
                            alt={selectedImage.file.name}
                            className="max-w-full max-h-[38vh] md:max-h-[48vh] object-contain rounded-lg shadow-2xl bg-white/5"
                          />
                          <div className="text-center">
                            <p className="text-xs font-semibold text-white truncate max-w-[280px] mx-auto" title={selectedImage.file.name}>
                              {selectedImage.file.name}
                            </p>
                            <p className="text-[10px] text-white/60 font-mono mt-0.5">
                              {selectedImage.origWidth}×{selectedImage.origHeight} · {formatBytes(selectedImage.origSize)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedId(null)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-[11px] font-semibold text-white/90 bg-white/10 border border-white/20 hover:bg-white/20 transition-colors no-underline"
                            >
                              <ArrowLeft className="h-3 w-3" aria-hidden="true" /> Back to grid
                            </button>
                            <button
                              type="button"
                              onClick={() => removeImage(selectedImage.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-[11px] font-semibold text-white/80 hover:text-white hover:bg-white/10 transition-colors no-underline"
                              aria-label="Remove this image"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" /> Remove
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          className={`grid gap-2 sm:gap-3 ${
                            images.length === 1
                              ? 'grid-cols-1'
                              : images.length <= 4
                                ? 'grid-cols-2'
                                : 'grid-cols-2 sm:grid-cols-3'
                          }`}
                        >
                          {images.map((img) => (
                            <button
                              key={img.id}
                              type="button"
                              onClick={() => setSelectedId(img.id)}
                              title={`Preview ${img.file.name}`}
                              className="group relative rounded-lg border border-white/15 bg-white/5 overflow-hidden text-left hover:border-primary/60 transition-colors"
                            >
                              <div className={images.length === 1 ? "aspect-[4/3] bg-white/5 flex items-center justify-center overflow-hidden" : "aspect-square bg-white/5 flex items-center justify-center overflow-hidden"}>
                                <img
                                  src={img.url}
                                  alt={img.file.name}
                                  className="max-w-full max-h-full object-contain"
                                />
                              </div>
                              <div className="p-1.5 sm:p-2">
                                <p className="text-[10px] font-medium text-white/90 truncate" title={img.file.name}>
                                  {img.file.name}
                                </p>
                                <p className="text-[9px] text-white/60 font-mono leading-tight">
                                  {img.origWidth}×{img.origHeight}
                                </p>
                                <p className="text-[9px] text-white/60 font-mono leading-tight">
                                  {formatBytes(img.origSize)}
                                </p>
                              </div>
                              <span
                                role="button"
                                tabIndex={0}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeImage(img.id);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    removeImage(img.id);
                                  }
                                }}
                                aria-label={`Remove ${img.file.name}`}
                                className="absolute top-1 right-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-background/90 border border-border/60 text-muted-foreground hover:text-red-600 hover:border-red-400 transition-colors"
                              >
                                <X className="h-3.5 w-3.5" />
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Info bar — count + total + dim range */}
                    <div className="shrink-0 relative z-10 px-3 sm:px-5 pb-3">
                      <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] sm:text-xs">
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-1 text-white/85">
                          {images.length} image{images.length === 1 ? '' : 's'} · {formatBytes(totals.bytes)}
                        </span>
                        {images.length > 1 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-1 text-white/85">
                            {totals.minW}–{totals.maxW} × {totals.minH}–{totals.maxH}px
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Processing overlay (replaces info bar while processing) */}
                    {processing && (
                      <div className="shrink-0 relative z-10 px-3 sm:px-5 pb-3">
                        <div className="rounded-full bg-white/15 border border-white/20 px-3 py-1.5 text-[10px] text-white flex items-center gap-2">
                          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                          <span>Processing {progress.current} of {progress.total}…</span>
                          <span className="ml-auto font-mono">{progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0}%</span>
                        </div>
                        <div className="mt-1.5 h-1.5 rounded-full bg-white/15 overflow-hidden">
                          <div
                            className="h-full bg-white/80 transition-all duration-150"
                            style={{ width: `${progress.total > 0 ? (progress.current / progress.total) * 100 : 0}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Error display (in gradient pane) */}
                    {error && (
                      <div className="shrink-0 relative z-10 px-3 sm:px-5 pb-3">
                        <div className="rounded-lg border border-amber-300/30 bg-amber-500/10 px-3 py-2 text-[10px] text-amber-100 flex items-start gap-2">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                          <span className="leading-relaxed">{error}</span>
                        </div>
                      </div>
                    )}

                    {/* Mobile-only quick action — bottom of the main image area.
                        Mirrors the sidebar's primary button: Process & ZIP until
                        results exist, then Download ZIP. Desktop (md+) untouched. */}
                    <div
                      className="shrink-0 relative z-10 px-4 pt-1 md:hidden"
                      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
                    >
                      {results.length > 0 && !processing && zipUrl ? (
                        <button
                          type="button"
                          onClick={handleDownloadZip}
                          className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-white text-slate-900 text-sm font-bold shadow-lg active:scale-[0.98] transition-transform"
                          aria-label="Download the ZIP archive of resized images"
                        >
                          <Archive className="h-4 w-4" aria-hidden="true" />
                          Download ZIP ({results.length} file{results.length === 1 ? '' : 's'})
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleProcessAndZip}
                          disabled={processing || images.length === 0}
                          className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-white text-slate-900 text-sm font-bold shadow-lg active:scale-[0.98] transition-transform disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100"
                          aria-label="Process images and bundle them into a ZIP"
                        >
                          {processing ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Zap className="h-4 w-4" aria-hidden="true" />
                          )}
                          {processing
                            ? 'Processing…'
                            : `Process ${images.length} Image${images.length === 1 ? '' : 's'} & ZIP`}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* ── RIGHT PANE: settings on white bg — same-to-same panel as
                      the Image Resizer (PDF-tools sidebar pattern) ── */}
                  <div className="img-settings-pane md:w-[clamp(340px,34vw,420px)] min-h-0 flex flex-col bg-background border-t md:border-t-0 md:border-l border-border/40">
                    {/* Sticky header — big title + Back (PDF sidebar pattern) */}
                    <div className="shrink-0 border-b border-border/40 px-5 py-4 flex items-center justify-between bg-background/95 backdrop-blur-sm">
                      <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.03em] leading-tight text-foreground">Bulk Image Resizer</h2>
                      <button
                        type="button"
                        onClick={clearAll}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors no-underline"
                        aria-label="Clear all images and pick another"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back
                      </button>
                    </div>

                    {/* File info badge — count + total bytes */}
                    <div className="shrink-0 px-4 sm:px-5 py-2 border-b border-border/40 bg-muted/30">
                      <div className="flex items-center gap-2 text-[10px] sm:text-xs text-muted-foreground min-w-0">
                        <ImageIcon className="h-3.5 w-3.5 shrink-0 text-primary/80" aria-hidden="true" />
                        <span className="font-semibold text-foreground truncate">
                          {images.length} image{images.length === 1 ? '' : 's'}
                        </span>
                        <span className="opacity-60 shrink-0">·</span>
                        <span className="tabular-nums shrink-0">{formatBytes(totals.bytes)} total</span>
                      </div>
                    </div>

                    {/* Scrollable settings area */}
                    <div className="img-settings-scroll flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-5">
                      {/* ── Resize Mode toggle ── */}
                      <div>
                        <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
                          Resize Mode
                        </Label>
                        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-muted/60">
                          <button
                            type="button"
                            onClick={() => setResizeMode('pixels')}
                            className={`h-8 rounded-md text-xs font-semibold transition-colors ${
                              resizeMode === 'pixels'
                                ? 'bg-background text-foreground shadow-sm'
                                : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            Pixels
                          </button>
                          <button
                            type="button"
                            onClick={() => setResizeMode('percent')}
                            className={`h-8 rounded-md text-xs font-semibold transition-colors ${
                              resizeMode === 'percent'
                                ? 'bg-background text-foreground shadow-sm'
                                : 'text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            <Percent className="h-3 w-3 inline mr-1" /> Percentage
                          </button>
                        </div>
                      </div>

                      {/* ── Pixels mode: width / height inputs ── */}
                      {resizeMode === 'pixels' && (
                        <div className="border-t border-border/40 pt-4 space-y-3">
                          <div>
                            <Label htmlFor="ir-width" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
                              Target Width (px)
                            </Label>
                            <Input
                              id="ir-width"
                              type="number"
                              min={1}
                              max={20000}
                              value={targetWidth || ''}
                              onChange={(e) => onWidthChange(parseInt(e.target.value || '0', 10) || 0)}
                              disabled={maintainAspect && lockDimension === 'height'}
                              className="h-10 text-sm"
                              placeholder="800"
                            />
                          </div>
                          <div>
                            <Label htmlFor="ir-height" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
                              Target Height (px)
                            </Label>
                            <Input
                              id="ir-height"
                              type="number"
                              min={1}
                              max={20000}
                              value={targetHeight || ''}
                              onChange={(e) => onHeightChange(parseInt(e.target.value || '0', 10) || 0)}
                              disabled={maintainAspect && lockDimension === 'width'}
                              className="h-10 text-sm"
                              placeholder="600"
                            />
                          </div>
                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={maintainAspect}
                              onChange={toggleMaintainAspect}
                              className="h-4 w-4 rounded border-border accent-primary"
                            />
                            <span className="text-xs font-medium text-foreground">Maintain aspect ratio</span>
                          </label>
                          {maintainAspect && images.length > 0 && (
                            <p className="text-[10px] text-muted-foreground/70 leading-tight">
                              Preview (first image): <span className="font-mono font-semibold text-foreground">{previewFirstDims.w}×{previewFirstDims.h}px</span>.
                              Each image is scaled by its own aspect ratio.
                            </p>
                          )}
                        </div>
                      )}

                      {/* ── Percent mode: slider ── */}
                      {resizeMode === 'percent' && (
                        <div className="border-t border-border/40 pt-4 space-y-2">
                          <Label htmlFor="ir-percent" className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                            Scale: <span className="font-mono text-primary">{percent}%</span>
                          </Label>
                          <input
                            id="ir-percent"
                            type="range"
                            min={10}
                            max={200}
                            step={5}
                            value={percent}
                            onChange={(e) => setPercent(parseInt(e.target.value, 10))}
                            className="w-full h-2 cursor-pointer accent-primary"
                          />
                          <div className="flex justify-between text-[10px] text-muted-foreground/70 mt-1">
                            <span>10%</span>
                            <span>100%</span>
                            <span>200%</span>
                          </div>
                          {images.length > 0 && (
                            <p className="mt-2 text-[10px] text-muted-foreground/70 leading-tight">
                              Preview (first image): <span className="font-mono font-semibold text-foreground">{previewFirstDims.w}×{previewFirstDims.h}px</span>.
                            </p>
                          )}
                        </div>
                      )}

                      {/* ── Output format — resizer-style box grid ── */}
                      <div className="border-t border-border/40 pt-4 space-y-2">
                        <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">
                          Output Format
                        </Label>
                        <div className="grid grid-cols-4 gap-2">
                          {(['original', 'png', 'jpeg', 'webp'] as OutputFormat[]).map((fmt) => (
                            <button
                              key={fmt}
                              type="button"
                              onClick={() => setOutputFormat(fmt)}
                              aria-pressed={outputFormat === fmt}
                              title={
                                fmt === 'original' ? "Keep each image's own format — no format change"
                                : fmt === 'png' ? 'Lossless, keeps transparency'
                                : fmt === 'jpeg' ? 'Smallest, best for photos'
                                : 'Modern, smallest at high quality'
                              }
                              className={`px-2 py-2 rounded-lg text-xs font-bold text-center transition-all no-underline border ${outputFormat === fmt ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-card text-foreground border-border hover:border-primary/50 hover:bg-muted/50'}`}
                            >
                              {fmt === 'original' ? 'Original' : fmt === 'jpeg' ? 'JPG' : fmt === 'png' ? 'PNG' : 'WebP'}
                            </button>
                          ))}
                        </div>
                        <p className="text-[10px] text-muted-foreground/70 leading-tight">
                          {outputFormat === 'original'
                            ? 'Each image downloads in its own format — no format change.'
                            : `Quality fixed at 92% (resizer, not compressor).`}
                        </p>
                      </div>

                      {/* ── Results table (before/after) ── */}
                      {results.length > 0 && !processing && (
                        <div className="border-t border-border/40 pt-4 space-y-2.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">Resized</span>
                            <span className="font-mono font-bold text-foreground">{results.length} file{results.length === 1 ? '' : 's'}</span>
                          </div>
                          {totalSaved > 0 && (
                            <p className="text-[10px] text-emerald-600 dark:text-emerald-400 leading-relaxed">
                              Saved <span className="font-mono font-bold">{formatBytes(totalSaved)}</span> of total file size.
                            </p>
                          )}
                          {totalSaved < 0 && (
                            <p className="text-[10px] text-amber-600 dark:text-amber-400 leading-relaxed">
                              Output is <span className="font-mono font-bold">{formatBytes(-totalSaved)}</span> larger (PNG or larger size requested).
                            </p>
                          )}
                          <div className="overflow-y-auto max-h-60 -mx-1 px-1">
                            <div className="grid grid-cols-1 gap-2 min-w-0">
                              {results.map((r) => (
                                <div
                                  key={r.id}
                                  className="flex items-center gap-2 p-2 rounded-lg border border-border/40 bg-card"
                                >
                                  <img
                                    src={r.url}
                                    alt={r.name}
                                    className="h-12 w-12 rounded object-cover shrink-0 border border-border/40"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className="text-[10px] font-medium text-foreground truncate" title={r.name}>
                                      {r.name}
                                    </p>
                                    <p className="text-[9px] text-muted-foreground font-mono leading-tight">
                                      {r.origWidth}×{r.origHeight} → <span className="text-foreground font-semibold">{r.width}×{r.height}</span>
                                    </p>
                                    <p className="text-[9px] font-mono leading-tight">
                                      <span className="text-muted-foreground">{formatBytes(r.origSize)}</span> →{' '}
                                      <span className={`font-semibold ${r.size <= r.origSize ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                                        {formatBytes(r.size)}
                                      </span>
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* ── Failed files — per-file error badges ── */}
                      {failures.length > 0 && !processing && (
                        <div className="border-t border-border/40 pt-4 space-y-2.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">
                              {results.length} processed · {failures.length} failed
                            </span>
                            <span className="font-mono font-bold text-red-600 dark:text-red-400">
                              {failures.length} file{failures.length === 1 ? '' : 's'}
                            </span>
                          </div>
                          <div className="overflow-y-auto max-h-60 -mx-1 px-1">
                            <div className="grid grid-cols-1 gap-2 min-w-0">
                              {failures.map((f) => (
                                <div
                                  key={f.id}
                                  className="flex items-start gap-2 p-2 rounded-lg border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-950/30"
                                >
                                  <AlertCircle className="h-3.5 w-3.5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                                  <div className="min-w-0 flex-1">
                                    <p className="text-[10px] font-medium text-foreground truncate" title={f.name}>
                                      {f.name}
                                    </p>
                                    <p className="text-[9px] text-red-700 dark:text-red-300 leading-tight">
                                      {f.message}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Sticky bottom — Process & ZIP / Download ZIP (PDF sidebar pattern) */}
                    <div className="shrink-0 border-t border-border/40 p-3 sm:p-4 bg-background/95 backdrop-blur-sm space-y-2">
                      {results.length > 0 && !processing && zipUrl && (
                        <Button
                          type="button"
                          onClick={handleDownloadZip}
                          className="w-full h-12 rounded-xl gap-2 font-bold text-base shadow-lg"
                          aria-label="Download the ZIP archive of resized images"
                        >
                          <Archive className="h-5 w-5" aria-hidden="true" /> Download ZIP ({results.length} file{results.length === 1 ? '' : 's'})
                        </Button>
                      )}
                      <Button
                        type="button"
                        onClick={handleProcessAndZip}
                        disabled={processing || images.length === 0}
                        className="w-full h-12 rounded-xl font-bold text-base gap-2 shadow-lg"
                        aria-label="Process images and bundle them into a ZIP"
                      >
                        {processing ? (
                          <>
                            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Processing…
                          </>
                        ) : (
                          <>
                            <Zap className="h-5 w-5" aria-hidden="true" /> Process {images.length} Image{images.length === 1 ? '' : 's'} &amp; ZIP
                          </>
                        )}
                      </Button>
                      <p className="text-[10px] text-muted-foreground leading-relaxed text-center">
                        Output: <code className="px-1 py-0.5 rounded bg-muted font-mono text-[9px]">{outputFormat === 'original' ? 'ORIGINAL' : outputFormat.toUpperCase()}</code>
                        {resizeMode === 'percent' ? ` · ${percent}% scale` : ` · ${targetWidth}×${targetHeight}px target`}
                      </p>
                    </div>
                  </div>

            {/* ── Mobile-only settings drawer controls (same-to-same as
                ImageToolShell — desktop md+ untouched; all fixed, md:hidden) ── */}
            <div
              ref={drawerBackdropRef}
              className="img-drawer-backdrop md:hidden fixed inset-0 top-[57px] z-[180] bg-black/45"
              style={{ display: settingsOpen ? 'block' : 'none' }}
              onClick={closeSettingsNow}
              aria-hidden="true"
            />
            <button
              ref={drawerCloseRef}
              type="button"
              onClick={closeSettingsNow}
              className="md:hidden fixed top-[68px] right-3 z-[200] inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 dark:bg-slate-800/95 text-slate-700 dark:text-slate-200 shadow-lg border border-slate-200 dark:border-slate-700"
              style={{ display: settingsOpen ? 'inline-flex' : 'none' }}
              aria-label="Close settings panel"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </button>
            <button
              type="button"
              onClick={openSettingsNow}
              aria-expanded={settingsOpen}
              aria-label="Open settings panel"
              className="md:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-xl active:scale-95 transition-transform"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><circle cx="9" cy="6" r="2.2" /><line x1="4" y1="12" x2="20" y2="12" /><circle cx="15" cy="12" r="2.2" /><line x1="4" y1="18" x2="20" y2="18" /><circle cx="7" cy="18" r="2.2" /></svg>
              Settings
            </button>
        </section>
        </div>
        )}

        {!hasImages && (<>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3.5: HERO IMAGE (Google Discover friendly)
            ═══════════════════════════════════════════════════════════════════ */}
        <ToolDemoImage
          src="/images/image-tools/bulk-image-resizer.webp"
          alt="Free bulk image resizer — resize multiple images at once to a fixed width, height, or percentage and download all as a single ZIP. 100% browser-based."
          ariaLabel="Bulk image resizer illustration"
        />

        {/* ═════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES — unified "Why Choose Us" rows (ToolLanding kit)
            ═══════════════════════════════════════════════════════════════════ */}
        <FeatureList
          title="The Best Free Bulk Image Resizer"
          sub="Pixels or percentage, three output formats, ZIP download — all in your browser. Free forever."
          features={FEATURE_CARDS.map((f) => ({ icon: f.icon, title: f.title, desc: f.desc }))}
          band="light"
        />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 5: HOW IT WORKS — unified numbered user-guide steps (ToolLanding kit)
            ═══════════════════════════════════════════════════════════════════ */}
        <HowItWorksSteps
          title="Resize 100 Images in 3 Steps"
          steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))}
          band="muted"
        />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6: USE CASES — unified rows (ToolLanding kit)
            ═══════════════════════════════════════════════════════════════════ */}
        <UseCaseList
          title="Bulk Resize for Every Workflow"
          sub="From e-commerce catalogs to email attachments — same-size images make every site load faster and look cleaner."
          useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))}
          band="light"
        />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6.5: A-TO-Z GUIDE (long-form SEO content)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to bulk image resizing">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Bulk Image Resizer: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about resizing many images at once — pixels vs. percentage, format choices, and how to keep file sizes small.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a Bulk Image Resizer?</h3>
                <p>
                  A <strong>bulk image resizer</strong> is a tool that takes many image files at once
                  and shrinks (or grows) every one of them to the same target size. Instead of opening
                  each photo in an editor, resizing it, saving, and repeating 50 times, you drop the
                  whole folder onto the tool, type one number, click one button, and get back a single
                  ZIP file containing every resized image.
                </p>
                <p>
                  Think of it as a copy machine for image dimensions. You give the tool a pile of photos,
                  tell it the new width (or height, or a percentage), and it gives you back the same
                  pile — every photo now resized to that target. Nothing is uploaded. Nothing is sent
                  to a server. Everything happens inside your browser.
                </p>

                <h3>Why Use Our Free Bulk Image Resizer?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Many images at once.</strong> Drop 10, 50, or 200 photos in one go. The tool
                    resizes every one of them with the same settings and bundles the results into a
                    single ZIP archive.
                  </li>
                  <li>
                    <strong>Pixels or percentage.</strong> Type an exact pixel size, or drag a percentage
                    slider from 10% to 200%. Pick whichever is easier for your task — a fixed pixel width
                    for product photos, or 50% for a quick preview set.
                  </li>
                  <li>
                    <strong>Three output formats.</strong> Save as PNG (lossless, transparent), JPG
                    (smallest, best for photos), or WebP (modern, even smaller). Tune JPG and WebP quality
                    from 50% to 100% to balance file size against sharpness.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> No software to install. No sign up. No image is
                    ever uploaded to a server. Every resize happens inside your browser on the HTML5
                    canvas, and JSZip builds the ZIP file on your device.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Resize as many batches as you want. No watermarks.
                    No daily limits. No hidden fees. The tool is free forever.
                  </li>
                </ul>

                <h3>How Bulk Image Resizing Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses two built-in browser features: the <strong>HTML5
                  Canvas API</strong> and the <strong>JSZip</strong> JavaScript library. When you click
                  Process, the tool does four things for every image:
                </p>
                <p>
                  First, it loads the image into memory and reads its original width and height. Second,
                  it computes the new dimensions — either the target pixels you typed, or the original
                  size multiplied by your chosen percentage. Third, it draws the image onto a canvas at
                  the new dimensions using the canvas 2D drawing API. Fourth, it converts the canvas
                  back into an image file (PNG, JPG, or WebP) at the quality you picked. After every
                  image is processed, the tool bundles them all into a single ZIP archive.
                </p>
                <p>
                  All of this happens inside your browser. The original photos never leave your device.
                  That means your personal photos, product images, or client work stay completely
                  private — perfect for sensitive material.
                </p>

                <h3>Step-by-Step: Using the Bulk Image Resizer</h3>
                <p>Follow these four steps to resize a big batch of images:</p>
                <ol>
                  <li>
                    <strong>Add your images.</strong> Click the drop zone and pick many files, drag a
                    folder of images onto the zone, or paste a screenshot from your clipboard with
                    Ctrl/Cmd + V. Thumbnails, filenames, and original dimensions appear in the list
                    below.
                  </li>
                  <li>
                    <strong>Pick your resize mode.</strong> Choose Pixels for an exact target width or
                    height. Choose Percentage to scale every image by a percent of its own original size
                    (so 50% makes a 4000px image 2000px, and a 2000px image 1000px — each keeps its
                    aspect ratio).
                  </li>
                  <li>
                    <strong>Set format and quality.</strong> Pick PNG (lossless, keeps transparency),
                    JPG (best for photos, smallest size), or WebP (modern, even smaller). Drag the
                    quality slider for JPG and WebP — 70% is a great default for web use.
                  </li>
                  <li>
                    <strong>Click Process &amp; ZIP.</strong> Watch the progress bar move image by image
                    (Processing 5 of 50…). See the before / after dimensions and file sizes in the
                    results list. Click Download ZIP to save all resized images in one click.
                  </li>
                </ol>

                <h3>Real-World Examples of Bulk Resizing</h3>
                <p>Here are three real jobs where a bulk resizer saves hours of work:</p>
                <ul>
                  <li>
                    <strong>100 product photos for an online shop.</strong> A small seller has 100 new
                    items, each shot at a different size. They drop all 100 into the tool, set width to
                    800px with Maintain Aspect Ratio on, output as quality-85 JPG. They get back one ZIP
                    with every photo at 800px wide — ready to upload to Shopify or Etsy.
                  </li>
                  <li>
                    <strong>50 real estate listing photos.</strong> An agent needs every listing photo at
                    1600×1200 for the MLS. They drop 50 photos in, set width 1600 and height 1200 with
                    Maintain Aspect Ratio off (so every photo is stretched to exact 1600×1200), output
                    as quality-80 JPG. One ZIP, one click, done.
                  </li>
                  <li>
                    <strong>200 email attachments.</strong> A teacher has 200 photos from a field trip,
                    each 5 MB. They drop all 200 in, switch to Percentage mode at 25%, output as
                    quality-70 WebP. The result is a 5 MB ZIP of 200 small photos — easy to email to
                    parents in one message.
                  </li>
                </ul>

                <h3>Who Uses a Bulk Image Resizer? Industries and Roles</h3>
                <p>Lots of people need many images at the same size. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>E-commerce — product catalogs.</strong> Online shops resize hundreds of
                    product photos to a uniform 800×800 or 1000×1000 before uploading. A bulk tool
                    makes the whole catalog match in one click.
                  </li>
                  <li>
                    <strong>Blogging &amp; CMS — article images.</strong> Bloggers resize every photo
                    to 1200px wide before publishing. Keeps page weight low, layout consistent, and
                    Core Web Vitals fast.
                  </li>
                  <li>
                    <strong>Real estate — MLS listings.</strong> Agents resize listing photos to 1600×1200
                    or whatever the local MLS requires. One ZIP, every photo ready.
                  </li>
                  <li>
                    <strong>Social media &amp; marketing.</strong> Marketers resize campaign images to
                    1080×1080 for Instagram or 1200×630 for Facebook link previews. Bulk tool makes
                    every post look identical.
                  </li>
                  <li>
                    <strong>Education &amp; events.</strong> Teachers and event coordinators shrink
                    field-trip or wedding photos before uploading to a shared drive. Saves bandwidth
                    and storage space.
                  </li>
                </ul>

                <h3>Bulk Image Resizer Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about image resizing. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Bulk</strong></dt>
                    <dd>Doing many things at once. In image resizing, bulk means resizing 10, 50, or 200
                    images in one batch instead of one at a time.</dd>
                  </div>
                  <div>
                    <dt><strong>Aspect Ratio</strong></dt>
                    <dd>The ratio of width to height. A 4:3 image is 4 units wide for every 3 units tall.
                    Maintaining aspect ratio means keeping this ratio after resizing so the image does
                    not stretch or squish.</dd>
                  </div>
                  <div>
                    <dt><strong>Pixels</strong></dt>
                    <dd>The tiny dots that make up a digital image. A 800×600 image has 800 dots across
                    and 600 dots down. More pixels means sharper, but a bigger file.</dd>
                  </div>
                  <div>
                    <dt><strong>Quality</strong></dt>
                    <dd>How much compression is applied to JPG and WebP files. Lower quality = smaller
                    file but more visible artifacts. 70%–85% is a good range for web photos.</dd>
                  </div>
                  <div>
                    <dt><strong>ZIP Archive</strong></dt>
                    <dd>A single file that holds many files inside. Our tool bundles one resized image
                    per file into a single ZIP so you only download one file.</dd>
                  </div>
                  <div>
                    <dt><strong>Canvas API</strong></dt>
                    <dd>A built-in browser feature that lets JavaScript draw on a rectangle. We use it
                    to redraw each image at the new dimensions, then save the canvas back as an image
                    file.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your resized images will look sharp and load fast:</p>
                <ul>
                  <li>
                    <strong>Pick the right format for the content.</strong> Photos of people and
                    places look best as JPG or WebP. Screenshots, logos, and graphics with sharp edges
                    look best as PNG. WebP is the smallest at high quality — use it when the browser
                    supports it (all modern browsers do).
                  </li>
                  <li>
                    <strong>Use Maintain Aspect Ratio when you can.</strong> Stretching images to
                    exact dimensions distorts them. Lock the aspect ratio, set just the width, and
                    every image keeps its proportions.
                  </li>
                  <li>
                    <strong>Quality 70%–85% is the sweet spot for JPG.</strong> Below 70% you will see
                    artifacts; above 90% the file size grows with no visible improvement. Start at 80%
                    and adjust from there.
                  </li>
                  <li>
                    <strong>Test a small batch first.</strong> Drop 3 images, run the tool, and check
                    the output. Confirm the dimensions, format, and quality look right before you run
                    200 images through.
                  </li>
                  <li>
                    <strong>Keep batches under ~200 images.</strong> Browsers have memory limits. If you
                    try to resize 1,000 images at once, the page may freeze. Run multiple batches of
                    100–200 instead.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most bulk-resize problems:</p>
                <ul>
                  <li>
                    <strong>Forgetting to maintain aspect ratio.</strong> If you set width and height
                    both to exact numbers with the toggle off, every image gets stretched. People look
                    too thin or too wide. Always toggle Maintain Aspect Ratio on for photos.
                  </li>
                  <li>
                    <strong>Picking the wrong output format.</strong> Saving a photo as PNG gives a huge
                    file with no benefit. Saving a logo with sharp edges as JPG introduces blur around
                    the edges. Match the format to the content.
                  </li>
                  <li>
                    <strong>Setting quality too low.</strong> A 50% JPG is much smaller but has visible
                    blocky artifacts. For anything people will look at, stay above 70%.
                  </li>
                  <li>
                    <strong>Trying to upscale small images.</strong> If a photo is 400×300 and you ask
                    for 2000×1500, the result will look blurry. The tool can do it, but you cannot add
                    detail that was not in the original.
                  </li>
                </ul>

                <h3>Bulk Image Resizer vs Single Image Resizer</h3>
                <p>
                  A <strong>single image resizer</strong> is great when you have one photo to resize.
                  You can preview the result, tweak the dimensions, see the file size change in real
                  time, and download. It is visual and precise. The downside is that you have to repeat
                  every step for each new image, which is slow if you have 50 of them.
                </p>
                <p>
                  A <strong>bulk image resizer</strong> is the better choice when you have many images
                  and they all need the same settings. You add the files once, set the dimensions once,
                  click once. You get a ZIP back with every resized image inside. The trade-off is that
                  you do not see a live preview for each one — so always run a small test batch first
                  to confirm the format and dimensions are right. Most people use both tools: the
                  single resizer to design and test, then the bulk tool to run the final batch.
                </p>

                <h3>Ready to Resize Your Images in Bulk?</h3>
                <p>
                  You now know what a bulk image resizer is, how it works, who uses it, and what mistakes
                  to avoid. The next step is to try it yourself. Open the tool above, drop your images
                  onto the upload zone, pick your settings, and click Process &amp; ZIP. In a few
                  seconds you will have a single ZIP file with every resized image inside. It is free,
                  private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#bulk-tool">Jump back to the bulk resizer above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>


        {/* RELATED IMAGE TOOLS — unified grid + prev/next (ToolLanding kit) */}
        <RelatedToolGrid
          title="More Free Image Tools"
          sub="Need to resize just one image, or crop, rotate, or flip? Try our other 100% browser-based tools."
          tools={DEFAULT_RELATED_TOOLS.map((t) => ({
            icon: t.icon,
            label: t.name,
            subtitle: t.desc,
            href: t.href,
          }))}
          currentHref="/bulk-image-resizer/"
          family="Image tools"
        />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ — unified "Frequently Asked Questions" (ToolLanding kit)
            ═══════════════════════════════════════════════════════════════════ */}
        <ToolFaq
          title="Frequently Asked Questions"
          sub="Everything you need to know about the bulk image resizer."
          faqs={FAQ_ITEMS}
          band="light"
        />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8: FINAL CTA + RELATED TOOLS — LAST SECTION (before footer)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Resize in Bulk?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no upload. JPG, PNG, WebP output. ZIP download in one click.
              100% browser-based — your photos never leave your device.
            </p>
            <a
              href="#bulk-tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Zap className="h-4 w-4" /> Start Bulk Resize
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50 flex flex-wrap justify-center gap-x-2 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <ClipboardPaste className="h-3 w-3" /> Paste from clipboard supported
              </span>
              <span className="text-white/30">·</span>
              <span className="inline-flex items-center gap-1">
                <Shield className="h-3 w-3" /> 100% private
              </span>
              <span className="text-white/30">·</span>
              <span className="inline-flex items-center gap-1">
                <Globe className="h-3 w-3" /> Works on any device
              </span>
            </div>

            {/* More free image tools — text-link list */}
            <div className="mt-6">
              <div className="text-[10px] sm:text-[11px] font-semibold text-white/60 uppercase tracking-wider mb-2">
                More Free Image Tools
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[10px] sm:text-[11px]">
                <a href="/image-resizer/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Resizer</a>{' · '}
                <a href="/image-cropper/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Cropper</a>{' · '}
                <a href="/image-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Rotator</a>{' · '}
                <a href="/image-flipper/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Flipper</a>{' · '}
                <a href="/image-to-pixel/" className="text-white/80 underline underline-offset-2 hover:text-white">Pixel Art</a>{' · '}
                <a href="/image-to-bw/" className="text-white/80 underline underline-offset-2 hover:text-white">B&amp;W Converter</a>{' · '}
                <a href="/image-to-blur/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Blur</a>{' · '}
                <a href="/image-upscaler/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Upscaler</a>{' · '}
                <a href="/image-to-oil-painting/" className="text-white/80 underline underline-offset-2 hover:text-white">Oil Painting</a>{' · '}
                <a href="/image-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">Image to PDF</a>{' · '}
                <a href="/image-combiner/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Combiner</a>{' · '}
                <a href="/image-color-picker/" className="text-white/80 underline underline-offset-2 hover:text-white">Color Picker</a>{' · '}
                <a href="/image-collage/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Collage</a>{' · '}
                <a href="/image-watermark/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Watermark</a>{' · '}
                <a href="/image-border/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Border</a>{' · '}
                <a href="/image-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">Image Splitter</a>{' · '}
                <a href="/image-exif-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">EXIF Viewer</a>{' · '}
                <a href="/image-exif-remover/" className="text-white/80 underline underline-offset-2 hover:text-white">EXIF Remover</a>
              </div>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
