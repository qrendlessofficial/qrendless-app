import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  FlipHorizontal,
  FlipVertical,
  Plus,
  RotateCcw,
  RotateCw,
  Trash2,
} from 'lucide-react';
import { degrees, PDFDocument } from 'pdf-lib';
import type { PdfToolDefinition } from '../../config/pdfToolsRegistry';
import { COLOR_LOCK } from '../../config/designTokens';
import {
  applyPdfBookmarks,
  downloadBytes,
  formatBytes,
  inspectPdfFile,
  MAX_MERGE_BATCH_BYTES,
  MAX_PDF_FILE_BYTES,
  openPdfJsDocument,
  parsePageRange,
  readFileBytes,
  renderPdfPageToCanvas,
  renderThumbnails,
  safeBaseName,
  type LoadedPdfInfo,
  type RenderedPage,
} from '../../utils/pdfCore';
import { PDF_INPUT_CLASS, PDF_LABEL_CLASS, PdfDropzone, PdfStatusBanner } from './PdfDropzone';
import { PdfWorkspaceDashboard } from './PdfWorkspaceDashboard';

interface Props {
  tool: PdfToolDefinition;
}

interface PageCardState {
  id: string;
  origIndex: number;
  pageNumber: number;
  thumb: string;
  rotation: number;
  selected: boolean;
}

