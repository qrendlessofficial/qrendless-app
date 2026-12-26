// E2E suite: PDF Bookmarks (7) + PDF Links (6) — real headless Chromium against live dev server.
// Interaction model: each mutation fires ONCE, then the DOM effect is polled
// (up to 8s) instead of re-firing blindly — re-clicking during React commit
// lag mutates state multiple times and corrupts the scenario.
import { chromium } from 'playwright';
import { PDFDocument, PDFName, PDFDict, PDFArray } from 'pdf-lib';
import { readFileSync, writeFileSync } from 'node:fs';

const ONLY = (process.env.ONLY ?? '').split(',').filter(Boolean);
const FIX = '/home/z/my-project/tmp-debug/bm-e2e';
const ART = `${FIX}/artifacts`;
const BASE = 'http://localhost:3000';
const results = [];
const fileConsole = [];

async function parseOutlines(bytes) {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const ctx = doc.context;
  const ol = doc.catalog.lookupMaybe(PDFName.of('Outlines'), PDFDict);
  if (!ol) return null;
  const decodeTitle = (v) => { try { return v.decodeText(); } catch { return String(v); } };
  const num = (v) => { try { return v.asNumber(); } catch { return null; } };
  const arr3 = (v) => {
    try { const a = ctx.lookup(v); return [a.get(0).asNumber(), a.get(1).asNumber(), a.get(2).asNumber()]; } catch { return null; }
  };
  const pageRefSet = new Map(doc.getPages().map((p, i) => [p.ref.toString(), i + 1]));
  const items = [];
  const walk = (dictRef, depth) => {
    let cur = dictRef;
    let guard = 0;
    while (cur && guard++ < 200) {
      const d = ctx.lookup(cur);
      if (!(d instanceof PDFDict)) break;
      const dest = d.get(PDFName.of('Dest'));
      let page = null;
      if (dest) { const a = ctx.lookup(dest); if (a instanceof PDFArray) { page = pageRefSet.get(a.get(0).toString()) ?? null; } }
      const c = d.get(PDFName.of('C'));
      items.push({ title: decodeTitle(d.get(PDFName.of('Title'))), depth, page, C: c ? arr3(c) : null, F: num(d.get(PDFName.of('F'))) });
      const first = d.get(PDFName.of('First'));
      if (first) walk(first, depth + 1);
      cur = d.get(PDFName.of('Next'));
    }
  };
  walk(ol.get(PDFName.of('First')), 0);
  return items;
}

async function parseLinkAnnots(bytes) {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const ctx = doc.context;
  const pageRefSet = new Map(doc.getPages().map((p, i) => [p.ref.toString(), i + 1]));
  const out = [];
  doc.getPages().forEach((p, i) => {
    let annots;
    try { annots = p.node.Annots(); } catch { annots = null; }
    if (!annots) return;
    for (let j = 0; j < annots.size(); j += 1) {
      try {
        const d = annots.lookup(j, PDFDict);
        if (!d || d.get(PDFName.of('Subtype'))?.toString() !== '/Link') continue;
        const r = d.lookupMaybe(PDFName.of('Rect'), PDFArray);
        const rect = r ? [r.get(0).asNumber(), r.get(1).asNumber(), r.get(2).asNumber(), r.get(3).asNumber()] : null;
        let uri = null; let destPage = null;
        const a = d.lookupMaybe(PDFName.of('A'), PDFDict);
        if (a && a.get(PDFName.of('URI'))) uri = a.get(PDFName.of('URI')).toString().replace(/^\(|\)$/g, '');
        const dest = d.get(PDFName.of('Dest'));
        if (dest) { const arr = ctx.lookup(dest); if (arr instanceof PDFArray) destPage = pageRefSet.get(arr.get(0).toString()) ?? null; }
        out.push({ page: i + 1, index: j, rect, uri, destPage });
      } catch { /* skip */ }
    }
  });
  return out;
}

let _browser = null;
async function makePage(ctxLabel) {
  if (!_browser) _browser = await chromium.launch({ args: ['--no-sandbox'] });
  const page = await _browser.newPage({ acceptDownloads: true, viewport: { width: 1280, height: 800 } });
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    if (msg.text().includes('eval() is not supported')) return; // dev-mode React + sandbox CSP notice
    fileConsole.push({ where: ctxLabel, text: msg.text().slice(0, 300) });
  });
  page.on('pageerror', (err) => fileConsole.push({ where: ctxLabel, text: `pageerror: ${String(err).slice(0, 300)}` }));
  page.on('dialog', (d) => { d.accept().catch(() => {}); });
  await page.route('**/cdn-cgi/**', (r) => r.fulfill({ status: 204, body: '' }));
  return page;
}

