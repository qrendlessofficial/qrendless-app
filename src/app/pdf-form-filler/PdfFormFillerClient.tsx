'use client';

import { pdfBatchSizeRejection } from '@/lib/pdf-size-guard';
import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import { FeatureList, HowItWorksSteps, ToolFaq, UseCaseList } from '@/components/shared/ToolLanding';
import { ToolDeepGuide } from '@/components/shared/ToolDeepGuide';
import { PDF_DEEP_GUIDE } from '@/lib/pdf-deep-guide-content';
import PdfPagePreview from '@/components/shared/PdfPagePreview';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  UploadCloud,
  Download,
  Zap,
  Shield,
  Settings2,
  FileDown,
  ArrowRight,
  ArrowLeft,
  MousePointerClick,
  Layers,
  Globe,
  Briefcase,
  CheckCircle2,
  RotateCw,
  Type,
  CheckSquare,
  List,
  Stamp,
  ClipboardCheck,
  FileText,
} from '@/components/shared/sprite-icons';
import { usePdfDesktopShortcuts } from '@/hooks/use-pdf-desktop-shortcuts';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Marketing data ──────────────────────────────────────────────────────────

const FEATURE_CARDS = [
  { icon: Zap, title: 'Fill in Seconds', desc: 'Load a PDF, see every form field listed by name, type your values, click "Fill Form". Done in seconds — no printing, no scanning, no uploading.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Shield, title: '100% Private', desc: 'Your PDF never leaves your device. The pdf-lib library does all the work inside your browser. No uploads. No tracking. No copies of your contract.', color: 'from-primary to-primary' },
  { icon: List, title: 'Every Field, One List', desc: 'Text boxes, checkboxes, radio groups, and dropdowns are listed with their current values. PDFCraft-style form filling — pick a value for each field and see the count update live.', color: 'from-amber-600 to-amber-500' },
  { icon: Stamp, title: 'Optional Flatten', desc: 'Turn on "Flatten after filling" to bake your answers into the page so nobody can change them later — perfect for final versions you email or file.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: Briefcase, name: 'Job Applications', desc: 'Fill application forms with your name, address, and work history without printing a single page.' },
  { icon: FileText, name: 'Tax & Government Forms', desc: 'Complete W-9s, permit forms, and official PDFs right in the browser, then flatten before you submit.' },
  { icon: Layers, name: 'Contracts & Agreements', desc: 'Fill the party names, dates, and amounts in a contract template, then send it out for signature.' },
  { icon: ClipboardCheck, name: 'School & Consent Forms', desc: 'Parents can fill permission slips and enrollment forms from a phone in one sitting.' },
  { icon: CheckSquare, name: 'Checklists & Surveys', desc: 'Tick checkboxes and pick survey answers in interactive PDFs — every click is saved into the file.' },
  { icon: Globe, name: 'Client Intake Forms', desc: 'Agencies fill client PDFs on any device — the filled copy stays local, private, and ready to email.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Upload Your PDF Form', desc: 'Click to pick a file, drag and drop, or paste from your clipboard. The tool reads the form fields right away — no account, no upload.' },
  { icon: Settings2, title: '2. Fill Each Field', desc: 'Every field is listed with its name and current value: type into text boxes, tick checkboxes, pick radio and dropdown answers. The filled count updates live.' },
  { icon: FileDown, title: '3. Fill and Download', desc: 'Click "Fill Form" to save your answers into the PDF. Turn on Flatten to lock the answers in. Then click Download.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF form filler free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Fill one form or a hundred — same free price forever.' },
  { q: 'What kinds of form fields can it fill?', a: 'Text boxes, checkboxes, radio button groups, and dropdown lists (including multi-select lists). Signature fields and plain buttons are shown but must be handled in your PDF reader.' },
  { q: 'My PDF shows no fields. Why?', a: 'The PDF has no interactive form (no AcroForm). Fields that just look like boxes on the page image — like scanned forms — are not real fields. Use Add Text to PDF to type on top of those instead.' },
  { q: 'What does "Flatten after filling" do?', a: 'Flattening bakes your answers permanently into the page. After flattening, nobody can change the values in a PDF editor — the form becomes a regular page. Great for final copies; keep an unflattened original if you may need to edit later.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Your PDF never leaves your device. All form filling happens inside your browser using pdf-lib. There is no upload, no server, no copy of your file saved anywhere. 100% private.' },
  { q: 'Can I clear the form and start again?', a: 'Yes. The "Clear fields" button resets every field to empty without removing the form itself. You can then fill the fields again with different values.' },
  { q: 'Does filling change the rest of the PDF?', a: 'No. Only the form field values are written. The page text, images, fonts, and layout stay exactly as they were. No re-render, no recompression, no quality loss.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function sanitizeWinAnsi(s: string): string {
  return s
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\u0020-\u007E\u00A1-\u00FF]/g, '');
}

type FieldKind = 'text' | 'checkbox' | 'radio' | 'dropdown' | 'optionlist' | 'button' | 'signature' | 'unknown';

type FormFieldVM = {
  name: string;
  kind: FieldKind;
  textValue: string;
  checked: boolean;
  selected: string[];
  options: string[];
  readOnly: boolean;
  // PDFCraft parity extras (form_fields): required flag, tooltip (/TU), text max
  // length, page number, multiline text field, editable combo, typed custom value.
  required?: boolean;
  tooltip?: string;
  maxLength?: number | null;
  page?: number | null;
  multiline?: boolean;
  editable?: boolean;
  customValue?: string;
};

const KIND_META: Record<FieldKind, { label: string; cls: string }> = {
  text: { label: 'Text', cls: 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300' },
  checkbox: { label: 'Checkbox', cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' },
  radio: { label: 'Radio', cls: 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300' },
  dropdown: { label: 'Dropdown', cls: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' },
  optionlist: { label: 'List', cls: 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300' },
  button: { label: 'Button', cls: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
  signature: { label: 'Signature', cls: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300' },
  unknown: { label: 'Other', cls: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
};

// ─── Component ───────────────────────────────────────────────────────────────
export default function PdfFormFillerClient() {
  const [files, setFiles] = useState<File[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [hasResult, setHasResult] = useState(false);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [resultName, setResultName] = useState('');
  const [resultSize, setResultSize] = useState(0);
  const [fields, setFields] = useState<FormFieldVM[]>([]);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [flatten, setFlatten] = useState(false);
  const [filledCount, setFilledCount] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultUrlRef = useRef<string | null>(null);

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

  const originalFile = files[0] ?? null;
  const fillableCount = fields.filter((f) => !f.readOnly && f.kind !== 'button' && f.kind !== 'signature' && f.kind !== 'unknown').length;

  useEffect(() => {
    if (files.length === 0 || hasResult) setSettingsOpen(false);
  }, [files.length, hasResult]);

  // ─── Upload + field extraction ─────────────────────────────────────────────
  const resetResult = useCallback(() => {
    if (resultUrlRef.current && resultUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setHasResult(false);
    setResultBytes(null);
    setResultSize(0);
    setProgress(0);
  }, []);

  const loadFields = useCallback(async (file: File) => {
    setFieldError(null);
    setFields([]);
    setFilledCount(0);
    try {
      const { PDFDocument, PDFTextField, PDFCheckBox, PDFRadioGroup, PDFDropdown, PDFOptionList, PDFButton, PDFSignature } = await import('pdf-lib');
      const buf = new Uint8Array(await file.arrayBuffer());
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      const form = doc.getForm();
      let raw: import('pdf-lib').PDFField[] = [];
      try {
        raw = form.getFields();
      } catch {
        raw = [];
      }
      const vms: FormFieldVM[] = raw.map((f) => {
        const name = (() => { try { return f.getName(); } catch { return 'Unnamed field'; } })();
        const readOnly = f.isReadOnly();
        if (f instanceof PDFTextField) {
          return { name, kind: 'text' as const, textValue: f.getText() ?? '', checked: false, selected: [], options: [], readOnly };
        }
        if (f instanceof PDFCheckBox) {
          return { name, kind: 'checkbox' as const, textValue: '', checked: f.isChecked(), selected: [], options: [], readOnly };
        }
        if (f instanceof PDFRadioGroup) {
          let sel: string[] = [];
          let opts: string[] = [];
          try { sel = f.getSelected() ? [f.getSelected() as string] : []; } catch { /* none */ }
          try { opts = f.getOptions(); } catch { /* none */ }
          return { name, kind: 'radio' as const, textValue: '', checked: false, selected: sel, options: opts, readOnly };
        }
        if (f instanceof PDFDropdown) {
          let sel: string[] = [];
          let opts: string[] = [];
          try { sel = f.getSelected(); } catch { /* none */ }
          try { opts = f.getOptions(); } catch { /* none */ }
          return { name, kind: 'dropdown' as const, textValue: '', checked: false, selected: sel, options: opts, readOnly };
        }
        if (f instanceof PDFOptionList) {
          let sel: string[] = [];
          let opts: string[] = [];
          try { sel = f.getSelected(); } catch { /* none */ }
          try { opts = f.getOptions(); } catch { /* none */ }
          return { name, kind: 'optionlist' as const, textValue: '', checked: false, selected: sel, options: opts, readOnly };
        }
        if (f instanceof PDFButton) {
          return { name, kind: 'button' as const, textValue: '', checked: false, selected: [], options: [], readOnly };
        }
        if (f instanceof PDFSignature) {
          return { name, kind: 'signature' as const, textValue: '', checked: false, selected: [], options: [], readOnly };
        }
        return { name, kind: 'unknown' as const, textValue: '', checked: false, selected: [], options: [], readOnly };
      });
      // PDFCraft parity (form_fields listing): read each field's required flag, tooltip
      // (/TU on the field dict or its parents), text max length, multiline flag,
      // editable-combo flag and the page its first widget sits on.
      const { PDFName: PName, PDFString: PString, PDFHexString: PHexString, PDFDict: PDict } = await import('pdf-lib');
      const pageOfRef = new Map<string, number>();
      try {
        doc.getPages().forEach((p, i) => pageOfRef.set(p.ref.toString(), i + 1));
      } catch { /* page numbers stay unknown */ }
      const tooltipOf = (fld: import('pdf-lib').PDFField): string | undefined => {
        try {
          let d: import('pdf-lib').PDFDict = fld.acroField.dict;
          for (let hop = 0; hop < 8; hop += 1) {
            const tu = d.lookupMaybe(PName.of('TU'), PString) ?? d.lookupMaybe(PName.of('TU'), PHexString);
            if (tu) return tu.decodeText();
            const parent = d.lookupMaybe(PName.of('Parent'), PDict);
            if (!parent) break;
            d = parent;
          }
        } catch { /* no tooltip */ }
        return undefined;
      };
      const enriched = vms.map((vm, i) => {
        const f = raw[i];
        if (!f) return vm;
        let page: number | null = null;
        try {
          const w = f.acroField.getWidgets()[0];
          const ref = w?.P();
          if (ref) page = pageOfRef.get(ref.toString()) ?? null;
        } catch { /* unknown page */ }
        let required = false;
        try { required = f.isRequired(); } catch { /* not required */ }
        const extra: Partial<FormFieldVM> = { required, page };
        const tip = tooltipOf(f);
        if (tip && tip.trim()) extra.tooltip = tip.trim();
        if (f instanceof PDFTextField) {
          try { extra.maxLength = f.getMaxLength() ?? null; } catch { /* no limit */ }
          try { extra.multiline = f.isMultiline(); } catch { /* single line */ }
        }
        if (f instanceof PDFDropdown) {
          try { extra.editable = f.isEditable(); } catch { /* closed combo */ }
        }
        return { ...vm, ...extra };
      });
      setFields(enriched);
      if (vms.length === 0) {
        setFieldError('No fillable fields — scanned forms are not interactive.');
      }
    } catch (err) {
      setFieldError(err instanceof Error ? err.message : 'Could not read the form fields from this PDF.');
    }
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
    loadFields(pdfs[0]);
    setTimeout(() => document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  }, [resetResult, loadFields]);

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
    };
  }, []);

  // ─── Field editing ─────────────────────────────────────────────────────────
  const updateField = useCallback((idx: number, patch: Partial<FormFieldVM>) => {
    setFields((prev) => prev.map((f, i) => (i === idx ? { ...f, ...patch } : f)));
  }, []);

  // Recount filled fields whenever fields change
  useEffect(() => {
    const n = fields.filter((f) => {
      if (f.readOnly || f.kind === 'button' || f.kind === 'signature' || f.kind === 'unknown') return false;
      if (f.kind === 'text') return f.textValue.trim().length > 0;
      if (f.kind === 'checkbox') return f.checked;
      if (f.kind === 'radio' || f.kind === 'dropdown' || f.kind === 'optionlist') return f.selected.length > 0;
      return false;
    }).length;
    setFilledCount(n);
  }, [fields]);

  const handleClearFields = useCallback(() => {
    setFields((prev) => prev.map((f) => ({
      ...f,
      textValue: '',
      checked: false,
      selected: [],
    })));
  }, []);

  // ─── Engine: fill + save (+ optional flatten) ──────────────────────────────
  const handleFill = useCallback(async () => {
    if (!originalFile) return;
    setError(null);
    setIsProcessing(true);
    setProgress(10);
    setHasResult(false);
    setResultBytes(null);
    try {
      const { PDFDocument, PDFTextField, PDFCheckBox, PDFRadioGroup, PDFDropdown, PDFOptionList, StandardFonts } = await import('pdf-lib');
      setProgress(20);
      const buf = new Uint8Array(await originalFile.arrayBuffer());
      setProgress(35);
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      if (doc.isEncrypted) throw new Error('That PDF looks password-protected. Remove the password in your PDF reader first, then try again.');
      const form = doc.getForm();
      const helv = await doc.embedFont(StandardFonts.Helvetica).catch(() => null);
      if (helv) {
        try { form.updateFieldAppearances(helv); } catch { /* default appearances fine */ }
      }
      const raw = form.getFields();
      const byName = new Map<string, import('pdf-lib').PDFField>();
      for (const f of raw) {
        try { byName.set(f.getName(), f); } catch { /* skip */ }
      }
      setProgress(50);
      let applied = 0;
      for (const vm of fields) {
        const f = byName.get(vm.name);
        if (!f || vm.readOnly) continue;
        try {
          if (f instanceof PDFTextField && vm.kind === 'text') {
            f.setText(sanitizeWinAnsi(vm.textValue));
            applied += 1;
          } else if (f instanceof PDFCheckBox && vm.kind === 'checkbox') {
            if (vm.checked) f.check(); else f.uncheck();
            applied += 1;
          } else if (f instanceof PDFRadioGroup && vm.kind === 'radio' && vm.selected.length > 0) {
            f.select(vm.selected[0]);
            applied += 1;
          } else if (f instanceof PDFDropdown && vm.kind === 'dropdown') {
            if (vm.selected.length > 0) f.select(vm.selected[0]);
            else f.clear();
            applied += 1;
          } else if (f instanceof PDFOptionList && vm.kind === 'optionlist') {
            if (vm.selected.length > 0) f.select(vm.selected);
            else f.clear();
            applied += 1;
          }
          // PDFCraft parity (form_fill): a radio choice can be cleared (Radio(None)),
          // and an editable combo accepts a typed custom value (combo with /Edit).
          if (f instanceof PDFRadioGroup && vm.kind === 'radio' && vm.selected.length === 0) {
            try { f.clear(); applied += 1; } catch { /* keep the current selection */ }
          }
          if (f instanceof PDFDropdown && vm.kind === 'dropdown' && vm.customValue && vm.customValue.trim().length > 0) {
            try { f.select(vm.customValue.trim()); applied += 1; } catch { /* keep the list selection */ }
          }
        } catch {
          // Field exists but value is not a valid option — skip honestly
        }
      }
      setProgress(70);
      if (flatten) {
        try {
          form.flatten();
        } catch {
          throw new Error('This form could not be flattened (it may use unsupported field types). Turn Flatten off and try again.');
        }
      }
      setProgress(85);
      const out = await doc.save({ useObjectStreams: false });
      setProgress(98);
      setResultBytes(new Uint8Array(out));
      setResultName(originalFile.name.replace(/\.pdf$/i, '') + (flatten ? '-filled-flat.pdf' : '-filled.pdf'));
      setResultSize(out.length);
      setHasResult(true);
      if (applied === 0) {
        setError('No values were written — all fields empty.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not fill the form — try a different PDF.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
      closeSettingsNow();
    }
  }, [originalFile, fields, flatten]);

  // ─── Download ──────────────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    if (!resultBytes) return;
    const blob = new Blob([resultBytes as unknown as BlobPart], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    const a = document.createElement('a');
    a.href = url;
    a.download = resultName || 'filled-form.pdf';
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
    setFields([]);
    setFieldError(null);
    setError(null);
    setIsProcessing(false);
    setFlatten(false);
    setFilledCount(0);
  }, [resetResult]);

  const actionDisabled = isProcessing || !originalFile || fillableCount === 0;

  // Shared desktop shortcuts: Ctrl+S / Ctrl+Enter fires the Fill Form CTA.
  const shortcuts = usePdfDesktopShortcuts({
    toolName: 'Fill PDF Form',
    handlers: { onSave: handleFill },
  });

  return (
    <ContentPageShell>
      <div className={originalFile ? 'flex flex-col h-full min-h-0' : 'flex min-h-dvh flex-col'}>
        {!originalFile && (
          <PdfToolHero
            icon={<ClipboardCheck className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Form Filler"
            tagline="Fill PDF form fields right in your browser — text boxes, checkboxes, radio groups, and dropdowns. Optional flattening locks your answers in. 100% browser-based — your PDF never leaves your device."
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
                  ariaLabel="Upload a PDF form: click, drag and drop, or paste from clipboard"
                  accept="application/pdf,.pdf"
                  multiple={false}
                  buttonLabel="Select PDF form"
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
                        <div className="text-xs sm:text-sm font-bold text-foreground">Your filled PDF is ready!</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 truncate">{resultName} · {formatBytes(resultSize)}</div>
                      </div>
                      <Button
                        onClick={handleDownload}
                        className="rounded-full px-6 py-2.5 h-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                      >
                        <Download className="h-4 w-4" /> Download
                      </Button>
                    </div>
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
                <PdfToolNavRail activeHref="/pdf-form-filler/" />
                <div ref={drawerWsRef} className={'flex-1 min-w-0 compressor-workspace pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  <style>{`
                    .compressor-workspace button, .compressor-workspace div, .compressor-workspace canvas, .compressor-workspace aside { border-radius: 0 !important; }
                    .compressor-workspace { overflow: hidden !important; }
                    .compressor-workspace aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .compressor-workspace aside { overflow-y: auto !important; }
                    html, body, main, [data-scroll-root] { overflow: hidden !important; height: 100dvh !important; max-height: 100dvh !important; }
                    .compressor-workspace > div { max-height: calc(100dvh - 57px) !important; height: calc(100dvh - 57px) !important; overflow: hidden !important; }
                    .compressor-workspace > div > div:first-child,
                    .compressor-workspace > div > div:first-child > div { overflow: hidden !important; min-height: 0 !important; max-height: 100% !important; }
                    *::-webkit-scrollbar, html::-webkit-scrollbar, body::-webkit-scrollbar, main::-webkit-scrollbar, .compressor-workspace *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    *, html, body, main, .compressor-workspace * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    .compressor-workspace [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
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
                    title="Fill PDF Form"
                    icon={<ClipboardCheck className="h-5 w-5" />}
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
                    leftPaneExtras={shortcuts.button}
                    progress={isProcessing ? progress : null}
                    actionLabel="Fill Form"
                    onAction={handleFill}
                    isProcessing={isProcessing}
                    actionDisabled={actionDisabled}
                    actionHint={fields.length > 0 ? `${filledCount} of ${fillableCount} fields filled${flatten ? ' · will be flattened' : ''}` : 'Load a PDF form to see its fields.'}
                    leftPane={
                      <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto">
                        {/* Live page preview (same-to-same chrome across PDF tools) */}
                        <div className="flex-1 min-h-[280px]">
                          <PdfPagePreview
                            file={originalFile}
                            hint={fields.length > 0 ? 'Fields are listed in the settings panel.' : null}
                            ariaLabel="Page preview of the PDF"
                          />
                        </div>
                        {/* Compact file + field stats card under the preview */}
                        <div className="shrink-0 max-w-md mx-auto w-full px-1 pb-1">
                          <div className="rounded border border-border/60 bg-card p-3">
                            <div className="flex items-center gap-2">
                              <FileText className="h-5 w-5 text-primary shrink-0" />
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-foreground truncate">{originalFile.name}</div>
                                <div className="text-[11px] text-muted-foreground">{formatBytes(originalFile.size)}{fields.length > 0 ? ` · ${fields.length} form field${fields.length === 1 ? '' : 's'}` : ''}</div>
                              </div>
                              <div className="text-right shrink-0">
                                <div className="text-[10px] text-muted-foreground">Filled</div>
                                <div className="text-sm font-bold tabular-nums text-primary">{filledCount}/{fields.length}</div>
                              </div>
                            </div>
                            {fieldError && <p className="text-[11px] text-muted-foreground leading-relaxed mt-2">{fieldError}</p>}
                          </div>
                        </div>
                      </div>
                    }
                    rightPane={
                      <div className="flex flex-col h-full min-h-0 overflow-y-auto p-3 sm:p-4 gap-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">Form Fields ({fields.length})</div>
                          {fields.length > 0 && (
                            <button type="button" onClick={handleClearFields} className="text-[11px] text-muted-foreground hover:text-foreground underline underline-offset-2">
                              Clear fields
                            </button>
                          )}
                        </div>

                        {fields.length === 0 ? (
                          <div className="rounded border border-dashed border-border/60 p-4 text-center">
                            <List className="h-6 w-6 text-muted-foreground mx-auto mb-2" />
                            <p className="text-xs text-muted-foreground">{fieldError ?? 'Reading form fields…'}</p>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {fields.map((f, idx) => {
                              const meta = KIND_META[f.kind];
                              const disabled = f.readOnly;
                              return (
                                <div key={`${f.name}-${idx}`} className={'rounded border border-border/50 bg-card p-2.5 space-y-1.5' + (disabled ? ' opacity-60' : '')}>
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <span className={'inline-flex items-center h-4.5 px-1.5 rounded text-[9px] font-bold uppercase tracking-wide shrink-0 ' + meta.cls}>{meta.label}</span>
                                    <span className="text-[11px] font-semibold text-foreground truncate flex-1" title={f.name}>{f.name}</span>
                                    {disabled && <span className="text-[9px] text-muted-foreground shrink-0">read-only</span>}
                                    {f.required && !disabled && <span className="text-[9px] font-semibold text-amber-600 dark:text-amber-400 shrink-0">required</span>}
                                    {typeof f.page === 'number' && f.page > 0 && <span className="text-[9px] font-semibold text-muted-foreground shrink-0">P{f.page}</span>}
                                  </div>
                                  {f.tooltip && <p className="text-[10px] text-muted-foreground leading-snug">{f.tooltip}</p>}
                                  {f.kind === 'text' && !f.multiline && (
                                    <Input
                                      value={f.textValue}
                                      disabled={disabled}
                                      onChange={(e) => updateField(idx, { textValue: e.target.value })}
                                      placeholder="Type your answer…"
                                      maxLength={f.maxLength ?? undefined}
                                      className="h-8 text-sm"
                                    />
                                  )}
                                  {f.kind === 'text' && f.multiline && (
                                    <Textarea
                                      value={f.textValue}
                                      disabled={disabled}
                                      onChange={(e) => updateField(idx, { textValue: e.target.value })}
                                      placeholder="Type your answer…"
                                      maxLength={f.maxLength ?? undefined}
                                      rows={3}
                                      className="min-h-[64px] text-sm"
                                    />
                                  )}
                                  {f.kind === 'checkbox' && (
                                    <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={f.checked}
                                        disabled={disabled}
                                        onChange={(e) => updateField(idx, { checked: e.target.checked })}
                                        className="h-4 w-4 accent-[hsl(var(--primary))]"
                                      />
                                      {f.checked ? 'Checked' : 'Not checked'} — click to toggle
                                    </label>
                                  )}
                                  {(f.kind === 'radio' || f.kind === 'dropdown') && (
                                    <select
                                      value={f.selected[0] ?? ''}
                                      disabled={disabled}
                                      onChange={(e) => updateField(idx, { selected: e.target.value ? [e.target.value] : [] })}
                                      className="h-8 w-full rounded-md border border-input bg-background px-2 text-sm"
                                    >
                                      <option value="">{f.kind === 'radio' ? 'Pick one…' : 'No selection'}</option>
                                      {f.options.map((o) => (
                                        <option key={o} value={o}>{o}</option>
                                      ))}
                                    </select>
                                  )}
                                  {f.kind === 'dropdown' && f.editable && (
                                    <div className="space-y-1">
                                      <Input
                                        value={f.customValue ?? ''}
                                        disabled={disabled}
                                        onChange={(e) => updateField(idx, { customValue: e.target.value })}
                                        placeholder="Or type your own value…"
                                        className="h-8 text-sm"
                                      />
                                      <p className="text-[10px] text-muted-foreground">Typed value replaces the picked one.</p>
                                    </div>
                                  )}
                                  {f.kind === 'optionlist' && (
                                    <div className="max-h-28 overflow-y-auto rounded border border-border/50 p-1.5 space-y-1">
                                      {f.options.length === 0 && <span className="text-[10px] text-muted-foreground">No options</span>}
                                      {f.options.map((o) => {
                                        const on = f.selected.includes(o);
                                        return (
                                          <button
                                            key={o}
                                            type="button"
                                            disabled={disabled}
                                            onClick={() => updateField(idx, { selected: on ? f.selected.filter((x) => x !== o) : [...f.selected, o] })}
                                            className={'w-full text-left px-2 py-1 rounded text-xs transition-colors ' + (on ? 'bg-primary text-primary-foreground font-semibold' : 'hover:bg-muted')}
                                            aria-pressed={on}
                                          >
                                            {on ? '✓ ' : ''}{o}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  )}
                                  {(f.kind === 'button' || f.kind === 'signature' || f.kind === 'unknown') && (
                                    <p className="text-[10px] text-muted-foreground">Cannot be filled here — use your PDF reader.</p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <div className="border-t border-border/50 pt-2">
                          <label className="flex items-start gap-2 text-xs text-foreground cursor-pointer">
                            <input
                              type="checkbox"
                              checked={flatten}
                              onChange={(e) => setFlatten(e.target.checked)}
                              className="h-4 w-4 mt-0.5 accent-[hsl(var(--primary))]"
                            />
                            <span>
                              <span className="font-bold">Flatten after filling</span>
                              <span className="block text-[11px] text-muted-foreground mt-0.5">Answers are baked into the page.</span>
                            </span>
                          </label>
                        </div>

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
            <FeatureList title="The Best Free PDF Form Filler" features={FEATURE_CARDS} band="light" />

            <HowItWorksSteps title="Three Steps, One Minute" steps={HOW_IT_WORKS.map((s) => ({ title: s.title.replace(/^\d+\.\s*/, ''), desc: s.desc }))} band="muted" />

            <UseCaseList title="Who Fills PDF Forms Online?" useCases={USE_CASES.map((u) => ({ icon: u.icon, title: u.name, desc: u.desc }))} band="light" />
          </>
        )}

        {/* SECTION: DEEP GUIDE — six-part capability block, sits ABOVE the FAQ (guide/FAQ/More-Tools untouched) */}
        <ToolDeepGuide content={PDF_DEEP_GUIDE['/pdf-form-filler/']} />

        <ToolFaq title="Frequently Asked Questions" faqs={FAQ_ITEMS} band="light" />

        <section className="relative scroll-clip bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Fill That Form?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Every field, one list, optional flattening. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] sm:min-h-0 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <ClipboardCheck className="h-4 w-4" /> Start Now
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-add-text/" className="text-white/80 underline underline-offset-2 hover:text-white">Add Text to PDF</a>{' · '}
              <a href="/pdf-header-footer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Header & Footer</a>{' · '}
              <a href="/pdf-sign/" className="text-white/80 underline underline-offset-2 hover:text-white">Add Signature</a>{' · '}
              <a href="/pdf-protect/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Protect</a>{' · '}
              <a href="/pdf-viewer/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Viewer</a>
            </div>
          </div>
        </section>

        {!originalFile && <RelatedPdfTools currentHref="/pdf-form-filler/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
