'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  FileText,
  Upload,
  Download,
  Loader2,
  Zap,
  Shield,
  Globe,
  Star,
  Layers,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  Settings2,
  FileDown,
  Check,
  Boxes,
  FileType,
  FileImage,
  Tag,
  Calendar,
  User,
  Pencil,
  Info,
  Lock,
  Briefcase,
  ScrollText,
  Home as HomeIcon,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: Pencil, label: '7 Editable Fields', detail: 'Title, author, subject, keywords, dates' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server uploads' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: 'See PDF Info', detail: 'Pages, size, version, encrypted' },
];

const FEATURE_CARDS = [
  { icon: Pencil, title: 'Edit 7 Fields', desc: 'Change title, author, subject, keywords, creator, producer, and creation date. All fields editable. Empty a field to clear it from the PDF.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. pdf-lib reads and writes the metadata inside your browser. No uploads, no tracking, no copies.', color: 'from-emerald-600 to-emerald-500' },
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

interface MetaState {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  creationDate: string; // datetime-local input value
}

interface ReadOnlyInfo {
  pageCount: number;
  fileSize: number;
  pdfVersion: string;
  isEncrypted: boolean;
}

const EMPTY_META: MetaState = {
  title: '',
  author: '',
  subject: '',
  keywords: '',
  creator: '',
  producer: '',
  creationDate: '',
};

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfMetadataClient() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [meta, setMeta] = useState<MetaState>(EMPTY_META);
  const [readOnly, setReadOnly] = useState<ReadOnlyInfo | null>(null);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [updatedOnce, setUpdatedOnce] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultBlobUrlRef = useRef<string | null>(null);

  useEffect(() => { resultBlobUrlRef.current = resultBlobUrl; }, [resultBlobUrl]);
  useEffect(() => {
    return () => {
      if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    };
  }, []);

  // ─── Load PDF + read metadata (100% browser-based) ───
  const loadPdf = useCallback(async (file: File) => {
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Please pick a PDF file (.pdf).');
      return;
    }
    setError(null);
    setIsReading(true);
    setProgress(0);
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    setMeta(EMPTY_META);
    setReadOnly(null);
    setUpdatedOnce(false);
    setPdfFile(file);
    try {
      const { PDFDocument } = await import('pdf-lib');
      setProgress(40);
      const arrayBuffer = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);

      // Read-only: PDF version (first bytes look like "%PDF-1.x")
      let version = 'PDF 1.x';
      const head = bytes.slice(0, 8);
      const headStr = Array.from(head).map((b) => String.fromCharCode(b)).join('');
      const vMatch = headStr.match(/^%PDF-(\d+\.\d+)/);
      if (vMatch) version = `PDF ${vMatch[1]}`;

      // Read-only: encrypted? scan the body for "/Encrypt" string
      const bodyStr = Array.from(bytes.slice(0, Math.min(bytes.length, 1024 * 1024)))
        .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : ' '))
        .join('');
      const isEncrypted = /\/Encrypt\s+\d+\s+\d+\s+R/.test(bodyStr);

      // Load with pdf-lib (ignoreEncryption so we can still read metadata from locked-but-not-encrypted docs)
      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      setProgress(75);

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

      setMeta({
        title,
        author,
        subject,
        keywords,
        creator,
        producer,
        creationDate: dateToInputValue(creation ?? null),
      });
      setReadOnly({
        pageCount: pdfDoc.getPageCount(),
        fileSize: file.size,
        pdfVersion: version,
        isEncrypted,
      });
      setProgress(100);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/encrypted|password/i.test(message)) {
        setError('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not read that PDF: ${message}`);
      }
      setPdfFile(null);
    } finally {
      setIsReading(false);
    }
  }, []);

  // ─── File input + drag/drop + paste handlers ───
  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadPdf(file);
    e.target.value = '';
  }, [loadPdf]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadPdf(file);
  }, [loadPdf]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i += 1) {
        if (items[i].type === 'application/pdf') {
          const file = items[i].getAsFile();
          if (file) {
            loadPdf(file);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [loadPdf]);

  // ─── Update metadata (pdf-lib) ───
  const handleUpdate = useCallback(async () => {
    if (!pdfFile) return;
    setError(null);
    setIsProcessing(true);
    setProgress(10);
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setResultBlobUrl(null);
    setResultSize(0);
    try {
      const { PDFDocument } = await import('pdf-lib');
      setProgress(25);
      const arrayBuffer = await pdfFile.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      setProgress(55);

      // Write metadata fields
      pdfDoc.setTitle(meta.title);
      pdfDoc.setAuthor(meta.author);
      pdfDoc.setSubject(meta.subject);

      // Keywords: split on commas, trim, drop empty
      const kwList = meta.keywords
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      pdfDoc.setKeywords(kwList);

      pdfDoc.setCreator(meta.creator);
      pdfDoc.setProducer(meta.producer);

      // Creation date — parse the local datetime input
      if (meta.creationDate) {
        const d = new Date(meta.creationDate);
        if (!isNaN(d.getTime())) {
          pdfDoc.setCreationDate(d);
        }
      } else {
        // Empty field → set epoch to clear (pdf-lib uses 0/undefined to mark no date)
        pdfDoc.setCreationDate(new Date(0));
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
  }, [pdfFile, meta]);

  // ─── Download the result ───
  const handleDownload = useCallback(() => {
    if (!resultBlobUrl || !pdfFile) return;
    const link = document.createElement('a');
    const baseName = pdfFile.name.replace(/\.[^.]+$/, '') || 'pdf';
    link.download = `${baseName}-metadata.pdf`;
    link.href = resultBlobUrl;
    link.click();
  }, [resultBlobUrl, pdfFile]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (resultBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(resultBlobUrlRef.current);
    setPdfFile(null);
    setMeta(EMPTY_META);
    setReadOnly(null);
    setResultBlobUrl(null);
    setResultSize(0);
    setProgress(0);
    setError(null);
    setUpdatedOnce(false);
  }, []);

  // ─── Back to home ───
  const handleBackHome = useCallback(() => {
    if (typeof window !== 'undefined') window.location.href = '/';
  }, []);

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO
            ═══════════════════════════════════════════════════════════════════ */}
        <ScrollFadeSection className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="relative z-10 px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10 lg:py-14">
            <div className="text-center max-w-3xl mx-auto">
              <div className="flex justify-center mb-2 sm:mb-3">
                <div className="flex items-center gap-1.5 sm:gap-2 rounded-full px-2.5 sm:px-4 py-1 sm:py-1.5 border border-white/[0.08]" style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}>
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-400" /> 7 Editable Fields
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Shield className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> Free · No Signup
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-white/20" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-emerald-300/90 font-semibold">
                    <Zap className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> No Watermark
                  </span>
                </div>
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1] mb-2 sm:mb-3">
                Free PDF Metadata Editor
              </h1>

              <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Edit the title, author, subject, keywords, creator, producer, and creation date of any PDF. See page count, file size, PDF version, and encrypted status. 100% browser-based — your PDF never leaves your device.
              </p>

              <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
                <a
                  href="#tool"
                  className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
                >
                  <Pencil className="h-4 w-4" /> Edit Metadata Now
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </a>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-white/10 border-2 border-white/30 text-white hover:bg-white/20 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-all no-underline"
                >
                  <Layers className="h-4 w-4" /> How It Works
                </a>
              </div>

              <div className="hidden lg:grid mt-6 pt-4 border-t border-white/10 grid-cols-4 gap-4 w-full max-w-xs mx-auto">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">7</span>
                  <span className="text-[10px] text-white/60">Editable Fields</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">100%</span>
                  <span className="text-[10px] text-white/60">Browser-Based</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">4</span>
                  <span className="text-[10px] text-white/60">Read-Only Fields</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">$0</span>
                  <span className="text-[10px] text-white/60">Cost Forever</span>
                </div>
              </div>
            </div>
          </div>
        </ScrollFadeSection>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 2: STATS BAR
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-4 sm:py-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
              {MARKETING_STATS.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="flex items-center gap-2 sm:gap-2.5 p-2 sm:p-3 rounded-lg bg-muted/30 border border-border/20">
                    <div className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md bg-muted/60 shrink-0">
                      <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] sm:text-xs font-semibold text-foreground block leading-tight">{stat.label}</span>
                      <span className="text-[8px] sm:text-[10px] text-muted-foreground/70 block leading-tight hidden sm:block">{stat.detail}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10">
            <div className="text-center max-w-2xl mx-auto mb-4 sm:mb-6">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">PDF Metadata Editor Tool</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Edit PDF Properties
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Upload, edit any metadata field, download. 100% in your browser.
              </p>
            </div>

            <div className="max-w-3xl mx-auto">
              {!pdfFile ? (
                /* ── UPLOAD AREA ── */
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                  className={`cursor-pointer rounded-2xl border-2 border-dashed transition-all p-8 sm:p-12 text-center ${dragOver ? 'border-primary bg-primary/5' : 'border-border/60 hover:border-border bg-muted/20'}`}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  aria-label="Upload a PDF: click, drag and drop, or paste from clipboard"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleFileInput}
                    className="hidden"
                  />
                  <div className="inline-flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-xl bg-primary/10 text-primary mb-3">
                    {isReading ? <Loader2 className="h-6 w-6 animate-spin" /> : <Upload className="h-6 w-6" />}
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-foreground mb-1">
                    {dragOver ? 'Drop your PDF here' : 'Click, drop, or paste a PDF'}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-muted-foreground max-w-md mx-auto">
                    Supports any PDF file. You can also paste a copied PDF with Ctrl+V (Cmd+V on Mac). Your file never leaves your device.
                  </p>
                  {error && (
                    <div className="mt-3 inline-block text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-1.5">
                      {error}
                    </div>
                  )}
                </div>
              ) : (
                /* ── FULL TOOL UI ── */
                <div className="space-y-4 sm:space-y-6">
                  {/* 1. PDF info card */}
                  <Card className="border-border/40">
                    <CardContent className="p-3 sm:p-5">
                      <div className="flex items-center gap-3 sm:gap-4">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                          <FileText className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground truncate">{pdfFile.name}</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 flex items-center gap-2 flex-wrap">
                            <span>{formatBytes(pdfFile.size)}</span>
                            <span className="text-border/60">·</span>
                            <span>{isReading ? 'Reading...' : (readOnly ? `${readOnly.pageCount} page${readOnly.pageCount === 1 ? '' : 's'}` : '—')}</span>
                            {readOnly && (
                              <>
                                <span className="text-border/60">·</span>
                                <span>{readOnly.pdfVersion}</span>
                              </>
                            )}
                            {readOnly?.isEncrypted && (
                              <>
                                <span className="text-border/60">·</span>
                                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                                  <Lock className="h-3 w-3" /> Encrypted
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={handleReset}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-muted/60 hover:bg-muted border border-border text-foreground text-[11px] sm:text-xs font-semibold transition-colors active:scale-95 shrink-0"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Pick Another</span>
                        </button>
                      </div>
                    </CardContent>
                  </Card>

                  {/* 2. Editable metadata fields */}
                  <Card className="border-border/40">
                    <CardContent className="p-3 sm:p-5">
                      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                        <span className="text-[10px] sm:text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                          <Pencil className="h-3.5 w-3.5" /> Editable Metadata
                        </span>
                        <span className="text-[10px] sm:text-xs text-muted-foreground">
                          Empty a field to clear it
                        </span>
                      </div>
                      {isReading ? (
                        <div className="flex items-center justify-center py-6 text-muted-foreground">
                          <div className="flex items-center gap-2 text-xs">
                            <Loader2 className="h-4 w-4 animate-spin" /> Reading metadata...
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3 sm:space-y-4">
                          <div>
                            <Label htmlFor="m-title" className="text-[10px] sm:text-xs font-semibold">Title</Label>
                            <Input
                              id="m-title"
                              type="text"
                              value={meta.title}
                              onChange={(e) => setMeta((m) => ({ ...m, title: e.target.value }))}
                              placeholder="Document title"
                              className="mt-1 text-sm h-10"
                            />
                          </div>
                          <div>
                            <Label htmlFor="m-author" className="text-[10px] sm:text-xs font-semibold">Author</Label>
                            <Input
                              id="m-author"
                              type="text"
                              value={meta.author}
                              onChange={(e) => setMeta((m) => ({ ...m, author: e.target.value }))}
                              placeholder="Author name"
                              className="mt-1 text-sm h-10"
                            />
                          </div>
                          <div>
                            <Label htmlFor="m-subject" className="text-[10px] sm:text-xs font-semibold">Subject</Label>
                            <Input
                              id="m-subject"
                              type="text"
                              value={meta.subject}
                              onChange={(e) => setMeta((m) => ({ ...m, subject: e.target.value }))}
                              placeholder="Subject or short description"
                              className="mt-1 text-sm h-10"
                            />
                          </div>
                          <div>
                            <Label htmlFor="m-keywords" className="text-[10px] sm:text-xs font-semibold">Keywords (comma-separated)</Label>
                            <Input
                              id="m-keywords"
                              type="text"
                              value={meta.keywords}
                              onChange={(e) => setMeta((m) => ({ ...m, keywords: e.target.value }))}
                              placeholder="e.g. invoice, 2025, q1, finance"
                              className="mt-1 text-sm h-10"
                            />
                            <p className="text-[10px] text-muted-foreground mt-1">Separate keywords with commas. Extra spaces are trimmed.</p>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                            <div>
                              <Label htmlFor="m-creator" className="text-[10px] sm:text-xs font-semibold">Creator</Label>
                              <Input
                                id="m-creator"
                                type="text"
                                value={meta.creator}
                                onChange={(e) => setMeta((m) => ({ ...m, creator: e.target.value }))}
                                placeholder="Original app that made the PDF"
                                className="mt-1 text-sm h-10"
                              />
                            </div>
                            <div>
                              <Label htmlFor="m-producer" className="text-[10px] sm:text-xs font-semibold">Producer</Label>
                              <Input
                                id="m-producer"
                                type="text"
                                value={meta.producer}
                                onChange={(e) => setMeta((m) => ({ ...m, producer: e.target.value }))}
                                placeholder="Library that wrote the PDF"
                                className="mt-1 text-sm h-10"
                              />
                            </div>
                          </div>
                          <div>
                            <Label htmlFor="m-creation" className="text-[10px] sm:text-xs font-semibold">Creation Date (local time)</Label>
                            <Input
                              id="m-creation"
                              type="datetime-local"
                              value={meta.creationDate}
                              onChange={(e) => setMeta((m) => ({ ...m, creationDate: e.target.value }))}
                              className="mt-1 text-sm h-10"
                            />
                            <p className="text-[10px] text-muted-foreground mt-1">Clear the field to remove the date from the PDF.</p>
                          </div>

                          <div className="mt-2 flex flex-col sm:flex-row gap-2 sm:gap-3 sm:items-center">
                            <button
                              onClick={handleUpdate}
                              disabled={isProcessing}
                              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed text-xs sm:text-sm font-bold rounded-xl active:scale-95 transition-transform shadow-sm"
                            >
                              {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pencil className="h-4 w-4" />}
                              {isProcessing ? 'Updating...' : 'Update Metadata'}
                            </button>
                            <button
                              onClick={handleReset}
                              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground text-xs sm:text-sm font-semibold transition-colors active:scale-95"
                            >
                              <ArrowLeft className="h-3.5 w-3.5" /> Pick Another PDF
                            </button>
                          </div>

                          {isProcessing && (
                            <div className="mt-4">
                              <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1.5">
                                <span>Writing metadata...</span>
                                <span className="tabular-nums font-semibold text-foreground">{progress}%</span>
                              </div>
                              <div className="h-2 rounded-full bg-muted overflow-hidden">
                                <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                              </div>
                            </div>
                          )}
                          {error && (
                            <div className="mt-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                              {error}
                            </div>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* 3. Read-only info */}
                  {readOnly && (
                    <Card className="border-border/40 bg-muted/10">
                      <CardContent className="p-3 sm:p-5">
                        <span className="text-[10px] sm:text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5 mb-3">
                          <Info className="h-3.5 w-3.5" /> Read-Only Info (from PDF structure)
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                          <div className="p-2 sm:p-3 rounded-lg bg-muted/40 border border-border/30">
                            <div className="text-[10px] text-muted-foreground">Page Count</div>
                            <div className="text-sm font-bold text-foreground mt-0.5">{readOnly.pageCount}</div>
                          </div>
                          <div className="p-2 sm:p-3 rounded-lg bg-muted/40 border border-border/30">
                            <div className="text-[10px] text-muted-foreground">File Size</div>
                            <div className="text-sm font-bold text-foreground mt-0.5">{formatBytes(readOnly.fileSize)}</div>
                          </div>
                          <div className="p-2 sm:p-3 rounded-lg bg-muted/40 border border-border/30">
                            <div className="text-[10px] text-muted-foreground">PDF Version</div>
                            <div className="text-sm font-bold text-foreground mt-0.5">{readOnly.pdfVersion}</div>
                          </div>
                          <div className="p-2 sm:p-3 rounded-lg bg-muted/40 border border-border/30">
                            <div className="text-[10px] text-muted-foreground">Encrypted</div>
                            <div className={`text-sm font-bold mt-0.5 ${readOnly.isEncrypted ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'}`}>
                              {readOnly.isEncrypted ? 'Yes' : 'No'}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* 4. Result */}
                  {resultBlobUrl && (
                    <Card className="border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/10">
                      <CardContent className="p-3 sm:p-5">
                        <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                          <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                            <Check className="h-5 w-5 sm:h-6 sm:w-6" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs sm:text-sm font-bold text-foreground">Your updated PDF is ready</div>
                            <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                              Metadata written · {formatBytes(resultSize)}
                            </div>
                          </div>
                          <button
                            onClick={handleDownload}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold rounded-full active:scale-95 transition-transform shadow-sm"
                          >
                            <Download className="h-4 w-4" /> Download PDF
                          </button>
                          <button
                            onClick={handleReset}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-muted/60 hover:bg-muted border border-border text-foreground text-xs sm:text-sm font-semibold transition-colors active:scale-95"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" /> Start over
                          </button>
                          <button
                            onClick={handleBackHome}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-muted/60 hover:bg-muted border border-border text-foreground text-xs sm:text-sm font-semibold transition-colors active:scale-95"
                          >
                            <HomeIcon className="h-3.5 w-3.5" /> Back to home
                          </button>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {updatedOnce && !resultBlobUrl && (
                    <div className="text-center text-[11px] text-muted-foreground">
                      Metadata updated. Click Download to save the new PDF.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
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
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Edit PDF Metadata in 3 Steps
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              {HOW_IT_WORKS.map((step, i) => {
                const Icon = step.icon;
                return (
                  <Card key={i} className="border-border/40">
                    <CardContent className="p-4 sm:p-5">
                      <div className="inline-flex h-9 w-11 sm:h-11 sm:w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm mb-2 sm:mb-3">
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
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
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
            SECTION 6.5: RELATED PDF TOOLS (internal links)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Related PDF Tools</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                More Free PDF Tools
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                All free, all browser-based. Pick the right tool for the job.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 max-w-4xl mx-auto">
              <a href="/pdf-compressor/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Boxes className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Compressor</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Shrink PDF file size</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-merger/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Layers className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Merger</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Join many PDFs into one</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-splitter/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileDown className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Splitter</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Split one PDF into many</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-to-jpg/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileImage className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF to JPG</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">PDF pages to images</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/jpg-to-pdf/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileType className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">JPG to PDF</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Images to one PDF</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-rotator/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <ScrollText className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Rotator</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Rotate PDF pages</p>
                  </CardContent>
                </Card>
              </a>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 7: FAQ
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-8 sm:pt-12 pb-0 sm:pb-0">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">FAQ</div>
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                  Common Questions
                </h2>
              </div>
              <div className="space-y-2">
                {FAQ_ITEMS.map((item, i) => (
                  <details key={i} className="group rounded-lg border border-border/40 bg-card p-3 sm:p-4 hover:border-border/80 transition-colors">
                    <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                      <span className="text-xs sm:text-sm font-semibold text-foreground flex-1">{item.q}</span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 group-open:rotate-90 transition-transform" />
                    </summary>
                    <p className="mt-2 text-[11px] sm:text-xs text-muted-foreground leading-relaxed">{item.a}</p>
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
            <h2 className="text-lg sm:text-2xl font-extrabold text-white mb-2">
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
      </div>
    </ContentPageShell>
  );
}
