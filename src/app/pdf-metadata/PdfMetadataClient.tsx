'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  UploadCloud,
  Download,
  Loader2,
  Shield,
  Globe,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  Settings2,
  FileDown,
  Check,
  Tag,
  Calendar,
  User,
  Pencil,
  Info,
  Lock,
  Briefcase,
  CheckCircle2,
  RotateCw,
} from '@/components/shared/sprite-icons';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request (all 4 stat entries:
// "7 Editable Fields", "100% Browser-Based", "No Sign-up Needed", "See PDF Info"
// were listed for removal). The STATS BAR section that rendered them was also
// removed below to avoid an empty bar.

const FEATURE_CARDS = [
  { icon: Pencil, title: 'Edit 7 Fields', desc: 'Change title, author, subject, keywords, creator, producer, and creation date. All fields editable. Empty a field to clear it from the PDF.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf-lib reads and writes the metadata inside your browser. No uploads, no tracking, no copies.', color: 'from-primary to-primary' },
  { icon: Info, title: 'See PDF Info', desc: 'Page count, file size, PDF version, and encrypted status are shown read-only so you know exactly what file you are working with.', color: 'from-amber-600 to-amber-500' },
  { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Edit PDF metadata on the go.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Tag, name: 'Fix Document Titles', desc: 'The title bar in your PDF viewer shows the wrong name. Edit the Title field so the right name shows up in browser tabs and reader windows.' },
  { icon: User, name: 'Set the Author', desc: 'Add or fix the author name on a report, an invoice, or a paper so the right person is credited in PDF info panels and search results.' },
  { icon: Tag, name: 'Add Keywords', desc: 'Add search keywords to a PDF so other people can find it later in their own PDF library, their cloud drive, or their search tool.' },
  { icon: Calendar, name: 'Fix Creation Date', desc: 'A scanned or exported PDF sometimes has a wrong creation date. Set the right date so it sorts the right way in your file browser.' },
  { icon: Briefcase, name: 'Work Documents', desc: 'Add subject and creator info to contracts, invoices, and slide decks so your team can see the right context in file properties.' },
  { icon: Shield, name: 'Clear Private Info', desc: 'Some PDFs leak the original author or app name. Empty those fields to make the file more private before sharing it online.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. Any PDF file works. Your file never leaves your device.' },
  { icon: Settings2, title: '2. Edit the Fields', desc: 'The tool shows the current metadata in editable text fields. Change what you want — title, author, subject, keywords, creator, producer, or creation date.' },
  { icon: FileDown, title: '3. Update and Download', desc: 'Click "Update Metadata". pdf-lib writes the new info inside the PDF. Then click "Download" to save the updated PDF to your device.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF metadata editor free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Edit one PDF or a hundred — same free price forever.' },
  { q: 'How does the PDF metadata editor work?', a: 'The tool loads your PDF inside your browser using pdf-lib. It reads the current metadata (title, author, subject, keywords, creator, producer, creation date) and shows it in editable fields. You change the fields you want, click Update Metadata, and pdf-lib writes the new info back into the PDF. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All metadata reading and writing happens inside your browser using pdf-lib. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'What metadata fields can I edit?', a: 'You can edit the title, author, subject, keywords (comma-separated), creator, producer, and creation date. The tool also shows read-only info: page count, file size, PDF version, and whether the PDF is encrypted.' },
  { q: 'What is the difference between Creator and Producer?', a: 'Creator is the original app that made the PDF (like "Microsoft Word" or "Adobe InDesign"). Producer is the library or engine that wrote the PDF file (like "pdf-lib" or "Adobe PDF Library"). Both are text fields that you can change to anything you like.' },
  { q: 'How do I format the keywords?', a: 'Type keywords as a comma-separated list, like "invoice, 2025, q1, finance". The tool splits on commas and saves each item as one keyword. Extra spaces around each item are trimmed automatically.' },
  { q: 'Can I clear metadata to make a PDF more private?', a: 'Yes. Delete the text in any field you want to clear, then click Update Metadata. Empty fields are saved as empty strings. To also strip Producer and Creator, our PDF Compressor tool has an Extreme mode that removes these automatically.' },
  { q: 'Can I edit metadata on a password-protected PDF?', a: 'No. The tool cannot open or write to password-protected PDFs. Remove the password in your PDF reader first, save a copy without a password, and then edit the metadata on that copy here.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Format a JS Date for a <input type="datetime-local"> value (YYYY-MM-DDTHH:mm, local time)
function dateToInputValue(d: Date | null | undefined): string {
  if (!d) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// ─── XMP fallback read (PDFCraft organize/src/xmp.rs parity) ────────────────
// Files can state Title, Author, Subject, Keywords, Creator or Producer only in
// their XMP packet (dc:title, dc:creator, dc:description, pdf:Keywords,
// xmp:CreatorTool, pdf:Producer). Read those when /Info has no value.
function xmlUnescape(s: string): string {
  return s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

/** Read one XMP property: attribute form, simple element form, or the first rdf:li inside it. */
function xmpValue(xmp: string, name: string): string | undefined {
  const attr = xmp.match(new RegExp(`\\s${name}="([^"]*)"`));
  if (attr) return xmlUnescape(attr[1]);
  const open = xmp.match(new RegExp(`<${name}(\\s[^>]*)?/?>`));
  if (!open || open.index === undefined) return undefined;
  if (open[0].endsWith('/>')) return '';
  const start = open.index + open[0].length;
  const close = xmp.indexOf(`</${name}>`, start);
  if (close < 0) return undefined;
  const inner = xmp.slice(start, close);
  const li = inner.match(/<rdf:li[^>]*>([\s\S]*?)<\/rdf:li>/);
  const text = li ? li[1] : inner;
  return xmlUnescape(text.replace(/<[^>]*>/g, '').trim());
}

/** Decode the document's XMP packet to text, or null when there is none. */
interface PdfLibCore {
  PDFDict: typeof import('pdf-lib').PDFDict;
  PDFName: typeof import('pdf-lib').PDFName;
  PDFRawStream: typeof import('pdf-lib').PDFRawStream;
  decodePDFRawStream: typeof import('pdf-lib').decodePDFRawStream;
}

function readXmpPacket(pdfDoc: import('pdf-lib').PDFDocument, core: PdfLibCore): string | null {
  try {
    const root = pdfDoc.context.lookupMaybe(pdfDoc.context.trailerInfo.Root, core.PDFDict);
    if (!root) return null;
    const metaObj = root.get(core.PDFName.of('Metadata'));
    if (!metaObj) return null;
    const resolved = pdfDoc.context.lookup(metaObj);
    if (!(resolved instanceof core.PDFRawStream)) return null;
    const stream = resolved;
    let bytes: Uint8Array;
    try {
      bytes = core.decodePDFRawStream(stream).decode();
    } catch {
      bytes = stream.getContents();
    }
    // BOM sniffing: XMP packets are UTF-8 or UTF-16.
    if (bytes.length >= 2 && ((bytes[0] === 0xfe && bytes[1] === 0xff) || (bytes[0] === 0xff && bytes[1] === 0xfe))) {
      return new TextDecoder('utf-16').decode(bytes);
    }
    return new TextDecoder('utf-8').decode(bytes);
  } catch {
    return null;
  }
}

interface MetaState {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  creationDate: string; // datetime-local input value
  modificationDate: string; // datetime-local input value (PDFCraft ModDate)
  trapped: string; // '' (not set) | 'True' | 'False' | 'Unknown' (PDFCraft Trapped)
}

interface ReadOnlyInfo {
  pageCount: number;
  fileSize: number;
  pdfVersion: string;
  isEncrypted: boolean;
  hasXmp: boolean;
}

// A custom document property (PDFCraft: /Info entries beyond the standard ones).
interface CustomProp {
  name: string;
  value: string;
}

// The document-information entries the PDF spec names (ISO 32000-2 table 349).
// Every other text entry is a custom property, as PDFCraft's STANDARD_INFO_KEYS lists.
const STANDARD_INFO_KEYS = ['Title', 'Author', 'Subject', 'Keywords', 'Creator', 'Producer', 'CreationDate', 'ModDate', 'Trapped'];

const EMPTY_META: MetaState = {
  title: '',
  author: '',
  subject: '',
  keywords: '',
  creator: '',
  producer: '',
  creationDate: '',
  modificationDate: '',
  trapped: '',
};

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfMetadataClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [meta, setMeta] = useState<MetaState>(EMPTY_META);
  const [readOnly, setReadOnly] = useState<ReadOnlyInfo | null>(null);
  // Custom document properties (PDFCraft Document Properties ▸ Custom parity).
  const [custom, setCustom] = useState<CustomProp[]>([]);
  // When set, Save Metadata deletes every /Info entry (standard, dates and custom).
  const [wipe, setWipe] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [updatedOnce, setUpdatedOnce] = useState<boolean>(false);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [rotations, setRotations] = useState<Record<number, number>>({}); // card rotate buttons — bake into the output (same-to-same with Merge PDF)
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false); // mobile-only settings drawer (same pattern as Merge PDF)
  // Instant drawer response: flip the drawer DOM synchronously in the tap frame.
  // React's async commit (measured ~40ms desktop dev; 100-300ms on phones) must
  // never delay the first animation frame. State stays the source of truth — the
  // re-render that follows writes the exact same values, so DOM and state agree.
  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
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
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultBlobUrlRef = useRef<string | null>(null);

  const originalFile = files[0] ?? null;
  const originalSize = files.reduce((s, f) => s + f.size, 0);

  // Auto-close the mobile settings drawer whenever the workspace leaves the files state
  useEffect(() => {
    if (!originalFile || resultBlobUrl) setSettingsOpen(false);
  }, [originalFile, resultBlobUrl]);

  useEffect(() => { resultBlobUrlRef.current = resultBlobUrl; }, [resultBlobUrl]);
  useEffect(() => {
    return () => {
      if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    };
  }, []);

  // ─── Add files (bulk support — append to array) ───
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
      setError('Please pick PDF files (.pdf).');
      return;
    }
    setError(null);
    setIsReading(false);
    setIsProcessing(false);
    setProgress(0);
    setResultBlobUrl(null);
    setResultSize(0);
    setMeta(EMPTY_META);
    setReadOnly(null);
    setCustom([]);
    setWipe(false);
    setUpdatedOnce(false);
    setPageCount(null);
    setRotations({});
    if (resultBlobUrlRef.current?.startsWith('blob:')) {
      URL.revokeObjectURL(resultBlobUrlRef.current);
      resultBlobUrlRef.current = null;
    }
    setFiles((prev) => [...prev, ...pdfs]);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  }, []);

  // ─── Load the first PDF + read metadata (100% browser-based) ───
  useEffect(() => {
    if (!originalFile) return;
    let cancelled = false;
    setIsReading(true);
    setProgress(0);
    (async () => {
      try {
        const { PDFDocument } = await import('pdf-lib');
        if (!cancelled) setProgress(40);
        const arrayBuffer = await originalFile.arrayBuffer();
        const bytes = new Uint8Array(arrayBuffer);

        // Read-only: PDF version (first bytes look like "%PDF-1.x")
        let version = 'PDF 1.x';
        const head = bytes.slice(0, 8);
        const headStr = Array.from(head).map((b) => String.fromCharCode(b)).join('');
        const vMatch = headStr.match(/^%PDF-(\d+\.\d+)/);
        if (vMatch) version = `PDF ${vMatch[1]}`;

        // Read-only: encrypted? pdf-lib exposes the trailer's /Encrypt flag
        // (checking the loaded doc scans the REAL trailer — the old approach
        // scanned only the first 1 MB and missed /Encrypt in files whose
        // trailer sits past that mark).
        const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const isEncrypted = pdfDoc.isEncrypted;
        if (!cancelled) setProgress(75);

        // Read the raw /Info dictionary for Trapped and the custom properties
        // (PDFCraft reads the same entries; custom ones are /Info entries the spec
        // does not name, listed as text values only).
        const { PDFName: PName, PDFString: PString, PDFHexString: PHexString, PDFDict: PDict, PDFRawStream, decodePDFRawStream } = await import('pdf-lib');
        const infoDict = pdfDoc.context.lookupMaybe(pdfDoc.context.trailerInfo.Info, PDict);
        let trapped = '';
        const customProps: CustomProp[] = [];
        if (infoDict) {
          const trappedObj = infoDict.get(PName.of('Trapped'));
          if (trappedObj instanceof PName) {
            const t = trappedObj.asString();
            if (t === 'True' || t === 'False' || t === 'Unknown') trapped = t;
          }
          for (const [k, v] of infoDict.entries()) {
            const name = k.asString();
            if (STANDARD_INFO_KEYS.includes(name)) continue;
            if (!(v instanceof PString) && !(v instanceof PHexString)) continue;
            const value = v.decodeText().replace(/^[\0\s]+|[\0\s]+$/g, '');
            if (!value || customProps.length >= 256) continue;
            customProps.push({ name, value });
          }
        }

        const title = (await pdfDoc.getTitle()) ?? '';
        const author = (await pdfDoc.getAuthor()) ?? '';
        const subject = (await pdfDoc.getSubject()) ?? '';
        const keywordsArr = (await pdfDoc.getKeywords());
        const keywords = Array.isArray(keywordsArr)
          ? keywordsArr.join(', ')
          : ((keywordsArr as unknown as string) ?? '');
        const creator = (await pdfDoc.getCreator()) ?? '';
        const producer = (await pdfDoc.getProducer()) ?? '';
        const creation = await pdfDoc.getCreationDate();
        const modification = await pdfDoc.getModificationDate();

        // PDFCraft parity (organize/src/lib.rs): a file can state Title, Author,
        // Subject, Keywords, Creator or Producer only in its XMP packet. Read it
        // when the /Info entry is missing or blank.
        const xmpPacket = readXmpPacket(pdfDoc, { PDFDict: PDict, PDFName: PName, PDFRawStream, decodePDFRawStream });
        const fallback = (value: string, name: string): string => {
          if (value.trim().length > 0) return value;
          return xmpPacket ? (xmpValue(xmpPacket, name) ?? '') : '';
        };
        const xmpTitle = fallback(title, 'dc:title');
        const xmpAuthor = fallback(author, 'dc:creator');
        const xmpSubject = fallback(subject, 'dc:description');
        const xmpKeywords = fallback(keywords, 'pdf:Keywords');
        const xmpCreator = fallback(creator, 'xmp:CreatorTool');
        const xmpProducer = fallback(producer, 'pdf:Producer');

        if (cancelled) return;
        setMeta({
          title: xmpTitle,
          author: xmpAuthor,
          subject: xmpSubject,
          keywords: xmpKeywords,
          creator: xmpCreator,
          producer: xmpProducer,
          creationDate: dateToInputValue(creation ?? null),
          modificationDate: dateToInputValue(modification ?? null),
          trapped,
        });
        setCustom(customProps);
        setReadOnly({
          pageCount: pdfDoc.getPageCount(),
          fileSize: originalFile.size,
          pdfVersion: version,
          isEncrypted,
          hasXmp: xmpPacket !== null,
        });
        setPageCount(pdfDoc.getPageCount());
        setProgress(100);
      } catch (err) {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : String(err);
        if (/encrypted|password/i.test(message)) {
          setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
        } else {
          setError(`Could not read that PDF: ${message}`);
        }
      } finally {
        if (!cancelled) setIsReading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [originalFile]);

  // ─── Render first page of EACH uploaded PDF to its own canvas ───
  useEffect(() => {
    let cancelled = false;
    async function renderAllPreviews() {
      if (files.length === 0) return;
      try {
        const pdfjs = await import('pdfjs-dist');
        // @ts-expect-error – worker URL is fine at runtime
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        for (let i = 0; i < files.length; i += 1) {
          if (cancelled) return;
          const f = files[i];
          const canvas = (i === 0 && files.length === 1)
            ? previewCanvasRef.current
            : document.querySelector<HTMLCanvasElement>(`canvas[data-file-idx="${i}"]`);
          if (!canvas) continue;
          try {
            const buf = await f.arrayBuffer();
            const doc = await pdfjs.getDocument({ data: buf }).promise;
            if (cancelled) return;
            const page = await doc.getPage(1);
            const ctx = canvas.getContext('2d');
            if (!ctx || cancelled) continue;
            const targetWidth = 120;
            const viewportBase = page.getViewport({ scale: 1 });
            const scale = targetWidth / viewportBase.width;
            const viewport = page.getViewport({ scale });
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            canvas.style.maxWidth = '100%';
            canvas.style.maxHeight = '100%';
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvasContext: ctx, viewport }).promise;
          } catch {
            // skip files that fail to render
          }
        }
      } catch {
        // pdfjs failed to load
      }
    }
    renderAllPreviews();
    return () => { cancelled = true; };
  }, [files]);

  // ─── File input + drag/drop + paste handlers ───
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) addFiles(e.target.files);
    e.target.value = '';
  }, [addFiles]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) addFiles(e.dataTransfer.files);
  }, [addFiles]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  // Paste from clipboard (window-level listener)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const pasted: File[] = [];
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        if (it.kind === 'file') {
          const file = it.getAsFile();
          if (file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
            pasted.push(file);
          }
        }
      }
      if (pasted.length > 0) {
        addFiles(pasted);
        e.preventDefault();
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [addFiles]);

  // ─── Update metadata (pdf-lib) ───
  const handleUpdate = useCallback(async () => {
    if (!originalFile || isReading) return; // never write while fields are still being read in
    setError(null);
    setIsProcessing(true);
    setProgress(10);
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    try {
      const { PDFDocument, PDFName, PDFDict, PDFHexString, degrees } = await import('pdf-lib');
      setProgress(25);
      const arrayBuffer = await originalFile.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      if (pdfDoc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      // Card rotate buttons bake into the output — same-to-same with Merge PDF:
      // the preview Rotate spins the card AND the saved PDF keeps that rotation.
      const cardRotation = ((rotations[0] ?? 0) % 360 + 360) % 360;
      if (cardRotation !== 0) {
        for (const pg of pdfDoc.getPages()) {
          pg.setRotation(degrees((pg.getRotation().angle + cardRotation) % 360));
        }
      }
      setProgress(55);

      pdfDoc.setTitle(meta.title);
      pdfDoc.setAuthor(meta.author);
      pdfDoc.setSubject(meta.subject);

      const kwList = meta.keywords
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      pdfDoc.setKeywords(kwList);

      pdfDoc.setCreator(meta.creator);
      pdfDoc.setProducer(meta.producer);

      if (meta.creationDate) {
        const d = new Date(meta.creationDate);
        if (!isNaN(d.getTime())) {
          pdfDoc.setCreationDate(d);
        }
      } else {
        // Clear the date by DELETING the CreationDate entry from the Info
        // dictionary. Writing epoch 1970 (new Date(0)) would leave a fake
        // "1970-01-01" date in the file instead of removing the entry.
        const infoDict = pdfDoc.context.lookupMaybe(pdfDoc.context.trailerInfo.Info, PDFDict);
        if (infoDict) {
          infoDict.delete(PDFName.of('CreationDate'));
        }
      }

      // Modification date (PDFCraft ModDate): same write/clear pattern.
      if (meta.modificationDate) {
        const md = new Date(meta.modificationDate);
        if (!isNaN(md.getTime())) {
          pdfDoc.setModificationDate(md);
        }
      } else {
        const infoDict = pdfDoc.context.lookupMaybe(pdfDoc.context.trailerInfo.Info, PDFDict);
        if (infoDict) {
          infoDict.delete(PDFName.of('ModDate'));
        }
      }

      // Trapped (a standard /Info entry holding a name: True, False or Unknown).
      const infoDictForMeta = pdfDoc.context.lookupMaybe(pdfDoc.context.trailerInfo.Info, PDFDict);
      if (infoDictForMeta) {
        if (meta.trapped === 'True' || meta.trapped === 'False' || meta.trapped === 'Unknown') {
          infoDictForMeta.set(PDFName.of('Trapped'), PDFName.of(meta.trapped));
        } else {
          infoDictForMeta.delete(PDFName.of('Trapped'));
        }
      }

      // Custom document properties (PDFCraft doc_set_info parity): a name the spec
      // does not use, checked as PDFCraft checks it; an empty value removes the entry.
      for (const prop of custom) {
        const name = prop.name.trim();
        if (!name) continue; // rows without a name are skipped
        const bad = name.length > 127 || Array.from(name).some((ch) => /[\s\p{C}]/u.test(ch) || '()<>[]{}/%#'.includes(ch));
        if (bad || STANDARD_INFO_KEYS.includes(name)) {
          throw new Error(`"${name}" is not a valid custom property name. Use a unique name of at most 127 characters with no spaces or delimiters like ( ) < > [ ] { } / % #.`);
        }
        const infoDict = pdfDoc.context.lookupMaybe(pdfDoc.context.trailerInfo.Info, PDFDict);
        if (!infoDict) continue;
        if (prop.value.trim().length > 0) {
          infoDict.set(PDFName.of(name), PDFHexString.fromText(prop.value.trim()));
        } else {
          infoDict.delete(PDFName.of(name));
        }
      }

      // Remove every /Info entry (PDFCraft's metadata removal): standard entries,
      // both dates and every custom property.
      if (wipe) {
        const infoDict = pdfDoc.context.lookupMaybe(pdfDoc.context.trailerInfo.Info, PDFDict);
        if (infoDict) {
          for (const key of infoDict.keys()) {
            infoDict.delete(key);
          }
        }
      }

      setProgress(75);
      const outBytes = await pdfDoc.save();
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setResultBlobUrl(url);
      resultBlobUrlRef.current = url;
      setResultSize(blob.size);
      setProgress(100);
      setUpdatedOnce(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not update that PDF: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [originalFile, meta, custom, wipe, isReading, rotations]);

  // ─── Download the result ───
  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !originalFile) return;
    const link = document.createElement('a');
    const baseName = originalFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-metadata.pdf`;
    link.href = resultBlobUrl;
    link.click();
  }, [resultBlobUrl, originalFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    resultBlobUrlRef.current = null;
    setFiles([]);
    setMeta(EMPTY_META);
    setReadOnly(null);
    setCustom([]);
    setWipe(false);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setError(null);
    setUpdatedOnce(false);
    setIsProcessing(false);
    setIsReading(false);
    setPageCount(null);
    setRotations({});
  }, []);

  // ─── Remove a single file from the bulk list ───
  const removeFile = useCallback((idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  // ─── Custom property rows (PDFCraft Document Properties ▸ Custom parity) ───
  const updateCustom = useCallback((idx: number, patch: Partial<CustomProp>) => {
    setCustom((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  }, []);
  const addCustom = useCallback(() => {
    setCustom((prev) => [...prev, { name: '', value: '' }]);
  }, []);
  const removeCustom = useCallback((idx: number) => {
    setCustom((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (gold-standard small-size pattern from PDF Compressor)
            ═══════════════════════════════════════════════════════════════════ */}
        {!originalFile && (
          <PdfToolHero
            icon={<Pencil className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="Free PDF Metadata Editor"
            tagline="Edit the title, author, subject, keywords, creator, producer, and creation date of any PDF. See page count, file size, PDF version, and encrypted status. 100% browser-based — your PDF never leaves your device."
          />
        )}

        {/* SECTION 2: STATS BAR removed — all 4 stat entries (7 Editable Fields,
            100% Browser-Based, No Sign-up Needed, See PDF Info) were removed per
            user request, leaving an empty MARKETING_STATS array. Removing the
            whole block to avoid an empty stats bar. */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={originalFile ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!originalFile ? (
                <div className="max-w-3xl mx-auto">
                  {/* ── UPLOAD DROPZONE (gold-standard shared component) ── */}
                  <PdfUploadDropzone
                    fileInputRef={fileInputRef}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onFileInput={handleFileInput}
                    dragOver={dragOver}
                    isProcessing={isReading}
                    error={error}
                    ariaLabel="Upload a PDF: click, drag and drop, or paste from clipboard"
                    accept="application/pdf,.pdf"
                    multiple
                    buttonLabel="Select PDF files"
                  />
                </div>
              ) : resultBlobUrl ? (
                /* ── RESULT CARD ── (post-process success per ilovepdf spec) */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/50/15 text-primary shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your updated PDF is ready</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            Metadata written · {formatBytes(resultSize)}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          <Download className="h-4 w-4" /> Download
                        </Button>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                        <Button
                          variant="outline"
                          onClick={() => {
                            if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
                            setResultBlobUrl(null);
                            setResultSize(0);
                          }}
                          className="rounded-full px-5 py-2.5 h-auto"
                        >
                          <Pencil className="h-3.5 w-3.5" /> Edit metadata again
                        </Button>
                        <Button
                          variant="outline"
                          onClick={handleReset}
                          className="rounded-full px-5 py-2.5 h-auto"
                        >
                          <RotateCw className="h-3.5 w-3.5" /> Start over
                        </Button>
                        <a
                          href="/"
                          className="text-xs sm:text-sm text-muted-foreground hover:text-foreground underline underline-offset-4"
                        >
                          Back to home
                        </a>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                /* ── SPLIT-VIEW DASHBOARD with LEFT NAV RAIL (ilovepdf.com style) ── */
                <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                  {/* LEFT NAV RAIL — shared component, all 40 PDF tools */}
                  <PdfToolNavRail activeHref="/pdf-metadata/" />
                  {/* WORKSPACE — existing split-view */}
                  <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  {/* Scoped style: flat (no curve) + ALL page scroll locked + hidden scrollbar (full scroll feel) + hide divider line */}
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .compressor-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    .compressor-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                    .compressor-workspace > div > div:first-child,
                    .compressor-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    /* COMPLETELY hide ALL scrollbars — full page scroll feel (scroll works via mouse/touch, ZERO visible bar anywhere) */
                    *::-webkit-scrollbar,
                    html::-webkit-scrollbar,
                    body::-webkit-scrollbar,
                    main::-webkit-scrollbar,
                    .compressor-workspace *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    *, html, body, main, .compressor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    /* Left pane uses full page scroll (whole area scrolls, no bar) */
                    .compressor-workspace [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                    /* ── Mobile-only settings drawer (Edit PDF Metadata tool — desktop lg+ completely untouched) ── */
                    @media (max-width: 1023px) {
                      .pdf-mobile-drawer aside {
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
                      .pdf-mobile-drawer.drawer-open aside { transform: translateX(0) !important; }
                      .pdf-mobile-drawer.drawer-open .pdf-drawer-back { visibility: hidden !important; }
                      .pdf-mobile-drawer aside > div:first-child { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                      .pdf-drawer-backdrop { animation: pdfBackdropIn 0.15s ease both; will-change: opacity; }
                    }
                    @keyframes pdfBackdropIn { from { opacity: 0; } to { opacity: 1; } }
                  `}</style>
                  {/* Persistent file input — always in DOM so "Add more PDFs" works post-upload */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    multiple
                    onChange={handleFileInput}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="Edit PDF Metadata"
                    icon={<Pencil className="h-5 w-5" />}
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
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                        {files.length === 1 ? (
                          /* ── SINGLE FILE: 1 big preview card + rotate + Add more (centered) ── */
                          <div className="flex-1 flex flex-col items-center justify-center gap-3 py-2 min-h-full">
                            <div className="group/card relative rounded-none bg-card dark:bg-slate-900 shadow-[3px_3px_0_0_rgba(25,28,35,0.25)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.4)] overflow-hidden w-full max-w-[200px] border border-border dark:border-slate-700 transition-shadow hover:shadow-[5px_5px_0_0_rgba(25,28,35,0.3)]">
                              <div className="relative bg-muted/60 dark:bg-slate-800 flex items-center justify-center p-3" style={{ minHeight: '160px', maxHeight: '240px', overflow: 'hidden' }}>
                                <canvas
                                  ref={previewCanvasRef}
                                  data-file-idx={0}
                                  className="bg-white rounded-none shadow-sm border border-slate-200 dark:border-slate-600"
                                  style={{ maxWidth: '100%', maxHeight: '200px', transform: `rotate(${(rotations[0] ?? 0)}deg)`, transition: 'transform 0.3s ease' }}
                                />
                                {pageCount != null && pageCount > 0 ? (
                                  <span className="absolute top-2 left-2 inline-flex items-center justify-center h-6 min-w-6 px-1.5 rounded-full bg-primary text-primary-foreground text-[11px] font-bold tabular-nums">
                                    {pageCount}
                                  </span>
                                ) : null}
                                {readOnly?.isEncrypted ? (
                                  <span className="absolute top-2 left-2 inline-flex items-center justify-center h-6 min-w-6 px-1.5 rounded-full bg-amber-500 text-white text-[11px] font-bold">
                                    <Lock className="h-3 w-3" />
                                  </span>
                                ) : null}
                                <button
                                  type="button"
                                  onClick={() => removeFile(0)}
                                  className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-none bg-card/90 dark:bg-slate-800/90 text-muted-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 opacity-0 group-hover/card:opacity-100 transition-opacity hover:bg-white hover:text-red-500"
                                  aria-label={`Remove ${originalFile.name}`}
                                >
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                </button>
                              </div>
                              <div className="px-4 py-2.5 text-center">
                                <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate" title={originalFile.name}>{originalFile.name}</p>
                                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                                  {formatBytes(originalSize)}
                                  {pageCount != null ? ` · ${pageCount} page${pageCount === 1 ? '' : 's'}` : ''}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setRotations((prev) => ({ ...prev, [0]: ((prev[0] ?? 0) + 90) % 360 }))}
                                className="inline-flex items-center gap-1.5 rounded-none border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 hover:border-white/50 transition-colors backdrop-blur-sm"
                                aria-label="Rotate preview"
                              >
                                <RotateCw className="h-3.5 w-3.5" /> Rotate
                              </button>
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="inline-flex items-center gap-1.5 rounded-none border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 hover:border-white/50 transition-colors backdrop-blur-sm"
                              >
                                <UploadCloud className="h-3.5 w-3.5" /> Add more PDFs
                              </button>
                            </div>
                          </div>
                        ) : (
                          /* ── BULK: grid of equal cards — each card has its OWN canvas + per-card rotate ── */
                          <div className="flex flex-col min-h-0">
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                              {files.map((f, idx) => (
                                <div key={idx} className="group/card relative rounded-none bg-white dark:bg-slate-900 shadow-md overflow-hidden border border-indigo-100 dark:border-slate-700 flex flex-col">
                                  <div className="relative bg-muted/60 dark:bg-slate-800 flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                                    <canvas
                                      data-file-idx={idx}
                                      className="bg-white rounded-none shadow-sm border border-slate-200 dark:border-slate-600"
                                      style={{ maxWidth: '100%', maxHeight: '100%', transform: `rotate(${(rotations[idx] ?? 0)}deg)`, transition: 'transform 0.3s ease' }}
                                    />
                                    <span className="absolute top-1 left-1 inline-flex items-center justify-center h-5 min-w-5 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold tabular-nums">
                                      {idx + 1}
                                    </span>
                                    <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover/card:opacity-100 transition-opacity">
                                      <button
                                        type="button"
                                        onClick={() => setRotations((prev) => ({ ...prev, [idx]: ((prev[idx] ?? 0) + 90) % 360 }))}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-card/90 dark:bg-slate-800/90 text-muted-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 hover:bg-white hover:text-primary"
                                        aria-label={`Rotate ${f.name}`}
                                      >
                                        <RotateCw className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => removeFile(idx)}
                                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-card/90 dark:bg-slate-800/90 text-muted-foreground dark:text-slate-300 shadow-sm border border-border dark:border-slate-700 hover:bg-white hover:text-red-500"
                                        aria-label={`Remove ${f.name}`}
                                      >
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                      </button>
                                    </div>
                                  </div>
                                  <div className="px-2 py-1">
                                    <p className="text-[11px] font-medium text-slate-700 dark:text-slate-200 truncate" title={f.name}>{f.name}</p>
                                    <p className="text-[10px] text-slate-400 dark:text-slate-500">{formatBytes(f.size)}</p>
                                  </div>
                                </div>
                              ))}
                              {/* Add more card — box type, SAME SIZE/structure as PDF cards (thumbnail area + footer) */}
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="group/card relative rounded-none border-2 border-dashed border-white/30 bg-white/5 hover:bg-white/10 hover:border-white/50 transition-colors text-white/70 hover:text-white flex flex-col"
                              >
                                <div className="relative flex items-center justify-center p-1" style={{ aspectRatio: '1/1', overflow: 'hidden' }}>
                                  <div className="flex flex-col items-center gap-1">
                                    <UploadCloud className="h-5 w-5" />
                                    <span className="text-[10px] font-semibold">Add more</span>
                                  </div>
                                </div>
                                <div className="px-2 py-1">
                                  <p className="text-[11px] font-medium text-transparent select-none">.</p>
                                  <p className="text-[10px] text-transparent select-none">.</p>
                                </div>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    }
                    rightPane={
                      isReading ? (
                        <div className="w-full flex items-center justify-center py-6 text-muted-foreground">
                          <div className="flex items-center gap-2 text-xs">
                            <Loader2 className="h-4 w-4 animate-spin" /> Reading metadata...
                          </div>
                        </div>
                      ) : (
                        <div className="w-full">
                          {/* Read-only info — 4 informational always-selected button rows (compressor visual pattern) */}
                          {readOnly ? (
                            <>
                              <button
                                type="button"
                                onClick={() => {}}
                                className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors -mx-1 bg-primary/5"
                                aria-pressed={true}
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-bold uppercase tracking-wide text-primary">Pages</p>
                                  <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Total page count in the source PDF</p>
                                </div>
                                <div className="flex items-center gap-3">
                                  <span className="text-base font-bold text-foreground tabular-nums">{readOnly.pageCount}</span>
                                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                  </div>
                                </div>
                              </button>
                              <button
                                type="button"
                                onClick={() => {}}
                                className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors -mx-1 bg-primary/5"
                                aria-pressed={true}
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-bold uppercase tracking-wide text-primary">PDF version</p>
                                  <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Read from the file header</p>
                                </div>
                                <div className="flex items-center gap-3">
                                  <span className="text-sm font-bold text-foreground tabular-nums">{readOnly.pdfVersion}</span>
                                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                  </div>
                                </div>
                              </button>
                              <button
                                type="button"
                                onClick={() => {}}
                                className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors -mx-1 bg-primary/5"
                                aria-pressed={true}
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-bold uppercase tracking-wide text-primary">Encrypted</p>
                                  <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Whether the PDF has a password</p>
                                </div>
                                <div className="flex items-center gap-3">
                                  <span className={`text-sm font-bold tabular-nums ${readOnly.isEncrypted ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'}`}>{readOnly.isEncrypted ? 'Yes' : 'No'}</span>
                                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                  </div>
                                </div>
                              </button>
                              <button
                                type="button"
                                onClick={() => {}}
                                className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors -mx-1 bg-primary/5"
                                aria-pressed={true}
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-bold uppercase tracking-wide text-primary">File size</p>
                                  <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Bytes of the source PDF on disk</p>
                                </div>
                                <div className="flex items-center gap-3">
                                  <span className="text-sm font-bold text-foreground tabular-nums">{formatBytes(readOnly.fileSize)}</span>
                                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                  </div>
                                </div>
                              </button>
                              <button
                                type="button"
                                onClick={() => {}}
                                className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors -mx-1 bg-primary/5"
                                aria-pressed={true}
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-bold uppercase tracking-wide text-primary">XMP metadata</p>
                                  <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Whether the PDF carries an XMP packet (PDFCraft syncs Title, Author, Subject, Keywords, Creator and Producer there too)</p>
                                </div>
                                <div className="flex items-center gap-3">
                                  <span className="text-sm font-bold text-foreground tabular-nums">{readOnly.hasXmp ? 'Yes' : 'No'}</span>
                                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                  </div>
                                </div>
                              </button>
                            </>
                          ) : null}

                          {/* Editable metadata fields — each in a bordered section (compressor pattern) */}
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <label htmlFor="m-title" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Title</label>
                            <Input
                              id="m-title"
                              type="text"
                              value={meta.title}
                              onChange={(e) => setMeta((m) => ({ ...m, title: e.target.value }))}
                              placeholder="Document title"
                              className="text-sm h-10"
                            />
                          </div>
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <label htmlFor="m-author" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Author</label>
                            <Input
                              id="m-author"
                              type="text"
                              value={meta.author}
                              onChange={(e) => setMeta((m) => ({ ...m, author: e.target.value }))}
                              placeholder="Author name"
                              className="text-sm h-10"
                            />
                          </div>
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <label htmlFor="m-subject" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Subject</label>
                            <Input
                              id="m-subject"
                              type="text"
                              value={meta.subject}
                              onChange={(e) => setMeta((m) => ({ ...m, subject: e.target.value }))}
                              placeholder="Subject or short description"
                              className="text-sm h-10"
                            />
                          </div>
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <label htmlFor="m-keywords" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Keywords (comma-separated)</label>
                            <Input
                              id="m-keywords"
                              type="text"
                              value={meta.keywords}
                              onChange={(e) => setMeta((m) => ({ ...m, keywords: e.target.value }))}
                              placeholder="e.g. invoice, 2025, q1, finance"
                              className="text-sm h-10"
                            />
                            <p className="text-[10px] text-muted-foreground mt-1 leading-snug">Separate keywords with commas. Extra spaces are trimmed.</p>
                          </div>
                          <div className="border-b border-border/70 py-4 px-3 -mx-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label htmlFor="m-creator" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Creator</label>
                              <Input
                                id="m-creator"
                                type="text"
                                value={meta.creator}
                                onChange={(e) => setMeta((m) => ({ ...m, creator: e.target.value }))}
                                placeholder="Original app that made the PDF"
                                className="text-sm h-10"
                              />
                            </div>
                            <div>
                              <label htmlFor="m-producer" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Producer</label>
                              <Input
                                id="m-producer"
                                type="text"
                                value={meta.producer}
                                onChange={(e) => setMeta((m) => ({ ...m, producer: e.target.value }))}
                                placeholder="Library that wrote the PDF"
                                className="text-sm h-10"
                              />
                            </div>
                          </div>
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <label htmlFor="m-creation" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Creation Date (local time)</label>
                            <Input
                              id="m-creation"
                              type="datetime-local"
                              value={meta.creationDate}
                              onChange={(e) => setMeta((m) => ({ ...m, creationDate: e.target.value }))}
                              className="text-sm h-10"
                            />
                            <p className="text-[10px] text-muted-foreground mt-1 leading-snug">Clear the field to remove the date from the PDF.</p>
                          </div>
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <label htmlFor="m-modification" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Modification Date (local time)</label>
                            <Input
                              id="m-modification"
                              type="datetime-local"
                              value={meta.modificationDate}
                              onChange={(e) => setMeta((m) => ({ ...m, modificationDate: e.target.value }))}
                              className="text-sm h-10"
                            />
                            <p className="text-[10px] text-muted-foreground mt-1 leading-snug">When the file was last changed. Clear the field to remove the date from the PDF.</p>
                          </div>
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <label htmlFor="m-trapped" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Trapped</label>
                            <select
                              id="m-trapped"
                              value={meta.trapped}
                              onChange={(e) => setMeta((m) => ({ ...m, trapped: e.target.value }))}
                              className="h-10 w-full rounded-md border border-input bg-background px-2 text-sm"
                            >
                              <option value="">Not set</option>
                              <option value="True">True</option>
                              <option value="False">False</option>
                              <option value="Unknown">Unknown</option>
                            </select>
                            <p className="text-[10px] text-muted-foreground mt-1 leading-snug">Tells print shops whether the file is trap-adjusted. Choose Not set to remove the entry.</p>
                          </div>

                          {/* Custom document properties (PDFCraft Document Properties ▸ Custom parity) */}
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <label htmlFor="m-custom-name-0" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Custom properties ({custom.length})</label>
                              <button
                                type="button"
                                onClick={addCustom}
                                className="text-[11px] text-primary hover:underline underline-offset-2"
                              >
                                + Add custom property
                              </button>
                            </div>
                            {custom.length === 0 && (
                              <p className="text-[10px] text-muted-foreground leading-snug">Any /Info entry beyond Title, Author, Subject, Keywords, Creator, Producer, dates and Trapped is a custom property. Add one with any name — at most 127 characters, no spaces or delimiters like ( ) &lt; &gt; [ ] &#123; &#125; / % #.</p>
                            )}
                            <div className="space-y-2">
                              {custom.map((prop, idx) => (
                                <div key={idx} className="flex items-start gap-1.5">
                                  <div className="flex-1 min-w-0 space-y-1.5">
                                    <Input
                                      id={`m-custom-name-${idx}`}
                                      type="text"
                                      value={prop.name}
                                      onChange={(e) => updateCustom(idx, { name: e.target.value })}
                                      placeholder="Name"
                                      aria-label={`Custom property ${idx + 1} name`}
                                      className="text-sm h-9"
                                    />
                                    <Input
                                      type="text"
                                      value={prop.value}
                                      onChange={(e) => updateCustom(idx, { value: e.target.value })}
                                      placeholder="Value — clear to remove the property"
                                      aria-label={`Custom property ${idx + 1} value`}
                                      className="text-sm h-9"
                                    />
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => removeCustom(idx)}
                                    className="mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border/60 text-muted-foreground hover:text-red-600 hover:border-red-300"
                                    aria-label={`Remove custom property ${prop.name || idx + 1}`}
                                  >
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Success message + Clear all — final section */}
                          {updatedOnce && (
                            <div className="border-b border-border/70 py-4 px-3 -mx-1">
                              <div className="flex items-start gap-2 rounded-lg bg-primary/5 dark:bg-primary/30 border border-primary/20 dark:border-primary/20 px-3 py-2">
                                <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                                <p className="text-[11px] text-primary dark:text-primary-foreground leading-snug">
                                  Metadata saved. Click "Save Metadata" again to write further edits, or download above.
                                </p>
                              </div>
                            </div>
                          )}
                          {error && !isProcessing && (
                            <div className="border-b border-border/70 py-4 px-3 -mx-1">
                              <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                                {error}
                              </div>
                            </div>
                          )}
                          <div className="py-4 px-3 -mx-1 space-y-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="w-full rounded-full px-5 py-2.5 h-auto text-xs sm:text-sm font-bold"
                              onClick={() => setMeta(EMPTY_META)}
                            >
                              <Pencil className="h-3.5 w-3.5" /> Clear all fields
                            </Button>
                            {wipe ? (
                              <div className="space-y-2">
                                <div className="flex items-start gap-2 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 px-3 py-2">
                                  <Check className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                                  <p className="text-[11px] text-red-600 dark:text-red-400 leading-snug">
                                    Every metadata entry — Title, Author, Subject, Keywords, Creator, Producer, both dates, Trapped and all custom properties — will be removed when you click Save Metadata.
                                  </p>
                                </div>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="w-full rounded-full px-5 py-2.5 h-auto text-xs sm:text-sm font-bold"
                                  onClick={() => setWipe(false)}
                                >
                                  <Pencil className="h-3.5 w-3.5" /> Keep metadata instead
                                </Button>
                              </div>
                            ) : (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="w-full rounded-full px-5 py-2.5 h-auto text-xs sm:text-sm font-bold text-red-600 dark:text-red-400 border-red-200 dark:border-red-900 hover:bg-red-50 dark:hover:bg-red-950/30"
                                onClick={() => {
                                  setWipe(true);
                                  setMeta(EMPTY_META);
                                  setCustom([]);
                                }}
                              >
                                <Pencil className="h-3.5 w-3.5" /> Remove all metadata
                              </Button>
                            )}
                          </div>
                        </div>
                      )
                    }
                    actionLabel="Save Metadata"
                    onAction={handleUpdate}
                    isProcessing={isProcessing}
                    actionDisabled={isReading}
                    progress={isProcessing ? progress : null}
                  />
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                </div>
                </div>
              )}

              {/* ── Mobile-only settings drawer controls (Edit PDF Metadata tool — desktop lg+ uses inline sidebar, untouched) ──
                  GATED: only rendered while the split-view workspace exists (file uploaded, no result yet). */}
              {originalFile && !resultBlobUrl && (
                <>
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
                    className="lg:hidden fixed bottom-24 right-4 z-[80] inline-flex h-11 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-bold text-primary-foreground shadow-[3px_3px_0_0_rgba(25,28,35,0.5)] active:scale-95 transition-transform"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="6" x2="20" y2="6" /><circle cx="9" cy="6" r="2.2" /><line x1="4" y1="12" x2="20" y2="12" /><circle cx="15" cy="12" r="2.2" /><line x1="4" y1="18" x2="20" y2="18" /><circle cx="7" cy="18" r="2.2" /></svg>
                    Settings
                  </button>
                </>
              )}
          </div>
        </section>


        {!originalFile && (<>
          {/* Demo image — clean text-free illustration with SEO microdata */}
          <ToolDemoImage
          src="/images/pdf-tools/pdf-metadata.webp"
          alt="Free online PDF metadata editor illustration showing a document with an information tag panel and magnifier"
          ariaLabel="pdf-metadata illustration"
          eager={false}
          />
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                The Best Free PDF Metadata Editor
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Seven editable fields, read-only PDF info, instant update. No signup, no watermark. 100% browser-based.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {FEATURE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <Card key={card.title} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-3 sm:p-5">
                      <div className={`inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-gradient-to-br ${card.color} text-white shadow-sm mb-2 sm:mb-3`}>
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{card.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{card.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 5: HOW IT WORKS
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="how-it-works" className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">How It Works</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Edit PDF Metadata in 3 Steps
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              {HOW_IT_WORKS.map((step, i) => {
                const Icon = step.icon;
                return (
                  <Card key={i} className="border-border/40">
                    <CardContent className="p-4 sm:p-5">
                      <div className="inline-flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2 sm:mb-3">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-foreground mb-1">{step.title}</h3>
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed">{step.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6: USE CASES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Use Cases</div>
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                Edit PDF Metadata for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From fixing titles to clearing private info — edit PDF properties fast.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {USE_CASES.map((uc) => {
                const Icon = uc.icon;
                return (
                  <Card key={uc.name} className="border-border/40 hover:border-border/80 transition-all">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60 shrink-0">
                          <Icon className="h-4 w-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-xs sm:text-sm font-bold text-foreground">{uc.name}</h3>
                          <p className="text-[10px] sm:text-[11px] text-muted-foreground leading-relaxed mt-1">{uc.desc}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7.5: A-TO-Z GUIDE (long-form SEO content)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to viewing and editing PDF metadata">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF Metadata Viewer: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about PDF metadata — title, author, subject, keywords, creator, producer, dates, and how to view or edit the info panel of any PDF.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Metadata Viewer?</h3>
                <p>
                  A <strong>PDF Metadata Viewer</strong> is a tool that reads the hidden info
                  panel of a PDF file and shows it in editable fields. You see the title,
                  author, subject, keywords, creator, producer, and creation date. You can
                  change any field, clear any field, or leave them as-is. When you click Update
                  Metadata, the tool writes your changes back into the PDF.
                </p>
                <p>
                  Think of it as the file properties dialog for a PDF. The metadata does not
                  change what is on the page — it changes what shows up in the file info panel
                  of any PDF reader. That includes the document title shown in a browser tab,
                  the author name shown in a search result, and the keywords a PDF library uses
                  to index the file.
                </p>
                <p>
                  This is different from editing the page content. The Metadata Viewer does not
                  touch the text, images, or layout of the PDF. It only changes the small info
                  panel that travels with the file. Use it to fix wrong titles, add an author,
                  set keywords, or clear private info before you share the file online.
                </p>

                <h3>Why Use Our Free PDF Metadata Viewer?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Seven editable fields.</strong> Change title, author, subject,
                    keywords, creator, producer, and creation date. All fields are editable.
                    Empty a field to clear it from the PDF.
                  </li>
                  <li>
                    <strong>Read-only PDF info.</strong> Page count, file size, PDF version,
                    and encrypted status are shown read-only so you know exactly what file you
                    are working with.
                  </li>
                  <li>
                    <strong>See what your readers see.</strong> The title shows up in browser
                    tabs and reader windows. The author shows up in PDF info panels and search
                    results. Keywords help other people find the file.
                  </li>
                  <li>
                    <strong>100% browser-based.</strong> The pdf-lib library reads and writes
                    the metadata inside your browser. No upload, no signup, no server. Your
                    file stays on your device.
                  </li>
                  <li>
                    <strong>Free and unlimited.</strong> Edit metadata on one PDF or a hundred.
                    No watermarks, no daily limits, no hidden fees. The tool is free forever.
                  </li>
                </ul>

                <h3>How PDF Metadata Editing Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool relies on the <strong>pdf-lib</strong> JavaScript
                  library, which can read the info dictionary of a PDF, change the entries, and
                  save the file. When you click Update Metadata, the tool follows a simple
                  three-step process.
                </p>
                <p>
                  First, it loads your PDF into memory as a PDFDocument object. Second, it
                  reads the current info dictionary and shows the values in editable fields.
                  Third, when you click Update Metadata, it writes your changes back into the
                  info dictionary — setting the title, author, subject, keywords, creator,
                  producer, and creation date to the values you typed. Empty fields are saved
                  as empty strings, which clears them from the PDF info panel.
                </p>
                <p>
                  After the write, the tool saves the PDFDocument as a fresh file you can
                  download. The original PDF on your device is never modified. The new file is
                  a separate copy with the updated metadata. The page content, images, and
                  layout are completely untouched.
                </p>

                <h3>Step-by-Step: Using the PDF Metadata Viewer</h3>
                <p>Follow these four steps to view and edit metadata on any PDF:</p>
                <ol>
                  <li>
                    <strong>Upload your PDF.</strong> Click the drop zone, drag a file onto it,
                    or paste from your clipboard. The tool reads the file with pdf-lib and
                    shows the current metadata in editable fields. Your file stays on your
                    device.
                  </li>
                  <li>
                    <strong>Review the read-only info.</strong> Check the page count, file
                    size, PDF version, and encrypted status. If the file is password-protected,
                    remove the password in your PDF reader first, save a copy, and re-upload.
                  </li>
                  <li>
                    <strong>Edit the fields you want to change.</strong> Type a new title, fix
                    the author, add a subject, list keywords separated by commas, set the
                    creator and producer, or pick a creation date. Empty a field to clear it.
                  </li>
                  <li>
                    <strong>Click Update Metadata and download.</strong> The tool writes your
                    changes back into the PDF info dictionary. Click Download to save the
                    updated PDF. The original on your device stays untouched.
                  </li>
                </ol>

                <h3>Real-World Examples of Editing PDF Metadata</h3>
                <p>Here are three real jobs where a Metadata Viewer saves the day:</p>
                <ul>
                  <li>
                    <strong>Fix the title in a browser tab.</strong> A user exports a PDF from
                    Google Docs and the title shows up as Untitled in the browser tab. They
                    upload the PDF, type the real title in the Title field, click Update
                    Metadata, and download. The new PDF shows the right title in any browser
                    tab.
                  </li>
                  <li>
                    <strong>Add an author and keywords.</strong> A self-published author wants
                    their name and book keywords on the PDF so readers can find the file in a
                    PDF library. They upload the PDF, type their name in the Author field, add
                    comma-separated keywords in the Keywords field, click Update Metadata, and
                    download. The new PDF is properly credited and indexed.
                  </li>
                  <li>
                    <strong>Clear private info before sharing.</strong> A user has a PDF that
                    shows the original author and app name in the info panel. They want to
                    share the file online without leaking that info. They upload the PDF,
                    delete the Author, Creator, and Producer fields, click Update Metadata, and
                    download a cleaner PDF.
                  </li>
                </ul>

                <h3>Who Uses a PDF Metadata Viewer? Industries and Roles</h3>
                <p>Lots of people need to fix or view PDF metadata. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Authors and self-publishers.</strong> Authors add their name,
                    book title, subject, and keywords to a manuscript PDF so the file is
                    properly credited and indexed in any PDF library or search tool.
                  </li>
                  <li>
                    <strong>Business — reports and proposals.</strong> Consultants add the
                    right title, author, and subject to a client proposal so the file shows up
                    properly in the client file browser and email attachments.
                  </li>
                  <li>
                    <strong>Legal — filings and contracts.</strong> Lawyers set the title,
                    author, and subject on a contract PDF so the file info panel shows the
                    right case name, parties, and document type.
                  </li>
                  <li>
                    <strong>Accounting — statements and invoices.</strong> Accountants set the
                    title, subject, and keywords on a financial statement so reviewers can
                    find the right file by month, vendor, or report type.
                  </li>
                  <li>
                    <strong>Personal — privacy cleanup.</strong> Anyone sharing a PDF online
                    can clear the original author, creator, and producer from the info panel so
                    private info about who made the file does not leak.
                  </li>
                </ul>

                <h3>PDF Metadata Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about PDF metadata. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Metadata</strong></dt>
                    <dd>Info about the PDF file that travels with the file but is not part of
                    the page content. Includes title, author, subject, keywords, creator,
                    producer, and dates. Shows up in the file info panel of any PDF reader.</dd>
                  </div>
                  <div>
                    <dt><strong>Title</strong></dt>
                    <dd>The document title shown in browser tabs, reader windows, and search
                    results. Often different from the filename. Editable in the Metadata
                    Viewer.</dd>
                  </div>
                  <div>
                    <dt><strong>Author</strong></dt>
                    <dd>The person or organization that created the document. Shows up in the
                    info panel and is used by search tools to credit the source. Editable in
                    the Metadata Viewer.</dd>
                  </div>
                  <div>
                    <dt><strong>Keywords</strong></dt>
                    <dd>A comma-separated list of words that describe the document. PDF
                    libraries and search tools use them to index the file so other people can
                    find it later.</dd>
                  </div>
                  <div>
                    <dt><strong>Creator</strong></dt>
                    <dd>The original application that made the PDF, like Microsoft Word or Adobe
                    InDesign. Editable text field — you can change it to anything you like.</dd>
                  </div>
                  <div>
                    <dt><strong>Producer</strong></dt>
                    <dd>The library or engine that wrote the PDF file, like pdf-lib or Adobe
                    PDF Library. Different from Creator. Editable text field.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your metadata will be clean and useful:</p>
                <ul>
                  <li>
                    <strong>Set a real title.</strong> Many PDFs show Untitled in the browser
                    tab because the title field is empty. Type a real, descriptive title so
                    readers see the right name when they open the file.
                  </li>
                  <li>
                    <strong>Use comma-separated keywords.</strong> Type keywords as a
                    comma-separated list, like invoice, 2025, q1, finance. The tool splits on
                    commas and saves each item as one keyword. Extra spaces are trimmed.
                  </li>
                  <li>
                    <strong>Set the creation date.</strong> A scanned or exported PDF sometimes
                    has a wrong creation date. Set the right date so the file sorts correctly in
                    your file browser and cloud drive.
                  </li>
                  <li>
                    <strong>Clear private info before sharing.</strong> Empty the Author,
                    Creator, and Producer fields before you share a PDF online. The file
                    becomes more private and the info panel does not leak the original source.
                  </li>
                  <li>
                    <strong>Test the download.</strong> Open the new PDF in your reader, open
                    the info panel, and confirm the title, author, and keywords look right.
                    If anything is off, re-upload the original and try again.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most metadata problems:</p>
                <ul>
                  <li>
                    <strong>Forgetting to download.</strong> The fields you see are editable
                    inputs, not the saved file. The new PDF is only created when you click
                    Update Metadata. Always click the button and download before you close
                    the tab.
                  </li>
                  <li>
                    <strong>Confusing title and filename.</strong> The title in metadata is
                    different from the filename on disk. The title shows up in browser tabs
                    and reader windows. The filename shows up in your file browser. Change
                    both if you want them to match.
                  </li>
                  <li>
                    <strong>Using semicolons in keywords.</strong> The tool splits keywords on
                    commas, not semicolons. Type "invoice, 2025, q1" — not "invoice; 2025;
                    q1". Semicolons would be saved as part of one keyword.
                  </li>
                  <li>
                    <strong>Expecting metadata edits to change page content.</strong> The
                    Metadata Viewer only changes the info panel. It does not touch the text,
                    images, or layout of any page. Use a different tool to edit page content.
                  </li>
                </ul>

                <h3>PDF Metadata Viewer vs Other PDF Tools</h3>
                <p>
                  A <strong>PDF Compressor</strong> shrinks the file size of a PDF and in
                  Extreme mode can also strip the Producer and Creator fields automatically.
                  Use the Compressor when your main goal is a smaller file and stripping
                  metadata is a bonus. Use the Metadata Viewer when you want full control of
                  every field.
                </p>
                <p>
                  A <strong>PDF Redact tool</strong> blacks out text on the page itself. It
                  does not touch the metadata panel. Use Redact to hide sensitive text in the
                  page content, and use the Metadata Viewer to clean the file info panel. Most
                  privacy cleanups use both tools together.
                </p>
                <p>
                  The <strong>PDF Metadata Viewer</strong> is the right pick when you want to
                  view or edit the info panel of a PDF — title, author, subject, keywords,
                  creator, producer, and dates. Most users keep the Metadata Viewer, the
                  Compressor, and the Redact tool bookmarked and pick the one that matches the
                  job.
                </p>

                <h3>Ready to View and Edit Your PDF Metadata?</h3>
                <p>
                  You now know what a PDF Metadata Viewer is, how it works, who uses it, and
                  what mistakes to avoid. The next step is to try it yourself. Open the tool
                  above, upload your PDF, review the current metadata in the editable fields,
                  change what you want to change, and click Update Metadata. In a few seconds
                  you will have a new PDF with the updated info panel. It is free, private,
                  and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF Metadata Viewer above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ═══════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-metadata/" />

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  Common Questions
                </h2>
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

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 8: FINAL CTA
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">
              Ready to Edit Your PDF Metadata?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Edit title, author, subject, keywords, creator, producer, and creation date. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <Pencil className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>{' · '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
              <a href="/pdf-rotator/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Rotator</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