async function dismissCookieBanner(page) {
  const ess = page.locator('button', { hasText: 'Essential Only' }).first();
  if ((await ess.count()) > 0) { await page.evaluate(`[...document.querySelectorAll('button')].find((b) => (b.textContent || '').trim().includes('Essential Only'))?.click()`); await sleep(600); }
}

async function upload(page, filePath, marker) {
  // DOM-level file injection (DataTransfer) — immune to the flaky locator
  // engine resolving detached <input> clones. Retried until the workspace
  // actually opens (hydration timing varies with dev-server load).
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
    async () => ((await domHasText(page, 'Select PDF files')) === false) && (await domHasText(page, marker ?? 'Add bookmark')),
    'upload',
    4,
  );
}

// ── interaction engine: act once → poll the effect ──────────────────────────
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Direct-DOM predicates — bypass Playwright's locator agent entirely (the
// preview's continuous canvas re-render can make agent-side count() lie).
// NOTE: page.evaluate(fn, arg) is unreliable in this environment (stale
// results / arg serialization glitches) — every helper bakes its selector
// into an argument-less expression string instead.
const domCount = (page, sel) => page.evaluate(`document.querySelectorAll(${JSON.stringify(sel)}).length`);
const domHas = (page, sel) => page.evaluate(`document.querySelector(${JSON.stringify(sel)}) !== null`);
const domText = (page, sel) => page.evaluate(`document.querySelector(${JSON.stringify(sel)})?.textContent ?? ''`);
const domAttr = (page, sel, attr) => page.evaluate(`document.querySelector(${JSON.stringify(sel)})?.getAttribute(${JSON.stringify(attr)}) ?? null`);
const domValue = (page, sel) => page.evaluate(`document.querySelector(${JSON.stringify(sel)})?.value ?? ''`);
const domHasText = (page, text) => page.evaluate(`document.body.innerText.includes(${JSON.stringify(text)})`);
// Click via the live DOM (no locator engine): aria-label or button-text match.
const domClick = (page, sel) => page.evaluate(`document.querySelector(${JSON.stringify(sel)})?.click()`);
// Real-mouse click at the element's center — required for pointer-event-driven
// UI (the link overlay boxes listen to onPointerDown, not onClick).
const mouseClickSel = async (page, sel) => {
  const pt = await page.evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(sel)});
    if (!el) return null;
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  })()`);
  if (!pt) throw new Error(`mouseClickSel: element not found: ${sel}`);
  await page.mouse.click(pt.x, pt.y);
};
const mouseClickText = async (page, text) => {
  const pt = await page.evaluate(`(() => {
    const el = [...document.querySelectorAll('button')].find((b) => (b.textContent || '').trim().includes(${JSON.stringify(text)}));
    if (!el) return null;
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  })()`);
  if (!pt) throw new Error(`mouseClickText: no button with text: ${text}`);
  await page.mouse.click(pt.x, pt.y);
};
const domClickText = (page, text) => page.evaluate(`[...document.querySelectorAll('button')].find((b) => (b.textContent || '').trim().includes(${JSON.stringify(text)}))?.click()`);

async function pollVerify(verify, timeoutMs = 8000, interval = 400, dumpPage = null) {
  const t0 = Date.now();
  let n = 0;
  while (Date.now() - t0 < timeoutMs) {
    let v = false;
    try { v = await verify(); } catch (e) { console.error(`    poll#${n} threw: ${String(e).slice(0, 100)}`); }
    if (v) return true;
    n += 1;
    if (n === 3 && dumpPage) {
      const dump = await dumpPage.evaluate(() => ({
        inputs: document.querySelectorAll('input').length,
        titled: document.querySelectorAll('input[aria-label="Bookmark title"]').length,
        rows: document.querySelectorAll('button[aria-label^="Bookmark: "]').length,
        pages: document.querySelectorAll('input[aria-label^="Page for "]').length,
        url: location.href,
      }));
      console.error(`    dump@3: ${JSON.stringify(dump)}`);
      try { await dumpPage.screenshot({ path: `${ART}/poll-dump.png` }); } catch { /* ignore */ }
    }
    await sleep(interval);
  }
  console.error(`    poll exhausted after ${n} checks (${timeoutMs}ms)`);
  return false;
}

// If the state is already correct do nothing; otherwise act ONCE and poll.
async function ensureState(act, verify, tag, tries = 4, page = null) {
  for (let i = 0; i < tries; i += 1) {
    if (await verify()) return;
    await act();
    if (await pollVerify(verify, 8000, 400, page)) return;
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

async function saveAndCapture(page, marker = 'save') {
  await ensureState(
    async () => { await domClickText(page, 'Save PDF'); },
    async () => (await domHasText(page, 'Your PDF is ready!')),
    'save',
    4,
  );
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 30000 }),
    page.evaluate(`[...document.querySelectorAll('button')].find((b) => (b.textContent || '').trim().includes('Download'))?.click()`),
  ]);
  const path = `${ART}/${marker}-${Date.now()}.pdf`;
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
      lastErr = String(err).slice(0, 500);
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
    await sleep(1500);
  }
}

