import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, EyeOff, Search, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import type { PdfToolDefinition } from '../../config/pdfToolsRegistry';
import { COLOR_LOCK, RESPONSIVE_LOCK } from '../../config/designTokens';
import {
  downloadBytes,
  downloadDataUrl,
  extractEmbeddedImagesFromPdf,
  extractTextByPage,
  formatBytes,
  inspectPdfFile,
  openPdfJsDocument,
  readFileBytes,
  rebuildRasterPdf,
  renderPdfPageToCanvas,
  renderThumbnails,
  safeBaseName,
  type LoadedPdfInfo,
  type PageTextExtract,
} from '../../utils/pdfCore';
import { PDF_INPUT_CLASS, PDF_LABEL_CLASS, PdfDropzone, PdfStatusBanner } from './PdfDropzone';
import { PdfWorkspaceDashboard } from './PdfWorkspaceDashboard';
import { PdfPageBar } from './PdfStudioPrimitives';

interface Props {
  tool: PdfToolDefinition;
}

function getPasswordStrength(pw: string): { label: string; score: number; color: string } {
  if (!pw) return { label: 'Empty', score: 0, color: 'bg-slate-200 dark:bg-slate-700' };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw) || /[^a-zA-Z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { label: 'Weak', score: 33, color: 'bg-rose-500' };
  if (score === 2) return { label: 'Medium', score: 66, color: 'bg-amber-500' };
  return { label: 'Strong', score: 100, color: 'bg-emerald-500' };
}

