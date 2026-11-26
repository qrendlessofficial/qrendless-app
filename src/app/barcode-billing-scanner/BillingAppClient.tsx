'use client';

/*
 * Barcode Billing Scanner — full browser-based conversion of the Flutter billing app
 * (github.com/Dinesh-Sowndar/flutter_billing_app), screen-for-screen, feature-for-feature.
 *
 * Screen map (Flutter go_router → internal view state):
 *   /              → 'home'        : barcode scanner (top 40%) + Scanned Items cart + Review Order
 *   /checkout      → 'checkout'    : items table + UPI Scan-to-Pay QR + Print Receipt
 *   /scanner       → scanner modal : returns a scanned barcode to the caller
 *   /products      → 'products'    : product management list + search + FAB
 *   /products/add  → 'addProduct'  : add product form (barcode/name/price)
 *   /products/edit → 'editProduct' : edit product form (barcode immutable block)
 *   /shop          → 'shop'        : shop details form (printed on receipts)
 *   /settings      → 'settings'    : profile + Management + Hardware sections
 *
 * Stack mapping (Flutter → browser):
 *   Hive boxes            → localStorage (offline-first, 100% on-device)
 *   mobile_scanner        → ZXing BrowserMultiFormatReader (camera)
 *   print_bluetooth_thermal → 80mm thermal-style receipt via the system print dialog
 *   audioplayers scan.mp3 → Web Audio scan beep
 *   vibration             → navigator.vibrate
 *   pretty_qr_code        → `qrcode` package (UPI string identical)
 *   flutter_bloc          → React state (same events/states: scan/add/remove/qty/clear/print)
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import {
  Settings as SettingsIcon,
  Flashlight,
  FlashlightOff,
  Video,
  VideoOff,
  CreditCard,
  ShoppingBasket,
  Minus,
  Plus,
  ScanLine,
  Search,
  SquarePen,
  Trash2,
  ChevronLeft,
  ChevronRight,
  CirclePlus,
  Save,
  Store,
  Printer,
  RefreshCw,
  QrCode,
  Loader2,
  ShoppingCart,
} from 'lucide-react';
import QRCode from 'qrcode';

/* ─────────────────────────── Domain entities (equatable → TS) ─────────────────────────── */

interface Product {
  id: string;
  name: string;
  barcode: string;
  price: number;
  stock: number;
}

interface Shop {
  name: string;
  addressLine1: string;
  addressLine2: string;
  phoneNumber: string;
  upiId: string;
  footerText: string;
}

interface CartItem {
  product: Product;
  quantity: number;
}

/** CartItem.total getter (Flutter: `double get total => product.price * quantity;`) */
function cartTotal(item: CartItem): number {
  return item.product.price * item.quantity;
}

const emptyShop: Shop = {
  name: '',
  addressLine1: '',
  addressLine2: '',
  phoneNumber: '',
  upiId: '',
  footerText: '',
};

/**
 * Default shop returned when no shop record is saved — mirrors
 * shop_repository_impl.dart in the Flutter repo (default Shop() const).
 */
const defaultShop: Shop = {
  name: 'Dinesh Shop',
  addressLine1: 'Samrajpet, Mecheri',
  addressLine2: 'Salem - 636453',
  phoneNumber: '+917010674588',
  upiId: 'dineshsowndar@oksbi',
  footerText: 'Thank you, Visit again!!!',
};

/* ─────────────────────────── Hive → localStorage (offline-first) ─────────────────────────── */

const LS_PRODUCTS = 'billing_products';
const LS_SHOP = 'billing_shop';
const LS_SETTINGS = 'billing_settings';

/* ── Storage sanitizers (defense against corrupt or poisoned localStorage) ──
 * React escapes rendered strings so XSS is not possible, but malformed values
 * could still crash render (e.g. price.toFixed on a string). Everything read
 * back is re-validated and clamped before it reaches app state. */

const PRODUCT_NAME_MAX = 120;
const BARCODE_MAX = 64;
const FIELD_MAX = { name: 80, addr: 120, phone: 24, upi: 100, footer: 60 };
const PRICE_MAX = 10_000_000;

function strClamp(v: unknown, max: number): string {
  return typeof v === 'string' ? v.slice(0, max) : '';
}

function numClamp(v: unknown, max: number, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0
    ? Math.min(v, max)
    : fallback;
}

function sanitizeProducts(raw: unknown): Product[] {
  if (!Array.isArray(raw)) return [];
  const seenBarcodes = new Set<string>();
  const out: Product[] = [];
  for (const item of raw.slice(0, 5000)) {
    if (!item || typeof item !== 'object') continue;
    const p = item as Record<string, unknown>;
    const name = strClamp(p.name, PRODUCT_NAME_MAX);
    const barcode = strClamp(p.barcode, BARCODE_MAX);
    if (!name && !barcode) continue;
    if (barcode && seenBarcodes.has(barcode)) continue; // duplicate-barcode guard
    if (barcode) seenBarcodes.add(barcode);
    out.push({
      id: strClamp(p.id, 64) || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      name,
      barcode,
      price: numClamp(p.price, PRICE_MAX),
      stock: Math.trunc(numClamp(p.stock, 10_000_000)),
    });
  }
  return out;
}

function sanitizeShop(raw: unknown): Shop {
  if (!raw || typeof raw !== 'object') return defaultShop;
  const s = raw as Record<string, unknown>;
  return {
    name: strClamp(s.name, FIELD_MAX.name),
    addressLine1: strClamp(s.addressLine1, FIELD_MAX.addr),
    addressLine2: strClamp(s.addressLine2, FIELD_MAX.addr),
    phoneNumber: strClamp(s.phoneNumber, FIELD_MAX.phone),
    upiId: strClamp(s.upiId, FIELD_MAX.upi),
    footerText: strClamp(s.footerText, FIELD_MAX.footer),
  };
}

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** F2.6 — warning shown at call sites when a localStorage write fails. */
const STORAGE_WARN_MSG = 'Storage full or blocked — data will not persist after reload.';

function saveJSON(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    /* storage full/blocked — app keeps working in-memory like Hive would */
    return false;
  }
}

/* ─────────────────────────── AppTheme (exact Flutter palette) ─────────────────────────── */

const COLORS = {
  primary: '#6C63FF',
  secondary: '#03DAC6',
  bg: '#F2F2F7',
  error: '#B00020',
  green: '#4CAF50',
  greenAccent: '#00E676',
  label: '#4C669A',
  grey300: '#D4D4D4', // input enabled border (Flutter Colors.grey[300])
  grey400: '#BDBDBD',
  grey500: '#9E9E9E',
  grey600: '#757575',
  headerGrey: '#9E9E9E',
};

const DASHES = '--------------------------------';

/** Dart `double.toString()` equivalent (10 → "10.0", 10.5 → "10.5") for receipt text. */
function dartStr(n: number): string {
  return Number.isInteger(n) ? `${n}.0` : String(n);
}

