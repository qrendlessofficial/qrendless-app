const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  PageBreak, Header, Footer, PageNumber, NumberFormat,
  AlignmentType, HeadingLevel, WidthType, BorderStyle, ShadingType,
  TableLayoutType, SectionType, TableOfContents,
} = require("docx");
const fs = require("fs");

// ── Palette: GO-1 (Graphite Orange — proposals, bidding, PRD) ──
const P = {
  bg: "1A2330",
  primary: "FFFFFF",
  accent: "D4875A",
  body: "182030",
  secondary: "506070",
  surface: "F8F0EB",
  titleColor: "FFFFFF",
  subtitleColor: "B0B8C0",
  metaColor: "90989F",
  footerColor: "687078",
};
const t = {
  headerBg: "D4875A",
  headerText: "FFFFFF",
  accentLine: "D4875A",
  innerLine: "DDD0C8",
  surface: "F8F0EB",
};

const c = (hex) => hex.replace("#", "");
const NB = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const noBorders = { top: NB, bottom: NB, left: NB, right: NB };
const allNoBorders = { top: NB, bottom: NB, left: NB, right: NB, insideHorizontal: NB, insideVertical: NB };

function emptyPara() {
  return new Paragraph({ children: [] });
}

// ── Title layout helpers ──
function calcTitleLayout(title, maxWidthTwips, preferredPt = 40, minPt = 24) {
  const charWidth = (pt) => pt * 20;
  const charsPerLine = (pt) => Math.floor(maxWidthTwips / charWidth(pt));
  let titlePt = preferredPt;
  let lines;
  while (titlePt >= minPt) {
    const cpl = charsPerLine(titlePt);
    if (cpl < 2) { titlePt -= 2; continue; }
    lines = splitTitleLines(title, cpl);
    if (lines.length <= 3) break;
    titlePt -= 2;
  }
  if (!lines || lines.length > 3) {
    const cpl = charsPerLine(minPt);
    lines = splitTitleLines(title, cpl);
    titlePt = minPt;
  }
  return { titlePt, titleLines: lines };
}

function splitTitleLines(title, charsPerLine) {
  if (title.length <= charsPerLine) return [title];
  const breakAfter = new Set([...'的与和及之在于为', ...'-_—–·/', ...' \t']);
  const lines = [];
  let remaining = title;
  while (remaining.length > charsPerLine) {
    let breakAt = -1;
    for (let i = charsPerLine; i >= Math.floor(charsPerLine * 0.6); i--) {
      if (i < remaining.length && breakAfter.has(remaining[i - 1])) { breakAt = i; break; }
    }
    if (breakAt === -1) {
      const limit = Math.min(remaining.length, Math.ceil(charsPerLine * 1.3));
      for (let i = charsPerLine + 1; i < limit; i++) {
        if (breakAfter.has(remaining[i - 1])) { breakAt = i; break; }
      }
    }
    if (breakAt === -1) breakAt = charsPerLine;
    lines.push(remaining.slice(0, breakAt).trim());
    remaining = remaining.slice(breakAt).trim();
  }
  if (remaining) lines.push(remaining);
  if (lines.length > 1 && lines[lines.length - 1].length <= 2) {
    const last = lines.pop();
    lines[lines.length - 1] += last;
  }
  return lines;
}

function calcCoverSpacing(params) {
  const { titleLineCount = 1, titlePt = 36, hasSubtitle = false, hasEnglishLabel = false,
    metaLineCount = 0, fixedHeight = 800, pageHeight = 16838, marginTop = 0, marginBottom = 0 } = params;
  const SAFETY = 1200;
  const usableHeight = pageHeight - marginTop - marginBottom - SAFETY;
  const titleHeight = titleLineCount * (titlePt * 23 + 200);
  const subtitleHeight = hasSubtitle ? (12 * 23 + 600) : 0;
  const englishLabelHeight = hasEnglishLabel ? (9 * 23 + 600) : 0;
  const metaHeight = metaLineCount * (10 * 23 + 100);
  const implicitParaHeight = 3 * 300;
  const contentHeight = titleHeight + subtitleHeight + englishLabelHeight + metaHeight + fixedHeight + implicitParaHeight;
  const remainingSpace = usableHeight - contentHeight;
  const safeRemaining = Math.max(remainingSpace, 400);
  const FOOTER_MIN = 800;
  const rawTop = Math.floor(safeRemaining * 0.45);
  const rawBottom = Math.floor(safeRemaining * 0.45);
  const bottomSpacing = Math.max(rawBottom, FOOTER_MIN);
  const topSpacing = Math.max(rawTop - Math.max(0, FOOTER_MIN - rawBottom), 400);
  const midSpacing = Math.max(safeRemaining - topSpacing - bottomSpacing, 0);
  return { topSpacing, midSpacing, bottomSpacing };
}

// ── Cover R4: Top Color Block ──
function buildCoverR4(config) {
  const padL = 1200, padR = 800;
  const availableWidth = 11906 - padL - padR;
  const { titlePt, titleLines } = calcTitleLayout(config.title, availableWidth, 40, 26);
  const titleSize = titlePt * 2;
  const titleBlockHeight = titleLines.length * (titlePt * 23 + 200);
  const englishLabelH = config.englishLabel ? (9 * 23 + 500) : 0;
  const subtitleH = config.subtitle ? (12 * 23 + 200) : 0;
  const upperContentH = englishLabelH + titleBlockHeight + subtitleH;
  const UPPER_MIN = 7500;
  const UPPER_H = Math.max(UPPER_MIN, upperContentH + 1500 + 800);
  const DIVIDER_H = 60;
  const contentEstimate = (config.englishLabel ? (9 * 23 + 500) : 0) + titleLines.length * (titlePt * 23 + 200) + (config.subtitle ? (12 * 23 + 200) : 0);
  const spacerIntrinsic = 280;
  const topSpacing = Math.max(UPPER_H - contentEstimate - spacerIntrinsic - 800, 400);

  const upperBlock = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: allNoBorders,
    rows: [new TableRow({
      height: { value: UPPER_H, rule: "exact" },
      children: [new TableCell({
        shading: { type: ShadingType.CLEAR, fill: P.bg }, borders: noBorders,
        verticalAlign: "top",
        margins: { left: padL, right: padR },
        children: [
          new Paragraph({ spacing: { before: topSpacing } }),
          config.englishLabel ? new Paragraph({
            spacing: { after: 500 },
            children: [new TextRun({ text: config.englishLabel.split("").join(" "),
              size: 18, color: P.accent, font: { ascii: "Calibri" }, characterSpacing: 60 })],
          }) : null,
          ...titleLines.map((line, i) => new Paragraph({
            spacing: { after: i < titleLines.length - 1 ? 100 : 200, line: Math.ceil(titlePt * 23), lineRule: "atLeast" },
            children: [new TextRun({ text: line, size: titleSize, bold: true,
              color: P.titleColor, font: { eastAsia: "SimHei", ascii: "Arial" } })],
          })),
          config.subtitle ? new Paragraph({
            spacing: { after: 100 },
            children: [new TextRun({ text: config.subtitle, size: 24, color: P.subtitleColor,
              font: { eastAsia: "Microsoft YaHei", ascii: "Arial" } })],
          }) : null,
        ].filter(Boolean),
      })],
    })],
  });

  const divider = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: allNoBorders,
    rows: [new TableRow({
      height: { value: DIVIDER_H, rule: "exact" },
      children: [new TableCell({ borders: noBorders,
        shading: { type: ShadingType.CLEAR, fill: P.accent }, children: [emptyPara()] })],
    })],
  });

  const lowerContent = [
    new Paragraph({ spacing: { before: 800 } }),
    ...(config.metaLines || []).map(line => new Paragraph({
      indent: { left: padL }, spacing: { after: 100 },
      children: [new TextRun({ text: line, size: 28, color: P.metaColor,
        font: { eastAsia: "Microsoft YaHei", ascii: "Arial" } })],
    })),
    new Paragraph({ spacing: { before: 2000 } }),
    new Paragraph({
      indent: { left: padL },
      children: [
        new TextRun({ text: config.footerLeft || "", size: 22, color: "909090" }),
        new TextRun({ text: "          " }),
        new TextRun({ text: config.footerRight || "", size: 22, color: "909090" }),
      ],
    }),
  ];

  return [new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: allNoBorders,
    rows: [new TableRow({
      height: { value: 16838, rule: "exact" },
      children: [new TableCell({
        shading: { type: ShadingType.CLEAR, fill: "FFFFFF" }, borders: noBorders,
        verticalAlign: "top",
        children: [upperBlock, divider, ...lowerContent],
      })],
    })],
  })];
}

