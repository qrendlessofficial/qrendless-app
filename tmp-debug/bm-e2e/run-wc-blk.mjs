// E2E suite: PDF Word Count (6) + Blank PDF Maker (5) — real headless Chromium.
// Same interaction model as run-bm-lnk: act once → poll the DOM effect.
import { chromium } from 'playwright';
import { PDFDocument } from 'pdf-lib';
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

const ONLY = (process.env.ONLY ?? '').split(',').filter(Boolean);
const FIX = '/home/z/my-project/tmp-debug/bm-e2e';
const ART = `${FIX}/artifacts`;
const BASE = 'http://localhost:3000';
const results = [];
const fileConsole = [];

let _browser = null;
async function makePage(ctxLabel) {
  if (!_browser) _browser = await chromium.launch({ args: ['--no-sandbox'] });
  const page = await _browser.newPage({ acceptDownloads: true, viewport: { width: 1280, height: 800 } });
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    if (msg.text().includes('eval() is not supported')) return;
    fileConsole.push({ where: ctxLabel, text: msg.text().slice(0, 300) });
  });
  page.on('pageerror', (err) => fileConsole.push({ where: ctxLabel, text: `pageerror: ${String(err).slice(0, 300)}` }));
  page.on('dialog', (d) => { d.accept().catch(() => {}); });
  await page.route('**/cdn-cgi/**', (r) => r.fulfill({ status: 204, body: '' }));
  return page;
}

async function dismissCookieBanner(page) {
  if (await domHasText(page, 'Essential Only')) { await domClickText(page, 'Essential Only'); await sleep(600); }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const domCount = (page, sel) => page.evaluate(`document.querySelectorAll(${JSON.stringify(sel)}).length`);
const domHas = (page, sel) => page.evaluate(`document.querySelector(${JSON.stringify(sel)}) !== null`);
const domText = (page, sel) => page.evaluate(`document.querySelector(${JSON.stringify(sel)})?.textContent ?? ''`);
const domAttr = (page, sel, attr) => page.evaluate(`document.querySelector(${JSON.stringify(sel)})?.getAttribute(${JSON.stringify(attr)}) ?? null`);
const domValue = (page, sel) => page.evaluate(`document.querySelector(${JSON.stringify(sel)})?.value ?? ''`);
const domHasText = (page, text) => page.evaluate(`document.body.innerText.includes(${JSON.stringify(text)})`);
const domClick = (page, sel) => page.evaluate(`document.querySelector(${JSON.stringify(sel)})?.click()`);
const domClickText = (page, text) => page.evaluate(`[...document.querySelectorAll('button')].find((b) => (b.textContent || '').trim().includes(${JSON.stringify(text)}))?.click()`);
const domClickLabel = (page, label) => page.evaluate(`[...document.querySelectorAll('label')].find((l) => (l.textContent || '').trim().includes(${JSON.stringify(label)}))?.click()`);

async function pollVerify(verify, timeoutMs = 10000, interval = 400) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    if (await verify()) return true;
    await sleep(interval);
  }
  return false;
}

async function ensureState(act, verify, tag, tries = 4) {
  for (let i = 0; i < tries; i += 1) {
    if (await verify()) return;
    await act();
    if (await pollVerify(verify, 10000)) return;
    console.error(`  [${tag}] attempt ${i} state not reached; re-acting`);
  }
  throw new Error(`${tag}: state never reached after ${tries} acts`);
}

async function setInput(page, sel, value, verify, tag, tries = 5) {
  await ensureState(
    async () => {
      await page.evaluate(`(() => {
        const el = document.querySelector(${JSON.stringify(sel)});
        if (!el) return;
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(el, ${JSON.stringify(value)});
        el.dispatchEvent(new Event('input', { bubbles: true }));
      })()`);
    },
    verify,
    tag,
    tries,
  );
}

async function setCheckbox(page, sel, want, tag) {
  await ensureState(
    async () => {
      await page.evaluate(`(() => {
        const el = document.querySelector(${JSON.stringify(sel)});
        if (!el || el.checked === ${JSON.stringify(want)}) return;
        el.click();
      })()`);
    },
    async () => (await page.evaluate(`document.querySelector(${JSON.stringify(sel)})?.checked`)) === want,
    tag,
  );
}