/** Flutter DateFormat('dd-MM-yyyy hh:mm a') */
function receiptDate(d: Date): string {
  const pad = (v: number) => String(v).padStart(2, '0');
  let h = d.getHours();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()} ${pad(h)}:${pad(d.getMinutes())} ${ampm}`;
}

/* ─────────────────────────── AppValidators (same messages) ─────────────────────────── */

function vRequired(value: string, message: string): string | null {
  if (!value.trim()) return message;
  return null;
}

function vPrice(value: string): string | null {
  if (!value.trim()) return 'Please enter a price';
  const n = Number(value);
  if (Number.isNaN(n)) return 'Please enter a valid number';
  if (n < 0) return 'Price cannot be negative';
  return null;
}

/* ─────────────────────────── Receipt builder (ESC/POS byte stream → same text lines) ─────────────────────────── */

interface ReceiptLine {
  text: string;
  align: 'center' | 'left' | 'right';
  bold?: boolean;
  large?: boolean;
  pre?: boolean;
}

function buildReceiptLines(
  shopName: string,
  address1: string,
  address2: string,
  phone: string,
  items: CartItem[],
  total: number,
  footer: string
): ReceiptLine[] {
  const lines: ReceiptLine[] = [];

  // Shop header — alignCenter + boldOn + textLarge
  lines.push({ text: shopName, align: 'center', bold: true, large: true });

  // Address & phone — textNormal + boldOff, center
  if (address1) lines.push({ text: address1, align: 'center' });
  if (address2) lines.push({ text: address2, align: 'center' });
  lines.push({ text: phone, align: 'center' });

  // Date and time
  lines.push({ text: receiptDate(new Date()), align: 'center' });

  lines.push({ text: DASHES, align: 'center' });

  // Header — alignLeft: 'Item            Price   Total'
  lines.push({ text: 'Item            Price   Total', align: 'left', pre: true });
  lines.push({ text: DASHES, align: 'center' });

  // Items — `${qty}x $name` truncated at 16, padRight(16) + price padRight(8) + total
  for (const item of items) {
    let prefix = `${item.quantity}x ${item.product.name}`;
    if (prefix.length > 16) prefix = prefix.slice(0, 16);
    const line =
      prefix.padEnd(16) + dartStr(item.product.price).padEnd(8) + dartStr(cartTotal(item));
    lines.push({ text: line, align: 'left', pre: true });
  }

  lines.push({ text: DASHES, align: 'center' });

  // Total — alignRight + boldOn
  lines.push({ text: `TOTAL: ${dartStr(total)}`, align: 'right', bold: true });

  // Footer — alignCenter
  lines.push({ text: footer, align: 'center' });

  return lines;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildReceiptHTML(lines: ReceiptLine[]): string {
  const body = lines
    .map((l) => {
      const cls = [
        l.align === 'center' ? 'c' : l.align === 'right' ? 'r' : 'l',
        l.bold ? 'b' : '',
        l.large ? 'shop' : '',
      ]
        .filter(Boolean)
        .join(' ');
      return `<div class="${cls}">${escapeHtml(l.text)}</div>`;
    })
    .join('\n');

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@page { size: 80mm auto; margin: 4mm; }
html, body { margin: 0; padding: 0; background: #fff; }
.rcpt { width: 72mm; margin: 0 auto; font-family: 'Courier New', ui-monospace, monospace; font-size: 12.5px; line-height: 1.45; color: #000; }
.rcpt div { word-break: break-word; }
.rcpt .c { text-align: center; white-space: pre-wrap; }
.rcpt .l { text-align: left; white-space: pre; font-size: 12px; }
.rcpt .r { text-align: right; font-weight: 700; }
.rcpt .b { font-weight: 700; }
.rcpt .shop { text-align: center; font-weight: 700; font-size: 19px; letter-spacing: 0.5px; line-height: 1.3; text-transform: uppercase; }
</style></head><body><div class="rcpt">${body}</div></body></html>`;
}

/** Thermal print via the browser print dialog (print_bluetooth_thermal equivalent). */
function printReceiptHTML(html: string, onDone: () => void) {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.srcdoc = html;

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    window.removeEventListener('afterprint', finish);
    setTimeout(() => iframe.remove(), 300);
    onDone();
  };
  window.addEventListener('afterprint', finish);
  // Safety net if the browser doesn't fire afterprint for iframe prints
  setTimeout(finish, 15000);

  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      finish();
    }
  };
  document.body.appendChild(iframe);
}

/* ─────────────────────────── Web Audio scan beep (assets/sound/scan.mp3 equivalent) ─────────────────────────── */

let audioCtx: AudioContext | null = null;
function playScanSound() {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    audioCtx = audioCtx ?? new Ctx();
    const ctx = audioCtx;
    if (ctx.state === 'suspended') void ctx.resume();

    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1150, t0);
    osc.frequency.exponentialRampToValueAtTime(850, t0 + 0.12);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.22, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.16);
  } catch {
    /* audio unavailable — silent scan */
  }
}

function vibrate() {
  try {
    navigator.vibrate?.(500);
  } catch {
    /* unsupported */
  }
}

/* ─────────────────────────── Shared widgets (core/widgets port) ─────────────────────────── */

/** Flutter AppBar: transparent, elevation 0, centered bold 18 title, primary chevron. */
function AppBar({
  title,
  onBack,
  light = false,
}: {
  title: string;
  onBack?: () => void;
  light?: boolean;
}) {
  return (
    <div className="relative flex h-14 shrink-0 items-center px-1">
      {onBack && (
        <button
          type="button"
          aria-label="Back"
          onClick={onBack}
          className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-black/5"
        >
          <ChevronLeft size={28} color={COLORS.primary} />
        </button>
      )}
      <span
        className={`pointer-events-none absolute inset-0 flex items-center justify-center text-[18px] font-bold ${
          light ? 'text-white' : 'text-black'
        }`}
      >
        {title}
      </span>
    </div>
  );
}

/** core/widgets/PrimaryButton — Padding(24) + full-width ElevatedButton. */
function PrimaryButton({
  label,
  icon,
  onClick,
  disabled = false,
  loading = false,
  className = '',
}: {
  label: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}) {
  return (
    <div className={`p-6 pt-2 ${className}`}>
      <button
        type="button"
        onClick={disabled || loading ? undefined : onClick}
        disabled={disabled || loading}
        className={`flex h-[52px] w-full items-center justify-center gap-2 rounded-xl text-[15px] font-bold transition-all ${
          disabled
            ? 'bg-black/10 text-black/40 shadow-none'
            : 'text-white shadow-[0_8px_20px_rgba(108,99,255,0.4)] hover:brightness-105 active:scale-[0.99]'
        }`}
        style={disabled ? undefined : { backgroundColor: COLORS.primary }}
      >
        {loading ? (
          <Loader2 size={20} className="animate-spin" />
        ) : (
          <>
            {icon}
            <span>{label}</span>
          </>
        )}
      </button>
    </div>
  );
}

/** core/widgets/InputLabel — 14px, #4C669A, left pad 4 / bottom 8. */
function InputLabel({ text, right }: { text: string; right?: string }) {
  return (
    <div className="flex items-baseline justify-between pl-1 pb-2">
      <span className="text-sm" style={{ color: COLORS.label }}>
        {text}
      </span>
      {right && <span className="text-[11px] text-[#BDBDBD]">{right}</span>}
    </div>
  );
}

/** InputDecorationTheme — filled white, rounded 12, grey-300 border, 2px primary focus. */
function Field({
  hint,
  value,
  onChange,
  error,
  prefix,
  leadingIcon,
  type = 'text',
  maxLength,
  multiline = false,
  ariaLabel,
  testId,
}: {
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  error?: string | null;
  prefix?: string;
  leadingIcon?: React.ReactNode;
  type?: 'text' | 'tel' | 'number';
  maxLength?: number;
  multiline?: boolean;
  ariaLabel?: string;
  testId?: string;
}) {
  const border = error ? COLORS.error : COLORS.grey300;
  const shared =
    'w-full rounded-xl bg-white px-4 text-[15px] font-medium text-black outline-none transition-all placeholder:font-normal placeholder:text-[13px] placeholder:text-[#BDBDBD]';
  const style = { border: `1px solid ${border}`, boxShadow: 'none' } as React.CSSProperties;

  return (
    <div>
      <div
        className="rounded-xl transition-all focus-within:shadow-[0_0_0_2px]"
        style={{ boxShadow: error ? `0 0 0 2px ${COLORS.error}` : undefined }}
      >
        <div
          className="flex items-center rounded-xl bg-white transition-colors focus-within:border-2"
          style={style}
        >
          {leadingIcon && <span className="pl-4 text-[#BDBDBD]">{leadingIcon}</span>}
          {prefix && (
            <span className="pl-1 text-base font-medium text-black select-none">{prefix}</span>
          )}
          {multiline ? (
            <textarea
              value={value}
              onChange={(e) => onChange(e.target.value)}
              maxLength={maxLength}
              rows={2}
              aria-label={ariaLabel}
              data-testid={testId}
              placeholder={hint}
              className={`${shared} resize-none py-3`}
              style={{ border: 'none', outline: 'none' }}
            />
          ) : (
            <input
              value={value}
              onChange={(e) => onChange(e.target.value)}
              type={type}
              maxLength={maxLength}
              aria-label={ariaLabel}
              data-testid={testId}
              placeholder={hint}
              inputMode={type === 'number' ? 'decimal' : undefined}
              className={`${shared} py-[15px]`}
              style={{ border: 'none', outline: 'none' }}
            />
          )}
        </div>
      </div>
      {error && (
        <p className="mt-1 pl-1 text-xs" style={{ color: COLORS.error }}>
          {error}
        </p>
      )}
    </div>
  );
}