// ── Content builders ──
function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 360, after: 160, line: 312 },
    children: [new TextRun({ text, bold: true, size: 32, color: c(P.body), font: { ascii: "Times New Roman", eastAsia: "SimHei" } })],
  });
}

function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 120, line: 312 },
    children: [new TextRun({ text, bold: true, size: 28, color: c(P.body), font: { ascii: "Times New Roman", eastAsia: "SimHei" } })],
  });
}

function h3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 200, after: 100, line: 312 },
    children: [new TextRun({ text, bold: true, size: 24, color: c(P.body), font: { ascii: "Times New Roman", eastAsia: "SimHei" } })],
  });
}

function body(text) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: { firstLine: 0 },
    spacing: { line: 312, after: 80 },
    children: [new TextRun({ text, size: 24, color: "000000", font: { ascii: "Times New Roman", eastAsia: "Microsoft YaHei" } })],
  });
}

function bodyBold(text) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { line: 312, after: 80 },
    children: [new TextRun({ text, size: 24, bold: true, color: "000000", font: { ascii: "Times New Roman", eastAsia: "SimHei" } })],
  });
}

function bullet(text, level = 0) {
  return new Paragraph({
    bullet: { level },
    spacing: { line: 312, after: 60 },
    children: [new TextRun({ text, size: 24, color: "000000", font: { ascii: "Times New Roman", eastAsia: "Microsoft YaHei" } })],
  });
}

function numberedItem(text, reference, level = 0) {
  return new Paragraph({
    numbering: { reference, level },
    spacing: { line: 312, after: 60 },
    children: [new TextRun({ text, size: 24, color: "000000", font: { ascii: "Times New Roman", eastAsia: "Microsoft YaHei" } })],
  });
}

function spacer(h = 200) {
  return new Paragraph({ spacing: { before: h }, children: [] });
}

// ── Table builders ──
function featureTable(headers, rows) {
  const headerRow = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: headers.map(h => new TableCell({
      width: { size: Math.floor(100 / headers.length), type: WidthType.PERCENTAGE },
      shading: { type: ShadingType.CLEAR, fill: t.headerBg },
      borders: { top: { style: BorderStyle.SINGLE, size: 2, color: t.accentLine },
        bottom: { style: BorderStyle.SINGLE, size: 2, color: t.accentLine },
        left: NB, right: NB },
      margins: { top: 60, bottom: 60, left: 120, right: 120 },
      children: [new Paragraph({ alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: h, bold: true, size: 21, color: t.headerText, font: { ascii: "Times New Roman", eastAsia: "SimHei" } })] })],
    })),
  });

  const dataRows = rows.map((row, idx) => new TableRow({
    cantSplit: true,
    children: row.map(cell => new TableCell({
      width: { size: Math.floor(100 / headers.length), type: WidthType.PERCENTAGE },
      shading: idx % 2 === 0 ? { type: ShadingType.CLEAR, fill: t.surface } : { type: ShadingType.CLEAR, fill: "FFFFFF" },
      borders: { top: NB, bottom: { style: BorderStyle.SINGLE, size: 1, color: t.innerLine },
        left: NB, right: NB },
      margins: { top: 60, bottom: 60, left: 120, right: 120 },
      children: [new Paragraph({ spacing: { line: 280 },
        children: [new TextRun({ text: cell, size: 21, color: "000000", font: { ascii: "Times New Roman", eastAsia: "Microsoft YaHei" } })] })],
    })),
  }));

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 2, color: t.accentLine },
      bottom: { style: BorderStyle.SINGLE, size: 2, color: t.accentLine },
      left: NB, right: NB,
      insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: t.innerLine },
      insideVertical: NB,
    },
    rows: [headerRow, ...dataRows],
  });
}

// ── Numbering config ──
const numberingConfig = [];
const numRefs = [
  "num-1", "num-2", "num-3", "num-4", "num-5", "num-6", "num-7", "num-8",
  "num-9", "num-10", "num-11", "num-12", "num-13", "num-14", "num-15",
  "num-16", "num-17", "num-18", "num-19", "num-20", "num-21", "num-22",
  "num-23", "num-24", "num-25", "num-26", "num-27", "num-28", "num-29", "num-30",
];
for (const ref of numRefs) {
  numberingConfig.push({
    reference: ref,
    levels: [{
      level: 0,
      format: NumberFormat.DECIMAL,
      text: "%1.",
      alignment: AlignmentType.LEFT,
      style: { paragraph: { indent: { left: 720, hanging: 360 } } },
    }],
  });
}

// ══════════════════════════════════════════════════════════
// PRD CONTENT
// ══════════════════════════════════════════════════════════

const coverConfig = {
  title: "QREndlessPro",
  subtitle: "Product Requirements Document \u2014 A to Z Comprehensive Specification",
  englishLabel: "PRD",
  metaLines: [
    "Version: 1.0",
    "Date: March 2026",
    "Author: Product Team",
    "Status: Active Development",
  ],
  footerLeft: "QREndlessPro PRD v1.0",
  footerRight: "Confidential",
  palette: P,
};

// ── EXECUTIVE SUMMARY ──
const executiveSummary = [
  h1("1. Executive Summary"),
  body("QREndlessPro is an enterprise-grade, fully client-side QR code toolkit built as a single-page application (SPA) on Next.js 16 App Router. The platform provides 8+ core QR tools \u2014 Generator, Bulk Generator, Custom Maker, Scanner, Decoder, Enhancer, Restyle, and Password Protect \u2014 each powered by dedicated Zustand state stores and lazy-loaded via next/dynamic() for optimal initial bundle size. The system supports 1,469 QR content types across 39 categories, premium customization with 61 dot styles, 46 finder styles, and 25 frame templates, enterprise security (AES-256-GCM encryption, nonce CSP, rate limiting), PWA offline support, and 8-language internationalization."),
  body("This Product Requirements Document (PRD) provides an exhaustive A-to-Z specification covering every aspect of the QREndlessPro platform: from product vision and user personas, through each tool\u2019s detailed feature requirements, to architecture, data models, security, deployment, performance budgets, and future roadmap. It serves as the single authoritative reference for all stakeholders \u2014 product managers, engineers, designers, QA, and leadership."),
  spacer(100),
  bodyBold("Key Metrics and Scope:"),
  bullet("1,469 QR types across 39 content categories (URL, vCard, WiFi, Email, SMS, Phone, etc.)"),
  bullet("8 core tools + 3 specialty tools (Restyle, Template Generator, Renamer) + Password Protect"),
  bullet("61 dot styles, 46 finder styles, 25 frame templates for premium customization"),
  bullet("7 export formats: PNG, SVG, PDF, EPS, JPG, WebP, and animated GIF"),
  bullet("13 Zustand stores for independent, auto-saved state management per tool"),
  bullet("100% client-side processing (zero server computation except Edge scan API)"),
  bullet("PWA with full offline support via Workbox runtime caching"),
  bullet("8-language i18n (en, es, fr, de, hi, zh, ja, pt)"),
  bullet("Enterprise security: AES-256-GCM, nonce CSP, CSRF, CORS, rate limiting, PII masking"),
];

