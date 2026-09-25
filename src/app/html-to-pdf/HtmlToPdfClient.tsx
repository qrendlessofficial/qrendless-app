'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import {
  PdfToolWorkspace,
} from '@/components/shared/PdfToolWorkspace';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  FileText,
  Code2,
  Download,
  Settings2,
  Zap,
  Shield,
  Globe,
  Star,
  ArrowRight,
  MousePointerClick,
  FileDown,
  Eye,
  Smartphone,
  Boxes,
  RotateCw,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: FileText, label: 'PDF Output', detail: 'Standard PDF file' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server uploads' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: 'Instant Download', detail: 'Save in one click' },
];

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fast Conversion', desc: 'jsPDF writes your HTML text into a PDF in seconds. Pick page size, orientation, and margins. Get a clean PDF in one click.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your HTML never leaves your device. All conversion happens inside your browser. No uploads, no tracking, no server copy.', color: 'from-emerald-600 to-emerald-500' },
  { icon: Code2, title: 'HTML or URL', desc: 'Paste raw HTML code, or enter a URL and the browser fetches the page. Either way, your content is converted locally on your device.', color: 'from-amber-600 to-amber-500' },
  { icon: Globe, title: 'Works Anywhere', desc: 'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Convert HTML to PDF on the go.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Save Articles', desc: 'Save a blog post or news article as a PDF for offline reading. Paste the HTML source or enter the URL and click convert.' },
  { icon: Eye, name: 'Email-Friendly', desc: 'Some email apps block HTML in emails. Convert your HTML content to a PDF and attach it instead so everyone can read it.' },
  { icon: Smartphone, name: 'Offline Reading', desc: 'Turn a long web page into a PDF you can read on a plane, train, or anywhere without internet. Save it once, read it forever.' },
  { icon: Code2, name: 'Dev Preview', desc: 'Build a quick PDF preview of your HTML template before sending it to a print service or sharing with a client.' },
  { icon: Boxes, name: 'Archive Pages', desc: 'Snapshot a web page as a PDF to keep a record. Store the file in your notes or cloud drive so you can find it later.' },
  { icon: FileDown, name: 'Print-Ready', desc: 'Make a PDF from your HTML report, handout, or recipe. Print it, email it, or upload it to a document system.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Paste HTML or Enter URL', desc: 'Switch to "Paste HTML" and paste your HTML source code, or switch to "Enter URL" and type a web page address. Anything works.' },
  { icon: Settings2, title: '2. Pick Page Size and Margins', desc: 'Choose page size (A4, Letter, Legal), orientation (Portrait or Landscape), and margins (None, Small, Big). Defaults work for most cases.' },
  { icon: FileDown, title: '3. Convert and Download', desc: 'Click "Convert to PDF". The PDF is built on your device using jsPDF. When ready, click "Download PDF" to save the file.' },
];