/** SnackBar (ScaffoldMessenger equivalent) — red errors / green successes, auto-dismiss 4s. */
function SnackBar({
  message,
  bg,
  floating,
}: {
  message: string;
  bg: string;
  floating?: boolean;
}) {
  return (
    <div
      role="status"
      className={`pointer-events-none absolute z-[60] animate-[snackIn_.2s_ease-out] ${
        floating ? 'bottom-4 left-4 right-4 rounded-lg' : 'bottom-0 left-0 right-0'
      } px-4 py-3.5 text-[14px] text-white shadow-lg`}
      style={{ backgroundColor: bg }}
    >
      {message}
    </div>
  );
}

/** Camera scan frame — 250×250 with greenAccent corner brackets. */
function ScanFrame({ size = 250 }: { size?: number }) {
  const cornerStyle = (sides: ('top' | 'bottom' | 'left' | 'right')[]): React.CSSProperties => ({
    borderColor: COLORS.greenAccent,
    borderStyle: 'solid',
    borderWidth: 0,
    ...(sides.includes('top') ? { borderTopWidth: 4 } : {}),
    ...(sides.includes('bottom') ? { borderBottomWidth: 4 } : {}),
    ...(sides.includes('left') ? { borderLeftWidth: 4 } : {}),
    ...(sides.includes('right') ? { borderRightWidth: 4 } : {}),
  });

  return (
    <div
      className="pointer-events-none relative"
      style={{ width: size, height: size, border: '2px solid rgba(255,255,255,0.24)', borderRadius: 16 }}
    >
      <div className="absolute left-0 top-0 h-8 w-8" style={cornerStyle(['top', 'left'])} />
      <div className="absolute right-0 top-0 h-8 w-8" style={cornerStyle(['top', 'right'])} />
      <div className="absolute bottom-0 left-0 h-8 w-8" style={cornerStyle(['bottom', 'left'])} />
      <div className="absolute bottom-0 right-0 h-8 w-8" style={cornerStyle(['bottom', 'right'])} />
    </div>
  );
}

/* ─────────────────────────── mobile_scanner → ZXing camera hook ─────────────────────────── */

type CamStatus = 'off' | 'starting' | 'running' | 'error';

interface ZxingControls {
  stop: () => void;
  switchTorch?: (on: boolean) => void;
}

/** F2.3 — specific, actionable message for camera start (getUserMedia) failures. */
function cameraStartErrorMessage(e: unknown): string {
  const err = e as { name?: string; message?: string } | null;
  switch (err?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Camera permission denied — allow camera access in your browser and retry.';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return 'No camera found on this device.';
    case 'NotReadableError':
    case 'TrackStartError':
      return 'Camera is already in use by another app.';
    default:
      return `Camera error: ${err?.message || 'unknown error'}`;
  }
}

function useBarcodeCamera(
  videoRef: RefObject<HTMLVideoElement | null>,
  active: boolean,
  onResult: (text: string) => void,
  continuous: boolean
) {
  const controlsRef = useRef<ZxingControls | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<CamStatus>('off');
  const [torchOn, setTorchOn] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;
  const continuousRef = useRef(continuous);
  continuousRef.current = continuous;
  const decodeRef = useRef<((src: HTMLCanvasElement) => unknown) | null>(null);
  /* F2.1/F2.2 guards: startEpochRef holds the generation token of the in-flight
   * start() (set synchronously before the first await); stop() bumps genRef to
   * invalidate it. activeRef mirrors `active` so stale starts bail promptly. */
  const genRef = useRef(0);
  const startEpochRef = useRef<number | null>(null);
  const activeRef = useRef(active);
  activeRef.current = active;

  const stop = useCallback(() => {
    genRef.current += 1; // invalidate any in-flight start()
    startEpochRef.current = null;
    try {
      controlsRef.current?.stop();
    } catch {
      /* already stopped */
    }
    controlsRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    decodeRef.current = null;
    setStatus('off');
    setTorchOn(false);
    setErrorMessage(null);
  }, []);

  const start = useCallback(async () => {
    // F2.1: guard set synchronously BEFORE the first await — a re-entrant call
    // (button start() + active-effect start()) returns immediately.
    if (startEpochRef.current !== null || controlsRef.current || !videoRef.current) return;
    const gen = genRef.current;
    startEpochRef.current = gen;
    setStatus('starting');
    try {
      const { BrowserMultiFormatReader } = await import('@zxing/library');
      // F2.2: bail (nothing created yet) if the camera was deactivated mid-start.
      if (genRef.current !== gen || !activeRef.current || !videoRef.current) return;
      const reader = new BrowserMultiFormatReader();

      // Request the stream ourselves so we can also try torch support
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      if (genRef.current !== gen || !activeRef.current || !videoRef.current) {
        stream.getTracks().forEach((t) => t.stop()); // F2.2: release orphaned stream
        return;
      }
      streamRef.current = stream;
      const video = videoRef.current;
      video.srcObject = stream;
      video.setAttribute('playsinline', 'true');
      try {
        await video.play();
      } catch {
        /* autoplay may settle after user gesture */
      }
      if (genRef.current !== gen || !activeRef.current || !videoRef.current) {
        stream.getTracks().forEach((t) => t.stop()); // F2.2: deactivated mid-start
        return;
      }

      // Decode loop: grab frames to canvas and feed ZXing (same engine as mobile_scanner)
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      let raf = 0;
      let stopped = false;

      decodeRef.current = (src: HTMLCanvasElement) => reader.decodeFromCanvas(src);

      const tick = () => {
        if (stopped) return;
        try {
          if (video.readyState >= 2 && ctx) {
            const w = video.videoWidth;
            const h = video.videoHeight;
            if (w && h) {
              if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w;
                canvas.height = h;
              }
              ctx.drawImage(video, 0, 0, w, h);
              const res = decodeRef.current?.(canvas);
              if (res && typeof res === 'object' && 'getText' in (res as object)) {
                const text = (res as { getText: () => string }).getText();
                if (text) {
                  if (continuousRef.current) onResultRef.current(text);
                  else {
                    stopped = true;
                    onResultRef.current(text);
                    return;
                  }
                }
              }
            }
          }
        } catch {
          /* no code in this frame — keep scanning */
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);

      controlsRef.current = {
        stop: () => {
          stopped = true;
          cancelAnimationFrame(raf);
          reader.reset();
        },
        switchTorch: (on: boolean) => {
          const track = streamRef.current?.getVideoTracks()[0];
          if (!track) return;
          try {
            void track
              .applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] })
              .then(() => setTorchOn(on))
              .catch(() => setTorchOn(false));
          } catch {
            /* torch unsupported on this device */
          }
        },
      };

      // Torch capability probe (Android Chrome exposes it)
      const track = stream.getVideoTracks()[0];
      const caps = track.getCapabilities?.() as (MediaTrackCapabilities & { torch?: boolean }) | undefined;
      setTorchSupported(Boolean(caps?.torch));

      setStatus('running');
    } catch (e) {
      stop();
      setStatus('error');
      setErrorMessage(cameraStartErrorMessage(e)); // F2.3: real reason, not just "off"
    } finally {
      // Release the re-entrancy guard only if this run still owns it (F2.1).
      if (startEpochRef.current === gen) startEpochRef.current = null;
    }
  }, [stop, videoRef]);

  const toggleTorch = useCallback(() => {
    const next = !torchOn;
    try {
      controlsRef.current?.switchTorch?.(next);
    } catch {
      /* unsupported */
    }
    // F2.7: no optimistic update — torchOn flips only in switchTorch's
    // applyConstraints .then (success) / .catch (failure).
  }, [torchOn]);

  useEffect(() => {
    if (active) void start();
    else stop();
    return () => {
      if (active) stop();
    };
  }, [active, start, stop]);

  return { status, start, stop, torchOn, torchSupported, toggleTorch, errorMessage };
}

/* ─────────────────────────── Main app ─────────────────────────── */

type View = 'home' | 'checkout' | 'products' | 'addProduct' | 'editProduct' | 'shop' | 'settings';

interface Snack {
  message: string;
  bg: string;
  floating?: boolean;
  id: number;
}