// ── PRODUCT VISION ──
const productVision = [
  h1("2. Product Vision & Goals"),
  h2("2.1 Vision Statement"),
  body("QREndlessPro aims to be the world\u2019s most comprehensive, most accessible, and most secure QR code platform \u2014 a single web application that replaces the need for multiple specialized QR tools while delivering professional-grade output quality that rivals desktop design software. Every feature runs entirely in the user\u2019s browser, ensuring instant performance, zero data leakage, and complete offline capability."),
  h2("2.2 Core Goals"),
  numberedItem("Universality: Support every conceivable QR content type \u2014 from simple URLs to complex vCards, WiFi configurations, crypto wallet addresses, and 1,469+ specialized formats \u2014 making QREndlessPro the one tool users never need to replace.", "num-1"),
  numberedItem("Premium Quality: Deliver output that meets print-production standards \u2014 vector SVG, high-DPI PNG, print-ready PDF with bleed/safe/crop marks, and animated GIF \u2014 with a customization engine rivaling professional design tools.", "num-1"),
  numberedItem("Zero-Trust Security: Process everything client-side. No QR data, no uploaded images, no user content ever reaches a server. Encryption uses AES-256-GCM with PBKDF2 (600K iterations). Rate limiting, CSRF, CORS, and CSP protect all API endpoints.", "num-1"),
  numberedItem("Instant Performance: Lazy-load each tool, use Web Workers for scanning/enhancement, implement BlobCache for processed images, and virtualize 5K-row bulk grids. First interaction in under 2 seconds on mid-range devices.", "num-1"),
  numberedItem("Global Accessibility: Support 8 languages, responsive design from mobile to ultrawide, PWA offline, and WCAG AA accessibility across all interactive elements.", "num-1"),
  h2("2.3 Success Metrics"),
  featureTable(
    ["Metric", "Target", "Measurement"],
    [
      ["First interaction time", "< 2 seconds", "Lighthouse TTI + real-device testing"],
      ["QR generation time (single)", "< 500ms", "Performance API measurement"],
      ["Bulk 5K QR generation", "< 60 seconds", "End-to-end batch timer"],
      ["Customize preview refresh", "< 300ms", "useEffect cycle measurement"],
      ["Scanner decode time (per image)", "< 200ms", "Worker pool benchmark"],
      ["Enhancer upscale (2K output)", "< 3 seconds", "BlobCache processing timer"],
      ["Offline functionality", "100% of tools", "Service Worker audit + manual testing"],
      ["Lighthouse accessibility score", ">= 90", "Automated Lighthouse CI"],
      ["Language coverage", "8 locales", "i18n key completeness audit"],
      ["Zero server-side data processing", "100%", "Architecture review + API audit"],
    ]
  ),
];

// ── USER PERSONAS ──
const userPersonas = [
  h1("3. User Personas & Use Cases"),
  h2("3.1 Primary Personas"),
  featureTable(
    ["Persona", "Role", "Key Needs", "Primary Tools"],
    [
      ["Marketing Manager", "Brand/marketing professional", "Custom branded QR codes with logos, specific colors, and frame templates for campaigns", "Customize, Generator, Bulk"],
      ["Event Organizer", "Conference/trade show planner", "Bulk QR generation for attendees, WiFi QR for venues, vCard QR for networking", "Bulk, Customize, Generator"],
      ["IT Administrator", "Enterprise IT staff", "WiFi QR deployment, encrypted QR for secure data, bulk asset tagging", "Generator, Protect, Bulk"],
      ["Designer", "Graphic/UI designer", "Premium customization with dot styles, gradients, frames, high-DPI export for print", "Customize, Enhancer"],
      ["Developer", "Software engineer", "QR data encoding, SVG export for embedding, programmatic generation via share links", "Generator, Decoder, Restyle"],
      ["General User", "Personal/occasional use", "Simple URL QR for sharing, scanning QR from photos, basic customization", "Generator, Scanner"],
      ["Security Professional", "InfoSec/compliance officer", "Password-protected QR, encrypted payloads, secure share links with expiry", "Protect, Generator"],
      ["Educator", "Teacher/trainer", "QR for classroom WiFi, attendance tracking, interactive learning materials", "Generator, Bulk, Scanner"],
    ]
  ),
  h2("3.2 Use Case Matrix"),
  featureTable(
    ["Use Case", "Tools Used", "Flow", "Output"],
    [
      ["Create branded event QR", "Customize", "Choose type > Enter data > Select dot/frame/logo > Download PNG/SVG", "High-DPI branded QR image"],
      ["Generate 500 WiFi QR codes", "Bulk", "Choose WiFi type > Bulk data entry (CSV) > Batch generate > Download ZIP", "ZIP of 500 PNG files"],
      ["Scan QR from product photo", "Scanner", "Upload image > Auto-detect > Copy decoded content", "Decoded text/URL/vCard"],
      ["Enhance blurry QR image", "Enhancer", "Upload image > Select level > Process > Download enhanced PNG", "High-quality enhanced image"],
      ["Password-protect sensitive QR", "Protect", "Enter content > Set password > Encrypt > Download encrypted QR", "AES-256 encrypted QR image"],
      ["Restyle existing QR with new data", "Restyle", "Upload original > Extract style DNA > Enter new data > Generate restyled QR", "New QR preserving original style"],
      ["Decode QR to code format", "Decoder", "Upload image > Detect type > Select output format (JSON/SVG/Python/etc.) > Copy", "Formatted code output"],
      ["Generate random unique QR designs", "Template", "Step 1: Choose type > Step 2: Randomize design > Step 3: Download", "Unique design QR image"],
    ]
  ),
];