const FAQ_ITEMS = [
  { q: 'Is the HTML to PDF converter free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Convert one page or a hundred — same free price forever.' },
  { q: 'How does the HTML to PDF converter work?', a: 'You paste HTML code or enter a URL. The tool reads the text content of your HTML and writes it page by page using jsPDF inside your browser. You can pick page size, orientation, and margins. When done, the PDF is downloaded to your device. Nothing is sent to a server.' },
  { q: 'Is my content uploaded to a server?', a: 'No. Your HTML code never leaves your device. All conversion happens inside your browser using jsPDF. If you enter a URL, the browser fetches the page directly from the source site, not from our server. There is no upload, no server copy, no tracking.' },
  { q: 'Does the PDF keep the exact web page styling?', a: 'Not pixel-perfect. This tool reads the text content of your HTML and writes it page by page. It keeps headings, paragraphs, and line breaks but does not preserve fonts, colors, multi-column layouts, or images. For a pixel-perfect snapshot, use your browser Print to PDF option on the live page.' },
  { q: 'Why does URL mode sometimes fail?', a: 'Most websites block cross-origin requests (CORS). When you enter a URL, your browser tries to fetch the page directly from the source site. If the site does not allow cross-origin reads, the browser blocks it. For best results, open the page in another tab, copy the HTML source (View Source), and paste it into the HTML box on this tool.' },
  { q: 'What page sizes can I pick?', a: 'You can pick A4 (the standard size in most countries), Letter (the standard size in the US and Canada), or Legal (long pages used for contracts in the US). You can also pick orientation (Portrait or Landscape) and margins (None, Small, or Big).' },
  { q: 'Can I convert a whole HTML file?', a: 'Yes. Open your HTML file in any text editor, copy the full source, and paste it into the HTML box. The tool reads the whole file and writes the text content into the PDF. Inline CSS and script tags are ignored — only the visible text is included.' },
  { q: 'Will the converter work on my phone?', a: 'Yes. The tool works on any modern browser — desktop, tablet, or phone. It is mobile-first and touch-friendly. Just open the page, paste your HTML code or enter a URL, and convert.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
type PageSize = 'a4' | 'letter' | 'legal';
type Orientation = 'portrait' | 'landscape';
type MarginPreset = 'none' | 'small' | 'big';

const PAGE_FORMAT: Record<PageSize, [number, number]> = {
  // [width, height] in pt for portrait
  a4: [595.28, 841.89],
  letter: [612, 792],
  legal: [612, 1008],
};

const MARGIN_PT: Record<MarginPreset, number> = {
  none: 0,
  small: 18, // 0.25 inch
  big: 54, // 0.75 inch
};

interface RenderLine {
  text: string;
  kind: 'h1' | 'h2' | 'h3' | 'h4' | 'body' | 'break';
}

function collectLines(root: HTMLElement): RenderLine[] {
  const out: RenderLine[] = [];
  root.querySelectorAll('script, style, noscript, template').forEach((el) => el.remove());

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = (node.textContent || '').replace(/\s+/g, ' ').trim();
      if (text) {
        if (out.length > 0 && out[out.length - 1].kind === 'body') {
          out[out.length - 1].text += ' ' + text;
        } else {
          out.push({ text, kind: 'body' });
        }
      }
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as Element;
    const tag = el.tagName.toLowerCase();
    if (tag === 'br') {
      out.push({ text: '', kind: 'break' });
      return;
    }
    const headingMap: Record<string, RenderLine['kind']> = {
      h1: 'h1', h2: 'h2', h3: 'h3', h4: 'h4', h5: 'h4', h6: 'h4',
    };
    if (headingMap[tag]) {
      const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (text) {
        out.push({ text, kind: headingMap[tag] });
        out.push({ text: '', kind: 'break' });
      }
      return;
    }
    const blockTags = new Set([
      'p', 'div', 'section', 'article', 'header', 'footer', 'main', 'aside',
      'li', 'td', 'th', 'tr', 'blockquote', 'pre', 'figure', 'figcaption',
      'ul', 'ol', 'table', 'tbody', 'thead', 'nav', 'address', 'dd', 'dt',
    ]);
    if (blockTags.has(tag)) {
      el.childNodes.forEach(walk);
      out.push({ text: '', kind: 'break' });
      return;
    }
    el.childNodes.forEach(walk);
  };
  root.childNodes.forEach(walk);
  const cleaned: RenderLine[] = [];
  let consecutive = 0;
  for (const line of out) {
    if (line.kind === 'break') {
      consecutive++;
      if (consecutive <= 2) cleaned.push(line);
    } else {
      consecutive = 0;
      cleaned.push(line);
    }
  }
  return cleaned;
}

function buildPdf(
  lines: RenderLine[],
  title: string,
  pageSize: PageSize,
  orientation: Orientation,
  marginPreset: MarginPreset,
  JsPdfCtor: typeof import('jspdf').jsPDF
): Blob {
  const [wPt, hPt] = PAGE_FORMAT[pageSize];
  const doc = new JsPdfCtor({
    unit: 'pt',
    format: [wPt, hPt],
    orientation,
  });
  const pageW = orientation === 'landscape' ? hPt : wPt;
  const pageH = orientation === 'landscape' ? wPt : hPt;
  const margin = MARGIN_PT[marginPreset];
  const maxWidth = pageW - margin * 2;

  let y = margin + 14;
  const lineHeight = 14;

  const ensureSpace = (h: number) => {
    if (y + h > pageH - margin) {
      doc.addPage();
      y = margin + 14;
    }
  };

  if (title) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    const titleLines = doc.splitTextToSize(title, maxWidth);
    for (const t of titleLines) {
      ensureSpace(lineHeight);
      doc.text(t, margin, y);
      y += lineHeight + 4;
    }
    y += 4;
  }

  for (const line of lines) {
    if (line.kind === 'break') {
      y += lineHeight / 2;
      continue;
    }
    let size = 11;
    let style: 'normal' | 'bold' = 'normal';
    let spaceBefore = 0;
    let spaceAfter = 4;
    if (line.kind === 'h1') { size = 18; style = 'bold'; spaceBefore = 8; spaceAfter = 6; }
    else if (line.kind === 'h2') { size = 15; style = 'bold'; spaceBefore = 6; spaceAfter = 4; }
    else if (line.kind === 'h3') { size = 13; style = 'bold'; spaceBefore = 4; spaceAfter = 3; }
    else if (line.kind === 'h4') { size = 11.5; style = 'bold'; spaceBefore = 3; spaceAfter = 2; }
    y += spaceBefore;
    doc.setFont('helvetica', style);
    doc.setFontSize(size);
    const chunkHeight = size * 1.4;
    const chunks = doc.splitTextToSize(line.text, maxWidth) as string[];
    for (const chunk of chunks) {
      ensureSpace(chunkHeight);
      doc.text(chunk, margin, y);
      y += chunkHeight;
    }
    y += spaceAfter;
  }

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(
      `Generated by QREndlessPro — https://qrendless.pro/html-to-pdf/`,
      margin,
      pageH - Math.max(margin / 2, 10)
    );
    doc.setTextColor(0);
  }

  return doc.output('blob');
}