export default function BillingAppClient() {
  /* ── Bloc state (billing/product/shop/printer blocs) ── */
  const [products, setProducts] = useState<Product[]>([]);
  const [shop, setShop] = useState<Shop>(emptyShop);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [printerMac, setPrinterMac] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [view, setView] = useState<View>('home');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerTarget, setScannerTarget] = useState<'search' | 'barcode'>('barcode');
  const [searchQuery, setSearchQuery] = useState('');
  const [barcodeField, setBarcodeField] = useState('');
  const [nameField, setNameField] = useState('');
  const [priceField, setPriceField] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string | null>>({});
  const [shopForm, setShopForm] = useState<Shop>(emptyShop);
  const [shopErrors, setShopErrors] = useState<Record<string, string | null>>({});
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [snack, setSnack] = useState<Snack | null>(null);

  /* ── Home scanner state ── */
  const homeVideoRef = useRef<HTMLVideoElement | null>(null);
  const modalVideoRef = useRef<HTMLVideoElement | null>(null);
  const lastScanTimes = useRef<Map<string, number>>(new Map());
  const lastCooldownSnackAt = useRef(0);
  const [cameraOn, setCameraOn] = useState(true);

  /* ── Desktop detection — on ≥sm viewports the Settings gear opens INSIDE the
   * Scanned Items panel (scanner pane stays live); mobile keeps the
   * full-screen settings view exactly as before. ── */
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 640px)');
    const onChange = () => setIsDesktop(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const totalAmount = useMemo(
    () => cartItems.reduce((sum, item) => sum + cartTotal(item), 0),
    [cartItems]
  );
  const totalItems = useMemo(
    () => cartItems.reduce((sum, i) => sum + i.quantity, 0),
    [cartItems]
  );

  /* ── Hive init equivalent: load boxes once on mount (SSR-safe hydration) ── */
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- standard localStorage hydration after SSR render
    setProducts(sanitizeProducts(loadJSON<unknown>(LS_PRODUCTS, [])));
    setShop(sanitizeShop(loadJSON<unknown>(LS_SHOP, defaultShop)));
    const settings = loadJSON<Record<string, unknown>>(LS_SETTINGS, {});
    // Only the known browser-print marker is accepted; anything else stays unpaired.
    setPrinterMac(settings.printer_mac === 'browser-print' ? 'browser-print' : null);
    setHydrated(true);
  }, []);

  /* ── SnackBar helper ── */
  const showSnack = useCallback((message: string, bg: string, floating = false) => {
    setSnack({ message, bg, floating, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!snack) return;
    const t = setTimeout(() => setSnack(null), 4000);
    return () => clearTimeout(t);
  }, [snack]);

  /* ── BillingBloc events ── */
  const addProductToCart = useCallback((product: Product) => {
    // AddProductToCartEvent — clears error, increments or appends
    setSnack(null);
    setCartItems((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, { product, quantity: 1 }];
    });
  }, []);

  const removeProductFromCart = useCallback((productId: string) => {
    setCartItems((prev) => prev.filter((i) => i.product.id !== productId));
  }, []);

  const updateQuantity = useCallback(
    (productId: string, quantity: number) => {
      if (quantity <= 0) {
        removeProductFromCart(productId);
        return;
      }
      setCartItems((prev) =>
        prev.map((i) => (i.product.id === productId ? { ...i, quantity } : i))
      );
    },
    [removeProductFromCart]
  );

  const clearCart = useCallback(() => setCartItems([]), []);

  /* ── ScanBarcodeEvent → GetProductByBarcodeUseCase ── */
  const homeScan = useCallback(
    (rawValue: string) => {
      const now = Date.now();
      const last = lastScanTimes.current.get(rawValue);
      if (last && now - last < 2000) {
        // 2s cooldown per identical barcode — but give feedback (F2.8), throttled
        // to once per window so a continuous decode can't spam the snack.
        if (now - lastCooldownSnackAt.current > 2000) {
          lastCooldownSnackAt.current = now;
          showSnack('Already scanned — wait a moment to add again.', COLORS.error, true);
        }
        return;
      }
      lastScanTimes.current.set(rawValue, now);

      playScanSound();
      vibrate();

      const product = products.find((p) => p.barcode === rawValue);
      if (!product) {
        showSnack(`Product not found: ${rawValue}`, COLORS.error, true);
        return;
      }
      addProductToCart(product);
    },
    [products, addProductToCart, showSnack]
  );

  const modalScanReturn = useCallback(
    (rawValue: string) => {
      playScanSound();
      vibrate();
      setScannerOpen(false);
      if (scannerTarget === 'barcode') {
        setBarcodeField(rawValue);
      } else {
        const matched = products.find((p) => p.barcode === rawValue);
        setSearchQuery(matched ? matched.name : rawValue);
      }
    },
    [scannerTarget, products]
  );

  /* ── Camera controllers ── */
  /* Desktop Settings-in-panel mode: the scanner pane keeps rendering, so the
   * camera must stay running while the settings panel is open. */
  const settingsInPanel = view === 'settings' && isDesktop;
  const homeCam = useBarcodeCamera(
    homeVideoRef,
    cameraOn && hydrated && (view === 'home' || settingsInPanel),
    homeScan,
    true
  );
  const modalCam = useBarcodeCamera(modalVideoRef, scannerOpen, modalScanReturn, false);

  /* ── Automation entry (keyboard-wedge/USB scanners & testing) — mirrors a camera scan ── */
  useEffect(() => {
    if (!hydrated) return;
    const handler = (e: Event) => {
      const value = (e as CustomEvent<string>).detail;
      if (typeof value !== 'string' || !value) return;
      if (scannerOpen) modalScanReturn(value);
      else if (view === 'home' || settingsInPanel) homeScan(value);
    };
    window.addEventListener('billing-app-scan', handler);
    return () => window.removeEventListener('billing-app-scan', handler);
  }, [hydrated, scannerOpen, view, settingsInPanel, homeScan, modalScanReturn]);

  /* ── PrintReceiptEvent (PrinterHelper.printReceipt port) ── */
  const printReceipt = useCallback(() => {
    if (!printerMac) {
      showSnack('Printer not connected & no saved printer found!', COLORS.error);
      return;
    }
    setIsPrinting(true);
    const lines = buildReceiptLines(
      shop.name,
      shop.addressLine1,
      shop.addressLine2,
      shop.phoneNumber,
      cartItems,
      totalAmount,
      shop.footerText
    );
    printReceiptHTML(buildReceiptHTML(lines), () => {
      setIsPrinting(false);
      showSnack('Printed successfully', COLORS.green);
    });
  }, [printerMac, shop, cartItems, totalAmount, showSnack]);

  /* ── ProductBloc events ── */
  const submitAddProduct = useCallback(() => {
    const errors: Record<string, string | null> = {
      barcode: vRequired(barcodeField, 'Please enter a barcode'),
      name: vRequired(nameField, 'Please enter a name'),
      price: vPrice(priceField),
    };
    setFormErrors(errors);
    if (errors.barcode || errors.name || errors.price) return;

    if (products.some((p) => p.barcode === barcodeField)) {
      showSnack(`Product with barcode "${barcodeField}" already exists!`, COLORS.error);
      return;
    }

    const product: Product = {
      id: typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      name: nameField,
      barcode: barcodeField,
      price: Number(priceField),
      stock: 0,
    };
    const next = [...products, product];
    setProducts(next);
    const saved = saveJSON(LS_PRODUCTS, next);
    showSnack('Product added successfully', COLORS.green);
    if (!saved) showSnack(STORAGE_WARN_MSG, '#EF6C00');
    setBarcodeField('');
    setNameField('');
    setPriceField('');
    setFormErrors({});
    setView('products');
  }, [barcodeField, nameField, priceField, products, showSnack]);

  const submitEditProduct = useCallback(() => {
    if (!editingProduct) return;
    const errors: Record<string, string | null> = {
      name: vRequired(nameField, 'Please enter a name'),
      price: vPrice(priceField),
    };
    setFormErrors(errors);
    if (errors.name || errors.price) return;

    const updated: Product = {
      ...editingProduct,
      name: nameField,
      price: Number(priceField),
    };
    const next = products.map((p) => (p.id === updated.id ? updated : p));
    setProducts(next);
    const saved = saveJSON(LS_PRODUCTS, next);
    showSnack('Product updated successfully', COLORS.green);
    if (!saved) showSnack(STORAGE_WARN_MSG, '#EF6C00');
    setEditingProduct(null);
    setFormErrors({});
    setView('products');
  }, [editingProduct, nameField, priceField, products, showSnack]);

  const confirmDelete = useCallback(() => {
    if (!deleteTarget) return;
    const next = products.filter((p) => p.id !== deleteTarget.id);
    setProducts(next);
    const saved = saveJSON(LS_PRODUCTS, next);
    setDeleteTarget(null);
    showSnack('Product deleted successfully', COLORS.green);
    if (!saved) showSnack(STORAGE_WARN_MSG, '#EF6C00');
  }, [deleteTarget, products, showSnack]);

  /* ── ShopBloc: UpdateShopEvent ── */
  const submitShop = useCallback(() => {
    const errors: Record<string, string | null> = {
      name: vRequired(shopForm.name, 'Required'),
      address1: vRequired(shopForm.addressLine1, 'Required'),
      phone: vRequired(shopForm.phoneNumber, 'Required'),
    };
    setShopErrors(errors);
    if (errors.name || errors.address1 || errors.phone) return;

    setShop(shopForm);
    const saved = saveJSON(LS_SHOP, shopForm);
    showSnack('Shop details saved!', COLORS.green);
    if (!saved) showSnack(STORAGE_WARN_MSG, '#EF6C00');
    setView('settings');
  }, [shopForm, showSnack]);

  /* ── PrinterBloc: RefreshPrinterEvent (browser print dialog acts as the device) ── */
  const refreshPrinter = useCallback(() => {
    setPrinterMac('browser-print');
    const settings = loadJSON<Record<string, unknown>>(LS_SETTINGS, {});
    const saved = saveJSON(LS_SETTINGS, { ...settings, printer_mac: 'browser-print' });
    showSnack('Connected to printer', COLORS.green);
    if (!saved) showSnack(STORAGE_WARN_MSG, '#EF6C00');
  }, [showSnack]);

  /* ── Navigation helpers (go_router equivalents) ── */
  const openCheckout = useCallback(() => {
    setView('checkout');
    // UPI QR (PrettyQrView.data equivalent) — generated on entry, cart is frozen in checkout
    if (shop.upiId) {
      // F2.5: encode free-text params — '&' or '=' in names/upi would corrupt the query
      const upi = `upi://pay?pa=${encodeURIComponent(shop.upiId)}&pn=${encodeURIComponent(shop.name)}&am=${totalAmount.toFixed(2)}&cu=INR`;
      void QRCode.toDataURL(upi, {
        width: 512,
        margin: 1,
        color: { dark: '#000000ff', light: '#ffffffff' },
      })
        .then(setQrDataUrl)
        .catch(() => setQrDataUrl('')); // F2.4: never leave checkout silently QR-less
    } else {
      setQrDataUrl('');
    }
  }, [shop.upiId, shop.name, totalAmount]);
  const backFromCheckout = useCallback(() => {
    // PopScope: system back clears the cart and returns home
    setQrDataUrl('');
    clearCart();
    setView('home');
  }, [clearCart]);

  const openAddProduct = useCallback(() => {
    setBarcodeField('');
    setNameField('');
    setPriceField('');
    setFormErrors({});
    setView('addProduct');
  }, []);

  const openEditProduct = useCallback((product: Product) => {
    setEditingProduct(product);
    setNameField(product.name);
    setPriceField(product.price.toFixed(2));
    setFormErrors({});
    setView('editProduct');
  }, []);

  const openShop = useCallback(() => {
    setShopForm(shop);
    setShopErrors({});
    setView('shop');
  }, [shop]);

  /* ── Derived ── */
  const q = searchQuery.toLowerCase();
  const filteredProducts = products.filter(
    (p) => p.name.toLowerCase().includes(q) || p.barcode.toLowerCase().includes(q)
  );

  const initials = useMemo(() => {
    let shopName = 'Elite Groceries';
    if (shop.name) shopName = shop.name;
    const parts = shopName.split(' ');
    let ini = parts
      .slice(0, 2)
      .map((p) => (p ? p[0].toUpperCase() : ''))
      .join('');
    if (!ini) ini = 'S';
    return ini;
  }, [shop.name]);

  const settingsShopName = shop.name || 'Elite Groceries';

  /* ─────────────────────────── Renderers ─────────────────────────── */

  const renderHome = () => (
    <div className="flex h-full flex-col sm:flex-row">
      {/* SCANNER VIEW (TOP 40% on mobile — LEFT 65% pane on desktop) */}
      <div className="relative h-[40%] shrink-0 overflow-hidden bg-black sm:h-full sm:w-[65%]">
        <video
          ref={homeVideoRef}
          className="absolute inset-0 h-full w-full object-cover"
          muted
          playsInline
          aria-label="Barcode camera"
        />

        {/* Overlay Actions (Top Right): settings / torch / camera toggle */}
        <div className="absolute right-4 top-4 z-20 flex flex-col gap-4">
          <button
            type="button"
            aria-label="Settings"
            onClick={() => setView('settings')}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white transition-colors hover:bg-black/60"
          >
            <SettingsIcon size={20} />
          </button>
          {cameraOn && homeCam.status === 'running' && homeCam.torchSupported && (
            <button
              type="button"
              aria-label={homeCam.torchOn ? 'Flashlight off' : 'Flashlight on'}
              onClick={homeCam.toggleTorch}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white transition-colors hover:bg-black/60"
            >
              {homeCam.torchOn ? <FlashlightOff size={20} /> : <Flashlight size={20} />}
            </button>
          )}
          <button
            type="button"
            aria-label={cameraOn ? 'Turn camera off' : 'Turn camera on'}
            onClick={() => setCameraOn((v) => !v)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white transition-colors hover:bg-black/60"
          >
            {cameraOn ? <Video size={20} /> : <VideoOff size={20} />}
          </button>
        </div>

        {/* Central Overlay Bounding Box */}
        {cameraOn && homeCam.status === 'running' && (
          <div className="absolute inset-0 z-10 flex items-center justify-center">
            <ScanFrame />
          </div>
        )}

        {/* Camera off / error state */}
        {(!cameraOn || homeCam.status === 'error') && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#1E293B] px-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#334155]">
              <VideoOff size={32} className="text-white" />
            </div>
            <p className="mt-4 text-base font-bold text-white">
              {homeCam.status === 'error' ? 'Camera error' : 'Camera is turned off'}
            </p>
            <p className="mt-2 text-xs leading-5 text-white/70">
              {homeCam.status === 'error' && homeCam.errorMessage
                ? homeCam.errorMessage
                : 'Turn on your camera to start scanning barcodes and items automatically.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setCameraOn(true);
                void homeCam.start();
              }}
              className="mt-6 flex items-center gap-2 rounded-[20px] px-6 py-3 text-sm font-bold text-white"
              style={{ backgroundColor: COLORS.primary }}
            >
              <Video size={18} />
              Turn on Camera
            </button>
          </div>
        )}
      </div>

      {/* BOTTOM PANEL (overlap -24) */}
      <div
        className="relative z-10 -mt-6 flex min-h-0 flex-1 flex-col rounded-t-3xl sm:mt-0 sm:rounded-none"
        style={{ backgroundColor: COLORS.bg, boxShadow: '0 -5px 15px rgba(0,0,0,0.26)' }}
      >
        {/* Drag handle indicator (mobile bottom-sheet affordance only) */}
        <div className="mx-auto my-3 h-1 w-12 rounded sm:hidden" style={{ backgroundColor: 'rgba(158,158,158,0.3)' }} />

        {/* Desktop Settings-in-panel: replace ONLY this Scanned Items column
            with the settings UI — the scanner pane (left) never unmounts. */}
        {settingsInPanel ? (
          renderSettingsPanel()
        ) : (
          <>
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-2">
          <div>
            <p className="text-lg font-semibold text-black">Scanned Items</p>
            <p className="mt-0.5 text-xs text-[#9E9E9E]">{totalItems} items total</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold tracking-[1.2px] text-[#9E9E9E]">TOTAL PRICE</p>
            <p className="text-xl font-black" style={{ color: COLORS.primary }}>
              ₹{totalAmount.toFixed(2)}
            </p>
          </div>
        </div>
        <div className="h-px w-full bg-black/10" />

        {/* Cart list */}
        <div className="min-h-0 flex-1 overflow-y-auto">
          {cartItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-10 text-center">
              <div
                className="flex h-20 w-20 items-center justify-center rounded-full"
                style={{ backgroundColor: '#F5F5F5' }}
              >
                <ShoppingBasket size={40} color="#E0E0E0" />
              </div>
              <p className="mt-4 text-lg font-bold text-black">List is empty</p>
              <p className="mt-2 text-sm text-[#9E9E9E]">
                Scanned items will appear here as you scan them with the camera{' '}
                <span className="sm:hidden">above</span>
                <span className="hidden sm:inline">on the left</span>.
              </p>
            </div>
          ) : (
            <div className="space-y-3 px-[15px] pb-6 pt-4">
              {cartItems.map((item) => (
                <div
                  key={item.product.id}
                  className="flex items-center justify-between gap-1 rounded-xl border p-4"
                  style={{
                    backgroundColor: '#fff',
                    borderColor: '#EEEEEE',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.12)',
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-semibold text-black">
                      {item.product.name}
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#757575]">
                      ₹{item.product.price.toFixed(2)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center rounded-lg bg-[#F5F5F5] p-1">
                    <button
                      type="button"
                      aria-label={`Decrease ${item.product.name} quantity`}
                      onClick={() =>
                        item.quantity > 1
                          ? updateQuantity(item.product.id, item.quantity - 1)
                          : removeProductFromCart(item.product.id)
                      }
                      className="rounded-lg p-1 transition-colors hover:bg-black/5"
                    >
                      <Minus size={20} color="#757575" />
                    </button>
                    <span className="w-8 text-center text-[15px] font-bold text-black">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase ${item.product.name} quantity`}
                      onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                      className="rounded-lg p-1 transition-colors hover:bg-black/5"
                    >
                      <Plus size={20} color="#757575" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bottom sheet — Review Order */}
        <div className="shrink-0">
          <PrimaryButton
            label="Review Order"
            icon={<CreditCard size={20} />}
            onClick={openCheckout}
            disabled={cartItems.length === 0}
          />
        </div>
          </>
        )}
      </div>
    </div>
  );

  const renderCheckout = () => (
    <div className="flex h-full flex-col" style={{ backgroundColor: COLORS.bg }}>
      <AppBar title="Checkout" onBack={backFromCheckout} />
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:mx-auto sm:w-full sm:max-w-[680px]">
        {/* Table */}
        <div
          className="overflow-hidden rounded-xl border bg-white"
          style={{ borderColor: '#E5E5EA', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
        >
          <div className="grid grid-cols-3 border-b bg-[#F8FAFC]" style={{ borderColor: '#E5E5EA' }}>
            <div className="px-3 py-3 text-left text-[10px] font-bold tracking-[1px] text-[#9E9E9E]">
              PRODUCT NAME
            </div>
            <div className="px-3 py-3 text-right text-[10px] font-bold tracking-[1px] text-[#9E9E9E]">
              PRICE
            </div>
            <div className="px-3 py-3 text-right text-[10px] font-bold tracking-[1px] text-[#9E9E9E]">
              TOTAL
            </div>
          </div>
          {cartItems.map((item, idx) => (
            <div
              key={item.product.id}
              className={`grid grid-cols-3 ${idx < cartItems.length - 1 ? 'border-b' : 'border-b'}`}
              style={{ borderColor: '#E5E5EA' }}
            >
              <div className="px-3 py-4 text-left text-sm font-medium text-black/80">
                {item.quantity} x {item.product.name}
              </div>
              <div className="px-3 py-4 text-right text-xs font-medium text-[#9E9E9E]">
                ₹{item.product.price.toFixed(2)}
              </div>
              <div className="px-3 py-4 text-right text-sm font-bold text-black/80">
                ₹{cartTotal(item).toFixed(2)}
              </div>
            </div>
          ))}
        </div>
        <div className="h-[120px]" />
      </div>

      {/* Bottom Bar */}
      <div className="shrink-0 rounded-t-3xl bg-white/90 backdrop-blur-sm sm:mx-auto sm:w-full sm:max-w-[680px]" style={{ boxShadow: '0 -4px 10px rgba(0,0,0,0.05)' }}>
        <div className="px-5 pt-2">
          {shop.upiId && (
            <div className="text-center">
              <p className="mt-2 text-base font-bold tracking-[1.1px] text-black/80">Scan to Pay</p>
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt="UPI QR code to pay the grand total"
                  width={180}
                  height={180}
                  className="mx-auto my-3 h-[180px] w-[180px]"
                />
              )}
              {!qrDataUrl && (
                <p className="mt-2 pb-2 text-xs text-[#9E9E9E]">
                  QR unavailable — pay to UPI ID: {shop.upiId}
                </p>
              )}
            </div>
          )}
          <div className="pt-[15px]">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-bold tracking-[1.2px] text-[#BDBDBD]">GRAND TOTAL</span>
              <span className="text-2xl font-bold tracking-tight text-[#0F172A]">
                ₹{totalAmount.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
        <PrimaryButton
          label="Print Receipt"
          icon={<Printer size={20} />}
          onClick={printReceipt}
          loading={isPrinting}
        />
      </div>
    </div>
  );

  const renderProducts = () => (
    <div className="flex h-full flex-col" style={{ backgroundColor: COLORS.bg }}>
      <AppBar title="Product Management" onBack={() => setView('settings')} />
      {/* Search Bar */}
      <div className="px-4 py-2 sm:mx-auto sm:w-full sm:max-w-[680px]">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <Field
              hint="Scan or enter barcode"
              value={searchQuery}
              onChange={setSearchQuery}
              leadingIcon={<Search size={22} />}
              ariaLabel="Search products by name or barcode"
              testId="product-search"
            />
          </div>
          <button
            type="button"
            aria-label="Scan barcode to search"
            onClick={() => {
              setScannerTarget('search');
              setScannerOpen(true);
            }}
            className="flex shrink-0 items-center rounded-xl p-[15px]"
            style={{ backgroundColor: 'rgba(108,99,255,0.05)' }}
          >
            <ScanLine size={22} color={COLORS.primary} />
          </button>
        </div>
        <p className="mt-1.5 pl-1 text-xs" style={{ color: COLORS.label }}>
          Tap the icon to open camera scanner
        </p>
      </div>

      {/* Product list */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-24 pt-2 sm:mx-auto sm:w-full sm:max-w-[680px]">
        {products.length === 0 ? (
          <div className="flex h-full items-center justify-center text-[15px] text-black/80">
            No products found. Add some!
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="flex h-full items-center justify-center text-[15px] text-black/80">
            No products match your search.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="flex items-center justify-between rounded-xl border p-4"
                style={{
                  backgroundColor: '#fff',
                  borderColor: '#F5F5F5',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.12)',
                }}
              >
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-black">{product.name}</p>
                  <p className="mt-1 text-sm font-medium text-[#757575]">
                    ₹{product.price.toFixed(2)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Edit ${product.name}`}
                    onClick={() => openEditProduct(product)}
                    className="rounded-lg p-2"
                    style={{ backgroundColor: 'rgba(108,99,255,0.1)' }}
                  >
                    <SquarePen size={20} color={COLORS.primary} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${product.name}`}
                    onClick={() => setDeleteTarget(product)}
                    className="rounded-lg p-2"
                    style={{ backgroundColor: 'rgba(176,0,32,0.1)' }}
                  >
                    <Trash2 size={20} color={COLORS.error} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FAB */}
      <button
        type="button"
        aria-label="Add product"
        onClick={openAddProduct}
        className="absolute bottom-6 right-5 z-20 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-lg transition-transform hover:scale-105"
        style={{ backgroundColor: COLORS.primary }}
      >
        <Plus size={30} />
      </button>
    </div>
  );

  const renderAddProduct = () => (
    <div className="flex h-full flex-col" style={{ backgroundColor: COLORS.bg }}>
      <AppBar title="Add Product" onBack={() => setView('products')} />
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:mx-auto sm:w-full sm:max-w-[680px]">
        <InputLabel text="Barcode" />
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <Field
              hint="Scan or enter barcode"
              value={barcodeField}
              onChange={(v) => {
                setBarcodeField(v);
                setFormErrors((e) => ({ ...e, barcode: null }));
              }}
              error={formErrors.barcode}
              ariaLabel="Product barcode"
              testId="add-barcode"
            />
          </div>
          <button
            type="button"
            aria-label="Scan barcode for new product"
            onClick={() => {
              setScannerTarget('barcode');
              setScannerOpen(true);
            }}
            className="flex shrink-0 items-center rounded-xl p-3.5"
            style={{ backgroundColor: 'rgba(108,99,255,0.1)' }}
          >
            <ScanLine size={22} color={COLORS.primary} />
          </button>
        </div>
        <p className="mt-1.5 pl-1 text-xs" style={{ color: COLORS.label }}>
          Tap the icon to open camera scanner
        </p>

        <div className="mt-6">
          <InputLabel text="Product Name" />
          <Field
            hint="e.g. Basmati Rice"
            value={nameField}
            onChange={(v) => {
              setNameField(v);
              setFormErrors((e) => ({ ...e, name: null }));
            }}
            error={formErrors.name}
            ariaLabel="Product name"
            testId="add-name"
          />
        </div>

        <div className="mt-6">
          <InputLabel text="Price" />
          <Field
            hint="0.00"
            prefix="₹ "
            type="number"
            value={priceField}
            onChange={(v) => {
              setPriceField(v);
              setFormErrors((e) => ({ ...e, price: null }));
            }}
            error={formErrors.price}
            ariaLabel="Product price in rupees"
            testId="add-price"
          />
        </div>
      </div>
      <div className="shrink-0 sm:mx-auto sm:w-full sm:max-w-[680px]">
        <PrimaryButton
          label="Add Product"
          icon={<CirclePlus size={20} />}
          onClick={submitAddProduct}
        />
      </div>
    </div>
  );

  const renderEditProduct = () => (
    <div className="flex h-full flex-col" style={{ backgroundColor: COLORS.bg }}>
      <AppBar title="Edit Product" onBack={() => setView('products')} />
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:mx-auto sm:w-full sm:max-w-[680px]">
        {/* Immutable barcode block */}
        <div
          className="mb-6 flex items-center gap-3 rounded-xl border p-4"
          style={{
            backgroundColor: 'rgba(108,99,255,0.05)',
            borderColor: 'rgba(108,99,255,0.1)',
          }}
        >
          <QrCode size={28} color={COLORS.primary} />
          <div>
            <p className="text-xs font-bold" style={{ color: 'rgba(108,99,255,0.7)' }}>
              BARCODE
            </p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-black">
              {editingProduct?.barcode}
            </p>
          </div>
        </div>

        <InputLabel text="Product Name" />
        <Field
          hint="e.g. Basmati Rice"
          value={nameField}
          onChange={(v) => {
            setNameField(v);
            setFormErrors((e) => ({ ...e, name: null }));
          }}
          error={formErrors.name}
          ariaLabel="Product name"
          testId="edit-name"
        />

        <div className="mt-6">
          <InputLabel text="Price" />
          <Field
            prefix="₹ "
            type="number"
            value={priceField}
            onChange={(v) => {
              setPriceField(v);
              setFormErrors((e) => ({ ...e, price: null }));
            }}
            error={formErrors.price}
            ariaLabel="Product price in rupees"
            testId="edit-price"
          />
        </div>
      </div>
      <div className="shrink-0 sm:mx-auto sm:w-full sm:max-w-[680px]">
        <PrimaryButton label="Save Changes" icon={<Save size={20} />} onClick={submitEditProduct} />
      </div>
    </div>
  );

  const renderShop = () => (
    <div className="flex h-full flex-col" style={{ backgroundColor: COLORS.bg }}>
      <AppBar title="Shop Details" onBack={() => setView('settings')} />
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-[120px] pt-4 sm:mx-auto sm:w-full sm:max-w-[680px]">
        <p
          className="text-xs font-bold tracking-[1.2px]"
          style={{ color: 'rgba(108,99,255,0.8)' }}
        >
          General Information
        </p>
        <p className="mt-[5px] text-xs text-[#9E9E9E]">
          These details will appear on your digital and printed receipts.
        </p>

        <div className="mt-6 space-y-[15px]">
          <div>
            <InputLabel text="Shop Name" />
            <Field
              hint="e.g. QuickMart Superstore"
              value={shopForm.name}
              onChange={(v) => {
                setShopForm((s) => ({ ...s, name: v }));
                setShopErrors((e) => ({ ...e, name: null }));
              }}
              error={shopErrors.name}
              ariaLabel="Shop name"
              testId="shop-name"
            />
          </div>
          <div>
            <InputLabel text="Address Line 1" />
            <Field
              hint="Samrajpet, Mecheri"
              value={shopForm.addressLine1}
              onChange={(v) => {
                setShopForm((s) => ({ ...s, addressLine1: v }));
                setShopErrors((e) => ({ ...e, address1: null }));
              }}
              error={shopErrors.address1}
              ariaLabel="Shop address line 1"
              testId="shop-address1"
            />
          </div>
          <div>
            <InputLabel text="Address Line 2 (Optional)" />
            <Field
              hint="Salem - 636453"
              value={shopForm.addressLine2}
              onChange={(v) => setShopForm((s) => ({ ...s, addressLine2: v }))}
              ariaLabel="Shop address line 2"
              testId="shop-address2"
            />
          </div>
          <div>
            <InputLabel text="Phone Number" />
            <Field
              hint="+91 7010674588"
              type="tel"
              value={shopForm.phoneNumber}
              onChange={(v) => {
                setShopForm((s) => ({ ...s, phoneNumber: v }));
                setShopErrors((e) => ({ ...e, phone: null }));
              }}
              error={shopErrors.phone}
              ariaLabel="Shop phone number"
              testId="shop-phone"
            />
          </div>
          <div>
            <InputLabel text="UPI ID" />
            <Field
              hint="dineshsowndar@oksbi"
              value={shopForm.upiId}
              onChange={(v) => setShopForm((s) => ({ ...s, upiId: v }))}
              ariaLabel="UPI ID for Scan to Pay"
              testId="shop-upi"
            />
          </div>
          <div>
            <InputLabel text="Receipt Footer Text" right="Max 150 chars" />
            <Field
              hint="Thank you, Visit again!!!"
              multiline
              maxLength={60}
              value={shopForm.footerText}
              onChange={(v) => setShopForm((s) => ({ ...s, footerText: v }))}
              ariaLabel="Receipt footer text"
              testId="shop-footer"
            />
            <p className="mt-1 text-right text-xs text-[#BDBDBD]">{shopForm.footerText.length}/60</p>
          </div>
        </div>
      </div>
      <div className="shrink-0 sm:mx-auto sm:w-full sm:max-w-[680px]">
        <PrimaryButton label="Save Details" icon={<Save size={20} />} onClick={submitShop} />
      </div>
    </div>
  );

  const renderSettingsContent = () => (
    <>
        {/* Profile Section */}
        <div className="w-full bg-white px-6 py-8">
          <div className="flex flex-col items-center">
            <div
              className="flex h-24 w-24 items-center justify-center rounded-full"
              style={{
                backgroundColor: COLORS.primary,
                boxShadow: '0 0 15px 5px rgba(108,99,255,0.2)',
              }}
            >
              <span className="text-[32px] font-bold tracking-tight text-white">{initials}</span>
            </div>
            <p className="mt-4 text-xl font-bold uppercase text-black">{settingsShopName}</p>
          </div>
        </div>

        {/* Management Section */}
        <p className="px-6 py-2 text-xs font-bold uppercase tracking-[1.2px] text-[#9E9E9E]">
          Management
        </p>
        <div className="mx-4 rounded-xl border bg-white" style={{ borderColor: '#F5F5F5' }}>
          <button
            type="button"
            onClick={() => setView('products')}
            className="flex w-full items-center gap-4 rounded-xl p-4 text-left transition-colors hover:bg-black/[0.03]"
          >
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
              style={{ backgroundColor: 'rgba(108,99,255,0.1)' }}
            >
              <ScanLine size={20} color={COLORS.primary} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-black">Products</span>
              <span className="mt-0.5 block text-xs text-[#9E9E9E]">
                Manage stock and barcodes
              </span>
            </span>
            <ChevronRight size={20} color="#E0E0E0" />
          </button>
          <div className="ml-16 h-px" style={{ backgroundColor: '#FAFAFA' }} />
          <button
            type="button"
            onClick={openShop}
            className="flex w-full items-center gap-4 rounded-xl p-4 text-left transition-colors hover:bg-black/[0.03]"
          >
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
              style={{ backgroundColor: 'rgba(108,99,255,0.1)' }}
            >
              <Store size={20} color={COLORS.primary} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-black">Shop Details</span>
              <span className="mt-0.5 block text-xs text-[#9E9E9E]">
                Edit business info &amp; address
              </span>
            </span>
            <ChevronRight size={20} color="#E0E0E0" />
          </button>
        </div>

        {/* Hardware Section */}
        <p className="px-6 py-2 text-xs font-bold uppercase tracking-[1.2px] text-[#9E9E9E]">
          Hardware
        </p>
        <div className="mx-4 rounded-xl border bg-white" style={{ borderColor: '#F5F5F5' }}>
          <div className="flex items-center gap-4 p-4">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
              style={{ backgroundColor: 'rgba(108,99,255,0.1)' }}
            >
              <Printer size={20} color={COLORS.primary} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-black">Print Device</span>
              <span className="mt-1 flex items-center gap-2">
                <span className="text-xs text-[#9E9E9E]">
                  {printerMac ? 'Browser print dialog' : 'No printer connected'}
                </span>
                {printerMac && (
                  <span
                    className="rounded-[10px] border px-1.5 py-0.5 text-[9px] font-bold"
                    style={{
                      backgroundColor: '#B2DFDB',
                      borderColor: '#80CBC4',
                      color: '#00796B',
                    }}
                  >
                    CONNECTED
                  </span>
                )}
              </span>
            </span>
            <span className="flex shrink-0 items-center">
              <button
                type="button"
                aria-label="Refresh printer connection"
                onClick={refreshPrinter}
                className="p-2"
              >
                <RefreshCw size={20} color={COLORS.primary} />
              </button>
              <button
                type="button"
                aria-label="Print settings help"
                onClick={() =>
                  showSnack('Receipt printing uses your browser print dialog.', COLORS.primary)
                }
                className="p-2"
              >
                <SettingsIcon size={20} color="#9E9E9E" />
              </button>
            </span>
          </div>
        </div>

        <p className="px-6 py-3 text-[11px] italic text-[#9E9E9E]">
          To connect a new device, tap on the Settings gear to pair in phone&apos;s Bluetooth
          settings, then return and hit Refresh.
        </p>
    </>
  );

  const renderSettings = () => (
    <div className="flex h-full flex-col" style={{ backgroundColor: COLORS.bg }}>
      <AppBar title="Settings" onBack={() => setView('home')} />
      <div className="min-h-0 flex-1 overflow-y-auto pb-10 sm:mx-auto sm:w-full sm:max-w-[680px]">
        {renderSettingsContent()}
      </div>
    </div>
  );

  /* Desktop panel variant — Settings rendered inside the Scanned Items column
   * so the scanner pane and cart state stay untouched. Mobile never sees this. */
  const renderSettingsPanel = () => (
    <div className="flex h-full flex-col" style={{ backgroundColor: COLORS.bg }}>
      <div className="flex shrink-0 items-center justify-between px-6 py-3">
        <div>
          <p className="text-lg font-semibold text-black">Settings</p>
          <p className="mt-0.5 text-xs text-[#9E9E9E]">Shop profile, products &amp; printer</p>
        </div>
        <button
          type="button"
          aria-label="Close settings and return to scanner"
          onClick={() => setView('home')}
          className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-black/5"
        >
          <ChevronLeft size={26} color={COLORS.primary} />
        </button>
      </div>
      <div className="h-px w-full bg-black/10" />
      <div className="min-h-0 flex-1 overflow-y-auto pb-10">{renderSettingsContent()}</div>
    </div>
  );

  /* ─────────────────────────── Frame ─────────────────────────── */

  return (
    <div
      className="flex min-h-[calc(100dvh-var(--header-height))] w-full items-center justify-center sm:flex-col sm:py-2"
      style={{
        backgroundColor: '#E9E9EF',
        fontFamily: "'IBM Plex Sans', ui-sans-serif, system-ui, -apple-system, sans-serif",
      }}
    >
      {/* IBM Plex Sans — the app's Google Font */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700;900&display=swap"
      />

      <style>{`@keyframes snackIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }`}</style>

      {/* Tool header — icon + title + subtitle + trust badges (same pattern as the
          other tools, e.g. Barcode Enhancer). Desktop only: mobile stays full-bleed. */}
      {/* Title bar — Blueprint Bench parity: brand icon tile beside the H1 */}
      <div className="hidden w-full flex-col px-4 pb-2.5 pt-3 sm:flex sm:px-6 lg:px-8 xl:px-12 2xl:px-16">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm shadow-primary/20 sm:h-11 sm:w-11">
            <ShoppingCart className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-left text-lg font-bold tracking-tight text-foreground sm:text-2xl sm:tracking-[-0.025em]">
              Barcode Billing Scanner
            </h2>
            <p className="mt-0.5 text-[13px] text-muted-foreground leading-relaxed">
              Scan product barcodes to build a cart, accept cash or UPI Scan-to-Pay, and print thermal
              receipts — right in your browser.
            </p>
          </div>
        </div>
      </div>

      {/* Phone frame — full-bleed vertical on mobile; desktop: wide POS frame —
          two-pane (scanner left / details right) on home, centered column elsewhere */}
      <div
        className={`relative flex h-[calc(100dvh-var(--header-height))] w-full max-w-[420px] flex-col overflow-hidden sm:h-[min(940px,calc(100dvh-140px))] sm:max-w-[1100px] sm:rounded-[28px] sm:shadow-2xl sm:ring-1 sm:ring-black/10`}
        style={{ backgroundColor: COLORS.bg }}
        data-testid="billing-app-root"
      >
        {(view === 'home' || settingsInPanel) && renderHome()}
        {view === 'checkout' && renderCheckout()}
        {view === 'products' && renderProducts()}
        {view === 'addProduct' && renderAddProduct()}
        {view === 'editProduct' && renderEditProduct()}
        {view === 'shop' && renderShop()}
        {/* Mobile (and SSR) keeps the full-screen settings view; on desktop the
            settings render inside the Scanned Items panel via renderHome above. */}
        {view === 'settings' && !settingsInPanel && renderSettings()}

        {/* Snackbar (ScaffoldMessenger) */}
        {snack && (
          <SnackBar key={snack.id} message={snack.message} bg={snack.bg} floating={snack.floating} />
        )}

        {/* Delete Product AlertDialog */}
        {deleteTarget && (
          <div className="absolute inset-0 z-[70] flex items-center justify-center bg-black/30 p-6">
            <div className="w-full max-w-[320px] rounded-3xl bg-white p-6 shadow-2xl">
              <h3 className="text-xl font-medium text-black">Delete Product</h3>
              <p className="mt-3 text-sm text-black/80">
                Are you sure you want to delete {deleteTarget.name}?
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="rounded-lg px-4 py-2.5 text-sm font-medium transition-colors hover:bg-black/5"
                  style={{ color: COLORS.primary }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  className="rounded-lg px-4 py-2.5 text-sm font-medium transition-colors hover:bg-black/5"
                  style={{ color: COLORS.error }}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Scanner modal (/scanner — returns a barcode to the caller) */}
        {scannerOpen && (
          <div className="absolute inset-0 z-[80] flex flex-col bg-black" data-testid="billing-scanner-modal">
            <AppBar title="Scan Barcode" onBack={() => setScannerOpen(false)} light />
            <div className="relative min-h-0 flex-1">
              <video
                ref={modalVideoRef}
                className="absolute inset-0 h-full w-full object-cover"
                muted
                playsInline
                aria-label="Barcode scanner camera"
              />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div
                  className="relative"
                  style={{ width: 250, height: 250, border: `2px solid ${COLORS.green}` }}
                >
                  <div className="absolute inset-[5px] flex flex-col justify-between">
                    <div className="flex justify-between">
                      <div className="h-[15px] w-[15px] border-2 border-white" />
                      <div className="h-[15px] w-[15px] border-2 border-white" />
                    </div>
                    <div className="flex justify-between">
                      <div className="h-[15px] w-[15px] border-2 border-white" />
                      <div className="h-[15px] w-[15px] border-2 border-white" />
                    </div>
                  </div>
                </div>
              </div>
              <p className="absolute bottom-10 left-0 right-0 text-center text-base text-white">
                Align barcode within frame
              </p>
              {modalCam.status === 'error' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#1E293B] px-8 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#334155]">
                    <VideoOff size={32} className="text-white" />
                  </div>
                  <p className="mt-4 text-base font-bold text-white">
                    {modalCam.status === 'error' ? 'Camera error' : 'Camera is turned off'}
                  </p>
                  <p className="mt-2 text-xs leading-5 text-white/70">
                    {modalCam.status === 'error' && modalCam.errorMessage
                      ? modalCam.errorMessage
                      : 'Turn on your camera to start scanning barcodes and items automatically.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => void modalCam.start()}
                    className="mt-6 flex items-center gap-2 rounded-[20px] px-6 py-3 text-sm font-bold text-white"
                    style={{ backgroundColor: COLORS.primary }}
                  >
                    <Video size={18} />
                    Turn on Camera
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
