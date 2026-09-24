'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { PdfToolWorkspace, PdfFileCard, PdfAddButton } from '@/components/shared/PdfToolWorkspace';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import {
  GitCompareArrows,
  Upload,
  UploadCloud,
  Loader2,
  Zap,
  Shield,
  Star,
  Layers,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  FileDown,
  FileText,
  Check,
  Smartphone,
  Briefcase,
  Search,
  FileCheck2,
  Plus,
  Minus,
  Equal,
  X,
  Scale,
  FileDiff,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
const MARKETING_STATS = [
  { icon: GitCompareArrows, label: 'Side by Side', detail: 'Original vs modified' },
  { icon: Shield, label: '100% Browser-Based', detail: 'Zero server uploads' },
  { icon: Star, label: 'No Sign-up Needed', detail: 'Free forever, no watermark' },
  { icon: Zap, label: 'LCS Diff', detail: 'Clean line-level diff' },
];

const FEATURE_CARDS = [
  { icon: GitCompareArrows, title: 'See Every Change', desc: 'Upload two PDFs. The tool finds every line that was added, removed, or kept the same. A clean, easy-to-read list of changes.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: FileDiff, title: 'Color-Coded Diff', desc: 'Green = added lines. Red = removed lines. Gray = unchanged lines. Spot what changed at a glance, no reading every word twice.', color: 'from-emerald-600 to-emerald-500' },
  { icon: Shield, title: '100% Private', desc: 'Both PDFs stay on your device. pdf.js extracts the text, a simple LCS diff finds the changes — all inside your browser. No uploads, no tracking.', color: 'from-amber-600 to-amber-500' },
  { icon: FileDown, title: 'Download Report', desc: 'Click Download and get a single HTML file with the full diff report. Send it to a teammate, attach it to a ticket, or save it for your records.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileCheck2, name: 'Contract Edits', desc: 'See exactly which lines your client or vendor changed in a contract. Spot added clauses, removed terms, or small word swaps before you sign.' },
  { icon: Briefcase, name: 'Version Compare', desc: 'Compare version 1 and version 2 of a report or proposal. See what was added, what was cut, and what stayed the same.' },
  { icon: Scale, name: 'Legal Review', desc: 'Lawyers and paralegals can compare two drafts of a brief or motion. Catch every change between revisions without reading line by line.' },
  { icon: Search, name: 'Audit Trails', desc: 'See what changed between an old and a new policy, manual, or process document. Highlight every edit at a glance.' },
  { icon: FileDiff, name: 'Pull-Request Style', desc: 'Treat two PDFs like a pull request. The diff shows what was added (green) and what was removed (red) — same idea as git diff for code.' },
  { icon: Smartphone, name: 'On the Go', desc: 'Works on any phone, tablet, or laptop. Compare two PDFs right from your browser — no install, no app, no signup.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Two PDFs', desc: 'Drop the original in the left box and the modified in the right box. Both stay on your device. Either order works — green = added in the modified version.' },
  { icon: Search, title: '2. Click Compare', desc: 'The tool extracts text from every page of both PDFs using pdf.js, then runs a line-level LCS diff to find every added, removed, and unchanged line.' },
  { icon: FileDown, title: '3. Read the Diff, Download', desc: 'See the color-coded diff and the counts of added, removed, and unchanged lines. Click Download to save the full report as an HTML file.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF compare tool free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Compare one pair of PDFs or a hundred — same free price forever.' },
  { q: 'How does the PDF compare tool work?', a: 'The tool loads both PDFs inside your browser using pdf.js. It extracts the text from every page in reading order. Then it runs a simple LCS (longest common subsequence) line diff between the original and the modified version. Added lines are shown in green, removed lines in red, and unchanged lines in gray. You can download the result as a single HTML file. Nothing is sent to a server.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDFs never leave your device. All text extraction and diffing happens inside your browser using pdf.js. There is no upload, no server copy, no tracking. 100% private.' },
  { q: 'Does the tool compare visual layout or images?', a: 'No. This tool compares text content only, not visual layout or images. If you move a paragraph, change a font, or swap an image, the text may be the same so the diff may show no changes. For a visual pixel-diff, use a dedicated image-compare tool on rendered page images.' },
  { q: 'What is LCS diff?', a: 'LCS stands for Longest Common Subsequence. It is a simple algorithm that finds the longest run of lines that are the same in both versions, then marks the rest as added or removed. The result is a clean, easy-to-read list of changes. It is the same idea used by most text-diff tools.' },
  { q: 'What happens if the two PDFs have different page counts?', a: 'The tool compares all the text from both PDFs. Lines that only appear in the longer PDF are shown as added (green). The tool shows the total count of added, removed, and unchanged lines so you can see at a glance how different the two files are.' },
  { q: 'Can I compare scanned PDFs?', a: 'No. Scanned PDFs are images, not text. This tool reads the text layer inside real PDFs. If a PDF is just photos of pages, the text layer is empty and the diff will be empty. Run an OCR tool first to add a text layer, then use this compare tool.' },
  { q: 'Will the diff match my exact words?', a: 'Usually yes. The tool rebuilds lines from the PDF text in reading order. If a PDF has unusual text spacing, very wide columns, or strange font metrics, two words on the same visual line may split into two diff lines. The result is still useful for spotting changes — it just may not be pixel-perfect.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface TextItemLike {
  str: string;
  transform: number[];
  width: number;
  height: number;
  hasEOL?: boolean;
}

// ─── Build readable text lines from a page's text items ───
// Groups items on the same Y baseline into lines, sorts left-to-right, joins with spaces.
function buildLinesFromItems(items: TextItemLike[]): string[] {
  const filtered = items.filter((it) => it.str && it.str.length > 0);
  if (filtered.length === 0) return [];

  // Group by baseline Y (within ~2pt of each other = same line)
  type Line = { y: number; parts: TextItemLike[] };
  const lines: Line[] = [];
  for (const it of filtered) {
    const y = it.transform[5];
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - y) <= 2) {
      last.parts.push(it);
    } else {
      lines.push({ y, parts: [it] });
    }
  }

  // Sort parts of each line by X (ascending), then join with spaces
  const result: string[] = [];
  for (const line of lines) {
    const sorted = [...line.parts].sort((a, b) => a.transform[4] - b.transform[4]);
    const text = sorted.map((it) => it.str).join('').trim();
    if (text) result.push(text);
  }
  return result;
}

type DiffType = 'added' | 'removed' | 'unchanged';
interface DiffLine {
  type: DiffType;
  text: string;
}

// ─── Simple line-level LCS diff ───
// Returns a flat list of diff lines in reading order.
function diffLines(a: string[], b: string[]): DiffLine[] {
  const m = a.length;
  const n = b.length;
  // dp[i][j] = LCS length of a[i..] and b[j..]
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
      else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      out.push({ type: 'unchanged', text: a[i] });
      i++; j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ type: 'removed', text: a[i] });
      i++;
    } else {
      out.push({ type: 'added', text: b[j] });
      j++;
    }
  }
  while (i < m) { out.push({ type: 'removed', text: a[i] }); i++; }
  while (j < n) { out.push({ type: 'added', text: b[j] }); j++; }
  return out;
}