// ─── Component ───────────────────────────────────────────────────────────────
type Mode = 'paste' | 'url';

export default function HtmlToPdfClient() {
  const [mode, setMode] = useState<Mode>('paste');
  const [htmlInput, setHtmlInput] = useState<string>('');
  const [urlInput, setUrlInput] = useState<string>('');
  const [pageSize, setPageSize] = useState<PageSize>('a4');
  const [orientation, setOrientation] = useState<Orientation>('portrait');
  const [marginPreset, setMarginPreset] = useState<MarginPreset>('small');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [progress, setProgress] = useState<number>(0);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [pdfSize, setPdfSize] = useState<number>(0);
  const [hasResult, setHasResult] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const pdfBlobUrlRef = useRef<string | null>(null);

  const hasInput = htmlInput.trim() !== '' || urlInput.trim() !== '';

  useEffect(() => { pdfBlobUrlRef.current = pdfBlobUrl; }, [pdfBlobUrl]);
  useEffect(() => {
    return () => {
      if (pdfBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(pdfBlobUrlRef.current);
    };
  }, []);

  const SAMPLE_HTML = `<!DOCTYPE html>
<html>
<head><title>Sample Article</title></head>
<body>
  <h1>Welcome to QREndlessPro</h1>
  <p>This is a sample HTML page. Paste your own HTML code here, or enter a URL above.</p>
  <h2>Why use our HTML to PDF tool?</h2>
  <ul>
    <li>100% free and browser-based</li>
    <li>No signup, no watermark</li>
    <li>Choose page size, orientation, and margins</li>
  </ul>
  <p>Click <strong>Convert to PDF</strong> to build the file on your device.</p>
</body>
</html>`;

  // Clear previous result when any option changes.
  const clearResult = useCallback(() => {
    if (pdfBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(pdfBlobUrlRef.current);
    setPdfBlobUrl(null);
    setPdfSize(0);
    setHasResult(false);
    setError(null);
  }, []);

  const onModeChange = useCallback((v: Mode) => { setMode(v); clearResult(); }, [clearResult]);
  const onPageSizeChange = useCallback((v: PageSize) => { setPageSize(v); clearResult(); }, [clearResult]);
  const onOrientationChange = useCallback((v: Orientation) => { setOrientation(v); clearResult(); }, [clearResult]);
  const onMarginChange = useCallback((v: MarginPreset) => { setMarginPreset(v); clearResult(); }, [clearResult]);
  const onHtmlChange = useCallback((v: string) => { setHtmlInput(v); clearResult(); }, [clearResult]);
  const onUrlChange = useCallback((v: string) => { setUrlInput(v); clearResult(); }, [clearResult]);

  // ─── Convert handler ───
  const handleConvert = useCallback(async () => {
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Reading input...');
    if (pdfBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(pdfBlobUrlRef.current);
    setPdfBlobUrl(null);
    setPdfSize(0);
    setHasResult(false);
    try {
      let htmlSource = '';
      if (mode === 'url') {
        const url = urlInput.trim();
        if (!url) {
          setError('Please enter a URL starting with http:// or https://');
          setIsProcessing(false);
          return;
        }
        try {
          setProgressLabel('Fetching URL...');
          setProgress(20);
          const response = await fetch(url, { mode: 'cors' });
          if (!response.ok) {
            throw new Error(`Server returned HTTP ${response.status}`);
          }
          htmlSource = await response.text();
          setProgress(60);
        } catch (err) {
          throw new Error(
            'Could not fetch that URL. Most sites block cross-origin requests (CORS). Open the page in another tab, copy the HTML source (View Source), and paste it into the HTML box instead. (' +
              (err instanceof Error ? err.message : 'unknown error') +
              ')'
          );
        }
      } else {
        htmlSource = htmlInput;
        if (!htmlSource.trim()) {
          setError('Please paste some HTML code first.');
          setIsProcessing(false);
          return;
        }
        setProgress(40);
      }

      setProgressLabel('Parsing HTML...');
      const parser = new DOMParser();
      const parsed = parser.parseFromString(htmlSource, 'text/html');
      const titleEl = parsed.querySelector('title');
      let title = titleEl ? (titleEl.textContent || '').trim() : '';
      if (!title) {
        const h1 = parsed.querySelector('h1');
        if (h1) title = (h1.textContent || '').trim();
      }
      parsed.querySelectorAll('script, style, noscript, template').forEach((el) => el.remove());

      setProgressLabel('Extracting text content...');
      setProgress(75);
      const lines = collectLines(parsed.body || parsed.documentElement);

      setProgressLabel('Building PDF with jsPDF...');
      setProgress(90);
      const { jsPDF } = await import('jspdf');
      const blob = buildPdf(lines, title, pageSize, orientation, marginPreset, jsPDF);
      const url = URL.createObjectURL(blob);
      pdfBlobUrlRef.current = url;
      setPdfBlobUrl(url);
      setPdfSize(blob.size);
      setProgress(100);
      setProgressLabel('Done!');
      setHasResult(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while converting. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  }, [mode, urlInput, htmlInput, pageSize, orientation, marginPreset]);

  const handleDownload = useCallback(() => {
    if (!pdfBlobUrl) return;
    const link = document.createElement('a');
    link.download = `webpage-${pageSize}-${orientation}.pdf`;
    link.href = pdfBlobUrl;
    link.click();
  }, [pdfBlobUrl, pageSize, orientation]);

  const handleReset = useCallback(() => {
    if (pdfBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(pdfBlobUrlRef.current);
    pdfBlobUrlRef.current = null;
    setPdfBlobUrl(null);
    setPdfSize(0);
    setHasResult(false);
    setProgress(0);
    setProgressLabel('');
    setError(null);
    setIsProcessing(false);
    // Keep the htmlInput / urlInput / mode / options — the user may want to re-convert after tweaking.
  }, []);

  const handleResetAll = useCallback(() => {
    if (pdfBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(pdfBlobUrlRef.current);
    pdfBlobUrlRef.current = null;
    setHtmlInput('');
    setUrlInput('');
    setMode('paste');
    setPdfBlobUrl(null);
    setPdfSize(0);
    setHasResult(false);
    setProgress(0);
    setProgressLabel('');
    setError(null);
    setIsProcessing(false);
  }, []);

  return (
    <ContentPageShell>
      <div className={hasInput ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (ilovepdf-style: white bg, icon + title + tagline)
            ═══════════════════════════════════════════════════════════════════ */}
        {!hasInput && (<>
        <section className="bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 lg:py-14">
            <div className="text-center max-w-3xl mx-auto">
              <div className="inline-flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-3 sm:mb-4">
                <FileText className="h-7 w-7 sm:h-8 sm:w-8" />
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground leading-[1.1] mb-2 sm:mb-3">
                HTML to PDF Converter
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto leading-snug">
                Paste HTML code or enter a URL, click convert, download a PDF. 100% browser-based using jsPDF — your content never leaves your device.
              </p>
            </div>
          </div>
        </section>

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
        </>)}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={hasInput ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!hasInput ? (
                <div className="max-w-2xl mx-auto">
                  {/* ── INPUT PANEL: mode tabs + textarea/URL + sample + hint ── */}
                  <div className="rounded-xl border border-border/60 bg-card p-3 sm:p-5 space-y-4">
                    {/* Mode tabs */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onModeChange('paste')}
                        className={`px-3 py-2.5 rounded-lg text-xs sm:text-sm font-bold uppercase tracking-wide transition-all ${mode === 'paste' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                        aria-pressed={mode === 'paste'}
                      >
                        <Code2 className="h-4 w-4 inline mr-1.5 -mt-0.5" /> Paste HTML
                      </button>
                      <button
                        type="button"
                        onClick={() => onModeChange('url')}
                        className={`px-3 py-2.5 rounded-lg text-xs sm:text-sm font-bold uppercase tracking-wide transition-all ${mode === 'url' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                        aria-pressed={mode === 'url'}
                      >
                        <Globe className="h-4 w-4 inline mr-1.5 -mt-0.5" /> Enter URL
                      </button>
                    </div>
                    {/* Textarea (paste mode) or URL input (URL mode) */}
                    {mode === 'paste' ? (
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">HTML code</span>
                          <button
                            type="button"
                            onClick={() => onHtmlChange(SAMPLE_HTML)}
                            className="shrink-0 text-[10px] sm:text-[11px] text-primary hover:text-primary/80 underline underline-offset-2"
                          >
                            Load sample
                          </button>
                        </div>
                        <textarea
                          value={htmlInput}
                          onChange={(e) => onHtmlChange(e.target.value)}
                          placeholder={SAMPLE_HTML}
                          spellCheck={false}
                          rows={8}
                          className="w-full rounded-lg border border-border/60 bg-background px-3 py-2 text-[11px] sm:text-xs font-mono leading-relaxed text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary resize-y min-h-[160px]"
                          aria-label="Paste your HTML code here"
                        />
                      </div>
                    ) : (
                      <div>
                        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Web page URL</span>
                        <input
                          type="url"
                          inputMode="url"
                          value={urlInput}
                          onChange={(e) => onUrlChange(e.target.value)}
                          placeholder="https://example.com/article.html"
                          spellCheck={false}
                          className="w-full rounded-lg border border-border/60 bg-background px-3 py-2 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                          aria-label="Enter a web page URL to fetch and convert"
                        />
                        <p className="mt-1.5 text-[10px] text-muted-foreground">
                          Most sites block cross-origin (CORS). If URL fails, copy the page source and paste it instead.
                        </p>
                      </div>
                    )}
                    {error && (
                      <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                        {error}
                      </div>
                    )}
                    <p className="text-[11px] sm:text-xs text-muted-foreground text-center">
                      100% browser-based · No upload to server
                    </p>
                  </div>
                </div>
              ) : hasResult ? (
                /* ── RESULT CARD (green emerald success card) ── */
                <div className="max-w-2xl mx-auto">
                  <Card className="border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Your PDF is ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {pageSize.toUpperCase()} · {orientation} · {formatBytesHelper(pdfSize)}
                          </div>
                        </div>
                        <Button
                          onClick={handleDownload}
                          className="rounded-full px-6 py-2.5 h-auto bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          <Download className="h-4 w-4" /> Download PDF
                        </Button>
                      </div>
                      <div className="grid grid-cols-3 gap-2 sm:gap-3">
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">Page size</div>
                          <div className="text-xs sm:text-sm font-bold text-foreground uppercase">{pageSize}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="text-[10px] text-muted-foreground mb-0.5">Orientation</div>
                          <div className="text-xs sm:text-sm font-bold text-foreground capitalize">{orientation}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/40">
                          <div className="text-[10px] text-emerald-700 dark:text-emerald-300 mb-0.5">PDF size</div>
                          <div className="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">{formatBytesHelper(pdfSize)}</div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-emerald-500/20">
                        <Button
                          variant="outline"
                          onClick={handleReset}
                          className="rounded-full px-5 py-2.5 h-auto"
                        >
                          <RotateCw className="h-3.5 w-3.5" /> Convert again
                        </Button>
                        <Button
                          variant="outline"
                          onClick={handleResetAll}
                          className="rounded-full px-5 py-2.5 h-auto"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" /> Start over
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
                  {/* LEFT NAV RAIL — shared component, all 22 PDF tools */}
                  <PdfToolNavRail activeHref="/html-to-pdf/" />
                  {/* WORKSPACE — existing split-view */}
                  <div className="flex-1 min-w-0 compressor-workspace">
                  {/* Scoped style: flat (no curve) + ALL page scroll locked + hidden scrollbar (full scroll feel) + hide divider line */}
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .compressor-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    /* Constrain the grid + left pane to viewport height so the bulk grid scrolls internally instead of growing + breaking the layout */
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
                  `}</style>
                  <PdfToolWorkspace
                    title="HTML to PDF"
                    icon={<FileText className="h-5 w-5" />}
                    headerBadge={
                      <button
                        type="button"
                        onClick={handleResetAll}
                        className="group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                        Back
                      </button>
                    }
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] sm:text-xs font-bold text-foreground uppercase tracking-wider">Live Preview</span>
                          <span className="text-[10px] sm:text-[11px] text-muted-foreground">
                            {mode === 'paste' ? 'From pasted HTML' : 'From URL'}
                          </span>
                        </div>
                        {mode === 'paste' && htmlInput.trim() ? (
                          <iframe
                            title="HTML preview"
                            srcDoc={htmlInput}
                            sandbox=""
                            className="flex-1 w-full rounded-lg border border-border/40 bg-white"
                            style={{ minHeight: '320px' }}
                          />
                        ) : (
                          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 rounded-lg border-2 border-dashed border-border/40 bg-muted/30 min-h-[320px]">
                            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mb-3">
                              <Eye className="h-6 w-6" />
                            </div>
                            <p className="text-xs sm:text-sm font-semibold text-foreground mb-1">
                              {mode === 'url' ? 'Preview shows after convert' : 'Live preview will appear here'}
                            </p>
                            <p className="text-[10px] sm:text-[11px] text-muted-foreground max-w-xs">
                              {mode === 'url'
                                ? 'Enter a URL on the right, then click Convert to fetch and render the page.'
                                : 'Paste your HTML code on the right to see a live preview here.'}
                            </p>
                          </div>
                        )}
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* Mode button rows (Paste HTML / Enter URL) */}
                        {([
                          { value: 'paste' as const, title: 'Paste HTML', subtitle: 'Type or paste your HTML code directly' },
                          { value: 'url' as const, title: 'Enter URL', subtitle: 'Fetch a web page and render it to PDF' },
                        ]).map((opt) => {
                          const active = mode === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => onModeChange(opt.value)}
                              className={`group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors last:border-b-0 hover:bg-primary/5 -mx-1 ${active ? 'bg-primary/5' : ''}`}
                              aria-pressed={active}
                            >
                              <div className="min-w-0 flex-1">
                                <p className={`text-sm font-bold uppercase tracking-wide ${active ? 'text-primary' : 'text-foreground'}`}>{opt.title}</p>
                                <p className="mt-0.5 text-xs text-muted-foreground leading-snug">{opt.subtitle}</p>
                              </div>
                              <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${active ? 'bg-primary border-primary text-primary-foreground scale-100' : 'border-border opacity-0 group-hover:opacity-40 scale-90'}`}>
                                {active ? (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}
                        {/* Textarea (paste mode) OR URL input (url mode) */}
                        {mode === 'paste' ? (
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">HTML code</span>
                              <button
                                type="button"
                                onClick={() => onHtmlChange(SAMPLE_HTML)}
                                className="shrink-0 text-[10px] sm:text-[11px] text-primary hover:text-primary/80 underline underline-offset-2"
                              >
                                Load sample
                              </button>
                            </div>
                            <textarea
                              value={htmlInput}
                              onChange={(e) => onHtmlChange(e.target.value)}
                              placeholder={SAMPLE_HTML}
                              spellCheck={false}
                              rows={6}
                              className="w-full rounded-lg border border-border/60 bg-background px-3 py-2 text-[11px] sm:text-xs font-mono leading-relaxed text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary resize-y min-h-[140px]"
                              aria-label="Paste your HTML code here"
                            />
                          </div>
                        ) : (
                          <div className="border-b border-border/70 py-4 px-3 -mx-1">
                            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">Web page URL</span>
                            <input
                              type="url"
                              inputMode="url"
                              value={urlInput}
                              onChange={(e) => onUrlChange(e.target.value)}
                              placeholder="https://example.com/article.html"
                              spellCheck={false}
                              className="w-full rounded-lg border border-border/60 bg-background px-3 py-2 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                              aria-label="Enter a web page URL to fetch and convert"
                            />
                            <p className="mt-1.5 text-[10px] text-muted-foreground">
                              Most sites block cross-origin (CORS). If URL fails, copy the page source and paste it instead.
                            </p>
                          </div>
                        )}
                        {/* Page size button rows */}
                        <div className="pt-2" />
                        {([
                          { value: 'a4' as const, title: 'A4', subtitle: '210 × 297 mm · standard worldwide' },
                          { value: 'letter' as const, title: 'Letter', subtitle: '8.5 × 11 in · standard in US/Canada' },
                          { value: 'legal' as const, title: 'Legal', subtitle: '8.5 × 14 in · long pages for contracts' },
                        ]).map((opt) => {
                          const active = pageSize === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => onPageSizeChange(opt.value)}
                              className={`group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors last:border-b-0 hover:bg-primary/5 -mx-1 ${active ? 'bg-primary/5' : ''}`}
                              aria-pressed={active}
                            >
                              <div className="min-w-0 flex-1">
                                <p className={`text-sm font-bold uppercase tracking-wide ${active ? 'text-primary' : 'text-foreground'}`}>{opt.title}</p>
                                <p className="mt-0.5 text-xs text-muted-foreground leading-snug">{opt.subtitle}</p>
                              </div>
                              <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${active ? 'bg-primary border-primary text-primary-foreground scale-100' : 'border-border opacity-0 group-hover:opacity-40 scale-90'}`}>
                                {active ? (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}
                        {/* Orientation button rows */}
                        <div className="pt-2" />
                        {([
                          { value: 'portrait' as const, title: 'Portrait', subtitle: 'Tall page · width < height' },
                          { value: 'landscape' as const, title: 'Landscape', subtitle: 'Wide page · width > height' },
                        ]).map((opt) => {
                          const active = orientation === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => onOrientationChange(opt.value)}
                              className={`group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors last:border-b-0 hover:bg-primary/5 -mx-1 ${active ? 'bg-primary/5' : ''}`}
                              aria-pressed={active}
                            >
                              <div className="min-w-0 flex-1">
                                <p className={`text-sm font-bold uppercase tracking-wide ${active ? 'text-primary' : 'text-foreground'}`}>{opt.title}</p>
                                <p className="mt-0.5 text-xs text-muted-foreground leading-snug">{opt.subtitle}</p>
                              </div>
                              <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${active ? 'bg-primary border-primary text-primary-foreground scale-100' : 'border-border opacity-0 group-hover:opacity-40 scale-90'}`}>
                                {active ? (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}
                        {/* Margin button rows */}
                        <div className="pt-2" />
                        {([
                          { value: 'none' as const, title: 'None', subtitle: 'Text fills the whole page' },
                          { value: 'small' as const, title: 'Small', subtitle: '0.25 inch (18 pt) border' },
                          { value: 'big' as const, title: 'Big', subtitle: '0.75 inch (54 pt) border' },
                        ]).map((opt) => {
                          const active = marginPreset === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => onMarginChange(opt.value)}
                              className={`group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors last:border-b-0 hover:bg-primary/5 -mx-1 ${active ? 'bg-primary/5' : ''}`}
                              aria-pressed={active}
                            >
                              <div className="min-w-0 flex-1">
                                <p className={`text-sm font-bold uppercase tracking-wide ${active ? 'text-primary' : 'text-foreground'}`}>{opt.title}</p>
                                <p className="mt-0.5 text-xs text-muted-foreground leading-snug">{opt.subtitle}</p>
                              </div>
                              <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all ${active ? 'bg-primary border-primary text-primary-foreground scale-100' : 'border-border opacity-0 group-hover:opacity-40 scale-90'}`}>
                                {active ? (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    }
                    actionLabel="Convert to PDF"
                    onAction={handleConvert}
                    isProcessing={isProcessing}
                    progress={isProcessing ? progress : null}
                    actionHint={isProcessing && progressLabel ? progressLabel : '100% browser-based · No upload to server'}
                  />
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                </div>
                </div>
              )}
          </div>
        </section>

        {!hasInput && (<>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                The Best Free HTML to PDF Converter
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Paste HTML or enter a URL. Pick page size, orientation, and margins. Get a clean PDF in one click. 100% browser-based.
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
                Convert HTML to PDF in 3 Steps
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
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Convert HTML for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From offline reading to email-friendly PDFs — convert any HTML on the go.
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
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 max-w-3xl mx-auto">
              <a href="/pdf-to-html/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Code2 className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF to HTML</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">PDF text to web page</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-compressor/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Zap className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Compressor</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Shrink PDF file size</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-merger/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Star className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Merger</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Combine PDFs into one</p>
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
              Ready to Convert HTML to PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Paste HTML or enter a URL, pick page size and margins, and download a clean PDF. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <FileText className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-to-html/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to HTML</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}

// ─── Local helper (kept here to avoid name clash with other tools' helpers) ───
function formatBytesHelper(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
