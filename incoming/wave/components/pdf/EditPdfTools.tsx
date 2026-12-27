import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Eraser, Plus, Redo2, Trash2, Undo2, ZoomIn, ZoomOut } from 'lucide-react';
import { degrees, PDFDocument, StandardFonts } from 'pdf-lib';
import type { PdfToolDefinition } from '../../config/pdfToolsRegistry';
import { COLOR_LOCK } from '../../config/designTokens';
import {
  addLinkAnnotationToPage,
  applyPdfBookmarks,
  bytesToDataUrl,
  dataUrlToBytes,
  downloadBytes,
  formatBytes,
  hexToPdfRgb,
  imageFileToPngOrJpeg,
  inspectPdfFile,
  openPdfJsDocument,
  readFileBytes,
  renderPdfPageToCanvas,
  safeBaseName,
  toWinAnsi,
  type LoadedPdfInfo,
} from '../../utils/pdfCore';
import { PDF_INPUT_CLASS, PDF_LABEL_CLASS, PdfDropzone, PdfStatusBanner } from './PdfDropzone';
import { PdfWorkspaceDashboard } from './PdfWorkspaceDashboard';
import { PdfPageBar } from './PdfStudioPrimitives';

interface Props {
  tool: PdfToolDefinition;
}

interface OverlayItem {
  id: string;
  page: number;
  kind: 'text' | 'rect' | 'highlight' | 'image';
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  text?: string;
  color?: string;
  fontSize?: number;
  opacity?: number;
  rotation?: number;
  imageDataUrl?: string;
  boxBorder?: boolean;
}

const SIG_INK_PALETTE = [
  { label: 'Black', hex: '#0f172a' },
  { label: 'Navy', hex: '#1e3a8a' },
  { label: 'Blue', hex: '#0284c7' },
  { label: 'Charcoal', hex: '#334155' },
  { label: 'Crimson', hex: '#b91c1c' },
  { label: 'Emerald', hex: '#047857' },
  { label: 'Violet', hex: '#6d28d9' },
  { label: 'Sepia', hex: '#78350f' },
];

const SIG_FONT_PRESETS = [
  { label: 'Classic Italic', family: 'Georgia, serif', italic: true },
  { label: 'Brush Script', family: '"Brush Script MT", "Segoe Script", cursive', italic: false },
  { label: 'Lucida Hand', family: '"Lucida Handwriting", "Apple Chancery", cursive', italic: false },
  { label: 'Snell Roundhand', family: '"Snell Roundhand", "Zapfino", cursive', italic: false },
  { label: 'Segoe Script', family: '"Segoe Script", "Comic Sans MS", cursive', italic: false },
  { label: 'Apple Chancery', family: '"Apple Chancery", "URW Chancery L", cursive', italic: false },
  { label: 'Segoe Print', family: '"Segoe Print", "Marker Felt", cursive', italic: false },
  { label: 'Editorial Serif', family: '"Palatino Linotype", Palatino, serif', italic: true },
  { label: 'Times Formal', family: '"Times New Roman", Times, serif', italic: true },
  { label: 'Garamond Callig', family: 'Garamond, "Book Antiqua", serif', italic: true },
  { label: 'Baskerville Ink', family: 'Baskerville, Georgia, serif', italic: true },
  { label: 'Book Antiqua', family: '"Book Antiqua", Palatino, serif', italic: true },
  { label: 'Cambria Script', family: 'Cambria, Georgia, serif', italic: true },
  { label: 'Comic Casual', family: '"Marker Felt", "Comic Sans MS", cursive', italic: false },
  { label: 'Bradley Hand', family: '"Bradley Hand", "Segoe Print", cursive', italic: false },
  { label: 'Clean Sans', family: 'system-ui, -apple-system, sans-serif', italic: false },
  { label: 'Mono Stamp', family: '"Courier New", Courier, monospace', italic: false },
];

const SIG_STYLE_PRESETS = [
  { label: 'Classic Ink', color: '#0f172a', fontIdx: 0, bold: false, italic: true, underline: false, boxBorder: false, angle: 0 },
  { label: 'Pen Blue', color: '#1e3a8a', fontIdx: 1, bold: false, italic: false, underline: false, boxBorder: false, angle: 0 },
  { label: 'Formal Slate', color: '#334155', fontIdx: 8, bold: false, italic: true, underline: true, boxBorder: false, angle: 0 },
  { label: 'Bold Marker', color: '#0f172a', fontIdx: 14, bold: true, italic: false, underline: false, boxBorder: false, angle: 0 },
  { label: 'Angled Stamp', color: '#b91c1c', fontIdx: 16, bold: true, italic: false, underline: false, boxBorder: true, angle: 6 },
];