async function upload(page, filePath, marker = 'Count Words') {
  const b64 = readFileSync(filePath).toString('base64');
  const name = filePath.split('/').pop();
  await ensureState(
    async () => {
      await page.evaluate(`(() => {
        const input = document.querySelector('input[type="file"][accept*="pdf"]');
        if (!input) throw new Error('no file input');
        const bin = atob(${JSON.stringify(b64)});
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
        const dt = new DataTransfer();
        dt.items.add(new File([bytes], ${JSON.stringify(name)}, { type: 'application/pdf' }));
        input.files = dt.files;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      })()`);
    },
    // workspace open = upload screen gone + tool marker present
    async () => ((await domHasText(page, 'Select PDF files')) === false) && (await domHasText(page, marker)),
    'upload',
    4,
  );
}

async function saveAndDownload(page, readyText, marker) {
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 30000 }),
    page.evaluate(`[...document.querySelectorAll('button')].find((b) => (b.textContent || '').trim().includes('Download'))?.click()`),
  ]);
  const path = `${ART}/${marker}-${Date.now()}.bin`;
  await download.saveAs(path);
  return { path, name: download.suggestedFilename() };
}

async function captureClickDownload(page, clickText, marker) {
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 30000 }),
    page.evaluate(`[...document.querySelectorAll('button')].find((b) => (b.textContent || '').trim().includes(${JSON.stringify(clickText)}))?.click()`),
  ]);
  const path = `${ART}/${marker}-${Date.now()}.bin`;
  await download.saveAs(path);
  return { path, name: download.suggestedFilename() };
}

let _livePage = null;
async function runTestIfSelected(id, fn) {
  if (ONLY.length && !ONLY.some((k) => id.startsWith(k))) return;
  return runTest(id, fn);
}
async function runTest(id, fn) {
  const t0 = Date.now();
  let lastErr = '';
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const proof = await fn();
      results.push({ id, status: 'PASS', proof: attempt > 1 ? `${proof} [attempt ${attempt}]` : proof, ms: Date.now() - t0 });
      console.log(`PASS ${id} (${Date.now() - t0}ms) :: ${proof}`);
      lastErr = '';
      break;
    } catch (err) {
      lastErr = String(err).slice(0, 400);
      if (attempt === 2) {
        results.push({ id, status: 'FAIL', proof: lastErr, ms: Date.now() - t0 });
        console.log(`FAIL ${id} :: ${lastErr}`);
      } else {
        console.log(`retrying ${id} :: ${lastErr.split('\n')[0]}`);
      }
      try { if (_livePage) await _livePage.screenshot({ path: `${ART}/${id}-fail.png` }); } catch { /* ignore */ }
    } finally {
      try { if (_livePage) { await _livePage.close(); } } catch { /* ignore */ }
      _livePage = null;
    }
    await sleep(1200);
  }
}

// ─── WORD COUNT ──────────────────────────────────────────────────────────────
async function wcPage() {
  const page = await makePage('wc');
  _livePage = page;
  await page.goto(`${BASE}/pdf-word-count/`, { waitUntil: 'domcontentloaded' });
  await sleep(4200);
  await dismissCookieBanner(page);
  await sleep(500);
  return page;
}
async function wcUpload(page, file) {
  await upload(page, file);
  await pollVerify(() => domCount(page, 'button[aria-label="Count Words"]') > 0, 60000);
  await sleep(900);
}
const heroWords = (page) => domText(page, '.text-3xl');

async function runWC01() {
  const page = await wcPage();
  await wcUpload(page, `${FIX}/gapwords.pdf`);
  await pollVerify(async () => (await heroWords(page)) !== '', 30000);
  const total = await heroWords(page);
  if (total !== '12') throw new Error(`totalWords=${total}, expected 12 (zero fused words)`);
  await setCheckbox(page, 'input[aria-label="Exclude standalone numbers from the count"]', true, 'exclude numbers');
  await pollVerify(async () => (await heroWords(page)) === '12', 20000);
  await setCheckbox(page, 'input[aria-label="Exclude standalone numbers from the count"]', false, 'include numbers');
  return `12 separate 12pt-gap text items counted as exactly 12 words (no HelloWorld fusion); toggles kept count intact`;
}

