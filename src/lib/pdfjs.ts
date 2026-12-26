/**
 * Central pdf.js loader — ONE import path for every PDF tool.
 *
 * Why this exists (2026 mobile audit):
 * 1. Older mobile browsers (iOS Safari 14.4-17.3, Chrome 74-118, Firefox 90-120)
 *    cannot run pdf.js 6.x as-is: it calls Promise.withResolvers(),
 *    structuredClone(), Object.hasOwn(), Array.prototype.at() and
 *    String.prototype.matchAll(), which are missing there. Parsing then dies
 *    with confusing engine errors ("... is not defined") that tools surfaced as
 *    "Could not read that PDF — damaged or password-protected" for perfectly
 *    valid files. ensurePdfCompat() installs guarded polyfills BEFORE the
 *    library loads so the same bundle runs everywhere.
 * 2. GlobalWorkerOptions.workerSrc is assigned exactly once, centrally —
 *    previously ~72 call sites each set their own copy.
 * 3. The module promise is cached so repeated dynamic imports across tool
 *    components reuse one loaded copy (no duplicate work).
 */

type PdfjsModule = typeof import('pdfjs-dist');

/** Subset of pdf.js DocumentInitParameters this loader injects defaults into. */
type DocumentInitParamsLike = {
  url?: string;
  wasmUrl?: string;
  cMapUrl?: string;
  cMapPacked?: boolean;
  standardFontDataUrl?: string;
  iccUrl?: string;
  [key: string]: unknown;
};

let compatApplied = false;
let modPromise: Promise<PdfjsModule> | null = null;

const MODERN_WORKER = '/pdf-worker.min.mjs';

/* ── structuredClone fallback (Safari < 15.4, Chrome < 98) ──────────────────
 * Synchronous deep clone covering the structured-clone types pdf.js actually
 * passes: plain objects, arrays, Map, Set, Date, RegExp, ArrayBuffer and all
 * TypedArray/DataView views. Class instances lose their prototype (they clone
 * as plain objects) and non-cloneable hosts like ImageBitmap clone as empty
 * objects — same best-effort level as a JSON round-trip, without corrupting
 * typed arrays. Transfer options are accepted but cannot detach synchronously;
 * pdf.js only transfers buffers it no longer needs, so cloning without detach
 * is safe. */
function cloneValue(value: unknown, seen: Map<unknown, unknown>): unknown {
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value)) return seen.get(value);
  if (value instanceof Date) return new Date(value.getTime());
  if (value instanceof RegExp) return new RegExp(value.source, value.flags);
  if (value instanceof ArrayBuffer) {
    const out = value.slice(0);
    seen.set(value, out);
    return out;
  }
  if (ArrayBuffer.isView(value)) {
    const src = value as ArrayBufferView;
    const buf = (src.buffer as ArrayBuffer).slice(0);
    const Ctor = src.constructor as new (b: ArrayBuffer, o: number, l: number) => ArrayBufferView;
    const out = new Ctor(buf, src.byteOffset, 'length' in src ? (src as { length: number }).length : (src as DataView).byteLength);
    seen.set(value, out);
    return out;
  }
  if (value instanceof Map) {
    const out = new Map<unknown, unknown>();
    seen.set(value, out);
    for (const [k, v] of value) out.set(cloneValue(k, seen), cloneValue(v, seen));
    return out;
  }
  if (value instanceof Set) {
    const out = new Set<unknown>();
    seen.set(value, out);
    for (const v of value) out.add(cloneValue(v, seen));
    return out;
  }
  if (Array.isArray(value)) {
    const out: unknown[] = [];
    seen.set(value, out);
    for (let i = 0; i < value.length; i++) out[i] = cloneValue(value[i], seen);
    return out;
  }
  const out: Record<string, unknown> = {};
  seen.set(value, out);
  for (const key of Object.keys(value as Record<string, unknown>)) {
    out[key] = cloneValue((value as Record<string, unknown>)[key], seen);
  }
  return out;
}

function structuredCloneFallback<T>(value: T, options?: { transfer?: Transferable[] }): T {
  void options?.transfer; // accepted, cannot detach synchronously — see block comment
  return cloneValue(value, new Map()) as T;
}

function atImpl<T>(this: ArrayLike<T> & { length: number }, n: number): T | undefined {
  const len = this.length;
  let i = Math.trunc(n) || 0;
  if (i < 0) i += len;
  if (i < 0 || i >= len) return undefined;
  return this[i];
}

