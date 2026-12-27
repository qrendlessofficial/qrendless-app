'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import { PdfSettingsPageNav, PdfSettingsSection } from '@/components/shared/pdf-settings-controls';
import { usePdfDesktopShortcuts } from '@/hooks/use-pdf-desktop-shortcuts';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import { ToolDeepGuide } from '@/components/shared/ToolDeepGuide';
import { PDF_DEEP_GUIDE } from '@/lib/pdf-deep-guide-content';
import PdfPagePreview from '@/components/shared/PdfPagePreview';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  FolderOpen,
  FileText,
  Download,
  Upload,
  Shield,
  FileDown,
  ArrowRight,
  ArrowLeft,
  Trash2,
  Loader2,
  CheckCircle2,
  RotateCw,
  AlertTriangle,
  Layers,
  X,
} from '@/components/shared/sprite-icons';
import { loadPdfjs } from '@/lib/pdfjs';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  { icon: FolderOpen, title: 'See What Is Inside', desc: 'Every file riding along inside the PDF is listed with its name and size — spreadsheets, XML, images, anything the author embedded. No blind guessing.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF and its attachments never leave your device. pdf.js reads the file list and pdf-lib writes the new one, all inside your browser. No uploads. No tracking.', color: 'from-primary to-primary' },
  { icon: Upload, title: 'Attach Any File Type', desc: 'Queue spreadsheets, CSVs, XML data, images or ZIPs — the PDF standard allows any file to ride along, and each one gets a sensible MIME type from its extension.', color: 'from-amber-600 to-amber-500' },
  { icon: Trash2, title: 'Strip Them All Out', desc: 'Sending a clean copy? One click removes every embedded file while the pages, text and layout stay exactly as they were.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Send Source Data', desc: 'Attach the spreadsheet behind a report so reviewers can check the numbers without a second email.' },
  { icon: FileDown, name: 'Recover Lost Files', desc: 'Got a PDF but lost the original documents? If they were embedded, download them straight back out.' },
  { icon: Shield, name: 'Clean Before Sharing', desc: 'PDFs can carry old embedded files you forgot about. Strip them out before publishing or sending to a client.' },
  { icon: FolderOpen, name: 'Bundle a Handover', desc: 'Attach contracts, invoices and drawings to one PDF so the whole handover travels as a single file.' },
  { icon: Layers, name: 'Archive Machine Files', desc: 'Embed the CSV or XML exports next to the printed report so future audits find the raw data in place.' },
  { icon: Upload, name: 'Compliance Copies', desc: 'Attach signed forms or certificates to a master PDF so auditors see everything in one document.' },
];

const HOW_IT_WORKS = [
  { icon: FolderOpen, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. The tool lists every embedded file with its name and size.' },
  { icon: Upload, title: '2. Download, Add or Remove', desc: 'Download any attachment to your device, queue new files to attach, or mark all attachments for removal.' },
  { icon: FileDown, title: '3. Save and Download', desc: 'Click "Save PDF" — attachments are added or stripped, the pages stay untouched. Download the finished file. Nothing was ever uploaded.' },
];

const FAQ_ITEMS = [
  { q: 'What are PDF attachments?', a: 'Attachments are whole files that ride along inside a PDF — like email attachments. Spreadsheets, XML data, source documents or images can be embedded in the file, and readers like Adobe Acrobat show them in the attachments side panel. The visible pages never change.' },
  { q: 'Which file types can I attach to a PDF?', a: 'Any file type. The tool embeds the raw bytes with a sensible MIME type guessed from the extension — spreadsheets, CSVs, XML, images, ZIPs, whatever you need. The PDF standard does not restrict embedded file types.' },
  { q: 'Will people who receive my PDF see the attachments?', a: 'Yes, in readers that support attachments — Adobe Acrobat and most desktop readers show an attachments panel. Some minimal mobile viewers ignore them, but the files stay inside the PDF and any standard reader can extract them.' },
  { q: 'Does removing attachments change how the pages look?', a: 'No. Only the embedded file entries are deleted. Pages, text, images, links and form fields are untouched — the document looks exactly the same.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF and your attachments never leave your device. All listing, embedding and saving happens inside your browser using pdf.js and pdf-lib. There is no upload, no server, and no copy of your files saved anywhere.' },
];

// ─── Helpers & types ─────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface AttachmentEntry {
  name: string;
  size: number;
  bytes: Uint8Array | null;
  // PDFCraft parity: where the attachment lives. Document = /Names /EmbeddedFiles
  // tree; annotation = a FileAttachment comment on a page.
  source?: 'document' | 'annotation';
  description?: string;
}

interface QueuedFile {
  id: number;
  file: File;
  // PDFCraft attachment_add parity: optional custom name and description.
  customName?: string;
  description?: string;
}

const MIME_BY_EXT: Record<string, string> = {
  pdf: 'application/pdf',
  txt: 'text/plain',
  csv: 'text/csv',
  xml: 'application/xml',
  json: 'application/json',
  html: 'text/html',
  htm: 'text/html',
  md: 'text/markdown',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  bmp: 'image/bmp',
  tif: 'image/tiff',
  tiff: 'image/tiff',
  zip: 'application/zip',
  gz: 'application/gzip',
  '7z': 'application/x-7z-compressed',
  rar: 'application/vnd.rar',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  mp3: 'audio/mpeg',
  mp4: 'video/mp4',
  wav: 'audio/wav',
  sig: 'application/pgp-signature',
  asc: 'text/plain',
};

function guessMime(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  return MIME_BY_EXT[ext] ?? 'application/octet-stream';
}

/** Short uppercase extension badge for an attachment row (XLSX / ZIP / PNG…). */
function extBadgeLabel(name: string): string {
  const m = /\.([a-z0-9]{1,6})$/i.exec(name);
  const ext = (m?.[1] ?? 'file').toUpperCase();
  return ext.slice(0, 4);
}