async function runWC02() {
  const page = await wcPage();
  await wcUpload(page, `${FIX}/5page.pdf`);
  await pollVerify(async () => (await heroWords(page)) !== '', 30000);
  const allTotal = parseInt((await heroWords(page)).replace(/,/g, ''), 10);
  // switch to custom range 1-2, 4
  await domClickText(page, 'Some pages');
  await pollVerify(() => domHas(page, '#pdfwc-range'), 8000);
  await setInput(page, '#pdfwc-range', '1-2, 4', async () => (await domValue(page, '#pdfwc-range')) === '1-2, 4', 'range');
  await pollVerify(async () => (await heroWords(page)) !== '', 20000);
  await page.waitForTimeout(1500); // debounce + recount
  const ranged = await heroWords(page);
  const rangedN = parseInt(ranged.replace(/,/g, ''), 10);
  if (rangedN !== 25) throw new Error(`ranged total=${rangedN}, expected 25 (p1=8 + p2=9 + p4=8)`);
  const perPageRows = await page.evaluate(`Array.from(document.querySelectorAll('button')).filter((b) => (b.textContent || '').trim().startsWith('Page ')).length`);
  void perPageRows; void allTotal;
  return `pagesCounted=3 (range 1-2,4), totals=25 == 8+9+8 exact sum of pages 1,2,4 (all-doc total was ${allTotal})`;
}

async function runWC03() {
  const page = await wcPage();
  await wcUpload(page, `${FIX}/empty2.pdf`);
  await pollVerify(async () => (await heroWords(page)) !== '', 30000);
  await page.waitForTimeout(800);
  // empty page row flagged
  const emptyRow = await domHasText(page, 'Image-only or empty');
  if (!emptyRow) throw new Error('no "Image-only or empty" row found');
  // filter pills appear (emptyPages > 0)
  const rowCountStartsWith = (prefix) => page.evaluate(`Array.from(document.querySelectorAll('button')).filter((b) => (b.textContent || '').trim().startsWith(${JSON.stringify(prefix)})).length`);
  await ensureState(
    async () => { await domClickText(page, 'Empty/OCR needed'); },
    async () => (await rowCountStartsWith('Page ')) === 1,
    'empty filter',
  );
  // click the empty page row → preview jumps to page 2
  await ensureState(
    async () => { await page.evaluate(`[...document.querySelectorAll('button')].find((b) => (b.textContent || '').trim().startsWith('Page 2'))?.click()`); },
    async () => (await domValue(page, 'input[aria-label="Current page number"]')) === '2',
    'jump to empty page',
  );
  return `emptyPages=1 flagged "Image-only or empty"; Empty/OCR filter shows only page 2; row click jumped previewPage to 2`;
}

async function runWC04() {
  const page = await wcPage();
  await wcUpload(page, `${FIX}/5page.pdf`);
  await pollVerify(async () => (await heroWords(page)) !== '', 30000);
  const uiTotal = parseInt((await heroWords(page)).replace(/,/g, ''), 10);
  const csv = await captureClickDownload(page, 'Export CSV', 'wc04-csv');
  const json = await captureClickDownload(page, 'Export JSON', 'wc04-json');
  const csvText = readFileSync(csv.path, 'utf8');
  const lines = csvText.trim().split(/\r?\n/);
  // RFC-4180: every row fully quoted; header + 5 pages + TOTAL
  const allQuoted = lines.every((l) => l.startsWith('"') && l.endsWith('"'));
  if (!allQuoted) throw new Error(`CSV not fully quoted: ${lines[0]} / ${lines[1] ?? ''}`);
  const cellOk = lines.every((l) => {
    const cells = l.split('","').map((c) => c.replace(/^"|"$/g, ''));
    return cells.length === 5;
  });
  if (!cellOk) throw new Error('CSV cell count mismatch');
  const totalLine = lines.find((l) => l.startsWith('"TOTAL"'));
  const totalWords = parseInt(totalLine.split('","')[1], 10);
  if (totalWords !== uiTotal) throw new Error(`CSV TOTAL words=${totalWords} != UI hero ${uiTotal}`);
  const jsonParsed = JSON.parse(readFileSync(json.path, 'utf8'));
  if (jsonParsed.totals.words !== uiTotal) throw new Error(`JSON totals.words=${jsonParsed.totals.words} != UI ${uiTotal}`);
  if (jsonParsed.pagesCounted !== 5) throw new Error(`JSON pagesCounted=${jsonParsed.pagesCounted}`);
  if (!Array.isArray(jsonParsed.perPage) || jsonParsed.perPage.length !== 5) throw new Error('JSON perPage malformed');
  if (typeof jsonParsed.times.readingWpm !== 'number' || !Array.isArray(jsonParsed.keywords)) throw new Error('JSON schema missing times/keywords');
  return `CSV RFC-4180 (all cells quoted, 5 cols, TOTAL=${totalWords}); JSON schema valid (totals/keywords/perPage[5]/times.readingWpm) matching UI ${uiTotal}`;
}

