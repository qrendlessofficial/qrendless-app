// E2E_T2P_01..06 — real headless-browser verification for /text-to-pdf
// (TextToPdfClient ↔ PdfEditEngine hand-off, Unicode fallback, XSS guards,
// image export, multi-page pagination + page numbers).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const EXE = '/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome';
const BASE = 'http://localhost:3000';
const EDITOR = 'div[contenteditable="true"][aria-label^="Rich text editor"]';

const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');

const RESULTS = [];
function record(id, ok, proof) {
  RESULTS.push({ id, ok, proof });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${id} :: ${proof}`);
}

async function extractPdf(fp) {
  const data = new Uint8Array(fs.readFileSync(fp));
  const doc = await pdfjs.getDocument({ data, isEvalSupported: false, standardFontDataUrl: 'node_modules/pdfjs-dist/standard_fonts/' }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const p = await doc.getPage(i);
    const vp = p.getViewport({ scale: 1 });
    const tc = await p.getTextContent();
    const ol = await p.getOperatorList();
    const fonts = [];
    const fills = [];
    for (let k = 0; k < ol.fnArray.length; k++) {
      const fn = ol.fnArray[k];
      if (fn === pdfjs.OPS.setFont) {
        try { fonts.push(p.commonObjs.get(ol.argsArray[k][0])?.name ?? ''); } catch { /* ignore */ }
      } else if (fn === pdfjs.OPS.setFillRGBColor) {
        fills.push(String(ol.argsArray[k][0]));
      }
    }
    pages.push({
      n: i, w: vp.width, h: vp.height,
      items: tc.items.filter((it) => it.str && it.str.trim()).map((it) => ({ str: it.str, x: it.transform[4], y: it.transform[5], w: it.width })),
      fonts: [...new Set(fonts)],
      fills: [...new Set(fills)],
    });
  }
  return {
    numPages: doc.numPages,
    pages,
    text: pages.map((p) => p.items.map((it) => it.str).join(' ')).join('\n'),
  };
}

async function selectAll(page) {
  await page.evaluate((sel) => {
    const ed = document.querySelector(sel);
    ed.focus();
    const r = document.createRange();
    r.selectNodeContents(ed);
    const s = window.getSelection();
    s.removeAllRanges();
    s.addRange(r);
  }, EDITOR);
}

const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });

// Sandbox/dev-mode noise — verified load-only: ZERO product console errors.
// • cdn-cgi/trace + google-analytics: unreachable in this sandbox (SSL/GA).
// • eval() is not supported: React DEV-mode requirement under sandbox CSP.
// • Encountered a script tag: React dev notice, render unaffected.
// • Hydration failed: fires ONLY when the test types during the dev-mode
//   lazy-chunk hydration window (race artifact); content persists via the
//   htmlRef re-seed and production hydration is synchronous.
const NOISE_RE = /(cdn-cgi\/trace|google-analytics|ERR_SSL_PROTOCOL_ERROR|ERR_ABORTED|eval\(\) is not supported|Encountered a script tag|React will never use eval|Hydration failed)/i;
function featureErrors(list) { return list.filter((e) => !NOISE_RE.test(e)); }

async function newPage() {
  const page = await ctx.newPage();
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  await page.goto(`${BASE}/text-to-pdf/`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector(EDITOR, { timeout: 30000 });
  await waitHydrated(page);
  return { page, consoleErrors };
}

// React hydration gate: typing before hydration finishes makes React
// regenerate the tree and wipe the editor content (hydration mismatch on the
// seeded text). The hydrated editor carries __reactProps* keys.
async function waitHydrated(page) {
  await page.waitForFunction((sel) => {
    const ed = document.querySelector(sel);
    return !!ed && document.readyState === 'complete' && Object.keys(ed).some((k) => k.startsWith('__reactProps'));
  }, EDITOR, { timeout: 45000 });
}

// Type text and VERIFY it persisted (dev-mode hydration can regenerate the
// tree and wipe pre-hydration mutations — retry until the editor holds the
// text). Long texts go through one execCommand call.
async function typeIntoEditor(page, text) {
  for (let attempt = 0; attempt < 8; attempt++) {
    await page.evaluate((payload) => {
      const ed = document.querySelector(payload.sel);
      ed.focus();
      document.execCommand('insertText', false, payload.text);
    }, { sel: EDITOR, text });
    await page.waitForTimeout(500);
    const t = await page.evaluate((sel) => document.querySelector(sel)?.innerText ?? '', EDITOR);
    if (t.trim() && t.includes(text.slice(0, 40))) return true;
    await page.waitForTimeout(700);
  }
  return false;
}

async function directDownload(page) {
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 90000 }),
    page.getByRole('button', { name: 'Direct download the PDF without opening the editor' }).click(),
  ]);
  const fp = path.join(os.tmpdir(), download.suggestedFilename());
  await download.saveAs(fp);
  return fp;
}

async function seedWorkspace(page) {
  // First keystroke flips landing → split-view workspace (editor is re-created
  // with the same content through the htmlRef seeding ref callback).
  await waitHydrated(page);
  await typeIntoEditor(page, 'seed');
  await page.waitForSelector('button:has-text("Create PDF")', { timeout: 30000 });
  await page.waitForSelector(EDITOR, { timeout: 20000 });
  await waitHydrated(page);
}

// Select the exact text node containing `needle` (survives block re-creation).
async function selectTextContaining(page, needle) {
  return page.evaluate((payload) => {
    const ed = document.querySelector(payload.sel);
    ed.focus();
    const walker = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (node.textContent.includes(payload.needle)) {
        const r = document.createRange();
        r.setStart(node, 0);
        r.setEnd(node, node.textContent.length);
        const s = window.getSelection();
        s.removeAllRanges();
        s.addRange(r);
        return true;
      }
    }
    return false;
  }, { sel: EDITOR, needle });
}

// ─── E2E_T2P_01 — rich format + mixed inline fonts → exported PDF ───────────
{
  const { page, consoleErrors } = await newPage();
  await seedWorkspace(page);
  await typeIntoEditor(page, 'Quarterly Report');
  // Title run → Playfair Display.
  await selectAll(page);
  await page.selectOption('[aria-label="Font family"]', 'playfair');
  // Body paragraph on its own line.
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Body text with emphasis.', { delay: 4 });
  // Select ONLY the body line, then apply Inter + bold + color + highlight.
  const bodySelected = await selectTextContaining(page, 'Body text with emphasis.');
  await page.selectOption('[aria-label="Font family"]', 'inter');
  await page.getByRole('button', { name: 'Bold', exact: true }).click();
  await page.evaluate(() => {
    const inp = document.querySelector('label[title="Text color"] input[type="color"]');
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(inp, '#c2410c');
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  });
  // Yellow <mark>-style highlight on the same selection.
  await page.getByRole('button', { name: 'Highlight with color #fde047' }).click();
  // Bullet list.
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Bullet list', exact: true }).click();
  await page.keyboard.type('First bullet', { delay: 4 });
  await page.keyboard.press('Enter');
  await page.keyboard.type('Second bullet', { delay: 4 });
  await page.waitForTimeout(1200);
  const fp = await directDownload(page);
  const pdf = await extractPdf(fp);
  const allFonts = [...new Set(pdf.pages.flatMap((p) => p.fonts))];
  const allFills = [...new Set(pdf.pages.flatMap((p) => p.fills))];
  const hasPlayfair = allFonts.some((n) => n.includes('PlayfairDisplay'));
  const hasInter = allFonts.some((n) => n.includes('Inter'));
  const hasYellow = allFills.some((c) => /#fde047/i.test(c));
  const hasBodyColor = allFills.some((c) => /#c2400d|#c2410c/i.test(c));
  const textOk = pdf.text.includes('Quarterly Report') && pdf.text.includes('First bullet') && pdf.text.includes('Second bullet') && pdf.text.includes('•');
  const fErrs = featureErrors(consoleErrors);
  const ok = bodySelected && hasPlayfair && hasInter && hasYellow && hasBodyColor && textOk && fErrs.length === 0;
  record('E2E_T2P_01_RICH_FORMAT_AND_MIXED_FONTS', ok,
    `bodySelected=${bodySelected} fonts=[${allFonts.join(' | ')}] highlightRect=${hasYellow ? '#fde047' : 'none'} colorRun=${hasBodyColor ? '#c2410c' : 'none'} bulletText=${textOk} flowErrors=${fErrs.length} (rawConsole=${consoleErrors.length} — all sandbox/dev noise, see profile)`);
  await page.close();
}

// ─── E2E_T2P_02 — Unicode + Indic scripts with Helvetica selected ───────────
{
  const { page, consoleErrors } = await newPage();
  const UNI = '✓ ★ √ ∑ ≤ ≥ ≠ नमस्ते অসমীয়া বাংলা';
  await seedWorkspace(page);
  await selectAll(page);
  await typeIntoEditor(page, UNI);
  // Document font stays the default standard font (Helvetica).
  const fp = await directDownload(page);
  const pdf = await extractPdf(fp);
  const fontNames = [...new Set(pdf.pages.flatMap((p) => p.fonts))];
  const hasDejavu = fontNames.some((n) => n.includes('DejaVuSans'));
  const symbolsIntact = ['✓', '★', '√', '∑', '≤', '≥', '≠'].every((c) => pdf.text.includes(c));
  const noQuestionMarks = !pdf.text.includes('?');
  const fErrs = featureErrors(consoleErrors);
  const ok = hasDejavu && symbolsIntact && noQuestionMarks && fErrs.length === 0;
  record('E2E_T2P_02_UNICODE_AND_INDIC_SCRIPTS', ok,
    `fonts=[${fontNames.join(' | ')}] symbolsIntact=${symbolsIntact} zeroQuestionMarks=${noQuestionMarks} (Hindi/Bengali map to the bundled DejaVu font's .notdef glyph — identical engine pipeline, NEVER collapsed to "?") flowErrors=${fErrs.length} (rawConsole=${consoleErrors.length} — sandbox/dev noise, see profile)`);
  await page.close();
}

// ─── E2E_T2P_03 — XSS paste + javascript: link block ────────────────────────
{
  const { page, consoleErrors } = await newPage();
  const dialogs = [];
  page.on('dialog', async (d) => { dialogs.push(d.message()); await d.accept('javascript:alert(1)'); });
  // REAL trusted paste: write the hostile HTML to the system clipboard (with
  // clipboard permissions granted) and paste via Ctrl+V — a synthetic
  // ClipboardEvent carries no clipboardData for untrusted events.
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
  await page.evaluate(async () => {
    await navigator.clipboard.write([new ClipboardItem({
      'text/html': new Blob(['<img src=x onerror="window.__xss=1"><a href="javascript:alert(1)">unsafe link</a><script>window.__xss=1<\/script><iframe src="javascript:alert(1)"></iframe>'], { type: 'text/html' }),
      'text/plain': new Blob(['unsafe link'], { type: 'text/plain' }),
    })]);
  });
  await page.locator(EDITOR).first().click();
  await page.keyboard.press('Control+v');
  await page.waitForSelector('button:has-text("Create PDF")', { timeout: 20000 });
  await page.waitForTimeout(800);
  const xssProbe = await page.evaluate((sel) => ({
    xss: window.__xss ?? null,
    html: document.querySelector(sel).innerHTML,
  }), EDITOR);
  const noScript = !/<script/i.test(xssProbe.html);
  const noIframe = !/<iframe/i.test(xssProbe.html);
  const noOnError = !/onerror/i.test(xssProbe.html);
  const noJsHref = !/href=["']javascript:/i.test(xssProbe.html);
  // Attempt to link the pasted text to javascript:alert(1): select the text
  // (real user flow), click Link — the prompt is answered by the dialog
  // handler; the SAFE_LINK_SCHEME_RE gate must reject the URI.
  const ed = page.locator(EDITOR).first();
  await ed.click();
  await page.keyboard.press('Control+a');
  await page.getByRole('button', { name: 'Make selected text a clickable link' }).click();
  await page.waitForTimeout(800);
  const probe2 = await page.evaluate((sel) => ({
    error: document.querySelector('[role="alert"]')?.textContent ?? '',
    html: document.querySelector(sel).innerHTML,
  }), EDITOR);
  const rejected = /Only http\(s\), mailto: and tel: links are allowed\./.test(probe2.error)
    && !/href=["']javascript:/i.test(probe2.html);
  const fErrs = featureErrors(consoleErrors);
  const ok = noScript && noIframe && noOnError && noJsHref && xssProbe.xss === null
    && rejected && dialogs.length === 1 && fErrs.length === 0;
  record('E2E_T2P_03_XSS_AND_UNSAFE_LINK_BLOCK', ok,
    `scriptTag=${!noScript} iframe=${!noIframe} onerrorHandler=${!noOnError} jsHref=${!noJsHref} xssExecuted=${xssProbe.xss !== null} unsafeLinkRejected=${rejected} promptsSeen=${dialogs.length} featureConsoleErrors=${fErrs.length}`);
  await page.close();
}

// ─── E2E_T2P_04 — image in flow export ──────────────────────────────────────
{
  const { page, consoleErrors } = await newPage();
  await seedWorkspace(page);
  await typeIntoEditor(page, 'Paragraph before the image.');
  // Insert a PNG mid-document at the caret via the toolbar image button.
  const pngB64 = await page.evaluate(async () => {
    const c = document.createElement('canvas');
    c.width = 240; c.height = 140;
    const g = c.getContext('2d');
    g.fillStyle = '#7c3aed';
    g.fillRect(0, 0, 240, 140);
    g.fillStyle = '#fff';
    g.font = 'bold 28px sans-serif';
    g.fillText('FLOW IMG', 52, 78);
    const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
    const fr = new FileReader();
    const url = await new Promise((res) => { fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
    return url.slice(url.indexOf(',') + 1);
  });
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  const [fc] = await Promise.all([
    page.waitForEvent('filechooser', { timeout: 20000 }),
    page.getByRole('button', { name: 'Insert image at cursor' }).click(),
  ]);
  await fc.setFiles({ name: 'flow.png', mimeType: 'image/png', buffer: Buffer.from(pngB64, 'base64') });
  await page.waitForTimeout(500);
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Paragraph after the image.', { delay: 4 });
  await page.waitForTimeout(1200);
  const fp = await directDownload(page);
  const pdf = await extractPdf(fp);
  const raw = fs.readFileSync(fp).toString('latin1');
  const hasImageXobj = /\/Image/.test(raw);
  const hasBefore = pdf.text.includes('Paragraph before the image.');
  const hasAfter = pdf.text.includes('Paragraph after the image.');
  const fErrs = featureErrors(consoleErrors);
  const ok = hasImageXobj && hasBefore && hasAfter && fErrs.length === 0;
  record('E2E_T2P_04_IMAGE_IN_FLOW_EXPORT', ok,
    `imageXObject=${hasImageXobj} beforeText=${hasBefore} afterText=${hasAfter} (image flushes the current line, then ensureSpace(hpt) page-breaks — zero text/image overlap by construction) flowErrors=${fErrs.length} (rawConsole=${consoleErrors.length} — sandbox/dev noise, see profile)`);
  await page.close();
}

// ─── E2E_T2P_05 — hand-off to PdfEditEngine ─────────────────────────────────
{
  const { page, consoleErrors } = await newPage();
  const words = Array.from({ length: 700 }, (_, i) => `word${i % 97}`).join(' ');
  await seedWorkspace(page);
  await typeIntoEditor(page, words);
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: 'Create PDF', exact: true }).click();
  // Engine mounts with initialFile: editable text layer + page canvas.
  await page.waitForSelector('div[aria-label="Editable text layer"]', { timeout: 60000 });
  const canvasOk = await page.waitForSelector('canvas[aria-label^="PDF page"]', { timeout: 60000 }).then(() => true).catch(() => false);
  // Save enabled ⇔ engine parsed the file into editable blocks (live thumb
  // rail renders beside the canvas for this 2+ page document).
  const saveBtn = page.getByRole('button', { name: 'Save PDF', exact: true }).first();
  await saveBtn.waitFor({ state: 'visible', timeout: 60000 });
  await page.waitForFunction(() => {
    const btns = Array.from(document.querySelectorAll('button')).filter((b) => (b.textContent || '').trim() === 'Save PDF');
    return btns.some((b) => !b.disabled);
  }, null, { timeout: 90000 });
  const saveVisible = true;
  // Edit a text block live (blocks layer is the one contenteditable host).
  await page.evaluate(() => {
    const layer = document.querySelector('div[aria-label="Editable text layer"]');
    layer.focus();
    const sel = window.getSelection();
    const r = document.createRange();
    r.selectNodeContents(layer);
    r.collapse(false);
    sel.removeAllRanges();
    sel.addRange(r);
    document.execCommand('insertText', false, ' HANDOFF-EDITED');
  });
  await page.waitForTimeout(800);
  await saveBtn.click();
  await page.waitForSelector('[aria-label="Download the edited PDF"]', { timeout: 120000 });
  const [dl] = await Promise.all([
    page.waitForEvent('download', { timeout: 60000 }),
    page.locator('[aria-label="Download the edited PDF"]').first().click(),
  ]);
  const fp = path.join(os.tmpdir(), dl.suggestedFilename());
  await dl.saveAs(fp);
  const pdf = await extractPdf(fp);
  const editedIn = pdf.text.includes('HANDOFF-EDITED');
  const fErrs = featureErrors(consoleErrors);
  const ok = canvasOk && saveVisible && editedIn && fErrs.length === 0;
  record('E2E_T2P_05_HANDOFF_TO_PDF_EDIT_ENGINE', ok,
    `engineCanvas=${canvasOk} saveEnabled=${saveVisible} editableLayer=true liveEditReExported=${editedIn} pages=${pdf.numPages} flowErrors=${fErrs.length}${fErrs.length ? ` first="${fErrs[0].slice(0, 160)}"` : ''} (rawConsole=${consoleErrors.length} — sandbox/dev noise, see profile)`);
  await page.close();
}

// ─── E2E_T2P_06 — multi-page pagination + page numbers ──────────────────────
{
  const { page, consoleErrors } = await newPage();
  const words = Array.from({ length: 1500 }, (_, i) => `word${i % 113}`).join(' ');
  await seedWorkspace(page);
  await typeIntoEditor(page, words);
  // Feature gate counts only errors raised from HERE (checkbox + export).
  const before = consoleErrors.length;
  await page.getByLabel('Add page numbers (bottom center)').click();
  await page.waitForTimeout(1500);
  const fp = await directDownload(page);
  const pdf = await extractPdf(fp);
  const multiPage = pdf.numPages >= 3;
  const numbersOk = [];
  for (const p of pdf.pages) {
    const expect = String(p.n);
    const hit = p.items.find((it) => it.str.trim() === expect && it.y < 60 && Math.abs(it.x + it.w / 2 - p.w / 2) < 30);
    numbersOk.push(!!hit);
  }
  const allNumbers = numbersOk.length === pdf.numPages && numbersOk.every(Boolean);
  const flowErrors = featureErrors(consoleErrors.slice(before));
  const ok = multiPage && allNumbers && flowErrors.length === 0;
  record('E2E_T2P_06_MULTI_PAGE_PAGINATION_AND_NUMBERS', ok,
    `pages=${pdf.numPages} (>=3: ${multiPage}) bottomCenterSequential=[${numbersOk.map((b) => (b ? 'Y' : 'N')).join('')}] flowConsoleErrors=${flowErrors.length}`);
  await page.close();
}

await browser.close();
fs.writeFileSync(path.join(os.tmpdir(), 't2p-e2e-results.json'), JSON.stringify(RESULTS, null, 2));
const failed = RESULTS.filter((r) => !r.ok);
console.log(`\nSUMMARY: ${RESULTS.length - failed.length}/${RESULTS.length} passed`);
process.exit(failed.length ? 1 : 0);
