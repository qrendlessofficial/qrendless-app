'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { ScrollFadeSection } from '@/components/ui/scroll-fade-section';
import {
  FileText,
  Code2,
  Download,
  Loader2,
  Settings2,
  Zap,
  Shield,
  Globe,
  Star,
  Layers,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  FileDown,
  Eye,
  Smartphone,
  Boxes,
  RotateCw,
  FileImage,
  Scissors,
  Minimize2,
  Merge,
  Crop,
  Link as LinkIcon,
  ClipboardPaste,
  CheckCircle2,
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

// Walk a DOM tree and collect text + heading info into RenderLine[].
function collectLines(root: HTMLElement): RenderLine[] {
  const out: RenderLine[] = [];
  // Strip script, style, noscript, head children.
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
      // Extract all child text, ignore inline children layout.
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
      // Recurse into children.
      el.childNodes.forEach(walk);
      out.push({ text: '', kind: 'break' });
      return;
    }
    // Inline element — recurse.
    el.childNodes.forEach(walk);
  };
  root.childNodes.forEach(walk);
  // Collapse multiple break lines into max 2 in a row.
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

  // Header: small title at the top of page 1.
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

  // Add a tiny footer on the last page (optional, marks provenance).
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
  const [previewText, setPreviewText] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const pdfBlobUrlRef = useRef<string | null>(null);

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

  // ─── Convert handler ───
  const handleConvert = useCallback(async () => {
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Reading input...');
    if (pdfBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(pdfBlobUrlRef.current);
    setPdfBlobUrl(null);
    setPdfSize(0);
    setPreviewText('');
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
      // Parse the HTML into a DOM tree.
      const parser = new DOMParser();
      const parsed = parser.parseFromString(htmlSource, 'text/html');
      // Extract a title from <title> or first <h1>.
      const titleEl = parsed.querySelector('title');
      let title = titleEl ? (titleEl.textContent || '').trim() : '';
      if (!title) {
        const h1 = parsed.querySelector('h1');
        if (h1) title = (h1.textContent || '').trim();
      }
      // Strip script/style at body level.
      parsed.querySelectorAll('script, style, noscript, template').forEach((el) => el.remove());

      setProgressLabel('Extracting text content...');
      setProgress(75);
      const lines = collectLines(parsed.body || parsed.documentElement);

      // Build a short preview text for the UI.
      const previewLines = lines
        .filter((l) => l.kind !== 'break')
        .slice(0, 12)
        .map((l) => (l.kind === 'body' ? l.text : `[${l.kind.toUpperCase()}] ${l.text}`));
      setPreviewText(previewLines.join('\n'));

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
    setPdfBlobUrl(null);
    setPdfSize(0);
    setPreviewText('');
    setProgress(0);
    setProgressLabel('');
    setError(null);
  }, []);

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (marketing landing)
            ═══════════════════════════════════════════════════════════════════ */}
        <ScrollFadeSection className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="relative z-10 px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10 lg:py-14">
            <div className="text-center max-w-3xl mx-auto">
              <div className="flex justify-center mb-2 sm:mb-3">
                <div className="flex items-center gap-1.5 sm:gap-2 rounded-full px-2.5 sm:px-4 py-1 sm:py-1.5 border border-white/[0.08]" style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}>
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-white/80 font-semibold">
                    <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-400" /> HTML · URL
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
                Free HTML to PDF Converter
              </h1>

              <p className="text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Paste HTML code or enter a URL, click convert, download a PDF. 100% browser-based using jsPDF — your content never leaves your device.
              </p>

              <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
                <a
                  href="#tool"
                  className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
                >
                  <FileText className="h-4 w-4" /> Convert Now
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
                  <span className="text-lg font-bold text-white tabular-nums">PDF</span>
                  <span className="text-[10px] text-white/60">Output Format</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">100%</span>
                  <span className="text-[10px] text-white/60">Browser-Based</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">3</span>
                  <span className="text-[10px] text-white/60">Page Sizes</span>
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
            SECTION 3: TOOL (the actual HTML to PDF UI)
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10">
            <div className="text-center max-w-2xl mx-auto mb-4 sm:mb-6">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">HTML to PDF Tool</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Convert Your HTML to PDF
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Paste HTML code or enter a URL. Pick a page size and margins. Click convert. 100% in your browser.
              </p>
              <p className="mt-2 text-[10px] sm:text-[11px] text-amber-700 dark:text-amber-400/90 leading-relaxed">
                Note: This tool extracts text content from your HTML into a PDF. Complex CSS layouts, fonts, colors, and images may not be perfectly preserved.
              </p>
            </div>

            <div className="max-w-5xl mx-auto space-y-4 sm:space-y-6">
              {/* 1. Mode tabs + input */}
              <Card className="border-border/40">
                <CardContent className="p-3 sm:p-5">
                  <div className="flex flex-col sm:flex-row gap-2 sm:gap-2 mb-3 sm:mb-4">
                    <button
                      type="button"
                      onClick={() => setMode('paste')}
                      className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all no-underline ${mode === 'paste' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                    >
                      <ClipboardPaste className="h-3.5 w-3.5" /> Paste HTML
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('url')}
                      className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all no-underline ${mode === 'url' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                    >
                      <LinkIcon className="h-3.5 w-3.5" /> Enter URL
                    </button>
                  </div>

                  {mode === 'paste' ? (
                    <div>
                      <Label className="text-[10px] sm:text-xs font-semibold">HTML code</Label>
                      <textarea
                        value={htmlInput}
                        onChange={(e) => setHtmlInput(e.target.value)}
                        placeholder={SAMPLE_HTML}
                        spellCheck={false}
                        rows={10}
                        className="mt-1 w-full rounded-lg border border-border/60 bg-background px-3 py-2 text-[11px] sm:text-xs font-mono leading-relaxed text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary resize-y min-h-[200px]"
                        aria-label="Paste your HTML code here"
                      />
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <p className="text-[10px] sm:text-[11px] text-muted-foreground">
                          Paste your full HTML source. Script and style tags are ignored — only the visible text is read.
                        </p>
                        <button
                          type="button"
                          onClick={() => setHtmlInput(SAMPLE_HTML)}
                          className="shrink-0 text-[10px] sm:text-[11px] text-primary hover:text-primary/80 underline underline-offset-2"
                        >
                          Load sample
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <Label className="text-[10px] sm:text-xs font-semibold">Web page URL</Label>
                      <input
                        type="url"
                        inputMode="url"
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        placeholder="https://example.com/article.html"
                        spellCheck={false}
                        className="mt-1 w-full rounded-lg border border-border/60 bg-background px-3 py-2 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                        aria-label="Enter a web page URL to fetch and convert"
                      />
                      <p className="mt-1.5 text-[10px] sm:text-[11px] text-muted-foreground">
                        Most sites block cross-origin requests (CORS). If the URL fails, open the page in a new tab, view source, copy the HTML, and paste it into the HTML box.
                      </p>
                    </div>
                  )}
                  {error && (
                    <div className="mt-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* 2. Settings: page size + orientation + margin */}
              <Card className="border-border/40">
                <CardContent className="p-3 sm:p-5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                    <div className="sm:col-span-1">
                      <Label className="text-[10px] sm:text-xs font-semibold">Page size</Label>
                      <div className="mt-1 grid grid-cols-3 gap-2">
                        {(['a4', 'letter', 'legal'] as const).map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setPageSize(s)}
                            className={`px-2 py-2 rounded-lg text-[11px] sm:text-xs font-semibold uppercase transition-all no-underline ${pageSize === s ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="sm:col-span-1">
                      <Label className="text-[10px] sm:text-xs font-semibold">Orientation</Label>
                      <div className="mt-1 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setOrientation('portrait')}
                          className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all no-underline ${orientation === 'portrait' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                        >
                          Portrait
                        </button>
                        <button
                          type="button"
                          onClick={() => setOrientation('landscape')}
                          className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all no-underline ${orientation === 'landscape' ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                        >
                          Landscape
                        </button>
                      </div>
                    </div>
                    <div className="sm:col-span-1">
                      <Label className="text-[10px] sm:text-xs font-semibold">Margins</Label>
                      <div className="mt-1 grid grid-cols-3 gap-2">
                        {(['none', 'small', 'big'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setMarginPreset(m)}
                            className={`px-2 py-2 rounded-lg text-[11px] sm:text-xs font-semibold capitalize transition-all no-underline ${marginPreset === m ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted/60 text-foreground hover:bg-muted'}`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-col sm:flex-row gap-2 sm:gap-3 sm:items-center">
                    <button
                      onClick={handleConvert}
                      disabled={isProcessing}
                      className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed text-xs sm:text-sm font-bold rounded-xl active:scale-95 transition-transform shadow-sm"
                    >
                      {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                      {isProcessing ? 'Converting...' : 'Convert to PDF'}
                    </button>
                    <button
                      onClick={handleReset}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-foreground text-xs sm:text-sm font-semibold transition-colors active:scale-95"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" /> Clear Output
                    </button>
                  </div>
                  {isProcessing && (
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1.5">
                        <span>{progressLabel}</span>
                        <span className="tabular-nums font-semibold text-foreground">{progress}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* 3. Results: preview + download */}
              {pdfBlobUrl && (
                <Card className="border-border/40">
                  <CardContent className="p-3 sm:p-5">
                    <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-[10px] sm:text-xs font-bold text-foreground uppercase tracking-wider">
                          PDF Ready
                        </span>
                        <span className="text-[10px] sm:text-xs text-muted-foreground">
                          {pdfSize > 0 ? `${(pdfSize / 1024).toFixed(1)} KB` : ''} · {pageSize.toUpperCase()} {orientation}
                        </span>
                      </div>
                      <button
                        onClick={handleDownload}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold rounded-xl active:scale-95 transition-transform shadow-sm"
                      >
                        <Download className="h-4 w-4" /> Download PDF
                      </button>
                    </div>
                    {previewText && (
                      <div className="rounded-lg border border-border/40 p-3 sm:p-4 bg-muted/20">
                        <div className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                          Extracted text preview (first lines)
                        </div>
                        <pre className="whitespace-pre-wrap break-words text-[11px] sm:text-xs text-foreground/90 font-mono leading-relaxed">{previewText}</pre>
                      </div>
                    )}
                  </CardContent>
                </Card>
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
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Features</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Why Pick Our HTML to PDF Tool
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Fast, private, flexible, works anywhere. No signup, no watermark, no limits. 100% browser-based using jsPDF.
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
                Convert HTML to PDF for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From saving articles to dev previews — turn any HTML into a clean PDF.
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
              <a href="/pdf-to-html/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Code2 className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF to HTML</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Extract text from PDF</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-crop/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Crop className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Crop</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Trim PDF margins</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/jpg-to-pdf/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileText className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">JPG to PDF</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Images to one PDF</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-to-jpg/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileImage className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF to JPG</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">PDF pages as images</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-compressor/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Minimize2 className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Compressor</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Shrink PDF file size</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-merger/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Merge className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Merger</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Join many PDFs into one</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-splitter/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Scissors className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Splitter</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Split one PDF into many</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-rotator/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <RotateCw className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Rotator</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Rotate PDF pages</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/image-resizer/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileImage className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">Image Resizer</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Resize images fast</p>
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
              Ready to Convert Your HTML to PDF?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Paste your HTML code or enter a URL, click convert, and download a clean PDF. 100% browser-based using jsPDF.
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
              <a href="/pdf-crop/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Crop</a>{' · '}
              <a href="/jpg-to-pdf/" className="text-white/80 underline underline-offset-2 hover:text-white">JPG to PDF</a>{' · '}
              <a href="/pdf-to-jpg/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF to JPG</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