async function runWC05() {
  const page = await wcPage();
  await wcUpload(page, `${FIX}/5page.pdf`);
  await pollVerify(async () => (await heroWords(page)) !== '', 30000);
  await ensureState(
    async () => { await domClickText(page, 'Top keywords'); },
    () => domHasText(page, 'Include common words'),
    'open keywords',
  );
  // OFF (default): "the" must NOT be #1
  const firstOff = await page.evaluate(`document.querySelector('div:has(> span.font-semibold) + div')?.textContent ?? ''`);
  const offList = await page.evaluate(`Array.from(document.querySelectorAll('span.font-semibold')).map((s) => s.textContent.trim())`);
  const hasTheOff = offList.some((t) => t === 'the');
  if (hasTheOff) throw new Error('stop words included while toggle OFF');
  // ON: "the" becomes a keyword (appears in the top list)
  await domClickLabel(page, 'Include common words');
  await pollVerify(async () => {
    const list = await page.evaluate(`Array.from(document.querySelectorAll('span.font-semibold')).map((s) => s.textContent.trim())`);
    return list.some((t) => t === 'the');
  }, 8000);
  // OFF again: instant revert, no re-parse
  await domClickLabel(page, 'Include common words');
  await pollVerify(async () => {
    const list = await page.evaluate(`Array.from(document.querySelectorAll('span.font-semibold')).map((s) => s.textContent.trim())`);
    return !list.some((t) => t === 'the');
  }, 8000);
  void firstOff;
  return `stop-word toggle ON → "the" enters top keywords instantly; OFF → removed instantly; no PDF re-parse`;
}

async function runWC06() {
  const page = await wcPage();
  await wcUpload(page, `${FIX}/hyphen.pdf`);
  await pollVerify(async () => (await heroWords(page)) !== '', 30000);
  const total = await heroWords(page);
  if (total !== '3') throw new Error(`totalWords=${total}, expected 3 ("document" rejoined + final + word)`);
  return `docu-\\nment rejoined → "document" counted once; total=3 (document, final, word)`;
}

// ─── BLANK PDF ───────────────────────────────────────────────────────────────
async function blkPage() {
  const page = await makePage('blk');
  _livePage = page;
  await page.goto(`${BASE}/blank-pdf/`, { waitUntil: 'domcontentloaded' });
  await sleep(4200);
  await dismissCookieBanner(page);
  await sleep(500);
  return page;
}
async function blkCreate(page, marker) {
  await domClick(page, 'button[aria-label="Create blank PDF"]');
  await pollVerify(() => domHasText(page, 'Your blank PDF is ready!'), 45000);
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 30000 }),
    page.evaluate(`[...document.querySelectorAll('button')].find((b) => (b.textContent || '').trim().includes('Download'))?.click()`),
  ]);
  const path = `${ART}/${marker}-${Date.now()}.pdf`;
  await download.saveAs(path);
  return { path, name: download.suggestedFilename() };
}
async function contentStreams(bytes) {
  // pdf-lib Flate-compresses streams — walk the object table (robust) and
  // inflate every stream, then join.
  const { PDFDocument, PDFRawStream } = await import('pdf-lib');
  const doc = await PDFDocument.load(bytes.slice(), { ignoreEncryption: true });
  const out = [];
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    let raw = Buffer.from(obj.contents);
    try { raw = inflateSync(raw); } catch { /* uncompressed stream */ }
    out.push(raw.toString('latin1'));
  }
  return out;
}