export default function SecurityViewPdfTools({ tool }: Props) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [pdfInfo, setPdfInfo] = useState<LoadedPdfInfo | null>(null);
  const [secondPdf, setSecondPdf] = useState<LoadedPdfInfo | null>(null);
  const [previewThumb, setPreviewThumb] = useState('');
  const [secondThumb, setSecondThumb] = useState('');

  // Protect / Unlock
  const [userPassword, setUserPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [ownerPassword, setOwnerPassword] = useState('');
  const [allowPrint, setAllowPrint] = useState(true);
  const [allowCopy, setAllowCopy] = useState(false);
  const [allowModify, setAllowModify] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState('');
  const [lockedFile, setLockedFile] = useState<File | null>(null);

  // Metadata
  const [meta, setMeta] = useState({ title: '', author: '', subject: '', keywords: '', creator: '', producer: '' });

  // Sanitize
  const [sanitizeFlatten, setSanitizeFlatten] = useState(false);

  // Redact
  const [redactPage, setRedactPage] = useState(1);
  const [redactImg, setRedactImg] = useState('');
  const [redactBoxes, setRedactBoxes] = useState<Array<{ page: number; xPct: number; yPct: number; wPct: number; hPct: number }>>([]);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragCurrent, setDragCurrent] = useState<{ x: number; y: number } | null>(null);

  // Viewer / Reader
  const [viewPage, setViewPage] = useState(1);
  const [zoom, setZoom] = useState(1.15);
  const [viewDataUrl, setViewDataUrl] = useState('');
  const [viewDataUrl2, setViewDataUrl2] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchHits, setSearchHits] = useState<number[]>([]);
  const [readerTheme, setReaderTheme] = useState<'light' | 'sepia' | 'dark'>('light');
  const [readerSpread, setReaderSpread] = useState(false);

  // Word count / Compare / Image extract
  const [pageTexts, setPageTexts] = useState<PageTextExtract[]>([]);
  const [diffLines, setDiffLines] = useState<Array<{ value: string; added?: boolean; removed?: boolean }>>([]);
  const [extractedImages, setExtractedImages] = useState<Array<{ name: string; dataUrl: string; w: number; h: number }>>([]);

  const clearFeedback = () => {
    setError(null);
    setSuccess(null);
  };

  useEffect(() => {
    let active = true;
    const render = async () => {
      if (!pdfInfo) return;
      if (tool.engine !== 'viewer' && tool.engine !== 'reader' && tool.engine !== 'redact') return;
      try {
        const pdf = await openPdfJsDocument(pdfInfo.bytes);
        const safeP = Math.max(1, Math.min(pdf.numPages, tool.engine === 'redact' ? redactPage : viewPage));
        const canvas = await renderPdfPageToCanvas(pdf, safeP, tool.engine === 'redact' ? 1.4 : zoom, {
          invert: tool.engine === 'reader' && readerTheme === 'dark',
        });
        if (!active) { await pdf.destroy(); return; }
        const url1 = canvas.toDataURL('image/png');
        if (tool.engine === 'redact') setRedactImg(url1);
        else setViewDataUrl(url1);
        if (tool.engine === 'reader' && readerSpread && safeP + 1 <= pdf.numPages) {
          const c2 = await renderPdfPageToCanvas(pdf, safeP + 1, zoom, { invert: readerTheme === 'dark' });
          if (active) setViewDataUrl2(c2.toDataURL('image/png'));
        } else if (active) setViewDataUrl2('');
        await pdf.destroy();
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Preview render failed.');
      }
    };
    render();
    return () => { active = false; };
  }, [pdfInfo, viewPage, redactPage, zoom, readerTheme, readerSpread, tool.engine]);

  const loadMainPdf = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    clearFeedback();
    if (tool.engine === 'unlock') {
      setLockedFile(file);
      setSuccess(`Selected ${file.name} (${formatBytes(file.size)}). Enter the password to unlock.`);
      return;
    }
    setBusy('Loading PDF dashboard...');
    try {
      const info = await inspectPdfFile(file);
      const thumbs = await renderThumbnails(info.bytes, 1, 0.45);
      setPdfInfo(info);
      setPreviewThumb(thumbs[0]?.dataUrl ?? '');
      setViewPage(1);
      setRedactPage(1);
      setRedactBoxes([]);
      setSearchHits([]);
      setExtractedImages([]);
      setDiffLines([]);

      if (tool.engine === 'metadata') {
        const doc = await PDFDocument.load(info.bytes, { ignoreEncryption: true });
        setMeta({
          title: doc.getTitle() ?? '',
          author: doc.getAuthor() ?? '',
          subject: doc.getSubject() ?? '',
          keywords: doc.getKeywords() ?? '',
          creator: doc.getCreator() ?? '',
          producer: doc.getProducer() ?? '',
        });
      } else if (tool.engine === 'word-count' || tool.engine === 'viewer') {
        setPageTexts(await extractTextByPage(info.bytes));
      }
      setSuccess(`Loaded ${file.name} (${info.pageCount} pages, ${formatBytes(info.bytes.byteLength)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to open PDF.');
    } finally {
      setBusy(null);
    }
  };

  // ── UNLOCK ───────────────────────────────────────────────────────────────
  if (tool.engine === 'unlock') {
    if (!lockedFile) {
      return (
        <div className="max-w-5xl mx-auto space-y-4">
          <PdfDropzone label="Drop a password-protected PDF you own" onFiles={loadMainPdf} disabled={Boolean(busy)} />
          <PdfStatusBanner error={error} success={success} busyLabel={busy} />
        </div>
      );
    }
    const runUnlock = async () => {
      clearFeedback();
      setBusy('Verifying password and unlocking...');
      try {
        const unlocked = await rebuildRasterPdf(await readFileBytes(lockedFile), {
          scale: 1.8,
          quality: 0.9,
          password: unlockPassword || undefined,
        });
        downloadBytes(unlocked, `${safeBaseName(lockedFile.name)}-unlocked.pdf`);
        setSuccess(`Unlocked and saved clean PDF (${formatBytes(unlocked.byteLength)}).`);
      } catch {
        setError('Incorrect password or unsupported encryption. Double-check the password and retry.');
      } finally {
        setBusy(null);
      }
    };
    return (
      <PdfWorkspaceDashboard
        tool={tool}
        fileName={lockedFile.name}
        fileSizeBytes={lockedFile.size}
        onClose={() => { setLockedFile(null); setUnlockPassword(''); clearFeedback(); }}
        statusBanner={<PdfStatusBanner error={error} success={success} busyLabel={busy} />}
        primaryAction={
          <button type="button" onClick={runUnlock} disabled={Boolean(busy)} className={`${COLOR_LOCK.surface.primaryBtn} px-4 py-2 inline-flex items-center gap-1.5 whitespace-nowrap`}>
            <Download className="h-3.5 w-3.5" /> Unlock PDF
          </button>
        }
        sidebarControls={
          <div>
            <label className={PDF_LABEL_CLASS}>Current PDF password</label>
            <input type="password" value={unlockPassword} onChange={(e) => setUnlockPassword(e.target.value)} placeholder="Enter password" className={PDF_INPUT_CLASS} />
          </div>
        }
      >
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
          Enter the current password in the settings panel and click <strong>Unlock PDF</strong>. Verification and export happen strictly inside your browser tab — nothing is uploaded.
        </p>
      </PdfWorkspaceDashboard>
    );
  }

  // ── COMPARE ──────────────────────────────────────────────────────────────
  if (tool.engine === 'compare') {
    const runCompare = async () => {
      if (!pdfInfo || !secondPdf) { setError('Please upload both Original and Revised PDFs.'); return; }
      clearFeedback();
      setBusy('Comparing PDF text line-by-line...');
      try {
        const [{ diffLines: computeDiff }, t1, t2] = await Promise.all([
          import('diff'),
          extractTextByPage(pdfInfo.bytes),
          extractTextByPage(secondPdf.bytes),
        ]);
        const s1 = t1.map((p) => `[Page ${p.pageNumber}]\n${p.text}`).join('\n\n');
        const s2 = t2.map((p) => `[Page ${p.pageNumber}]\n${p.text}`).join('\n\n');
        setDiffLines(computeDiff(s1, s2));
        setSuccess('Comparison complete. Green highlights added text; red indicates removed text.');
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Compare failed.');
      } finally {
        setBusy(null);
      }
    };

    const addedCount = diffLines.filter((d) => d.added).length;
    const removedCount = diffLines.filter((d) => d.removed).length;

    return (
      <PdfWorkspaceDashboard
        tool={tool}
        autoFullscreen={Boolean(pdfInfo && secondPdf)}
        fileName={
          pdfInfo && secondPdf
            ? `${pdfInfo.file.name} vs ${secondPdf.file.name}`
            : pdfInfo
              ? `Original: ${pdfInfo.file.name}`
              : secondPdf
                ? `Revised: ${secondPdf.file.name}`
                : 'Select two PDFs to compare'
        }
        extraMeta={
          diffLines.length > 0
            ? [
                { label: 'Added', value: `${addedCount}` },
                { label: 'Removed', value: `${removedCount}` },
              ]
            : undefined
        }
        onClose={
          pdfInfo || secondPdf
            ? () => {
                setPdfInfo(null);
                setSecondPdf(null);
                setPreviewThumb('');
                setSecondThumb('');
                setDiffLines([]);
                clearFeedback();
              }
            : undefined
        }
        statusBanner={<PdfStatusBanner error={error} success={success} busyLabel={busy} />}
        primaryAction={
          <button
            type="button"
            onClick={runCompare}
            disabled={Boolean(busy) || !pdfInfo || !secondPdf}
            className={`${COLOR_LOCK.surface.primaryBtn} px-4 py-2 inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-40`}
          >
            Compare Both PDFs
          </button>
        }
        sidebarControls={
          <div className="space-y-3">
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Upload Original (A) and Revised (B) PDFs in the workspace stage, then click <strong>Compare Both PDFs</strong> to view line-by-line additions and removals.
            </p>
            {diffLines.length > 0 && (
              <dl className="divide-y divide-slate-200 dark:divide-slate-800 text-xs tabular-nums pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex justify-between py-2">
                  <dt className="text-slate-500">Added segments</dt>
                  <dd className="font-bold text-emerald-700 dark:text-emerald-400">{addedCount}</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-slate-500">Removed segments</dt>
                  <dd className="font-bold text-rose-700 dark:text-rose-400">{removedCount}</dd>
                </div>
              </dl>
            )}
          </div>
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between">
                <label className={PDF_LABEL_CLASS}>Original PDF (A)</label>
                {pdfInfo && (
                  <button type="button" onClick={() => { setPdfInfo(null); setPreviewThumb(''); setDiffLines([]); }} className="text-[11px] font-bold text-rose-500 cursor-pointer">
                    Clear
                  </button>
                )}
              </div>
              <PdfDropzone label={pdfInfo ? `${pdfInfo.file.name} (${pdfInfo.pageCount}p)` : 'Drop Original PDF'} onFiles={loadMainPdf} disabled={Boolean(busy)} />
              {previewThumb && <img src={previewThumb} alt="Original page 1" className="mx-auto max-h-48 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm bg-white" />}
            </div>
            <div className="rounded-2xl border border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between">
                <label className={PDF_LABEL_CLASS}>Revised PDF (B)</label>
                {secondPdf && (
                  <button type="button" onClick={() => { setSecondPdf(null); setSecondThumb(''); setDiffLines([]); }} className="text-[11px] font-bold text-rose-500 cursor-pointer">
                    Clear
                  </button>
                )}
              </div>
              <PdfDropzone
                label={secondPdf ? `${secondPdf.file.name} (${secondPdf.pageCount}p)` : 'Drop Revised PDF'}
                onFiles={async (files) => {
                  if (!files[0]) return;
                  clearFeedback();
                  try {
                    const info = await inspectPdfFile(files[0]);
                    const th = await renderThumbnails(info.bytes, 1, 0.4).catch(() => []);
                    setSecondPdf(info);
                    setSecondThumb(th[0]?.dataUrl ?? '');
                  } catch (e) {
                    setError(e instanceof Error ? e.message : 'Failed to load revised PDF.');
                  }
                }}
                disabled={Boolean(busy)}
              />
              {secondThumb && <img src={secondThumb} alt="Revised page 1" className="mx-auto max-h-48 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm bg-white" />}
            </div>
          </div>

          <button type="button" onClick={runCompare} disabled={Boolean(busy) || !pdfInfo || !secondPdf} className={`${COLOR_LOCK.surface.primaryBtn} ${RESPONSIVE_LOCK.touchTarget} sm:hidden w-full px-6 py-3 disabled:opacity-40`}>
            Compare Both PDFs
          </button>

          {diffLines.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-4 text-xs font-bold tabular-nums">
                <span className="text-emerald-700 dark:text-emerald-400">Added segments: {addedCount}</span>
                <span className="text-rose-700 dark:text-rose-400">Removed segments: {removedCount}</span>
              </div>
              <div data-lenis-prevent="true" className="rounded-2xl border border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 max-h-[28rem] overflow-y-auto overscroll-contain font-mono text-xs whitespace-pre-wrap leading-relaxed shadow-sm">
                {diffLines.map((part, idx) => (
                  <span key={idx} className={part.added ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200' : part.removed ? 'bg-rose-100 text-rose-900 dark:bg-rose-900/40 dark:text-rose-200 line-through' : 'text-slate-700 dark:text-slate-300'}>
                    {part.value}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </PdfWorkspaceDashboard>
    );
  }

  // ── EMPTY DROPZONE FOR REMAINING SINGLE-PDF TOOLS ────────────────────────
  if (!pdfInfo) {
    return (
      <div className="max-w-5xl mx-auto space-y-4">
        <PdfDropzone label={`Drop a PDF to open ${tool.label}`} onFiles={loadMainPdf} disabled={Boolean(busy)} />
        <PdfStatusBanner error={error} success={success} busyLabel={busy} />
      </div>
    );
  }

  // ── PROTECT ──────────────────────────────────────────────────────────────
  if (tool.engine === 'protect') {
    const strength = getPasswordStrength(userPassword);
    const passwordsMismatch = Boolean(confirmPassword && userPassword !== confirmPassword);
    const canProtect = Boolean(userPassword.trim() && confirmPassword && userPassword === confirmPassword);
    const runProtect = async () => {
      if (!userPassword.trim()) { setError('Please enter an open password.'); return; }
      if (userPassword !== confirmPassword) { setError('Passwords do not match. Re-type the same password to prevent lockouts.'); return; }
      clearFeedback();
      setBusy('Encrypting & verifying PDF protection...');
      try {
        const encrypted = await rebuildRasterPdf(pdfInfo.bytes, {
          scale: 1.8,
          quality: 0.88,
          encrypt: { userPassword: userPassword.trim(), ownerPassword: ownerPassword.trim() || undefined, allowPrint, allowCopy, allowModify },
        });
        // Verify the generated PDF truly requires a password before saving
        let verifiedLocked = false;
        try {
          const check = await openPdfJsDocument(encrypted);
          await check.destroy();
        } catch {
          verifiedLocked = true;
        }
        downloadBytes(encrypted, `${safeBaseName(pdfInfo.file.name)}-protected.pdf`);
        setSuccess(
          `Encrypted PDF downloaded (${formatBytes(encrypted.byteLength)})${
            verifiedLocked ? ' — password lock verified' : ''
          }. Open it once to confirm your password.`
        );
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Encryption failed.');
      } finally {
        setBusy(null);
      }
    };
    return (
      <PdfWorkspaceDashboard
        tool={tool}
        fileName={pdfInfo.file.name}
        pageCount={pdfInfo.pageCount}
        fileSizeBytes={pdfInfo.bytes.byteLength}
        onClose={() => { setPdfInfo(null); clearFeedback(); }}
        statusBanner={<PdfStatusBanner error={error} success={success} busyLabel={busy} />}
        primaryAction={
          <button
            type="button"
            onClick={runProtect}
            disabled={Boolean(busy) || !canProtect}
            className={`${COLOR_LOCK.surface.primaryBtn} px-4 py-2 inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-40`}
          >
            <Download className="h-3.5 w-3.5" /> Protect PDF
          </button>
        }
        sidebarControls={
          <div className="space-y-3">
            <div>
              <label className={PDF_LABEL_CLASS}>Open password (required)</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={userPassword}
                  onChange={(e) => setUserPassword(e.target.value)}
                  placeholder="Enter password"
                  className={`${PDF_INPUT_CLASS} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <div className="mt-2 space-y-1">
                <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div style={{ width: `${strength.score}%` }} className={`h-full transition-all ${strength.color}`} />
                </div>
                <p className="text-[11px] font-semibold text-slate-500">Strength: {strength.label} (non-blocking hint)</p>
              </div>
            </div>
            <div>
              <label className={PDF_LABEL_CLASS}>Confirm password (required)</label>
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className={PDF_INPUT_CLASS}
              />
              {passwordsMismatch && (
                <p className="text-[11px] font-bold text-rose-500 mt-1">Passwords do not match.</p>
              )}
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 p-2.5">
              Policy: anyone with the password can open, read, and print. Structural editing is locked by default.
            </p>
            <details className="text-xs">
              <summary className="font-bold text-slate-500 hover:text-primary-600 cursor-pointer select-none">
                Advanced permissions (optional)
              </summary>
              <div className="mt-2.5 space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <label className={PDF_LABEL_CLASS}>Owner password (optional)</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={ownerPassword}
                    onChange={(e) => setOwnerPassword(e.target.value)}
                    placeholder="Permissions password"
                    className={PDF_INPUT_CLASS}
                  />
                </div>
                <div className="space-y-1.5 font-bold">
                  <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={allowPrint} onChange={(e) => setAllowPrint(e.target.checked)} /> Allow printing</label>
                  <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={allowCopy} onChange={(e) => setAllowCopy(e.target.checked)} /> Allow text copy</label>
                  <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={allowModify} onChange={(e) => setAllowModify(e.target.checked)} /> Allow editing</label>
                </div>
              </div>
            </details>
            <p className="text-[11px] text-slate-500 leading-relaxed pt-2 border-t border-slate-200 dark:border-slate-800">
              Best order: <Link to="/pdf-redact/" className="text-primary-600 font-bold hover:underline">Redact</Link>,{' '}
              <Link to="/pdf-sanitize/" className="text-primary-600 font-bold hover:underline">Sanitize</Link>, then Protect. Forgotten passwords cannot be recovered. Remove a known password with{' '}
              <Link to="/pdf-unlock/" className="text-primary-600 font-bold hover:underline">PDF Unlock</Link>.
            </p>
          </div>
        }
      >
        <div className="flex flex-col items-center justify-center py-6 gap-3.5">
          {previewThumb && <img src={previewThumb} alt="Document preview" className="max-h-[360px] rounded-sm border border-slate-300/90 dark:border-slate-700 bg-white shadow-lg" />}
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400 text-center max-w-md">
            Encryption is checked locally inside the output file before download. Compatible with Chrome, Safari, Edge, Preview, and Adobe Acrobat.
          </p>
        </div>
      </PdfWorkspaceDashboard>
    );
  }

  // ── METADATA ─────────────────────────────────────────────────────────────
  if (tool.engine === 'metadata') {
    const runMetaSave = async () => {
      clearFeedback();
      setBusy('Updating PDF metadata...');
      try {
        const doc = await PDFDocument.load(pdfInfo.bytes, { ignoreEncryption: true });
        doc.setTitle(meta.title);
        doc.setAuthor(meta.author);
        doc.setSubject(meta.subject);
        doc.setKeywords(meta.keywords.split(',').map((k) => k.trim()).filter(Boolean));
        doc.setCreator(meta.creator);
        doc.setProducer(meta.producer);
        doc.setModificationDate(new Date());
        const bytes = await doc.save();
        downloadBytes(bytes, `${safeBaseName(pdfInfo.file.name)}-metadata.pdf`);
        setSuccess(`Updated metadata and saved PDF (${formatBytes(bytes.byteLength)}).`);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to save metadata.');
      } finally {
        setBusy(null);
      }
    };
    return (
      <PdfWorkspaceDashboard
        tool={tool}
        fileName={pdfInfo.file.name}
        pageCount={pdfInfo.pageCount}
        fileSizeBytes={pdfInfo.bytes.byteLength}
        onClose={() => { setPdfInfo(null); clearFeedback(); }}
        statusBanner={<PdfStatusBanner error={error} success={success} busyLabel={busy} />}
        primaryAction={
          <button type="button" onClick={runMetaSave} disabled={Boolean(busy)} className={`${COLOR_LOCK.surface.primaryBtn} px-4 py-2 inline-flex items-center gap-1.5 whitespace-nowrap`}>
            <Download className="h-3.5 w-3.5" /> Save Metadata
          </button>
        }
        sidebarControls={
          <p className="text-xs text-slate-500 leading-relaxed">
            Edit standard PDF document properties on the right. Leave any field blank to clear it.
          </p>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(['title', 'author', 'subject', 'keywords', 'creator', 'producer'] as const).map((field) => (
            <div key={field}>
              <label className={PDF_LABEL_CLASS}>{field}{field === 'keywords' ? ' (comma-separated)' : ''}</label>
              <input type="text" value={meta[field]} onChange={(e) => setMeta((prev) => ({ ...prev, [field]: e.target.value }))} className={PDF_INPUT_CLASS} />
            </div>
          ))}
        </div>
      </PdfWorkspaceDashboard>
    );
  }

  // ── SANITIZE ─────────────────────────────────────────────────────────────
  if (tool.engine === 'sanitize') {
    const runSanitize = async () => {
      clearFeedback();
      setBusy('Sanitizing PDF...');
      try {
        let outBytes: Uint8Array;
        if (sanitizeFlatten) {
          outBytes = await rebuildRasterPdf(pdfInfo.bytes, { scale: 1.7, quality: 0.88 });
        } else {
          const doc = await PDFDocument.load(pdfInfo.bytes, { ignoreEncryption: true });
          doc.setTitle(''); doc.setAuthor(''); doc.setSubject(''); doc.setKeywords([]); doc.setCreator(''); doc.setProducer('');
          outBytes = await doc.save();
        }
        downloadBytes(outBytes, `${safeBaseName(pdfInfo.file.name)}-sanitized.pdf`);
        setSuccess(`Sanitized PDF saved (${formatBytes(outBytes.byteLength)}).`);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Sanitization failed.');
      } finally {
        setBusy(null);
      }
    };
    return (
      <PdfWorkspaceDashboard
        tool={tool}
        fileName={pdfInfo.file.name}
        pageCount={pdfInfo.pageCount}
        fileSizeBytes={pdfInfo.bytes.byteLength}
        onClose={() => { setPdfInfo(null); clearFeedback(); }}
        statusBanner={<PdfStatusBanner error={error} success={success} busyLabel={busy} />}
        primaryAction={
          <button type="button" onClick={runSanitize} disabled={Boolean(busy)} className={`${COLOR_LOCK.surface.primaryBtn} px-4 py-2 inline-flex items-center gap-1.5 whitespace-nowrap`}>
            <Download className="h-3.5 w-3.5" /> Sanitize PDF
          </button>
        }
        sidebarControls={
          <label className="flex items-start gap-2.5 text-xs font-bold leading-relaxed cursor-pointer">
            <input type="checkbox" checked={sanitizeFlatten} onChange={(e) => setSanitizeFlatten(e.target.checked)} className="mt-0.5" />
            <span>Deep Clean: flatten pages to remove scripts, forms, links, and hidden layers</span>
          </label>
        }
      >
        <div className="flex flex-col items-center justify-center py-6 gap-3.5">
          {previewThumb && <img src={previewThumb} alt="Page 1 preview" className="max-h-[360px] rounded-sm border border-slate-300/90 dark:border-slate-700 bg-white shadow-lg" />}
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Mode: {sanitizeFlatten ? 'Deep flattened rebuild' : 'Lightweight metadata strip'}</p>
        </div>
      </PdfWorkspaceDashboard>
    );
  }

  // ── REDACT ───────────────────────────────────────────────────────────────
  if (tool.engine === 'redact') {
    const runRedact = async () => {
      if (!redactBoxes.length) { setError('Drag rectangles on the page preview to mark redaction regions.'); return; }
      clearFeedback();
      setBusy('Flattening permanent redactions...');
      try {
        const pdf = await openPdfJsDocument(pdfInfo.bytes);
        const out = await PDFDocument.create();
        for (let i = 1; i <= pdf.numPages; i += 1) {
          const canvas = await renderPdfPageToCanvas(pdf, i, 2);
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#000000';
            redactBoxes.filter((b) => b.page === i).forEach((b) => {
              ctx.fillRect((b.xPct / 100) * canvas.width, (b.yPct / 100) * canvas.height, (b.wPct / 100) * canvas.width, (b.hPct / 100) * canvas.height);
            });
          }
          const embedded = await out.embedJpg(await (await fetch(canvas.toDataURL('image/jpeg', 0.9))).arrayBuffer());
          const page = await pdf.getPage(i);
          const vp = page.getViewport({ scale: 1 });
          out.addPage([vp.width, vp.height]).drawImage(embedded, { x: 0, y: 0, width: vp.width, height: vp.height });
          page.cleanup();
        }
        await pdf.destroy();
        const bytes = await out.save();
        downloadBytes(bytes, `${safeBaseName(pdfInfo.file.name)}-redacted.pdf`);
        setSuccess(`Permanently redacted ${redactBoxes.length} region${redactBoxes.length > 1 ? 's' : ''}.`);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Redaction failed.');
      } finally {
        setBusy(null);
      }
    };
    const pageBoxes = redactBoxes.filter((b) => b.page === redactPage);
    return (
      <PdfWorkspaceDashboard
        tool={tool}
        fileName={pdfInfo.file.name}
        pageCount={pdfInfo.pageCount}
        fileSizeBytes={pdfInfo.bytes.byteLength}
        extraMeta={[{ label: 'Redactions', value: `${redactBoxes.length}` }]}
        onClose={() => { setPdfInfo(null); clearFeedback(); }}
        statusBanner={<PdfStatusBanner error={error} success={success} busyLabel={busy} />}
        toolbar={
          <PdfPageBar
            page={redactPage}
            totalPages={pdfInfo.pageCount}
            onPageChange={setRedactPage}
          />
        }
        primaryAction={
          <button type="button" onClick={runRedact} disabled={Boolean(busy)} className={`${COLOR_LOCK.surface.primaryBtn} px-4 py-2 inline-flex items-center gap-1.5 whitespace-nowrap`}>
            <Download className="h-3.5 w-3.5" /> Apply ({redactBoxes.length})
          </button>
        }
        sidebarControls={
          <div className="space-y-3">
            <p className="text-xs text-slate-500 leading-relaxed">
              Click and drag across the preview page to draw black redaction bars. Export flattens pages so covered text cannot be copied.
            </p>
            {redactBoxes.length > 0 && (
              <ul className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800 max-h-48 overflow-y-auto">
                {redactBoxes.map((b, idx) => (
                  <li key={idx} className="flex items-center justify-between text-xs tabular-nums">
                    <span>Box {idx + 1} · Page {b.page}</span>
                    <button type="button" onClick={() => setRedactBoxes((p) => p.filter((_, i) => i !== idx))} className="text-rose-500 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        }
      >
        {redactImg && (
          <div className="flex justify-center">
            <div
              className="relative inline-block max-w-full border border-slate-300 dark:border-slate-700 rounded-xl overflow-hidden select-none touch-none cursor-crosshair"
              onPointerDown={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const pt = { x: ((e.clientX - rect.left) / rect.width) * 100, y: ((e.clientY - rect.top) / rect.height) * 100 };
                setDragStart(pt);
                setDragCurrent(pt);
              }}
              onPointerMove={(e) => {
                if (!dragStart) return;
                const rect = e.currentTarget.getBoundingClientRect();
                setDragCurrent({ x: ((e.clientX - rect.left) / rect.width) * 100, y: ((e.clientY - rect.top) / rect.height) * 100 });
              }}
              onPointerUp={(e) => {
                if (!dragStart) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const x2 = ((e.clientX - rect.left) / rect.width) * 100;
                const y2 = ((e.clientY - rect.top) / rect.height) * 100;
                const wPct = Math.abs(x2 - dragStart.x);
                const hPct = Math.abs(y2 - dragStart.y);
                if (wPct > 1 && hPct > 1) {
                  setRedactBoxes((prev) => [...prev, { page: redactPage, xPct: Math.min(dragStart.x, x2), yPct: Math.min(dragStart.y, y2), wPct, hPct }]);
                }
                setDragStart(null);
                setDragCurrent(null);
              }}
              onPointerLeave={() => {
                setDragStart(null);
                setDragCurrent(null);
              }}
            >
              <img src={redactImg} alt={`Page ${redactPage}`} className="max-w-full block pointer-events-none" />
              {pageBoxes.map((b, idx) => (
                <div key={idx} style={{ left: `${b.xPct}%`, top: `${b.yPct}%`, width: `${b.wPct}%`, height: `${b.hPct}%` }} className="absolute bg-black border border-rose-500 pointer-events-none" />
              ))}
              {dragStart && dragCurrent && (
                <div
                  style={{
                    left: `${Math.min(dragStart.x, dragCurrent.x)}%`,
                    top: `${Math.min(dragStart.y, dragCurrent.y)}%`,
                    width: `${Math.abs(dragCurrent.x - dragStart.x)}%`,
                    height: `${Math.abs(dragCurrent.y - dragStart.y)}%`,
                  }}
                  className="absolute bg-black/70 border-2 border-dashed border-rose-400 pointer-events-none"
                />
              )}
            </div>
          </div>
        )}
      </PdfWorkspaceDashboard>
    );
  }

  // ── WORD COUNT ───────────────────────────────────────────────────────────
  if (tool.engine === 'word-count') {
    const totalWords = pageTexts.reduce((s, p) => s + p.words, 0);
    const totalChars = pageTexts.reduce((s, p) => s + p.text.length, 0);
    const totalSentences = pageTexts.reduce((s, p) => s + (p.text.match(/[.!?]+/g)?.length ?? 0), 0);
    const readingMin = Math.max(1, Math.ceil(totalWords / 225));
    return (
      <PdfWorkspaceDashboard
        tool={tool}
        fileName={pdfInfo.file.name}
        pageCount={pdfInfo.pageCount}
        fileSizeBytes={pdfInfo.bytes.byteLength}
        extraMeta={[{ label: 'Words', value: totalWords.toLocaleString() }]}
        onClose={() => { setPdfInfo(null); setPageTexts([]); }}
        statusBanner={<PdfStatusBanner error={error} success={success} busyLabel={busy} />}
        sidebarControls={
          <div className="space-y-2 tabular-nums">
            <p className={PDF_LABEL_CLASS}>Document totals</p>
            <dl className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              <div className="flex justify-between py-2"><dt className="text-slate-500">Total words</dt><dd className="font-bold">{totalWords.toLocaleString()}</dd></div>
              <div className="flex justify-between py-2"><dt className="text-slate-500">Characters</dt><dd className="font-bold">{totalChars.toLocaleString()}</dd></div>
              <div className="flex justify-between py-2"><dt className="text-slate-500">Sentences</dt><dd className="font-bold">{totalSentences.toLocaleString()}</dd></div>
              <div className="flex justify-between py-2"><dt className="text-slate-500">Reading time</dt><dd className="font-bold">~{readingMin} min</dd></div>
            </dl>
          </div>
        }
      >
        <div data-lenis-prevent="true" className="overflow-x-auto overscroll-x-contain rounded-2xl border border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-slate-50 dark:bg-slate-800/80 font-bold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-4 py-3">Page</th>
                <th className="px-4 py-3 text-right">Words</th>
                <th className="px-4 py-3 text-right">Characters</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {pageTexts.map((p) => (
                <tr key={p.pageNumber} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="px-4 py-2.5 font-semibold">Page {p.pageNumber}</td>
                  <td className="px-4 py-2.5 text-right">{p.words.toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right">{p.text.length.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </PdfWorkspaceDashboard>
    );
  }

  // ── IMAGE EXTRACT ────────────────────────────────────────────────────────
  if (tool.engine === 'image-extract') {
    const runExtract = async () => {
      clearFeedback();
      setBusy('Scanning PDF pages for embedded images...');
      try {
        const found = await extractEmbeddedImagesFromPdf(pdfInfo.bytes, safeBaseName(pdfInfo.file.name));
        setExtractedImages(found.map((f) => ({ name: f.name, dataUrl: f.dataUrl, w: f.width, h: f.height })));
        setSuccess(
          found.length
            ? `Extracted ${found.length} embedded images.`
            : 'No standalone raster image objects found (try PDF To JPG to rasterize full pages).'
        );
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Extraction failed.');
      } finally {
        setBusy(null);
      }
    };
    return (
      <PdfWorkspaceDashboard
        tool={tool}
        fileName={pdfInfo.file.name}
        pageCount={pdfInfo.pageCount}
        fileSizeBytes={pdfInfo.bytes.byteLength}
        onClose={() => { setPdfInfo(null); clearFeedback(); }}
        statusBanner={<PdfStatusBanner error={error} success={success} busyLabel={busy} />}
        primaryAction={
          <button type="button" onClick={runExtract} disabled={Boolean(busy)} className={`${COLOR_LOCK.surface.primaryBtn} px-4 py-2 inline-flex items-center gap-1.5 whitespace-nowrap`}>
            <Search className="h-3.5 w-3.5" /> Scan &amp; Extract
          </button>
        }
        sidebarControls={
          <p className="text-xs text-slate-500 leading-relaxed">
            Scans every page&apos;s PDF object dictionary to pull original embedded raster assets directly as PNGs.
          </p>
        }
      >
        {extractedImages.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            {extractedImages.map((img) => (
              <div key={img.name} className="rounded-2xl border border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 space-y-2 shadow-sm">
                <img src={img.dataUrl} alt={img.name} className="w-full h-36 object-contain rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800" />
                <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center tabular-nums">{img.w} × {img.h}px</p>
                <button type="button" onClick={() => downloadDataUrl(img.dataUrl, img.name)} className="w-full min-h-[34px] inline-flex items-center justify-center gap-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-primary-500 text-xs font-bold text-primary-600 dark:text-primary-400 cursor-pointer"><Download className="h-3.5 w-3.5" /> Save PNG</button>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center text-sm text-slate-500">
            Click <strong>Scan &amp; Extract</strong> to detect embedded images in this PDF.
          </div>
        )}
      </PdfWorkspaceDashboard>
    );
  }

  // ── VIEWER & READER DASHBOARD ────────────────────────────────────────────
  const runSearch = () => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) { setSearchHits([]); return; }
    const hits = pageTexts.filter((p) => p.text.toLowerCase().includes(q)).map((p) => p.pageNumber);
    setSearchHits(hits);
    if (hits.length) setViewPage(hits[0]);
  };

  const readerBgClass =
    tool.engine === 'reader' && readerTheme === 'dark'
      ? 'bg-slate-950'
      : tool.engine === 'reader' && readerTheme === 'sepia'
        ? 'bg-amber-100/80'
        : 'bg-slate-200/80 dark:bg-slate-950';

  return (
    <PdfWorkspaceDashboard
      tool={tool}
      fileName={pdfInfo.file.name}
      pageCount={pdfInfo.pageCount}
      fileSizeBytes={pdfInfo.bytes.byteLength}
      onClose={() => { setPdfInfo(null); clearFeedback(); }}
      statusBanner={<PdfStatusBanner error={error} success={success} busyLabel={busy} />}
      stageBgClassName={readerBgClass}
      toolbar={
        <PdfPageBar
          page={viewPage}
          totalPages={pdfInfo.pageCount}
          step={readerSpread ? 2 : 1}
          labelOverride={readerSpread && viewPage + 1 <= pdfInfo.pageCount ? `${viewPage}–${viewPage + 1}` : undefined}
          onPageChange={setViewPage}
          actions={
            <div className="flex items-center gap-2">
              <div className="h-1.5 w-20 sm:w-32 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div style={{ width: `${Math.min(100, (viewPage / pdfInfo.pageCount) * 100)}%` }} className="h-full bg-primary-600 transition-all" />
              </div>
              <span className="text-[11px] font-bold tabular-nums text-slate-500 dark:text-slate-400">
                {Math.round(zoom * 100)}%
              </span>
            </div>
          }
        />
      }
      sidebarControls={
        <div className="space-y-4">
          <div className="space-y-2">
            <p className={PDF_LABEL_CLASS}>Zoom ({Math.round(zoom * 100)}%)</p>
            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" onClick={() => setZoom((z) => Math.max(0.6, z - 0.15))} aria-label="Zoom out" className={`${COLOR_LOCK.surface.secondaryBtn} p-2 shrink-0`}><ZoomOut className="h-4 w-4" /></button>
              {[0.75, 1, 1.25, 1.5].map((z) => (
                <button key={z} type="button" onClick={() => setZoom(z)} className={`flex-1 min-w-[46px] py-2 rounded-lg text-[11px] font-bold border cursor-pointer tabular-nums ${Math.abs(zoom - z) < 0.08 ? 'bg-primary-600 text-white border-primary-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>
                  {Math.round(z * 100)}%
                </button>
              ))}
              <button type="button" onClick={() => setZoom((z) => Math.min(2.5, z + 0.15))} aria-label="Zoom in" className={`${COLOR_LOCK.surface.secondaryBtn} p-2 shrink-0`}><ZoomIn className="h-4 w-4" /></button>
            </div>
          </div>

          {tool.engine === 'viewer' && (
            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <label className={PDF_LABEL_CLASS}>Search inside PDF</label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && runSearch()}
                  placeholder="Find text..."
                  className={PDF_INPUT_CLASS}
                />
                <button type="button" onClick={runSearch} className={`${COLOR_LOCK.surface.secondaryBtn} px-3 shrink-0`} aria-label="Find">
                  <Search className="h-3.5 w-3.5" />
                </button>
              </div>
              {searchHits.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {searchHits.map((pg) => (
                    <button key={pg} type="button" onClick={() => setViewPage(pg)} className="px-2.5 py-1 rounded-lg bg-primary-50 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400 text-xs font-bold cursor-pointer tabular-nums">
                      P.{pg}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {tool.engine === 'reader' && (
            <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div>
                <p className={PDF_LABEL_CLASS}>Reading theme</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['light', 'sepia', 'dark'] as const).map((th) => (
                    <button key={th} type="button" onClick={() => setReaderTheme(th)} className={`py-2 rounded-xl text-xs font-bold capitalize border cursor-pointer ${readerTheme === th ? 'bg-primary-600 text-white border-primary-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>
                      {th}
                    </button>
                  ))}
                </div>
              </div>
              <button type="button" onClick={() => setReaderSpread((v) => !v)} className={`${COLOR_LOCK.surface.secondaryBtn} w-full py-2.5`}>
                {readerSpread ? 'Single-Page View' : 'Two-Page Book Spread'}
              </button>
            </div>
          )}
        </div>
      }
    >
      <div data-lenis-prevent="true" className="overflow-auto overscroll-contain flex justify-center gap-4 pb-2">
        {viewDataUrl && <img src={viewDataUrl} alt={`Page ${viewPage}`} className={`max-w-full rounded-sm border border-slate-300/80 dark:border-slate-700 shadow-xl bg-white ${readerTheme === 'sepia' ? 'sepia-[0.25]' : ''}`} />}
        {readerSpread && viewDataUrl2 && <img src={viewDataUrl2} alt={`Page ${viewPage + 1}`} className={`hidden md:block max-w-[48%] rounded-sm border border-slate-300/80 dark:border-slate-700 shadow-xl bg-white ${readerTheme === 'sepia' ? 'sepia-[0.25]' : ''}`} />}
      </div>
    </PdfWorkspaceDashboard>
  );
}