export default function OrganizePdfTools({ tool }: Props) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Merge state
  const [mergeFiles, setMergeFiles] = useState<Array<LoadedPdfInfo & { id: string; thumb: string; rotation: number }>>([]);
  const [autoBookmarks, setAutoBookmarks] = useState(true);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  // Single-PDF state
  const [singlePdf, setSinglePdf] = useState<LoadedPdfInfo | null>(null);
  const [pages, setPages] = useState<PageCardState[]>([]);
  const [rangeText, setRangeText] = useState('1');
  const [splitMode, setSplitMode] = useState<'ranges' | 'every' | 'single'>('single');
  const [splitEvery, setSplitEvery] = useState(1);
  const [splitOutputs, setSplitOutputs] = useState<Array<{ name: string; bytes: Uint8Array; pages: string }>>([]);

  // Flip / Crop / Booklet state
  const [flipAxis, setFlipAxis] = useState<'horizontal' | 'vertical' | 'both'>('horizontal');
  const [cropMargins, setCropMargins] = useState({ top: 24, right: 24, bottom: 24, left: 24 });
  const [bookletMode, setBookletMode] = useState<'saddle' | '2up' | '4up'>('saddle');

  const clearFeedback = () => {
    setError(null);
    setSuccess(null);
  };

  // ── MERGE DASHBOARD ──────────────────────────────────────────────────────
  if (tool.engine === 'merge') {
    const addFiles = async (incoming: File[]) => {
      clearFeedback();
      const existingBytes = mergeFiles.reduce((sum, f) => sum + f.bytes.byteLength, 0);
      let runningBytes = existingBytes;
      setBusy('Reading PDF files & generating thumbnails...');
      try {
        const added: Array<LoadedPdfInfo & { id: string; thumb: string; rotation: number }> = [];
        for (const f of incoming) {
          if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
            throw new Error(`"${f.name}" is not a PDF file.`);
          }
          if (f.size > MAX_PDF_FILE_BYTES) {
            throw new Error(`"${f.name}" exceeds the 100 MB per-file limit (${formatBytes(f.size)}).`);
          }
          if (runningBytes + f.size > MAX_MERGE_BATCH_BYTES) {
            throw new Error('Batch exceeds the 300 MB merge limit. Remove some files or split into smaller merges.');
          }
          let info: LoadedPdfInfo;
          try {
            info = await inspectPdfFile(f);
          } catch {
            throw new Error(`Could not open "${f.name}". If it is password-protected, unlock it first with PDF Unlock.`);
          }
          runningBytes += info.bytes.byteLength;
          const thumbs = await renderThumbnails(info.bytes, 1, 0.34).catch(() => []);
          added.push({
            ...info,
            id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            thumb: thumbs[0]?.dataUrl ?? '',
            rotation: 0,
          });
        }
        setMergeFiles((prev) => [...prev, ...added]);
        setSuccess(`Added ${added.length} file${added.length > 1 ? 's' : ''}. Drag cards to reorder, rotate if needed, and click Merge.`);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load PDF file.');
      } finally {
        setBusy(null);
      }
    };

    const move = (idx: number, dir: -1 | 1) => {
      setMergeFiles((prev) => {
        const next = [...prev];
        const target = idx + dir;
        if (target < 0 || target >= next.length) return prev;
        [next[idx], next[target]] = [next[target], next[idx]];
        return next;
      });
    };

    const reorderMerge = (from: number, to: number) => {
      if (from === to || from < 0 || to < 0) return;
      setMergeFiles((prev) => {
        const next = [...prev];
        const [item] = next.splice(from, 1);
        next.splice(to, 0, item);
        return next;
      });
    };

    const runMerge = async () => {
      if (mergeFiles.length < 2) {
        setError('Please add at least 2 PDF files to merge.');
        return;
      }
      clearFeedback();
      setBusy('Merging PDF documents locally...');
      try {
        const out = await PDFDocument.create();
        const bookmarkEntries: Array<{ title: string; pageNumber: number }> = [];
        for (const item of mergeFiles) {
          const src = await PDFDocument.load(item.bytes, { ignoreEncryption: true });
          const startPage = out.getPageCount() + 1;
          const copied = await out.copyPages(src, src.getPageIndices());
          copied.forEach((p) => {
            if (item.rotation) {
              p.setRotation(degrees((p.getRotation().angle + item.rotation + 360) % 360));
            }
            out.addPage(p);
          });
          if (autoBookmarks) {
            bookmarkEntries.push({
              title: item.file.name.replace(/\.pdf$/i, ''),
              pageNumber: startPage,
            });
          }
        }
        if (autoBookmarks && bookmarkEntries.length > 0) {
          applyPdfBookmarks(out, bookmarkEntries);
        }
        const bytes = await out.save();
        downloadBytes(bytes, `merged-${mergeFiles.length}-files.pdf`);
        setSuccess(
          `Merged ${mergeFiles.length} PDFs (${out.getPageCount()} pages, ${formatBytes(bytes.byteLength)})${
            autoBookmarks ? ' with bookmarks per source file' : ''
          }.`
        );
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to merge PDFs.');
      } finally {
        setBusy(null);
      }
    };

    if (!mergeFiles.length) {
      return (
        <div className="max-w-5xl mx-auto space-y-4">
          <PdfDropzone
            multiple
            label="Drop 2 or more PDFs to open the Merge Dashboard"
            onFiles={addFiles}
            disabled={Boolean(busy)}
          />
          <PdfStatusBanner error={error} success={success} busyLabel={busy} />
        </div>
      );
    }

    const totalPages = mergeFiles.reduce((s, f) => s + f.pageCount, 0);
    const totalBytes = mergeFiles.reduce((s, f) => s + f.bytes.byteLength, 0);

    return (
      <PdfWorkspaceDashboard
        tool={tool}
        fileName={`${mergeFiles.length} PDF files queued`}
        pageCount={totalPages}
        fileSizeBytes={totalBytes}
        onClose={() => {
          setMergeFiles([]);
          clearFeedback();
        }}
        statusBanner={<PdfStatusBanner error={error} success={success} busyLabel={busy} />}
        primaryAction={
          <button
            type="button"
            onClick={runMerge}
            disabled={Boolean(busy) || mergeFiles.length < 2}
            className={`${COLOR_LOCK.surface.primaryBtn} px-4 py-2 inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-40`}
          >
            <Download className="h-3.5 w-3.5" /> Merge &amp; Download
          </button>
        }
        sidebarControls={
          <>
            <div className="space-y-2">
              <p className={PDF_LABEL_CLASS}>Quick actions</p>
              <label className={`${COLOR_LOCK.surface.secondaryBtn} w-full py-2.5 px-3 inline-flex items-center justify-center gap-1.5 cursor-pointer`}>
                <Plus className="h-3.5 w-3.5" /> Add More PDFs
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) addFiles(Array.from(e.target.files));
                    e.target.value = '';
                  }}
                />
              </label>
              <button
                type="button"
                onClick={() => setMergeFiles((prev) => [...prev].sort((a, b) => a.file.name.localeCompare(b.file.name)))}
                className={`${COLOR_LOCK.surface.secondaryBtn} w-full py-2.5`}
              >
                Sort A → Z by Name
              </button>
              <button
                type="button"
                onClick={() => setMergeFiles((prev) => [...prev].reverse())}
                className={`${COLOR_LOCK.surface.secondaryBtn} w-full py-2.5`}
              >
                Reverse File Order
              </button>
              <button
                type="button"
                onClick={() => setMergeFiles([])}
                className="w-full py-2 text-xs font-bold text-rose-600 hover:underline cursor-pointer"
              >
                Clear Queue
              </button>
            </div>
            <label className="flex items-start gap-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer pt-2 border-t border-slate-200 dark:border-slate-800">
              <input
                type="checkbox"
                checked={autoBookmarks}
                onChange={(e) => setAutoBookmarks(e.target.checked)}
                className="mt-0.5"
              />
              <span>Auto-create bookmark per source file</span>
            </label>
            <p className="text-xs text-slate-500 leading-relaxed">
              Pages copy losslessly without re-encoding — text stays selectable. Up to 100 MB per file / 300 MB per batch. Locked file?{' '}
              <Link to="/pdf-unlock/" className="text-primary-600 font-bold hover:underline">Unlock first</Link>.
            </p>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {mergeFiles.map((f, idx) => (
            <div
              key={f.id}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverIdx !== idx) setDragOverIdx(idx);
              }}
              onDragLeave={() => setDragOverIdx(null)}
              onDrop={(e) => {
                e.preventDefault();
                if (dragIdx !== null) reorderMerge(dragIdx, idx);
                setDragIdx(null);
                setDragOverIdx(null);
              }}
              onDragEnd={() => {
                setDragIdx(null);
                setDragOverIdx(null);
              }}
              className={`rounded-2xl border p-3 transition-colors cursor-grab active:cursor-grabbing shadow-sm ${
                dragOverIdx === idx
                  ? 'border-primary-500 ring-2 ring-primary-500/30 bg-primary-50 dark:bg-primary-950/60'
                  : 'border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-900'
              }`}
            >
              <div className="relative w-full aspect-[3/4] rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center mb-2.5">
                <span className="absolute top-2 left-2 z-10 w-6 h-6 rounded-lg bg-slate-900/90 text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                  {idx + 1}
                </span>
                {f.rotation !== 0 && (
                  <span className="absolute top-2 right-2 z-10 px-1.5 py-0.5 rounded bg-primary-600 text-white text-[10px] font-bold tabular-nums">
                    {f.rotation}°
                  </span>
                )}
                {f.thumb ? (
                  <img
                    src={f.thumb}
                    alt={`First page of ${f.file.name}`}
                    style={{ transform: `rotate(${f.rotation}deg)` }}
                    className="max-h-full max-w-full object-contain transition-transform duration-200 pointer-events-none"
                  />
                ) : (
                  <span className="text-xs font-bold text-slate-400">PDF</span>
                )}
              </div>
              <p className="truncate text-xs font-bold text-slate-900 dark:text-white">{f.file.name}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                {f.pageCount} {f.pageCount === 1 ? 'page' : 'pages'} · {formatBytes(f.bytes.byteLength)}
              </p>
              <div className="mt-2.5 flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setMergeFiles((prev) =>
                      prev.map((it, i) => (i === idx ? { ...it, rotation: (it.rotation + 90) % 360 } : it))
                    )
                  }
                  aria-label="Rotate file 90 degrees"
                  className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-primary-500 hover:text-primary-600 cursor-pointer"
                >
                  <RotateCw className="h-3 w-3" /> 90°
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => move(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move earlier"
                    className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 disabled:opacity-30 hover:border-primary-500 cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5 -rotate-90" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(idx, 1)}
                    disabled={idx === mergeFiles.length - 1}
                    aria-label="Move later"
                    className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 disabled:opacity-30 hover:border-primary-500 cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5 -rotate-90" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMergeFiles((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Remove file"
                    className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-rose-500 hover:border-rose-500 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </PdfWorkspaceDashboard>
    );
  }

  // ── SINGLE PDF LOADER ────────────────────────────────────────────────────
  const loadSingle = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    clearFeedback();
    setSplitOutputs([]);
    setBusy('Rendering page previews...');
    try {
      const info = await inspectPdfFile(file);
      const thumbs: RenderedPage[] = await renderThumbnails(info.bytes, 48, 0.36);
      const cards: PageCardState[] = Array.from({ length: info.pageCount }, (_, i) => ({
        id: `p-${i}-${Date.now()}`,
        origIndex: i,
        pageNumber: i + 1,
        thumb: thumbs[i]?.dataUrl ?? '',
        rotation: 0,
        selected: tool.engine === 'extract-pages' ? i === 0 : false,
      }));
      setSinglePdf(info);
      setPages(cards);
      setRangeText(info.pageCount > 1 ? `1-${Math.min(2, info.pageCount)}` : '1');
      setSuccess(`Loaded ${file.name} (${info.pageCount} pages, ${formatBytes(info.bytes.byteLength)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to open PDF. Ensure it is not password-protected.');
    } finally {
      setBusy(null);
    }
  };

  if (!singlePdf) {
    return (
      <div className="max-w-5xl mx-auto space-y-4">
        <PdfDropzone label={`Drop a PDF to open ${tool.label}`} onFiles={loadSingle} disabled={Boolean(busy)} />
        <PdfStatusBanner error={error} success={success} busyLabel={busy} />
      </div>
    );
  }

  const applyOrganizerExport = async () => {
    clearFeedback();
    setBusy('Building updated PDF...');
    try {
      const src = await PDFDocument.load(singlePdf.bytes, { ignoreEncryption: true });
      const out = await PDFDocument.create();
      const targetPages =
        tool.engine === 'extract-pages'
          ? pages.filter((p) => p.selected)
          : tool.engine === 'remove-pages'
            ? pages.filter((p) => !p.selected)
            : pages;

      if (targetPages.length === 0) {
        setError('At least one page must remain in the exported PDF.');
        setBusy(null);
        return;
      }

      const copied = await out.copyPages(src, targetPages.map((p) => p.origIndex));
      copied.forEach((p, idx) => {
        const delta = targetPages[idx].rotation;
        if (delta) {
          p.setRotation(degrees((p.getRotation().angle + delta + 360) % 360));
        }
        out.addPage(p);
      });
      const bytes = await out.save();
      downloadBytes(bytes, `${safeBaseName(singlePdf.file.name)}-${tool.engine.replace(/-pages$/, '')}.pdf`);
      setSuccess(`Saved ${out.getPageCount()} pages (${formatBytes(bytes.byteLength)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Export failed.');
    } finally {
      setBusy(null);
    }
  };

  const runSplit = async () => {
    clearFeedback();
    setBusy('Splitting PDF into parts...');
    try {
      const src = await PDFDocument.load(singlePdf.bytes, { ignoreEncryption: true });
      const total = src.getPageCount();
      const chunks: number[][] = [];
      if (splitMode === 'single') {
        for (let i = 1; i <= total; i += 1) chunks.push([i]);
      } else if (splitMode === 'every') {
        const step = Math.max(1, Math.min(total, splitEvery));
        for (let i = 1; i <= total; i += step) {
          const c: number[] = [];
          for (let j = i; j < i + step && j <= total; j += 1) c.push(j);
          chunks.push(c);
        }
      } else {
        for (const g of rangeText.split(',').map((s) => s.trim()).filter(Boolean)) {
          const parsed = parsePageRange(g, total);
          if (parsed.length) chunks.push(parsed);
        }
      }
      if (!chunks.length) {
        setError('Enter valid page ranges (e.g. 1-2, 3, 4-5).');
        setBusy(null);
        return;
      }
      const outputs: Array<{ name: string; bytes: Uint8Array; pages: string }> = [];
      const base = safeBaseName(singlePdf.file.name);
      for (const chunk of chunks) {
        const part = await PDFDocument.create();
        const copied = await part.copyPages(src, chunk.map((n) => n - 1));
        copied.forEach((p) => part.addPage(p));
        const bytes = await part.save();
        const label = chunk.length === 1 ? `p${chunk[0]}` : `p${chunk[0]}-${chunk[chunk.length - 1]}`;
        outputs.push({ name: `${base}-${label}.pdf`, bytes, pages: chunk.join(', ') });
      }
      setSplitOutputs(outputs);
      setSuccess(`Created ${outputs.length} PDF part${outputs.length > 1 ? 's' : ''}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Split failed.');
    } finally {
      setBusy(null);
    }
  };

  const runFlip = async () => {
    clearFeedback();
    setBusy('Mirroring PDF pages...');
    try {
      const pdf = await openPdfJsDocument(singlePdf.bytes);
      const out = await PDFDocument.create();
      for (let i = 1; i <= pdf.numPages; i += 1) {
        const canvas = await renderPdfPageToCanvas(pdf, i, 2);
        const mirrored = document.createElement('canvas');
        mirrored.width = canvas.width;
        mirrored.height = canvas.height;
        const ctx = mirrored.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable.');
        ctx.save();
        const sx = flipAxis === 'horizontal' || flipAxis === 'both' ? -1 : 1;
        const sy = flipAxis === 'vertical' || flipAxis === 'both' ? -1 : 1;
        ctx.translate(sx < 0 ? mirrored.width : 0, sy < 0 ? mirrored.height : 0);
        ctx.scale(sx, sy);
        ctx.drawImage(canvas, 0, 0);
        ctx.restore();
        const imgBytes = await (await fetch(mirrored.toDataURL('image/jpeg', 0.92))).arrayBuffer();
        const embedded = await out.embedJpg(imgBytes);
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale: 1 });
        out.addPage([vp.width, vp.height]).drawImage(embedded, { x: 0, y: 0, width: vp.width, height: vp.height });
        page.cleanup();
      }
      await pdf.destroy();
      const bytes = await out.save();
      downloadBytes(bytes, `${safeBaseName(singlePdf.file.name)}-flipped-${flipAxis}.pdf`);
      setSuccess(`Mirrored ${out.getPageCount()} pages (${flipAxis}) — ${formatBytes(bytes.byteLength)}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Flip failed.');
    } finally {
      setBusy(null);
    }
  };

  const runCrop = async () => {
    clearFeedback();
    setBusy('Cropping page margins...');
    try {
      const doc = await PDFDocument.load(await readFileBytes(singlePdf.file), { ignoreEncryption: true });
      doc.getPages().forEach((page) => {
        const { x, y, width, height } = page.getMediaBox();
        const newW = Math.max(36, width - cropMargins.left - cropMargins.right);
        const newH = Math.max(36, height - cropMargins.top - cropMargins.bottom);
        page.setCropBox(x + cropMargins.left, y + cropMargins.bottom, newW, newH);
      });
      const bytes = await doc.save();
      downloadBytes(bytes, `${safeBaseName(singlePdf.file.name)}-cropped.pdf`);
      setSuccess(`Cropped all ${doc.getPageCount()} pages (${formatBytes(bytes.byteLength)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Crop failed.');
    } finally {
      setBusy(null);
    }
  };

  const runBooklet = async () => {
    clearFeedback();
    setBusy('Imposing booklet spreads...');
    try {
      const src = await PDFDocument.load(singlePdf.bytes, { ignoreEncryption: true });
      const total = src.getPageCount();
      const out = await PDFDocument.create();
      const sheetW = 841.89;
      const sheetH = 595.28;
      const embedded = await out.embedPdf(src, Array.from({ length: total }, (_, i) => i));

      if (bookletMode === 'saddle') {
        const padded = Math.ceil(total / 4) * 4;
        const halfW = sheetW / 2;
        for (let i = 0; i < padded / 2; i += 1) {
          const left = i % 2 === 0 ? padded - i : i + 1;
          const right = i % 2 === 0 ? i + 1 : padded - i;
          const page = out.addPage([sheetW, sheetH]);
          for (const [slot, pNum] of [[0, left], [1, right]] as const) {
            if (pNum > total) continue;
            const p = embedded[pNum - 1];
            const scale = Math.min(halfW / p.width, sheetH / p.height);
            const dw = p.width * scale;
            const dh = p.height * scale;
            page.drawPage(p, { x: slot * halfW + (halfW - dw) / 2, y: (sheetH - dh) / 2, width: dw, height: dh });
          }
        }
      } else {
        const perSheet = bookletMode === '2up' ? 2 : 4;
        const cols = 2;
        const rows = perSheet === 2 ? 1 : 2;
        const cellW = sheetW / cols;
        const cellH = sheetH / rows;
        for (let i = 0; i < total; i += perSheet) {
          const page = out.addPage([sheetW, sheetH]);
          for (let j = 0; j < perSheet && i + j < total; j += 1) {
            const p = embedded[i + j];
            const col = j % cols;
            const row = Math.floor(j / cols);
            const scale = Math.min((cellW - 12) / p.width, (cellH - 12) / p.height);
            const dw = p.width * scale;
            const dh = p.height * scale;
            page.drawPage(p, {
              x: col * cellW + (cellW - dw) / 2,
              y: sheetH - (row + 1) * cellH + (cellH - dh) / 2,
              width: dw,
              height: dh,
            });
          }
        }
      }
      const bytes = await out.save();
      downloadBytes(bytes, `${safeBaseName(singlePdf.file.name)}-${bookletMode}.pdf`);
      setSuccess(`Generated ${out.getPageCount()}-sheet ${bookletMode} PDF (${formatBytes(bytes.byteLength)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Booklet generation failed.');
    } finally {
      setBusy(null);
    }
  };

  const selectedCount = pages.filter((p) => p.selected).length;
  const outputCount =
    tool.engine === 'extract-pages'
      ? selectedCount
      : tool.engine === 'remove-pages'
        ? pages.length - selectedCount
        : pages.length;

  const primaryHandler =
    tool.engine === 'split'
      ? runSplit
      : tool.engine === 'flip'
        ? runFlip
        : tool.engine === 'crop'
          ? runCrop
          : tool.engine === 'booklet'
            ? runBooklet
            : applyOrganizerExport;

  const primaryLabel =
    tool.engine === 'split'
      ? 'Split PDF'
      : tool.engine === 'flip'
        ? 'Mirror & Save'
        : tool.engine === 'crop'
          ? 'Apply Crop'
          : tool.engine === 'booklet'
            ? 'Build Booklet'
            : `Export (${outputCount}p)`;

  const bookletSheets =
    bookletMode === 'saddle'
      ? Math.ceil(singlePdf.pageCount / 4) * 2
      : Math.ceil(singlePdf.pageCount / (bookletMode === '2up' ? 2 : 4));

  return (
    <PdfWorkspaceDashboard
      tool={tool}
      fileName={singlePdf.file.name}
      pageCount={singlePdf.pageCount}
      fileSizeBytes={singlePdf.bytes.byteLength}
      documentTitle={singlePdf.title}
      extraMeta={
        tool.engine === 'extract-pages' || tool.engine === 'remove-pages'
          ? [{ label: 'Output', value: `${outputCount} pages` }]
          : tool.engine === 'booklet'
            ? [{ label: 'Sheets', value: `${bookletSheets}` }]
            : undefined
      }
      onClose={() => {
        setSinglePdf(null);
        setPages([]);
        setSplitOutputs([]);
        clearFeedback();
      }}
      statusBanner={<PdfStatusBanner error={error} success={success} busyLabel={busy} />}
      primaryAction={
        <button
          type="button"
          onClick={primaryHandler}
          disabled={Boolean(busy)}
          className={`${COLOR_LOCK.surface.primaryBtn} px-4 py-2 inline-flex items-center gap-1.5 whitespace-nowrap`}
        >
          <Download className="h-3.5 w-3.5" /> {primaryLabel}
        </button>
      }
      sidebarControls={
        <>
          {tool.engine === 'split' && (
            <div className="space-y-3">
              <p className={PDF_LABEL_CLASS}>Split mode</p>
              <div className="grid grid-cols-1 gap-2">
                {([
                  { id: 'single', label: 'Every Single Page' },
                  { id: 'every', label: 'Every N Pages' },
                  { id: 'ranges', label: 'Custom Ranges' },
                ] as const).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSplitMode(m.id)}
                    className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border text-left transition-colors cursor-pointer ${
                      splitMode === m.id
                        ? 'bg-primary-600 text-white border-primary-600'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-primary-500'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              {splitMode === 'every' && (
                <div>
                  <label className={PDF_LABEL_CLASS}>Pages per chunk</label>
                  <input
                    type="number"
                    min={1}
                    max={singlePdf.pageCount}
                    value={splitEvery}
                    onChange={(e) => setSplitEvery(Math.max(1, Number(e.target.value) || 1))}
                    className={PDF_INPUT_CLASS}
                  />
                </div>
              )}
              {splitMode === 'ranges' && (
                <div>
                  <label className={PDF_LABEL_CLASS}>Ranges (e.g. 1-2, 3, 4-5)</label>
                  <input type="text" value={rangeText} onChange={(e) => setRangeText(e.target.value)} className={PDF_INPUT_CLASS} />
                </div>
              )}
            </div>
          )}

          {tool.engine === 'flip' && (
            <div className="space-y-2">
              <p className={PDF_LABEL_CLASS}>Mirror direction</p>
              {([
                { id: 'horizontal', label: 'Horizontal (Left ↔ Right)', icon: FlipHorizontal },
                { id: 'vertical', label: 'Vertical (Top ↕ Bottom)', icon: FlipVertical },
                { id: 'both', label: 'Both Axes (180° Mirror)', icon: RotateCw },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFlipAxis(opt.id)}
                  className={`w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                    flipAxis === opt.id
                      ? 'bg-primary-600 text-white border-primary-600'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <opt.icon className="h-4 w-4 shrink-0" /> {opt.label}
                </button>
              ))}
            </div>
          )}

          {tool.engine === 'crop' && (
            <div className="space-y-3">
              <p className={PDF_LABEL_CLASS}>Trim margins (points)</p>
              <div className="grid grid-cols-2 gap-2.5">
                {(['top', 'right', 'bottom', 'left'] as const).map((side) => (
                  <div key={side}>
                    <label className="block text-[11px] font-semibold capitalize text-slate-500 mb-1">{side}</label>
                    <input
                      type="number"
                      min={0}
                      max={250}
                      value={cropMargins[side]}
                      onChange={(e) => setCropMargins((prev) => ({ ...prev, [side]: Math.max(0, Number(e.target.value) || 0) }))}
                      className={PDF_INPUT_CLASS}
                    />
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[0, 18, 36, 54].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setCropMargins({ top: v, right: v, bottom: v, left: v })}
                    className={`${COLOR_LOCK.surface.secondaryBtn} px-2.5 py-1.5`}
                  >
                    {v === 0 ? 'Reset' : `${v}pt`}
                  </button>
                ))}
              </div>
            </div>
          )}

          {tool.engine === 'booklet' && (
            <div className="space-y-2">
              <p className={PDF_LABEL_CLASS}>Imposition layout</p>
              {([
                { id: 'saddle', label: 'Saddle-Stitch Booklet' },
                { id: '2up', label: '2-Up Landscape Spread' },
                { id: '4up', label: '4-Up Handout Sheet' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBookletMode(opt.id)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                    bookletMode === opt.id
                      ? 'bg-primary-600 text-white border-primary-600'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
              <p className="text-xs text-slate-500 pt-1 tabular-nums">
                Estimated output: {bookletSheets} landscape A4 {bookletSheets === 1 ? 'sheet' : 'sheets'}.
              </p>
            </div>
          )}

          {(tool.engine === 'extract-pages' || tool.engine === 'remove-pages') && (
            <div className="space-y-3">
              <div>
                <label className={PDF_LABEL_CLASS}>Select by range</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={rangeText}
                    onChange={(e) => setRangeText(e.target.value)}
                    placeholder="1-3, 5"
                    className={PDF_INPUT_CLASS}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const picked = new Set(parsePageRange(rangeText, singlePdf.pageCount));
                      setPages((prev) => prev.map((p) => ({ ...p, selected: picked.has(p.pageNumber) })));
                    }}
                    className={`${COLOR_LOCK.surface.secondaryBtn} px-3 shrink-0`}
                  >
                    Apply
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button type="button" onClick={() => setPages((prev) => prev.map((p) => ({ ...p, selected: true })))} className={`${COLOR_LOCK.surface.secondaryBtn} py-2`}>Select All</button>
                <button type="button" onClick={() => setPages((prev) => prev.map((p) => ({ ...p, selected: false })))} className={`${COLOR_LOCK.surface.secondaryBtn} py-2`}>Clear</button>
                <button type="button" onClick={() => setPages((prev) => prev.map((p) => ({ ...p, selected: p.pageNumber % 2 === 1 })))} className={`${COLOR_LOCK.surface.secondaryBtn} py-2`}>Odd Pages</button>
                <button type="button" onClick={() => setPages((prev) => prev.map((p) => ({ ...p, selected: p.pageNumber % 2 === 0 })))} className={`${COLOR_LOCK.surface.secondaryBtn} py-2`}>Even Pages</button>
              </div>
              <p className="text-xs text-slate-500 tabular-nums">
                {selectedCount} marked · {outputCount} {outputCount === 1 ? 'page' : 'pages'} in exported PDF.
              </p>
            </div>
          )}

          {tool.engine === 'rotate' && (
            <div className="space-y-2">
              <p className={PDF_LABEL_CLASS}>Bulk rotation</p>
              <button type="button" onClick={() => setPages((prev) => prev.map((p) => ({ ...p, rotation: (p.rotation + 90) % 360 })))} className={`${COLOR_LOCK.surface.secondaryBtn} w-full py-2.5 inline-flex items-center justify-center gap-1.5`}><RotateCw className="h-3.5 w-3.5" /> Rotate All +90°</button>
              <button type="button" onClick={() => setPages((prev) => prev.map((p) => ({ ...p, rotation: (p.rotation + 270) % 360 })))} className={`${COLOR_LOCK.surface.secondaryBtn} w-full py-2.5 inline-flex items-center justify-center gap-1.5`}><RotateCcw className="h-3.5 w-3.5" /> Rotate All −90°</button>
              <button type="button" onClick={() => setPages((prev) => prev.map((p) => ({ ...p, rotation: (p.rotation + 180) % 360 })))} className={`${COLOR_LOCK.surface.secondaryBtn} w-full py-2.5`}>Flip All 180°</button>
              <button type="button" onClick={() => setPages((prev) => prev.map((p) => ({ ...p, rotation: 0 })))} className="w-full py-2 text-xs font-bold text-slate-500 hover:text-primary-600 cursor-pointer">Reset Rotations</button>
            </div>
          )}

          {(tool.engine === 'reorder-pages' || tool.engine === 'organizer') && (
            <div className="space-y-2">
              <p className={PDF_LABEL_CLASS}>Quick organize</p>
              <button type="button" onClick={() => setPages((prev) => [...prev].reverse())} className={`${COLOR_LOCK.surface.secondaryBtn} w-full py-2.5`}>Reverse Order</button>
              <button type="button" onClick={() => setPages((prev) => [...prev].sort((a, b) => a.pageNumber - b.pageNumber))} className={`${COLOR_LOCK.surface.secondaryBtn} w-full py-2.5`}>Reset Original Order</button>
              {tool.engine === 'organizer' && (
                <button type="button" onClick={() => setPages((prev) => prev.map((p) => ({ ...p, rotation: (p.rotation + 90) % 360 })))} className={`${COLOR_LOCK.surface.secondaryBtn} w-full py-2.5 inline-flex items-center justify-center gap-1.5`}><RotateCw className="h-3.5 w-3.5" /> Rotate All +90°</button>
              )}
            </div>
          )}
        </>
      }
    >
      {/* Split Results List */}
      {tool.engine === 'split' && splitOutputs.length > 0 && (
        <div className="space-y-3 mb-5 rounded-2xl border border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
              {splitOutputs.length} Split Files Ready
            </p>
            <button
              type="button"
              onClick={() => splitOutputs.forEach((o, i) => setTimeout(() => downloadBytes(o.bytes, o.name), i * 180))}
              className="text-xs font-bold text-primary-600 dark:text-primary-400 hover:underline cursor-pointer"
            >
              Download All
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {splitOutputs.map((out) => (
              <button
                key={out.name}
                type="button"
                onClick={() => downloadBytes(out.bytes, out.name)}
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:border-primary-500 text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-900 dark:text-white">{out.name}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">Pages: {out.pages} · {formatBytes(out.bytes.byteLength)}</p>
                </div>
                <Download className="h-4 w-4 text-primary-600 dark:text-primary-400 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Visual Page Grid (shared live dashboard view for all Organize tools) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {pages.map((p, idx) => {
          const isRemoved = tool.engine === 'remove-pages' && p.selected;
          const isPicked = tool.engine === 'extract-pages' && p.selected;
          const transformStyle: React.CSSProperties =
            tool.engine === 'flip'
              ? {
                  transform: `scale(${flipAxis === 'horizontal' || flipAxis === 'both' ? -1 : 1}, ${
                    flipAxis === 'vertical' || flipAxis === 'both' ? -1 : 1
                  })`,
                }
              : { transform: `rotate(${p.rotation}deg)` };

          const canDragPages = tool.engine === 'organizer' || tool.engine === 'reorder-pages';
          return (
            <div
              key={p.id}
              draggable={canDragPages}
              onDragStart={() => canDragPages && setDragIdx(idx)}
              onDragOver={(e) => {
                if (!canDragPages) return;
                e.preventDefault();
                if (dragOverIdx !== idx) setDragOverIdx(idx);
              }}
              onDragLeave={() => setDragOverIdx(null)}
              onDrop={(e) => {
                if (!canDragPages) return;
                e.preventDefault();
                if (dragIdx !== null && dragIdx !== idx) {
                  setPages((prev) => {
                    const next = [...prev];
                    const [item] = next.splice(dragIdx, 1);
                    next.splice(idx, 0, item);
                    return next;
                  });
                }
                setDragIdx(null);
                setDragOverIdx(null);
              }}
              onDragEnd={() => {
                setDragIdx(null);
                setDragOverIdx(null);
              }}
              className={`rounded-2xl border p-2.5 transition-colors shadow-sm ${canDragPages ? 'cursor-grab active:cursor-grabbing' : ''} ${
                dragOverIdx === idx && canDragPages
                  ? 'border-primary-500 ring-2 ring-primary-500/30 bg-primary-50 dark:bg-primary-950/60'
                  : isRemoved
                    ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/60 opacity-80'
                    : isPicked
                      ? 'border-primary-500 ring-1 ring-primary-500/40 bg-primary-50 dark:bg-primary-950/50'
                      : 'border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-900'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  if (tool.engine === 'extract-pages' || tool.engine === 'remove-pages') {
                    setPages((prev) => prev.map((it, i) => (i === idx ? { ...it, selected: !it.selected } : it)));
                  }
                }}
                className="relative w-full aspect-[3/4] rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center cursor-pointer"
              >
                {p.thumb ? (
                  <img
                    src={p.thumb}
                    alt={`Page ${p.pageNumber}`}
                    style={transformStyle}
                    className="max-h-full max-w-full object-contain transition-transform duration-200"
                  />
                ) : (
                  <span className="text-xs font-bold text-slate-400">Page {p.pageNumber}</span>
                )}
                {tool.engine === 'crop' && (cropMargins.top || cropMargins.right || cropMargins.bottom || cropMargins.left) > 0 && (
                  <div
                    aria-hidden="true"
                    style={{
                      top: `${Math.min(40, cropMargins.top / 8)}%`,
                      right: `${Math.min(40, cropMargins.right / 6)}%`,
                      bottom: `${Math.min(40, cropMargins.bottom / 8)}%`,
                      left: `${Math.min(40, cropMargins.left / 6)}%`,
                    }}
                    className="absolute border-2 border-dashed border-primary-500 bg-primary-500/5 pointer-events-none"
                  />
                )}
              </button>
              <div className="mt-2 flex items-center justify-between gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                <span>Page {p.pageNumber}{p.rotation ? ` · ${p.rotation}°` : ''}</span>
                {isRemoved && <span className="text-rose-600 font-bold">Removed</span>}
                {isPicked && <span className="text-primary-600 font-bold">Selected</span>}
              </div>

              {['organizer', 'rotate', 'reorder-pages'].includes(tool.engine) && (
                <div className="mt-2 flex flex-wrap items-center justify-center gap-1">
                  {(tool.engine === 'organizer' || tool.engine === 'rotate') && (
                    <button
                      type="button"
                      onClick={() => setPages((prev) => prev.map((it, i) => (i === idx ? { ...it, rotation: (it.rotation + 90) % 360 } : it)))}
                      aria-label="Rotate page"
                      className="inline-flex items-center justify-center min-h-[32px] min-w-[32px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-primary-500 cursor-pointer"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {(tool.engine === 'organizer' || tool.engine === 'reorder-pages') && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          if (idx === 0) return;
                          setPages((prev) => {
                            const n = [...prev];
                            [n[idx - 1], n[idx]] = [n[idx], n[idx - 1]];
                            return n;
                          });
                        }}
                        disabled={idx === 0}
                        aria-label="Move earlier"
                        className="inline-flex items-center justify-center min-h-[32px] min-w-[32px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5 -rotate-90" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (idx === pages.length - 1) return;
                          setPages((prev) => {
                            const n = [...prev];
                            [n[idx], n[idx + 1]] = [n[idx + 1], n[idx]];
                            return n;
                          });
                        }}
                        disabled={idx === pages.length - 1}
                        aria-label="Move later"
                        className="inline-flex items-center justify-center min-h-[32px] min-w-[32px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5 -rotate-90" />
                      </button>
                    </>
                  )}
                  {tool.engine === 'organizer' && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setPages((prev) => [
                            ...prev.slice(0, idx + 1),
                            { ...p, id: `dup-${Date.now()}-${Math.random()}` },
                            ...prev.slice(idx + 1),
                          ])
                        }
                        aria-label="Duplicate page"
                        className="inline-flex items-center justify-center min-h-[32px] min-w-[32px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-primary-500 cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPages((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Delete page"
                        className="inline-flex items-center justify-center min-h-[32px] min-w-[32px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-rose-500 hover:border-rose-500 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </PdfWorkspaceDashboard>
  );
}