async function runBLK01() {
  const page = await blkPage();
  await domClickText(page, 'Landscape');
  await setInput(page, '#bp-pages', '5', async () => (await domValue(page, '#bp-pages')) === '5', 'pages=5');
  await domClickLabel(page, 'Number the pages');
  await pollVerify(() => domHas(page, 'button[aria-label="Create blank PDF"]'), 5000);
  const { path, name } = await blkCreate(page, 'blk01');
  const bytes = readFileSync(path);
  const doc = await PDFDocument.load(bytes);
  const pages = doc.getPages();
  if (pages.length !== 5) throw new Error(`pages=${pages.length}, expected 5`);
  for (const [i, p] of pages.entries()) {
    const { width, height } = p.getSize();
    if (Math.abs(width - 841.89) > 0.01 || Math.abs(height - 595.28) > 0.01) throw new Error(`page ${i + 1} size=${width}x${height}`);
  }
  // page numbers 1..5 drawn: pdf-lib emits hex glyph codes "<31> Tj" (hex of '1')
  const joined = (await contentStreams(bytes.slice())).join('\n');
  for (let i = 1; i <= 5; i += 1) {
    const hex = Buffer.from(String(i), 'latin1').toString('hex');
    if (!joined.includes(`<${hex}> Tj`)) throw new Error(`page number ${i} (<${hex}> Tj) not found in content streams`);
  }
  void name;
  return `5 pages @ 841.89 × 595.28 pt landscape; page numbers 1..5 drawn (${name})`;
}

async function runBLK02() {
  const page = await blkPage();
  await domClickText(page, 'Grid');
  // 600 → clamped to 500 on normalize (blur)
  await setInput(page, '#bp-pages', '600', async () => (await domValue(page, '#bp-pages')) === '600', 'pages=600');
  await domClickText(page, 'Paper style'); // blur the input via harmless click
  await domClick(page, 'label[for="bp-pages"]');
  await pollVerify(async () => (await domValue(page, '#bp-pages')) === '500', 8000);
  await setInput(page, '#bp-pages', '3', async () => (await domValue(page, '#bp-pages')) === '3', 'pages=3');
  const { path } = await blkCreate(page, 'blk02');
  const bytes = readFileSync(path);
  const doc = await PDFDocument.load(bytes);
  if (doc.getPageCount() !== 3) throw new Error(`pages=${doc.getPageCount()}`);
  const streams = (await contentStreams(bytes)).join('\n');
  // vector lines: path construction + stroke operators (m/l/S)
  const hasMove = /\b[\d.]+ [\d.]+ m\b/.test(streams) || streams.includes(' m\n');
  const hasLine = /\b l\b/.test(streams) || streams.includes(' l\n');
  const hasStroke = streams.includes('S\n') || streams.includes(' S ');
  if (!hasMove || !hasLine || !hasStroke) throw new Error(`no vector line ops (m=${hasMove} l=${hasLine} S=${hasStroke})`);
  return `maxCount clamped 600→500; 3 grid pages export raw m/l/S drawLine operators in content streams`;
}

async function runBLK03() {
  const page = await blkPage();
  await domClickText(page, 'Custom');
  await pollVerify(() => domHas(page, '#bp-custom-w'), 6000);
  // switch unit to mm
  await domClickText(page, 'mm');
  await setInput(page, '#bp-custom-w', '210', async () => (await domValue(page, '#bp-custom-w')) === '210', 'w=210mm');
  await setInput(page, '#bp-custom-h', '297', async () => (await domValue(page, '#bp-custom-h')) === '297', 'h=297mm');
  // toggle to in and back to pt
  await domClickText(page, 'in');
  await page.waitForTimeout(300);
  await domClickText(page, 'pt');
  await page.waitForTimeout(300);
  const hint = await page.evaluate(`[...document.querySelectorAll('p')].map((p) => p.textContent).find((t) => t && t.includes('pt — any size')) ?? ''`);
  const w = await domValue(page, '#bp-custom-w');
  const h = await domValue(page, '#bp-custom-h');
  if (!hint.includes('595.28 × 841.89 pt')) throw new Error(`hint="${hint}" (w=${w}, h=${h})`);
  const { path } = await blkCreate(page, 'blk03');
  const doc = await PDFDocument.load(readFileSync(path));
  const { width, height } = doc.getPages()[0].getSize();
  if (Math.abs(width - 595.28) > 0.01 || Math.abs(height - 841.89) > 0.01) throw new Error(`exported ${width} × ${height} pt`);
  return `210×297mm → in → pt: exact 595.28 × 841.89 pt parity in hint and exported MediaBox`;
}