// ─── Build an HTML report from the diff ───
function buildDiffHtml(
  fileNameA: string,
  fileNameB: string,
  linesA: string[],
  linesB: string[],
  diff: DiffLine[],
  counts: { added: number; removed: number; unchanged: number }
): string {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const parts: string[] = [];
  parts.push('<!DOCTYPE html>');
  parts.push('<html lang="en">');
  parts.push('<head>');
  parts.push('<meta charset="utf-8" />');
  parts.push('<meta name="viewport" content="width=device-width, initial-scale=1" />');
  parts.push(`<title>PDF Compare Report — ${esc(fileNameA)} vs ${esc(fileNameB)}</title>`);
  parts.push('<style>');
  parts.push('body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;max-width:960px;margin:0 auto;padding:24px 16px 80px;color:#1f2937;background:#fff;line-height:1.5}');
  parts.push('h1{font-size:22px;margin:0 0 4px}');
  parts.push('.meta{color:#6b7280;font-size:13px;margin-bottom:16px}');
  parts.push('.counts{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px}');
  parts.push('.counts span{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;border:1px solid rgba(0,0,0,.08)}');
  parts.push('.counts .added{background:#dcfce7;color:#15803d;border-color:#86efac}');
  parts.push('.counts .removed{background:#fee2e2;color:#b91c1c;border-color:#fca5a5}');
  parts.push('.counts .unchanged{background:#f3f4f6;color:#4b5563;border-color:#d1d5db}');
  parts.push('.legend{font-size:12px;color:#6b7280;margin-bottom:12px}');
  parts.push('.diff{border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;font-size:13px}');
  parts.push('.diff .line{display:flex;align-items:flex-start;padding:4px 12px;border-bottom:1px solid #f3f4f6;gap:10px;word-break:break-word}');
  parts.push('.diff .line:last-child{border-bottom:none}');
  parts.push('.diff .sign{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-weight:700;width:14px;flex-shrink:0;text-align:center}');
  parts.push('.diff .text{flex:1;white-space:pre-wrap}');
  parts.push('.diff .added{background:#dcfce7}');
  parts.push('.diff .added .sign{color:#15803d}');
  parts.push('.diff .removed{background:#fee2e2}');
  parts.push('.diff .removed .sign{color:#b91c1c}');
  parts.push('.diff .unchanged{background:#fff;color:#4b5563}');
  parts.push('.diff .unchanged .sign{color:#9ca3af}');
  parts.push('footer{margin-top:24px;font-size:11px;color:#9ca3af;text-align:center}');
  parts.push('</style>');
  parts.push('</head>');
  parts.push('<body>');
  parts.push(`<h1>PDF Compare Report</h1>`);
  parts.push(`<div class="meta">Original: <strong>${esc(fileNameA)}</strong> (${linesA.length} line${linesA.length === 1 ? '' : 's'}) · Modified: <strong>${esc(fileNameB)}</strong> (${linesB.length} line${linesB.length === 1 ? '' : 's'})</div>`);
  parts.push('<div class="counts">');
  parts.push(`<span class="added">+ ${counts.added} added</span>`);
  parts.push(`<span class="removed">- ${counts.removed} removed</span>`);
  parts.push(`<span class="unchanged">= ${counts.unchanged} unchanged</span>`);
  parts.push('</div>');
  parts.push('<div class="legend">Green = added in the modified PDF · Red = removed from the original · Gray = unchanged.</div>');
  parts.push('<div class="diff">');
  for (const line of diff) {
    const sign = line.type === 'added' ? '+' : line.type === 'removed' ? '-' : '=';
    parts.push(`<div class="line ${line.type}"><span class="sign">${sign}</span><span class="text">${esc(line.text)}</span></div>`);
  }
  parts.push('</div>');
  parts.push('<footer>Generated by QREndlessPro PDF Compare — 100% browser-based. The tool compares text content only, not visual layout or images.</footer>');
  parts.push('</body>');
  parts.push('</html>');
  return parts.join('\n');
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfCompareClient() {
  const [fileA, setFileA] = useState<File | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [numPagesA, setNumPagesA] = useState<number | null>(null);
  const [numPagesB, setNumPagesB] = useState<number | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isReadingA, setIsReadingA] = useState<boolean>(false);
  const [isReadingB, setIsReadingB] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [diff, setDiff] = useState<DiffLine[] | null>(null);
  const [counts, setCounts] = useState<{ added: number; removed: number; unchanged: number }>({ added: 0, removed: 0, unchanged: 0 });
  const [totalLinesA, setTotalLinesA] = useState<number>(0);
  const [totalLinesB, setTotalLinesB] = useState<number>(0);
  const [reportBlobUrl, setReportBlobUrl] = useState<string | null>(null);
  const [reportSize, setReportSize] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<'a' | 'b' | null>(null);
  const fileInputRefA = useRef<HTMLInputElement>(null);
  const fileInputRefB = useRef<HTMLInputElement>(null);
  const reportBlobUrlRef = useRef<string | null>(null);

  useEffect(() => { reportBlobUrlRef.current = reportBlobUrl; }, [reportBlobUrl]);
  useEffect(() => {
    return () => {
      if (reportBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(reportBlobUrlRef.current);
    };
  }, []);

  // ─── Load PDF (read page count + text content) ───
  const loadPdfA = useCallback(async (file: File) => {
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('The original must be a PDF file (.pdf).');
      return;
    }
    setError(null);
    setIsReadingA(true);
    setNumPagesA(null);
    setFileA(file);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    // Clear any prior result
    if (reportBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(reportBlobUrlRef.current);
    reportBlobUrlRef.current = null;
    setReportBlobUrl(null);
    setReportSize(0);
    setDiff(null);
    setCounts({ added: 0, removed: 0, unchanged: 0 });
    setTotalLinesA(0);
    setTotalLinesB(0);
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const buf = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
      const pdf = await loadingTask.promise;
      setNumPagesA(pdf.numPages);
      try { await pdf.cleanup(); } catch { /* ignore */ }
    } catch {
      setError('Could not read the original PDF. It may be damaged or password-protected.');
      setFileA(null);
      setNumPagesA(null);
    } finally {
      setIsReadingA(false);
    }
  }, []);

  const loadPdfB = useCallback(async (file: File) => {
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('The modified must be a PDF file (.pdf).');
      return;
    }
    setError(null);
    setIsReadingB(true);
    setNumPagesB(null);
    setFileB(file);
    if (reportBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(reportBlobUrlRef.current);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    reportBlobUrlRef.current = null;
    setReportBlobUrl(null);
    setReportSize(0);
    setDiff(null);
    setCounts({ added: 0, removed: 0, unchanged: 0 });
    setTotalLinesA(0);
    setTotalLinesB(0);
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      const buf = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf), disableRange: true, disableStream: true });
      const pdf = await loadingTask.promise;
      setNumPagesB(pdf.numPages);
      try { await pdf.cleanup(); } catch { /* ignore */ }
    } catch {
      setError('Could not read the modified PDF. It may be damaged or password-protected.');
      setFileB(null);
      setNumPagesB(null);
    } finally {
      setIsReadingB(false);
    }
  }, []);

  // ─── File input + drag/drop + paste handlers ───
  const handleFileInputA = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadPdfA(file);
    e.target.value = '';
  }, [loadPdfA]);

  const handleFileInputB = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadPdfB(file);
    e.target.value = '';
  }, [loadPdfB]);

  const handleDropA = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOverTarget(null);
    const file = e.dataTransfer.files?.[0];
    if (file) loadPdfA(file);
  }, [loadPdfA]);

  const handleDropB = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOverTarget(null);
    const file = e.dataTransfer.files?.[0];
    if (file) loadPdfB(file);
  }, [loadPdfB]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>, target: 'a' | 'b') => {
    e.preventDefault();
    setDragOverTarget(target);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOverTarget(null);
  }, []);

  // Paste from clipboard (window-level listener)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type === 'application/pdf' || items[i].type.startsWith('application/pdf')) {
          const file = items[i].getAsFile();
          if (file) {
            // If A is missing, paste goes to A; else to B
            if (!fileA) loadPdfA(file);
            else if (!fileB) loadPdfB(file);
            e.preventDefault();
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [fileA, fileB, loadPdfA, loadPdfB]);

  // ─── Compare (100% browser-based: pdf.js text extraction + LCS line diff) ───
  const handleCompare = useCallback(async () => {
    if (!fileA || !fileB) {
      setError('Please upload both the original and the modified PDF.');
      return;
    }
    setError(null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel('Loading PDFs...');
    if (reportBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(reportBlobUrlRef.current);
    reportBlobUrlRef.current = null;
    setReportBlobUrl(null);
    setReportSize(0);
    setDiff(null);
    setCounts({ added: 0, removed: 0, unchanged: 0 });
    setTotalLinesA(0);
    setTotalLinesB(0);

    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      setProgress(10);

      // Read original PDF text
      setProgressLabel('Reading original PDF...');
      const bufA = await fileA.arrayBuffer();
      const loadingTaskA = pdfjsLib.getDocument({ data: new Uint8Array(bufA), disableRange: true, disableStream: true });
      const pdfA = await loadingTaskA.promise;
      const allLinesA: string[] = [];
      const totalA = pdfA.numPages;
      for (let i = 1; i <= totalA; i++) {
        const page = await pdfA.getPage(i);
        const textContent = await page.getTextContent();
        const items = (textContent.items as unknown as TextItemLike[]) || [];
        const lines = buildLinesFromItems(items);
        allLinesA.push(...lines);
        setProgress(Math.round(10 + (i / totalA) * 35));
        try { await page.cleanup(); } catch { /* ignore */ }
      }
      try { await pdfA.cleanup(); } catch { /* ignore */ }
      setTotalLinesA(allLinesA.length);

      // Read modified PDF text
      setProgressLabel('Reading modified PDF...');
      const bufB = await fileB.arrayBuffer();
      const loadingTaskB = pdfjsLib.getDocument({ data: new Uint8Array(bufB), disableRange: true, disableStream: true });
      const pdfB = await loadingTaskB.promise;
      const allLinesB: string[] = [];
      const totalB = pdfB.numPages;
      for (let i = 1; i <= totalB; i++) {
        const page = await pdfB.getPage(i);
        const textContent = await page.getTextContent();
        const items = (textContent.items as unknown as TextItemLike[]) || [];
        const lines = buildLinesFromItems(items);
        allLinesB.push(...lines);
        setProgress(Math.round(45 + (i / totalB) * 35));
        try { await page.cleanup(); } catch { /* ignore */ }
      }
      try { await pdfB.cleanup(); } catch { /* ignore */ }
      setTotalLinesB(allLinesB.length);

      // Run LCS diff
      setProgressLabel('Diffing lines...');
      setProgress(85);
      const diffResult = diffLines(allLinesA, allLinesB);
      const c = { added: 0, removed: 0, unchanged: 0 };
      for (const d of diffResult) {
        c[d.type] += 1;
      }
      setDiff(diffResult);
      setCounts(c);

      // Build HTML report
      setProgressLabel('Building HTML report...');
      setProgress(95);
      const html = buildDiffHtml(fileA.name, fileB.name, allLinesA, allLinesB, diffResult, c);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      reportBlobUrlRef.current = url;
      setReportBlobUrl(url);
      setReportSize(blob.size);
      setProgress(100);
      setProgressLabel(`Done. ${c.added + c.removed} change${c.added + c.removed === 1 ? '' : 's'} found.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/encrypted|password/i.test(message)) {
        setError('One of the PDFs looks password-protected. Remove the password in your PDF reader first, then try again.');
      } else {
        setError(`Could not compare those PDFs: ${message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  }, [fileA, fileB]);

  // ─── Download comparison report ───
  const handleDownload = useCallback(() => {
    if (!reportBlobUrl || !fileA || !fileB) return;
    const a = document.createElement('a');
    const baseA = fileA.name.replace(/\.[^.]+$/, '') || 'original';
    const baseB = fileB.name.replace(/\.[^.]+$/, '') || 'modified';
    a.href = reportBlobUrl;
    a.download = `compare-${baseA}-vs-${baseB}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [reportBlobUrl, fileA, fileB]);

  // ─── Reset ───
  const handleReset = useCallback(() => {
    if (reportBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(reportBlobUrlRef.current);
    reportBlobUrlRef.current = null;
    setReportBlobUrl(null);
    setReportSize(0);
    setFileA(null);
    setFileB(null);
    setNumPagesA(null);
    setNumPagesB(null);
    setDiff(null);
    setCounts({ added: 0, removed: 0, unchanged: 0 });
    setTotalLinesA(0);
    setTotalLinesB(0);
    setError(null);
    setProgress(0);
    setProgressLabel('');
    setIsProcessing(false);
    setIsReadingA(false);
    setIsReadingB(false);
  }, []);

  // ─── Back to home ───
  const handleBackHome = useCallback(() => {
    if (typeof window !== 'undefined') window.location.href = '/';
  }, []);

  // ─── Swap original and modified files ───
  const handleSwap = useCallback(() => {
    setFileA((a) => {
      setFileB(a);
      return fileB;
    });
    setNumPagesA((n) => {
      setNumPagesB(n);
      return numPagesB;
    });
    // Clear any prior diff so the user re-runs compare after swapping.
    if (reportBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(reportBlobUrlRef.current);
    reportBlobUrlRef.current = null;
    setReportBlobUrl(null);
    setReportSize(0);
    setDiff(null);
    setCounts({ added: 0, removed: 0, unchanged: 0 });
    setTotalLinesA(0);
    setTotalLinesB(0);
    setError(null);
    setProgress(0);
    setProgressLabel('');
  }, [fileB, numPagesB]);

  const totalLines = counts.added + counts.removed + counts.unchanged;
  const changePct = totalLines > 0
    ? Math.round(((counts.added + counts.removed) / totalLines) * 100)
    : 0;

  // Render one upload box. Reused for A and B.
  const renderUploadBox = (
    role: 'a' | 'b',
    label: string,
    file: File | null,
    numPages: number | null,
    isReading: boolean,
    onFileInput: (e: React.ChangeEvent<HTMLInputElement>) => void,
    onDrop: (e: React.DragEvent<HTMLDivElement>) => void,
    fileInputRef: React.RefObject<HTMLInputElement | null>,
    onRemove: () => void
  ) => {
    const isActive = dragOverTarget === role;
    return (
      <div className="flex-1 min-w-0">
        <div className="text-[10px] sm:text-xs font-semibold text-muted-foreground mb-1.5 flex items-center gap-1.5">
          <span className={`inline-flex h-2 w-2 rounded-full ${role === 'a' ? 'bg-blue-500' : 'bg-emerald-500'}`} />
          {label}
        </div>
        {!file ? (
          <div
            onDrop={onDrop}
            onDragOver={(e) => handleDragOver(e, role)}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer rounded-xl border-2 border-dashed transition-all p-8 sm:p-12 text-center ${isActive ? 'border-primary bg-primary/5' : 'border-border/60 hover:border-primary/60 bg-card'}`}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            aria-label={`${label}: click, drag and drop, or paste a PDF`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={onFileInput}
              className="hidden"
            />
            <div className="inline-flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full bg-primary/10 text-primary mb-3">
              {isReading ? <Loader2 className="h-7 w-7 animate-spin" /> : <UploadCloud className="h-7 w-7" />}
            </div>
            <h3 className="text-sm sm:text-base font-bold text-foreground mb-3">
              {isActive ? 'Drop your PDF here' : 'Drop PDF files here'}
            </h3>
            <Button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              className="rounded-full px-6 py-2.5 h-auto"
            >
              <UploadCloud className="h-4 w-4" /> Select PDF files
            </Button>
            <p className="mt-3 text-[11px] sm:text-xs text-muted-foreground">
              100% browser-based · No upload to server
            </p>
          </div>
        ) : (
          <Card className="border-border/40">
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-start gap-2.5">
                <div className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                  <FileText className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] sm:text-xs font-bold text-foreground truncate">{file.name}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5 tabular-nums">
                    {formatBytes(file.size)}
                    {numPages ? ` · ${numPages} page${numPages === 1 ? '' : 's'}` : ''}
                  </p>
                </div>
                <button
                  onClick={onRemove}
                  className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg bg-muted/60 hover:bg-muted border border-border text-foreground text-[10px] sm:text-[11px] font-semibold transition-colors active:scale-95 shrink-0"
                  aria-label={`Remove ${label}`}
                >
                  <X className="h-3 w-3" /> Remove
                </button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    );
  };

  return (
    <ContentPageShell>
      <div className={fileA && fileB ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO
            ═══════════════════════════════════════════════════════════════════ */}
        {!fileA && !fileB && (<>
        <section className="bg-background">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 lg:py-14">
            <div className="text-center max-w-3xl mx-auto">
              <div className="flex justify-center mb-2 sm:mb-3">
                <div className="flex items-center gap-1.5 sm:gap-2 rounded-full px-2.5 sm:px-4 py-1 sm:py-1.5 border border-border/40 bg-muted/50">
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-muted-foreground font-semibold">
                    <GitCompareArrows className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-500" /> Side by Side
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-border" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-muted-foreground font-semibold">
                    <Shield className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> Free · No Signup
                  </span>
                  <span className="w-px h-2.5 sm:h-3 bg-border" />
                  <span className="flex items-center gap-1 text-[10px] sm:text-xs text-emerald-600 font-semibold">
                    <Zap className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> LCS Diff
                  </span>
                </div>
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground leading-[1.1] mb-2 sm:mb-3">
                Free PDF Compare
              </h1>

              <p className="text-xs sm:text-sm text-muted-foreground max-w-xl mx-auto leading-snug mb-3 sm:mb-4">
                Upload two PDFs and see the text differences side by side. Green = added, red = removed, gray = unchanged. Download the report as HTML. 100% browser-based.
              </p>

              <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
                <a
                  href="#tool"
                  className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
                >
                  <GitCompareArrows className="h-4 w-4" /> Start Comparing
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </a>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-1.5 px-4 py-2 sm:px-6 sm:py-2.5 bg-muted/50 border-2 border-border text-foreground hover:bg-muted text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-all no-underline"
                >
                  <Layers className="h-4 w-4" /> How It Works
                </a>
              </div>

              <div className="hidden lg:grid mt-6 pt-4 border-t border-border/40 grid-cols-4 gap-4 w-full max-w-xs mx-auto">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-foreground tabular-nums">2</span>
                  <span className="text-[10px] text-muted-foreground/70">PDFs</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-foreground tabular-nums">100%</span>
                  <span className="text-[10px] text-muted-foreground/70">Browser-Based</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-foreground tabular-nums">0</span>
                  <span className="text-[10px] text-muted-foreground/70">Uploads</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-lg font-bold text-foreground tabular-nums">$0</span>
                  <span className="text-[10px] text-muted-foreground/70">Cost Forever</span>
                </div>
              </div>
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
          <div className={fileA && fileB ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-6 sm:py-10'}>
            {(!fileA || !fileB) && (
            <div className="text-center max-w-2xl mx-auto mb-4 sm:mb-6">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">PDF Compare Tool</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                Compare Two PDFs Now
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Drop the original on the left, the modified on the right. Click Compare. 100% in your browser.
              </p>
            </div>
            )}

            <div className={fileA && fileB ? 'w-full' : 'max-w-5xl mx-auto'}>
              {!fileA || !fileB ? (
                /* ── PRE-UPLOAD: two upload boxes ── */
                <>
                  {/* Two upload areas */}
                  <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                    {renderUploadBox('a', 'Original', fileA, numPagesA, isReadingA, handleFileInputA, handleDropA, fileInputRefA, () => { setFileA(null); setNumPagesA(null); })}
                    {renderUploadBox('b', 'Modified', fileB, numPagesB, isReadingB, handleFileInputB, handleDropB, fileInputRefB, () => { setFileB(null); setNumPagesB(null); })}
                  </div>
                </>
              ) : (
                /* ── SPLIT-VIEW DASHBOARD with LEFT NAV RAIL (ilovepdf.com style) ── */
                <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                  {/* LEFT NAV RAIL — shared component, all 22 PDF tools */}
                  <PdfToolNavRail activeHref="/pdf-compare/" />
                  {/* WORKSPACE — existing split-view */}
                  <div className="flex-1 min-w-0 compressor-workspace">
                  {/* Scoped style: flat (no curve) + ALL page scroll locked + hidden scrollbar (full scroll feel) + hide divider line */}
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .compressor-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    .compressor-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                    .compressor-workspace > div > div:first-child, .compressor-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    .compressor-workspace ::-webkit-scrollbar { display: none !important; }
                    .compressor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                  `}</style>
                  <PdfToolWorkspace
                    title="Compare PDFs"
                    icon={<GitCompareArrows className="h-5 w-5" />}
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    headerBadge={
                      <button
                        type="button"
                        onClick={handleReset}
                        className="group inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                        Back
                      </button>
                    }
                    leftPane={
                    <div className="flex-1 flex flex-col gap-3">
                      {/* Two file cards side by side */}
                      <div className="grid grid-cols-2 gap-3">
                        <PdfFileCard
                          filename={fileA.name}
                          fileSize={formatBytes(fileA.size)}
                          pageCount={numPagesA ?? undefined}
                          onRemove={() => { setFileA(null); setNumPagesA(null); }}
                          badge={
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30 px-2 py-0.5 text-[10px] font-bold">
                              Original
                            </span>
                          }
                        />
                        <PdfFileCard
                          filename={fileB.name}
                          fileSize={formatBytes(fileB.size)}
                          pageCount={numPagesB ?? undefined}
                          onRemove={() => { setFileB(null); setNumPagesB(null); }}
                          badge={
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold">
                              Modified
                            </span>
                          }
                        />
                      </div>

                      {/* Diff view (when available) */}
                      {diff && !isProcessing ? (
                        <div className="rounded-lg border border-border/40 bg-card overflow-hidden flex-1 flex flex-col min-h-[280px]">
                          <div className="px-3 py-2 border-b border-border/40 flex items-center gap-3 flex-wrap">
                            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                              <Plus className="h-3 w-3" /> Added ({counts.added})
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-red-700 dark:text-red-300">
                              <Minus className="h-3 w-3" /> Removed ({counts.removed})
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground">
                              <Equal className="h-3 w-3" /> Unchanged ({counts.unchanged})
                            </div>
                          </div>
                          <div className="flex-1 overflow-y-auto text-[11px] font-mono max-h-[460px]">
                            {diff.length === 0 && (
                              <div className="p-4 text-center text-muted-foreground">No text was found in either PDF.</div>
                            )}
                            {diff.slice(0, 800).map((line, i) => {
                              const sign = line.type === 'added' ? '+' : line.type === 'removed' ? '-' : '=';
                              const bg = line.type === 'added'
                                ? 'bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                                : line.type === 'removed'
                                  ? 'bg-red-500/10 text-red-900 dark:text-red-200'
                                  : 'text-muted-foreground';
                              return (
                                <div key={i} className={`flex items-start gap-2 px-3 py-0.5 border-b border-border/20 ${bg}`}>
                                  <span className="font-bold w-3 shrink-0 select-none">{sign}</span>
                                  <span className="flex-1 whitespace-pre-wrap break-words leading-relaxed">{line.text}</span>
                                </div>
                              );
                            })}
                            {diff.length > 800 && (
                              <div className="p-3 text-center text-[10px] text-muted-foreground">
                                Showing first 800 lines. Download the report to see all {diff.length} lines.
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="flex-1 flex items-center justify-center rounded-lg border border-dashed border-border/40 bg-muted/20 p-6 min-h-[180px]">
                          <p className="text-center text-[11px] text-muted-foreground leading-snug max-w-[280px]">
                            {isProcessing
                              ? 'Comparing PDFs…'
                              : 'Both files loaded. Click "Compare PDFs" to compute the diff.'}
                          </p>
                        </div>
                      )}
                    </div>
                  }
                  rightPane={
                    <>
                      {/* Summary (when diff is ready) */}
                      {diff && !isProcessing ? (
                        <div className="rounded-lg border border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/10 p-3 space-y-2">
                          <div className="flex items-center gap-2">
                            <div className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white">
                              <Check className="h-3.5 w-3.5" />
                            </div>
                            <span className="text-xs font-bold text-foreground">Diff ready</span>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5 text-center">
                            <div className="rounded-md bg-emerald-500/10 border border-emerald-500/30 py-1.5">
                              <div className="text-[9px] text-emerald-700 dark:text-emerald-300">Added</div>
                              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">{counts.added}</div>
                            </div>
                            <div className="rounded-md bg-red-500/10 border border-red-500/30 py-1.5">
                              <div className="text-[9px] text-red-700 dark:text-red-300">Removed</div>
                              <div className="text-xs font-bold text-red-700 dark:text-red-300 tabular-nums">{counts.removed}</div>
                            </div>
                            <div className="rounded-md bg-muted/30 border border-border/40 py-1.5">
                              <div className="text-[9px] text-muted-foreground">Unchanged</div>
                              <div className="text-xs font-bold text-foreground tabular-nums">{counts.unchanged}</div>
                            </div>
                          </div>
                          <p className="text-[10px] text-muted-foreground leading-snug tabular-nums">
                            Orig: {totalLinesA} line{totalLinesA === 1 ? '' : 's'} · Mod: {totalLinesB} line{totalLinesB === 1 ? '' : 's'} · {changePct}% changed
                          </p>
                          {reportSize > 0 && (
                            <p className="text-[10px] text-muted-foreground tabular-nums">Report: {formatBytes(reportSize)}</p>
                          )}
                        </div>
                      ) : (
                        <div className="rounded-lg border border-border/40 bg-muted/20 p-3">
                          <p className="text-[11px] text-muted-foreground leading-snug text-center">
                            Click "Compare PDFs" to see the diff summary.
                          </p>
                        </div>
                      )}

                      {/* Download report button */}
                      <PdfAddButton
                        label="Download diff report"
                        onClick={handleDownload}
                        disabled={!diff}
                      />

                      {/* Swap files button (outline) */}
                      <button
                        type="button"
                        onClick={handleSwap}
                        disabled={isProcessing}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50 disabled:pointer-events-none transition-colors w-full"
                      >
                        <GitCompareArrows className="h-3.5 w-3.5" /> Swap files
                      </button>

                      {/* Reset + Back to home (small text links) */}
                      {diff && (
                        <div className="flex items-center justify-center gap-3 text-[10px]">
                          <button
                            type="button"
                            onClick={handleReset}
                            className="text-muted-foreground hover:text-foreground underline underline-offset-2"
                          >
                            Start over
                          </button>
                          <span className="text-border">·</span>
                          <button
                            type="button"
                            onClick={handleBackHome}
                            className="text-muted-foreground hover:text-foreground underline underline-offset-2"
                          >
                            Back to home
                          </button>
                        </div>
                      )}

                      {/* Error display */}
                      {error && !isProcessing && (
                        <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                          {error}
                        </div>
                      )}
                    </>
                  }
                  actionLabel={diff ? 'Re-run Compare' : 'Compare PDFs'}
                  onAction={handleCompare}
                  isProcessing={isProcessing}
                  progress={isProcessing ? progress : null}
                  actionHint="Compares text content only — visual layout and images are not diffed"
                  onBack={handleReset}
                  />
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {!fileA && !fileB && (<>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 4: FEATURES
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-background scroll-mt-14">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
              <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Why Choose Us</div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-foreground">
                The Best Free PDF Compare Tool
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                Side-by-side diff, color-coded lines, downloadable report. No signup, no watermark, no limits. 100% browser-based.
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
                Compare Two PDFs in 3 Steps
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
                Compare PDFs for Every Job
              </h2>
              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                From contract edits to version compare — see every change at a glance.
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
              <a href="/pdf-redact/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Search className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Redact</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Black out text in a PDF</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-merger/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <Layers className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Merger</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Combine PDFs into one</p>
                  </CardContent>
                </Card>
              </a>
              <a href="/pdf-splitter/" className="group no-underline">
                <Card className="border-border/40 hover:border-border/80 hover:shadow-md transition-all h-full">
                  <CardContent className="p-4 text-center">
                    <FileText className="h-6 w-6 mx-auto text-primary mb-2" />
                    <h3 className="text-xs sm:text-sm font-bold text-foreground">PDF Splitter</h3>
                    <p className="text-[10px] text-muted-foreground mt-1">Extract pages from a PDF</p>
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
              Ready to Compare Two PDFs?
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Side-by-side diff. Color-coded lines. Downloadable report. 100% browser-based.
            </p>
            <a
              href="#tool"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline"
            >
              <GitCompareArrows className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-redact/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Redact</a>{' · '}
              <a href="/pdf-merger/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Merger</a>{' · '}
              <a href="/pdf-splitter/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Splitter</a>{' · '}
              <a href="/pdf-watermark/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Watermark</a>{' · '}
              <a href="/pdf-compressor/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Compressor</a>
            </div>
          </div>
        </section>

        <PremiumFooter />
        </>)}
      </div>
    </ContentPageShell>
  );
}