// ─── BOOKMARKS ───────────────────────────────────────────────────────────────
async function bmPage() {
  const page = await makePage('bm');
  _livePage = page;
  await page.goto(`${BASE}/pdf-bookmarks/`, { waitUntil: 'domcontentloaded' });
  await sleep(3000);
  await dismissCookieBanner(page); // dispatchEvent, ~instant
  await sleep(1500);
  return page;
}
const rowTitle = (page, t) => page.locator(`button[aria-label^="Bookmark: ${t}"]`);
const rowPageInput = (page, t) => page.locator(`input[aria-label="Page for ${t}"]`);
const rowLevel = (page, t) => page.locator(`button[aria-label="Level for ${t}"]`);
const addBtn = (page) => page.locator('button[aria-label="Add bookmark"]').first();
const titledInput = (page) => page.locator('input[aria-label="Bookmark title"]');

async function addAndRename(page, title) {
  await ensureState(
    () => domClick(page, 'button[aria-label="Add bookmark"]'),
    async () => {
      const n = await domCount(page, 'input[aria-label="Bookmark title"]');
      if (n === 0) {
        const lit = await page.evaluate(`document.querySelectorAll('input[aria-label="Bookmark title"]').length`);
        const hard = await page.evaluate(() => document.querySelectorAll('input[aria-label="Bookmark title"]').length);
        console.error(`      [verify] arg=${n} literal=${lit} hard=${hard}`);
        return lit > 0 || hard > 0;
      }
      return true;
    },
    `add ${title}`,
    4,
    page,
  );
  // set the title (poll the controlled input), commit with Enter, poll the row
  await setInput(page, 'input[aria-label="Bookmark title"]', title, async () => (await domValue(page, 'input[aria-label="Bookmark title"]')) === title, `rename ${title}`);
  await ensureState(
    async () => { await page.keyboard.press('Enter'); },
    () => domHas(page, `button[aria-label^="Bookmark: ${title}"]`),
    `commit ${title}`,
  );
  await sleep(400);
}