// ── CORE TOOLS ──
const coreTools = [
  h1("4. Core Tools \u2014 Detailed Feature Requirements"),
  h2("4.1 QR Generator (Single)"),
  h3("4.1.1 Overview"),
  body("The QR Generator is the foundational tool for creating individual QR codes. It supports all 1,469 QR content types across 39 categories, with a dynamic form that adapts to each type\u2019s specific fields. The tool provides real-time preview, multiple export formats, and print-size specifications."),
  h3("4.1.2 Feature Requirements"),
  featureTable(
    ["Feature", "Requirement", "Priority", "Notes"],
    [
      ["Category browsing", "39 categories displayed in a grid with icons; tap to filter types", "P0", "CategoryGrid component"],
      ["Type selection", "Popular types list + search; 1,469 types with lazy-loaded form specs", "P0", "TypeList with searchQuery"],
      ["Dynamic form", "Auto-generates form fields per type (TextField, URLField, EmailField, PhoneField, etc.)", "P0", "DynamicForm reads qr-types FormField[]"],
      ["Live preview", "QR renders in real-time as form data changes; visual scaling per device", "P0", "QRPreview with piecewise-linear scaling"],
      ["Export formats", "PNG, SVG, PDF, EPS, JPG, WebP (7 formats)", "P0", "qr-generator.ts handles all format rendering"],
      ["Print size editor", "Drag-to-resize with mm/px conversion; scan distance estimator; ECC recommender", "P1", "PrintSizeSelector + qr-visual-utils.ts"],
      ["Error correction", "L/M/Q/H selectable; auto-recommend based on content length + logo presence", "P0", "qr-validation.ts capacity checking"],
      ["Download settings", "Filename, include date toggle, format, size, ECC level", "P1", "DownloadPanel component"],
      ["Auto-save/restore", "Draft state persisted to localStorage; 500ms debounce; restore on revisit", "P1", "use-auto-save-restore.ts"],
      ["History panel", "Previous QR codes stored locally (50 max); tap to restore", "P2", "QRHistoryPanel + tool-collections.ts"],
    ]
  ),
  h3("4.1.3 State Management"),
  body("The Generator uses useQRStore (Zustand) with fields: step, selectedCategoryId, selectedTypeId, formData, qrDataUrl, qrSvgString, qrGenerated, qrGenerating, qrGenerationTime, qrVersion, qrModuleCount, downloadFormat, downloadSize, errorCorrectionLevel, filename, includeDate, searchQuery, showCategoryGrid, encodedContent, foregroundColor, backgroundColor, showSizeEditor, logoDataUrl, logoSize, logoPadding, logoBgColor. Auto-save via createAutoSave() with 500ms debounce."),

  h2("4.2 Bulk QR Generator"),
  h3("4.2.1 Overview"),
  body("The Bulk Generator creates up to 5,000 QR codes in a single batch, with CSV import, paste-from-spreadsheet, and manual row entry. It uses a non-blocking processing engine that yields to the main thread between chunks, preventing UI freeze on large batches."),
  h3("4.2.2 Feature Requirements"),
  featureTable(
    ["Feature", "Requirement", "Priority", "Notes"],
    [
      ["Batch size", "Up to 5,000 rows with tiered performance (virtualized grid for >500)", "P0", "@tanstack/react-virtual for 5K rows"],
      ["Data entry", "Manual row entry, CSV import (drag-drop), paste from spreadsheet", "P0", "BulkDataEntry component"],
      ["Progress tracking", "Real-time progress bar with current file / total files; chunk-based processing", "P0", "bulkProgress, bulkCurrentFile, bulkTotalFiles"],
      ["Export options", "ZIP archive (individual PNGs), Grid PDF (arranged layout), format selection per item", "P0", "BulkDownloadPanel with JSZip + jsPDF"],
      ["Type consistency", "All rows use same QR type; data varies per row", "P0", "selectedTypeId shared across batch"],
      ["Non-blocking engine", "MessageChannel yield-to-main-thread between chunks; device speed benchmarking", "P0", "qr-processing-engine.ts"],
      ["Device benchmark", "Auto-detect device speed (fast/medium/slow); adjust chunk size accordingly", "P1", "deviceSpeed field in useBulkStore"],
      ["Auto-save", "Full batch state persisted; restore incomplete batches on revisit", "P1", "createAutoSave() with row data"],
    ]
  ),

  h2("4.3 QR Customize (Premium Designer)"),
  h3("4.3.1 Overview"),
  body("The Customize tool is QREndlessPro\u2019s premium differentiation engine. It provides world-class QR customization with 61 dot styles, 46 finder (eye) styles, 25 SVG frame templates, logo presets, text logos, gradient systems, shadow/glow/emboss/noise effects, undo/redo history, scannability scoring, and print specification export. This tool targets designers, brand managers, and print-production professionals."),
  h3("4.3.2 Feature Requirements"),
  featureTable(
    ["Feature", "Requirement", "Priority", "Notes"],
    [
      ["Dot styles", "61 visual dot patterns (circle, square, diamond, star, cross, heart, etc.)", "P0", "qr-custom-renderer.ts DotStyle enum"],
      ["Finder styles", "46 outer-eye patterns (square, rounded, circle, leaf, arrow, etc.)", "P0", "FinderStyle enum"],
      ["Finder inner styles", "20 inner-eye patterns matching or distinct from outer style", "P1", "FinderInnerStyle enum"],
      ["Frame templates", "25 SVG frame templates with curved text paths and CSS class placeholders", "P0", "qr-frame-templates.ts; categories: label, badge, callout, sticker"],
      ["Logo presets", "38 brand SVG logos across 6 categories (social, tech, utility, lifestyle, emoji)", "P0", "logo-presets.ts with lazy data URL conversion"],
      ["Text logo", "Custom text with 35 Google Fonts (on-demand loading), size, color, styling", "P1", "lazy-fonts.ts on-demand loader"],
      ["Color system", "Foreground, background, individual finder/dot colors; 6 gradient types (linear, radial, conic)", "P0", "Linear/Radial/Conic with start/end/angle control"],
      ["Logo positioning", "12 position presets + drag-to-position; logo size, padding, background color, border, shadow", "P0", "logoPosition, logoSize, logoPadding, logoBgColor, logoBorderRadius, logoShadow"],
      ["Effects", "Shadow (drop/inner), glow (outer/inner), emboss (raised/debossed), noise (grain overlay)", "P1", "shadow/glow/emboss/noise fields in customize-store"],
      ["Undo/Redo", "Full history stack (50 states max); keyboard shortcut Ctrl+Z / Ctrl+Y", "P0", "undoStack, redoStack in customize-store"],
      ["Scannability score", "Real-time score (0\u2013100) based on ECC level, logo coverage, dot contrast, quiet zone", "P1", "scannabilityScore computed from settings"],
      ["Print export", "DPI selection (150\u20141200), bleed/crop/safe marks, CMYK-safe color check, transparent background", "P1", "exportDpi, printBleed, printCropMarks, printSafeArea fields"],
      ["Animated GIF", "Dot-by-dot reveal animation, pulse effect, rotation animation; frame count + delay control", "P2", "animatedGif fields with gif.js worker"],
      ["Share links", "Compress entire design state with LZ-String; generate nanoid(21) share URL; 30-day expiry", "P1", "API /qr/share + /qr/share/[id]"],
      ["Design save/load", "JSON design file export/import with schema versioning and numeric clamping", "P1", "design-file.ts serializeDesignState/applyDesignState"],
      ["My Designs", "Save up to 30 designs locally; thumbnail preview; tap to restore", "P2", "tool-collections.ts MY_DESIGNS_KEY"],
    ]
  ),
  h3("4.3.3 State Management"),
  body("The Customize tool uses useCustomizeStore (Zustand) with ~120+ fields organized into sections: navigation (step, selectedTypeId), content (formData, encodedContent), dot style (dotStyle, dotSizeRatio, dotGapSize, dotCornerRadius, dotArrangement, singleDotPattern), finder style (finderStyle, finderInnerStyle, finderScale), color system (foregroundColor, backgroundColor, 6 gradient types with startColor/endColor/angle), logo (12 fields), frame (15 fields), effects (shadow, glow, emboss, noise), undo/redo (undoStack, redoStack), scannability (scannabilityScore), export (exportDpi, exportScale, exportTransparent, printBleed, printCropMarks), animated GIF state, URL compression, and settingsKey for preview invalidation."),

  h2("4.4 QR Scanner"),
  h3("4.4.1 Overview"),
  body("The Scanner tool provides three scanning methods: camera (live video), single image upload, and bulk image upload. It uses a Worker Pool architecture that spawns Web Workers equal to navigator.hardwareConcurrency for concurrent multi-format barcode decoding. The scanner supports 14 barcode formats beyond QR, including Data Matrix, Aztec, PDF417, and all major 1D formats."),
  h3("4.4.2 Feature Requirements"),
  featureTable(
    ["Feature", "Requirement", "Priority", "Notes"],
    [
      ["Camera scanning", "Live video with real-time detection; front/back camera toggle; torch control; zoom", "P0", "cameraActive, cameraFacing, torchActive, zoomLevel"],
      ["Image upload", "Single image upload (drag-drop or file picker); auto-detect and decode", "P0", "jsQR + ZXing dual-engine"],
      ["Bulk scanning", "Upload multiple images; concurrent processing via Worker Pool; progress tracking", "P0", "BulkScanner + worker-pool.ts"],
      ["Multi-format support", "14 barcode formats: QR, Data Matrix, Aztec, PDF417, Code 128/39/93, EAN-13/8, UPC-A/E, ITF, Codabar", "P0", "ZXing worker handles all 14"],
      ["PII masking", "Auto-detect and mask sensitive fields (SSN, phone, email) in scan results", "P1", "PII masking in scanner-store"],
      ["CSV export", "Export all scan results as CSV with CSV injection prevention", "P1", "CSV export with sanitization"],
      ["Scan history", "Store up to 100 scan results locally; tap to view details", "P2", "history[] in scanner-store"],
      ["Flash effect", "Visual flash overlay on successful scan for user feedback", "P2", "flashActive toggle"],
      ["Worker pool", "Spawn workers = CPU cores; zero-copy ArrayBuffer transfer; preWarm() for instant first scan", "P0", "ScannerWorkerPool with abort support"],
    ]
  ),

  h2("4.5 QR Decoder"),
  h3("4.5.1 Overview"),
  body("The Decoder tool converts scanned QR/barcode content into structured code output. It supports 9 output formats: Raw, JSON, SVG, HTML, Base64, CSS, Markdown, Python, and JavaScript. The decoder performs deep content parsing for vCard, WiFi, URL, and other structured types, extracting individual fields for programmatic use."),
  h3("4.5.2 Feature Requirements"),
  featureTable(
    ["Feature", "Requirement", "Priority", "Notes"],
    [
      ["Image upload", "Upload barcode image; auto-detect format and content type", "P0", "DecoderApp + ScannerEnhanced"],
      ["Deep parsing", "vCard field extraction, WiFi parameter parsing, URL component breakdown", "P0", "DecoderEnhanced with type-specific parsers"],
      ["9 code formats", "Raw, JSON, SVG, HTML, Base64, CSS, Markdown, Python, JavaScript output", "P0", "CodeFormat enum in decoder-store"],
      ["Format switching", "Toggle between output formats instantly; syntax-highlighted preview", "P1", "format field + codeOutput computed"],
      ["Copy to clipboard", "One-click copy for any output format", "P0", "Clipboard API integration"],
      ["Regenerate QR", "Generate new QR from decoded content with customization options", "P1", "qrDataUrl, qrSvgString in decoder-store"],
      ["Auto-save", "Persist decoded content and format preference", "P2", "createAutoSave() for decoder-store"],
    ]
  ),

  h2("4.6 QR Enhancer (Quality Converter)"),
  h3("4.6.1 Overview"),
  body("The Enhancer tool upscales and improves QR code image quality through client-side processing using OffscreenCanvas in a Web Worker. It supports quality presets (S/M/L/XL/2K/4K), enhancement levels (Light/Medium/Heavy), and enhancement types (Sharpen/Contrast/Restore). The tool uses a BlobCache system for in-memory storage of processed high-quality images with TTL-based garbage collection."),
  h3("4.6.2 Feature Requirements"),
  featureTable(
    ["Feature", "Requirement", "Priority", "Notes"],
    [
      ["Image upload", "Upload blurry/low-quality QR image; preview original and enhanced side-by-side", "P0", "QualityConverterApp with compare mode"],
      ["Quality presets", "6 presets: S (360px), M (720px), L (1080px), XL (1440px), 2K (2560px), 4K (3840px)", "P0", "QualityPreset enum in converter-store"],
      ["Enhancement levels", "3 levels: Light (subtle sharpen), Medium (contrast + sharpen), Heavy (B&W force + quiet zone inject)", "P0", "enhancementLevel field"],
      ["Enhancement types", "3 types: Sharpen, Contrast, Restore (full pipeline: B&W + quiet zone + upscale)", "P0", "enhancementType field"],
      ["Live preview", "Preview updates when enhancement level or type changes; cached via BlobCache", "P0", "settingsKey invalidation pattern"],
      ["BlobCache", "In-memory strong-ref cache with 5-min TTL; 60s GC interval; prevents re-processing", "P0", "BlobCache in converter-store"],
      ["Device benchmark", "Auto-detect processing speed; adjust preset recommendations", "P1", "deviceSpeed field"],
      ["Compare mode", "Split-view original vs enhanced; toggle on/off", "P1", "compareMode toggle"],
      ["Batch enhancement", "Process multiple images concurrently with progress tracking", "P2", "isBulkProcessing, bulkProgress"],
      ["History", "Track enhancement operations (up to 20); restore previous settings", "P2", "enhanceHistory[] in converter-store"],
    ]
  ),

  h2("4.7 QR Restyle"),
  h3("4.7.1 Overview"),
  body("The Restyle tool extracts the visual DNA from an existing QR code (foreground color, background color, dot style, finder style, gradient) and applies it to new user-provided content, generating a restyled QR that preserves the original\u2019s aesthetic while containing different data."),
  h3("4.7.2 Feature Requirements"),
  featureTable(
    ["Feature", "Requirement", "Priority", "Notes"],
    [
      ["Image upload + extraction", "Upload existing QR; auto-extract fg/bg colors, dot pattern, finder pattern, gradient", "P0", "extractedFgColor, extractedBgColor, originalStyleMap"],
      ["New data entry", "Enter new QR content via Quick Type (URL, Text, vCard, WiFi, Email, Phone, SMS)", "P0", "quickType selector + custom schema forms"],
      ["Style DNA transfer", "Apply extracted style to new content with one click; editable overrides", "P0", "fgColor, bgColor, dotStyle, cornerStyle from extraction"],
      ["Preview + download", "Generate and preview restyled QR; download in all 7 formats", "P0", "generatedQrDataUrl + qr-generator.ts export"],
      ["Auto-save", "Persist extraction results and new content for session continuity", "P1", "createAutoSave() for restyle-store"],
    ]
  ),

  h2("4.8 QR Password Protect"),
  h3("4.8.1 Overview"),
  body("The Password Protect tool provides AES-256-GCM encryption for QR content, enabling secure QR codes that require a password to decode. It includes single and bulk encryption, a built-in password generator with NIST SP 800-63 strength metering, and a standalone decrypt-only tool."),
  h3("4.8.2 Feature Requirements"),
  featureTable(
    ["Feature", "Requirement", "Priority", "Notes"],
    [
      ["Single encryption", "Enter content > Set password > Encrypt > Download encrypted QR", "P0", "EncryptPanel + qr-crypto.ts AES-256-GCM"],
      ["Decryption", "Upload encrypted QR or paste payload > Enter password > Decrypt > View original content", "P0", "DecryptPanel + isEncryptedPayload check"],
      ["Password generator", "Built-in generator with length (8\u201464), charset selection, NIST strength meter, entropy display, crack time estimate", "P0", "PasswordGenerator + password-utils.ts"],
      ["Bulk encryption", "Encrypt multiple QR codes with same or per-item passwords; progress tracking", "P1", "BulkEncryptPanel + bulkItems[]"],
      ["QR customization", "Customize encrypted QR appearance (colors, size, ECC) before download", "P1", "QRCustomizationPanel"],
      ["Payload format", "QRP:v1:{salt}:{iv}:{ciphertext}:{tag} \u2014 portable, self-describing, future-proof", "P0", "qr-crypto.ts PBKDF2 600K iterations"],
      ["Encrypt history", "Track encryption operations (up to 20); quick restore", "P2", "encryptHistory[] in protect-store"],
      ["Standalone decrypt tool", "Separate tool page for decryption-only use (no encryption UI)", "P1", "DecryptToolApp + useDecryptToolStore"],
      ["Standalone password generator", "Separate tool page for password generation (no encryption UI)", "P2", "PassGenToolApp + usePassGenToolStore"],
    ]
  ),
];