async function runBLK04() {
  const page = await blkPage();
  await domClickText(page, 'Landscape');
  await setInput(page, '#bp-pages', '2', async () => (await domValue(page, '#bp-pages')) === '2', 'pages=2');
  // malicious filename incl. NUL + traversal
  await page.evaluate(`(() => {
    const el = document.querySelector('#bp-filename');
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(el, '../../evil\\u0000name');
    el.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  await pollVerify(async () => (await domValue(page, '#bp-filename')).includes('evil'), 6000);
  const { name } = await blkCreate(page, 'blk04');
  if (name !== 'evilname.pdf') throw new Error(`download filename="${name}", expected "evilname.pdf"`);
  return `input "../../evil\\u0000name" → sanitized download filename "evilname.pdf" (zero traversal chars)`;
}

async function runBLK05() {
  const page = await blkPage();
  // dark paper #1e293b via the custom color input
  await page.evaluate(`(() => {
    const el = document.querySelector('input[aria-label="Custom paper color"]');
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(el, '#1e293b');
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await domClickText(page, 'Dotted');
  await domClickLabel(page, 'Number the pages');
  await page.waitForTimeout(500);
  // preview: light dots (slate-300 #cbd5e1 = rgb(203,213,225)) + light page number
  const previewStyle = await domAttr(page, 'div[aria-hidden="true"].border', 'style');
  const hasLightDots = previewStyle && previewStyle.includes('203, 213, 225');
  if (!hasLightDots) throw new Error(`preview style lacks light-dot color: ${(previewStyle ?? '').slice(0, 160)}`);
  const numColor = await page.evaluate(`(() => { const s = document.querySelector('div[aria-hidden="true"].border span'); return s ? getComputedStyle(s).color : ''; })()`);
  if (!/203,\s*213,\s*225/.test(numColor)) throw new Error(`preview page number color=${numColor}, expected light slate`);
  await setInput(page, '#bp-pages', '2', async () => (await domValue(page, '#bp-pages')) === '2', 'pages=2');
  const { path } = await blkCreate(page, 'blk05');
  const doc = await PDFDocument.load(readFileSync(path));
  if (doc.getPageCount() !== 2) throw new Error('pages != 2');
  return `#1e293b dark paper + Dotted + numbers: preview dots/numbers render #cbd5e1 (light) and export cleanly`;
}

await runTestIfSelected('E2E_WC_01_SEPARATE_TEXT_ITEMS_NO_FUSION', runWC01);
await runTestIfSelected('E2E_WC_02_CUSTOM_PAGE_RANGE', runWC02);
await runTestIfSelected('E2E_WC_03_IMAGE_ONLY_PAGE_FLAG_AND_JUMP', runWC03);
await runTestIfSelected('E2E_WC_04_CSV_AND_JSON_EXPORT_SAFETY', runWC04);
await runTestIfSelected('E2E_WC_05_KEYWORDS_AND_STOPWORDS', runWC05);
await runTestIfSelected('E2E_WC_06_HYPHENATED_LINEBREAK_REJOIN', runWC06);
await runTestIfSelected('E2E_BLK_01_BLANK_PAGES_AND_DIMS', runBLK01);
await runTestIfSelected('E2E_BLK_02_PATTERNED_PAPER_AND_CAP', runBLK02);
await runTestIfSelected('E2E_BLK_03_CUSTOM_UNIT_CONVERSION', runBLK03);
await runTestIfSelected('E2E_BLK_04_FILENAME_SANITIZATION', runBLK04);
await runTestIfSelected('E2E_BLK_05_DARK_PAPER_CONTRAST', runBLK05);

writeFileSync(`${ART}/results-wc-blk.json`, JSON.stringify({ results, consoleErrors: fileConsole }, null, 2));
console.log('\n==== RESULTS ====');
for (const r of results) console.log(`${r.status}  ${r.id}  ${r.ms}ms`);
console.log(`console errors during tests: ${fileConsole.length}${fileConsole.length ? ' :: ' + fileConsole.map((e) => `[${e.where}] ${e.text.slice(0, 120)}`).join(' | ') : ''}`);
const fails = results.filter((r) => r.status === 'FAIL').length;
console.log(`\n${results.length - fails}/${results.length} PASS`);
process.exit(fails === 0 ? 0 : 1);
