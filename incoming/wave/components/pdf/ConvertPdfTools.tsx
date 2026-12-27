import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Camera, Check, Copy, Download, Plus, Trash2 } from 'lucide-react';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import type { PdfToolDefinition } from '../../config/pdfToolsRegistry';
import { COLOR_LOCK } from '../../config/designTokens';
import {
  compressPdfSmart,
  downloadBytes,
  downloadDataUrl,
  downloadText,
  escapeHtml,
  extractEmbeddedImagesFromPdf,
  extractTextByPage,
  formatBytes,
  imageFileToPngOrJpeg,
  inspectPdfFile,
  MAX_IMAGE_FILE_BYTES,
  MAX_PDF_FILE_BYTES,
  openPdfJsDocument,
  PAGE_SIZES,
  rebuildRasterPdf,
  renderPdfPageToCanvas,
  renderThumbnails,
  safeBaseName,
  toWinAnsi,
  type LoadedPdfInfo,
} from '../../utils/pdfCore';
import { PDF_INPUT_CLASS, PDF_LABEL_CLASS, PdfDropzone, PdfStatusBanner } from './PdfDropzone';
import { PdfWorkspaceDashboard } from './PdfWorkspaceDashboard';

interface Props {
  tool: PdfToolDefinition;
}

export default function ConvertPdfTools({ tool }: Props) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [pdfInfo, setPdfInfo] = useState<LoadedPdfInfo | null>(null);
  const [previewThumb, setPreviewThumb] = useState('');
  const [textOutput, setTextOutput] = useState('');
  const [jpgOutputs, setJpgOutputs] = useState<Array<{ page: number; dataUrl: string }>>([]);
  const [compressedResult, setCompressedResult] = useState<{
    bytes: Uint8Array;
    size: number;
    orig: number;
    keptOriginal: boolean;
    imagePagesRebuilt: number;
    textPagesPreserved: number;
    strippedMetadata: boolean;
  } | null>(null);

  // Images / Scanner
  const [imageFiles, setImageFiles] = useState<Array<{ file: File; preview: string }>>([]);
  const [imgDragIdx, setImgDragIdx] = useState<number | null>(null);
  const [imgDragOverIdx, setImgDragOverIdx] = useState<number | null>(null);
  const [pageSizeKey, setPageSizeKey] = useState(tool.engine === 'images-to-pdf' ? 'fit' : 'a4');
  const [imgOrientation, setImgOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [marginPt, setMarginPt] = useState(tool.engine === 'images-to-pdf' ? 10 : 24);
  const [imgQuality, setImgQuality] = useState(0.85);
  const [scanFilter, setScanFilter] = useState<'bw' | 'gray' | 'color'>('bw');
  const [scanContrast, setScanContrast] = useState(1.35);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  // Blank PDF
  const [blankCount, setBlankCount] = useState(2);
  const [blankPattern, setBlankPattern] = useState<'blank' | 'lined' | 'grid' | 'dotted'>('lined');
  const [blankOrientation, setBlankOrientation] = useState<'portrait' | 'landscape'>('portrait');

  // Compress / JPG
  const [compressPreset, setCompressPreset] = useState<'extreme' | 'recommended' | 'less' | 'mobile' | 'manual'>('recommended');
  const [jpegQuality, setJpegQuality] = useState(0.75);
  const [renderScale, setRenderScale] = useState(120 / 72);

  // PDF -> Word options
  const [wordDetectHeadings, setWordDetectHeadings] = useState(true);
  const [wordIncludeImages, setWordIncludeImages] = useState(true);

  // Text / HTML -> PDF
  const [inputText, setInputText] = useState(
    'QREndless Document Draft\n\nWrite or paste your content here. Export as a crisp, paginated PDF directly in your browser.'
  );
  const [inputHtml, setInputHtml] = useState(
    '<h1 style="font-family:sans-serif;color:#0284c7;margin-bottom:8px;">Invoice Summary</h1>\n<p style="font-family:sans-serif;color:#334155;line-height:1.6;">Thank you for your business. This HTML snippet renders directly inside your browser to a printable PDF.</p>'
  );
  const [htmlTab, setHtmlTab] = useState<'edit' | 'preview'>('edit');
  const [sanitizedPreview, setSanitizedPreview] = useState('');
  const [fontSize, setFontSize] = useState(12);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    if (tool.engine !== 'html-to-pdf' || htmlTab !== 'preview') return;
    let active = true;
    import('dompurify').then(({ default: DOMPurify }) => {
      if (active) setSanitizedPreview(DOMPurify.sanitize(inputHtml, { USE_PROFILES: { html: true } }));
    });
    return () => {
      active = false;
    };
  }, [tool.engine, htmlTab, inputHtml]);

  const clearFeedback = () => {
    setError(null);
    setSuccess(null);
    setCopied(false);
  };

  const copyText = async (txt: string) => {
    await navigator.clipboard.writeText(txt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const loadPdf = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    clearFeedback();
    setTextOutput('');
    setJpgOutputs([]);
    setCompressedResult(null);
    setBusy('Loading PDF preview...');
    try {
      if (tool.engine === 'compress' && file.size > MAX_PDF_FILE_BYTES) {
        throw new Error(`"${file.name}" exceeds the 100 MB compressor limit (${formatBytes(file.size)}).`);
      }
      const info = await inspectPdfFile(file);
      const thumbs = await renderThumbnails(info.bytes, 1, 0.5);
      setPdfInfo(info);
      setPreviewThumb(thumbs[0]?.dataUrl ?? '');
      setSuccess(`Loaded ${file.name} (${info.pageCount} pages, ${formatBytes(info.bytes.byteLength)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to open PDF.');
    } finally {
      setBusy(null);
    }
  };

  // ── IMAGES TO PDF / DOCUMENT SCANNER ─────────────────────────────────────
  if (tool.engine === 'images-to-pdf' || tool.engine === 'document-scanner') {
    const isScanner = tool.engine === 'document-scanner';

    const addImages = (files: File[]) => {
      clearFeedback();
      const oversized = files.find((f) => f.size > MAX_IMAGE_FILE_BYTES);
      if (oversized) {
        setError(`"${oversized.name}" exceeds the 50 MB per-image limit (${formatBytes(oversized.size)}).`);
        return;
      }
      const added = files
        .filter((f) => f.type.startsWith('image/'))
        .map((file) => ({ file, preview: URL.createObjectURL(file) }));
      if (!added.length) {
        setError('Please select valid image files (JPG, PNG, WebP, BMP).');
        return;
      }
      setImageFiles((prev) => [...prev, ...added]);
      setSuccess(`Added ${added.length} image${added.length > 1 ? 's' : ''}. Drag thumbnails to set page order.`);
    };

    const startCamera = async () => {
      clearFeedback();
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraActive(true);
      } catch {
        setError('Camera permission denied or unavailable. Upload document photos below instead.');
      }
    };

    const stopCamera = () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setCameraActive(false);
    };

    const captureFrame = () => {
      const video = videoRef.current;
      if (!video) return;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (!blob) return;
          const file = new File([blob], `scan-${imageFiles.length + 1}.jpg`, { type: 'image/jpeg' });
          setImageFiles((prev) => [...prev, { file, preview: URL.createObjectURL(file) }]);
          setSuccess(`Captured page ${imageFiles.length + 1}.`);
        },
        'image/jpeg',
        0.92
      );
    };

    const buildPdf = async () => {
      if (!imageFiles.length) return;
      clearFeedback();
      setBusy('Building PDF from images...');
      try {
        const doc = await PDFDocument.create();
        const preset = PAGE_SIZES[pageSizeKey] ?? PAGE_SIZES.a4;
        for (const item of imageFiles) {
          const processed = await imageFileToPngOrJpeg(item.file, {
            grayscale: isScanner && (scanFilter === 'bw' || scanFilter === 'gray'),
            contrast: isScanner ? (scanFilter === 'bw' ? scanContrast : scanFilter === 'gray' ? 1.1 : 1) : 1,
            brightness: isScanner && scanFilter === 'bw' ? 1.06 : 1,
            maxLongSide: 2048,
            jpegQuality: isScanner ? 0.9 : imgQuality,
            forceJpeg: !isScanner && imgQuality < 0.99,
          });
          const embedded =
            processed.kind === 'png' ? await doc.embedPng(processed.bytes) : await doc.embedJpg(processed.bytes);
          const isLandscapeImg = processed.width > processed.height;
          const useLandscape =
            pageSizeKey === 'fit'
              ? isLandscapeImg
              : imgOrientation === 'auto'
                ? isLandscapeImg
                : imgOrientation === 'landscape';
          const pageW = pageSizeKey === 'fit' ? processed.width : useLandscape ? preset.height : preset.width;
          const pageH = pageSizeKey === 'fit' ? processed.height : useLandscape ? preset.width : preset.height;
          const page = doc.addPage([pageW, pageH]);
          const m = pageSizeKey === 'fit' ? 0 : marginPt;
          const scale = Math.min(Math.max(10, pageW - m * 2) / processed.width, Math.max(10, pageH - m * 2) / processed.height);
          const dw = processed.width * scale;
          const dh = processed.height * scale;
          page.drawImage(embedded, { x: (pageW - dw) / 2, y: (pageH - dh) / 2, width: dw, height: dh });
        }
        const bytes = await doc.save();
        downloadBytes(bytes, isScanner ? 'scanned-document.pdf' : 'images-to-pdf.pdf');
        setSuccess(`Saved ${doc.getPageCount()}-page PDF (${formatBytes(bytes.byteLength)}).`);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'PDF creation failed.');
      } finally {
        setBusy(null);
      }
    };

    if (!imageFiles.length && !cameraActive) {
      return (
        <div className="max-w-5xl mx-auto space-y-4">
          {isScanner && (
            <div className="flex flex-wrap items-center justify-between gap-3 pb-2">
              <p className="text-xs font-medium text-slate-500">Use your device camera to capture paper pages or upload photos below.</p>
              <button
                type="button"
                onClick={startCamera}
                className={`${COLOR_LOCK.surface.primaryBtn} px-4 py-2.5 inline-flex items-center gap-2`}
              >
                <Camera className="h-4 w-4" /> Open Camera Scanner
              </button>
            </div>
          )}
          <PdfDropzone
            accept={tool.acceptHint || 'image/*'}
            multiple
            label={isScanner ? 'Or upload document photos to scan' : `Drop images for ${tool.label}`}
            onFiles={addImages}
            disabled={Boolean(busy)}
          />
          <PdfStatusBanner error={error} success={success} busyLabel={busy} />
        </div>
      );
    }

    const totalSize = imageFiles.reduce((s, i) => s + i.file.size, 0);

    return (
      <PdfWorkspaceDashboard
        tool={tool}
        fileName={isScanner ? 'Scanner queue' : 'Image packet'}
        pageCount={imageFiles.length}
        fileSizeBytes={totalSize}
        onClose={() => {
          stopCamera();
          imageFiles.forEach((f) => URL.revokeObjectURL(f.preview));
          setImageFiles([]);
          clearFeedback();
        }}
        statusBanner={<PdfStatusBanner error={error} success={success} busyLabel={busy} />}
        primaryAction={
          <button
            type="button"
            onClick={buildPdf}
            disabled={Boolean(busy) || imageFiles.length === 0}
            className={`${COLOR_LOCK.surface.primaryBtn} px-4 py-2 inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-40 tabular-nums`}
          >
            <Download className="h-3.5 w-3.5" /> Download PDF ({imageFiles.length} {imageFiles.length === 1 ? 'page' : 'pages'})
          </button>
        }
        sidebarControls={
          <>
            <label className={`${COLOR_LOCK.surface.secondaryBtn} w-full py-2.5 px-3 inline-flex items-center justify-center gap-1.5 cursor-pointer`}>
              <Plus className="h-3.5 w-3.5" /> Add More Images
              <input
                type="file"
                accept={tool.acceptHint || 'image/*'}
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) addImages(Array.from(e.target.files));
                  e.target.value = '';
                }}
              />
            </label>
            {isScanner && (
              <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                <p className={PDF_LABEL_CLASS}>Scan filter</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {([
                    { id: 'bw', label: 'B&W' },
                    { id: 'gray', label: 'Gray' },
                    { id: 'color', label: 'Color' },
                  ] as const).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setScanFilter(f.id)}
                      className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                        scanFilter === f.id
                          ? 'bg-primary-600 text-white border-primary-600'
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                {scanFilter === 'bw' && (
                  <div>
                    <label className={PDF_LABEL_CLASS}>Contrast ({scanContrast.toFixed(2)}×)</label>
                    <input type="range" min={1} max={2} step={0.05} value={scanContrast} onChange={(e) => setScanContrast(Number(e.target.value))} className="w-full" />
                  </div>
                )}
                {!cameraActive ? (
                  <button type="button" onClick={startCamera} className={`${COLOR_LOCK.surface.secondaryBtn} w-full py-2.5 inline-flex items-center justify-center gap-1.5`}>
                    <Camera className="h-3.5 w-3.5" /> Start Camera
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button type="button" onClick={captureFrame} className={`${COLOR_LOCK.surface.primaryBtn} flex-1 py-2.5`}>Capture</button>
                    <button type="button" onClick={stopCamera} className={`${COLOR_LOCK.surface.secondaryBtn} px-3 py-2.5`}>Stop</button>
                  </div>
                )}
              </div>
            )}
            <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div>
                <label className={PDF_LABEL_CLASS}>Page size</label>
                <select value={pageSizeKey} onChange={(e) => setPageSizeKey(e.target.value)} className={PDF_INPUT_CLASS}>
                  <option value="fit">Fit to Image (Auto)</option>
                  <option value="a4">A4</option>
                  <option value="letter">US Letter</option>
                  <option value="legal">US Legal</option>
                </select>
              </div>
              {pageSizeKey !== 'fit' && (
                <>
                  <div>
                    <label className={PDF_LABEL_CLASS}>Orientation</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['auto', 'portrait', 'landscape'] as const).map((o) => (
                        <button
                          key={o}
                          type="button"
                          onClick={() => setImgOrientation(o)}
                          className={`py-1.5 rounded-xl text-[11px] font-bold capitalize border cursor-pointer ${
                            imgOrientation === o
                              ? 'bg-primary-600 text-white border-primary-600'
                              : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {o}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className={PDF_LABEL_CLASS}>Margin (points)</label>
                    <div className="grid grid-cols-4 gap-1">
                      {([
                        { label: 'None', v: 0 },
                        { label: 'Small', v: 10 },
                        { label: 'Med', v: 24 },
                        { label: 'Large', v: 48 },
                      ] as const).map((m) => (
                        <button
                          key={m.label}
                          type="button"
                          onClick={() => setMarginPt(m.v)}
                          className={`py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                            marginPt === m.v
                              ? 'bg-primary-600 text-white border-primary-600'
                              : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
              {pageSizeKey === 'fit' && (
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Fit mode matches each image&apos;s exact shape and detects orientation per image. Margins are ignored.
                </p>
              )}
              {!isScanner && (
                <div>
                  <label className={PDF_LABEL_CLASS}>JPEG quality ({Math.round(imgQuality * 100)}%)</label>
                  <input type="range" min={0.5} max={1} step={0.05} value={imgQuality} onChange={(e) => setImgQuality(Number(e.target.value))} className="w-full" />
                </div>
              )}
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Up to 50 MB per image. Embedded photos are capped at 2048 px on the long side for crisp, efficient PDFs.
              </p>
            </div>
          </>
        }
      >
        {cameraActive && (
          <div className="mb-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <video ref={videoRef} playsInline muted className="w-full max-h-72 rounded-2xl bg-black object-contain" />
          </div>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {imageFiles.map((item, idx) => (
            <div
              key={item.preview}
              draggable
              onDragStart={() => setImgDragIdx(idx)}
              onDragOver={(e) => {
                e.preventDefault();
                if (imgDragOverIdx !== idx) setImgDragOverIdx(idx);
              }}
              onDragLeave={() => setImgDragOverIdx(null)}
              onDrop={(e) => {
                e.preventDefault();
                if (imgDragIdx !== null && imgDragIdx !== idx) {
                  setImageFiles((prev) => {
                    const n = [...prev];
                    const [moved] = n.splice(imgDragIdx, 1);
                    n.splice(idx, 0, moved);
                    return n;
                  });
                }
                setImgDragIdx(null);
                setImgDragOverIdx(null);
              }}
              onDragEnd={() => {
                setImgDragIdx(null);
                setImgDragOverIdx(null);
              }}
              className={`rounded-2xl border p-2.5 cursor-grab active:cursor-grabbing transition-colors shadow-sm ${
                imgDragOverIdx === idx
                  ? 'border-primary-500 ring-2 ring-primary-500/30 bg-primary-50 dark:bg-primary-950/60'
                  : 'border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-900'
              }`}
            >
              <img
                src={item.preview}
                alt={item.file.name}
                className={`w-full aspect-[3/4] object-contain rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 pointer-events-none ${
                  isScanner && scanFilter === 'bw'
                    ? 'grayscale contrast-125'
                    : isScanner && scanFilter === 'gray'
                      ? 'grayscale'
                      : ''
                }`}
              />
              <div className="mt-2 flex items-center justify-between gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                <span>P.{idx + 1}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => setImageFiles((p) => { const n = [...p]; [n[idx - 1], n[idx]] = [n[idx], n[idx - 1]]; return n; })}
                    className="inline-flex items-center justify-center min-h-[30px] min-w-[30px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    aria-label="Move earlier"
                  >
                    <ArrowUp className="h-3 w-3 -rotate-90" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === imageFiles.length - 1}
                    onClick={() => setImageFiles((p) => { const n = [...p]; [n[idx], n[idx + 1]] = [n[idx + 1], n[idx]]; return n; })}
                    className="inline-flex items-center justify-center min-h-[30px] min-w-[30px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    aria-label="Move later"
                  >
                    <ArrowDown className="h-3 w-3 -rotate-90" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setImageFiles((prev) => {
                        const target = prev[idx];
                        if (target) URL.revokeObjectURL(target.preview);
                        return prev.filter((_, i) => i !== idx);
                      })
                    }
                    className="inline-flex items-center justify-center min-h-[30px] min-w-[30px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-rose-500 cursor-pointer"
                    aria-label="Remove image"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </PdfWorkspaceDashboard>
    );
  }

  // ── BLANK PDF DASHBOARD ──────────────────────────────────────────────────
  if (tool.engine === 'blank-pdf') {
    const runBlank = async () => {
      clearFeedback();
      setBusy('Generating PDF...');
      try {
        const doc = await PDFDocument.create();
        const preset = PAGE_SIZES[pageSizeKey] ?? PAGE_SIZES.a4;
        const w = blankOrientation === 'portrait' ? preset.width : preset.height;
        const h = blankOrientation === 'portrait' ? preset.height : preset.width;
        const count = Math.max(1, Math.min(200, blankCount));
        for (let i = 0; i < count; i += 1) {
          const page = doc.addPage([w, h]);
          const lineColor = rgb(0.82, 0.86, 0.91);
          if (blankPattern === 'lined') {
            for (let y = 48; y < h - 48; y += 24) {
              page.drawLine({ start: { x: 40, y }, end: { x: w - 40, y }, thickness: 0.6, color: lineColor });
            }
          } else if (blankPattern === 'grid') {
            for (let y = 36; y < h - 24; y += 24) {
              page.drawLine({ start: { x: 24, y }, end: { x: w - 24, y }, thickness: 0.5, color: lineColor });
            }
            for (let x = 24; x < w - 24; x += 24) {
              page.drawLine({ start: { x, y: 24 }, end: { x, y: h - 24 }, thickness: 0.5, color: lineColor });
            }
          } else if (blankPattern === 'dotted') {
            for (let y = 36; y < h - 24; y += 24) {
              for (let x = 36; x < w - 24; x += 24) {
                page.drawCircle({ x, y, size: 1, color: rgb(0.65, 0.71, 0.78) });
              }
            }
          }
        }
        const bytes = await doc.save();
        downloadBytes(bytes, `${blankPattern}-${pageSizeKey}-${count}p.pdf`);
        setSuccess(`Created ${count}-page ${blankPattern} PDF (${formatBytes(bytes.byteLength)}).`);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to create PDF.');
      } finally {
        setBusy(null);
      }
    };

    const patternStyle: React.CSSProperties =
      blankPattern === 'lined'
        ? { backgroundImage: 'repeating-linear-gradient(to bottom, transparent, transparent 21px, #cbd5e1 22px)' }
        : blankPattern === 'grid'
          ? {
              backgroundImage:
                'linear-gradient(to right, #e2e8f0 1px, transparent 1px), linear-gradient(to bottom, #e2e8f0 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }
          : blankPattern === 'dotted'
            ? { backgroundImage: 'radial-gradient(#94a3b8 1.2px, transparent 1.2px)', backgroundSize: '18px 18px' }
            : {};

    return (
      <PdfWorkspaceDashboard
        tool={tool}
        fileName={`${blankPattern}-${pageSizeKey}.pdf`}
        pageCount={blankCount}
        autoFullscreen={false}
        statusBanner={<PdfStatusBanner error={error} success={success} busyLabel={busy} />}
        primaryAction={
          <button type="button" onClick={runBlank} disabled={Boolean(busy)} className={`${COLOR_LOCK.surface.primaryBtn} px-4 py-2 inline-flex items-center gap-1.5 whitespace-nowrap`}>
            <Download className="h-3.5 w-3.5" /> Generate PDF
          </button>
        }
        sidebarControls={
          <div className="space-y-3">
            <div>
              <label className={PDF_LABEL_CLASS}>Page size</label>
              <select value={pageSizeKey} onChange={(e) => setPageSizeKey(e.target.value)} className={PDF_INPUT_CLASS}>
                {Object.entries(PAGE_SIZES).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={PDF_LABEL_CLASS}>Orientation</label>
              <select value={blankOrientation} onChange={(e) => setBlankOrientation(e.target.value as 'portrait' | 'landscape')} className={PDF_INPUT_CLASS}>
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>
            <div>
              <label className={PDF_LABEL_CLASS}>Paper pattern</label>
              <select value={blankPattern} onChange={(e) => setBlankPattern(e.target.value as typeof blankPattern)} className={PDF_INPUT_CLASS}>
                <option value="blank">Plain Blank</option>
                <option value="lined">Lined Notebook</option>
                <option value="grid">Graph Grid</option>
                <option value="dotted">Dot Grid</option>
              </select>
            </div>
            <div>
              <label className={PDF_LABEL_CLASS}>Page count (1–200)</label>
              <input type="number" min={1} max={200} value={blankCount} onChange={(e) => setBlankCount(Math.max(1, Number(e.target.value) || 1))} className={PDF_INPUT_CLASS} />
            </div>
          </div>
        }
      >
        <div className="flex flex-col items-center justify-center py-6 gap-3.5">
          <div
            style={patternStyle}
            className={`bg-white border border-slate-300/90 shadow-lg rounded-sm transition-all ${
              blankOrientation === 'portrait' ? 'w-64 sm:w-80 aspect-[210/297]' : 'w-full max-w-lg aspect-[297/210]'
            }`}
          />
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400 tabular-nums">
            Live sheet preview · {blankPattern} · {PAGE_SIZES[pageSizeKey]?.label} · {blankCount} {blankCount === 1 ? 'page' : 'pages'}
          </p>
        </div>
      </PdfWorkspaceDashboard>
    );
  }

  // ── TEXT TO PDF DASHBOARD ────────────────────────────────────────────────
  if (tool.engine === 'text-to-pdf') {
    const wordCount = inputText.trim() ? inputText.trim().split(/\s+/).length : 0;
    const estPages = Math.max(1, Math.ceil(wordCount / 380));

    const runTextToPdf = async () => {
      clearFeedback();
      setBusy('Generating PDF from text...');
      try {
        const doc = await PDFDocument.create();
        const font = await doc.embedFont(StandardFonts.Helvetica);
        const preset = PAGE_SIZES[pageSizeKey] ?? PAGE_SIZES.a4;
        const margin = 48;
        const maxWidth = preset.width - margin * 2;
        const lineHeight = fontSize * 1.45;
        let page = doc.addPage([preset.width, preset.height]);
        let y = preset.height - margin;

        for (const para of inputText.replace(/\r\n/g, '\n').split('\n')) {
          if (!para.trim()) {
            y -= lineHeight;
            if (y < margin) { page = doc.addPage([preset.width, preset.height]); y = preset.height - margin; }
            continue;
          }
          let line = '';
          for (const word of para.split(/\s+/)) {
            const test = line ? `${line} ${word}` : word;
            if (font.widthOfTextAtSize(toWinAnsi(test), fontSize) > maxWidth && line) {
              page.drawText(toWinAnsi(line), { x: margin, y, size: fontSize, font });
              y -= lineHeight;
              line = word;
              if (y < margin) { page = doc.addPage([preset.width, preset.height]); y = preset.height - margin; }
            } else {
              line = test;
            }
          }
          if (line) {
            page.drawText(toWinAnsi(line), { x: margin, y, size: fontSize, font });
            y -= lineHeight;
            if (y < margin) { page = doc.addPage([preset.width, preset.height]); y = preset.height - margin; }
          }
        }
        const bytes = await doc.save();
        downloadBytes(bytes, 'text-to-pdf.pdf');
        setSuccess(`Exported ${doc.getPageCount()}-page PDF (${formatBytes(bytes.byteLength)}).`);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to convert text.');
      } finally {
        setBusy(null);
      }
    };

    return (
      <PdfWorkspaceDashboard
        tool={tool}
        fileName="text-to-pdf.pdf"
        pageCount={estPages}
        extraMeta={[{ label: 'Words', value: String(wordCount) }]}
        autoFullscreen={false}
        statusBanner={<PdfStatusBanner error={error} success={success} busyLabel={busy} />}
        primaryAction={
          <button type="button" onClick={runTextToPdf} disabled={Boolean(busy)} className={`${COLOR_LOCK.surface.primaryBtn} px-4 py-2 inline-flex items-center gap-1.5 whitespace-nowrap`}>
            <Download className="h-3.5 w-3.5" /> Export PDF
          </button>
        }
        sidebarControls={
          <div className="space-y-3">
            <div>
              <label className={PDF_LABEL_CLASS}>Page size</label>
              <select value={pageSizeKey} onChange={(e) => setPageSizeKey(e.target.value)} className={PDF_INPUT_CLASS}>
                <option value="a4">A4</option>
                <option value="letter">US Letter</option>
                <option value="legal">US Legal</option>
              </select>
            </div>
            <div>
              <label className={PDF_LABEL_CLASS}>Font size ({fontSize}pt)</label>
              <input type="range" min={8} max={28} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full" />
            </div>
            <p className="text-xs text-slate-500 tabular-nums">
              {wordCount} words · {inputText.length} characters · ~{estPages} {estPages === 1 ? 'page' : 'pages'}
            </p>
          </div>
        }
      >
        <textarea
          rows={14}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Type or paste plain text..."
          className={`${PDF_INPUT_CLASS} font-mono leading-relaxed shadow-sm`}
        />
      </PdfWorkspaceDashboard>
    );
  }

  // ── HTML TO PDF DASHBOARD ────────────────────────────────────────────────
  if (tool.engine === 'html-to-pdf') {
    const runHtmlToPdf = async () => {
      clearFeedback();
      setBusy('Rendering HTML to PDF...');
      let container: HTMLDivElement | null = null;
      try {
        const [{ default: DOMPurify }, { default: html2canvas }, { jsPDF }] = await Promise.all([
          import('dompurify'),
          import('html2canvas'),
          import('jspdf'),
        ]);
        const safe = DOMPurify.sanitize(inputHtml, { USE_PROFILES: { html: true } });
        container = document.createElement('div');
        container.style.cssText = 'position:fixed;left:-99999px;top:0;width:794px;padding:36px;background:#fff;color:#0f172a;';
        container.innerHTML = safe;
        document.body.appendChild(container);
        const canvas = await html2canvas(container, { scale: 2, backgroundColor: '#ffffff', useCORS: true });
        const imgData = canvas.toDataURL('image/jpeg', 0.94);
        const doc = new jsPDF({ unit: 'pt', format: 'a4' });
        const pageW = doc.internal.pageSize.getWidth();
        const pageH = doc.internal.pageSize.getHeight();
        const imgH = (canvas.height * pageW) / canvas.width;
        let leftH = imgH;
        let pos = 0;
        doc.addImage(imgData, 'JPEG', 0, pos, pageW, imgH);
        leftH -= pageH;
        while (leftH > 4) { pos -= pageH; doc.addPage(); doc.addImage(imgData, 'JPEG', 0, pos, pageW, imgH); leftH -= pageH; }
        doc.save('html-to-pdf.pdf');
        setSuccess('Rendered sanitized HTML and saved PDF.');
      } catch (e) {
        setError(e instanceof Error ? e.message : 'HTML rendering failed.');
      } finally {
        if (container?.parentNode) container.parentNode.removeChild(container);
        setBusy(null);
      }
    };

    return (
      <PdfWorkspaceDashboard
        tool={tool}
        fileName="html-to-pdf.pdf"
        autoFullscreen={false}
        statusBanner={<PdfStatusBanner error={error} success={success} busyLabel={busy} />}
        primaryAction={
          <button type="button" onClick={runHtmlToPdf} disabled={Boolean(busy)} className={`${COLOR_LOCK.surface.primaryBtn} px-4 py-2 inline-flex items-center gap-1.5 whitespace-nowrap`}>
            <Download className="h-3.5 w-3.5" /> Export PDF
          </button>
        }
        sidebarControls={
          <div className="space-y-3">
            <p className={PDF_LABEL_CLASS}>Workspace view</p>
            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" onClick={() => setHtmlTab('edit')} className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${htmlTab === 'edit' ? 'bg-primary-600 text-white border-primary-600' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>HTML Code</button>
              <button type="button" onClick={() => setHtmlTab('preview')} className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${htmlTab === 'preview' ? 'bg-primary-600 text-white border-primary-600' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>Live Preview</button>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              HTML is automatically sanitized with DOMPurify locally before previewing or exporting.
            </p>
          </div>
        }
      >
        {htmlTab === 'edit' ? (
          <textarea
            rows={14}
            value={inputHtml}
            onChange={(e) => setInputHtml(e.target.value)}
            className={`${PDF_INPUT_CLASS} font-mono text-xs leading-relaxed shadow-sm`}
          />
        ) : (
          <div
            className="min-h-[340px] rounded-xl border border-slate-300/80 dark:border-slate-700 bg-white text-slate-900 p-6 sm:p-8 shadow-md overflow-auto"
            dangerouslySetInnerHTML={{ __html: sanitizedPreview }}
          />
        )}
      </PdfWorkspaceDashboard>
    );
  }

  // ── SINGLE-PDF CONVERTERS DASHBOARD ──────────────────────────────────────
  if (!pdfInfo) {
    return (
      <div className="max-w-5xl mx-auto space-y-4">
        <PdfDropzone label={`Drop a PDF to open ${tool.label}`} onFiles={loadPdf} disabled={Boolean(busy)} />
        <PdfStatusBanner error={error} success={success} busyLabel={busy} />
      </div>
    );
  }

  const runConvert = async () => {
    clearFeedback();
    const base = safeBaseName(pdfInfo.file.name);
    try {
      if (tool.engine === 'compress') {
        setBusy('Optimizing image pages (text-only pages kept intact)...');
        const res = await compressPdfSmart(pdfInfo.bytes, {
          scale: renderScale,
          quality: jpegQuality,
          stripMetadata: compressPreset === 'extreme',
          onProgress: (pg, total) => setBusy(`Compressing page ${pg} of ${total}...`),
        });
        setCompressedResult({
          bytes: res.bytes,
          size: res.bytes.byteLength,
          orig: res.originalBytes,
          keptOriginal: res.keptOriginal,
          imagePagesRebuilt: res.imagePagesRebuilt,
          textPagesPreserved: res.textPagesPreserved,
          strippedMetadata: res.strippedMetadata,
        });
        if (res.keptOriginal) {
          setSuccess(`Already optimized — original kept (${formatBytes(res.originalBytes)}, never-grows guarantee).`);
        } else {
          const pct = Math.round((1 - res.bytes.byteLength / res.originalBytes) * 100);
          setSuccess(
            `Ready: ${formatBytes(res.bytes.byteLength)} (${pct}% smaller than ${formatBytes(res.originalBytes)}). Click Download Compressed PDF.`
          );
        }
      } else if (tool.engine === 'grayscale') {
        setBusy('Converting pages to grayscale...');
        const gray = await rebuildRasterPdf(pdfInfo.bytes, { scale: 1.6, quality: 0.85, grayscale: true });
        downloadBytes(gray, `${base}-grayscale.pdf`);
        setSuccess(`Saved grayscale PDF (${formatBytes(gray.byteLength)}).`);
      } else if (tool.engine === 'pdf-to-jpg') {
        setBusy('Rendering PDF pages to JPG...');
        const pdf = await openPdfJsDocument(pdfInfo.bytes);
        const out: Array<{ page: number; dataUrl: string }> = [];
        for (let i = 1; i <= pdf.numPages; i += 1) {
          const canvas = await renderPdfPageToCanvas(pdf, i, renderScale);
          out.push({ page: i, dataUrl: canvas.toDataURL('image/jpeg', jpegQuality) });
        }
        await pdf.destroy();
        setJpgOutputs(out);
        setSuccess(`Rendered ${out.length} JPG images.`);
      } else if (tool.engine === 'pdf-to-text') {
        setBusy('Extracting text from PDF...');
        const pages = await extractTextByPage(pdfInfo.bytes);
        setTextOutput(pages.map((p) => `--- Page ${p.pageNumber} ---\n${p.text}`).join('\n\n'));
        setSuccess(`Extracted text from ${pages.length} pages.`);
      } else if (tool.engine === 'pdf-to-markdown') {
        setBusy('Converting PDF to Markdown...');
        const pages = await extractTextByPage(pdfInfo.bytes);
        setTextOutput(
          pages
            .map((p) => `## Page ${p.pageNumber}\n\n${p.lines.map((l) => (l.length < 48 && /^[A-Z0-9]/.test(l) && !/[.!?]$/.test(l) ? `### ${l}` : l)).join('\n\n')}`)
            .join('\n\n---\n\n')
        );
        setSuccess(`Converted ${pages.length} pages to Markdown.`);
      } else if (tool.engine === 'pdf-to-html') {
        setBusy('Converting PDF to HTML...');
        const pages = await extractTextByPage(pdfInfo.bytes);
        setTextOutput(
          `<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><title>${escapeHtml(base)}</title></head>\n<body>\n${pages
            .map((p) => `  <section data-page="${p.pageNumber}">\n    <h2>Page ${p.pageNumber}</h2>\n${p.lines.map((l) => `    <p>${escapeHtml(l)}</p>`).join('\n')}\n  </section>`)
            .join('\n')}\n</body>\n</html>`
        );
        setSuccess(`Converted ${pages.length} pages to clean HTML.`);
      } else if (tool.engine === 'pdf-to-word') {
        setBusy('Generating editable Word (.docx) document...');
        const [pages, docx, embeddedImgs] = await Promise.all([
          extractTextByPage(pdfInfo.bytes),
          import('docx'),
          wordIncludeImages ? extractEmbeddedImagesFromPdf(pdfInfo.bytes, base).catch(() => []) : Promise.resolve([]),
        ]);
        // Estimate body font height across the document for accurate heading detection
        const allHeights = pages.flatMap((p) => p.lineItems.map((l) => l.height)).filter((h) => h > 0).sort((a, b) => a - b);
        const medianHeight = allHeights.length ? allHeights[Math.floor(allHeights.length / 2)] : 11;

        const children: Array<InstanceType<typeof docx.Paragraph> | InstanceType<typeof docx.Table>> = [];
        let tableCount = 0;
        pages.forEach((p, idx) => {
          if (idx > 0) {
            children.push(new docx.Paragraph({ pageBreakBefore: true, children: [] }));
          }
          let paraBuf = '';
          let tableBuf: string[][] = [];
          const flushPara = () => {
            if (paraBuf.trim()) {
              children.push(new docx.Paragraph({ children: [new docx.TextRun(paraBuf.trim())] }));
              paraBuf = '';
            }
          };
          const flushTable = () => {
            if (tableBuf.length >= 2) {
              const colCount = Math.max(...tableBuf.map((r) => r.length));
              children.push(
                new docx.Table({
                  width: { size: 100, type: docx.WidthType.PERCENTAGE },
                  rows: tableBuf.map(
                    (row) =>
                      new docx.TableRow({
                        children: Array.from({ length: colCount }, (_, ci) =>
                          new docx.TableCell({
                            children: [new docx.Paragraph({ children: [new docx.TextRun(row[ci] ?? '')] })],
                          })
                        ),
                      })
                  ),
                })
              );
              tableCount += 1;
            } else if (tableBuf.length === 1) {
              children.push(new docx.Paragraph({ children: [new docx.TextRun(tableBuf[0].join('  '))] }));
            }
            tableBuf = [];
          };

          p.lineItems.forEach((li) => {
            const line = li.text.trim();
            if (!line) {
              flushPara();
              flushTable();
              return;
            }
            if (li.cells && li.cells.length >= 2) {
              flushPara();
              tableBuf.push(li.cells);
              return;
            }
            flushTable();
            const isHeading1 = wordDetectHeadings && li.height >= medianHeight * 1.45 && line.length < 110;
            const isHeading2 =
              wordDetectHeadings &&
              !isHeading1 &&
              ((li.height >= medianHeight * 1.18 && line.length < 95) ||
                (line.length < 48 && /^[A-Z0-9]/.test(line) && !/[.!?]$/.test(line) && !/^(\d+\.|[-•*])/.test(line)));
            const isBullet = /^[•◦▪\-*]\s+/.test(line);
            const isNumbered = /^\d+[.)]\s+/.test(line);

            if (isHeading1) {
              flushPara();
              children.push(new docx.Paragraph({ text: line, heading: docx.HeadingLevel.HEADING_1 }));
            } else if (isHeading2) {
              flushPara();
              children.push(new docx.Paragraph({ text: line, heading: docx.HeadingLevel.HEADING_2 }));
            } else if (isBullet) {
              flushPara();
              children.push(
                new docx.Paragraph({
                  bullet: { level: 0 },
                  children: [new docx.TextRun(line.replace(/^[•◦▪\-*]\s+/, ''))],
                })
              );
            } else if (isNumbered) {
              flushPara();
              children.push(new docx.Paragraph({ children: [new docx.TextRun(line)] }));
            } else {
              if (!paraBuf) {
                paraBuf = line;
              } else if (/[.!?:]$/.test(paraBuf) || paraBuf.length > 360) {
                flushPara();
                paraBuf = line;
              } else {
                paraBuf += ` ${line}`;
              }
            }
          });
          flushPara();
          flushTable();

          if (wordIncludeImages) {
            const pageImgs = embeddedImgs.filter((img) => img.pageNumber === p.pageNumber);
            pageImgs.forEach((img) => {
              const maxW = 480;
              const ratio = img.width > 0 ? Math.min(1, maxW / img.width) : 1;
              children.push(
                new docx.Paragraph({
                  children: [
                    new docx.ImageRun({
                      type: 'png',
                      data: img.bytes,
                      transformation: {
                        width: Math.max(40, Math.round(img.width * ratio)),
                        height: Math.max(40, Math.round(img.height * ratio)),
                      },
                    }),
                  ],
                })
              );
            });
          }
        });
        const blob = await docx.Packer.toBlob(
          new docx.Document({ sections: [{ children: children.length ? children : [new docx.Paragraph('')] }] })
        );
        const bytes = new Uint8Array(await blob.arrayBuffer());
        downloadBytes(bytes, `${base}.docx`, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        setSuccess(
          `Exported editable Word file (${base}.docx, ${formatBytes(bytes.byteLength)})${
            tableCount ? ` · ${tableCount} table${tableCount > 1 ? 's' : ''}` : ''
          }${wordIncludeImages && embeddedImgs.length ? ` · ${embeddedImgs.length} images` : ''}.`
        );
      } else if (tool.engine === 'ocr') {
        setBusy('Initializing in-browser OCR engine (Tesseract)...');
        const [{ createWorker }, pdf] = await Promise.all([import('tesseract.js'), openPdfJsDocument(pdfInfo.bytes)]);
        const worker = await createWorker('eng');
        const results: string[] = [];
        for (let i = 1; i <= pdf.numPages; i += 1) {
          setBusy(`Running OCR on page ${i} of ${pdf.numPages}...`);
          const canvas = await renderPdfPageToCanvas(pdf, i, 2, { grayscale: true, contrast: 1.25 });
          const { data } = await worker.recognize(canvas);
          results.push(`--- Page ${i} ---\n${data.text.trim()}`);
        }
        await worker.terminate();
        await pdf.destroy();
        setTextOutput(results.join('\n\n'));
        setSuccess(`OCR complete across ${results.length} page${results.length > 1 ? 's' : ''}.`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Conversion failed.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <PdfWorkspaceDashboard
      tool={tool}
      fileName={pdfInfo.file.name}
      pageCount={pdfInfo.pageCount}
      fileSizeBytes={pdfInfo.bytes.byteLength}
      documentTitle={pdfInfo.title}
      onClose={() => {
        setPdfInfo(null);
        setTextOutput('');
        setJpgOutputs([]);
        setCompressedResult(null);
        clearFeedback();
      }}
      statusBanner={<PdfStatusBanner error={error} success={success} busyLabel={busy} />}
      primaryAction={
        <button type="button" onClick={runConvert} disabled={Boolean(busy)} className={`${COLOR_LOCK.surface.primaryBtn} px-4 py-2 inline-flex items-center gap-1.5 whitespace-nowrap`}>
          <Download className="h-3.5 w-3.5" /> Run {tool.shortLabel}
        </button>
      }
      sidebarControls={
        <div className="space-y-4">
          {tool.engine === 'compress' && (
            <div className="space-y-3">
              <p className={PDF_LABEL_CLASS}>Compression level</p>
              <div className="grid grid-cols-1 gap-1.5">
                {([
                  { id: 'extreme', label: 'Extreme', meta: '≈90 DPI · Q60 · Strips metadata', q: 0.60, s: 90 / 72 },
                  { id: 'recommended', label: 'Recommended', meta: '≈120 DPI · Q75 · Balanced default', q: 0.75, s: 120 / 72 },
                  { id: 'less', label: 'Less', meta: '≈150 DPI · Q85 · Quality-sensitive', q: 0.85, s: 150 / 72 },
                  { id: 'mobile', label: 'Mobile', meta: '96 DPI · Q80 · Tuned for phones', q: 0.80, s: 96 / 72 },
                  { id: 'manual', label: 'Manual', meta: 'Custom quality slider', q: jpegQuality, s: renderScale },
                ] as const).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setCompressPreset(preset.id);
                      if (preset.id !== 'manual') {
                        setJpegQuality(preset.q);
                        setRenderScale(preset.s);
                      }
                    }}
                    className={`px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                      compressPreset === preset.id
                        ? 'bg-primary-600 text-white border-primary-600'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-primary-500'
                    }`}
                  >
                    <p className="text-xs font-bold">{preset.label}</p>
                    <p className={`text-[10px] ${compressPreset === preset.id ? 'text-white/85' : 'text-slate-500'}`}>
                      {preset.meta}
                    </p>
                  </button>
                ))}
              </div>
              {compressPreset === 'manual' && (
                <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div className="grid grid-cols-3 gap-1.5">
                    {([
                      { label: 'Low', q: 0.45 },
                      { label: 'Medium', q: 0.60 },
                      { label: 'High', q: 0.80 },
                    ] as const).map((lvl) => (
                      <button
                        key={lvl.label}
                        type="button"
                        onClick={() => setJpegQuality(lvl.q)}
                        className={`py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          Math.abs(jpegQuality - lvl.q) < 0.02
                            ? 'bg-primary-600 text-white border-primary-600'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {lvl.label}
                      </button>
                    ))}
                  </div>
                  <div>
                    <label className={PDF_LABEL_CLASS}>JPEG quality ({Math.round(jpegQuality * 100)}%)</label>
                    <input type="range" min={0.3} max={0.95} step={0.05} value={jpegQuality} onChange={(e) => setJpegQuality(Number(e.target.value))} className="w-full" />
                  </div>
                  <div>
                    <label className={PDF_LABEL_CLASS}>Target DPI (~{Math.round(renderScale * 72)} DPI)</label>
                    <input type="range" min={1.0} max={2.5} step={0.1} value={renderScale} onChange={(e) => setRenderScale(Number(e.target.value))} className="w-full" />
                  </div>
                </div>
              )}
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Text-only pages stay untouched &amp; selectable. Mixed text+image pages rebuild as one image. Never-grows guarantee ensures output is never larger than your original (up to 100 MB).
              </p>
            </div>
          )}

          {tool.engine === 'pdf-to-word' && (
            <div className="space-y-3">
              <p className={PDF_LABEL_CLASS}>Word conversion options</p>
              <label className="flex items-start gap-2.5 text-xs font-bold cursor-pointer">
                <input type="checkbox" checked={wordDetectHeadings} onChange={(e) => setWordDetectHeadings(e.target.checked)} className="mt-0.5" />
                <span>Detect headings as Word Heading styles</span>
              </label>
              <label className="flex items-start gap-2.5 text-xs font-bold cursor-pointer">
                <input type="checkbox" checked={wordIncludeImages} onChange={(e) => setWordIncludeImages(e.target.checked)} className="mt-0.5" />
                <span>Include embedded PDF images in .docx</span>
              </label>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Rebuilds paragraphs, tables, bullets, and page breaks. Scanned PDF? Run{' '}
                <Link to="/pdf-ocr/" className="text-primary-600 font-bold hover:underline">PDF OCR</Link> first. Need images only? Use{' '}
                <Link to="/pdf-image-extract/" className="text-primary-600 font-bold hover:underline">Image Extract</Link>.
              </p>
            </div>
          )}

          {tool.engine === 'pdf-to-jpg' && (
            <div className="space-y-3">
              <p className={PDF_LABEL_CLASS}>Output resolution preset</p>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { label: 'Web', s: 1.0 },
                  { label: 'HD', s: 1.5 },
                  { label: 'Print', s: 2.2 },
                ].map((p) => (
                  <button key={p.label} type="button" onClick={() => setRenderScale(p.s)} className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${renderScale === p.s ? 'bg-primary-600 text-white border-primary-600' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>
                    {p.label}
                  </button>
                ))}
              </div>
              <div>
                <label className={PDF_LABEL_CLASS}>JPEG quality ({Math.round(jpegQuality * 100)}%)</label>
                <input type="range" min={0.4} max={0.95} step={0.05} value={jpegQuality} onChange={(e) => setJpegQuality(Number(e.target.value))} className="w-full" />
              </div>
            </div>
          )}

          {!['compress', 'pdf-to-jpg', 'pdf-to-word'].includes(tool.engine) && (
            <p className="text-xs text-slate-500 leading-relaxed">
              Ready to run <strong>{tool.label}</strong> locally across all {pdfInfo.pageCount} {pdfInfo.pageCount === 1 ? 'page' : 'pages'}.
            </p>
          )}
        </div>
      }
    >
      {compressedResult && (
        <div className="mb-5 rounded-2xl border border-emerald-300/80 dark:border-emerald-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm space-y-3 tabular-nums">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span className="text-slate-700 dark:text-slate-200">Original: {formatBytes(compressedResult.orig)}</span>
            <span className="text-emerald-700 dark:text-emerald-400">
              Output: {formatBytes(compressedResult.size)}
              {compressedResult.keptOriginal
                ? ' (Original kept — already optimized)'
                : compressedResult.size < compressedResult.orig
                  ? ` (−${Math.round((1 - compressedResult.size / compressedResult.orig) * 100)}%)`
                  : ''}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              style={{ width: `${Math.min(100, Math.max(6, (compressedResult.size / compressedResult.orig) * 100))}%` }}
              className="h-full bg-emerald-600 rounded-full transition-all"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {compressedResult.imagePagesRebuilt} image {compressedResult.imagePagesRebuilt === 1 ? 'page' : 'pages'} optimized ·{' '}
              {compressedResult.textPagesPreserved} text-only {compressedResult.textPagesPreserved === 1 ? 'page' : 'pages'} kept vector
              {compressedResult.strippedMetadata ? ' · Metadata stripped' : ''}
            </p>
            <button
              type="button"
              onClick={() => downloadBytes(compressedResult.bytes, `${safeBaseName(pdfInfo.file.name)}-compressed.pdf`)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Download Compressed PDF
            </button>
          </div>
        </div>
      )}

      {textOutput ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-300/70 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
              {textOutput.trim().split(/\s+/).length.toLocaleString()} words · {textOutput.length.toLocaleString()} chars
            </p>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => copyText(textOutput)} className={`${COLOR_LOCK.surface.secondaryBtn} px-3.5 py-2 inline-flex items-center gap-1.5`}>
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const ext = tool.engine === 'pdf-to-markdown' ? 'md' : tool.engine === 'pdf-to-html' ? 'html' : 'txt';
                  downloadText(textOutput, `${safeBaseName(pdfInfo.file.name)}.${ext}`);
                }}
                className={`${COLOR_LOCK.surface.secondaryBtn} px-3.5 py-2 inline-flex items-center gap-1.5`}
              >
                <Download className="h-3.5 w-3.5" /> Download
              </button>
            </div>
          </div>
          <textarea readOnly rows={14} value={textOutput} className={`${PDF_INPUT_CLASS} font-mono text-xs leading-relaxed shadow-sm`} />
        </div>
      ) : jpgOutputs.length > 0 ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-300/70 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5">
            <p className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">{jpgOutputs.length} Rendered JPGs</p>
            <button
              type="button"
              onClick={() =>
                jpgOutputs.forEach((img, idx) =>
                  setTimeout(() => downloadDataUrl(img.dataUrl, `${safeBaseName(pdfInfo.file.name)}-p${img.page}.jpg`), idx * 180)
                )
              }
              className="text-xs font-bold text-primary-600 dark:text-primary-400 hover:underline cursor-pointer"
            >
              Download All JPGs
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {jpgOutputs.map((img) => (
              <div key={img.page} className="rounded-2xl border border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 space-y-2 shadow-sm">
                <img src={img.dataUrl} alt={`Page ${img.page}`} className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50" />
                <button
                  type="button"
                  onClick={() => downloadDataUrl(img.dataUrl, `${safeBaseName(pdfInfo.file.name)}-p${img.page}.jpg`)}
                  className="w-full min-h-[34px] inline-flex items-center justify-center gap-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-primary-500 text-xs font-bold text-primary-600 dark:text-primary-400 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" /> Page {img.page}
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-6 gap-3.5">
          {previewThumb && (
            <img
              src={previewThumb}
              alt="Page 1 preview"
              className={`max-h-[540px] w-auto max-w-full object-contain rounded-sm border border-slate-300/90 dark:border-slate-700 bg-white shadow-lg ${
                tool.engine === 'grayscale' ? 'grayscale' : ''
              }`}
            />
          )}
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400 text-center">
            Page 1 preview · Click <strong>Run {tool.shortLabel}</strong> in the toolbar to process and download.
          </p>
        </div>
      )}
    </PdfWorkspaceDashboard>
  );
}