export default function EditPdfTools({ tool }: Props) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [pdfInfo, setPdfInfo] = useState<LoadedPdfInfo | null>(null);
  const [activePage, setActivePage] = useState(1);
  const [pagePreview, setPagePreview] = useState('');

  // Stamp / Watermark / Page Numbers / Header-Footer / Bates / Background
  const [wmText, setWmText] = useState('CONFIDENTIAL');
  const [wmColor, setWmColor] = useState('#0284c7');
  const [wmOpacity, setWmOpacity] = useState(0.28);
  const [wmSize, setWmSize] = useState(52);
  const [wmAngle, setWmAngle] = useState(35);
  const [numPosition, setNumPosition] = useState<'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-right' | 'top-center'>('bottom-center');
  const [numFormat, setNumFormat] = useState<'page-of' | 'simple' | 'dash'>('page-of');
  const [startNum, setStartNum] = useState(1);
  const [headerLeft, setHeaderLeft] = useState('');
  const [headerCenter, setHeaderCenter] = useState('Document Title');
  const [headerRight, setHeaderRight] = useState('');
  const [footerLeft, setFooterLeft] = useState('QREndless Studio');
  const [footerCenter, setFooterCenter] = useState('');
  const [footerRight, setFooterRight] = useState('Page {n} of {total}');
  const [batesPrefix, setBatesPrefix] = useState('DOC-');
  const [batesSuffix, setBatesSuffix] = useState('');
  const [batesDigits, setBatesDigits] = useState(6);
  const [bgColor, setBgColor] = useState('#f0f9ff');
  const [bgOpacity, setBgOpacity] = useState(0.6);

  // Interactive visual overlays + Undo/Redo + Zoom
  const [overlays, setOverlays] = useState<OverlayItem[]>([]);
  const [overlayHistory, setOverlayHistory] = useState<OverlayItem[][]>([]);
  const [overlayRedo, setOverlayRedo] = useState<OverlayItem[][]>([]);
  const [canvasZoom, setCanvasZoom] = useState(1);
  const [editorMode, setEditorMode] = useState<'text' | 'rect' | 'highlight' | 'draw'>('text');
  const [newText, setNewText] = useState('Added text');
  const [newTextSize, setNewTextSize] = useState(16);
  const [newColor, setNewColor] = useState('#0f172a');
  const [drawWidth, setDrawWidth] = useState(4);
  const [pickedImageUrl, setPickedImageUrl] = useState<string>('');
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const [pageInkUrls, setPageInkUrls] = useState<Record<number, string>>({});
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const dragOverlayRef = useRef<{ id: string; startX: number; startY: number; origX: number; origY: number; moved: boolean } | null>(null);
  const justDraggedRef = useRef(false);
  const previewWrapRef = useRef<HTMLDivElement>(null);

  // Signature pad
  const sigCanvasRef = useRef<HTMLCanvasElement>(null);
  const sigDrawingRef = useRef(false);
  const [sigMode, setSigMode] = useState<'draw' | 'type' | 'upload'>('draw');
  const [sigTool, setSigTool] = useState<'signature' | 'initials' | 'date' | 'check' | 'cross'>('signature');
  const [sigThickness, setSigThickness] = useState(3);
  const [typedSig, setTypedSig] = useState('Alex Morgan');
  const [sigFontIdx, setSigFontIdx] = useState(0);
  const [sigBold, setSigBold] = useState(false);
  const [sigItalic, setSigItalic] = useState(true);
  const [sigUnderline, setSigUnderline] = useState(false);
  const [sigLetterSpacing, setSigLetterSpacing] = useState(0);
  const [sigBoxBorder, setSigBoxBorder] = useState(false);
  const [sigDefaultAngle, setSigDefaultAngle] = useState(0);
  const [sigInitials, setSigInitials] = useState('A.M.');
  const [sigDateText, setSigDateText] = useState(() => new Date().toLocaleDateString('en-US'));
  const [sigDataUrl, setSigDataUrl] = useState('');

  // Form Maker / Filler
  const [formFields, setFormFields] = useState<Array<{ name: string; kind: 'text' | 'checkbox'; value: string; checked: boolean }>>([]);
  const [flattenForm, setFlattenForm] = useState(false);
  const [newFieldName, setNewFieldName] = useState('full_name');
  const [newFieldKind, setNewFieldKind] = useState<'text' | 'checkbox'>('text');
  const [makerFields, setMakerFields] = useState<Array<{ name: string; kind: 'text' | 'checkbox'; page: number; xPct: number; yPct: number }>>([]);

  // Links / Bookmarks / Attachments
  const [linksList, setLinksList] = useState<Array<{ url: string; page: number; xPct: number; yPct: number; wPct: number; hPct: number }>>([
    { url: 'https://qrendless.pro', page: 1, xPct: 10, yPct: 10, wPct: 30, hPct: 6 },
  ]);
  const [bookmarksList, setBookmarksList] = useState<Array<{ title: string; pageNumber: number }>>([
    { title: 'Cover / Start', pageNumber: 1 },
  ]);
  const [attachFiles, setAttachFiles] = useState<File[]>([]);

  const clearFeedback = () => {
    setError(null);
    setSuccess(null);
  };

  useEffect(() => {
    let active = true;
    const render = async () => {
      if (!pdfInfo) return;
      try {
        const pdf = await openPdfJsDocument(pdfInfo.bytes);
        const safeP = Math.max(1, Math.min(pdf.numPages, activePage));
        const canvas = await renderPdfPageToCanvas(pdf, safeP, 1.35);
        if (active) setPagePreview(canvas.toDataURL('image/png'));
        await pdf.destroy();
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Preview failed.');
      }
    };
    render();
    return () => {
      active = false;
    };
  }, [pdfInfo, activePage]);

  useEffect(() => {
    if (tool.engine !== 'annotate' || editorMode !== 'draw' || !drawCanvasRef.current) return;
    const canvas = drawCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const saved = pageInkUrls[activePage];
    if (saved) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      img.src = saved;
    }
  }, [tool.engine, editorMode, activePage, pageInkUrls]);

  const commitOverlays = (updater: (prev: OverlayItem[]) => OverlayItem[]) => {
    setOverlays((prev) => {
      const next = updater(prev);
      setOverlayHistory((h) => [...h.slice(-24), prev]);
      setOverlayRedo([]);
      return next;
    });
  };

  const undoOverlays = () => {
    setOverlayHistory((h) => {
      if (!h.length) return h;
      const prev = h[h.length - 1];
      setOverlayRedo((r) => [overlays, ...r.slice(0, 24)]);
      setOverlays(prev);
      return h.slice(0, -1);
    });
  };

  const redoOverlays = () => {
    setOverlayRedo((r) => {
      if (!r.length) return r;
      const next = r[0];
      setOverlayHistory((h) => [...h.slice(-24), overlays]);
      setOverlays(next);
      return r.slice(1);
    });
  };

  const loadPdf = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    clearFeedback();
    setOverlays([]);
    setOverlayHistory([]);
    setOverlayRedo([]);
    setMakerFields([]);
    setPageInkUrls({});
    setSelectedOverlayId(null);
    setCanvasZoom(1);
    setBusy('Loading PDF dashboard...');
    try {
      const info = await inspectPdfFile(file);
      setPdfInfo(info);
      setActivePage(1);

      if (tool.engine === 'form-filler') {
        const doc = await PDFDocument.load(info.bytes, { ignoreEncryption: true });
        const form = doc.getForm();
        const detected = form.getFields().map((f) => {
          const isCheck = f.constructor.name.includes('CheckBox');
          let value = '';
          let checked = false;
          try {
            if (isCheck) checked = form.getCheckBox(f.getName()).isChecked();
            else value = form.getTextField(f.getName()).getText() ?? '';
          } catch {
            // unsupported widget type
          }
          return { name: f.getName(), kind: isCheck ? ('checkbox' as const) : ('text' as const), value, checked };
        });
        setFormFields(detected);
      }
      setSuccess(`Loaded ${file.name} (${info.pageCount} pages, ${formatBytes(info.bytes.byteLength)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to open PDF.');
    } finally {
      setBusy(null);
    }
  };

  if (!pdfInfo) {
    return (
      <div className="max-w-5xl mx-auto space-y-4">
        <PdfDropzone label={`Drop a PDF to open ${tool.label}`} onFiles={loadPdf} disabled={Boolean(busy)} />
        <PdfStatusBanner error={error} success={success} busyLabel={busy} />
      </div>
    );
  }

  const buildTypedSignature = (overrides?: {
    color?: string;
    fontIdx?: number;
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    boxBorder?: boolean;
    angle?: number;
  }) => {
    const fIdx = overrides?.fontIdx ?? sigFontIdx;
    const preset = SIG_FONT_PRESETS[fIdx] ?? SIG_FONT_PRESETS[0];
    const col = overrides?.color ?? newColor;
    const useBold = overrides?.bold ?? sigBold;
    const useItalic = overrides?.italic ?? sigItalic;
    const useUnderline = overrides?.underline ?? sigUnderline;
    const useBox = overrides?.boxBorder ?? sigBoxBorder;
    const c = document.createElement('canvas');
    c.width = 560;
    c.height = 160;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    if (useBox) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(6, 6, c.width - 12, c.height - 12);
      ctx.strokeStyle = col;
      ctx.lineWidth = 4;
      ctx.strokeRect(6, 6, c.width - 12, c.height - 12);
    }
    ctx.fillStyle = col;
    ctx.font = `${useItalic ? 'italic ' : ''}${useBold ? 'bold ' : ''}54px ${preset.family}`;
    ctx.textBaseline = 'middle';
    const text = typedSig || 'Signature';
    let x = 28;
    for (const ch of text) {
      ctx.fillText(ch, x, 78);
      x += ctx.measureText(ch).width + sigLetterSpacing;
    }
    if (useUnderline) {
      ctx.fillRect(28, 118, Math.max(40, x - 28), 3);
    }
    setSigDataUrl(c.toDataURL('image/png'));
    setSigTool('signature');
    if (typeof overrides?.angle === 'number') setSigDefaultAngle(overrides.angle);
    setSuccess('Typed signature ready. Click on the page preview or use the 3×3 grid to place it.');
  };

  const renderGlyphStampDataUrl = (glyph: string, fontSize = 84) => {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 140;
    const ctx = c.getContext('2d');
    if (!ctx) return '';
    ctx.fillStyle = newColor;
    ctx.font = `bold ${fontSize}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, c.width / 2, c.height / 2);
    return c.toDataURL('image/png');
  };

  const commitDrawnSignature = () => {
    if (!sigCanvasRef.current) return;
    setSigDataUrl(sigCanvasRef.current.toDataURL('image/png'));
    setSigTool('signature');
    setSuccess('Signature captured. Click on the page preview or use the 3×3 grid to place it.');
  };

  const placeSignItemAt = (xPct: number, yPct: number) => {
    if (sigTool === 'signature') {
      if (!sigDataUrl) {
        setError('Create or capture your signature in the settings panel first.');
        return;
      }
      const id = `sig-${Date.now()}`;
      commitOverlays((prev) => [
        ...prev,
        {
          id,
          page: activePage,
          kind: 'image',
          xPct,
          yPct,
          wPct: 26,
          hPct: 10,
          opacity: 1,
          rotation: sigDefaultAngle,
          imageDataUrl: sigDataUrl,
          boxBorder: sigBoxBorder,
        },
      ]);
      setSelectedOverlayId(id);
      return;
    }
    if (sigTool === 'initials') {
      const id = `ini-${Date.now()}`;
      commitOverlays((prev) => [
        ...prev,
        { id, page: activePage, kind: 'text', xPct, yPct, wPct: 14, hPct: 5, text: sigInitials || 'A.M.', color: newColor, fontSize: 18, opacity: 1, rotation: 0 },
      ]);
      setSelectedOverlayId(id);
      return;
    }
    if (sigTool === 'date') {
      const id = `date-${Date.now()}`;
      commitOverlays((prev) => [
        ...prev,
        { id, page: activePage, kind: 'text', xPct, yPct, wPct: 18, hPct: 4, text: sigDateText || new Date().toLocaleDateString('en-US'), color: newColor, fontSize: 13, opacity: 1, rotation: 0 },
      ]);
      setSelectedOverlayId(id);
      return;
    }
    const stampUrl = renderGlyphStampDataUrl(sigTool === 'check' ? '✓' : '✕', 92);
    const id = `mark-${Date.now()}`;
    commitOverlays((prev) => [
      ...prev,
      { id, page: activePage, kind: 'image', xPct, yPct, wPct: 6, hPct: 6, opacity: 1, rotation: 0, imageDataUrl: stampUrl },
    ]);
    setSelectedOverlayId(id);
  };

  const isInteractiveCanvas = ['edit-studio', 'add-text', 'add-image', 'annotate', 'sign', 'form-maker'].includes(tool.engine);

  const handlePageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (justDraggedRef.current) {
      justDraggedRef.current = false;
      return;
    }
    if (!isInteractiveCanvas) return;
    if (tool.engine === 'annotate' && editorMode === 'draw') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;

    if (tool.engine === 'form-maker') {
      if (!newFieldName.trim()) { setError('Enter a field name first.'); return; }
      setMakerFields((prev) => [
        ...prev,
        { name: `${newFieldName.trim().replace(/\s+/g, '_')}_${prev.length + 1}`, kind: newFieldKind, page: activePage, xPct, yPct },
      ]);
      return;
    }

    if (tool.engine === 'add-image') {
      if (!pickedImageUrl) { setError('Upload an image or logo in the settings panel first.'); return; }
      const id = `img-${Date.now()}`;
      setOverlays((prev) => [
        ...prev,
        { id, page: activePage, kind: 'image', xPct, yPct, wPct: 24, hPct: 14, opacity: 1, rotation: 0, imageDataUrl: pickedImageUrl },
      ]);
      setSelectedOverlayId(id);
      return;
    }

    if (tool.engine === 'sign') {
      placeSignItemAt(xPct, yPct);
      return;
    }

    const kind =
      tool.engine === 'add-text' ? 'text' : editorMode === 'rect' ? 'rect' : editorMode === 'highlight' ? 'highlight' : 'text';
    const id = `ov-${Date.now()}`;
    setOverlays((prev) => [
      ...prev,
      {
        id,
        page: activePage,
        kind,
        xPct,
        yPct,
        wPct: kind === 'text' ? 28 : 22,
        hPct: kind === 'highlight' ? 4 : 10,
        text: newText,
        color: kind === 'highlight' ? '#facc15' : newColor,
        fontSize: newTextSize,
        opacity: kind === 'highlight' ? 0.4 : 1,
        rotation: 0,
      },
    ]);
    setSelectedOverlayId(id);
  };

  const exportEditedPdf = async () => {
    clearFeedback();
    setBusy('Saving updated PDF...');
    try {
      const doc = await PDFDocument.load(pdfInfo.bytes, { ignoreEncryption: true });
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const regularFont = await doc.embedFont(StandardFonts.Helvetica);
      const pdfPages = doc.getPages();

      if (tool.engine === 'watermark') {
        const col = hexToPdfRgb(wmColor);
        pdfPages.forEach((p) => {
          const { width, height } = p.getSize();
          const txt = toWinAnsi(wmText.trim() || 'WATERMARK');
          const tw = font.widthOfTextAtSize(txt, wmSize);
          p.drawText(txt, {
            x: (width - tw * Math.cos((wmAngle * Math.PI) / 180)) / 2,
            y: height / 2 - wmSize / 3,
            size: wmSize,
            font,
            color: col,
            opacity: wmOpacity,
            rotate: degrees(wmAngle),
          });
        });
      } else if (tool.engine === 'page-numbers') {
        pdfPages.forEach((p, idx) => {
          const { width, height } = p.getSize();
          const num = startNum + idx;
          const total = startNum + pdfPages.length - 1;
          const label = toWinAnsi(
            numFormat === 'page-of' ? `Page ${num} of ${total}` : numFormat === 'dash' ? `- ${num} -` : `${num}`
          );
          const tw = regularFont.widthOfTextAtSize(label, 10);
          const x = numPosition.includes('left') ? 32 : numPosition.includes('right') ? width - tw - 32 : (width - tw) / 2;
          const y = numPosition.startsWith('top') ? height - 28 : 22;
          p.drawText(label, { x, y, size: 10, font: regularFont, color: hexToPdfRgb('#334155') });
        });
      } else if (tool.engine === 'header-footer') {
        pdfPages.forEach((p, idx) => {
          const { width, height } = p.getSize();
          const sub = (s: string) => toWinAnsi(s.replace(/\{n\}/g, String(idx + 1)).replace(/\{total\}/g, String(pdfPages.length)));
          const col = hexToPdfRgb('#334155');
          const sz = 9;
          if (headerLeft.trim()) p.drawText(sub(headerLeft), { x: 28, y: height - 24, size: sz, font: regularFont, color: col });
          if (headerCenter.trim()) {
            const t = sub(headerCenter);
            p.drawText(t, { x: (width - regularFont.widthOfTextAtSize(t, sz)) / 2, y: height - 24, size: sz, font: regularFont, color: col });
          }
          if (headerRight.trim()) {
            const t = sub(headerRight);
            p.drawText(t, { x: width - regularFont.widthOfTextAtSize(t, sz) - 28, y: height - 24, size: sz, font: regularFont, color: col });
          }
          if (footerLeft.trim()) p.drawText(sub(footerLeft), { x: 28, y: 18, size: sz, font: regularFont, color: col });
          if (footerCenter.trim()) {
            const t = sub(footerCenter);
            p.drawText(t, { x: (width - regularFont.widthOfTextAtSize(t, sz)) / 2, y: 18, size: sz, font: regularFont, color: col });
          }
          if (footerRight.trim()) {
            const t = sub(footerRight);
            p.drawText(t, { x: width - regularFont.widthOfTextAtSize(t, sz) - 28, y: 18, size: sz, font: regularFont, color: col });
          }
        });
      } else if (tool.engine === 'bates-numbering') {
        pdfPages.forEach((p, idx) => {
          const { width } = p.getSize();
          const stamp = toWinAnsi(`${batesPrefix}${String(startNum + idx).padStart(Math.max(1, batesDigits), '0')}${batesSuffix}`);
          const tw = font.widthOfTextAtSize(stamp, 10);
          p.drawText(stamp, { x: width - tw - 28, y: 18, size: 10, font, color: hexToPdfRgb('#0f172a') });
        });
      } else if (tool.engine === 'background') {
        const out = await PDFDocument.create();
        const col = hexToPdfRgb(bgColor);
        const embedded = await out.embedPdf(doc, doc.getPageIndices());
        for (const ep of embedded) {
          const p = out.addPage([ep.width, ep.height]);
          p.drawRectangle({ x: 0, y: 0, width: ep.width, height: ep.height, color: col, opacity: bgOpacity });
          p.drawPage(ep, { x: 0, y: 0, width: ep.width, height: ep.height });
        }
        const bytes = await out.save();
        downloadBytes(bytes, `${safeBaseName(pdfInfo.file.name)}-background.pdf`);
        setSuccess(`Applied background tint (${formatBytes(bytes.byteLength)}).`);
        setBusy(null);
        return;
      } else if (tool.engine === 'form-maker') {
        const form = doc.getForm();
        makerFields.forEach((mf) => {
          const page = pdfPages[mf.page - 1];
          if (!page) return;
          const { width, height } = page.getSize();
          const x = (mf.xPct / 100) * width;
          const y = height - (mf.yPct / 100) * height;
          if (mf.kind === 'checkbox') {
            form.createCheckBox(mf.name).addToPage(page, { x, y: Math.max(8, y - 16), width: 16, height: 16 });
          } else {
            form.createTextField(mf.name).addToPage(page, { x, y: Math.max(8, y - 22), width: 150, height: 22 });
          }
        });
      } else if (tool.engine === 'form-filler') {
        const form = doc.getForm();
        formFields.forEach((ff) => {
          try {
            if (ff.kind === 'checkbox') {
              const cb = form.getCheckBox(ff.name);
              if (ff.checked) cb.check(); else cb.uncheck();
            } else {
              form.getTextField(ff.name).setText(ff.value);
            }
          } catch {
            // skip unsupported field
          }
        });
        if (flattenForm) form.flatten();
      } else if (tool.engine === 'links') {
        linksList.forEach((lnk) => {
          const page = pdfPages[Math.max(0, Math.min(pdfPages.length - 1, lnk.page - 1))];
          const { width, height } = page.getSize();
          const x = (lnk.xPct / 100) * width;
          const yTop = height - (lnk.yPct / 100) * height;
          addLinkAnnotationToPage(doc, lnk.page - 1, lnk.url, [x, yTop - (lnk.hPct / 100) * height, x + (lnk.wPct / 100) * width, yTop]);
        });
      } else if (tool.engine === 'bookmarks') {
        applyPdfBookmarks(doc, bookmarksList);
      } else if (tool.engine === 'attachments') {
        for (const f of attachFiles) {
          await doc.attach(await readFileBytes(f), f.name, { mimeType: f.type || 'application/octet-stream' });
        }
      } else {
        for (const ov of overlays) {
          const page = pdfPages[ov.page - 1];
          if (!page) continue;
          const { width, height } = page.getSize();
          const x = (ov.xPct / 100) * width;
          const yTop = height - (ov.yPct / 100) * height;
          if (ov.kind === 'text' && ov.text) {
            page.drawText(toWinAnsi(ov.text), {
              x,
              y: yTop - (ov.fontSize ?? 14),
              size: ov.fontSize ?? 14,
              font: regularFont,
              color: hexToPdfRgb(ov.color ?? '#0f172a'),
              opacity: ov.opacity ?? 1,
              rotate: ov.rotation ? degrees(ov.rotation) : undefined,
            });
          } else if (ov.kind === 'rect' || ov.kind === 'highlight') {
            page.drawRectangle({
              x, y: yTop - (ov.hPct / 100) * height, width: (ov.wPct / 100) * width, height: (ov.hPct / 100) * height,
              color: hexToPdfRgb(ov.color ?? '#facc15'), opacity: ov.opacity ?? (ov.kind === 'highlight' ? 0.38 : 1),
            });
          } else if (ov.kind === 'image' && ov.imageDataUrl) {
            const imgBytes = await dataUrlToBytes(ov.imageDataUrl);
            const img = ov.imageDataUrl.startsWith('data:image/png') ? await doc.embedPng(imgBytes) : await doc.embedJpg(imgBytes);
            const dw = (ov.wPct / 100) * width;
            const dh = (dw * img.height) / img.width;
            page.drawImage(img, {
              x,
              y: Math.max(4, yTop - dh),
              width: dw,
              height: dh,
              opacity: ov.opacity ?? 1,
              rotate: ov.rotation ? degrees(ov.rotation) : undefined,
            });
          }
        }
        if (tool.engine === 'annotate') {
          for (const [pgKey, inkUrl] of Object.entries(pageInkUrls)) {
            const pgNum = Number(pgKey);
            const target = pdfPages[pgNum - 1];
            if (!target || !inkUrl) continue;
            const inkImg = await doc.embedPng(await dataUrlToBytes(inkUrl));
            const sz = target.getSize();
            target.drawImage(inkImg, { x: 0, y: 0, width: sz.width, height: sz.height });
          }
        }
      }

      const outBytes = await doc.save();
      downloadBytes(outBytes, `${safeBaseName(pdfInfo.file.name)}-${tool.engine}.pdf`);
      setSuccess(`Saved updated PDF (${formatBytes(outBytes.byteLength)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed.');
    } finally {
      setBusy(null);
    }
  };

  const formattedPageNum =
    numFormat === 'page-of'
      ? `Page ${startNum + activePage - 1} of ${startNum + pdfInfo.pageCount - 1}`
      : numFormat === 'dash'
        ? `— ${startNum + activePage - 1} —`
        : String(startNum + activePage - 1);

  const batesPreview = `${batesPrefix}${String(startNum + activePage - 1).padStart(Math.max(1, batesDigits), '0')}${batesSuffix}`;
  const subToken = (s: string) => s.replace(/\{n\}/g, String(activePage)).replace(/\{total\}/g, String(pdfInfo.pageCount));

  return (
    <PdfWorkspaceDashboard
      tool={tool}
      fileName={pdfInfo.file.name}
      pageCount={pdfInfo.pageCount}
      fileSizeBytes={pdfInfo.bytes.byteLength}
      documentTitle={pdfInfo.title}
      extraMeta={
        overlays.length
          ? [{ label: 'Placed', value: `${overlays.length}` }]
          : makerFields.length
            ? [{ label: 'Fields', value: `${makerFields.length}` }]
            : undefined
      }
      onClose={() => {
        setPdfInfo(null);
        setOverlays([]);
        setMakerFields([]);
        setPageInkUrls({});
        setSelectedOverlayId(null);
        clearFeedback();
      }}
      statusBanner={<PdfStatusBanner error={error} success={success} busyLabel={busy} />}
      toolbar={
        <PdfPageBar
          page={activePage}
          totalPages={pdfInfo.pageCount}
          onPageChange={setActivePage}
          actions={
            isInteractiveCanvas ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={undoOverlays}
                  disabled={overlayHistory.length === 0}
                  aria-label="Undo"
                  className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-primary-500 disabled:opacity-35 transition-colors cursor-pointer"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={redoOverlays}
                  disabled={overlayRedo.length === 0}
                  aria-label="Redo"
                  className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-primary-500 disabled:opacity-35 transition-colors cursor-pointer"
                >
                  <Redo2 className="h-3.5 w-3.5" />
                </button>
                <span className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setCanvasZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
                  disabled={canvasZoom <= 0.75}
                  aria-label="Zoom out"
                  className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-primary-500 disabled:opacity-35 transition-colors cursor-pointer"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="text-[11px] font-bold tabular-nums min-w-[38px] text-center text-slate-700 dark:text-slate-200">
                  {Math.round(canvasZoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setCanvasZoom((z) => Math.min(1.75, Number((z + 0.25).toFixed(2))))}
                  disabled={canvasZoom >= 1.75}
                  aria-label="Zoom in"
                  className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-primary-500 disabled:opacity-35 transition-colors cursor-pointer"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : undefined
          }
        />
      }
      primaryAction={
        <button type="button" onClick={exportEditedPdf} disabled={Boolean(busy)} className={`${COLOR_LOCK.surface.primaryBtn} px-4 py-2 inline-flex items-center gap-1.5 whitespace-nowrap`}>
          <Download className="h-3.5 w-3.5" /> {tool.engine === 'sign' ? 'Apply Signature & Download' : 'Save PDF'}
        </button>
      }
      sidebarControls={
        <div className="space-y-4">
          {tool.engine === 'watermark' && (
            <div className="space-y-3">
              <div><label className={PDF_LABEL_CLASS}>Watermark text</label><input type="text" value={wmText} onChange={(e) => setWmText(e.target.value)} className={PDF_INPUT_CLASS} /></div>
              <div><label className={PDF_LABEL_CLASS}>Color</label><input type="color" value={wmColor} onChange={(e) => setWmColor(e.target.value)} className={`${PDF_INPUT_CLASS} h-10 p-1`} /></div>
              <div><label className={PDF_LABEL_CLASS}>Size ({wmSize}pt)</label><input type="range" min={18} max={100} value={wmSize} onChange={(e) => setWmSize(Number(e.target.value))} className="w-full" /></div>
              <div><label className={PDF_LABEL_CLASS}>Opacity ({Math.round(wmOpacity * 100)}%)</label><input type="range" min={0.08} max={0.85} step={0.02} value={wmOpacity} onChange={(e) => setWmOpacity(Number(e.target.value))} className="w-full" /></div>
              <div><label className={PDF_LABEL_CLASS}>Rotation ({wmAngle}°)</label><input type="range" min={-60} max={60} value={wmAngle} onChange={(e) => setWmAngle(Number(e.target.value))} className="w-full" /></div>
            </div>
          )}

          {tool.engine === 'page-numbers' && (
            <div className="space-y-3">
              <div>
                <label className={PDF_LABEL_CLASS}>Position</label>
                <select value={numPosition} onChange={(e) => setNumPosition(e.target.value as typeof numPosition)} className={PDF_INPUT_CLASS}>
                  <option value="bottom-center">Bottom Center</option>
                  <option value="bottom-right">Bottom Right</option>
                  <option value="bottom-left">Bottom Left</option>
                  <option value="top-center">Top Center</option>
                  <option value="top-right">Top Right</option>
                </select>
              </div>
              <div>
                <label className={PDF_LABEL_CLASS}>Format</label>
                <select value={numFormat} onChange={(e) => setNumFormat(e.target.value as typeof numFormat)} className={PDF_INPUT_CLASS}>
                  <option value="page-of">Page 1 of N</option>
                  <option value="simple">1, 2, 3...</option>
                  <option value="dash">— 1 —</option>
                </select>
              </div>
              <div><label className={PDF_LABEL_CLASS}>Start number</label><input type="number" min={1} value={startNum} onChange={(e) => setStartNum(Math.max(1, Number(e.target.value) || 1))} className={PDF_INPUT_CLASS} /></div>
            </div>
          )}

          {tool.engine === 'header-footer' && (
            <div className="space-y-2.5">
              <div><label className={PDF_LABEL_CLASS}>Header left / center / right</label>
                <div className="space-y-1.5">
                  <input type="text" placeholder="Left" value={headerLeft} onChange={(e) => setHeaderLeft(e.target.value)} className={PDF_INPUT_CLASS} />
                  <input type="text" placeholder="Center" value={headerCenter} onChange={(e) => setHeaderCenter(e.target.value)} className={PDF_INPUT_CLASS} />
                  <input type="text" placeholder="Right" value={headerRight} onChange={(e) => setHeaderRight(e.target.value)} className={PDF_INPUT_CLASS} />
                </div>
              </div>
              <div><label className={PDF_LABEL_CLASS}>Footer left / center / right</label>
                <div className="space-y-1.5">
                  <input type="text" placeholder="Left" value={footerLeft} onChange={(e) => setFooterLeft(e.target.value)} className={PDF_INPUT_CLASS} />
                  <input type="text" placeholder="Center" value={footerCenter} onChange={(e) => setFooterCenter(e.target.value)} className={PDF_INPUT_CLASS} />
                  <input type="text" placeholder="Right" value={footerRight} onChange={(e) => setFooterRight(e.target.value)} className={PDF_INPUT_CLASS} />
                </div>
              </div>
              <p className="text-[11px] text-slate-500">Use <code>{'{n}'}</code> and <code>{'{total}'}</code> for dynamic page numbers.</p>
            </div>
          )}

          {tool.engine === 'bates-numbering' && (
            <div className="space-y-3">
              <div><label className={PDF_LABEL_CLASS}>Prefix</label><input type="text" value={batesPrefix} onChange={(e) => setBatesPrefix(e.target.value)} className={PDF_INPUT_CLASS} /></div>
              <div className="grid grid-cols-2 gap-2">
                <div><label className={PDF_LABEL_CLASS}>Start #</label><input type="number" min={1} value={startNum} onChange={(e) => setStartNum(Math.max(1, Number(e.target.value) || 1))} className={PDF_INPUT_CLASS} /></div>
                <div><label className={PDF_LABEL_CLASS}>Digits</label><input type="number" min={1} max={10} value={batesDigits} onChange={(e) => setBatesDigits(Math.max(1, Number(e.target.value) || 6))} className={PDF_INPUT_CLASS} /></div>
              </div>
              <div><label className={PDF_LABEL_CLASS}>Suffix</label><input type="text" value={batesSuffix} onChange={(e) => setBatesSuffix(e.target.value)} className={PDF_INPUT_CLASS} /></div>
              <p className="text-xs font-mono font-bold text-primary-600 tabular-nums">Preview: {batesPreview}</p>
            </div>
          )}

          {tool.engine === 'background' && (
            <div className="space-y-3">
              <div><label className={PDF_LABEL_CLASS}>Backdrop color</label><input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className={`${PDF_INPUT_CLASS} h-10 p-1`} /></div>
              <div><label className={PDF_LABEL_CLASS}>Opacity ({Math.round(bgOpacity * 100)}%)</label><input type="range" min={0.1} max={1} step={0.05} value={bgOpacity} onChange={(e) => setBgOpacity(Number(e.target.value))} className="w-full" /></div>
            </div>
          )}

          {tool.engine === 'sign' && (
            <div className="space-y-3">
              {/* Placeable item selector */}
              <div>
                <p className={PDF_LABEL_CLASS}>Item to place</p>
                <div className="grid grid-cols-5 gap-1">
                  {([
                    { id: 'signature', label: 'Sign' },
                    { id: 'initials', label: 'Init' },
                    { id: 'date', label: 'Date' },
                    { id: 'check', label: '✓' },
                    { id: 'cross', label: '✕' },
                  ] as const).map((it) => (
                    <button
                      key={it.id}
                      type="button"
                      onClick={() => setSigTool(it.id)}
                      className={`min-h-[36px] py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        sigTool === it.id
                          ? 'bg-primary-600 text-white border-primary-600'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {it.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 8-Color Ink Palette */}
              <div>
                <p className={PDF_LABEL_CLASS}>Ink color</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {SIG_INK_PALETTE.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.label}
                      aria-label={`Ink color ${c.label}`}
                      onClick={() => setNewColor(c.hex)}
                      style={{ backgroundColor: c.hex }}
                      className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                        newColor === c.hex ? 'ring-2 ring-offset-2 ring-primary-500 scale-110' : 'opacity-85 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {sigTool === 'initials' && (
                <div>
                  <label className={PDF_LABEL_CLASS}>Initials text</label>
                  <input type="text" value={sigInitials} onChange={(e) => setSigInitials(e.target.value)} className={PDF_INPUT_CLASS} placeholder="A.M." />
                </div>
              )}

              {sigTool === 'date' && (
                <div>
                  <label className={PDF_LABEL_CLASS}>Date text</label>
                  <input type="text" value={sigDateText} onChange={(e) => setSigDateText(e.target.value)} className={PDF_INPUT_CLASS} />
                </div>
              )}

              {sigTool === 'signature' && (
                <>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['draw', 'type', 'upload'] as const).map((m) => (
                      <button key={m} type="button" onClick={() => setSigMode(m)} className={`py-2 rounded-xl text-[11px] font-bold capitalize border cursor-pointer ${sigMode === m ? 'bg-primary-600 text-white border-primary-600' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>
                        {m}
                      </button>
                    ))}
                  </div>
                  {sigMode === 'draw' && (
                    <div className="space-y-2">
                      <div>
                        <label className={PDF_LABEL_CLASS}>Pen ({sigThickness}px)</label>
                        <input type="range" min={1} max={8} value={sigThickness} onChange={(e) => setSigThickness(Number(e.target.value))} className="w-full" />
                      </div>
                      <canvas
                        ref={sigCanvasRef}
                        width={360}
                        height={120}
                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white touch-none cursor-crosshair"
                        onPointerDown={(e) => {
                          const ctx = e.currentTarget.getContext('2d');
                          if (!ctx) return;
                          const rect = e.currentTarget.getBoundingClientRect();
                          ctx.strokeStyle = newColor;
                          ctx.lineWidth = sigThickness;
                          ctx.lineCap = 'round';
                          ctx.beginPath();
                          ctx.moveTo(((e.clientX - rect.left) / rect.width) * e.currentTarget.width, ((e.clientY - rect.top) / rect.height) * e.currentTarget.height);
                          sigDrawingRef.current = true;
                        }}
                        onPointerMove={(e) => {
                          if (!sigDrawingRef.current) return;
                          const ctx = e.currentTarget.getContext('2d');
                          if (!ctx) return;
                          const rect = e.currentTarget.getBoundingClientRect();
                          ctx.lineTo(((e.clientX - rect.left) / rect.width) * e.currentTarget.width, ((e.clientY - rect.top) / rect.height) * e.currentTarget.height);
                          ctx.stroke();
                        }}
                        onPointerUp={() => { sigDrawingRef.current = false; }}
                      />
                      <div className="flex gap-2">
                        <button type="button" onClick={commitDrawnSignature} className={`${COLOR_LOCK.surface.primaryBtn} flex-1 py-2`}>Use Signature</button>
                        <button type="button" onClick={() => sigCanvasRef.current?.getContext('2d')?.clearRect(0, 0, 360, 120)} className={`${COLOR_LOCK.surface.secondaryBtn} px-3 py-2`} aria-label="Clear pad"><Eraser className="h-3.5 w-3.5" /></button>
                      </div>
                    </div>
                  )}
                  {sigMode === 'type' && (
                    <div className="space-y-2">
                      <input type="text" value={typedSig} onChange={(e) => setTypedSig(e.target.value)} className={PDF_INPUT_CLASS} placeholder="Full name" />
                      <div className="flex flex-wrap gap-1">
                        {SIG_STYLE_PRESETS.map((sp) => (
                          <button
                            key={sp.label}
                            type="button"
                            onClick={() => {
                              setNewColor(sp.color);
                              setSigFontIdx(sp.fontIdx);
                              setSigBold(sp.bold);
                              setSigItalic(sp.italic);
                              setSigUnderline(sp.underline);
                              setSigBoxBorder(sp.boxBorder);
                              setSigDefaultAngle(sp.angle);
                              buildTypedSignature({
                                color: sp.color,
                                fontIdx: sp.fontIdx,
                                bold: sp.bold,
                                italic: sp.italic,
                                underline: sp.underline,
                                boxBorder: sp.boxBorder,
                                angle: sp.angle,
                              });
                            }}
                            className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10px] font-bold hover:border-primary-500 cursor-pointer"
                          >
                            {sp.label}
                          </button>
                        ))}
                      </div>
                      <select
                        value={sigFontIdx}
                        onChange={(e) => {
                          const idx = Number(e.target.value);
                          setSigFontIdx(idx);
                          setSigItalic(SIG_FONT_PRESETS[idx]?.italic ?? false);
                        }}
                        className={PDF_INPUT_CLASS}
                      >
                        {SIG_FONT_PRESETS.map((f, i) => (
                          <option key={f.label} value={i}>{f.label}</option>
                        ))}
                      </select>
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        <button type="button" onClick={() => setSigBold((v) => !v)} className={`px-2.5 py-1.5 rounded-lg border cursor-pointer ${sigBold ? 'bg-primary-600 text-white border-primary-600' : 'border-slate-200 dark:border-slate-700'}`}>B</button>
                        <button type="button" onClick={() => setSigItalic((v) => !v)} className={`px-2.5 py-1.5 rounded-lg border italic cursor-pointer ${sigItalic ? 'bg-primary-600 text-white border-primary-600' : 'border-slate-200 dark:border-slate-700'}`}>I</button>
                        <button type="button" onClick={() => setSigUnderline((v) => !v)} className={`px-2.5 py-1.5 rounded-lg border underline cursor-pointer ${sigUnderline ? 'bg-primary-600 text-white border-primary-600' : 'border-slate-200 dark:border-slate-700'}`}>U</button>
                        <div className="flex-1 pl-1">
                          <input type="range" min={-2} max={8} step={0.5} value={sigLetterSpacing} onChange={(e) => setSigLetterSpacing(Number(e.target.value))} aria-label="Letter spacing" className="w-full" />
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white px-3 py-2 text-center overflow-hidden">
                        <span
                          style={{
                            color: newColor,
                            fontFamily: SIG_FONT_PRESETS[sigFontIdx]?.family,
                            fontWeight: sigBold ? 700 : 400,
                            fontStyle: sigItalic ? 'italic' : 'normal',
                            textDecoration: sigUnderline ? 'underline' : 'none',
                            letterSpacing: `${sigLetterSpacing}px`,
                          }}
                          className="text-xl leading-none"
                        >
                          {typedSig || 'Signature'}
                        </span>
                      </div>
                      <label className="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                        <input type="checkbox" checked={sigBoxBorder} onChange={(e) => setSigBoxBorder(e.target.checked)} />
                        Background box &amp; border
                      </label>
                      <button type="button" onClick={() => buildTypedSignature()} className={`${COLOR_LOCK.surface.primaryBtn} w-full py-2.5`}>Generate Signature</button>
                    </div>
                  )}
                  {sigMode === 'upload' && (
                    <label className={`${COLOR_LOCK.surface.secondaryBtn} w-full py-2.5 px-3 inline-flex items-center justify-center cursor-pointer`}>
                      Choose Signature Image
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          try {
                            const res = await imageFileToPngOrJpeg(f);
                            setSigDataUrl(bytesToDataUrl(res.bytes, res.kind === 'png' ? 'image/png' : 'image/jpeg'));
                            setSuccess('Signature ready. Click on the page preview or use the 3×3 grid to place it.');
                          } catch (err) {
                            setError(err instanceof Error ? err.message : 'Failed to load signature image.');
                          }
                        }}
                      />
                    </label>
                  )}
                  {sigDataUrl && <img src={sigDataUrl} alt="Active signature" className="h-12 w-full object-contain rounded-lg border border-slate-200 bg-white p-1" />}
                </>
              )}

              {/* 3x3 Quick Position Grid */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                <p className={PDF_LABEL_CLASS}>Quick snap position (3×3 grid)</p>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { l: 'TL', x: 10, y: 10 }, { l: 'TC', x: 38, y: 10 }, { l: 'TR', x: 66, y: 10 },
                    { l: 'ML', x: 10, y: 46 }, { l: 'C', x: 38, y: 46 }, { l: 'MR', x: 66, y: 46 },
                    { l: 'BL', x: 10, y: 80 }, { l: 'BC', x: 38, y: 80 }, { l: 'BR', x: 66, y: 80 },
                  ].map((pos) => (
                    <button
                      key={pos.l}
                      type="button"
                      onClick={() => placeSignItemAt(pos.x, pos.y)}
                      className="py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10px] font-bold hover:border-primary-500 hover:text-primary-600 cursor-pointer"
                    >
                      {pos.l}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed pt-1 border-t border-slate-200 dark:border-slate-800">
                Visible flattened signature (not a certificate-based digital signature). Need fillable fields? Use{' '}
                <Link to="/pdf-form-filler/" className="text-primary-600 font-bold hover:underline">Form Filler</Link>. Lock afterwards with{' '}
                <Link to="/pdf-protect/" className="text-primary-600 font-bold hover:underline">PDF Protect</Link>.
              </p>
            </div>
          )}

          {tool.engine === 'add-image' && (
            <div className="space-y-3">
              <label className={`${COLOR_LOCK.surface.secondaryBtn} w-full py-2.5 px-3 inline-flex items-center justify-center cursor-pointer`}>
                Upload Logo / Photo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    try {
                      const res = await imageFileToPngOrJpeg(f);
                      setPickedImageUrl(bytesToDataUrl(res.bytes, res.kind === 'png' ? 'image/png' : 'image/jpeg'));
                      setSuccess('Image ready. Click anywhere on the page preview to stamp it.');
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Failed to load image.');
                    }
                  }}
                />
              </label>
              {pickedImageUrl && <img src={pickedImageUrl} alt="Stamp" className="w-full h-24 object-contain rounded-xl border border-slate-200 bg-white p-1" />}
            </div>
          )}

          {(tool.engine === 'edit-studio' || tool.engine === 'add-text' || tool.engine === 'annotate') && (
            <div className="space-y-3">
              {(tool.engine === 'edit-studio' || tool.engine === 'annotate') && (
                <div className="grid grid-cols-2 gap-1.5">
                  {(['text', 'highlight', 'rect', ...(tool.engine === 'annotate' ? ['draw'] : [])] as const).map((m) => (
                    <button key={m} type="button" onClick={() => setEditorMode(m as typeof editorMode)} className={`py-2 rounded-xl text-xs font-bold capitalize border cursor-pointer ${editorMode === m ? 'bg-primary-600 text-white border-primary-600' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>
                      {m}
                    </button>
                  ))}
                </div>
              )}
              {(tool.engine === 'add-text' || editorMode === 'text') && (
                <>
                  <div><label className={PDF_LABEL_CLASS}>Text to add</label><input type="text" value={newText} onChange={(e) => setNewText(e.target.value)} className={PDF_INPUT_CLASS} /></div>
                  <div><label className={PDF_LABEL_CLASS}>Font size ({newTextSize}pt)</label><input type="range" min={8} max={48} value={newTextSize} onChange={(e) => setNewTextSize(Number(e.target.value))} className="w-full" /></div>
                </>
              )}
              <div><label className={PDF_LABEL_CLASS}>Color</label><input type="color" value={newColor} onChange={(e) => setNewColor(e.target.value)} className={`${PDF_INPUT_CLASS} h-10 p-1`} /></div>
              {tool.engine === 'annotate' && editorMode === 'draw' && (
                <div className="space-y-2">
                  <div>
                    <label className={PDF_LABEL_CLASS}>Pen width ({drawWidth}px)</label>
                    <input type="range" min={1} max={14} value={drawWidth} onChange={(e) => setDrawWidth(Number(e.target.value))} className="w-full" />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      drawCanvasRef.current?.getContext('2d')?.clearRect(0, 0, 900, 1200);
                      setPageInkUrls((prev) => {
                        const copy = { ...prev };
                        delete copy[activePage];
                        return copy;
                      });
                    }}
                    className={`${COLOR_LOCK.surface.secondaryBtn} w-full py-2 inline-flex items-center justify-center gap-1.5`}
                  >
                    <Eraser className="h-3.5 w-3.5" /> Clear Page Ink
                  </button>
                </div>
              )}
              <p className="text-xs text-slate-500">{tool.engine === 'annotate' && editorMode === 'draw' ? 'Draw directly on the page preview. Ink saves per page.' : 'Click anywhere on the preview stage to place items.'}</p>
            </div>
          )}

          {tool.engine === 'form-maker' && (
            <div className="space-y-3">
              <div><label className={PDF_LABEL_CLASS}>Field name</label><input type="text" value={newFieldName} onChange={(e) => setNewFieldName(e.target.value)} className={PDF_INPUT_CLASS} /></div>
              <div>
                <label className={PDF_LABEL_CLASS}>Field type</label>
                <select value={newFieldKind} onChange={(e) => setNewFieldKind(e.target.value as 'text' | 'checkbox')} className={PDF_INPUT_CLASS}>
                  <option value="text">Text Input</option>
                  <option value="checkbox">Checkbox</option>
                </select>
              </div>
              {makerFields.length > 0 && (
                <ul className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800 max-h-40 overflow-y-auto">
                  {makerFields.map((f) => (
                    <li key={f.name} className="flex items-center justify-between text-xs">
                      <span className="truncate font-semibold">{f.name} (P.{f.page})</span>
                      <button type="button" onClick={() => setMakerFields((p) => p.filter((x) => x.name !== f.name))} className="text-rose-500 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {tool.engine === 'form-filler' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500 tabular-nums">{formFields.length} interactive fields detected.</p>
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input type="checkbox" checked={flattenForm} onChange={(e) => setFlattenForm(e.target.checked)} />
                Flatten fields after filling
              </label>
            </div>
          )}

          {tool.engine === 'links' && (
            <button type="button" onClick={() => setLinksList((p) => [...p, { url: 'https://example.com', page: activePage, xPct: 10, yPct: 18 + p.length * 6, wPct: 30, hPct: 6 }])} className={`${COLOR_LOCK.surface.secondaryBtn} w-full py-2.5 inline-flex items-center justify-center gap-1.5`}>
              <Plus className="h-3.5 w-3.5" /> Add Link Annotation
            </button>
          )}

          {tool.engine === 'bookmarks' && (
            <button type="button" onClick={() => setBookmarksList((p) => [...p, { title: `Section ${p.length + 1}`, pageNumber: Math.min(pdfInfo.pageCount, p.length + 1) }])} className={`${COLOR_LOCK.surface.secondaryBtn} w-full py-2.5 inline-flex items-center justify-center gap-1.5`}>
              <Plus className="h-3.5 w-3.5" /> Add Bookmark Entry
            </button>
          )}

          {overlays.length > 0 && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className={PDF_LABEL_CLASS}>Placed items ({overlays.length})</span>
                <button type="button" onClick={() => { setOverlays([]); setSelectedOverlayId(null); }} className="text-[11px] font-bold text-rose-500 cursor-pointer">Clear</button>
              </div>
              {(() => {
                const active = overlays.find((x) => x.id === selectedOverlayId);
                if (!active) return null;
                return (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 space-y-2">
                    <p className="text-[10px] font-bold text-slate-500">Adjust selected ({active.kind})</p>
                    {active.kind === 'image' ? (
                      <div>
                        <label className="block text-[10px] text-slate-500">Size ({Math.round(active.wPct)}%)</label>
                        <input
                          type="range"
                          min={5}
                          max={60}
                          value={active.wPct}
                          onChange={(e) => setOverlays((p) => p.map((x) => (x.id === active.id ? { ...x, wPct: Number(e.target.value) } : x)))}
                          className="w-full"
                        />
                      </div>
                    ) : active.kind === 'text' ? (
                      <div className="space-y-1.5">
                        <div>
                          <label className="block text-[10px] text-slate-500">Font size ({active.fontSize ?? 14}pt)</label>
                          <input
                            type="range"
                            min={8}
                            max={48}
                            value={active.fontSize ?? 14}
                            onChange={(e) => setOverlays((p) => p.map((x) => (x.id === active.id ? { ...x, fontSize: Number(e.target.value) } : x)))}
                            className="w-full"
                          />
                        </div>
                        <input
                          type="color"
                          value={active.color ?? '#0f172a'}
                          onChange={(e) => setOverlays((p) => p.map((x) => (x.id === active.id ? { ...x, color: e.target.value } : x)))}
                          className="h-7 w-full rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                          aria-label="Selected item color"
                        />
                      </div>
                    ) : null}
                    <div>
                      <label className="block text-[10px] text-slate-500">Opacity ({Math.round((active.opacity ?? 1) * 100)}%)</label>
                      <input
                        type="range"
                        min={0.2}
                        max={1}
                        step={0.05}
                        value={active.opacity ?? 1}
                        onChange={(e) => setOverlays((p) => p.map((x) => (x.id === active.id ? { ...x, opacity: Number(e.target.value) } : x)))}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500">Rotate ({active.rotation ?? 0}°)</label>
                      <input
                        type="range"
                        min={-30}
                        max={30}
                        value={active.rotation ?? 0}
                        onChange={(e) => setOverlays((p) => p.map((x) => (x.id === active.id ? { ...x, rotation: Number(e.target.value) } : x)))}
                        className="w-full"
                      />
                    </div>
                  </div>
                );
              })()}
              <div className="max-h-36 overflow-y-auto space-y-1">
                {overlays.map((o) => (
                  <div
                    key={o.id}
                    onClick={() => { setSelectedOverlayId(o.id); setActivePage(o.page); }}
                    className={`flex items-center justify-between text-xs px-2 py-1 rounded-lg cursor-pointer ${
                      selectedOverlayId === o.id ? 'bg-primary-50 dark:bg-primary-900/30 font-bold' : ''
                    }`}
                  >
                    <span className="truncate capitalize text-slate-600 dark:text-slate-300">
                      {o.text ? o.text.slice(0, 14) : o.kind} · P.{o.page}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOverlays((p) => p.filter((x) => x.id !== o.id));
                        if (selectedOverlayId === o.id) setSelectedOverlayId(null);
                      }}
                      className="text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      }
    >
      {/* Page navigation, Undo/Redo, and Zoom now live in the dedicated PdfPageBar studio toolbar */}

      {tool.engine === 'form-filler' && (
        <div className="mb-5 space-y-3">
          {formFields.length === 0 ? (
            <p className="text-sm text-amber-600 dark:text-amber-400 font-medium">No interactive AcroForm fields detected in this PDF. Try PDF Form Maker to add fillable fields.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {formFields.map((ff, idx) => (
                <div key={ff.name} className="rounded-xl border border-slate-200 dark:border-slate-700 p-3">
                  <label className={PDF_LABEL_CLASS}>{ff.name}</label>
                  {ff.kind === 'checkbox' ? (
                    <input type="checkbox" checked={ff.checked} onChange={(e) => setFormFields((p) => p.map((it, i) => (i === idx ? { ...it, checked: e.target.checked } : it)))} />
                  ) : (
                    <input type="text" value={ff.value} onChange={(e) => setFormFields((p) => p.map((it, i) => (i === idx ? { ...it, value: e.target.value } : it)))} className={PDF_INPUT_CLASS} />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tool.engine === 'links' && (
        <div className="mb-5 space-y-2.5">
          {linksList.map((lnk, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
              <div className="sm:col-span-2"><label className={PDF_LABEL_CLASS}>URL</label><input type="text" value={lnk.url} onChange={(e) => setLinksList((p) => p.map((it, i) => (i === idx ? { ...it, url: e.target.value } : it)))} className={PDF_INPUT_CLASS} /></div>
              <div><label className={PDF_LABEL_CLASS}>Page</label><input type="number" min={1} max={pdfInfo.pageCount} value={lnk.page} onChange={(e) => setLinksList((p) => p.map((it, i) => (i === idx ? { ...it, page: Math.max(1, Number(e.target.value) || 1) } : it)))} className={PDF_INPUT_CLASS} /></div>
              <button type="button" onClick={() => setLinksList((p) => p.filter((_, i) => i !== idx))} className="py-2.5 px-3 rounded-xl border border-rose-200 text-rose-500 text-xs font-bold cursor-pointer">Remove</button>
            </div>
          ))}
        </div>
      )}

      {tool.engine === 'bookmarks' && (
        <div className="mb-5 space-y-2.5">
          {bookmarksList.map((bm, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
              <div className="sm:col-span-2"><label className={PDF_LABEL_CLASS}>Title</label><input type="text" value={bm.title} onChange={(e) => setBookmarksList((p) => p.map((it, i) => (i === idx ? { ...it, title: e.target.value } : it)))} className={PDF_INPUT_CLASS} /></div>
              <div><label className={PDF_LABEL_CLASS}>Page</label><input type="number" min={1} max={pdfInfo.pageCount} value={bm.pageNumber} onChange={(e) => setBookmarksList((p) => p.map((it, i) => (i === idx ? { ...it, pageNumber: Math.max(1, Number(e.target.value) || 1) } : it)))} className={PDF_INPUT_CLASS} /></div>
              <button type="button" onClick={() => setBookmarksList((p) => p.filter((_, i) => i !== idx))} className="py-2.5 px-3 rounded-xl border border-rose-200 text-rose-500 text-xs font-bold cursor-pointer">Remove</button>
            </div>
          ))}
        </div>
      )}

      {tool.engine === 'attachments' && (
        <div className="mb-5 space-y-3">
          <PdfDropzone accept="*/*" multiple label="Drop files to embed inside this PDF" onFiles={(files) => setAttachFiles((prev) => [...prev, ...files])} />
          {attachFiles.length > 0 && (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {attachFiles.map((f, idx) => (
                <li key={`${f.name}-${idx}`} className="flex items-center justify-between py-2.5 text-xs font-semibold tabular-nums">
                  <span className="truncate">{f.name} · {formatBytes(f.size)}</span>
                  <button type="button" onClick={() => setAttachFiles((p) => p.filter((_, i) => i !== idx))} className="text-rose-500 cursor-pointer"><Trash2 className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Live Preview Canvas with real-time overlays for ALL Stamp & Edit tools */}
      {pagePreview && (
        <div data-lenis-prevent="true" className="overflow-auto overscroll-contain flex justify-center pb-2">
          <div
            ref={previewWrapRef}
            style={{ width: canvasZoom !== 1 ? `${Math.round(canvasZoom * 100)}%` : undefined }}
            className={`relative inline-block max-w-full rounded-sm bg-white border border-slate-300/90 dark:border-slate-700 shadow-xl overflow-hidden select-none shrink-0 ${
              isInteractiveCanvas ? 'cursor-crosshair' : ''
            }`}
            onClick={handlePageClick}
            onPointerMove={(e) => {
              if (!dragOverlayRef.current || !previewWrapRef.current) return;
              const rect = previewWrapRef.current.getBoundingClientRect();
              const dx = e.clientX - dragOverlayRef.current.startX;
              const dy = e.clientY - dragOverlayRef.current.startY;
              if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragOverlayRef.current.moved = true;
              const dxPct = (dx / rect.width) * 100;
              const dyPct = (dy / rect.height) * 100;
              const dragId = dragOverlayRef.current.id;
              const nx = Math.max(0, Math.min(92, dragOverlayRef.current.origX + dxPct));
              const ny = Math.max(0, Math.min(94, dragOverlayRef.current.origY + dyPct));
              setOverlays((prev) => prev.map((it) => (it.id === dragId ? { ...it, xPct: nx, yPct: ny } : it)));
            }}
            onPointerUp={() => {
              if (dragOverlayRef.current?.moved) justDraggedRef.current = true;
              dragOverlayRef.current = null;
            }}
            onPointerLeave={() => {
              dragOverlayRef.current = null;
            }}
          >
            {tool.engine === 'background' && (
              <div
                aria-hidden="true"
                style={{ backgroundColor: bgColor, opacity: bgOpacity }}
                className="absolute inset-0 pointer-events-none"
              />
            )}
            <img
              src={pagePreview}
              alt={`Page ${activePage}`}
              className={`max-w-full block pointer-events-none ${tool.engine === 'background' ? 'relative mix-blend-multiply' : ''}`}
            />

            {tool.engine === 'watermark' && (
              <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
                <span
                  style={{
                    color: wmColor,
                    opacity: wmOpacity,
                    fontSize: `${Math.max(14, wmSize * 0.72)}px`,
                    transform: `rotate(${-wmAngle}deg)`,
                  }}
                  className="font-black tracking-wider whitespace-nowrap"
                >
                  {wmText || 'WATERMARK'}
                </span>
              </div>
            )}

            {tool.engine === 'page-numbers' && (
              <span
                aria-hidden="true"
                className={`absolute text-xs font-bold text-slate-700 bg-white/80 px-2 py-0.5 rounded pointer-events-none ${
                  numPosition === 'bottom-center'
                    ? 'bottom-3 left-1/2 -translate-x-1/2'
                    : numPosition === 'bottom-right'
                      ? 'bottom-3 right-4'
                      : numPosition === 'bottom-left'
                        ? 'bottom-3 left-4'
                        : numPosition === 'top-center'
                          ? 'top-3 left-1/2 -translate-x-1/2'
                          : 'top-3 right-4'
                }`}
              >
                {formattedPageNum}
              </span>
            )}

            {tool.engine === 'header-footer' && (
              <>
                <div className="absolute top-2 inset-x-4 flex justify-between text-[10px] font-semibold text-slate-700 pointer-events-none">
                  <span>{subToken(headerLeft)}</span>
                  <span>{subToken(headerCenter)}</span>
                  <span>{subToken(headerRight)}</span>
                </div>
                <div className="absolute bottom-2 inset-x-4 flex justify-between text-[10px] font-semibold text-slate-700 pointer-events-none">
                  <span>{subToken(footerLeft)}</span>
                  <span>{subToken(footerCenter)}</span>
                  <span>{subToken(footerRight)}</span>
                </div>
              </>
            )}

            {tool.engine === 'bates-numbering' && (
              <span className="absolute bottom-3 right-4 text-[11px] font-mono font-bold text-slate-900 bg-white/85 px-1.5 py-0.5 rounded pointer-events-none">
                {batesPreview}
              </span>
            )}

            {tool.engine === 'annotate' && editorMode === 'draw' && (
              <canvas
                ref={drawCanvasRef}
                width={900}
                height={1200}
                className="absolute inset-0 w-full h-full touch-none"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  const ctx = e.currentTarget.getContext('2d');
                  if (!ctx) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  ctx.strokeStyle = newColor;
                  ctx.lineWidth = drawWidth;
                  ctx.lineCap = 'round';
                  ctx.beginPath();
                  ctx.moveTo(((e.clientX - rect.left) / rect.width) * e.currentTarget.width, ((e.clientY - rect.top) / rect.height) * e.currentTarget.height);
                  drawingRef.current = true;
                }}
                onPointerMove={(e) => {
                  if (!drawingRef.current) return;
                  const ctx = e.currentTarget.getContext('2d');
                  if (!ctx) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  ctx.lineTo(((e.clientX - rect.left) / rect.width) * e.currentTarget.width, ((e.clientY - rect.top) / rect.height) * e.currentTarget.height);
                  ctx.stroke();
                }}
                onPointerUp={() => {
                  drawingRef.current = false;
                  if (drawCanvasRef.current) {
                    const url = drawCanvasRef.current.toDataURL('image/png');
                    setPageInkUrls((prev) => ({ ...prev, [activePage]: url }));
                  }
                }}
              />
            )}

            {overlays.filter((o) => o.page === activePage).map((o) => (
              <div
                key={o.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedOverlayId(o.id);
                }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setSelectedOverlayId(o.id);
                  dragOverlayRef.current = { id: o.id, startX: e.clientX, startY: e.clientY, origX: o.xPct, origY: o.yPct, moved: false };
                }}
                style={{
                  left: `${o.xPct}%`,
                  top: `${o.yPct}%`,
                  width: o.kind !== 'text' ? `${o.wPct}%` : undefined,
                  opacity: o.opacity ?? 1,
                  transformOrigin: 'top left',
                  transform: o.rotation ? `rotate(${-o.rotation}deg)` : undefined,
                }}
                className={`absolute cursor-move touch-none ${
                  selectedOverlayId === o.id ? 'ring-2 ring-primary-500 ring-offset-1 rounded' : ''
                }`}
              >
                {o.kind === 'text' && <span style={{ color: o.color, fontSize: `${o.fontSize}px` }} className="font-bold whitespace-nowrap">{o.text}</span>}
                {o.kind === 'rect' && <div style={{ backgroundColor: o.color, height: '48px' }} className="w-full rounded-sm opacity-90" />}
                {o.kind === 'highlight' && <div style={{ backgroundColor: o.color, height: '24px' }} className="w-full opacity-40" />}
                {o.kind === 'image' && o.imageDataUrl && <img src={o.imageDataUrl} alt="Placed" className="w-full h-auto pointer-events-none" />}
              </div>
            ))}

            {makerFields.filter((f) => f.page === activePage).map((f) => (
              <div key={f.name} style={{ left: `${f.xPct}%`, top: `${f.yPct}%` }} className="absolute px-2 py-0.5 text-[10px] font-bold bg-primary-600/90 text-white rounded border border-white pointer-events-none">
                {f.kind}: {f.name}
              </div>
            ))}
          </div>
        </div>
      )}
    </PdfWorkspaceDashboard>
  );
}