// ── SPECIALTY TOOLS ──
const specialtyTools = [
  h1("5. Specialty Tools"),
  h2("5.1 QR Template Generator"),
  body("A 3-step wizard that generates random, unique QR designs. Step 1: Choose QR type and enter content. Step 2: Randomize visual design (dot style, finder style, colors, gradient, logo, frame) with hash-based uniqueness tracking to prevent duplicate designs. Step 3: Download in all 7 formats. The tool maintains a generated history (up to 50) and design snapshots for reference."),
  featureTable(
    ["Feature", "Requirement", "Priority"],
    [
      ["3-step wizard flow", "Step-based UI with clear navigation", "P0"],
      ["Randomize engine", "Hash-tracked random design generation; unique per click", "P0"],
      ["Design snapshots", "Save randomized design parameters for later restoration", "P1"],
      ["Generated history", "Track up to 50 generated templates; tap to restore", "P2"],
    ]
  ),

  h2("5.2 QR Renamer"),
  body("Upload an existing QR code image, detect its content type and encoded data, edit the content (change URL, update vCard fields, modify WiFi parameters), and regenerate a new QR with the edited content while optionally preserving the original\u2019s visual style."),
  featureTable(
    ["Feature", "Requirement", "Priority"],
    [
      ["Upload + detect", "Upload QR image; auto-detect content type and decode", "P0"],
      ["Content editing", "Edit decoded content with type-specific form fields", "P0"],
      ["Regeneration", "Generate new QR from edited content; download in all formats", "P0"],
      ["Rename history", "Track rename operations (up to 20); quick access", "P2"],
    ]
  ),
];

// ── QR TYPE SYSTEM ──
const qrTypeSystem = [
  h1("6. QR Content Type System"),
  h2("6.1 Architecture"),
  body("QREndlessPro\u2019s type system is the foundation of its universality claim. The system defines 1,469 QR content types across 39 categories, each with a specification that includes: display name, category, icon, form fields (with validation rules), and an encodeData function that converts form values into the QR-encoded string format."),
  h2("6.2 Category Catalog"),
  featureTable(
    ["Category", "Example Types", "Count", "Encoding"],
    [
      ["URL & Links", "Website URL, App Download Link, WhatsApp Link", "25+", "URL encoding with protocol detection"],
      ["Contact & vCard", "vCard v3, vCard v4, MeCard", "15+", "vCard/MeCard structured format"],
      ["WiFi & Network", "WiFi Network, WiFi Hidden, WiFi WPA3", "8+", "WIFI:T:WPA;S:ssid;P:pass;;"],
      ["Email", "Email Address, Email with Subject, Mailto Link", "10+", "mailto: format with parameters"],
      ["Phone & SMS", "Phone Number, SMS, WhatsApp Message", "12+", "tel:/sms: URI formats"],
      ["Social Media", "Facebook, Instagram, Twitter/X, LinkedIn Profile", "20+", "Platform-specific URL patterns"],
      ["Payment & Crypto", "Bitcoin Address, Ethereum Address, PayPal Link, UPI", "15+", "BIP-21/EIP-681 protocol URIs"],
      ["Location & Maps", "Google Maps Pin, Geo Coordinates, Foursquare Venue", "10+", "geo: URI format"],
      ["Event & Calendar", "Calendar Event (iCal), Meeting Invite, Reminder", "8+", "iCal VEVENT format"],
      ["Authentication", "OTP Secret, 2FA Setup, SSH Public Key", "8+", "otpauth:// URI format"],
      ["Document & File", "PDF Link, Google Doc, Dropbox File", "10+", "URL with file type metadata"],
      ["Health & Medical", "Medical ID, Prescription, Emergency Contact", "5+", "Structured medical data format"],
      ["Transport & Travel", "Flight Info, Bus Route, Train Ticket, Parking Location", "8+", "Platform-specific encoding"],
      ["Food & Restaurant", "Restaurant Menu, Recipe, Nutrition Info", "5+", "URL + structured data"],
      ["Education", "Course Link, Quiz, Certificate, Library Card", "8+", "URL + metadata encoding"],
      ["Entertainment", "Spotify Song, YouTube Video, Podcast, Game Link", "10+", "Platform-specific URL patterns"],
      ["Business", "Company Profile, Job Posting, Invoice, Receipt", "8+", "Structured business data"],
      ["Government & Legal", "Tax ID, License, Permit, Certificate Verification", "5+", "Government URL + ID encoding"],
      ["IoT & Smart Home", "Device Setup, Smart Lock, Home Assistant Config", "5+", "JSON config encoding"],
      ["... 20 more categories", "Fitness, Pet, Real Estate, Religion, Sports, Volunteering, Weather, etc.", "1,300+", "Various encodings"],
    ]
  ),
  h2("6.3 Form Field Types"),
  body("Each QR type defines its form using a FormField[] array. Supported field types include: TextField (single-line input), URLField (URL with protocol auto-detection), EmailField (email validation), PhoneField (phone with country code), TextAreaField (multi-line input), SelectField (dropdown with options), ColorField (color picker), NumberField (numeric with min/max), DateField (date picker), ToggleField (boolean switch), GroupField (nested field group), and ArrayField (repeatable row set for bulk-like entry within a single QR)."),
  h2("6.4 Lazy Loading"),
  body("The 1,469 type definitions are NOT included in the initial bundle. They are lazy-loaded via getter functions in qr-types.ts that dynamically import type specifications only when a user selects a specific category or type. This keeps the initial JS payload under 200KB for the Generator tool while providing instant access to any type on demand."),
];

