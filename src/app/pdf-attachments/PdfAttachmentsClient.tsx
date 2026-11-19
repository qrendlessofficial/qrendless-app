'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PdfToolWorkspace, PdfOptionItem } from '@/components/shared/PdfToolWorkspace';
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
  Settings2,
  FileDown,
  ArrowRight,
  ArrowLeft,
  Trash2,
  Loader2,
  CheckCircle2,
  RotateCw,
  AlertTriangle,
  Layers,
  Plus,
} from '@/components/shared/sprite-icons';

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

  // Attachment state
  const [attachments, setAttachments] = useState<AttachmentEntry[]>([]);
  const [listing, setListing] = useState(false);
  const [pendingAdds, setPendingAdds] = useState<QueuedFile[]>([]);
  const [removeAll, setRemoveAll] = useState(false);
  // PDFCraft parity: remove single attachments by name and edit their description.
  const [removeSelected, setRemoveSelected] = useState<Record<string, boolean>>({});
  const [descEdits, setDescEdits] = useState<Record<string, string>>({});

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachInputRef = useRef<HTMLInputElement>(null);
  const resultUrlRef = useRef<string | null>(null);
  const fileBytesRef = useRef<Uint8Array | null>(null);
  const dlUrlRef = useRef<string | null>(null);
  const idRef = useRef(1);

  const originalFile = files[0] ?? null;

  const openSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    setSettingsOpen(true);
  };
  const closeSettingsNow = () => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    setSettingsOpen(false);
  };

  useEffect(() => {
    if (files.length === 0 || hasResult) setSettingsOpen(false);
  }, [files.length, hasResult]);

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
    setListing(true);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    (async () => {
      try {
        const buf = await pdfs[0].arrayBuffer();
        const bytes = new Uint8Array(buf);
        fileBytesRef.current = bytes;

        // Primary lister: pdf.js getAttachments()
        const pdfjsLib = await import('pdfjs-dist');
        if (pdfjsLib.GlobalWorkerOptions) pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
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

  // Queue files to attach (any type allowed)
  const queueFiles = useCallback((newFiles: FileList | File[]) => {
    const arr = Array.from(newFiles);
    if (arr.length === 0) return;
    setPendingAdds((prev) => [...prev, ...arr.map((file) => ({ id: idRef.current++, file }))]);
    setError(null);
  }, []);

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

  // ─── Save PDF: strip (optional), then attach queued files ──────────────────
  const individualRemovals = Object.values(removeSelected).some(Boolean);
  const descriptionEdits = Object.entries(descEdits).filter(([, v]) => v.trim().length > 0);
  const hasChanges = pendingAdds.length > 0 || removeAll || individualRemovals || descriptionEdits.length > 0;
  const actionDisabled = isProcessing || !originalFile || pageCount <= 0 || !hasChanges;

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

      // 2) Adds — embed every queued file
      for (const q of pendingAdds) {
        const bytes = new Uint8Array(await q.file.arrayBuffer());
        const attachName = q.customName?.trim() || q.file.name;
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
  }, [originalFile, pageCount, removeAll, pendingAdds, removeSelected, descEdits, individualRemovals]);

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
  }, [resetResult]);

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
              <div className="max-w-3xl mx-auto">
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
                    infoText="Attachments ride along inside the PDF — the pages never change. Everything happens in your browser."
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
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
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
                            : 'Queue files on the right, or mark attachments for removal.'
                    }
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                        <div className="max-w-md mx-auto w-full space-y-3 py-2">
                          {/* File card */}
                          <div className="rounded border border-border/60 bg-card p-4 space-y-2">
                            <div className="flex items-center gap-2">
                              <FileText className="h-5 w-5 text-primary shrink-0" />
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-foreground truncate">{originalFile.name}</div>
                                <div className="text-[11px] text-muted-foreground">
                                  {formatBytes(originalFile.size)} · {pageCount} page{pageCount === 1 ? '' : 's'}
                                  {attachments.length > 0 ? ` · ${attachments.length} embedded file${attachments.length === 1 ? '' : 's'}` : ''}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Embedded files list */}
                          <div className="rounded border border-border/60 bg-card p-4">
                            <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-2">
                              Embedded Files ({attachments.length})
                            </div>
                            {listing ? (
                              <div className="flex items-center gap-2 py-3">
                                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                                <span className="text-xs text-muted-foreground">Looking inside the PDF…</span>
                              </div>
                            ) : attachments.length === 0 ? (
                              <p className="text-[11px] text-muted-foreground py-2 leading-relaxed">
                                No embedded files in this PDF. Queue files on the right to attach some.
                              </p>
                            ) : (
                              <div className="max-h-72 overflow-y-auto divide-y divide-border/60">
                                {attachments.map((a, i) => (
                                  <div key={`${a.name}-${i}`} className="py-2">
                                    <div className="flex items-center gap-2">
                                      <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                                      <div className="min-w-0 flex-1">
                                        <div className="text-xs font-semibold text-foreground truncate" title={a.name}>{a.name}</div>
                                        <div className="text-[10px] text-muted-foreground">
                                          {a.bytes ? formatBytes(a.size) : 'size unknown — not readable'}
                                          {a.source === 'annotation' ? ' · page comment attachment' : ''}
                                          {a.description ? ` · ${a.description}` : ''}
                                        </div>
                                      </div>
                                      {/* PDFCraft parity: delete this one attachment */}
                                      <label className="flex items-center gap-1.5 shrink-0 cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={!!removeSelected[a.name]}
                                          disabled={removeAll}
                                          onChange={(e) => setRemoveSelected((prev) => ({ ...prev, [a.name]: e.target.checked }))}
                                          className="h-4 w-4 accent-[var(--primary)]"
                                          aria-label={`Remove ${a.name} when saving`}
                                        />
                                        <span className="text-[10px] text-muted-foreground">Remove</span>
                                      </label>
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="h-9 px-3 text-xs gap-1.5 shrink-0"
                                        disabled={!a.bytes}
                                        onClick={() => downloadAttachment(a)}
                                        aria-label={`Download ${a.name}`}
                                      >
                                        <FileDown className="h-3.5 w-3.5" />
                                        Download
                                      </Button>
                                    </div>
                                    {/* PDFCraft parity: attachment_edit — change the description */}
                                    <input
                                      type="text"
                                      value={descEdits[a.name] ?? a.description ?? ''}
                                      disabled={removeAll || !!removeSelected[a.name]}
                                      onChange={(e) => setDescEdits((prev) => ({ ...prev, [a.name]: e.target.value }))}
                                      placeholder="Description shown in the reader's attachments panel (optional)"
                                      className="mt-1.5 h-8 w-full rounded border border-border/60 bg-background px-2 text-[11px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
                                      aria-label={`Description for ${a.name}`}
                                    />
                                  </div>
                                ))}
                              </div>
                            )}
                            {!listing && attachments.length > 0 && readableCount < attachments.length && (
                              <div className="flex items-start gap-2 mt-2 rounded border border-amber-500/40 bg-amber-500/5 p-2.5">
                                <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                                <p className="text-[10px] text-muted-foreground leading-relaxed">
                                  Some embedded files use an unusual encoding and could not be decoded in your browser. Their names are listed, but they cannot be downloaded here.
                                </p>
                              </div>
                            )}
                          </div>

                          {/* Queue of files to attach */}
                          {pendingAdds.length > 0 && (
                            <div className="rounded border border-border/60 bg-card p-4">
                              <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-2">
                                Queued to Attach ({pendingAdds.length})
                              </div>
                              <div className="max-h-56 overflow-y-auto divide-y divide-border/60">
                                {pendingAdds.map((q) => (
                                  <div key={q.id} className="py-2">
                                    <div className="flex items-center gap-2">
                                      <Plus className="h-4 w-4 text-primary shrink-0" />
                                      <div className="min-w-0 flex-1">
                                        <div className="text-xs font-semibold text-foreground truncate" title={q.customName?.trim() || q.file.name}>{q.customName?.trim() || q.file.name}</div>
                                        <div className="text-[10px] text-muted-foreground">{formatBytes(q.file.size)}</div>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => setPendingAdds((prev) => prev.filter((x) => x.id !== q.id))}
                                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-colors"
                                        aria-label={`Remove ${q.file.name} from the queue`}
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </button>
                                    </div>
                                    {/* PDFCraft attachment_add parity: custom name and description */}
                                    <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                                      <input
                                        type="text"
                                        value={q.customName ?? ''}
                                        onChange={(e) =>
                                          setPendingAdds((prev) => prev.map((x) => (x.id === q.id ? { ...x, customName: e.target.value } : x)))
                                        }
                                        placeholder={`Name in the PDF (${q.file.name})`}
                                        className="h-8 rounded border border-border/60 bg-background px-2 text-[11px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
                                        aria-label={`Attachment name for ${q.file.name}`}
                                      />
                                      <input
                                        type="text"
                                        value={q.description ?? ''}
                                        onChange={(e) =>
                                          setPendingAdds((prev) => prev.map((x) => (x.id === q.id ? { ...x, description: e.target.value } : x)))
                                        }
                                        placeholder="Description (optional)"
                                        className="h-8 rounded border border-border/60 bg-background px-2 text-[11px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50"
                                        aria-label={`Description for ${q.file.name}`}
                                      />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="flex flex-col h-full min-h-0 overflow-y-auto p-3 sm:p-4 gap-4">
                        {/* ADD FILES */}
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground">Add Files</div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 mb-2">
                            Any file type can ride along inside the PDF — spreadsheets, XML, images, ZIPs.
                          </p>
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
                        </div>

                        {/* REMOVE */}
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Remove Attachments</div>
                          <PdfOptionItem
                            title="Remove all attachments"
                            subtitle="Strips every embedded file out when you save. Pages stay untouched."
                            selected={removeAll}
                            onClick={() => setRemoveAll((v) => !v)}
                          />
                        </div>

                        <div className="flex items-start gap-2 rounded border border-border/60 bg-muted/40 p-3">
                          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                          <p className="text-[11px] text-muted-foreground leading-relaxed">
                            Readers like Adobe Acrobat show embedded files in the attachments side panel. Some minimal mobile viewers skip them.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={openSettingsNow}
                          className="lg:hidden fixed bottom-20 right-4 z-[180] inline-flex items-center gap-1.5 rounded-full bg-primary text-primary-foreground px-4 py-2.5 text-sm font-semibold shadow-lg"
                        >
                          <Settings2 className="h-4 w-4" /> Settings
                        </button>
                      </div>
                    }
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {!originalFile && (
          <>
            <section className="bg-background">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-6xl mx-auto">
                  {FEATURE_CARDS.map((f, i) => (
                    <Card key={i} className="border-border/40">
                      <CardContent className="p-4 sm:p-5">
                        <div className={`inline-flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br ${f.color} text-white mb-3`}>
                          <f.icon className="h-5 w-5" />
                        </div>
                        <h3 className="text-sm font-bold text-foreground mb-1">{f.title}</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </section>

            <section className="bg-muted/20">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="max-w-6xl mx-auto">
                  <div className="text-center mb-6 sm:mb-10">
                    <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">How It Works</div>
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Three Steps to Handled Attachments</h2>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {HOW_IT_WORKS.map((s, i) => (
                      <div key={i} className="rounded-lg border border-border/40 bg-card p-4 sm:p-5">
                        <s.icon className="h-6 w-6 text-primary mb-3" />
                        <h3 className="text-sm font-bold text-foreground mb-1.5">{s.title}</h3>
                        <p className="text-xs sm:text-[13px] text-muted-foreground leading-relaxed">{s.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <section className="bg-background">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="max-w-6xl mx-auto">
                  <div className="text-center mb-6 sm:mb-10">
                    <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Use Cases</div>
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Who Uses PDF Attachments?</h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {USE_CASES.map((u, i) => (
                      <div key={i} className="rounded-lg border border-border/40 bg-card p-4">
                        <u.icon className="h-5 w-5 text-primary mb-2" />
                        <h3 className="text-sm font-bold text-foreground mb-1">{u.name}</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed">{u.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Common Questions</h2>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-sm sm:text-base font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[13px] sm:text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Manage PDF Attachments?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              List, download, attach or strip embedded files. Free, no signup, no watermark. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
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