/** Install polyfills for every engine feature pdf.js 6.x requires. Idempotent. */
function ensurePdfCompat(): void {
  if (compatApplied) return;
  compatApplied = true;

  // Promise.withResolvers — ES2024 (Safari < 17.4, Chrome < 119, Firefox < 121).
  if (typeof Promise.withResolvers !== 'function') {
    const withResolvers = function withResolvers<T>() {
      let resolve!: (value: T | PromiseLike<T>) => void;
      let reject!: (reason?: unknown) => void;
      const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
      return { promise, resolve, reject };
    };
    Object.defineProperty(Promise, 'withResolvers', {
      value: withResolvers, writable: true, configurable: true, enumerable: false,
    });
  }

  // structuredClone — Baseline 2022 (Safari < 15.4, Chrome < 98).
  if (typeof globalThis.structuredClone !== 'function') {
    Object.defineProperty(globalThis, 'structuredClone', {
      value: structuredCloneFallback, writable: true, configurable: true, enumerable: false,
    });
  }

  // Object.hasOwn — ES2022 (Safari < 15.4, Chrome < 93).
  if (typeof Object.hasOwn !== 'function') {
    Object.defineProperty(Object, 'hasOwn', {
      value: (o: object, k: PropertyKey): boolean => Object.prototype.hasOwnProperty.call(o, k),
      writable: true, configurable: true,
    });
  }

  // Array.prototype.at / String.prototype.at — ES2022 (Safari < 14.4).
  if (typeof Array.prototype.at !== 'function') {
    Object.defineProperty(Array.prototype, 'at', {
      value: atImpl, writable: true, configurable: true, enumerable: false,
    });
  }
  if (typeof String.prototype.at !== 'function') {
    Object.defineProperty(String.prototype, 'at', {
      value: atImpl, writable: true, configurable: true, enumerable: false,
    });
  }

  // String.prototype.matchAll — ES2020 (Safari < 13).
  if (typeof String.prototype.matchAll !== 'function') {
    Object.defineProperty(String.prototype, 'matchAll', {
      value: function matchAll(this: string, re: RegExp): IterableIterator<RegExpMatchArray> {
        const flags = re.flags.includes('g') ? re.flags : re.flags + 'g';
        const rx = new RegExp(re.source, flags);
        // eslint-disable-next-line @typescript-eslint/no-this-alias -- `this` must be captured: it is unavailable inside the iterator methods below
        const str = this;
        let done = false;
        const iterator: IterableIterator<RegExpMatchArray> = {
          next(): IteratorResult<RegExpMatchArray> {
            if (done) return { done: true, value: undefined };
            const m = rx.exec(str);
            if (!m) { done = true; return { done: true, value: undefined }; }
            return { done: false, value: m };
          },
          [Symbol.iterator](): IterableIterator<RegExpMatchArray> { return iterator; },
        };
        return iterator;
      },
      writable: true, configurable: true, enumerable: false,
    });
  }

  // Array.prototype.findLast / findLastIndex — ES2023 (Safari < 15.4, Chrome < 97).
  // pdf.js 6.x uses findLast in its URL filename-extraction helper.
  if (typeof Array.prototype.findLast !== 'function') {
    Object.defineProperty(Array.prototype, 'findLast', {
      value: function findLast<T>(this: T[], predicate: (v: T, i: number, a: T[]) => unknown, thisArg?: unknown): T | undefined {
        for (let i = this.length - 1; i >= 0; i--) {
          if (predicate.call(thisArg, this[i], i, this)) return this[i];
        }
        return undefined;
      },
      writable: true, configurable: true, enumerable: false,
    });
  }
  if (typeof Array.prototype.findLastIndex !== 'function') {
    Object.defineProperty(Array.prototype, 'findLastIndex', {
      value: function findLastIndex<T>(this: T[], predicate: (v: T, i: number, a: T[]) => unknown, thisArg?: unknown): number {
        for (let i = this.length - 1; i >= 0; i--) {
          if (predicate.call(thisArg, this[i], i, this)) return i;
        }
        return -1;
      },
      writable: true, configurable: true, enumerable: false,
    });
  }

  /* ── Map / WeakMap upserts — ES2025 (Stage 3→4 proposal, pdf.js 6.x hard
   * requirement) ──
   * pdf.js 6.x's PDFPageProxy schedules every internal call through
   *   this.#methodPromises.getOrInsertComputed(name, ...)
   * (Map.prototype.getOrInsert / getOrInsertComputed + the WeakMap twins).
   * The core-js LEGACY build polyfills them, but the MODERN build (what this
   * loader imports) expects them natively — and they are still missing in
   * several current engines (verified: Chrome-for-Testing 143, Firefox ≤144).
   * Without them every renderPage/getTextContent call dies with
   * "getOrInsertComputed is not a function" and PDF tools show empty pages.
   * Semantics per the upsert proposal: has→get, else set(key, value) and
   * return it; -0 keys canonicalize to +0 on Map (not WeakMap); the computed
   * variant validates the callback and passes the key to it. */
  {
    const mapProto = Map.prototype as unknown as Record<string, unknown>;
    const weakMapProto = WeakMap.prototype as unknown as Record<string, unknown>;
    if (typeof mapProto.getOrInsert !== 'function') {
      Object.defineProperty(Map.prototype, 'getOrInsert', {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- ES2025 method absent from the TS lib target
        value: function (this: Map<unknown, unknown>, key: any, value: any) {
          if (this.has(key)) return this.get(key);
          if (key === 0 && 1 / key === -Infinity) key = 0; // -0 → +0
          this.set(key, value);
          return value;
        },
        writable: true, configurable: true, enumerable: false,
      });
    }
    if (typeof mapProto.getOrInsertComputed !== 'function') {
      Object.defineProperty(Map.prototype, 'getOrInsertComputed', {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- ES2025 method absent from the TS lib target
        value: function (this: Map<unknown, unknown>, key: any, callbackfn: (k: any) => any) {
          if (typeof callbackfn !== 'function') throw new TypeError(`${typeof callbackfn} is not a function`);
          if (this.has(key)) return this.get(key);
          if (key === 0 && 1 / key === -Infinity) key = 0; // -0 → +0
          const value = callbackfn(key);
          this.set(key, value);
          return value;
        },
        writable: true, configurable: true, enumerable: false,
      });
    }
    if (typeof weakMapProto.getOrInsert !== 'function') {
      Object.defineProperty(WeakMap.prototype, 'getOrInsert', {
        value: function (this: WeakMap<object, unknown>, key: object, value: unknown) {
          if (this.has(key)) return this.get(key);
          this.set(key, value);
          return value;
        },
        writable: true, configurable: true, enumerable: false,
      });
    }
    if (typeof weakMapProto.getOrInsertComputed !== 'function') {
      Object.defineProperty(WeakMap.prototype, 'getOrInsertComputed', {
        value: function (this: WeakMap<object, unknown>, key: object, callbackfn: (k: object) => unknown) {
          if (typeof callbackfn !== 'function') throw new TypeError(`${typeof callbackfn} is not a function`);
          if (this.has(key)) return this.get(key);
          const value = callbackfn(key);
          this.set(key, value);
          return value;
        },
        writable: true, configurable: true, enumerable: false,
      });
    }
  }
}