// ── ARCHITECTURE ──
const architecture = [
  h1("7. Architecture & Technical Design"),
  h2("7.1 Single-Page Application (SPA) Pattern"),
  body("QREndlessPro is architecturally a single-page client application. All 8+ tools live in one page shell (src/app/page.tsx), switched via a Zustand mode store. Each tool component is lazy-loaded via next/dynamic() to minimize initial bundle size. The shell provides: top navigation bar with tool tabs, ThemeProvider (dark/light/system via next-themes), ScrollRootProvider for Framer Motion scroll containers, CookieConsent banner, and QRErrorBoundary for graceful failure handling."),
  h2("7.2 Component Architecture"),
  featureTable(
    ["Layer", "Components", "Responsibility"],
    [
      ["Shell", "page.tsx, layout.tsx, ThemeProvider, QRErrorBoundary, CookieConsent", "App shell, navigation, theme, error handling, consent"],
      ["Tool Pages", "PremiumHomePage, QREndlessApp, BulkQREndlessApp, CustomizeQRApp, ScannerApp, DecoderApp, QualityConverterApp, RestyleApp, QRProtectApp", "Tool-specific UI orchestration"],
      ["Sub-Components", "CategoryGrid, TypeList, DynamicForm, QRPreview, DownloadPanel, CustomizeDownloadPanel, BulkDataEntry, BulkDownloadPanel, etc.", "Feature-specific UI within tools"],
      ["UI Primitives", "26 shadcn/ui components (Button, Card, Dialog, Tabs, etc.)", "Consistent base UI elements"],
      ["Shared", "12 shared components (LegalPageDialog, AdSenseFooter, etc.)", "Cross-tool shared UI"],
    ]
  ),
  h2("7.3 State Management (Zustand Stores)"),
  body("Each tool operates through an independent Zustand store, ensuring complete state isolation between tools. This architecture prevents cross-tool state pollution, enables per-tool auto-save without interference, and allows lazy loading of state logic alongside component lazy loading."),
  featureTable(
    ["Store", "Tool", "Key State Fields", "Auto-Save"],
    [
      ["useQRStore", "Generator", "step, selectedTypeId, formData, qrDataUrl, downloadFormat, logoDataUrl", "Yes"],
      ["useBulkStore", "Bulk Generator", "rows[], selectedTypeId, isBulkProcessing, bulkProgress, deviceSpeed", "Yes"],
      ["useCustomizeStore", "Customize", "~120 fields: dotStyle, finderStyle, gradient, logo, frame, effects, undo/redo", "Yes"],
      ["useScannerStore", "Scanner", "method, cameraActive, liveDetections[], history[], bulkJobs[]", "Yes"],
      ["useDecoderStore", "Decoder", "content, detectedType, format, codeOutput, decodeCount", "Yes"],
      ["useConverterStore", "Enhancer", "items[], enhancementLevel, enhancementType, BlobCache, compareMode", "Yes"],
      ["useRestyleStore", "Restyle", "originalImageUrl, extractedFgColor, extractedBgColor, quickType, customFormData", "Yes"],
      ["useTemplateStore", "Template", "step, encodedContent, generatedHistory[], designSnapshots[]", "Yes"],
      ["useRenamerStore", "Renamer", "importedContent, editedContent, qrDataUrl, renameCount", "Yes"],
      ["useProtectStore", "Password Protect", "activeTab, plaintext, encryptedPayload, bulkItems[], generatedPassword", "Yes"],
      ["useModeStore", "Global", "mode (home|single|bulk|customize|scanner|decoder|converter)", "No"],
      ["useI18nStore", "i18n", "locale (en|es|fr|de|hi|zh|ja|pt)", "Yes (localStorage)"],
    ]
  ),
  h2("7.4 Web Workers"),
  featureTable(
    ["Worker", "Purpose", "Technology", "Key Feature"],
    [
      ["zxing-worker.ts", "Multi-format barcode decoding (14 formats)", "ZXing library + MessageChannel", "Zero-copy ArrayBuffer transfer, abort support"],
      ["decode-worker.ts", "Fast QR-only decoding", "jsQR library", "Lightweight, single-format optimized"],
      ["enhance-worker.ts", "QR image enhancement processing", "OffscreenCanvas + pixel ops", "B&W forcing, quiet zone injection, upscale"],
      ["ScannerWorkerPool", "Concurrent scan management", "Worker pool = CPU cores", "preWarm(), queue overflow protection, abort"],
    ]
  ),
  h2("7.5 Custom QR Renderer"),
  body("The qr-custom-renderer.ts module is a ~10,000-line premium canvas rendering engine that produces all Customize tool output. It supports: 42 dot styles (with corner radius, gap size, arrangement, single-dot pattern overrides), 46 finder outer styles, 20 finder inner styles, 25 SVG frame templates with curved text paths, background patterns (solid, gradient, image, pattern fill), 6 gradient types (linear, radial, conic with angle control), logo rendering with shapes/borders/shadows, text logo with 35 on-demand Google Fonts, 4 effects (shadow, glow, emboss, noise), and a print export pipeline with DPI scaling, bleed marks, crop marks, and safe area indicators."),
  h2("7.6 Auto-Save System"),
  body("Every tool store integrates with the auto-save system (auto-save.ts) using the createAutoSave() pattern: subscribe to store changes, debounce by 500ms, serialize state (excluding transient fields like qrGenerating), write to localStorage with envelope format {v:1, ts, state}. On tool entry, restoreAutoSave() checks for saved drafts and prompts the user. peekAutoSave() allows previewing draft content without restoring. armAutoSave() and clearAutoSave() provide lifecycle control. Maximum storage: 4MB per tool. Draft expiry: 7 days."),
];

