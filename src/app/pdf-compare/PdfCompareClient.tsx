'use client';

import { pdfSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { ToolDemoImage } from '@/components/shared/ToolDemoImage';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  GitCompareArrows,
  Download,
  Shield,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  FileDown,
  FileText,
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
  CheckCircle2,
  RotateCw,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────
// MARKETING_STATS removed per user request — all 4 stat entries
// ("Side by Side", "100% Browser-Based", "No Sign-up Needed",
// "LCS Diff") were removed across Tasks 31 + 33. The STATS BAR
// section that rendered them was also removed below to avoid an empty bar.

const FEATURE_CARDS = [
  { icon: GitCompareArrows, title: 'See Every Change', desc: 'Upload two PDFs. The tool finds every line that was added, removed, or kept the same. A clean, easy-to-read list of changes.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: FileDiff, title: 'Color-Coded Diff', desc: 'Green = added lines. Red = removed lines. Gray = unchanged lines. Spot what changed at a glance, no reading every word twice.', color: 'from-primary to-primary' },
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

function buildLinesFromItems(items: TextItemLike[]): string[] {
  const filtered = items.filter((it) => it.str && it.str.length > 0);
  if (filtered.length === 0) return [];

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

// ─── PDFCraft parity helpers (crates/compare) ────────────────────────────────

// Pair adjacent removed+added line runs the way a unified diff does: a removed
// line next to an added line is a replacement (PDFCraft Kind::Replaced).
function countReplaced(diff: DiffLine[]): number {
  let replaced = 0;
  let i = 0;
  while (i < diff.length) {
    if (diff[i].type === 'unchanged') { i += 1; continue; }
    let del = 0;
    while (i < diff.length && diff[i].type === 'removed') { del += 1; i += 1; }
    let ins = 0;
    while (i < diff.length && diff[i].type === 'added') { ins += 1; i += 1; }
    replaced += Math.min(del, ins);
  }
  return replaced;
}

// Visual compare regions (PDFCraft visual_regions): pixels whose channels
// differ by more than `tolerance` mark 8×8 grid cells; differing cells joined
// through a one-cell gap become one region box [x0, y0, x1, y1] (y down).
function visualRegions(
  a: Uint8ClampedArray,
  wa: number,
  ha: number,
  b: Uint8ClampedArray,
  wb: number,
  hb: number,
  tolerance: number,
): number[][] {
  if (wa === 0 || ha === 0 || wb === 0 || hb === 0) return [];
  const CELL = 8;
  const gw = Math.ceil(wa / CELL);
  const gh = Math.ceil(ha / CELL);
  const grid = new Uint8Array(gw * gh);
  for (let y = 0; y < ha; y += 1) {
    const yb = Math.floor((y * hb) / ha);
    for (let x = 0; x < wa; x += 1) {
      const xb = Math.floor((x * wb) / wa);
      const ia = (y * wa + x) * 4;
      const ib = (yb * wb + xb) * 4;
      if (
        Math.abs(a[ia] - b[ib]) > tolerance ||
        Math.abs(a[ia + 1] - b[ib + 1]) > tolerance ||
        Math.abs(a[ia + 2] - b[ib + 2]) > tolerance
      ) {
        grid[Math.floor(y / CELL) * gw + Math.floor(x / CELL)] = 1;
      }
    }
  }
  // Connected cells (8-neighbourhood, with a one-cell gap bridged) become one region.
  const seen = new Uint8Array(grid.length);
  const out: number[][] = [];
  for (let start = 0; start < grid.length; start += 1) {
    if (!grid[start] || seen[start]) continue;
    let x0 = gw;
    let y0 = gh;
    let x1 = 0;
    let y1 = 0;
    const stack = [start];
    seen[start] = 1;
    while (stack.length > 0) {
      const c = stack.pop() as number;
      const cx = c % gw;
      const cy = Math.floor(c / gw);
      if (cx < x0) x0 = cx;
      if (cy < y0) y0 = cy;
      if (cx > x1) x1 = cx;
      if (cy > y1) y1 = cy;
      for (let dy = -2; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
          const n = ny * gw + nx;
          if (grid[n] && !seen[n]) {
            seen[n] = 1;
            stack.push(n);
          }
        }
      }
    }
    out.push([x0 * CELL, y0 * CELL, Math.min((x1 + 1) * CELL, wa), Math.min((y1 + 1) * CELL, ha)]);
  }
  return out;
}

// PDFCraft-style plain-text compare report.
function buildTextReport(
  oldName: string,
  newName: string,
  diff: DiffLine[],
  diffPages: number[],
  replaced: number,
): string {
  const changes = diff.filter((l) => l.type !== 'unchanged').length;
  const inserted = diff.filter((l) => l.type === 'added').length;
  const deleted = diff.filter((l) => l.type === 'removed').length;
  const lines: string[] = [];
  lines.push('Compare Report');
  lines.push('');
  lines.push(`Old file: ${oldName}`);
  lines.push(`New file: ${newName}`);
  lines.push('');
  lines.push(`${changes} changed lines: ${replaced} replaced, ${inserted} inserted, ${deleted} deleted.`);
  if (changes === 0) {
    lines.push('');
    lines.push("The documents' text is identical.");
  }
  lines.push('');
  for (let idx = 0; idx < diff.length; idx += 1) {
    const line = diff[idx];
    if (line.type === 'unchanged') continue;
    const page = diffPages[idx];
    const sign = line.type === 'added' ? '+' : '-';
    const kind = line.type === 'added' ? 'Inserted' : 'Deleted';
    lines.push(`${kind}${page ? ` (page ${page})` : ''}: ${sign}${sign} ${line.text}`);
  }
  return lines.join('\n');
}

// Parse "1-5, 8" into a sorted list of page numbers within 1..max.
function parsePageList(input: string, max: number): number[] | null {
  const s = input.trim();
  if (!s) return null;
  const out = new Set<number>();
  for (const part of s.split(',')) {
    const p = part.trim();
    if (!p) continue;
    const m = p.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!m) return null;
    const a = parseInt(m[1], 10);
    const b = m[2] ? parseInt(m[2], 10) : a;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    if (lo < 1 || hi > max) return null;
    for (let n = lo; n <= hi; n += 1) out.add(n);
  }
  return out.size > 0 ? Array.from(out).sort((x, y) => x - y) : null;
}

function diffLines(a: string[], b: string[]): DiffLine[] {
  const m = a.length;
  const n = b.length;
  // The LCS table is (m+1)×(n+1) numbers — two very large PDFs would allocate
  // hundreds of MB and crash the tab. Cap the work and fall back to a simple
  // positional diff (still correct per-line, just not minimal-distance).
  if ((m + 1) * (n + 1) > 25_000_000) {
    const out: DiffLine[] = [];
    const maxLen = Math.max(m, n);
    for (let k = 0; k < maxLen; k++) {
      if (k < m && k < n && a[k] === b[k]) out.push({ type: 'same', text: a[k] });
      else {
        if (k < m) out.push({ type: 'removed', text: a[k] });
        if (k < n) out.push({ type: 'added', text: b[k] });
      }
    }
    return out;
  }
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
  parts.push('<footer>Generated by QREndless PDF Compare — 100% browser-based. The tool compares text content only, not visual layout or images.</footer>');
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
  // PDFCraft parity: compare mode (text or visual), page range, replaced-line
  // pairing and the per-diff-line page numbers.
  const [compareMode, setCompareMode] = useState<'text' | 'visual'>('text');
  const [pages, setPages] = useState('');
  const [replacedCount, setReplacedCount] = useState<number>(0);
  const [diffPages, setDiffPages] = useState<number[]>([]);
  const [txtReportUrl, setTxtReportUrl] = useState<string | null>(null);
  const [txtReportSize, setTxtReportSize] = useState<number>(0);
  const [visualResult, setVisualResult] = useState<{ pagesCompared: number; pagesWithDiffs: number; perPage: { page: number; regions: number }[] } | null>(null);
  const [visualPreview, setVisualPreview] = useState<{ page: number; urlA: string; urlB: string } | null>(null);
  const [totalLinesA, setTotalLinesA] = useState<number>(0);
  const [totalLinesB, setTotalLinesB] = useState<number>(0);
  const [reportBlobUrl, setReportBlobUrl] = useState<string | null>(null);
  const [reportSize, setReportSize] = useState<number>(0);
  const [hasResult, setHasResult] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<'a' | 'b' | null>(null);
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
  const fileInputRefA = useRef<HTMLInputElement>(null);
  const fileInputRefB = useRef<HTMLInputElement>(null);
  const reportBlobUrlRef = useRef<string | null>(null);
  const previewCanvasARef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasBRef = useRef<HTMLCanvasElement | null>(null);

  const hasBothFiles = !!(fileA && fileB);

  // Auto-close the mobile settings drawer whenever the workspace leaves the files state
  useEffect(() => {
    if (!hasBothFiles || hasResult) setSettingsOpen(false);
  }, [hasBothFiles, hasResult]);

  useEffect(() => { reportBlobUrlRef.current = reportBlobUrl; }, [reportBlobUrl]);
  const txtReportUrlRef = useRef<string | null>(null);
  useEffect(() => { txtReportUrlRef.current = txtReportUrl; }, [txtReportUrl]);
  const visualPreviewRef = useRef<string[] | null>(null);
  useEffect(() => {
    return () => {
      if (txtReportUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(txtReportUrlRef.current);
      for (const u of visualPreviewRef.current ?? []) {
        if (u.startsWith('blob:')) URL.revokeObjectURL(u);
      }
    };
  }, []);
  useEffect(() => {
    return () => {
      if (reportBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(reportBlobUrlRef.current);
    };
  }, []);

  // ─── Render first page of each uploaded PDF to its canvas (real preview) ───
  useEffect(() => {
    let cancelled = false;
    async function renderOne(file: File, canvas: HTMLCanvasElement | null) {
      if (!canvas) return;
      try {
        const pdfjs = await import('pdfjs-dist');
        // @ts-expect-error – worker URL is fine at runtime
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
        const buf = await file.arrayBuffer();
        const doc = await pdfjs.getDocument({ data: buf }).promise;
        if (cancelled) return;
        const page = await doc.getPage(1);
        const ctx = canvas.getContext('2d');
        if (!ctx || cancelled) return;
        const targetWidth = 200;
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
    async function renderBoth() {
      await Promise.all([
        fileA ? renderOne(fileA, previewCanvasARef.current) : Promise.resolve(),
        fileB ? renderOne(fileB, previewCanvasBRef.current) : Promise.resolve(),
      ]);
    }
    renderBoth();
    return () => { cancelled = true; };
  }, [fileA, fileB]);

  // ─── Load PDF (read page count) ───
  const loadPdfA = useCallback(async (file: File) => {
    const sizeErr = pdfSizeRejection(file.size, file.name);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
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
    if (reportBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(reportBlobUrlRef.current);
    reportBlobUrlRef.current = null;
    setReportBlobUrl(null);
    setReportSize(0);
    setHasResult(false);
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
    const sizeErr = pdfSizeRejection(file.size, file.name);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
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
    setHasResult(false);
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

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type === 'application/pdf' || items[i].type.startsWith('application/pdf')) {
          const file = items[i].getAsFile();
          if (file) {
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

  // ─── Visual compare (PDFCraft compare_visual): render every page of both
  // files, find pixel-difference regions with tolerance 24 in 8 px cells, and
  // shade the differences on the modified file's pages. ───
  const runVisualCompare = useCallback(async () => {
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
    setHasResult(false);
    setDiff(null);
    setCounts({ added: 0, removed: 0, unchanged: 0 });
    setTotalLinesA(0);
    setTotalLinesB(0);
    setReplacedCount(0);
    setDiffPages([]);
    setVisualResult(null);
    setVisualPreview(null);
    if (txtReportUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(txtReportUrlRef.current);
    setTxtReportUrl(null);
    setTxtReportSize(0);
    for (const u of visualPreviewRef.current ?? []) {
      if (u.startsWith('blob:')) URL.revokeObjectURL(u);
    }
    visualPreviewRef.current = [];
    const TOLERANCE = 24; // PDFCraft compare_visual tolerance
    const SCALE = 1; // 72 dpi render, like PDFCraft's low-end visual compare
    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      setProgress(10);
      setProgressLabel('Rendering original PDF...');
      const bufA = await fileA.arrayBuffer();
      const pdfA = await pdfjsLib.getDocument({ data: new Uint8Array(bufA), disableRange: true, disableStream: true }).promise;
      setProgress(30);
      setProgressLabel('Rendering modified PDF...');
      const bufB = await fileB.arrayBuffer();
      const pdfB = await pdfjsLib.getDocument({ data: new Uint8Array(bufB), disableRange: true, disableStream: true }).promise;
      const total = Math.min(pdfA.numPages, pdfB.numPages); // pages present in both, like PDFCraft
      const scope = pages.trim() ? parsePageList(pages, total) : null;
      const scopeSet = scope ? new Set(scope) : null;
      const renderPage = async (doc: PDFDocumentProxy, p: number): Promise<{ data: Uint8ClampedArray; w: number; h: number; canvas: HTMLCanvasElement } | null> => {
        try {
          const page = await doc.getPage(p);
          const viewport = page.getViewport({ scale: SCALE });
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.floor(viewport.width));
          canvas.height = Math.max(1, Math.floor(viewport.height));
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) return null;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport, canvas }).promise;
          const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
          try { await page.cleanup(); } catch { /* ignore */ }
          return { data: img.data, w: canvas.width, h: canvas.height, canvas };
        } catch {
          return null;
        }
      };
      const perPage: { page: number; regions: number }[] = [];
      let pagesWithDiffs = 0;
      let firstDiff: { page: number; urlA: string; urlB: string } | null = null;
      for (let p = 1; p <= total; p += 1) {
        if (scopeSet && !scopeSet.has(p)) continue;
        const ra = await renderPage(pdfA, p);
        const rb = await renderPage(pdfB, p);
        if (!ra || !rb) continue; // a page that fails to render is skipped, like PDFCraft
        const regions = visualRegions(ra.data, ra.w, ra.h, rb.data, rb.w, rb.h, TOLERANCE);
        perPage.push({ page: p, regions: regions.length });
        if (regions.length > 0) {
          pagesWithDiffs += 1;
          // Shade the differences on the modified file's page (side-by-side
          // preview of the first differing page only, to bound memory).
          if (!firstDiff) {
            const drawBoxes = (src: HTMLCanvasElement, boxes: number[][]): string => {
              const out = document.createElement('canvas');
              out.width = src.width;
              out.height = src.height;
              const c = out.getContext('2d');
              if (!c) return '';
              c.drawImage(src, 0, 0);
              c.strokeStyle = 'rgba(220, 38, 38, 0.9)';
              c.lineWidth = Math.max(2, Math.round(src.width / 200));
              for (const b of boxes) {
                c.strokeRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
              }
              return out.toDataURL('image/png');
            };
            const urlA = drawBoxes(ra.canvas, []);
            const urlB = drawBoxes(rb.canvas, regions);
            if (urlA && urlB) {
              const aBlob = await (await fetch(urlA)).blob();
              const bBlob = await (await fetch(urlB)).blob();
              const objA = URL.createObjectURL(aBlob);
              const objB = URL.createObjectURL(bBlob);
              visualPreviewRef.current?.push(objA, objB);
              firstDiff = { page: p, urlA: objA, urlB: objB };
            }
          }
        }
        setProgress(40 + Math.round((p / Math.max(total, 1)) * 55));
        setProgressLabel(`Comparing page ${p} of ${total}...`);
      }
      try { await pdfA.cleanup(); } catch { /* ignore */ }
      try { await pdfB.cleanup(); } catch { /* ignore */ }
      setVisualResult({ pagesCompared: perPage.length, pagesWithDiffs, perPage });
      setVisualPreview(firstDiff);
      setProgress(100);
      setProgressLabel(pagesWithDiffs === 0 ? 'No visual differences found.' : `${pagesWithDiffs} page${pagesWithDiffs === 1 ? '' : 's'} with visual differences.`);
      setHasResult(true);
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
  }, [fileA, fileB, pages]);

  // ─── Compare (pdf.js text extraction + LCS line diff; PDFCraft compare_pages
  // page range and word-level replaced pairing on top) ───
  const handleCompare = useCallback(async () => {
    if (compareMode === 'visual') {
      await runVisualCompare();
      return;
    }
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
    setHasResult(false);
    setDiff(null);
    setCounts({ added: 0, removed: 0, unchanged: 0 });
    setTotalLinesA(0);
    setTotalLinesB(0);
    setReplacedCount(0);
    setDiffPages([]);
    setVisualResult(null);
    setVisualPreview(null);
    if (txtReportUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(txtReportUrlRef.current);
    setTxtReportUrl(null);
    setTxtReportSize(0);
    for (const u of visualPreviewRef.current ?? []) {
      if (u.startsWith('blob:')) URL.revokeObjectURL(u);
    }
    visualPreviewRef.current = [];

    try {
      const pdfjsLib = await import('pdfjs-dist');
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker.min.mjs';
      }
      setProgress(10);

      setProgressLabel('Reading original PDF...');
      const bufA = await fileA.arrayBuffer();
      const loadingTaskA = pdfjsLib.getDocument({ data: new Uint8Array(bufA), disableRange: true, disableStream: true });
      const pdfA = await loadingTaskA.promise;
      const allLinesA: string[] = [];
      const pagesOfA: number[] = [];
      const totalA = pdfA.numPages;
      const scopeMax = pages.trim() && numPagesB ? Math.max(totalA, numPagesB) : 0;
      const scopeList = pages.trim() ? parsePageList(pages, Math.max(scopeMax, totalA)) : null;
      const scopeSet = scopeList ? new Set(scopeList) : null;
      for (let i = 1; i <= totalA; i++) {
        if (scopeSet && !scopeSet.has(i)) continue; // PDFCraft compare_pages: limit both files to these pages
        const page = await pdfA.getPage(i);
        const textContent = await page.getTextContent();
        const items = (textContent.items as unknown as TextItemLike[]) || [];
        const lines = buildLinesFromItems(items);
        allLinesA.push(...lines);
        for (let k = 0; k < lines.length; k += 1) pagesOfA.push(i);
        setProgress(Math.round(10 + (i / totalA) * 35));
        try { await page.cleanup(); } catch { /* ignore */ }
      }
      try { await pdfA.cleanup(); } catch { /* ignore */ }
      setTotalLinesA(allLinesA.length);

      setProgressLabel('Reading modified PDF...');
      const bufB = await fileB.arrayBuffer();
      const loadingTaskB = pdfjsLib.getDocument({ data: new Uint8Array(bufB), disableRange: true, disableStream: true });
      const pdfB = await loadingTaskB.promise;
      const allLinesB: string[] = [];
      const pagesOfB: number[] = [];
      const totalB = pdfB.numPages;
      for (let i = 1; i <= totalB; i++) {
        if (scopeSet && !scopeSet.has(i)) continue;
        const page = await pdfB.getPage(i);
        const textContent = await page.getTextContent();
        const items = (textContent.items as unknown as TextItemLike[]) || [];
        const lines = buildLinesFromItems(items);
        allLinesB.push(...lines);
        for (let k = 0; k < lines.length; k += 1) pagesOfB.push(i);
        setProgress(Math.round(45 + (i / totalB) * 35));
        try { await page.cleanup(); } catch { /* ignore */ }
      }
      try { await pdfB.cleanup(); } catch { /* ignore */ }
      setTotalLinesB(allLinesB.length);

      setProgressLabel('Diffing lines...');
      setProgress(85);
      const diffResult = diffLines(allLinesA, allLinesB);
      const c = { added: 0, removed: 0, unchanged: 0 };
      for (const d of diffResult) {
        c[d.type] += 1;
      }
      // Per-line page numbers and replaced-line pairing (PDFCraft parity).
      const linePages: number[] = [];
      let ai = 0;
      let bi = 0;
      for (const d of diffResult) {
        if (d.type === 'unchanged') {
          linePages.push(pagesOfA[ai] ?? pagesOfB[bi] ?? 0);
          ai += 1;
          bi += 1;
        } else if (d.type === 'removed') {
          linePages.push(pagesOfA[ai] ?? 0);
          ai += 1;
        } else {
          linePages.push(pagesOfB[bi] ?? 0);
          bi += 1;
        }
      }
      setDiff(diffResult);
      setCounts(c);
      setDiffPages(linePages);
      setReplacedCount(countReplaced(diffResult));

      setProgressLabel('Building HTML report...');
      setProgress(95);
      const html = buildDiffHtml(fileA.name, fileB.name, allLinesA, allLinesB, diffResult, c);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      reportBlobUrlRef.current = url;
      setReportBlobUrl(url);
      setReportSize(blob.size);
      // PDFCraft-style plain-text report, downloadable alongside the HTML one.
      const txt = buildTextReport(fileA.name, fileB.name, diffResult, linePages, countReplaced(diffResult));
      const txtBlob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
      const txtUrl = URL.createObjectURL(txtBlob);
      txtReportUrlRef.current = txtUrl;
      setTxtReportUrl(txtUrl);
      setTxtReportSize(txtBlob.size);
      setProgress(100);
      setProgressLabel(`Done. ${c.added + c.removed} change${c.added + c.removed === 1 ? '' : 's'} found.`);
      setHasResult(true);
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
  }, [fileA, fileB, pages, compareMode, runVisualCompare, numPagesB]);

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

  // ─── Download the PDFCraft-style plain-text report ───
  const handleDownloadTxt = useCallback(() => {
    if (!txtReportUrl || !fileA || !fileB) return;
    const a = document.createElement('a');
    const baseA = fileA.name.replace(/\.[^.]+$/, '') || 'original';
    const baseB = fileB.name.replace(/\.[^.]+$/, '') || 'modified';
    a.href = txtReportUrl;
    a.download = `compare-${baseA}-vs-${baseB}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [txtReportUrl, fileA, fileB]);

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
    setReplacedCount(0);
    setDiffPages([]);
    setVisualResult(null);
    setVisualPreview(null);
    setPages('');
    setError(null);
    setProgress(0);
    setProgressLabel('');
    setHasResult(false);
    setIsProcessing(false);
    setIsReadingA(false);
    setIsReadingB(false);
  }, []);

  const handleResetResult = useCallback(() => {
    if (reportBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(reportBlobUrlRef.current);
    reportBlobUrlRef.current = null;
    setReportBlobUrl(null);
    setReportSize(0);
    setHasResult(false);
    setDiff(null);
    setCounts({ added: 0, removed: 0, unchanged: 0 });
    setTotalLinesA(0);
    setTotalLinesB(0);
    setReplacedCount(0);
    setDiffPages([]);
    setVisualResult(null);
    setVisualPreview(null);
    if (txtReportUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(txtReportUrlRef.current);
    setTxtReportUrl(null);
    setTxtReportSize(0);
    for (const u of visualPreviewRef.current ?? []) {
      if (u.startsWith('blob:')) URL.revokeObjectURL(u);
    }
    visualPreviewRef.current = [];
    setProgress(0);
    setProgressLabel('');
    setError(null);
  }, []);

  // ─── Swap original and modified files ───
  const handleSwap = useCallback(() => {
    const prevA = fileA;
    const prevB = fileB;
    const prevNA = numPagesA;
    const prevNB = numPagesB;
    setFileA(prevB);
    setFileB(prevA);
    setNumPagesA(prevNB);
    setNumPagesB(prevNA);
    if (reportBlobUrlRef.current?.startsWith('blob:')) URL.revokeObjectURL(reportBlobUrlRef.current);
    reportBlobUrlRef.current = null;
    setReportBlobUrl(null);
    setReportSize(0);
    setHasResult(false);
    setDiff(null);
    setCounts({ added: 0, removed: 0, unchanged: 0 });
    setTotalLinesA(0);
    setTotalLinesB(0);
    setReplacedCount(0);
    setDiffPages([]);
    setVisualResult(null);
    setVisualPreview(null);
    setError(null);
    setProgress(0);
    setProgressLabel('');
  }, [fileA, fileB, numPagesA, numPagesB]);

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
          <span className={`inline-flex h-2 w-2 rounded-full ${role === 'a' ? 'bg-blue-500' : 'bg-primary/50'}`} />
          {label}
        </div>
        {!file ? (
          <PdfUploadDropzone
            fileInputRef={fileInputRef}
            onDrop={onDrop}
            onDragOver={(e) => handleDragOver(e, role)}
            onDragLeave={handleDragLeave}
            onFileInput={onFileInput}
            dragOver={isActive}
            isProcessing={isReading}
            ariaLabel={`${label}: click, drag and drop, or paste a PDF`}
            accept="application/pdf,.pdf"
            multiple={false}
            buttonLabel="Select PDF files"
          />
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
      <div className={hasBothFiles ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 1: HERO (gold-standard small-size pattern from PDF Compressor)
            ═══════════════════════════════════════════════════════════════════ */}
        {!hasBothFiles && (
          <PdfToolHero
            icon={<GitCompareArrows className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Compare"
            tagline="Upload two PDFs and see the text differences side by side. Green = added, red = removed, gray = unchanged. Download the report as HTML. 100% browser-based."
          />
        )}

        {/* SECTION 2: STATS BAR removed per user request — all 4 stat entries
            were removed across Tasks 31 + 33, leaving an empty MARKETING_STATS
            array. Removing the whole block to avoid an empty stats bar. */}

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 3: TOOL
            ═══════════════════════════════════════════════════════════════════ */}
        <section id="tool" className="bg-background scroll-mt-14">
          <div className={hasBothFiles ? 'px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0' : 'px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-2 sm:py-4'}>
              {!hasBothFiles ? (
                <div className="max-w-2xl mx-auto">
                  {/* ── PRE-UPLOAD: two upload boxes ── */}
                  <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                    {renderUploadBox('a', 'Original', fileA, numPagesA, isReadingA, handleFileInputA, handleDropA, fileInputRefA, () => { setFileA(null); setNumPagesA(null); })}
                    {renderUploadBox('b', 'Modified', fileB, numPagesB, isReadingB, handleFileInputB, handleDropB, fileInputRefB, () => { setFileB(null); setNumPagesB(null); })}
                  </div>
                  {error && (
                    <div className="mt-3 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                </div>
              ) : hasResult ? (
                /* ── RESULT CARD (success card with diff view) ── */
                <div className="max-w-3xl mx-auto">
                  <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                    <CardContent className="p-3 sm:p-5 space-y-4">
                      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                        <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/50/15 text-primary shrink-0">
                          <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-foreground">Diff ready!</div>
                          <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {compareMode === 'visual' && visualResult
                              ? `${visualResult.pagesCompared} page${visualResult.pagesCompared === 1 ? '' : 's'} compared · ${visualResult.pagesWithDiffs} with visual differences`
                              : `+${counts.added} added · -${counts.removed} removed · =${counts.unchanged} unchanged · ${changePct}% changed`}
                          </div>
                        </div>
                        {compareMode === 'text' && (
                          <Button
                            onClick={handleDownload}
                            className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                          >
                            <Download className="h-4 w-4" /> Download report
                          </Button>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-2 sm:gap-3">
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-primary/10 border border-primary/40">
                          <div className="flex items-center justify-center gap-1 text-[10px] text-primary mb-0.5">
                            <Plus className="h-3 w-3" /> Added
                          </div>
                          <div className="text-xs sm:text-sm font-bold text-primary tabular-nums">{counts.added}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-red-500/10 border border-red-500/40">
                          <div className="flex items-center justify-center gap-1 text-[10px] text-red-700 dark:text-red-300 mb-0.5">
                            <Minus className="h-3 w-3" /> Removed
                          </div>
                          <div className="text-xs sm:text-sm font-bold text-red-700 dark:text-red-300 tabular-nums">{counts.removed}</div>
                        </div>
                        <div className="text-center p-2 sm:p-3 rounded-lg bg-background/60 border border-border/40">
                          <div className="flex items-center justify-center gap-1 text-[10px] text-muted-foreground mb-0.5">
                            <Equal className="h-3 w-3" /> Unchanged
                          </div>
                          <div className="text-xs sm:text-sm font-bold text-foreground tabular-nums">{counts.unchanged}</div>
                        </div>
                        {compareMode === 'text' && (
                          <div className="text-center p-2 sm:p-3 rounded-lg bg-amber-500/10 border border-amber-500/40">
                            <div className="flex items-center justify-center gap-1 text-[10px] text-amber-700 dark:text-amber-300 mb-0.5">
                              <GitCompareArrows className="h-3 w-3" /> Replaced
                            </div>
                            <div className="text-xs sm:text-sm font-bold text-amber-700 dark:text-amber-300 tabular-nums">{replacedCount}</div>
                          </div>
                        )}
                      </div>
                      {compareMode === 'text' && counts.added === 0 && counts.removed === 0 && (
                        <p className="text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-lg px-3 py-2 text-center">
                          The documents&rsquo; text is identical.
                        </p>
                      )}
                      <p className="text-[10px] sm:text-[11px] text-muted-foreground tabular-nums text-center">
                        Orig: {totalLinesA} line{totalLinesA === 1 ? '' : 's'} · Mod: {totalLinesB} line{totalLinesB === 1 ? '' : 's'} · HTML report: {formatBytes(reportSize)}{txtReportUrl ? ` · TXT report: ${formatBytes(txtReportSize)}` : ''}
                      </p>
                      {/* Visual compare results (PDFCraft visual compare) */}
                      {compareMode === 'visual' && visualResult && (
                        <div className="rounded-lg border border-border/40 bg-card p-3 space-y-3">
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <p className="text-xs font-bold text-foreground">
                              {visualResult.pagesWithDiffs === 0
                                ? 'No visual differences found.'
                                : `${visualResult.pagesWithDiffs} page${visualResult.pagesWithDiffs === 1 ? '' : 's'} with visual differences`}
                            </p>
                            <p className="text-[10px] text-muted-foreground tabular-nums">{visualResult.pagesCompared} pages compared · tolerance 24 · 72 DPI</p>
                          </div>
                          {visualResult.perPage.length > 0 && (
                            <div className="max-h-40 overflow-y-auto rounded border border-border/40 divide-y divide-border/30">
                              {visualResult.perPage.map((r) => (
                                <div key={r.page} className="flex items-center justify-between px-3 py-1.5 text-[11px]">
                                  <span className="font-semibold text-foreground tabular-nums">Page {r.page}</span>
                                  <span className={`tabular-nums ${r.regions > 0 ? 'text-red-600 dark:text-red-400 font-semibold' : 'text-muted-foreground'}`}>
                                    {r.regions} difference region{r.regions === 1 ? '' : 's'}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                          {visualPreview && (
                            <div>
                              <p className="text-[10px] font-bold text-foreground uppercase tracking-wider mb-2">First difference — page {visualPreview.page} (boxes drawn on the modified copy)</p>
                              <div className="grid grid-cols-2 gap-3">
                                <figure className="text-center">
                                  <img src={visualPreview.urlA} alt={`Original page ${visualPreview.page}`} className="w-full border border-border/40 bg-white" />
                                  <figcaption className="text-[10px] text-muted-foreground mt-1">Original</figcaption>
                                </figure>
                                <figure className="text-center">
                                  <img src={visualPreview.urlB} alt={`Modified page ${visualPreview.page} with differences boxed`} className="w-full border border-border/40 bg-white" />
                                  <figcaption className="text-[10px] text-muted-foreground mt-1">Modified — differences boxed</figcaption>
                                </figure>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                      {/* Diff view (compact, scrollable) */}
                      {compareMode === 'text' && (
                      <div className="rounded-lg border border-border/40 bg-card overflow-hidden">
                        <div className="px-3 py-2 border-b border-border/40 flex items-center gap-3 flex-wrap">
                          <div className="flex items-center gap-1.5 text-[10px] font-semibold text-primary">
                            <Plus className="h-3 w-3" /> Added ({counts.added})
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] font-semibold text-red-700 dark:text-red-300">
                            <Minus className="h-3 w-3" /> Removed ({counts.removed})
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground">
                            <Equal className="h-3 w-3" /> Unchanged ({counts.unchanged})
                          </div>
                        </div>
                        <div className="overflow-y-auto text-[11px] font-mono max-h-[300px]">
                          {diff && diff.length === 0 && (
                            <div className="p-4 text-center text-muted-foreground">No text was found in either PDF.</div>
                          )}
                          {diff && diff.slice(0, 800).map((line, i) => {
                            const sign = line.type === 'added' ? '+' : line.type === 'removed' ? '-' : '=';
                            const bg = line.type === 'added'
                              ? 'bg-primary/10 text-primary'
                              : line.type === 'removed'
                                ? 'bg-red-500/10 text-red-900 dark:text-red-200'
                                : 'text-muted-foreground';
                            return (
                              <div key={i} className={`flex items-start gap-2 px-3 py-0.5 border-b border-border/20 ${bg}`}>
                                <span className="font-bold w-3 shrink-0 select-none">{sign}</span>
                                {diffPages[i] ? (
                                  <span className="shrink-0 text-[9px] font-bold px-1 py-0.5 rounded bg-black/5 dark:bg-white/10 tabular-nums" title={`Page ${diffPages[i]}`}>P{diffPages[i]}</span>
                                ) : null}
                                <span className="flex-1 whitespace-pre-wrap break-words leading-relaxed">{line.text}</span>
                              </div>
                            );
                          })}
                          {diff && diff.length > 800 && (
                            <div className="p-3 text-center text-[10px] text-muted-foreground">
                              Showing first 800 lines. Download the report to see all {diff.length} lines.
                            </div>
                          )}
                        </div>
                      </div>
                      )}
                      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                        <Button
                          variant="outline"
                          onClick={handleResetResult}
                          className="rounded-full px-5 py-2.5 h-auto"
                        >
                          <RotateCw className="h-3.5 w-3.5" /> Compare again
                        </Button>
                        {compareMode === 'text' && txtReportUrl && (
                          <Button
                            variant="outline"
                            onClick={handleDownloadTxt}
                            className="rounded-full px-5 py-2.5 h-auto"
                          >
                            <FileDown className="h-3.5 w-3.5" /> Download report (TXT)
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          onClick={handleReset}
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
                  {/* LEFT NAV RAIL — shared component, all 40 PDF tools */}
                  <PdfToolNavRail activeHref="/pdf-compare/" />
                  {/* WORKSPACE — existing split-view */}
                  <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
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
                    /* ── Mobile-only settings drawer (Compare PDFs tool — desktop lg+ completely untouched) ── */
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
                  {/* Persistent file inputs — always in DOM so "Replace" works post-upload */}
                  <input
                    ref={fileInputRefA}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleFileInputA}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <input
                    ref={fileInputRefB}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleFileInputB}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                  <PdfToolWorkspace
                    title="Compare PDFs"
                    icon={<GitCompareArrows className="h-5 w-5" />}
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
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4 gap-3">
                        {/* Two file cards side by side */}
                        <div className="grid grid-cols-2 gap-3">
                          <Card className="border-border/40">
                            <CardContent className="p-3 sm:p-4">
                              <div className="flex items-start gap-2.5">
                                <div className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                                  <FileText className="h-4 w-4 sm:h-5 sm:w-5" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30 px-2 py-0.5 text-[10px] font-bold mb-1">
                                    Original
                                  </span>
                                  <p className="text-[11px] sm:text-xs font-bold text-foreground truncate">{fileA?.name}</p>
                                  <p className="text-[10px] text-muted-foreground mt-0.5 tabular-nums">
                                    {fileA ? formatBytes(fileA.size) : ''}
                                    {numPagesA ? ` · ${numPagesA} page${numPagesA === 1 ? '' : 's'}` : ''}
                                  </p>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                          <Card className="border-border/40">
                            <CardContent className="p-3 sm:p-4">
                              <div className="flex items-start gap-2.5">
                                <div className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                                  <FileText className="h-4 w-4 sm:h-5 sm:w-5" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/50/15 text-primary border border-primary/30 px-2 py-0.5 text-[10px] font-bold mb-1">
                                    Modified
                                  </span>
                                  <p className="text-[11px] sm:text-xs font-bold text-foreground truncate">{fileB?.name}</p>
                                  <p className="text-[10px] text-muted-foreground mt-0.5 tabular-nums">
                                    {fileB ? formatBytes(fileB.size) : ''}
                                    {numPagesB ? ` · ${numPagesB} page${numPagesB === 1 ? '' : 's'}` : ''}
                                  </p>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        </div>
                        {/* Real PDF first-page previews — side by side */}
                        <div className="flex-1 grid grid-cols-2 gap-3 min-h-[180px]">
                          <div className="relative bg-muted/60 dark:bg-slate-800 border border-border/40 flex items-center justify-center p-2 overflow-hidden" style={{ aspectRatio: '1/1.414' }}>
                            <canvas
                              ref={previewCanvasARef}
                              data-file-idx={0}
                              className="bg-white shadow-sm border border-slate-200 dark:border-slate-600"
                              style={{ maxWidth: '100%', maxHeight: '100%' }}
                            />
                            {!fileA && (
                              <span className="absolute inset-0 flex items-center justify-center text-[10px] text-muted-foreground text-center px-3">Load the original PDF to preview its first page</span>
                            )}
                          </div>
                          <div className="relative bg-muted/60 dark:bg-slate-800 border border-border/40 flex items-center justify-center p-2 overflow-hidden" style={{ aspectRatio: '1/1.414' }}>
                            <canvas
                              ref={previewCanvasBRef}
                              data-file-idx={1}
                              className="bg-white shadow-sm border border-slate-200 dark:border-slate-600"
                              style={{ maxWidth: '100%', maxHeight: '100%' }}
                            />
                            {!fileB && (
                              <span className="absolute inset-0 flex items-center justify-center text-[10px] text-muted-foreground text-center px-3">Load the modified PDF to preview its first page</span>
                            )}
                          </div>
                        </div>
                        {isProcessing && (
                          <p className="text-center text-[11px] text-muted-foreground leading-snug">
                            {progressLabel || 'Comparing PDFs…'}
                          </p>
                        )}
                      </div>
                    }
                    rightPane={
                      <div className="w-full">
                        {/* ── COMPARE MODE + PAGES (PDFCraft parity) ── */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <label htmlFor="pc-mode" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">
                            Compare mode
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setCompareMode('text')}
                              className={`px-3 py-2 text-xs font-semibold border transition-colors ${compareMode === 'text' ? 'border-primary bg-primary/10 text-primary' : 'border-border/60 text-muted-foreground hover:bg-muted/50'}`}
                              aria-pressed={compareMode === 'text'}
                            >
                              Text differences
                            </button>
                            <button
                              type="button"
                              onClick={() => setCompareMode('visual')}
                              className={`px-3 py-2 text-xs font-semibold border transition-colors ${compareMode === 'visual' ? 'border-primary bg-primary/10 text-primary' : 'border-border/60 text-muted-foreground hover:bg-muted/50'}`}
                              aria-pressed={compareMode === 'visual'}
                            >
                              Visual (pixel) differences
                            </button>
                          </div>
                          <label htmlFor="pc-pages" className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mt-3 mb-1.5">
                            Pages
                          </label>
                          <input
                            id="pc-pages"
                            type="text"
                            value={pages}
                            onChange={(e) => setPages(e.target.value)}
                            placeholder="All pages"
                            className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                            aria-label="Page range to compare, for example 1-5, 8"
                          />
                          {pages.trim() && parsePageList(pages, Math.max(numPagesA ?? 1, numPagesB ?? 1)) === null ? (
                            <p className="text-[11px] text-red-500 mt-1">Enter valid page numbers like 1-3, 5.</p>
                          ) : (
                            <p className="text-[11px] text-muted-foreground mt-1">
                              {compareMode === 'text'
                                ? 'Only these pages of both PDFs are compared. Leave empty for every page.'
                                : 'Pages are compared one by one, original against modified, at 72 DPI.'}
                            </p>
                          )}
                        </div>
                        {/* Summary placeholder */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <p className="text-sm font-bold uppercase tracking-wide text-foreground mb-1.5">Diff summary</p>
                          <p className="text-xs text-muted-foreground leading-snug">
                            Click "Compare PDFs" below to extract text from both PDFs and run the LCS line diff. The summary (added, removed, unchanged counts) will appear here.
                          </p>
                        </div>
                        {/* Swap files button */}
                        <div className="border-b border-border/70 py-4 px-3 -mx-1">
                          <button
                            type="button"
                            onClick={handleSwap}
                            disabled={isProcessing}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-foreground bg-background border border-border hover:bg-muted disabled:opacity-50 disabled:pointer-events-none transition-colors"
                          >
                            <GitCompareArrows className="h-3.5 w-3.5" /> Swap original ↔ modified
                          </button>
                        </div>
                        {/* Informational always-selected button rows */}
                        <button
                          type="button"
                          onClick={() => {}}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors last:border-b-0 -mx-1 bg-primary/5"
                          aria-pressed={true}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">LCS line diff</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Longest common subsequence finds added, removed, unchanged lines</p>
                          </div>
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {}}
                          className="group flex w-full items-center justify-between gap-3 border-b border-border/70 py-4 px-3 text-left transition-colors last:border-b-0 -mx-1 bg-primary/5"
                          aria-pressed={true}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold uppercase tracking-wide text-primary">Text content only</p>
                            <p className="mt-0.5 text-xs text-muted-foreground leading-snug">Compares text layer — not visual layout or images</p>
                          </div>
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all bg-primary border-primary text-primary-foreground scale-100">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                          </div>
                        </button>
                      </div>
                    }
                    actionLabel={diff ? 'Re-run Compare' : 'Compare PDFs'}
                    onAction={handleCompare}
                    isProcessing={isProcessing}
                    progress={isProcessing ? progress : null}
                    actionHint={isProcessing && progressLabel ? progressLabel : 'Compares text content only — visual layout and images are not diffed'}
                  />
                  {error && !isProcessing && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                      {error}
                    </div>
                  )}
                </div>
                </div>
              )}

              {/* ── Mobile-only settings drawer controls (Compare PDFs tool — desktop lg+ uses inline sidebar, untouched) ──
                  GATED: only rendered while the split-view workspace exists (both files uploaded, no result yet). */}
              {hasBothFiles && !hasResult && (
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


        {!hasBothFiles && (<>
          {/* Demo image — clean text-free illustration with SEO microdata */}
          <ToolDemoImage
          src="/images/pdf-tools/pdf-compare.webp"
          alt="Free online PDF compare tool illustration showing two documents compared under a magnifying glass"
          ariaLabel="pdf-compare illustration"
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
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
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
              <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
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
            SECTION 7.5: COMPLETE A-TO-Z GUIDE (long-form SEO content)
            ═══════════════════════════════════════════════════════════════════ */}
        <section className="bg-muted/20 scroll-mt-14" aria-label="Complete guide to PDF comparison">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-5 sm:mb-8">
                <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">
                  Complete Guide
                </div>
                <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">
                  PDF Compare: The Complete A-to-Z Guide
                </h2>
                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-muted-foreground leading-relaxed">
                  Everything you need to know about diffing two PDFs side by side — how LCS line diff works, color-coded changes, and how to ship a clean report.
                </p>
              </div>

              <article className="prose prose-sm sm:prose-base max-w-none prose-headings:scroll-mt-14 prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-foreground prose-p:text-muted-foreground prose-p:leading-relaxed prose-li:text-muted-foreground prose-li:leading-relaxed prose-strong:text-foreground">

                <h3>What Is a PDF Compare Tool?</h3>
                <p>
                  A <strong>PDF compare tool</strong> is a tool that takes two PDF files (an
                  original and a modified version) and shows you exactly what changed between
                  them. Instead of opening both PDFs side by side and scanning each page by
                  eye, you drop both files onto the tool, click once, and get back a
                  color-coded diff that highlights added lines in green, removed lines in red,
                  and unchanged lines in gray.
                </p>
                <p>
                  Think of it as a spell-checker for documents. You give the tool two versions
                  of a contract, report, or policy and it tells you exactly which lines were
                  added, which were removed, and which stayed the same. Nothing is uploaded.
                  Nothing is sent to a server. Every line of text is pulled out inside your
                  browser with the open-source pdf.js library.
                </p>

                <h3>Why Use Our Free PDF Compare Tool?</h3>
                <p>Here are five reasons people pick our tool:</p>
                <ul>
                  <li>
                    <strong>Side-by-side diff view.</strong> Drop both PDFs and the tool shows
                    you the original on the left, the modified on the right, with every change
                    highlighted. Added lines in green, removed in red, unchanged in gray.
                  </li>
                  <li>
                    <strong>Line-level LCS diff.</strong> The tool runs a longest common
                    subsequence (LCS) line diff between the two PDFs. The result is a clean,
                    easy-to-read list of changes — the same idea used by most text-diff tools.
                  </li>
                  <li>
                    <strong>Change counts at a glance.</strong> See the total count of added,
                    removed, and unchanged lines at the top of the result so you can tell at a
                    glance how different the two files are.
                  </li>
                  <li>
                    <strong>Downloadable HTML report.</strong> Click Download Report to save
                    the full diff as a single HTML file you can email to a client, attach to a
                    ticket, or archive for compliance.
                  </li>
                  <li>
                    <strong>100% browser-based and free.</strong> No software to install. No
                    sign up. No PDF is ever uploaded to a server. All diffing happens inside
                    your browser with pdf.js. Free and unlimited forever.
                  </li>
                </ul>

                <h3>How PDF Comparison Works: A Simple Explanation</h3>
                <p>
                  Behind the screen, the tool uses two built-in browser features: the
                  open-source <strong>pdf.js</strong> library and a JavaScript implementation
                  of the <strong>LCS line diff</strong> algorithm. When you click Compare, the
                  tool does four things:
                </p>
                <p>
                  First, pdf.js parses both PDFs and loads every page into memory. Second, it
                  calls <code>getTextContent()</code> on every page of both files, which
                  returns every text run with its position. Third, the tool groups these runs
                  into lines and sorts them in reading order — one list of lines for the
                  original, one for the modified. Fourth, it runs LCS on the two line lists to
                  find the longest run of unchanged lines, then marks the rest as added or
                  removed. The result is wrapped in color-coded HTML so added lines show in
                  green, removed in red, and unchanged in gray.
                </p>
                <p>
                  All of this happens inside your browser. The original PDFs never leave your
                  device. That means your contracts, legal briefs, financial statements, or
                  compliance documents stay completely private — perfect for sensitive material
                  you do not want to send through a cloud diff service.
                </p>

                <h3>Step-by-Step: Using the PDF Compare Tool</h3>
                <p>Follow these four steps to diff two PDFs side by side:</p>
                <ol>
                  <li>
                    <strong>Add the original PDF.</strong> Click the first drop zone and pick
                    the original (or earlier) PDF, drag and drop the file, or paste from your
                    clipboard. The page count and file size appear below the drop zone.
                  </li>
                  <li>
                    <strong>Add the modified PDF.</strong> Click the second drop zone and pick
                    the modified (or later) PDF the same way. The tool shows both files side by
                    side so you can confirm which is which.
                  </li>
                  <li>
                    <strong>Click Compare.</strong> Watch the progress bar move page by page
                    through both PDFs (Extracting text from page 5 of 30…). The tool pulls
                    every text run, groups them into lines, and runs the LCS diff.
                  </li>
                  <li>
                    <strong>Review and download.</strong> See the color-coded diff below the
                    drop zones. Added lines in green, removed in red, unchanged in gray. Click
                    Download Report to save the full diff as a single HTML file.
                  </li>
                </ol>

                <h3>Real-World Examples of PDF Comparison</h3>
                <p>Here are three real jobs where a PDF compare tool saves hours of work:</p>
                <ul>
                  <li>
                    <strong>A revised contract from a client.</strong> A freelancer sends a
                    12-page contract to a client. The client signs and sends back a 12-page PDF
                    with subtle wording changes. The freelancer drops both versions into the
                    tool, clicks Compare, and sees exactly which clauses changed — no missed
                    edits before signing.
                  </li>
                  <li>
                    <strong>An updated policy from legal.</strong> An HR lead gets a revised
                    30-page employee policy PDF from legal. They drop the old and new versions
                    in, click Compare, and review the diff so they can brief the team on what
                    changed in the next all-hands.
                  </li>
                  <li>
                    <strong>A redlined report from an editor.</strong> A writer sends a 20-page
                    report to an editor and gets back a revised PDF. They drop both versions
                    in, click Compare, and walk through the green-added and red-removed lines
                    to accept or reject each change.
                  </li>
                </ul>

                <h3>Who Uses a PDF Compare Tool? Industries and Roles</h3>
                <p>Lots of people need to diff two versions of a PDF. Here are five common groups:</p>
                <ul>
                  <li>
                    <strong>Legal &amp; contracts.</strong> Lawyers compare revised contracts,
                    redline briefs, and amended filings so they can spot every change a
                    counterparty made before signing. The diff is the difference between a
                    fair deal and a hidden clause.
                  </li>
                  <li>
                    <strong>HR &amp; compliance.</strong> HR leads compare revised employee
                    handbooks, policies, and benefit summaries so they can brief the team on
                    what changed and update training materials.
                  </li>
                  <li>
                    <strong>Writers &amp; editors.</strong> Writers compare draft and edited
                    versions of reports, white papers, and articles so they can review each
                    editorial change and accept or reject them.
                  </li>
                  <li>
                    <strong>Compliance &amp; audit.</strong> Auditors compare original and
                    revised financial statements, regulatory filings, and disclosure documents
                    so they can verify exactly what changed between versions.
                  </li>
                  <li>
                    <strong>Product &amp; spec reviews.</strong> Product managers compare
                    revised spec sheets, requirements docs, and design briefs so they can
                    confirm what changed in the latest revision before sharing with the team.
                  </li>
                </ul>

                <h3>PDF Compare Glossary: Key Terms Explained</h3>
                <p>These six words show up a lot when people talk about diffing PDFs. Here is what each one means:</p>
                <dl>
                  <div>
                    <dt><strong>Diff</strong></dt>
                    <dd>Short for difference. A diff is a list of changes between two versions
                    of a file. A line diff shows which lines were added, which were removed, and
                    which stayed the same. Our tool produces a line diff between two PDFs.</dd>
                  </div>
                  <div>
                    <dt><strong>LCS</strong></dt>
                    <dd>Longest Common Subsequence. A classic computer science algorithm that
                    finds the longest run of lines that are the same in both versions, then
                    marks the rest as added or removed. The result is a clean diff with the
                    fewest possible changes shown.</dd>
                  </div>
                  <div>
                    <dt><strong>Text Layer</strong></dt>
                    <dd>The actual words stored inside a PDF, separate from how they are drawn
                    on the page. Real PDFs have a text layer you can search and copy. Scanned
                    PDFs are just photos of pages and have no text layer — so the diff is
                    empty.</dd>
                  </div>
                  <div>
                    <dt><strong>Reading Order</strong></dt>
                    <dd>The order in which text is read on a page, usually top-to-bottom and
                    left-to-right (in English). The tool rebuilds reading order by sorting text
                    runs by their vertical and horizontal positions on the page.</dd>
                  </div>
                  <div>
                    <dt><strong>Color-Coded Diff</strong></dt>
                    <dd>A diff view that uses colors to mark changes. Green for added lines
                    (new in the modified version), red for removed lines (gone from the
                    original), and gray for unchanged lines. Easy to scan at a glance.</dd>
                  </div>
                  <div>
                    <dt><strong>pdf.js</strong></dt>
                    <dd>An open-source JavaScript library from Mozilla that parses and renders
                    PDF files inside a browser. We use it to read the text layer out of each PDF
                    page without sending the file to a server.</dd>
                  </div>
                </dl>

                <h3>Tips for Getting the Best Results</h3>
                <p>Follow these five tips and your diff will read clean and catch every change:</p>
                <ul>
                  <li>
                    <strong>Use real PDFs, not scans.</strong> The tool reads the text layer
                    inside the PDF. If either PDF is just photos of pages (a scan), there is no
                    text to diff and the result will be empty. Run an OCR tool first.
                  </li>
                  <li>
                    <strong>Compare similar documents.</strong> The tool works best when both
                    PDFs are versions of the same document. Comparing two unrelated PDFs will
                    show every line as added or removed — not useful.
                  </li>
                  <li>
                    <strong>Check the change counts first.</strong> The tool shows the total
                    count of added, removed, and unchanged lines at the top. If the numbers look
                    surprisingly big, the PDFs may be very different or one may be a scanned
                    version with no text layer.
                  </li>
                  <li>
                    <strong>Expect line diff, not visual diff.</strong> The tool compares text
                    content only. If you move a paragraph, change a font, or swap an image, the
                    text may be the same so the diff may show no changes. For a visual pixel
                    diff, use a dedicated image-compare tool on rendered page images.
                  </li>
                  <li>
                    <strong>Download the report for the archive.</strong> Click Download
                    Report to save the full diff as a single HTML file. Email it to the team,
                    attach it to the contract ticket, or archive it for compliance — the report
                    is a stable record of what changed.
                  </li>
                </ul>

                <h3>Common Mistakes to Avoid</h3>
                <p>These four mistakes cause most PDF compare problems:</p>
                <ul>
                  <li>
                    <strong>Comparing scanned PDFs.</strong> A scanned PDF has no text layer —
                    it is just photos of pages. The diff will be empty. Run an OCR tool first
                    to add a text layer, then compare.
                  </li>
                  <li>
                    <strong>Expecting visual layout changes to show up.</strong> The tool
                    compares text content only. If you swap a font, move a paragraph, or change
                    an image, the text may be the same so the diff shows no changes.
                  </li>
                  <li>
                    <strong>Comparing two completely different documents.</strong> The LCS
                    algorithm finds the longest run of unchanged lines. If the two PDFs are
                    unrelated, every line will show as added or removed and the diff is not
                    useful.
                  </li>
                  <li>
                    <strong>Trusting the diff on multi-column PDFs.</strong> Multi-column PDFs
                    (like magazines and newsletters) may extract in the wrong reading order
                    because pdf.js reads position-by-position, not column-by-column. The diff
                    may show false changes — read carefully.
                  </li>
                </ul>

                <h3>PDF Compare vs Other Diff Tools</h3>
                <p>
                  A <strong>text diff tool</strong> like Git diff or VS Code compares plain
                  text files line by line. The trade-off is that you have to extract the text
                  from the PDF first — which is exactly the step our tool does for you. Use a
                  text diff tool when you already have the text out of the PDF.
                </p>
                <p>
                  A <strong>PDF compare tool</strong> like ours reads both PDFs, extracts the
                  text in reading order, runs the LCS diff, and shows you a color-coded result
                  in one click — no pre-extraction required. Use PDF compare when you have two
                  PDF files and want to know what changed; use a text diff tool when you
                  already have the text out and want to compare revisions in your editor. Most
                  legal and compliance teams use both tools together — PDF compare for the
                  initial diff, text diff for the redline editing pass.
                </p>

                <h3>Ready to Compare Your PDFs?</h3>
                <p>
                  You now know what a PDF compare tool is, how pdf.js and the LCS algorithm
                  work together inside your browser, who uses it, and what mistakes to avoid.
                  The next step is to try it yourself. Open the tool above, drop your original
                  and modified PDFs onto the two upload zones, click Compare, and review the
                  color-coded diff. In a few seconds you will see every added, removed, and
                  unchanged line at a glance — and you can download the full report as a single
                  HTML file. It is free, private, and runs fully inside your browser.
                </p>
                <p>
                  <a href="#tool">Jump back to the PDF compare tool above ↑</a>
                </p>

              </article>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════
            SECTION 6.5: RELATED PDF TOOLS (A-Z of all other PDF tools)
            ═══════════════════════════════════════════════════════════════════ */}
        <RelatedPdfTools currentHref="/pdf-compare/" />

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
