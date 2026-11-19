'use client';

import { pdfSizeRejection } from '@/lib/pdf-size-guard';
/**
 * PDF Sanitizer — remove hidden information from a PDF.
 * PDFCraft parity: protect.sanitize / protect.remove-hidden-information.
 *
 * 100% browser-based: pdf-lib inspects the document, then safely strips the
 * categories you approve (metadata, annotations, embedded files, JavaScript,
 * document/page actions, thumbnails). Every removal is wrapped in try/catch
 * and reported honestly. The PDF is never uploaded anywhere.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import ContentPageShell from '@/components/shared/ContentPageShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PdfToolWorkspace } from '@/components/shared/PdfToolWorkspace';
import PdfUploadDropzone from '@/components/shared/PdfUploadDropzone';
import PdfToolNavRail from '@/components/shared/PdfToolNavRail';
import PdfToolHero from '@/components/shared/PdfToolHero';
import RelatedPdfTools from '@/components/shared/RelatedPdfTools';
import {
  Shield,
  Settings2,
  FileDown,
  ArrowRight,
  MousePointerClick,
  FileText,
  CheckCircle2,
  RotateCw,
  AlertCircle,
  Loader2,
  Eraser,
  EyeOff,
  Lock,
  Braces,
  Search,
} from '@/components/shared/sprite-icons';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

// ─── Data ────────────────────────────────────────────────────────────────────

type Finding = {
  // PDFCraft Hidden categories: metadata, attachments (files), comments
  // (annots), links-actions-scripts (js/actions/links), bookmarks, form fields
  // (forms), private data (private) — plus page thumbnails, which QREndless
  // strips as its own category.
  id: 'metadata' | 'annots' | 'files' | 'js' | 'actions' | 'thumbs' | 'links' | 'bookmarks' | 'forms' | 'private';
  label: string;
  detail: string;
  count: number;
};

type SanitizeResult = {
  findings: { label: string; removed: boolean; count: number }[];
  removedCount: number;
  fileName: string;
  inSize: number;
  outSize: number;
};

const FEATURE_CARDS = [
  { icon: Search, title: 'Inspect First', desc: 'The tool scans your PDF and reports exactly what hidden data it finds — metadata, annotations, attachments, scripts, actions, and thumbnails — before anything is removed.', color: 'from-primary-gradient-from to-primary-gradient-to' },
  { icon: Eraser, title: 'You Approve Each Kind', desc: 'Every finding has its own checkbox. Keep what you need, remove what you do not. Nothing is deleted without your choice.', color: 'from-primary to-primary' },
  { icon: EyeOff, title: 'Metadata Blanked', desc: 'Author, title, subject, keywords, producer, and creator fields are cleared so the file no longer reveals who made it.', color: 'from-amber-600 to-amber-500' },
  { icon: Shield, title: '100% Private', desc: 'Inspection and cleaning run inside your browser with pdf-lib. Your PDF is never uploaded, stored, or tracked.', color: 'from-teal-600 to-teal-500' },
];

const USE_CASES = [
  { icon: FileText, name: 'Share Safely', desc: 'Strip author names, comments, and hidden scripts before emailing a document to a client.' },
  { icon: Lock, name: 'Publish Clean Copies', desc: 'Post clean public versions of internal reports with no revision history or hidden data.' },
  { icon: Braces, name: 'Remove Scripts', desc: 'Delete embedded JavaScript and automatic actions from PDFs you received from outside.' },
  { icon: EyeOff, name: 'Privacy Compliance', desc: 'Reduce metadata leakage for GDPR-conscious workflows and public records requests.' },
  { icon: Eraser, name: 'Drop Attachments', desc: 'Remove embedded files that travel inside a PDF without your knowledge.' },
  { icon: Shield, name: 'Legal Deliveries', desc: 'Send sanitized filings and evidence copies with confidence.' },
];

const HOW_IT_WORKS = [
  { icon: MousePointerClick, title: '1. Select Your PDF', desc: 'Click the upload area or drag a PDF in. The inspection summary appears right away.' },
  { icon: Settings2, title: '2. Approve Removals', desc: 'Review the findings and untick anything you want to keep. Checked items are removed.' },
  { icon: FileDown, title: '3. Sanitize and Save', desc: 'Click "Sanitize PDF". The cleaned file downloads instantly with a removal report.' },
];

const FAQ_ITEMS = [
  { q: 'Is the PDF sanitizer free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Clean one PDF or a hundred — same free price forever.' },
  { q: 'What hidden information does it find?', a: 'Document metadata (author, title, subject, keywords, producer, creator), annotations such as comments and highlights, embedded files, document-level JavaScript, automatic document and page actions, and page thumbnails.' },
  { q: 'Is redaction the same as sanitizing?', a: 'No. Sanitizing removes hidden data. To permanently hide visible text or images, use the PDF Redact tool — it covers and removes content pixel-deep.' },
  { q: 'Will sanitizing break my PDF?', a: 'No. Every removal is done with safe, targeted pdf-lib operations and wrapped in protective error handling. The rest of the document — text, images, pages, and fonts — is untouched.' },
  { q: 'Is my PDF uploaded to a server?', a: 'No. Inspection and cleaning run in your browser. The PDF is never uploaded, stored, or tracked.' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function PdfSanitizeClient() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [approved, setApproved] = useState<Record<string, boolean>>({});

  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<SanitizeResult | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const drawerWsRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openSettingsNow = useCallback(() => {
    if (drawerWsRef.current) drawerWsRef.current.classList.add('drawer-open');
    setSettingsOpen(true);
  }, []);
  const closeSettingsNow = useCallback(() => {
    if (drawerWsRef.current) drawerWsRef.current.classList.remove('drawer-open');
    setSettingsOpen(false);
  }, []);

  useEffect(() => {
    if (result) setSettingsOpen(false);
  }, [result]);

  const inspected = findings.length > 0;

  // ─── Inspection ────────────────────────────────────────────────────────────
  const inspect = useCallback(async (f: File) => {
    setInspecting(true);
    setError(null);
    setFindings([]);
    setApproved({});
    try {
      const { PDFDocument, PDFName, PDFDict } = await import('pdf-lib');
      const bytes = new Uint8Array(await f.arrayBuffer());
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
      const pages = doc.getPages();
      const found: Finding[] = [];

      // Metadata
      let metaCount = 0;
      for (const v of [doc.getTitle(), doc.getAuthor(), doc.getSubject(), doc.getCreator(), doc.getProducer()]) {
        if (v && String(v).trim().length > 0) metaCount += 1;
      }
      const kw = doc.getKeywords();
      if (kw && String(kw).trim().length > 0) metaCount += 1;
      if (metaCount > 0) {
        found.push({ id: 'metadata', label: 'Document metadata', detail: 'Author, title, subject, producer, creator, or keywords are filled in.', count: metaCount });
      }

      // Annotations — PDFCraft's Comments category counts comments and markups;
      // links and form widgets are their own categories.
      let annotCount = 0;
      let linkCount = 0;
      for (const page of pages) {
        try {
          const raw = page.node.get(PDFName.of('Annots'));
          const arr = raw ? doc.context.lookup(raw) : undefined;
          if (arr && typeof (arr as { size?: () => number }).size === 'function') {
            const size = (arr as { size: () => number }).size();
            for (let j = 0; j < size; j += 1) {
              try {
                const d = arr.lookup(j, PDFDict);
                const st = d ? d.get(PDFName.of('Subtype')) : undefined;
                if (st === PDFName.of('Link')) linkCount += 1;
                else if (st === PDFName.of('Widget')) {
                  // form fields are counted by the AcroForm check below
                } else annotCount += 1;
              } catch {
                annotCount += 1; // unreadable annot — treat as markup
              }
            }
          }
        } catch {
          // ignore
        }
      }
      if (annotCount > 0) {
        found.push({ id: 'annots', label: 'Annotations', detail: 'Comments, highlights, notes, and other markup are present.', count: annotCount });
      }
      if (linkCount > 0) {
        found.push({ id: 'links', label: 'Links', detail: 'Clickable link annotations are present.', count: linkCount });
      }

      // Names tree: JavaScript + EmbeddedFiles
      let jsFound = false;
      let filesFound = false;
      try {
        const catalog = doc.catalog;
        const names = catalog.lookupMaybe(PDFName.of('Names'), PDFDict);
        if (names) {
          if (names.get(PDFName.of('JavaScript'))) jsFound = true;
          if (names.get(PDFName.of('EmbeddedFiles'))) filesFound = true;
        }
      } catch {
        // ignore
      }
      if (jsFound) {
        found.push({ id: 'js', label: 'JavaScript', detail: 'Document-level scripts are embedded. They can run automatically in some readers.', count: 1 });
      }
      if (filesFound) {
        found.push({ id: 'files', label: 'Embedded files', detail: 'Attached files travel inside this PDF.', count: 1 });
      }

      // Actions: catalog /AA and page /AA
      let actionCount = 0;
      try {
        if (doc.catalog.get(PDFName.of('AA'))) actionCount += 1;
      } catch {
        // ignore
      }
      for (const page of pages) {
        try {
          if (page.node.get(PDFName.of('AA'))) actionCount += 1;
        } catch {
          // ignore
        }
      }
      if (actionCount > 0) {
        found.push({ id: 'actions', label: 'Automatic actions', detail: 'Document or page actions that fire on open or other events.', count: actionCount });
      }

      // Thumbnails
      let thumbCount = 0;
      for (const page of pages) {
        try {
          if (page.node.get(PDFName.of('Thumb'))) thumbCount += 1;
        } catch {
          // ignore
        }
      }
      if (thumbCount > 0) {
        found.push({ id: 'thumbs', label: 'Page thumbnails', detail: 'Preview images stored inside the document.', count: thumbCount });
      }

      // Bookmarks (PDFCraft Hidden::Bookmarks)
      try {
        if (doc.catalog.get(PDFName.of('Outlines'))) {
          found.push({ id: 'bookmarks', label: 'Bookmarks', detail: 'The bookmark (outline) tree rides along in the document.', count: 1 });
        }
      } catch {
        // ignore
      }

      // Form fields (PDFCraft Hidden::FormFields)
      try {
        const acro = doc.catalog.lookupMaybe(PDFName.of('AcroForm'), PDFDict);
        if (acro) {
          const rawFields = acro.get(PDFName.of('Fields'));
          const arr = rawFields ? doc.context.lookup(rawFields) : undefined;
          const n = arr && typeof (arr as { size?: () => number }).size === 'function' ? (arr as { size: () => number }).size() : 0;
          if (n > 0) {
            found.push({ id: 'forms', label: 'Form fields', detail: 'Interactive form fields and their values are present.', count: n });
          }
        }
      } catch {
        // ignore
      }

      // Private data of other applications (PDFCraft Hidden::PrivateData):
      // /PieceInfo on the catalog and pages, /OPI and /Alternates on XObjects.
      let privateCount = 0;
      try {
        if (doc.catalog.get(PDFName.of('PieceInfo'))) privateCount += 1;
      } catch {
        // ignore
      }
      for (const page of pages) {
        try {
          if (page.node.get(PDFName.of('PieceInfo'))) privateCount += 1;
        } catch {
          // ignore
        }
        try {
          const res = page.node.lookupMaybe(PDFName.of('Resources'), PDFDict);
          const xo = res ? res.lookupMaybe(PDFName.of('XObject'), PDFDict) : undefined;
          if (xo) {
            for (const key of xo.keys()) {
              try {
                const xobj = xo.lookup(key, PDFDict);
                if (!xobj) continue;
                if (xobj.get(PDFName.of('OPI')) || xobj.get(PDFName.of('Alternates'))) privateCount += 1;
              } catch {
                // unreadable xobject — skip
              }
            }
          }
        } catch {
          // ignore
        }
      }
      if (privateCount > 0) {
        found.push({ id: 'private', label: 'Private application data', detail: 'PieceInfo, OPI and Alternates entries left by other applications.', count: privateCount });
      }

      setFindings(found);
      const initApproved: Record<string, boolean> = {};
      for (const f of found) initApproved[f.id] = true;
      setApproved(initApproved);
      setFile(f);
      setPageCount(pages.length);
      setResult(null);
    } catch {
      setError('This PDF could not be opened. It may be damaged or password-protected. Try a different copy.');
      setFile(null);
      setPageCount(0);
      setFindings([]);
    } finally {
      setInspecting(false);
    }
  }, []);

  const loadFile = useCallback((f: File) => {
    if (isProcessing || inspecting) return;
    setError(null);
    const sizeErr = pdfSizeRejection(f.size, f.name);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    if (!f.name.toLowerCase().endsWith('.pdf')) {
      setError('That file is not a PDF. Choose a file that ends with .pdf.');
      return;
    }
    void inspect(f);
  }, [isProcessing, inspecting, inspect]);

  const [dragOver, setDragOver] = useState(false);
  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer?.files?.[0];
    if (f) void loadFile(f);
  }, [loadFile]);

  const onDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const onFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) loadFile(f);
    e.target.value = '';
  }, [loadFile]);

  // ─── Engine: sanitize ──────────────────────────────────────────────────────
  const handleSanitize = useCallback(async () => {
    if (isProcessing || !file || findings.length === 0) return;
    setError(null);
    setIsProcessing(true);
    setProgress(8);
    setResult(null);
    try {
      const { PDFDocument, PDFName, PDFDict } = await import('pdf-lib');
      const bytes = new Uint8Array(await file.arrayBuffer());
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
      const pages = doc.getPages();
      const report: { label: string; removed: boolean; count: number }[] = [];
      let removedCount = 0;

      // Metadata (PDFCraft Hidden::Metadata: /Info and XMP metadata streams)
      if (approved.metadata) {
        try {
          doc.setTitle('');
          doc.setAuthor('');
          doc.setSubject('');
          doc.setKeywords([]);
          doc.setProducer('');
          doc.setCreator('');
          // PDFCraft removes the whole Info dictionary and every XMP stream,
          // not just the well-known fields.
          try {
            delete doc.context.trailerInfo.Info;
          } catch {
            // no trailer Info — fine
          }
          try {
            doc.catalog.delete(PDFName.of('Metadata'));
          } catch {
            // no XMP — fine
          }
          const meta = findings.find((f) => f.id === 'metadata');
          report.push({ label: 'Document metadata', removed: true, count: meta?.count ?? 1 });
          removedCount += 1;
        } catch {
          report.push({ label: 'Document metadata', removed: false, count: 0 });
        }
      }

      // Annotations — PDFCraft's Comments category removes comments and markups
      // while keeping links and form widgets; the links category (below) removes
      // the links in the same pass over /Annots.
      if (approved.annots || approved.links) {
        try {
          let cleared = 0;
          let linksCleared = 0;
          for (const page of pages) {
            try {
              const raw = page.node.get(PDFName.of('Annots'));
              const arr = raw ? doc.context.lookup(raw) : undefined;
              if (!arr || typeof (arr as { size?: () => number }).size !== 'function') continue;
              const size = (arr as { size: () => number }).size();
              if (size === 0) continue;
              const kept: unknown[] = [];
              let changed = false;
              for (let j = 0; j < size; j += 1) {
                let st: string | null = null;
                let obj: unknown = null;
                try {
                  obj = arr.get(j);
                } catch {
                  continue;
                }
                try {
                  const d = arr.lookup(j, PDFDict);
                  const stObj = d ? d.get(PDFName.of('Subtype')) : undefined;
                  st = stObj ? String(stObj.toString()) : null;
                } catch {
                  st = null;
                }
                const isLink = st === '/Link';
                const isWidget = st === '/Widget';
                let drop = false;
                if (!isWidget) {
                  if (approved.annots && approved.links) drop = true;
                  else if (approved.annots && !isLink) drop = true;
                  else if (approved.links && isLink) drop = true;
                }
                if (drop) {
                  changed = true;
                  if (isLink) linksCleared += 1;
                  else cleared += 1;
                } else {
                  kept.push(obj);
                }
              }
              if (!changed) continue;
              if (kept.length === 0) {
                page.node.delete(PDFName.of('Annots'));
              } else {
                page.node.set(PDFName.of('Annots'), doc.context.obj(kept as never[]));
              }
            } catch {
              // skip page
            }
          }
          const f = findings.find((x) => x.id === 'annots');
          report.push({ label: 'Annotations', removed: cleared > 0, count: f?.count ?? 0 });
          if (cleared > 0) removedCount += 1;
          if (approved.links) {
            const lf = findings.find((x) => x.id === 'links');
            report.push({ label: 'Links', removed: linksCleared > 0, count: lf?.count ?? 0 });
            if (linksCleared > 0) removedCount += 1;
          }
        } catch {
          report.push({ label: 'Annotations', removed: false, count: 0 });
          if (approved.links) report.push({ label: 'Links', removed: false, count: 0 });
        }
      }

      // Names: JavaScript + EmbeddedFiles
      if (approved.js || approved.files) {
        try {
          const names = doc.catalog.lookupMaybe(PDFName.of('Names'), PDFDict);
          if (names) {
            let touched = false;
            if (approved.js && names.get(PDFName.of('JavaScript'))) {
              names.delete(PDFName.of('JavaScript'));
              touched = true;
            }
            if (approved.files && names.get(PDFName.of('EmbeddedFiles'))) {
              names.delete(PDFName.of('EmbeddedFiles'));
              touched = true;
            }
            if (names.keys().length === 0) {
              try {
                doc.catalog.delete(PDFName.of('Names'));
              } catch {
                // fine
              }
            }
            if (approved.js) {
              const f = findings.find((x) => x.id === 'js');
              report.push({ label: 'JavaScript', removed: touched && !!f, count: f?.count ?? 0 });
              if (touched && f) removedCount += 1;
            }
            if (approved.files) {
              const f = findings.find((x) => x.id === 'files');
              report.push({ label: 'Embedded files', removed: touched && !!f, count: f?.count ?? 0 });
              if (touched && f) removedCount += 1;
            }
          } else {
            if (approved.js) report.push({ label: 'JavaScript', removed: false, count: 0 });
            if (approved.files) report.push({ label: 'Embedded files', removed: false, count: 0 });
          }
        } catch {
          if (approved.js) report.push({ label: 'JavaScript', removed: false, count: 0 });
          if (approved.files) report.push({ label: 'Embedded files', removed: false, count: 0 });
        }
      }

      // Actions (PDFCraft Hidden::LinksActionsScripts also takes the open action)
      if (approved.actions) {
        try {
          let cleared = 0;
          try {
            if (doc.catalog.get(PDFName.of('AA'))) {
              doc.catalog.delete(PDFName.of('AA'));
              cleared += 1;
            }
          } catch {
            // skip
          }
          try {
            if (doc.catalog.get(PDFName.of('OpenAction'))) {
              doc.catalog.delete(PDFName.of('OpenAction'));
              cleared += 1;
            }
          } catch {
            // skip
          }
          for (const page of pages) {
            try {
              if (page.node.get(PDFName.of('AA'))) {
                page.node.delete(PDFName.of('AA'));
                cleared += 1;
              }
            } catch {
              // skip page
            }
          }
          const f = findings.find((x) => x.id === 'actions');
          report.push({ label: 'Automatic actions', removed: cleared > 0, count: f?.count ?? 0 });
          if (cleared > 0) removedCount += 1;
        } catch {
          report.push({ label: 'Automatic actions', removed: false, count: 0 });
        }
      }

      // Embedded files: also the /AF associated-files array and the file
      // attachment annotations (PDFCraft Hidden::Attachments covers both).
      if (approved.files) {
        try {
          let afCleared = 0;
          try {
            if (doc.catalog.get(PDFName.of('AF'))) {
              doc.catalog.delete(PDFName.of('AF'));
              afCleared += 1;
            }
          } catch {
            // skip
          }
          let annotsCleared = 0;
          for (const page of pages) {
            try {
              const raw = page.node.get(PDFName.of('Annots'));
              const arr = raw ? doc.context.lookup(raw) : undefined;
              if (!arr || typeof (arr as { size?: () => number }).size !== 'function') continue;
              const size = (arr as { size: () => number }).size();
              if (size === 0) continue;
              const kept: unknown[] = [];
              let changed = false;
              for (let j = 0; j < size; j += 1) {
                let obj: unknown = null;
                try {
                  obj = arr.get(j);
                } catch {
                  continue;
                }
                let isFileAttach = false;
                try {
                  const d = arr.lookup(j, PDFDict);
                  isFileAttach = !!d && d.get(PDFName.of('Subtype')) === PDFName.of('FileAttachment');
                } catch {
                  isFileAttach = false;
                }
                if (isFileAttach) {
                  changed = true;
                  annotsCleared += 1;
                } else {
                  kept.push(obj);
                }
              }
              if (!changed) continue;
              if (kept.length === 0) {
                page.node.delete(PDFName.of('Annots'));
              } else {
                page.node.set(PDFName.of('Annots'), doc.context.obj(kept as never[]));
              }
            } catch {
              // skip page
            }
          }
          if (afCleared > 0 || annotsCleared > 0) removedCount += 1;
        } catch {
          // associated files / attachment annotations removal is best-effort
        }
      }

      // Bookmarks (PDFCraft Hidden::Bookmarks)
      if (approved.bookmarks) {
        try {
          let cleared = 0;
          try {
            if (doc.catalog.get(PDFName.of('Outlines'))) {
              doc.catalog.delete(PDFName.of('Outlines'));
              cleared += 1;
            }
          } catch {
            // skip
          }
          try {
            if (doc.catalog.get(PDFName.of('PageMode'))) {
              doc.catalog.delete(PDFName.of('PageMode'));
            }
          } catch {
            // skip
          }
          const f = findings.find((x) => x.id === 'bookmarks');
          report.push({ label: 'Bookmarks', removed: cleared > 0, count: f?.count ?? 0 });
          if (cleared > 0) removedCount += 1;
        } catch {
          report.push({ label: 'Bookmarks', removed: false, count: 0 });
        }
      }

      // Form fields (PDFCraft Hidden::FormFields — flattened, so the answers
      // stay visible as page content where the browser can flatten them)
      if (approved.forms) {
        try {
          let flattened = false;
          try {
            const form = doc.getForm();
            form.flatten();
            flattened = true;
          } catch {
            flattened = false;
          }
          if (!flattened) {
            // Fallback: drop the AcroForm so no interactive fields remain.
            try {
              if (doc.catalog.get(PDFName.of('AcroForm'))) {
                doc.catalog.delete(PDFName.of('AcroForm'));
                flattened = true;
              }
            } catch {
              flattened = false;
            }
          }
          const f = findings.find((x) => x.id === 'forms');
          report.push({ label: 'Form fields', removed: flattened, count: f?.count ?? 0 });
          if (flattened) removedCount += 1;
        } catch {
          report.push({ label: 'Form fields', removed: false, count: 0 });
        }
      }

      // Private data of other applications (PDFCraft Hidden::PrivateData):
      // /PieceInfo everywhere plus /OPI and /Alternates on XObjects.
      if (approved.private) {
        try {
          let cleared = 0;
          try {
            if (doc.catalog.get(PDFName.of('PieceInfo'))) {
              doc.catalog.delete(PDFName.of('PieceInfo'));
              cleared += 1;
            }
          } catch {
            // skip
          }
          for (const page of pages) {
            try {
              if (page.node.get(PDFName.of('PieceInfo'))) {
                page.node.delete(PDFName.of('PieceInfo'));
                cleared += 1;
              }
            } catch {
              // skip page
            }
            try {
              const res = page.node.lookupMaybe(PDFName.of('Resources'), PDFDict);
              const xo = res ? res.lookupMaybe(PDFName.of('XObject'), PDFDict) : undefined;
              if (xo) {
                for (const key of xo.keys()) {
                  try {
                    const xobj = xo.lookup(key, PDFDict);
                    if (!xobj) continue;
                    if (xobj.get(PDFName.of('OPI'))) {
                      xobj.delete(PDFName.of('OPI'));
                      cleared += 1;
                    }
                    if (xobj.get(PDFName.of('Alternates'))) {
                      xobj.delete(PDFName.of('Alternates'));
                      cleared += 1;
                    }
                  } catch {
                    // unreadable xobject — skip
                  }
                }
              }
            } catch {
              // skip page
            }
          }
          const f = findings.find((x) => x.id === 'private');
          report.push({ label: 'Private application data', removed: cleared > 0, count: f?.count ?? 0 });
          if (cleared > 0) removedCount += 1;
        } catch {
          report.push({ label: 'Private application data', removed: false, count: 0 });
        }
      }

      // Thumbnails
      if (approved.thumbs) {
        try {
          let cleared = 0;
          for (const page of pages) {
            try {
              if (page.node.get(PDFName.of('Thumb'))) {
                page.node.delete(PDFName.of('Thumb'));
                cleared += 1;
              }
            } catch {
              // skip page
            }
          }
          const f = findings.find((x) => x.id === 'thumbs');
          report.push({ label: 'Page thumbnails', removed: cleared > 0, count: f?.count ?? 0 });
          if (cleared > 0) removedCount += 1;
        } catch {
          report.push({ label: 'Page thumbnails', removed: false, count: 0 });
        }
      }

      setProgress(90);
      const outBytes = await doc.save({ useObjectStreams: true, addDefaultPage: false, objectsPerTick: 50 });
      const blob = new Blob([outBytes.slice().buffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${file.name.replace(/\.pdf$/i, '')}-sanitized.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);

      setResult({
        findings: report,
        removedCount,
        fileName: file.name,
        inSize: file.size,
        outSize: blob.size,
      });
      setProgress(100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while sanitizing. Try again.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
      closeSettingsNow();
    }
  }, [isProcessing, file, findings, approved, closeSettingsNow]);

  const handleReset = useCallback(() => {
    setResult(null);
    setError(null);
    setFile(null);
    setPageCount(0);
    setFindings([]);
    setApproved({});
  }, []);

  return (
    <ContentPageShell>
      <div className="flex min-h-dvh flex-col">
        {!result && (
          <PdfToolHero
            icon={<EyeOff className="h-5 w-5 sm:h-6 sm:w-6" />}
            title="PDF Sanitizer — Remove Hidden Information"
            tagline="See exactly what hidden data your PDF carries — metadata, comments, attachments, scripts, actions, thumbnails — then remove the kinds you approve. 100% browser-based — the PDF is never uploaded."
          />
        )}

        <section id="tool" className="bg-background scroll-mt-14">
          <div className="px-0 sm:px-0 lg:px-0 xl:px-0 2xl:px-0 py-0">
            {result ? (
              <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
                <Card className="border-primary/40 bg-primary/5 dark:bg-primary/10">
                  <CardContent className="p-3 sm:p-5 space-y-4">
                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                      <div className="inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-primary/15 text-primary shrink-0">
                        <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-foreground">Sanitized PDF downloaded</div>
                        <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 truncate">
                          {result.fileName} · {formatBytes(result.inSize)} → {formatBytes(result.outSize)}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg border border-border/60 bg-background/70 overflow-hidden">
                      <div className="max-h-96 overflow-y-auto">
                        <table className="w-full text-xs sm:text-sm">
                          <thead className="sticky top-0 bg-muted/90 backdrop-blur-sm z-10">
                            <tr className="text-left">
                              <th className="px-3 py-2 font-bold text-foreground">Category</th>
                              <th className="px-3 py-2 font-bold text-foreground text-right">Result</th>
                            </tr>
                          </thead>
                          <tbody>
                            {result.findings.map((row, i) => (
                              <tr key={i} className="border-t border-border/40">
                                <td className="px-3 py-1.5 font-semibold text-foreground">{row.label}</td>
                                <td className="px-3 py-1.5 text-right">
                                  {row.removed ? (
                                    <span className="inline-flex items-center gap-1 text-green-600 dark:text-green-400 font-semibold"><CheckCircle2 className="h-3.5 w-3.5" /> Removed</span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-muted-foreground"><AlertCircle className="h-3.5 w-3.5" /> Not needed</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                            {result.findings.length === 0 && (
                              <tr><td className="px-3 py-2 text-muted-foreground" colSpan={2}>Nothing was selected for removal.</td></tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2 border-t border-primary/20">
                      <Button onClick={handleReset} variant="outline" className="rounded-full px-5 py-2.5 h-auto">
                        <RotateCw className="h-3.5 w-3.5" /> Clean another PDF
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="flex w-full" style={{ height: 'calc(100dvh - 57px)' }}>
                <PdfToolNavRail activeHref="/pdf-sanitize/" />
                <div ref={drawerWsRef} className={'flex-1 min-w-0 pdfsan-ws pdf-mobile-drawer' + (settingsOpen ? ' drawer-open' : '')}>
                  <style>{`
                    .pdfsan-ws button, .pdfsan-ws div, .pdfsan-ws canvas, .pdfsan-ws aside { border-radius: 0 !important; }
                    .pdfsan-ws { overflow: hidden !important; }
                    .pdfsan-ws aside [class*="sticky"] { border-top: 0 !important; box-shadow: none !important; }
                    .pdfsan-ws aside { overflow-y: auto !important; }
                    .pdfsan-ws [class*="overflow-y-auto"] { -webkit-overflow-scrolling: touch !important; overscroll-behavior: contain !important; }
                    .pdfsan-ws *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
                    .pdfsan-ws * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
                    @media (max-width: 1023px) {
                      .pdf-mobile-drawer aside {
                        position: fixed !important; top: 57px !important; right: 0 !important; left: auto !important; bottom: auto !important;
                        width: min(85vw, 360px) !important; height: calc(100dvh - 57px) !important; max-height: calc(100dvh - 57px) !important;
                        border-top: 0 !important; border-left: 1px solid rgba(0, 0, 0, 0.12) !important; z-index: 190 !important;
                        transform: translateX(105%) !important; transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1) !important;
                        will-change: transform !important; box-shadow: -10px 0 34px rgba(0, 0, 0, 0.28) !important;
                      }
                      .pdf-mobile-drawer.drawer-open aside { transform: translateX(0) !important; }
                    }
                  `}</style>
                  <PdfToolWorkspace
                    title="Sanitize PDF"
                    icon={<EyeOff className="h-5 w-5" />}
                    infoText="Inspection and cleaning run in your browser with pdf-lib. The PDF is never uploaded, stored, or tracked."
                    className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to! dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]! xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]! rounded-none! border-0"
                    progress={isProcessing ? progress : null}
                    actionLabel="Sanitize PDF"
                    onAction={handleSanitize}
                    isProcessing={isProcessing}
                    actionDisabled={isProcessing || !inspected || findings.every((f) => !approved[f.id])}
                    actionHint={
                      !file
                        ? 'Select a PDF to start.'
                        : inspecting
                          ? 'Inspecting the document…'
                          : findings.length === 0
                            ? 'Clean result: nothing hidden was found. You can still download as-is.'
                            : `${findings.length} finding${findings.length === 1 ? '' : 's'} — approve the removals and continue`
                    }
                    leftPane={
                      file ? (
                        <div className="flex flex-col h-full w-full min-h-0 overflow-y-auto p-3 sm:p-4">
                          <div className="max-w-md mx-auto w-full space-y-3 py-4">
                            <div className="rounded border border-border/60 bg-card p-4">
                              <div className="flex items-center gap-3">
                                <div className="inline-flex h-10 w-10 items-center justify-center rounded bg-primary/15 text-primary shrink-0">
                                  <FileText className="h-5 w-5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-semibold text-foreground truncate" title={file.name}>{file.name}</p>
                                  <p className="text-[11px] text-muted-foreground">{formatBytes(file.size)}</p>
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-2 mt-3">
                                <div className="text-center p-2 rounded bg-muted/60 border border-border/40">
                                  <div className="text-[10px] text-muted-foreground">Pages</div>
                                  <div className="text-sm font-bold text-foreground tabular-nums">{pageCount}</div>
                                </div>
                                <div className="text-center p-2 rounded bg-muted/60 border border-border/40">
                                  <div className="text-[10px] text-muted-foreground">Findings</div>
                                  <div className="text-sm font-bold text-foreground tabular-nums">{findings.length}</div>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-start gap-2 rounded border border-border/60 bg-card p-3">
                              <Shield className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                              <p className="text-[11px] text-muted-foreground leading-relaxed">
                                Your PDF stays on your device. Inspection and cleaning happen inside this browser tab with pdf-lib.
                              </p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center h-full p-4">
                          <div className="w-full max-w-3xl">
                            <PdfUploadDropzone
                              fileInputRef={fileInputRef}
                              onDrop={onDrop}
                              onDragOver={onDragOver}
                              onDragLeave={onDragLeave}
                              onFileInput={onFileInput}
                              onPasteFile={(f) => void loadFile(f)}
                              dragOver={dragOver}
                              isProcessing={false}
                              error={error}
                              buttonLabel="Select PDF"
                              trustLineClassName="text-white/80"
                              subtitle="Your PDF never leaves your device. You can also paste from clipboard with Ctrl+V (Cmd+V on Mac)."
                            />
                          </div>
                        </div>
                      )
                    }
                    rightPane={
                      <div className="flex flex-col h-full min-h-0 overflow-y-auto p-3 sm:p-4 gap-4">
                        {/* FINDINGS */}
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide text-foreground mb-1">Inspection results</div>
                          <p className="text-[11px] text-muted-foreground mb-2">Untick anything you want to keep in the file.</p>
                          {inspecting && (
                            <div className="flex items-center gap-2 text-[11px] text-muted-foreground py-3">
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                              Scanning the document…
                            </div>
                          )}
                          {!inspecting && findings.length === 0 && file && (
                            <div className="rounded border border-border/60 bg-card p-3 text-[11px] text-muted-foreground">
                              No hidden information found. This PDF is already clean.
                            </div>
                          )}
                          <div className="space-y-2">
                            {findings.map((f) => (
                              <label key={f.id} className="flex items-start gap-2.5 rounded border border-border/60 bg-card p-3 cursor-pointer hover:border-primary/40 transition-colors">
                                <input
                                  type="checkbox"
                                  checked={!!approved[f.id]}
                                  onChange={(e) => setApproved((prev) => ({ ...prev, [f.id]: e.target.checked }))}
                                  className="mt-0.5 h-4 w-4 accent-[var(--primary)]"
                                />
                                <span className="min-w-0">
                                  <span className="block text-xs font-bold text-foreground">{f.label} <span className="text-muted-foreground font-normal">({f.count})</span></span>
                                  <span className="block text-[11px] text-muted-foreground leading-relaxed mt-0.5">{f.detail}</span>
                                </span>
                              </label>
                            ))}
                          </div>
                        </div>

                        <div className="rounded border border-border/60 bg-card p-3">
                          <div className="text-xs font-bold text-foreground mb-2">Good to know</div>
                          <ul className="space-y-1.5 text-[11px] text-muted-foreground">
                            <li className="flex items-start gap-1.5"><Eraser className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" /> Sanitizing removes hidden data — visible content is untouched</li>
                            <li className="flex items-start gap-1.5"><AlertCircle className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" /> To hide visible text, use the PDF Redact tool instead</li>
                            <li className="flex items-start gap-1.5"><Lock className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" /> Page text, images, fonts, and layout stay exactly as they are</li>
                          </ul>
                        </div>

                        {isProcessing && (
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                            Removing the approved categories…
                          </div>
                        )}
                      </div>
                    }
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

        {/* Mobile-only settings drawer controls */}
        {!result && file && (
          <>
            <div
              className="pdf-drawer-backdrop lg:hidden fixed inset-0 top-[57px] z-[180] bg-black/45"
              style={{ display: settingsOpen ? 'block' : 'none' }}
              onClick={closeSettingsNow}
              aria-hidden="true"
            />
            <button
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
              <Settings2 className="h-4 w-4" />
              Settings
            </button>
          </>
        )}

        {!result && (
          <>
            <section className="bg-background">
              <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12">
                <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
                  <div className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider mb-1.5">Features</div>
                  <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Why Use This PDF Sanitizer</h2>
                </div>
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Sanitizing in Three Steps</h2>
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
                    <h2 className="text-lg sm:text-2xl font-bold tracking-[-0.03em] text-foreground">Who Needs PDF Sanitizing?</h2>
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

        <section className="relative bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to dark:from-primary-gradient-from dark:via-primary-gradient-via dark:to-primary-gradient-to">
          <div className="px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-12 text-center">
            <h2 className="text-lg sm:text-2xl font-bold text-white mb-2">Ready to Clean Your PDF?</h2>
            <p className="text-xs sm:text-sm text-white/70 mb-4 max-w-lg mx-auto">
              Free, no signup, no watermark. Inspect first, approve what to remove. 100% browser-based.
            </p>
            <a href="#tool" className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-white text-primary hover:bg-white/90 text-xs sm:text-sm font-semibold rounded-xl active:scale-95 transition-transform shadow-lg shadow-black/20 no-underline">
              <EyeOff className="h-4 w-4" /> Sanitize PDF
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </a>
            <div className="mt-4 text-[10px] sm:text-[11px] text-white/50">
              More free PDF tools —{' '}
              <a href="/pdf-metadata/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Metadata</a>{' · '}
              <a href="/pdf-redact/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Redact</a>{' · '}
              <a href="/pdf-protect/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Protect</a>{' · '}
              <a href="/pdf-unlock/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Unlock</a>{' · '}
              <a href="/pdf-attachments/" className="text-white/80 underline underline-offset-2 hover:text-white">PDF Attachments</a>
            </div>
          </div>
        </section>

        {!result && <RelatedPdfTools currentHref="/pdf-sanitize/" />}
        <PremiumFooter />
      </div>
    </ContentPageShell>
  );
}