/**
 * Duplicate-name guardrail: return `desired` untouched when free, otherwise
 * "file (1).ext", "file (2).ext"… so pdf-lib never writes two filespecs with
 * the same name into the /EmbeddedFiles tree. Comparison is case-insensitive.
 */
function uniqueAttachmentName(desired: string, used: Set<string>): string {
  if (!used.has(desired.toLowerCase())) return desired;
  const dot = desired.lastIndexOf('.');
  const base = dot > 0 ? desired.slice(0, dot) : desired;
  const ext = dot > 0 ? desired.slice(dot) : '';
  for (let i = 1; i <= 999; i += 1) {
    const candidate = `${base} (${i})${ext}`;
    if (!used.has(candidate.toLowerCase())) return candidate;
  }
  return `${base} (${Date.now()})${ext}`;
}

/**
 * Fallback lister — walks the catalog's /Names → /EmbeddedFiles tree with
 * pdf-lib's low-level API (Handles /Names [name, ref] pairs and /Kids nodes).
 */
async function listAttachmentsWithPdfLib(bytes: Uint8Array): Promise<AttachmentEntry[]> {
  const out: AttachmentEntry[] = [];
  try {
    const mod = await import('pdf-lib');
    const { PDFDocument, PDFName, PDFDict, PDFArray, PDFRawStream, PDFStream, PDFString, PDFHexString, decodePDFRawStream } = mod;
    const src = await PDFDocument.load(bytes.slice(), { ignoreEncryption: true, throwOnInvalidObject: false });
    const namesDict = src.catalog.lookupMaybe(PDFName.of('Names'), PDFDict);
    const efRoot = namesDict ? namesDict.lookupMaybe(PDFName.of('EmbeddedFiles'), PDFDict) : undefined;
    const readStreamBytes = (stream: unknown): Uint8Array | null => {
      try {
        if (stream instanceof PDFRawStream) {
          try {
            return decodePDFRawStream(stream).decode();
          } catch {
            return stream.contents;
          }
        }
      } catch {
        // fall through
      }
      return null;
    };
    const decodeName = (obj: unknown): string => {
      try {
        if (obj instanceof PDFString || obj instanceof PDFHexString) return obj.decodeText();
      } catch {
        // fall through
      }
      try {
        return String((obj as { toString?: () => string })?.toString?.() ?? 'file');
      } catch {
        return 'file';
      }
    };
    const visit = (node: unknown) => {
      if (!node || !(node instanceof PDFDict)) return;
      try {
        const pairs = node.lookupMaybe(PDFName.of('Names'), PDFArray);
        if (pairs) {
          for (let i = 0; i + 1 < pairs.size(); i += 2) {
            try {
              const spec = pairs.lookup(i + 1, PDFDict);
              if (!spec) continue;
              const name = decodeName(pairs.get(i));
              let content: Uint8Array | null = null;
              try {
                const ef = spec.lookupMaybe(PDFName.of('EF'), PDFDict);
                const stream = ef
                  ? (ef.lookupMaybe(PDFName.of('UF'), PDFStream) ?? ef.lookupMaybe(PDFName.of('F'), PDFStream))
                  : undefined;
                content = stream ? readStreamBytes(stream) : null;
              } catch {
                content = null;
              }
              // /Desc on the Filespec (shown by the reader's attachments panel)
              let description: string | undefined;
              try {
                const descObj = spec.get(PDFName.of('Desc'));
                if (descObj instanceof PDFString || descObj instanceof PDFHexString) description = descObj.decodeText();
              } catch {
                description = undefined;
              }
              out.push({ name, size: content ? content.length : 0, bytes: content, source: 'document', description });
            } catch {
              // unreadable spec — skip
            }
          }
        }
        const kids = node.lookupMaybe(PDFName.of('Kids'), PDFArray);
        if (kids) {
          for (let i = 0; i < kids.size(); i += 1) {
            try {
              visit(kids.lookup(i));
            } catch {
              // broken kid — skip
            }
          }
        }
      } catch {
        // malformed node — skip
      }
    };
    visit(efRoot);
    // PDFCraft parity: FileAttachment annotations — comments that hold a file.
    try {
      const pages = src.getPages();
      for (const page of pages) {
        const annots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
        if (!annots) continue;
        for (let j = 0; j < annots.size(); j += 1) {
          try {
            const d = annots.lookup(j, PDFDict);
            if (!d) continue;
            const st = d.get(PDFName.of('Subtype'));
            if (st !== PDFName.of('FileAttachment')) continue;
            const fs = d.lookupMaybe(PDFName.of('FS'), PDFDict);
            const nm = fs ? fs.get(PDFName.of('UF')) ?? fs.get(PDFName.of('F')) : undefined;
            const name = nm ? decodeName(nm) : 'attachment';
            let content: Uint8Array | null = null;
            let description: string | undefined;
            if (fs) {
              try {
                const ef = fs.lookupMaybe(PDFName.of('EF'), PDFDict);
                const stream = ef
                  ? ef.lookupMaybe(PDFName.of('UF'), PDFStream) ?? ef.lookupMaybe(PDFName.of('F'), PDFStream)
                  : undefined;
                content = stream ? readStreamBytes(stream) : null;
              } catch {
                content = null;
              }
              try {
                const descObj = fs.get(PDFName.of('Desc'));
                if (descObj instanceof PDFString || descObj instanceof PDFHexString) description = descObj.decodeText();
              } catch {
                description = undefined;
              }
            }
            out.push({ name, size: content ? content.length : 0, bytes: content, source: 'annotation', description });
          } catch {
            // unreadable attachment annotation — skip
          }
        }
      }
    } catch {
      // annotation attachment scan failed — document-level list still returned
    }
  } catch {
    // whole fallback failed — return whatever was collected (likely empty)
  }
  return out;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfAttachmentsClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [hasResult, setHasResult] = useState(false);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [resultName, setResultName] = useState('');
  const [resultSize, setResultSize] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Controlled preview page — kept here so the sidebar page nav, the preview
  // canvas and the vertical thumbnail rail on the stage stay perfectly in sync.
  const [previewPage, setPreviewPage] = useState(1);
  // Page geometry (PDF points) of the currently rendered page — shown in the
  // sidebar document info line.
  const [pageSizePt, setPageSizePt] = useState<{ w: number; h: number } | null>(null);

  // Attachment state
  const [attachments, setAttachments] = useState<AttachmentEntry[]>([]);
  const [listing, setListing] = useState(false);
  const [pendingAdds, setPendingAdds] = useState<QueuedFile[]>([]);
  const [removeAll, setRemoveAll] = useState(false);
  // PDFCraft parity: remove single attachments by name and edit their description.
  const [removeSelected, setRemoveSelected] = useState<Record<string, boolean>>({});
  const [descEdits, setDescEdits] = useState<Record<string, string>>({});

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachInputRef = useRef<HTMLInputElement>(null);
  const resultUrlRef = useRef<string | null>(null);
  const fileBytesRef = useRef<Uint8Array | null>(null);
  const dlUrlRef = useRef<string | null>(null);
  const idRef = useRef(1);

  const originalFile = files[0] ?? null;

  const openSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    if (backdropRef.current) backdropRef.current.style.display = 'block';
    if (closeBtnRef.current) closeBtnRef.current.style.display = 'inline-flex';
    setSettingsOpen(true);
  };
  const closeSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    if (backdropRef.current) backdropRef.current.style.display = 'none';
    if (closeBtnRef.current) closeBtnRef.current.style.display = 'none';
    setSettingsOpen(false);
  };

  useEffect(() => {
    if (files.length === 0 || hasResult) setSettingsOpen(false);
  }, [files.length, hasResult]);

  const goToPage = useCallback(
    (n: number) => {
      setPreviewPage(Math.max(1, Math.min(n, pageCount || 1)));
    },
    [pageCount]
  );

  // ─── Upload + attachment listing ───────────────────────────────────────────
  const resetResult = useCallback(() => {
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setHasResult(false);
    setResultBytes(null);
    setResultSize(0);
  }, []);

  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const pdfs = Array.from(newFiles).filter(
      (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
    );
    const sizeErr = pdfBatchSizeRejection(pdfs);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    if (pdfs.length === 0) {
      setError('Please pick a PDF file (.pdf).');
      return;
    }
    setError(null);
    resetResult();
    setIsProcessing(false);
    setFiles([pdfs[0]]);
    setAttachments([]);
    setPendingAdds([]);
    setRemoveAll(false);
    setRemoveSelected({});
    setDescEdits({});
    setPreviewPage(1);
    setPageSizePt(null);
    setListing(true);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    (async () => {
      try {
        const buf = await pdfs[0].arrayBuffer();
        const bytes = new Uint8Array(buf);
        fileBytesRef.current = bytes;

        // Primary lister: pdf.js getAttachments()
        const pdfjsLib = await loadPdfjs();
        const task = pdfjsLib.getDocument({
          data: bytes.slice(),
          disableRange: true,
          disableStream: true,
        });
        const doc = await task.promise;
        setPageCount(doc.numPages);
        const list: AttachmentEntry[] = [];
        try {
          const atts = await doc.getAttachments();
          if (atts && atts.size > 0) {
            for (const [id, att] of Array.from(atts.entries())) {
              let content: Uint8Array | null = null;
              try {
                const inline = (att as { content?: Uint8Array | null }).content;
                if (inline && inline.length > 0) {
                  content = inline;
                } else {
                  content = await doc.getAttachmentContent(id);
                }
              } catch {
                content = null;
              }
              list.push({
                name: att.filename || att.rawFilename || id,
                size: content ? content.length : 0,
                bytes: content,
                source: 'document',
              });
            }
          }
        } catch {
          // pdf.js could not read the attachment tree — the fallback below takes over
        }
        task.destroy();
        if (list.length === 0) {
          list.push(...(await listAttachmentsWithPdfLib(bytes)));
        } else {
          // Merge FileAttachment annotation attachments the primary lister does not report.
          const known = new Set(list.map((a) => `${a.source ?? 'document'}:${a.name}`));
          for (const att of await listAttachmentsWithPdfLib(bytes)) {
            if (!known.has(`${att.source ?? 'document'}:${att.name}`)) list.push(att);
          }
        }
        setAttachments(list);
      } catch (err) {
        fileBytesRef.current = null;
        setPageCount(0);
        setError(err instanceof Error ? err.message : 'That PDF could not be opened. Try a different file.');
      } finally {
        setListing(false);
      }
    })();
  }, [resetResult]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
  }, [addFiles]);
  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) addFiles(e.target.files);
    e.target.value = '';
  }, [addFiles]);

  // Queue files to attach (any type allowed). Duplicate-name guardrail: names
  // are uniquified against embedded + already-queued attachments so pdf-lib
  // never overwrites/errors on identical names ("file (1).ext", "file (2).ext"…).
  const queueFiles = useCallback((newFiles: FileList | File[]) => {
    const arr = Array.from(newFiles);
    if (arr.length === 0) return;
    setPendingAdds((prev) => {
      const used = new Set<string>([
        ...attachments.map((a) => a.name.toLowerCase()),
        ...prev.map((q) => (q.customName?.trim() || q.file.name).toLowerCase()),
      ]);
      return [
        ...prev,
        ...arr.map((file) => {
          const unique = uniqueAttachmentName(file.name, used);
          used.add(unique.toLowerCase());
          return { id: idRef.current++, file, customName: unique === file.name ? undefined : unique };
        }),
      ];
    });
    setError(null);
  }, [attachments]);

  const handleQueueDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer?.files?.length) queueFiles(e.dataTransfer.files);
  }, [queueFiles]);
  const handleQueueDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);
  const handleQueueDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);
  const handleQueueInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) queueFiles(e.target.files);
    e.target.value = '';
  }, [queueFiles]);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        if (it.kind === 'file') {
          const file = it.getAsFile();
          if (file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
            addFiles([file]);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [addFiles]);

  useEffect(() => {
    return () => {
      if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(resultUrlRef.current);
      }
      if (dlUrlRef.current && dlUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(dlUrlRef.current);
      }
    };
  }, []);

  // ─── Download a single embedded file ───────────────────────────────────────
  const downloadAttachment = useCallback((a: AttachmentEntry) => {
    if (!a.bytes) return;
    const blob = new Blob([a.bytes as unknown as BlobPart], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    dlUrlRef.current = url;
    const el = document.createElement('a');
    el.href = url;
    el.download = a.name || 'attachment';
    document.body.appendChild(el);
    el.click();
    el.remove();
    setTimeout(() => {
      if (dlUrlRef.current === url) {
        URL.revokeObjectURL(url);
        dlUrlRef.current = null;
      }
    }, 1500);
  }, []);

  // ─── Download a queued (not yet embedded) file ─────────────────────────────
  const downloadQueuedFile = useCallback((q: QueuedFile) => {
    const url = URL.createObjectURL(q.file);
    dlUrlRef.current = url;
    const el = document.createElement('a');
    el.href = url;
    el.download = q.customName?.trim() || q.file.name;
    document.body.appendChild(el);
    el.click();
    el.remove();
    setTimeout(() => {
      if (dlUrlRef.current === url) {
        URL.revokeObjectURL(url);
        dlUrlRef.current = null;
      }
    }, 1500);
  }, []);

  // ─── Save PDF: strip (optional), then attach queued files ──────────────────
  const individualRemovals = Object.values(removeSelected).some(Boolean);
  const descriptionEdits = Object.entries(descEdits).filter(([, v]) => v.trim().length > 0);
  const hasChanges = pendingAdds.length > 0 || removeAll || individualRemovals || descriptionEdits.length > 0;
  const actionDisabled = isProcessing || !originalFile || pageCount <= 0 || !hasChanges;

  // "Remove all" only makes sense when something is embedded — auto-clear the
  // flag if the document has no attachments (the switch itself is disabled too).
  useEffect(() => {
    if (attachments.length === 0 && removeAll) setRemoveAll(false);
  }, [attachments.length, removeAll]);

  // Guardrail: gentle, non-blocking heads-up when the queued payload is heavy.
  const pendingTotalBytes = pendingAdds.reduce((sum, q) => sum + q.file.size, 0);
  const pendingHeavy = pendingTotalBytes > 50 * 1024 * 1024;

  const handleSave = useCallback(async () => {
    if (!originalFile || !fileBytesRef.current || pageCount <= 0) return;
    setError(null);
    setIsProcessing(true);
    setHasResult(false);
    try {
      const { PDFDocument, PDFName, PDFDict, PDFArray, PDFString, PDFHexString } = await import('pdf-lib');
      const src = await PDFDocument.load(fileBytesRef.current.slice(), { ignoreEncryption: true });
      if (src.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      const catalog = src.catalog;
      const descEntries = Object.entries(descEdits).filter(([, v]) => v.trim().length > 0);

      const specName = (spec: PDFDict): string => {
        try {
          const nm = spec.get(PDFName.of('UF')) ?? spec.get(PDFName.of('F'));
          if (nm instanceof PDFString || nm instanceof PDFHexString) return nm.decodeText();
        } catch {
          // fall through
        }
        try {
          return String((spec.get(PDFName.of('UF')) ?? spec.get(PDFName.of('F')))?.toString?.() ?? '');
        } catch {
          return '';
        }
      };

      // 1) Removals — delete /EmbeddedFiles from the /Names tree and drop /AF
      if (removeAll) {
        try {
          const namesDict = catalog.lookupMaybe(PDFName.of('Names'), PDFDict);
          if (namesDict) {
            namesDict.delete(PDFName.of('EmbeddedFiles'));
            if (namesDict.keys().length === 0) catalog.delete(PDFName.of('Names'));
          }
        } catch {
          // no /Names tree — nothing to remove
        }
        try {
          catalog.delete(PDFName.of('AF'));
        } catch {
          // no /AF key — fine
        }
      } else if (individualRemovals || descEntries.length > 0) {
        // PDFCraft parity: remove single attachments by name, and edit a
        // Filespec's /Desc, by walking the /EmbeddedFiles name tree in place.
        const removeSet = new Set(Object.keys(removeSelected).filter((k) => removeSelected[k]));
        const descMap = new Map(descEntries);
        try {
          const namesDict = catalog.lookupMaybe(PDFName.of('Names'), PDFDict);
          const efRoot = namesDict ? namesDict.lookupMaybe(PDFName.of('EmbeddedFiles'), PDFDict) : undefined;
          if (efRoot) {
            // Collect [Names array, pair index, filespec] over the whole tree.
            const entries: Array<{ arr: (typeof PDFArray.prototype) | null; index: number; spec: PDFDict }> = [];
            const walk = (node: PDFDict | undefined) => {
              if (!node) return;
              try {
                const pairs = node.lookupMaybe(PDFName.of('Names'), PDFArray);
                if (pairs) {
                  for (let i = 0; i + 1 < pairs.size(); i += 2) {
                    try {
                      const spec = pairs.lookup(i + 1, PDFDict);
                      if (spec) entries.push({ arr: pairs, index: i, spec });
                    } catch {
                      // unreadable spec — skip
                    }
                  }
                }
                const kids = node.lookupMaybe(PDFName.of('Kids'), PDFArray);
                if (kids) {
                  for (let i = 0; i < kids.size(); i += 1) {
                    try {
                      walk(kids.lookup(i, PDFDict));
                    } catch {
                      // broken kid — skip
                    }
                  }
                }
              } catch {
                // malformed node — skip
              }
            };
            walk(efRoot);
            // Description edits write /Desc on the Filespec.
            for (const e of entries) {
              const name = specName(e.spec);
              const desc = descMap.get(name);
              if (desc !== undefined) {
                try {
                  e.spec.set(PDFName.of('Desc'), PDFString.of(desc.trim()));
                } catch {
                  // unwritable spec — skip
                }
              }
            }
            // Remove the chosen pairs (right to left so indexes stay stable).
            for (let i = entries.length - 1; i >= 0; i -= 1) {
              const e = entries[i];
              if (!removeSet.has(specName(e.spec))) continue;
              try {
                e.arr?.remove(e.index);
                e.arr?.remove(e.index);
              } catch {
                // already gone — skip
              }
            }
          }
        } catch {
          // no /Names tree — nothing to remove
        }
        // Associated files (/AF array of Filespec refs) follow the same names.
        try {
          const af = catalog.lookupMaybe(PDFName.of('AF'), PDFArray);
          if (af) {
            for (let i = af.size() - 1; i >= 0; i -= 1) {
              try {
                const spec = af.lookup(i, PDFDict);
                if (spec && removeSet.has(specName(spec))) af.remove(i);
              } catch {
                // unreadable entry — skip
              }
            }
            if (af.size() === 0) catalog.delete(PDFName.of('AF'));
          }
        } catch {
          // no /AF key — fine
        }
      }

      // 1b) FileAttachment annotations (comments holding a file) go when their
      // file is removed — or all of them with "remove all" (PDFCraft's
      // Attachments category includes annotation attachments).
      try {
        const removeSetAll = removeAll;
        const removeSet = new Set(Object.keys(removeSelected).filter((k) => removeSelected[k]));
        if (removeSetAll || removeSet.size > 0) {
          for (const page of src.getPages()) {
            const annots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
            if (!annots || annots.size() === 0) continue;
            const kept: unknown[] = [];
            let changed = false;
            for (let j = 0; j < annots.size(); j += 1) {
              let drop = false;
              try {
                const d = annots.lookup(j, PDFDict);
                if (d && d.get(PDFName.of('Subtype')) === PDFName.of('FileAttachment')) {
                  if (removeSetAll) {
                    drop = true;
                  } else {
                    const fs = d.lookupMaybe(PDFName.of('FS'), PDFDict);
                    if (fs) {
                      const nm = fs.get(PDFName.of('UF')) ?? fs.get(PDFName.of('F'));
                      const name = nm instanceof PDFString ? nm.decodeText() : String(nm?.toString?.() ?? '');
                      drop = removeSet.has(name);
                    }
                  }
                }
              } catch {
                // unreadable annot — keep as is
              }
              if (drop) changed = true;
              else kept.push(annots.get(j));
            }
            if (!changed) continue;
            if (kept.length === 0) {
              page.node.delete(PDFName.of('Annots'));
            } else {
              const arr = PDFArray.withContext(src.context);
              for (const obj of kept) arr.push(obj as never);
              page.node.set(PDFName.of('Annots'), arr);
            }
          }
        }
      } catch {
        // annotation removal is best-effort
      }

      // 2) Adds — embed every queued file. Final duplicate-name guardrail:
      // seed with the names that will REMAIN in the document so pdf-lib never
      // writes two filespecs with the same name into the name tree.
      const usedAttachNames = new Set<string>(
        removeAll ? [] : attachments.filter((a) => !removeSelected[a.name]).map((a) => a.name.toLowerCase())
      );
      for (const q of pendingAdds) {
        const bytes = new Uint8Array(await q.file.arrayBuffer());
        const attachName = uniqueAttachmentName(q.customName?.trim() || q.file.name, usedAttachNames);
        usedAttachNames.add(attachName.toLowerCase());
        await src.attach(bytes, attachName, {
          mimeType: guessMime(attachName),
          description: q.description?.trim() || 'Attached with QREndless',
          creationDate: new Date(),
          modificationDate: new Date(),
        });
      }

      const outBytes = await src.save({ useObjectStreams: true });
      setResultBytes(new Uint8Array(outBytes));
      setResultName(originalFile.name.replace(/\.pdf$/i, '') + '-attachments.pdf');
      setResultSize(outBytes.length);
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while saving. Try a different PDF.');
    } finally {
      setIsProcessing(false);
      closeSettingsNow();
    }
  }, [originalFile, pageCount, removeAll, pendingAdds, removeSelected, descEdits, individualRemovals, attachments]);

  // ─── Download result ───────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    if (!resultBytes) return;
    const blob = new Blob([resultBytes as unknown as BlobPart], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    const a = document.createElement('a');
    a.href = url;
    a.download = resultName || 'attachments.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => {
      if (resultUrlRef.current === url) {
        URL.revokeObjectURL(url);
        resultUrlRef.current = null;
      }
    }, 1500);
  }, [resultBytes, resultName]);

  const handleReset = useCallback(() => {
    resetResult();
    setFiles([]);
    setPageCount(0);
    setError(null);
    setIsProcessing(false);
    setAttachments([]);
    setPendingAdds([]);
    setRemoveAll(false);
    setRemoveSelected({});
    setDescEdits({});
    setPreviewPage(1);
    setPageSizePt(null);
  }, [resetResult]);

  // ─── Desktop keyboard shortcuts (additive shared engine) ───
  // Ctrl/Cmd+S + Ctrl/Cmd+Enter run the Save PDF CTA; Ctrl/Cmd+O reuses the
  // existing "Choose files to attach" picker trigger (attachInputRef click) —
  // no new UI. PageUp/PageDown/Home/End drive the preview via goToPage.
  // onFocusPageInput omitted: PdfSettingsPageNav does not forward a ref.
  const shortcuts = usePdfDesktopShortcuts({
    toolName: 'PDF Attachments',
    handlers: {
      onSave: () => { void handleSave(); },
      onOpen: () => attachInputRef.current?.click(),
      onNextPage: () => goToPage(previewPage + 1),
      onPrevPage: () => goToPage(previewPage - 1),
      onFirstPage: () => goToPage(1),
      onLastPage: () => goToPage(pageCount),
    },
  });

  const readableCount = attachments.filter((a) => a.bytes).length;

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {!originalFile && (
          <PdfToolHero
            icon={<FolderOpen className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Attachments"
            tagline="See every file embedded inside a PDF, download any attachment to your device, attach new files of any type, or strip all attachments out in one click. Attachments ride along inside the PDF — pages stay untouched. 100% browser-based — nothing is ever uploaded."
          />
        )}

        <section id="tool" className="bg-background scroll-mt-14">
          <div className={originalFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
            {!originalFile ? (
              <div className="w-full">
                <PdfUploadDropzone
                  fileInputRef={fileInputRef}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onFileInput={handleFileInput}
                  dragOver={dragOver}
                  isProcessing={isProcessing}
                  error={error}
                  ariaLabel="Upload a PDF: click, drag and drop, or paste from clipboard"
                  accept="application/pdf,.pdf"
                  multiple={false}
                  buttonLabel="Select PDF"
                />
              </div>
            ) : hasResult ? (
              <div className="max-w-2xl mx-auto">
                <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                  <CardContent className="p-3 sm:p-5 space-y-4">
                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                      <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/15 text-primary shrink-0">
                        <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-foreground">Your PDF is ready!</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                          {formatBytes(originalFile?.size ?? 0)} → {formatBytes(resultSize)}
                        </div>
                      </div>
                      <Button
                        onClick={handleDownload}
                        className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                      >
                        <Download className="h-4 w-4" /> Download
                      </Button>
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:gap-3">
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Original</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{formatBytes(originalFile?.size ?? 0)}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Saved</div>
                        <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{formatBytes(resultSize)}</div>
                      </div>
                      <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                        <div className="text-[10px] text-muted-foreground mb-0.5">Attachments</div>
                        <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">
                          {removeAll ? 'removed' : `+${pendingAdds.length}`}
                        </div>
                      </div>
                    </div>
                    <p className="text-[11px] text-center text-muted-foreground">
                      {removeAll
                        ? 'All embedded files were stripped out. The pages look exactly the same.'
                        : `${pendingAdds.length} file${pendingAdds.length === 1 ? ' rides' : 's ride'} along inside the PDF. Open it in Adobe Acrobat or another desktop reader and check the attachments panel.`}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                      <Button variant="outline" onClick={handleReset} className="rounded-full px-5 py-2.5 h-auto">
                        <RotateCw className="h-3.5 w-3.5" /> Start over
                      </Button>
                      <a href="/" className="text-xs sm:text-sm text-muted-foreground hover:text-foreground underline underline-offset-4">Back to home</a>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                <PdfToolNavRail activeHref="/pdf-attachments/" />
                <div ref={drawerWsRef} className={'flex-1 min-w-0 attach-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  <style>{`
                    .attach-workspace button, .attach-workspace div, .attach-workspace canvas, .attach-workspace aside { border-radius: 0 !important; }
                    .attach-workspace { overflow: hidden !important; }
                    .attach-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .attach-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    .attach-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                    .attach-workspace > div > div:first-child,
                    .attach-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    *::-webkit-scrollbar, html::-webkit-scrollbar, body::-webkit-scrollbar, main::-webkit-scrollbar, .attach-workspace *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    *, html, body, main, .attach-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    .attach-workspace [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                    @media (max-width: 1023px) {
                      .pdf-mobile-drawer aside {
                        position: fixed !important; top: 57px !important; right: 0 !important; left: auto !important; bottom: auto !important;
                        width: min(85vw, 360px) !important; height: calc(100dvh - 57px) !important; max-height: calc(100dvh - 57px) !important;
                        border-top: 0 !important; border-left: 1px solid rgba(0, 0, 0, 0.12) !important; z-index: 190 !important;
                        transform: translateX(105%) !important; transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1) !important;
                        will-change: transform !important; box-shadow: -10px 0 34px rgba(0, 0, 0, 0.28) !important;
                      }
                      .pdf-mobile-drawer.drawer-open aside { transform: translateX(0) !important; }
                      .pdf-mobile-drawer.drawer-open .pdf-drawer-back { visibility: hidden !important; }
                      .pdf-mobile-drawer aside > div:first-child { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                      .pdf-drawer-backdrop { animation: pdfBackdropIn 0.15s ease both; will-change: opacity; }
                    }
                    @keyframes pdfBackdropIn { from { opacity: 0; } to { opacity: 1; } }
                  `}</style>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    multiple={false}
                    onChange={handleFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="PDF Attachments"
                    icon={<FolderOpen className="h-5 w-5" />}
                    leftPaneExtras={shortcuts.button}
                    infoText="Attachments ride inside the PDF — pages stay untouched."
                    headerBadge={
                      <button
                        type="button"
                        onClick={handleReset}
                        className="pdf-drawer-back group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                        Back
                      </button>
                    }
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to rounded-none! border-0"
                    actionLabel="Save PDF"
                    onAction={handleSave}
                    isProcessing={isProcessing}
                    actionDisabled={actionDisabled}
                    actionHint={
                      pendingAdds.length > 0 && removeAll
                        ? `${pendingAdds.length} file${pendingAdds.length === 1 ? '' : 's'} will be attached and the old ones removed.`
                        : removeAll
                          ? 'All embedded files will be removed.'
                          : pendingAdds.length > 0
                            ? `${pendingAdds.length} file${pendingAdds.length === 1 ? '' : 's'} will be attached.`
                            : 'Queue files or mark attachments for removal.'
                    }
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0">
                        {/* Live page preview (same-to-same chrome across PDF tools) —
                            clean stage: only the page canvas and the vertical
                            thumbnail rail. Page navigation, document info and the
                            attachments list moved into the settings sidebar. */}
                        <div className="flex-1 min-h-[280px]">
                          <PdfPagePreview
                            file={originalFile}
                            ariaLabel="Page preview of the PDF"
                            nav={false}
                            caption={false}
                            pageNum={previewPage}
                            onPageChange={goToPage}
                            onRendered={(info) => setPageSizePt({ w: info.widthPt, h: info.heightPt })}
                          />
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* DOCUMENT — compact info line (moved off the preview stage) */}
                        <PdfSettingsSection>
                          <div className="flex items-center gap-2.5 min-w-0">
                            <FileText className="h-4 w-4 text-primary shrink-0" />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-foreground truncate" title={originalFile.name}>
                                {originalFile.name}
                              </div>
                              <div className="text-[11px] text-muted-foreground tabular-nums truncate">
                                {formatBytes(originalFile.size)} • {pageCount} page{pageCount === 1 ? '' : 's'}
                                {pageSizePt ? ` • ${Math.round(pageSizePt.w)} × ${Math.round(pageSizePt.h)} pt` : ''}
                              </div>
                            </div>
                          </div>
                        </PdfSettingsSection>

                        {/* PAGE NAVIGATION — 100% synced with the thumbnail rail on the stage */}
                        <PdfSettingsSection label="Page Navigation">
                          <PdfSettingsPageNav
                            page={previewPage}
                            numPages={pageCount > 0 ? pageCount : null}
                            onPageChange={goToPage}
                            disabled={pageCount <= 0}
                          />
                        </PdfSettingsSection>

                        {/* ADD FILES */}
                        <PdfSettingsSection label="Add Files">
                          <div
                            onDrop={handleQueueDrop}
                            onDragOver={handleQueueDragOver}
                            onDragLeave={handleQueueDragLeave}
                            className={
                              'rounded border-2 border-dashed p-4 text-center transition-colors ' +
                              (dragOver ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50')
                            }
                          >
                            <input
                              ref={attachInputRef}
                              type="file"
                              multiple
                              onChange={handleQueueInput}
                              className="hidden"
                              aria-label="Choose files to attach"
                            />
                            <Button
                              type="button"
                              onClick={() => attachInputRef.current?.click()}
                              className="h-11 rounded-xl gap-2"
                              aria-label="Choose files to attach"
                            >
                              <Upload className="h-4 w-4" />
                              Choose files
                            </Button>
                            <p className="mt-2 text-[10px] text-muted-foreground">or drag files here</p>
                          </div>
                        </PdfSettingsSection>

                        {/* ATTACHMENTS — embedded (existing) + queued, interactive */}
                        <PdfSettingsSection label="Attachments">
                          {listing ? (
                            <div className="flex items-center gap-2 py-2">
                              <Loader2 className="h-4 w-4 animate-spin text-primary" />
                              <span className="text-xs text-muted-foreground">Looking inside the PDF…</span>
                            </div>
                          ) : attachments.length === 0 && pendingAdds.length === 0 ? (
                            <p className="text-[11px] text-muted-foreground">No embedded files.</p>
                          ) : (
                            <div className="max-h-72 overflow-y-auto divide-y divide-border/60">
                              {/* Existing embedded attachments (auto-detected on open) */}
                              {attachments.map((a, i) => {
                                const marked = !!removeSelected[a.name];
                                return (
                                  <div
                                    key={`existing-${a.name}-${i}`}
                                    className={'flex items-center gap-2 py-2 ' + (marked || removeAll ? 'opacity-50' : '')}
                                  >
                                    <span className="inline-flex h-6 min-w-[2.6rem] px-1.5 items-center justify-center rounded border border-border bg-muted/60 text-[9px] font-bold uppercase tracking-wider text-muted-foreground shrink-0">
                                      {extBadgeLabel(a.name)}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <div
                                        className={'text-xs font-semibold text-foreground truncate ' + (marked ? 'line-through' : '')}
                                        title={a.name}
                                      >
                                        {a.name}
                                      </div>
                                      <div className="text-[10px] text-muted-foreground">
                                        {a.bytes ? formatBytes(a.size) : 'size unknown — not readable'}
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => downloadAttachment(a)}
                                      disabled={!a.bytes}
                                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-border bg-card text-foreground hover:bg-muted/50 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
                                      aria-label={`Extract and download ${a.name}`}
                                      title="Extract and download"
                                    >
                                      <FileDown className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setRemoveSelected((prev) => ({ ...prev, [a.name]: !prev[a.name] }))}
                                      disabled={removeAll}
                                      className={
                                        'inline-flex h-8 w-8 shrink-0 items-center justify-center border transition-colors disabled:opacity-40 disabled:pointer-events-none cursor-pointer ' +
                                        (marked
                                          ? 'border-red-300 bg-red-500/10 text-red-500'
                                          : 'border-border bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground')
                                      }
                                      aria-label={marked ? `Keep ${a.name} when saving` : `Remove ${a.name} when saving`}
                                      aria-pressed={marked}
                                      title={marked ? 'Marked for removal — click to keep' : 'Remove when saving'}
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                );
                              })}
                              {/* Queued files waiting to be embedded on save */}
                              {pendingAdds.map((q) => (
                                <div key={`queued-${q.id}`} className="flex items-center gap-2 py-2">
                                  <span className="inline-flex h-6 min-w-[2.6rem] px-1.5 items-center justify-center rounded border border-primary/30 bg-primary/5 text-[9px] font-bold uppercase tracking-wider text-primary shrink-0">
                                    {extBadgeLabel(q.customName?.trim() || q.file.name)}
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <div className="text-xs font-semibold text-foreground truncate" title={q.customName?.trim() || q.file.name}>
                                      {q.customName?.trim() || q.file.name}
                                    </div>
                                    <div className="text-[10px] text-muted-foreground">
                                      {formatBytes(q.file.size)} · queued to attach
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => downloadQueuedFile(q)}
                                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-border bg-card text-foreground hover:bg-muted/50 transition-colors cursor-pointer"
                                    aria-label={`Download ${q.file.name}`}
                                    title="Download"
                                  >
                                    <FileDown className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPendingAdds((prev) => prev.filter((x) => x.id !== q.id))}
                                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-border bg-card text-muted-foreground hover:border-red-300 hover:bg-red-500/10 hover:text-red-500 transition-colors cursor-pointer"
                                    aria-label={`Remove ${q.file.name} from the queue`}
                                    title="Remove from queue"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ))}
                              {!listing && readableCount < attachments.length && (
                                <div className="flex items-start gap-2 py-2">
                                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                                  <p className="text-[10px] text-muted-foreground leading-relaxed">
                                    Some files could not be decoded — download unavailable.
                                  </p>
                                </div>
                              )}
                              {pendingHeavy && (
                                <div className="flex items-start gap-2 py-2">
                                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                                  <p className="text-[10px] text-muted-foreground leading-relaxed">
                                    Large attachments ({formatBytes(pendingTotalBytes)} queued) — saving may take longer and the PDF grows accordingly.
                                  </p>
                                </div>
                              )}
                            </div>
                          )}
                        </PdfSettingsSection>

                        {/* REMOVE ALL ATTACHMENTS — switch, auto-disabled with 0 embedded files */}
                        <PdfSettingsSection last>
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-xs font-bold uppercase tracking-wide text-foreground">
                              Remove All Attachments
                            </span>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={removeAll}
                              disabled={attachments.length === 0}
                              onClick={() => setRemoveAll((v) => !v)}
                              className={
                                'relative inline-flex h-6 w-11 shrink-0 items-center transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none ' +
                                (removeAll ? 'bg-primary' : 'bg-muted border border-border')
                              }
                              aria-label="Remove all attachments when saving"
                            >
                              <span
                                className={
                                  'inline-block h-4 w-4 mx-[0.15rem] bg-white shadow-sm transition-transform ' +
                                  (removeAll ? 'translate-x-[1.45rem]' : 'translate-x-0')
                                }
                              />
                            </button>
                          </div>
                          <p className="mt-1.5 text-[11px] text-muted-foreground leading-snug">
                            {attachments.length === 0
                              ? 'Nothing is embedded in this PDF yet.'
                              : removeAll
                                ? 'Every embedded file will be stripped when you save.'
                                : `All ${attachments.length} embedded file${attachments.length === 1 ? '' : 's'} will be stripped when you save.`}
                          </p>
                        </PdfSettingsSection>

                      </div>
                    }
                  />
                  {/* ── Mobile-only settings drawer controls (desktop lg+ uses inline sidebar) ── */}
                  <div
                    ref={backdropRef}
                    className="pdf-drawer-backdrop lg:hidden fixed inset-0 top-[57px] z-[180] bg-black/45"
                    style={{ display: settingsOpen ? 'block' : 'none' }}
                    onClick={closeSettingsNow}
                    aria-hidden="true"
                  />
                  <button
                    ref={closeBtnRef}
                    type="button"
                    onClick={closeSettingsNow}
                    className="lg:hidden fixed top-[68px] right-3 z-[200] inline-flex h-9 w-9 items-center justify-center rounded-full bg-card/95 dark:bg-slate-800/95 text-foreground dark:text-slate-200 shadow-lg border border-border dark:border-slate-700"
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
                    className="lg:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-lg active:scale-95 transition-transform"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><circle cx="9" cy="6" r="2.2" /><line x1="4" y1="12" x2="20" y2="12" /><circle cx="15" cy="12" r="2.2" /><line x1="4" y1="18" x2="20" y2="18" /><circle cx="7" cy="18" r="2.2" /></svg>
                    Settings
                  </button>
                  {shortcuts.modal}
                </div>
              </div>
            )}
          </div>
        </section>

        {!originalFile && (
          <>
            <FeatureList title="The Best Free PDF Attachments Tool" features={FEATURE_CARDS} band="light" />

            <HowItWorksSteps title="Three Steps to Handled Attachments" steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />

            <UseCaseList title="Who Uses PDF Attachments?" useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />
          </>
        )}

        {/* SECTION: DEEP GUIDE — six-part capability block, sits ABOVE the FAQ (guide/FAQ/More-Tools untouched) */}
        <ToolDeepGuide content={PDF_DEEP_GUIDE['/pdf-attachments/']} />

        <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />

        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Manage PDF Attachments?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              List, download, attach or strip embedded files. Free, no signup, no watermark. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <FolderOpen className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-links/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Link Editor</a>{' · '}
              <a href="/pdf-bookmarks/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Bookmarks</a>{' · '}
              <a href="/pdf-grayscale/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Grayscale</a>{' · '}
              <a href="/pdf-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Viewer</a>
            </div>
          </div>
        </section>

        {!originalFile && <RelatedPdfTools currentHref="/pdf-attachments/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