// ── API ROUTES ──
const apiRoutes = [
  h1("8. API Routes & Backend Services"),
  h2("8.1 API Endpoints"),
  featureTable(
    ["Endpoint", "Runtime", "Method", "Purpose", "Validation"],
    [
      ["/api", "Edge", "GET", "API index \u2014 list all endpoints", "None"],
      ["/api/scan", "Edge", "POST", "QR/barcode scanning (WASM resize + jsQR decode)", "Zod: image base64 or form-data, 10MB limit"],
      ["/api/contact", "Node.js", "POST", "Contact form submissions", "Zod: name>=2, email valid, message>=10"],
      ["/api/qr/share", "Node.js", "POST", "Create share link (LZ-String compressed state)", "Zod: state string, nanoid(21) ID"],
      ["/api/qr/share/[id]", "Node.js", "GET", "Fetch share link; lazy cleanup of expired", "nanoid format validation"],
    ]
  ),
  h2("8.2 Database Schema (Prisma)"),
  featureTable(
    ["Model", "Fields", "Purpose", "Indexes"],
    [
      ["ContactSubmission", "id (CUID), name, email, message, createdAt", "Store contact form messages", "createdAt"],
      ["QrShareLink", "id (nanoid 21), state (LZ-String JSON), createdAt, expiresAt (30-day TTL)", "Store shareable design links", "createdAt, expiresAt"],
    ]
  ),
  body("Database runtime: SQLite (local development) with Cloudflare D1 (production) via PrismaD1 adapter. The db.ts module provides edge-compatible Prisma client initialization with lazy singleton pattern."),
  h2("8.3 Middleware Security"),
  body("The middleware.ts module implements multi-layer security: rate limiting (scan: 15/min, contact: 3/min, share: 10/min per IP via sliding window), CORS enforcement (hostname match check), CSRF protection (POST requests require same-origin origin header), nonce-based CSP (crypto.randomUUID per request for script/style nonce), and security headers (X-Frame-Options SAMEORIGIN, HSTS 1-year preload, CORP/COEP/COOP, Permissions-Policy)."),
];

// ── SECURITY ──
const security = [
  h1("9. Security & Privacy"),
  h2("9.1 Client-Side Processing Principle"),
  body("QREndlessPro\u2019s foundational security principle is zero server-side data processing. All QR generation, scanning, customization, encryption, and enhancement happens entirely in the user\u2019s browser. No QR content, no uploaded images, no encryption passwords, and no user data ever transmits to the server. The only server interactions are: (1) Edge scan API for WASM-compatible image resize, (2) contact form storage, and (3) share link creation with compressed design state (not QR content)."),
  h2("9.2 Encryption System"),
  featureTable(
    ["Feature", "Specification", "Implementation"],
    [
      ["Algorithm", "AES-256-GCM", "Web Crypto API (SubtleCrypto)"],
      ["Key derivation", "PBKDF2 with 600,000 iterations", "qr-crypto.ts deriveKey()"],
      ["Salt", "Crypto-random 16 bytes per encryption", "crypto.getRandomValues()"],
      ["IV", "Crypto-random 12 bytes per encryption", "crypto.getRandomValues()"],
      ["Tag length", "128 bits (GCM standard)", "AES-GCM params"],
      ["Payload format", "QRP:v1:{base64salt}:{base64iv}:{base64ciphertext}:{base64tag}", "Self-describing, future-proof"],
      ["Password validation", "NIST SP 800-63B strength metering; entropy calculation; crack time estimation", "password-utils.ts"],
      ["Password presets", "5 presets: Quick (8 chars), Standard (12), Strong (16), Ultra (24), Paranoid (32)", "PassGenToolStore"],
    ]
  ),
  h2("9.3 Input Sanitization"),
  featureTable(
    ["Threat", "Protection", "Implementation"],
    [
      ["SVG injection", "SVG sanitization (remove scripts, events, external refs)", "secure-utils.ts sanitizeSvg()"],
      ["HTML injection", "HTML sanitization via DOMPurify", "secure-utils.ts sanitizeHtmlSync()"],
      ["CSV injection", "Formula character stripping (=, +, -, @, tab) in CSV export", "Scanner CSV export"],
      ["XSS in share links", "LZ-String decompression with content validation", "API /qr/share/[id] validation"],
      ["ID injection", "nanoid format validation (21 chars, specific charset)", "Zod schema on share/[id]"],
      ["Rate abuse", "Per-IP sliding window rate limiting per route", "middleware.ts rate limiter"],
      ["CSRF", "Same-origin origin header check on POST requests", "middleware.ts CSRF guard"],
      ["CSP", "Nonce-based Content Security Policy per request", "middleware.ts nonce CSP"],
    ]
  ),
  h2("9.4 PII Protection"),
  body("The Scanner tool implements PII masking for sensitive fields detected in scan results: Social Security Numbers (SSN pattern detection), phone numbers (international format masking), email addresses (partial masking), and financial data (card number pattern detection). Masked fields display in scan results with a toggle to reveal original values. CSV exports apply sanitization to prevent formula injection."),
];

// ── INTERNATIONALIZATION ──
const i18n = [
  h1("10. Internationalization (i18n)"),
  h2("10.1 Supported Languages"),
  featureTable(
    ["Language", "Code", "Status", "Key Coverage"],
    [
      ["English", "en", "Complete (source)", "40+ keys, all tool labels, error messages"],
      ["Spanish", "es", "Complete", "Full translation coverage"],
      ["French", "fr", "Complete", "Full translation coverage"],
      ["German", "de", "Complete", "Full translation coverage"],
      ["Hindi", "hi", "Complete", "Full translation coverage"],
      ["Chinese", "zh", "Complete", "Full translation coverage"],
      ["Japanese", "ja", "Complete", "Full translation coverage"],
      ["Portuguese", "pt", "Complete", "Full translation coverage"],
    ]
  ),
  h2("10.2 Architecture"),
  body("The i18n system uses Zustand (useI18nStore) for locale state with auto-save to localStorage. The useT() hook returns [t, locale] where t(key) performs dictionary lookup with English fallback. Dictionary keys cover: tool names, navigation labels, form field labels, error messages, success messages, button text, category names, type names, and legal page content. RTL languages are not yet supported (future roadmap item)."),
];

// ── PWA ──
const pwa = [
  h1("11. Progressive Web App (PWA)"),
  h2("11.1 Offline Architecture"),
  body("QREndlessPro is a full PWA with offline capability. The service worker (public/sw.js) uses Workbox runtime caching strategies: CacheFirst (1-year TTL) for static chunks, images, and fonts; NetworkFirst for API calls with offline fallback. The manifest.json defines app name, icons (192px + 512px), theme color, and display mode (standalone). An offline.html fallback page provides basic functionality information when the network is unavailable."),
  h2("11.2 Caching Strategy"),
  featureTable(
    ["Resource Type", "Strategy", "TTL", "Max Entries"],
    [
      ["Static JS/CSS chunks", "CacheFirst", "1 year", "Unlimited"],
      ["Images (QR output, icons)", "CacheFirst", "1 year", "Unlimited"],
      ["Fonts (Google Fonts)", "CacheFirst", "1 year", "Unlimited"],
      ["API calls (/api/scan, /api/contact)", "NetworkFirst", "No cache", "N/A"],
      ["Share link fetches", "NetworkFirst", "No cache", "N/A"],
      ["Offline fallback", "Precache", "Permanent", "1 (offline.html)"],
    ]
  ),
];

// ── PERFORMANCE ──
const performance = [
  h1("12. Performance Budgets & Optimization"),
  h2("12.1 Bundle Size Strategy"),
  body("QREndlessPro uses aggressive lazy loading to keep the initial bundle small. Each tool component is loaded via next/dynamic() only when the user navigates to that tool. The QR type system (1,469 definitions) uses getter-based lazy imports that load type specs only on selection. Google Fonts (35 families) load on-demand via lazy-fonts.ts. The Customize renderer (~10K lines) loads only when the Customize tool is activated."),
  featureTable(
    ["Metric", "Budget", "Strategy"],
    [
      ["Initial JS bundle (home page)", "< 150KB compressed", "Lazy-load all tools, home page only loads PremiumHomePage"],
      ["Tool activation (first tool)", "< 300KB additional", "next/dynamic() per tool + per-store"],
      ["Customize tool activation", "< 500KB additional", "Renderer + font loader + frame templates on demand"],
      ["Type system activation", "< 50KB per category", "Getter-based lazy import per category"],
      ["Total full-app bundle", "< 2MB compressed", "All tools combined, but never loaded at once"],
      ["Web Worker scripts", "< 100KB each", "Separate chunk, loaded on scan/enhance activation"],
    ]
  ),
  h2("12.2 Runtime Performance"),
  featureTable(
    ["Operation", "Target", "Optimization Technique"],
    [
      ["Single QR generation", "< 500ms", "qrcode library + memoized preview"],
      ["Bulk 5K QR generation", "< 60s total", "Chunked async + yield-to-main-thread + BlobCache"],
      ["Customize preview refresh", "< 300ms", "Canvas memoization + settingsKey invalidation"],
      ["Scanner decode (per image)", "< 200ms", "Worker pool + zero-copy ArrayBuffer transfer"],
      ["Enhancer upscale (2K)", "< 3s", "OffscreenCanvas + BlobCache TTL"],
      ["5K-row virtualized grid", "< 16ms scroll frame", "@tanstack/react-virtual row virtualization"],
    ]
  ),
];