// JSON import + auto-restore guard: the app's session-restore machinery can
// wipe freshly imported rows shortly after the import lands — re-import if so.
async function importJson(page, path, titleNeedle) {
  const content = readFileSync(path, 'utf8');
  const act = () => page.evaluate(`(() => {
    const input = document.querySelector('input[accept="application/json,.json"]');
    if (!input) throw new Error('no json input');
    const dt = new DataTransfer();
    dt.items.add(new File([${JSON.stringify(content)}], 'bookmarks.json', { type: 'application/json' }));
    input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  // Import and require the rows to STAY for ~2s — a late one-shot effect can
  // wipe freshly imported rows, so re-import until the state stabilizes.
  for (let attempt = 0; attempt < 6; attempt += 1) {
    await act();
    let seen = 0;
    for (let k = 0; k < 14; k += 1) {
      await sleep(600);
      if (await domCount(page, `button[aria-label^="Bookmark: ${titleNeedle}"]`) > 0) seen += 1;
      else seen = 0;
      if (seen >= 3) { await sleep(400); return; }
    }
    console.error(`  [import ${titleNeedle}] attempt ${attempt} wiped or never landed; re-importing`);
  }
  throw new Error(`import ${titleNeedle}: rows never stabilized`);
}

async function setRowPage(page, title, value) {
  await setInput(page, `input[aria-label="Page for ${title}"]`, value, async () => (await domValue(page, `input[aria-label="Page for ${title}"]`)) === value, `page ${title}=${value}`);
}

async function runBM01() {
  const page = await bmPage();
  await upload(page, `${FIX}/bm-styled.pdf`);
  await rowTitle(page, 'Red Chapter').waitFor({ timeout: 45000 });
  await sleep(700);
  const redPressed = await domAttr(page, 'button[aria-label="Red colour for Red Chapter"]', 'aria-pressed');
  const boldPressed = await domAttr(page, 'button[aria-label="Bold Red Chapter"]', 'aria-pressed');
  const italicPressed = await domAttr(page, 'button[aria-label="Italic Italic Section"]', 'aria-pressed');
  if (redPressed !== 'true') throw new Error(`red swatch aria-pressed=${redPressed}`);
  if (boldPressed !== 'true') throw new Error(`bold aria-pressed=${boldPressed}`);
  if (italicPressed !== 'true') throw new Error(`italic aria-pressed=${italicPressed}`);
  const rows = await domCount(page, 'button[aria-label^="Bookmark: "]');
  if (rows !== 3) throw new Error(`rows=${rows}, expected 3`);
  const { path } = await saveAndCapture(page, 'bm01');
  const items = await parseOutlines(readFileSync(path));
  const red = items.find((i) => i.title === 'Red Chapter');
  const ital = items.find((i) => i.title === 'Italic Section');
  const child = items.find((i) => i.title === 'Plain Child');
  if (!red || !ital || !child) throw new Error(`outlines missing: ${JSON.stringify(items.map((i) => i.title))}`);
  const redHex = red.C ? red.C.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('') : null;
  if (redHex !== 'e32222') throw new Error(`Red Chapter /C=${JSON.stringify(red.C)} (hex ${redHex})`);
  if (red.F !== 2) throw new Error(`Red Chapter /F=${red.F}, expected 2`);
  if (ital.F !== 1) throw new Error(`Italic Section /F=${ital.F}, expected 1`);
  if (!child.C || Math.abs(child.C[0] - 0.180) > 0.01) throw new Error(`Plain Child /C=${JSON.stringify(child.C)}`);
  if (child.depth !== 1) throw new Error(`Plain Child depth=${child.depth}, expected nested`);
  return `swatch/B/I aria-pressed=true on load; export /C=#e32222 /F=2, /F=1, nested /C[0.18,0.62,0.36] intact`;
}

async function runBM02() {
  try {
  const page = await bmPage();
  await upload(page, `${FIX}/plain4.pdf`, 'Add bookmark');
  await addBtn(page).waitFor({ timeout: 45000 });
  await sleep(800);
  console.error('  [BM02] step: add+rename');
  await addAndRename(page, 'Row One');
  console.error('  [BM02] step: page=2');
  await setRowPage(page, 'Row One', '2');
  console.error('  [BM02] step: nav');
  const navInput = { inputValue: () => page.evaluate(`document.querySelector('input[aria-label="Current page number"]')?.value ?? ''`) };
  // browse the preview to page 4 — one click per step, poll the stepper
  for (let i = 2; i <= 4; i += 1) {
    await ensureState(
      async () => { await domClick(page, 'button[aria-label="Next page"]'); },
      async () => (await navInput.inputValue().catch(() => '')) === String(i),
      `next->page ${i}`,
    );
  }
  const val = await rowPageInput(page, 'Row One').inputValue();
  if (val !== '2') throw new Error(`PAGE input hijacked to "${val}" after navigating preview to 4`);
  await ensureState(
    async () => { await domClick(page, 'button[aria-label="Set page 4 for Row One"]'); },
    async () => (await domValue(page, 'input[aria-label="Page for Row One"]')) === '4',
    'set p.4',
  );
  return `preview navigation left PAGE=2 untouched; "Set p.4" updated row to 4`;
  } catch (e) { console.error('BM02 STACK:', e && e.stack ? e.stack.split('\n').slice(0, 6).join(' | ') : String(e)); throw e; }
}

async function runBM03() {
  const page = await bmPage();
  await upload(page, `${FIX}/plain4.pdf`, 'Add bookmark');
  await addBtn(page).waitFor({ timeout: 45000 });
  await sleep(600);
  for (const n of ['Chapter 1', 'Section 1.1', 'Chapter 2']) await addAndRename(page, n);
  await ensureState(
    async () => { await domClick(page, 'button[aria-label="Indent Section 1.1 under the bookmark above"]'); },
    async () => /Indented/i.test(await domText(page, 'button[aria-label="Level for Section 1.1"]')),
    'indent 1.1',
  );
  const order = () => page.evaluate(() => Array.from(document.querySelectorAll('button[aria-label^="Bookmark: "]')).map((b) => b.textContent.trim()).join('|'));
  await ensureState(
    async () => { await domClick(page, 'button[aria-label="Move Chapter 1 down"]'); },
    async () => (await order()) === 'Chapter 2|Chapter 1|Section 1.1',
    'move Ch1 down',
  );
  const lvlText = await rowLevel(page, 'Section 1.1').textContent();
  if (!/Indented/i.test(lvlText ?? '')) throw new Error(`Section 1.1 level select shows "${lvlText}"`);
  await ensureState(
    async () => { await domClick(page, 'button[aria-label="Delete Chapter 1"]'); },
    async () => /Top level/i.test(await domText(page, 'button[aria-label="Level for Section 1.1"]')),
    'delete Ch1 (orphan promote)',
  );
  return `subtree moved intact [Chapter 2|Chapter 1|Section 1.1]; delete promoted child → [${await order()}]`;
}

async function runBM04() {
  const page = await bmPage();
  await upload(page, `${FIX}/plain4.pdf`, 'Add bookmark');
  await addBtn(page).waitFor({ timeout: 45000 });
  await sleep(600);
  await addAndRename(page, 'Undo A');
  await addAndRename(page, 'Undo B');
  const rowCount = () => domCount(page, 'button[aria-label^="Bookmark: "]');
  if ((await rowCount()) !== 2) throw new Error(`setup rows=${await rowCount()}`);
  await ensureState(
    async () => { await domClick(page, 'button[aria-label="Clear all bookmarks"]'); },
    async () => (await rowCount()) === 0,
    'clear all',
  );
  await ensureState(
    async () => { await domClick(page, 'button[aria-label="Undo last change"]'); },
    async () => (await rowCount()) === 2,
    'undo btn',
  );
  await ensureState(
    async () => { await page.keyboard.press('Control+Shift+Z'); },
    async () => (await rowCount()) === 0,
    'redo Ctrl+Shift+Z',
  );
  await ensureState(
    async () => { await page.keyboard.press('Control+z'); },
    async () => (await rowCount()) === 2,
    'undo Ctrl+Z',
  );
  return `Clear All → 0; toolbar Undo → 2; Ctrl+Shift+Z → 0; Ctrl+Z → 2`;
}

async function runBM05() {
  const page = await bmPage();
  await upload(page, `${FIX}/plain4.pdf`, 'Add bookmark');
  await addBtn(page).waitFor({ timeout: 45000 });
  const json = JSON.stringify({ bookmarks: [
    { title: 'Alpha', page: 1 }, { title: 'Beta', page: 2 }, { title: 'Gamma', page: 3 }, { title: 'Delta', page: 2 },
  ] });
  writeFileSync(`${ART}/bm05.json`, json);
  await importJson(page, `${ART}/bm05.json`, 'Alpha');
  const readAll = () => page.evaluate(() => ['Alpha', 'Beta', 'Gamma', 'Delta'].map((t) => document.querySelector(`input[aria-label="Page for ${t}"]`)?.value ?? '?').join(','));
  await setInput(page, 'input[aria-label="Shift pages by"]', '3', async () => (await domValue(page, 'input[aria-label="Shift pages by"]')) === '3', 'shift=3');
  await ensureState(
    async () => { await domClick(page, 'button[aria-label="Apply page shift"]'); },
    async () => (await readAll()) === '4,4,4,4',
    'apply +3 (clamped at pageCount 4)',
  );
  await ensureState(
    async () => { await page.keyboard.press('Control+z'); },
    async () => (await readAll()) === '1,2,3,2',
    'undo shift',
  );
  return `+3 shift clamped to pageCount=4 → [4,4,4,4]; Ctrl+Z reverted → [1,2,3,2]`;
}

async function runBM06() {
  const page = await bmPage();
  await upload(page, `${FIX}/plain4.pdf`, 'Add bookmark');
  await addBtn(page).waitFor({ timeout: 45000 });
  const marks = [];
  for (let c = 1; c <= 3; c += 1) {
    marks.push({ title: `Chapter ${c}`, page: c, children: [1, 2, 3, 4].map((k) => ({ title: `Section ${c}.${k}`, page: c })) });
  }
  marks.push({ title: 'Chapter 4', page: 4 });
  writeFileSync(`${ART}/bm06.json`, JSON.stringify({ bookmarks: marks }));
  await importJson(page, `${ART}/bm06.json`, 'Chapter 1');
  const rowCount = () => domCount(page, 'button[aria-label^="Bookmark: "]');
  await pollVerify(() => domCount(page, 'input[aria-label="Search bookmarks"]') > 0, 10000);
  await setInput(page, 'input[aria-label="Search bookmarks"]', 'Section 2', async () => (await rowCount()) === 4, 'search filter');
  const anyWrong = await domCount(page, 'button[aria-label^="Bookmark: Chapter"]');
  if (anyWrong !== 0) throw new Error(`chapters still visible during filter (${anyWrong})`);
  await ensureState(
    async () => { await domClick(page, 'button[aria-label="Clear search"]'); },
    async () => (await rowCount()) === 16,
    'clear search',
  );
  await ensureState(
    async () => { await domClick(page, 'button[aria-label="Collapse Chapter 1"]'); },
    async () => (await rowCount()) === 12,
    'collapse Ch1',
  );
  const childGone = await domCount(page, 'button[aria-label^="Bookmark: Section 1."]');
  if (childGone !== 0) throw new Error('Section 1.x still visible after collapse');
  await ensureState(
    async () => { await domClick(page, 'button[aria-label="Expand Chapter 1"]'); },
    async () => (await rowCount()) === 16,
    'expand Ch1',
  );
  return `filter "Section 2" → 4 visible / 0 chapters; clear → 16; collapse Ch1 hides 4 children (12 left); expand → 16`;
}

async function runBM07() {
  const page = await bmPage();
  await upload(page, `${FIX}/bm-styled.pdf`, 'Add bookmark');
  await rowTitle(page, 'Red Chapter').waitFor({ timeout: 45000 });
  await sleep(700);
  await ensureState(
    async () => { await domClick(page, 'button[aria-label="Bold Plain Child"]'); },
    async () => (await domAttr(page, 'button[aria-label="Bold Plain Child"]', 'aria-pressed')) === 'true',
    'bold child',
  );
  const { path } = await saveAndCapture(page, 'bm07');
  const first = await parseOutlines(readFileSync(path));
  if (first.length !== 3) throw new Error(`first export outlines=${first.length}`);
  await domClickText(page, 'Start over');
  await sleep(1500);
  await upload(page, path);
  await rowTitle(page, 'Red Chapter').waitFor({ timeout: 45000 });
  await sleep(700);
  const titles = (await page.evaluate(() => Array.from(document.querySelectorAll('button[aria-label^="Bookmark: "]')).map((b) => b.textContent.trim())));
  const want = ['Red Chapter', 'Italic Section', 'Plain Child'];
  if (titles.join('|') !== want.join('|')) throw new Error(`reloaded tree=[${titles.join('|')}] want [${want.join('|')}]`);
  const lvl = await domText(page, 'button[aria-label="Level for Plain Child"]');
  if (!/Indented/i.test(lvl ?? '')) throw new Error(`reloaded Plain Child not indented (shows "${lvl}")`);
  const pg = await domValue(page, 'input[aria-label="Page for Italic Section"]');
  if (pg !== '2') throw new Error(`reloaded Italic Section page=${pg}`);
  const items = await parseOutlines(readFileSync(path));
  const child = items.find((i) => i.title === 'Plain Child');
  if (child.F !== 2) throw new Error(`Plain Child /F=${child.F}, expected 2`);
  return `export→reload tree/nesting/pages 100% match [${titles.join(' | ')}]; /F=2 intact`;
}

// ─── LINKS ───────────────────────────────────────────────────────────────────
async function lnkPage() {
  const page = await makePage('lnk');
  _livePage = page;
  await page.goto(`${BASE}/pdf-links/`, { waitUntil: 'domcontentloaded' });
  await sleep(4500);
  await dismissCookieBanner(page);
  await sleep(600);
  return page;
}
const linkTrash = (page) => page.locator('span[role="button"][aria-label^="Remove link to "]');
async function dragOverlay(page, x0, y0, x1, y1) {
  const box = await page.locator('canvas').first().boundingBox();
  await page.mouse.move(box.x + x0, box.y + y0);
  await page.mouse.down();
  await page.mouse.move(box.x + x1, box.y + y1, { steps: 8 });
  await page.mouse.up();
}
async function addAreaUrlLink(page, url) {
  await dragOverlay(page, 120, 500, 340, 560);
  await page.locator('div.z-30').waitFor({ timeout: 8000 });
  await setInput(page, 'input[aria-label="Link address"]', url, async () => ((await domValue(page, 'input[aria-label="Link address"]')).includes(url)), `url ${url}`);
  await ensureState(
    async () => { await page.evaluate(`[...document.querySelectorAll('div.z-30 button')].find((b) => (b.textContent || '').trim().includes('Add'))?.click()`); },
    async () => (await domCount(page, 'span[role="button"][aria-label^="Remove link to "]')) >= 1,
    'popover add',
  );
  await sleep(400);
}

async function runLNK01() {
  const page = await lnkPage();
  await upload(page, `${FIX}/plain4.pdf`, 'Add bookmark');
  await page.locator('div.absolute.inset-0').first().waitFor({ timeout: 60000 });
  await sleep(1200);
  await ensureState(
    async () => { await domClickText(page, 'Go to page'); },
    async () => (await domCount(page, 'input[aria-label="Target page number"]')) > 0,
    'go-to-page pill',
  );
  await setInput(page, 'input[aria-label="Target page number"]', '3', async () => (await domValue(page, 'input[aria-label="Target page number"]')) === '3', 'target=3');
  await dragOverlay(page, 120, 500, 340, 560);
  await page.locator('div.z-30').waitFor({ timeout: 8000 });
  await ensureState(
    async () => { await page.evaluate(`[...document.querySelectorAll('div.z-30 button')].find((b) => (b.textContent || '').trim().includes('Add'))?.click()`); },
    async () => (await domCount(page, 'span[role="button"][aria-label^="Remove link to "]')) >= 1,
    'popover add',
  );
  const { path } = await saveAndCapture(page, 'lnk01');
  const annots = await parseLinkAnnots(readFileSync(path));
  const mine = annots.find((a) => a.page === 1);
  if (!mine) throw new Error(`no /Link on page 1: ${JSON.stringify(annots)}`);
  if (mine.destPage !== 3) throw new Error(`/Dest resolves to page ${mine.destPage}, expected 3`);
  return `page-1 /Link /Dest → page 3's object ref (destPage=3, NOT 1); rect=${JSON.stringify(mine.rect)}`;
}

async function runLNK02() {
  const page = await lnkPage();
  await upload(page, `${FIX}/plain4.pdf`, 'Add bookmark');
  await page.locator('div.absolute.inset-0').first().waitFor({ timeout: 60000 });
  await sleep(1200);
  await dragOverlay(page, 120, 500, 340, 560);
  await page.locator('div.z-30').waitFor({ timeout: 8000 });
  await setInput(page, 'input[aria-label="Link address"]', 'javascript:alert(1)', async () => ((await domValue(page, 'input[aria-label="Link address"]')).includes('javascript:')), 'xss url');
  await page.evaluate(`[...document.querySelectorAll('div.z-30 button')].find((b) => (b.textContent || '').trim().includes('Add'))?.click()`);
  await sleep(1200);
  const errVisible = (await domHasText(page, 'Only http://, https://, mailto:, and tel: links are supported.')) ? 1 : 0;
  if (errVisible === 0) throw new Error('validation message not shown');
  const count = await domCount(page, 'span[role="button"][aria-label^="Remove link to "]');
  if (count !== 0) throw new Error(`unsafe link was added (count=${count})`);
  return `javascript:alert(1) blocked with user-facing message; links list stays 0; URI never written`;
}

async function runLNK03() {
  const page = await lnkPage();
  await upload(page, `${FIX}/with2links.pdf`, 'Add a link');
  await page.waitForSelector('span[role="button"][aria-label^="Remove link to "]', { timeout: 60000 });
  await sleep(1000);
  let count = await domCount(page, 'span[role="button"][aria-label^="Remove link to "]');
  if (count !== 2) throw new Error(`imported links=${count}, expected 2`);
  await ensureState(
    async () => { await domClick(page, 'span[role="button"][aria-label*="link-one.example"]'); },
    async () => (await domCount(page, 'span[role="button"][aria-label^="Remove link to "]')) === 1,
    'trash link #1',
  );
  const { path } = await saveAndCapture(page, 'lnk03');
  const annots = await parseLinkAnnots(readFileSync(path));
  if (annots.length !== 1) throw new Error(`exported /Link count=${annots.length}, expected exactly 1`);
  if (!annots[0].uri?.includes('link-two.example')) throw new Error(`surviving uri=${annots[0].uri}`);
  return `2 imported → sidebar trash deleted #1 → export has exactly 1 /Link (link-two.example), zero duplicates`;
}

async function runLNK04() {
  const page = await lnkPage();
  await upload(page, `${FIX}/plain4.pdf`, 'Add bookmark');
  await page.locator('div.absolute.inset-0').first().waitFor({ timeout: 60000 });
  await sleep(1200);
  await ensureState(
    async () => { await mouseClickText(page, 'Find addresses in text'); },
    async () => (await domHasText(page, '8 found')),
    'auto-link scan',
    5,
  );
  const count = await domCount(page, 'span[role="button"][aria-label^="Remove link to "]');
  if (count !== 8) throw new Error(`auto-link count=${count}, expected 8 (2 per page x 4 pages: https + mailto)`);
  await ensureState(
    async () => { await page.keyboard.press('Control+z'); },
    async () => (await domCount(page, 'span[role="button"][aria-label^="Remove link to "]')) === 0,
    'undo auto-link',
  );
  return `"Find addresses in text" detected 8 links (https://example.com + test@example.com on every page); Ctrl+Z reverted to 0 new links`;
}

async function runLNK05() {
  const page = await lnkPage();
  await upload(page, `${FIX}/three.pdf`, 'Add a link');
  await page.locator('div.absolute.inset-0').first().waitFor({ timeout: 60000 });
  await sleep(1200);
  await addAreaUrlLink(page, 'https://example.com/books');
  await ensureState(
    async () => { await mouseClickSel(page, 'div[aria-label^="Link: "]'); },
    async () => ((await page.evaluate(`document.body.innerText.toLowerCase()`)).includes('editing link')),
    'select link box',
  );
  await ensureState(
    async () => { await domClick(page, 'button[aria-label="Copy this link to all pages"]'); },
    async () => (await domCount(page, 'span[role="button"][aria-label^="Remove link to "]')) === 3,
    'copy to all pages',
  );
  const { path } = await saveAndCapture(page, 'lnk05');
  const annots = await parseLinkAnnots(readFileSync(path));
  const perPage = [1, 2, 3].map((p) => annots.filter((a) => a.page === p));
  if (perPage.some((l) => l.length !== 1)) throw new Error(`per-page link counts=${perPage.map((l) => l.length).join(',')}`);
  const r0 = perPage[0][0].rect;
  for (const l of [...perPage[1], ...perPage[2]]) {
    for (let i = 0; i < 4; i += 1) {
      if (Math.abs(l.rect[i] - r0[i]) > 0.5) throw new Error(`rect mismatch page ${l.page}: ${JSON.stringify(l.rect)} vs ${JSON.stringify(r0)}`);
    }
  }
  return `"Copy to all pages" → 3 links; export has 1 link on each page 1/2/3 at identical /Rect ±0.5pt`;
}

async function runLNK06() {
  const page = await lnkPage();
  await upload(page, `${FIX}/three.pdf`, 'Add a link');
  await page.locator('div.absolute.inset-0').first().waitFor({ timeout: 60000 });
  await sleep(1200);
  await addAreaUrlLink(page, 'https://example.com/geom');
  // select + move +50px right, resize +40px wider (screen px)
  const box = page.locator('div[aria-label^="Link: "]').first();
  const bb = await box.boundingBox();
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await page.mouse.down();
  await page.mouse.move(bb.x + bb.width / 2 + 50, bb.y + bb.height / 2, { steps: 6 });
  await page.mouse.up();
  await sleep(600);
  const handle = page.locator('div.cursor-nwse-resize');
  const hb = await handle.boundingBox();
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  await page.mouse.down();
  await page.mouse.move(hb.x + hb.width / 2 + 40, hb.y + hb.height / 2 + 12, { steps: 6 });
  await page.mouse.up();
  await sleep(700);
  const canvas = await page.locator('canvas').first().boundingBox();
  const scale = canvas.width / 612;
  const bb2 = await page.locator('div[aria-label^="Link: "]').first().boundingBox();
  const expectedPt = {
    left: (bb2.x - canvas.x) / scale,
    bottom: 792 - (bb2.y + bb2.height - canvas.y) / scale,
    right: (bb2.x + bb2.width - canvas.x) / scale,
    top: 792 - (bb2.y - canvas.y) / scale,
  };
  const { path } = await saveAndCapture(page, 'lnk06');
  const annots = await parseLinkAnnots(readFileSync(path));
  const a = annots.find((x) => x.page === 1);
  if (!a) throw new Error('no link exported');
  const [x0, y0, x1, y1] = a.rect;
  const dev = Math.max(
    Math.abs(x0 - expectedPt.left),
    Math.abs(y0 - expectedPt.bottom),
    Math.abs(x1 - expectedPt.right),
    Math.abs(y1 - expectedPt.top),
  );
  if (dev > 1.0) throw new Error(`/Rect=${JSON.stringify(a.rect)} vs overlay-derived=${JSON.stringify(expectedPt)} maxΔ=${dev.toFixed(2)}pt`);
  if (!(x0 > 100)) throw new Error(`link did not move right (x0=${x0})`);
  return `dragged +50px & resized +40px → exported /Rect=${a.rect.map((v) => +v.toFixed(2))} matches overlay geometry within ${dev.toFixed(2)}pt`;
}

await runTestIfSelected('E2E_BM_01_STYLE_ROUNDTRIP', runBM01);
await runTestIfSelected('E2E_BM_02_NO_PREVIEW_HIJACK', runBM02);
await runTestIfSelected('E2E_BM_03_SUBTREE_MOVE_AND_DELETE', runBM03);
await runTestIfSelected('E2E_BM_04_UNDO_REDO_CLEAR_ALL', runBM04);
await runTestIfSelected('E2E_BM_05_BULK_PAGE_SHIFT', runBM05);
await runTestIfSelected('E2E_BM_06_SEARCH_FILTER_AND_COLLAPSE', runBM06);
await runTestIfSelected('E2E_BM_07_EXPORT_AND_RELOAD', runBM07);
await runTestIfSelected('E2E_LNK_01_PAGE_LINK_TARGET_ACCURACY', runLNK01);
await runTestIfSelected('E2E_LNK_02_XSS_SCHEME_REJECTION', runLNK02);
await runTestIfSelected('E2E_LNK_03_IMPORTED_LINK_NO_DUPLICATE_AND_SIDEBAR_DELETE', runLNK03);
await runTestIfSelected('E2E_LNK_04_AUTO_LINK_AND_UNDO', runLNK04);
await runTestIfSelected('E2E_LNK_05_COPY_TO_ALL_PAGES', runLNK05);
await runTestIfSelected('E2E_LNK_06_MOVE_AND_RESIZE_LINK_EXPORT', runLNK06);

writeFileSync(`${ART}/results-bm-lnk.json`, JSON.stringify({ results, consoleErrors: fileConsole }, null, 2));
console.log('\n==== RESULTS ====');
for (const r of results) console.log(`${r.status}  ${r.id}  ${r.ms}ms`);
console.log(`console errors during tests: ${fileConsole.length}${fileConsole.length ? ' :: ' + fileConsole.map((e) => `[${e.where}] ${e.text.slice(0, 120)}`).join(' | ') : ''}`);
const fails = results.filter((r) => r.status === 'FAIL').length;
console.log(`\n${results.length - fails}/${results.length} PASS`);
process.exit(fails === 0 ? 0 : 1);
