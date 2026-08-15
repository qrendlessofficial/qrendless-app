/**
 * QREndlessPro — Centralized GA4 Event Tracking
 * ─────────────────────────────────────────────────────────────────────────────
 * All user-facing conversion events flow through this module.
 * Each event has a typed helper function for consistency and to prevent typos.
 *
 * GA4 → Admin → Data display → Events → "Mark as key event" for:
 *   qr_generate, qr_download, contact_submit
 *
 * Events are sent via gtag('event', ...) when GA4 is loaded.
 * If GA4 is not loaded (no consent or no ID), calls are no-ops.
 */

// ─── gtag helper (no-op when GA4 not loaded) ─────────────────────────────────

function emit(eventName: string, params?: Record<string, unknown>): void {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const gtag = (window as any).gtag;
    if (typeof gtag === 'function') {
      gtag('event', eventName, params);
    }
  } catch {
    // GA4 not loaded — silently skip (non-critical)
  }
}

// ─── QR Generation ───────────────────────────────────────────────────────────

/** Track when a QR code is successfully generated */
export function trackQRGenerate(params: {
  /** Tool mode: single, bulk, customize, scanner, decoder, converter */
  tool?: string;
  /** QR type name e.g. "WhatsApp", "Website URL" */
  qrType?: string;
  /** Category name e.g. "Communication" */
  category?: string;
  /** Time in ms to generate the QR */
  generationTimeMs?: number;
}): void {
  emit('qr_generate', {
    event_category: 'QR',
    event_label: params.qrType || params.tool,
    tool: params.tool,
    qr_type: params.qrType,
    category: params.category,
    generation_time_ms: params.generationTimeMs,
  });
}

// ─── QR Download ─────────────────────────────────────────────────────────────

/** Track when a QR code is downloaded */
export function trackQRDownload(params: {
  /** Download format: png, jpg, webp, svg, pdf, eps, zip, gif */
  format: string;
  /** Tool mode: single, bulk, customize, converter, decoder */
  tool?: string;
  /** QR type name */
  qrType?: string;
}): void {
  emit('qr_download', {
    event_category: 'QR',
    event_label: params.format,
    format: params.format,
    tool: params.tool,
    qr_type: params.qrType,
  });
}

// ─── QR Copy ─────────────────────────────────────────────────────────────────

/** Track when QR content is copied to clipboard */
export function trackQRCopy(params: {
  /** Copy mode: image, raw, text, svg, base64, embed, link */
  mode: string;
  /** Tool mode */
  tool?: string;
}): void {
  emit('qr_copy', {
    event_category: 'QR',
    event_label: params.mode,
    copy_mode: params.mode,
    tool: params.tool,
  });
}

// ─── QR Share ────────────────────────────────────────────────────────────────

/** Track when QR code is shared via Web Share API or WhatsApp */
export function trackQRShare(params: {
  /** Share method: native, whatsapp, link */
  method: string;
  /** Tool mode */
  tool?: string;
}): void {
  emit('qr_share', {
    event_category: 'QR',
    event_label: params.method,
    share_method: params.method,
    tool: params.tool,
  });
}

// ─── QR Print ────────────────────────────────────────────────────────────────

/** Track when a QR code is printed */
export function trackQRPrint(params: {
  tool?: string;
}): void {
  emit('qr_print', {
    event_category: 'QR',
    event_label: 'print',
    tool: params.tool,
  });
}

// ─── QR Scan / Decode ────────────────────────────────────────────────────────

/** Track when a QR code is scanned or decoded */
export function trackQRScan(params: {
  /** Scan method: camera, upload, bulk */
  method: string;
  /** Tool: scanner, decoder */
  tool?: string;
}): void {
  emit('qr_scan', {
    event_category: 'QR',
    event_label: params.method,
    scan_method: params.method,
    tool: params.tool,
  });
}

// ─── Contact Form ────────────────────────────────────────────────────────────

/** Track when the contact form is submitted */
export function trackContactSubmit(): void {
  emit('contact_submit', {
    event_category: 'Engagement',
    event_label: 'contact_form',
  });
}

// ─── Design Save / Load ──────────────────────────────────────────────────────

/** Track when a custom design is saved */
export function trackDesignSave(): void {
  emit('design_save', {
    event_category: 'Customize',
    event_label: 'save',
  });
}

/** Track when a custom design is loaded */
export function trackDesignLoad(): void {
  emit('design_load', {
    event_category: 'Customize',
    event_label: 'load',
  });
}

// ─── Data Export ──────────────────────────────────────────────────────────────

/** Track when scan results are exported */
export function trackExport(params: {
  /** Export format: csv, json */
  format: string;
}): void {
  emit('qr_export', {
    event_category: 'QR',
    event_label: params.format,
    export_format: params.format,
  });
}