// ── SEO ──
const seo = [
  h1("13. SEO & Landing Pages"),
  h2("13.1 Landing Page Architecture"),
  body("Each core tool has a dedicated SEO landing page that serves as the Google-indexable entry point. Landing pages are server-rendered Next.js pages at paths like /qr-generator, /bulk-qr, /qr-customize, /qr-scanner, /qr-decoder, /qr-enhancer, /qr-restyle, /qr-template-generator, and /qr-encrypt. Each landing page provides: tool description, feature highlights, use-case examples, schema.org structured data, Open Graph meta tags, and a call-to-action button that redirects to the in-app tool via the mode store."),
  h2("13.2 Blog System"),
  body("The blog system (src/lib/blog-data.ts) provides 9+ static articles covering QR code best practices, security guides, use-case tutorials, and tool-specific walkthroughs. Blog pages at /blog and /blog/[slug] are server-rendered for SEO with full HTML content, meta descriptions, and Open Graph tags."),
  h2("13.3 Legal Pages"),
  body("Dedicated legal pages exist at /privacy, /disclaimer, /dmca, /terms, /cookies, /about, and /contact. The contact page includes a form backed by the /api/contact endpoint with Zod validation and Prisma storage."),
];

// ── DEPLOYMENT ──
const deployment = [
  h1("14. Deployment & Infrastructure"),
  h2("14.1 Deployment Platform"),
  featureTable(
    ["Environment", "Platform", "Database", "Runtime"],
    [
      ["Local development", "Node.js + bun", "SQLite (Prisma)", "Next.js dev server"],
      ["Production", "Cloudflare Pages", "Cloudflare D1 (PrismaD1 adapter)", "Edge + Node.js hybrid"],
    ]
  ),
  h2("14.2 Configuration Files"),
  featureTable(
    ["Config", "Key Settings"],
    [
      ["next.config.ts", "reactStrictMode, PWA (Workbox), security headers (HSTS, CSP, CORP/COEP/COOP), image formats (AVIF+WebP)"],
      ["tailwind.config.ts", "Dark mode class, CSS variable colors (oklch), shadcn/ui theme tokens, animate plugin"],
      ["middleware.ts", "Rate limiting (scan 15/min, contact 3/min, share 10/min), CORS, CSRF, nonce CSP"],
      ["Caddyfile", "Reverse proxy config for local development gateway"],
      ["wrangler.toml", "Cloudflare Workers deployment config"],
      ["prisma/schema.prisma", "SQLite datasource, ContactSubmission + QrShareLink models"],
    ]
  ),
  h2("14.3 Cloudflare Integration"),
  body("Production deployment targets Cloudflare Pages with D1 database. The Edge runtime handles scan API (WASM-compatible @cf-wasm/photon), while Node.js runtime handles contact and share APIs (Prisma required). The db.ts module provides dual-mode initialization: Node.js singleton for local, PrismaD1 adapter for Cloudflare. Cloudflare Workers (api-shield-worker.js, nextjs-api-headers.js) provide CDN-level API protection."),
];

// ── FUTURE ROADMAP ──
const roadmap = [
  h1("15. Future Roadmap"),
  h2("15.1 Near-Term (Q2 2026)"),
  bullet("RTL language support (Arabic, Hebrew, Urdu) for full i18n coverage"),
  bullet("QR analytics dashboard \u2014 scan count tracking via privacy-preserving pixel beacons"),
  bullet("Team collaboration \u2014 shared design libraries with role-based access control"),
  bullet("API endpoint for programmatic QR generation (REST API with authentication)"),
  bullet("Progressive enhancement for low-end devices \u2014 reduced customization options on slow hardware"),
  h2("15.2 Mid-Term (Q3\u2014Q4 2026)"),
  bullet("AI-powered design suggestions \u2014 recommend dot style, colors, and frame based on content type"),
  bullet("Dynamic QR codes \u2014 server-redirect QR that updates destination without regenerating image"),
  bullet("QR code validation service \u2014 automated testing that scans generated QR and confirms scannability"),
  bullet("WordPress plugin \u2014 embed QREndlessPro customization in WordPress sites"),
  bullet("Figma plugin \u2014 import/export QR designs directly in Figma workflows"),
  h2("15.3 Long-Term (2027)"),
  bullet("Mobile native app (React Native) with camera integration for real-time overlay scanning"),
  bullet("Enterprise API with SLA guarantees, webhook notifications, and batch processing queues"),
  bullet("QR code marketplace \u2014 sell premium frame templates and design packs"),
  bullet("Blockchain-verified QR \u2014 tamper-proof QR with on-chain content verification"),
  bullet("AR QR codes \u2014 QR that triggers augmented reality experiences when scanned"),
];

// ══════════════════════════════════════════════════════════
// DOCUMENT ASSEMBLY
// ══════════════════════════════════════════════════════════

const doc = new Document({
  styles: {
    default: {
      document: {
        run: {
          font: { ascii: "Times New Roman", eastAsia: "Microsoft YaHei" },
          size: 24,
          color: "000000",
        },
        paragraph: {
          spacing: { line: 312 },
        },
      },
      heading1: {
        run: {
          font: { ascii: "Times New Roman", eastAsia: "SimHei" },
          size: 32,
          bold: true,
          color: "000000",
        },
        paragraph: { spacing: { before: 360, after: 160, line: 312 } },
      },
      heading2: {
        run: {
          font: { ascii: "Times New Roman", eastAsia: "SimHei" },
          size: 28,
          bold: true,
          color: "000000",
        },
        paragraph: { spacing: { before: 240, after: 120, line: 312 } },
      },
      heading3: {
        run: {
          font: { ascii: "Times New Roman", eastAsia: "SimHei" },
          size: 24,
          bold: true,
          color: "000000",
        },
        paragraph: { spacing: { before: 200, after: 100, line: 312 } },
      },
    },
  },
  numbering: { config: numberingConfig },
  sections: [
    // ── Section 1: Cover (margin 0, R4) ──
    {
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 0, bottom: 0, left: 0, right: 0 },
        },
      },
      children: buildCoverR4(coverConfig),
    },
    // ── Section 2: Front matter (TOC) ──
    {
      properties: {
        type: SectionType.NEXT_PAGE,
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, bottom: 1440, left: 1701, right: 1417 },
          pageNumbers: { start: 1, formatType: NumberFormat.UPPER_ROMAN },
        },
      },
      headers: {
        default: new Header({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: "QREndlessPro \u2014 Product Requirements Document", size: 18, color: "808080", font: { ascii: "Times New Roman" } })],
          })],
        }),
      },
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, color: "808080" })],
          })],
        }),
      },
      children: [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 400, after: 200 },
          children: [new TextRun({ text: "Table of Contents", bold: true, size: 32, font: { ascii: "Times New Roman", eastAsia: "SimHei" } })],
        }),
        new TableOfContents("Table of Contents", {
          hyperlink: true,
          headingStyleRange: "1-3",
        }),
        new Paragraph({
          spacing: { before: 100 },
          children: [
            new TextRun({ text: "Note: Right-click the Table of Contents and select \u201cUpdate Field\u201d to refresh page numbers after opening this document.", italics: true, size: 20, color: "808080" }),
            new PageBreak(),
          ],
        }),
      ],
    },
    // ── Section 3: Body (Arabic page numbers, start from 1) ──
    {
      properties: {
        type: SectionType.NEXT_PAGE,
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, bottom: 1440, left: 1701, right: 1417 },
          pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL },
        },
      },
      headers: {
        default: new Header({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: "QREndlessPro \u2014 Product Requirements Document", size: 18, color: "808080", font: { ascii: "Times New Roman" } })],
          })],
        }),
      },
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, color: "808080" })],
          })],
        }),
      },
      children: [
        ...executiveSummary,
        ...productVision,
        ...userPersonas,
        ...coreTools,
        ...specialtyTools,
        ...qrTypeSystem,
        ...architecture,
        ...apiRoutes,
        ...security,
        ...i18n,
        ...pwa,
        ...performance,
        ...seo,
        ...deployment,
        ...roadmap,
      ],
    },
  ],
});

// ── Generate ──
const OUTPUT = "/home/z/my-project/QREndlessPro-PRD.docx";
Packer.toBuffer(doc).then(buf => {
  fs.writeFileSync(OUTPUT, buf);
  console.log("PRD generated:", OUTPUT);
});