/**
 * Load pdf.js once with compatibility polyfills applied and the worker URL
 * assigned. Every PDF tool must use this instead of importing 'pdfjs-dist'
 * directly, so old mobile browsers get the same working experience.
 */
export function loadPdfjs(): Promise<PdfjsModule> {
  if (!modPromise) {
    modPromise = (async () => {
      ensurePdfCompat();
      const mod = await import('pdfjs-dist');
      if (mod.GlobalWorkerOptions) {
        mod.GlobalWorkerOptions.workerSrc = MODERN_WORKER;
      }
      /* ── Self-hosted data assets (CSP audit 2026-12) ──────────────────────
       * pdf.js 6.x loads four external data classes on demand, ALL of which
       * were previously unconfigured. Real failures this caused (verified):
       *   • wasmUrl   → JPEG2000 (JPX) images: "Ensure that the wasmUrl API
       *                 parameter is provided" → broken/blank images in every
       *                 PDF tool. Same class: JBIG2 fax-scan images, QCMS ICC.
       *   • cMapUrl   → CJK PDFs rendered with wrong/missing glyphs.
       *   • standardFontDataUrl → standard-14-font PDFs fell back to wrong
       *                 metrics (text metrics/measurements drift).
       * All four asset sets are now vendored to same-origin static paths
       * (public/wasm, /cmaps, /standard_fonts, /iccs — copied from
       * pdfjs-dist), so every getDocument() call site (~72) gets them with
       * ZERO per-call-site changes: getDocument is wrapped once, centrally.
       * An explicit value passed by a call site always wins (no override). */
      const rawGetDocument = mod.getDocument.bind(mod);
      const wrappedGetDocument = ((src?: DocumentInitParamsLike | string) => {
        const params: DocumentInitParamsLike =
          typeof src === 'string' ? { url: src } : { ...src };
        if (!params.wasmUrl) params.wasmUrl = '/wasm/';
        if (!params.cMapUrl) params.cMapUrl = '/cmaps/';
        if (params.cMapPacked === undefined) params.cMapPacked = true;
        if (!params.standardFontDataUrl) params.standardFontDataUrl = '/standard_fonts/';
        if (!params.iccUrl) params.iccUrl = '/iccs/';
        return rawGetDocument(params as Parameters<typeof rawGetDocument>[0]);
      }) as typeof mod.getDocument;
      // ESM module namespaces are frozen — `mod.getDocument = …` would throw.
      // Return a shallow copy carrying the wrapped getDocument instead; all
      // other exports (incl. the shared GlobalWorkerOptions object) keep
      // their identity, so call sites see one consistent module.
      return { ...mod, getDocument: wrappedGetDocument } as PdfjsModule;
    })();
    modPromise.catch(() => { modPromise = null; }); // allow retry after a failure
  }
  return modPromise;
}
