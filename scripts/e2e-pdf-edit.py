#!/usr/bin/env python3
"""
REAL-BROWSER E2E verification gate for the /pdf-edit engine (NO MOCKS).

Runs 6 scenarios against the live dev server with real PDF uploads, real DOM
bounding-box intersection checks, real pixel checks on the thumbnail rail and
a real pdf-lib/pdf.js binary verification of the exported PDF.

Usage: /home/z/.venv/bin/python scripts/e2e-pdf-edit.py [--headless]
Exit code 0 only when EVERY assertion passes.
"""
import json
import re
import subprocess
import sys
import time

from playwright.sync_api import sync_playwright

BASE = "http://localhost:3000/pdf-edit/"
FIX_MULTI = "/tmp/e2e-fixture-multi.pdf"
FIX_2PAGE = "/tmp/e2e-fixture-2page.pdf"
IMG = "/tmp/e2e-image.png"
EXPORT = "/tmp/e2e-export.pdf"

results = []
console_errors = []
# Environment noise (NOT engine errors): external analytics SSL failures and
# the Next.js dev-mode eval() notice. Everything else counts against the gate.
ENV_NOISE = ("ERR_SSL_PROTOCOL_ERROR", "eval() is not supported", "ERR_BLOCKED_BY_CSP",
             "violates the following Content Security Policy")


def engine_errors():
    return [e for e in console_errors if not any(n in e for n in ENV_NOISE)]


def report(name, ok, detail=""):
    results.append((name, ok, detail))
    print(f"[{'PASS' if ok else 'FAIL'}] {name}" + (f" — {detail}" if detail else ""))


class T:
    def __init__(self, pw, headless=True):
        self.browser = pw.chromium.launch(headless=headless, args=["--force-device-scale-factor=1"])
        self.ctx = self.browser.new_context(viewport={"width": 1440, "height": 900})
        self.page = self.ctx.new_page()
        self.page.on("console", self._console)
        self.page.on("pageerror", self._pageerror)

    def _console(self, msg):
        if msg.type == "error":
            console_errors.append(msg.text)

    def _pageerror(self, err):
        console_errors.append(f"pageerror: {err}")

    def goto(self):
        self.page.goto(BASE, wait_until="load", timeout=60000)
        # wait for React hydration (file-input onChange needs it attached)
        self.page.wait_for_selector('input[type="file"]', state="attached", timeout=30000)
        self.page.wait_for_timeout(2500)

    def upload(self, path):
        self.page.locator('input[type="file"][accept="application/pdf,.pdf"]').first.set_input_files(path)
        self.page.wait_for_selector("[data-notepad-block]", state="visible", timeout=30000)
        self.page.wait_for_timeout(700)

    def ppt(self):
        return self.page.evaluate(
            "() => { const el = document.querySelector('div.relative.m-auto');"
            " return el ? el.getBoundingClientRect().width / 612 : 0; }"
        )

    def block_rects(self):
        return self.page.evaluate(
            "() => Array.from(document.querySelectorAll('.notepad-block')).map(el => {"
            " const r = el.getBoundingClientRect();"
            " return { x: r.x, y: r.y, w: r.width, h: r.height,"
            " bottom: r.bottom, top: r.top, left: r.left, right: r.right,"
            " text: el.innerText || '' }; })"
        )

    def page_box_rect(self):
        return self.page.evaluate(
            "() => { const el = document.querySelector('div.relative.m-auto');"
            " if (!el) return null; const r = el.getBoundingClientRect();"
            " return { x: r.x, y: r.y, w: r.width, h: r.height, bottom: r.bottom, right: r.right }; }"
        )

    def insert_image(self, path):
        self.page.locator('input[type="file"][accept*="image/"]').last.set_input_files(path)
        self.page.wait_for_selector("[data-stage-image]", state="visible", timeout=20000)
        self.page.wait_for_timeout(500)

    def image_rect(self):
        return self.page.evaluate(
            "() => { const el = document.querySelector('[data-stage-image]');"
            " if (!el) return null; const r = el.getBoundingClientRect();"
            " return { x: r.x, y: r.y, w: r.width, h: r.height,"
            " bottom: r.bottom, top: r.top, left: r.left, right: r.right }; }"
        )

    def select_image(self):
        r = self.image_rect()
        self.page.mouse.click(r["x"] + r["w"] / 2, r["y"] + r["h"] / 2)
        self.page.wait_for_timeout(350)

    def move_image_to_pt(self, tx_pt, ty_pt):
        p = self.ppt()
        # coarse drags (mouse) — up to 3 attempts — then fine arrow-key nudges
        for attempt in range(3):
            r = self.image_rect()
            if abs(r["x"] / p - tx_pt) < 8 and abs(r["y"] / p - ty_pt) < 8:
                break
            cx = r["x"] + r["w"] / 2
            cy = r["y"] + r["h"] / 2
            target_cx = tx_pt * p + r["w"] / 2
            target_cy = ty_pt * p + r["h"] / 2
            self.page.mouse.move(cx, cy)
            self.page.mouse.down()
            self.page.mouse.move(target_cx, target_cy, steps=24)
            self.page.mouse.move(target_cx, target_cy)  # settle
            self.page.mouse.up()
            self.page.wait_for_timeout(450)
        # fine correction in pt (dx>0 → target is to the RIGHT → ArrowRight)
        for _ in range(240):
            r = self.image_rect()
            dx_pt = (tx_pt * p - r["x"]) / p
            dy_pt = (ty_pt * p - r["y"]) / p
            if abs(dx_pt) < 1 and abs(dy_pt) < 1:
                break
            if abs(dx_pt) >= 1:
                if abs(dx_pt) > 10:
                    self.page.keyboard.press("Shift+ArrowRight" if dx_pt > 0 else "Shift+ArrowLeft")
                else:
                    self.page.keyboard.press("ArrowRight" if dx_pt > 0 else "ArrowLeft")
            if abs(dy_pt) >= 1:
                if abs(dy_pt) > 10:
                    self.page.keyboard.press("Shift+ArrowDown" if dy_pt > 0 else "Shift+ArrowUp")
                else:
                    self.page.keyboard.press("ArrowDown" if dy_pt > 0 else "ArrowUp")
            self.page.wait_for_timeout(30)
        self.page.wait_for_timeout(400)
        r = self.image_rect()
        return ((r["x"] / p - tx_pt), (r["y"] / p - ty_pt))

    def resize_image_to_pt(self, tw_pt, th_pt):
        p = self.ppt()
        r = self.image_rect()
        handle = self.page.evaluate(
            "() => { const img = document.querySelector('[data-stage-image]');"
            " const hs = Array.from(img.children).filter(c => c.tagName === 'DIV' && (c.style.cursor||'').includes('resize'));"
            " let best = null;"
            " for (const h of hs) { const hr = h.getBoundingClientRect();"
            "  if (!best || (hr.left + hr.top) > (best.left + best.top)) best = {x: hr.x + hr.width/2, y: hr.y + hr.height/2}; }"
            " return best; }"
        )
        self.page.keyboard.down("Shift")
        self.page.mouse.move(handle["x"], handle["y"])
        self.page.mouse.down()
        self.page.mouse.move(handle["x"] + (tw_pt * p - r["w"]), handle["y"] + (th_pt * p - r["h"]), steps=12)
        self.page.mouse.up()
        self.page.keyboard.up("Shift")
        self.page.wait_for_timeout(500)

    def thumbs_count(self):
        return self.page.locator('[role="navigation"][aria-label="PDF pages"] button').count()

    def wait_thumbs(self, n, timeout_ms=8000):
        t0 = time.time()
        while (time.time() - t0) * 1000 < timeout_ms:
            if self.thumbs_count() >= n:
                return True
            self.page.wait_for_timeout(120)
        return self.thumbs_count() >= n

    def thumb_nonwhite(self, n):
        js = """
        (n) => {
          const img = document.querySelector(
            '[role="navigation"][aria-label="PDF pages"] button[aria-label="Go to page ' + n + '"] img');
          if (!img || !img.complete || !img.naturalWidth) return -1;
          const c = document.createElement('canvas');
          c.width = img.naturalWidth; c.height = img.naturalHeight;
          const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
          const d = ctx.getImageData(0, 0, c.width, c.height).data;
          let cnt = 0;
          for (let i = 0; i < d.length; i += 4) {
            if (d[i] < 245 || d[i+1] < 245 || d[i+2] < 245) cnt++;
          }
          return cnt;
        }
        """
        return self.page.evaluate(js, n)

    def wait_thumb_paint(self, n, min_px=200, timeout_ms=9000):
        t0 = time.time()
        best = -1
        while (time.time() - t0) * 1000 < timeout_ms:
            best = self.thumb_nonwhite(n)
            if best > min_px:
                return best
            self.page.wait_for_timeout(200)
        return best

    def console_error_count(self):
        return len(console_errors)


# ─── E2E_01 ──────────────────────────────────────────────────────────────────
GLUE_RE = re.compile(r"[a-z]{3,}(cursor|object|highlight|startnew|placeandadjust)", re.I)


def e2e_01(t: T):
    name = "E2E_01_IMAGE_SMART_WRAP_NO_OVERLAP"
    try:
        t.goto()
        t.upload(FIX_MULTI)
        t.insert_image(IMG)
        t.select_image()
        drift = t.move_image_to_pt(60, 120)
        t.resize_image_to_pt(200, 160)
        t.page.wait_for_timeout(900)
        p = t.ppt()
        img = t.image_rect()
        blocks = t.block_rects()
        # 1. no block/block overlap
        overlaps = []
        for i in range(len(blocks)):
            for j in range(i + 1, len(blocks)):
                a, b = blocks[i], blocks[j]
                x_overlap = min(a["right"], b["right"]) - max(a["left"], b["left"])
                y_overlap = min(a["bottom"], b["bottom"]) - max(a["top"], b["top"])
                if x_overlap > 0.5 and y_overlap > 0.5:
                    overlaps.append((i, j, round(y_overlap, 1)))
        report(name + " · no block/block overlaps", len(overlaps) == 0, f"overlaps={overlaps[:4]}")
        # 2. no block/image overlap
        img_overlaps = []
        for i, b in enumerate(blocks):
            x_overlap = min(b["right"], img["right"]) - max(b["left"], img["left"])
            y_overlap = min(b["bottom"], img["bottom"]) - max(b["top"], img["top"])
            if x_overlap > 0.5 and y_overlap > 0.5:
                img_overlaps.append(i)
        report(name + " · no block/image overlap", len(img_overlaps) == 0, f"hits={img_overlaps} img=({round(img['x']/p)},{round(img['y']/p)},{round(img['w']/p)}x{round(img['h']/p)})")
        # 3. zero glued words
        glued = [t_["text"][:80] for t_ in blocks if GLUE_RE.search(t_["text"])]
        report(name + " · zero glued words", len(glued) == 0, f"glued={glued[:3]}")
        report(name + " · image placed at ~(60,120)pt", abs(drift[0]) <= 2.5 and abs(drift[1]) <= 2.5, f"drift={tuple(round(d,1) for d in drift)}pt")
    except Exception as e:
        report(name, False, f"EXCEPTION {e}")


# ─── E2E_02 ──────────────────────────────────────────────────────────────────
def e2e_02(t: T):
    name = "E2E_02_FONT_DECREASE_GAP_CLOSURE"
    try:
        t.goto()
        t.upload(FIX_2PAGE)
        p = t.ppt()
        pages_before = t.thumbs_count()
        # paste 2600 chars at the end of page 1 → story continuation on page 2+
        t.page.locator(".notepad-block").first.click()
        t.page.keyboard.press("Control+End")
        filler = ("The cursor travels across the wrap boundary and every object keeps its "
                  "distance while the editors place and adjust the highlighted lines of the "
                  "story that flows beyond the edge of this page and continues below. ")
        big = filler * (2000 // len(filler) + 1)
        t.page.keyboard.insert_text(big[:2000])
        ok_grown = t.wait_thumbs(pages_before + 1, timeout_ms=15000)
        t.page.wait_for_timeout(1200)
        pages_after_paste = t.thumbs_count()
        report(name + " · paste grew the document", ok_grown and pages_after_paste >= pages_before + 1,
               f"pages {pages_before} → {pages_after_paste}")
        # focus the story HEAD (the block the paste landed in — the LAST block
        # on page 1), measure the gap to the next block
        t.page.locator(".notepad-block").last.click()
        t.page.wait_for_timeout(300)
        rects_before = t.block_rects()
        gap_before = rects_before[1]["top"] - rects_before[0]["bottom"] if len(rects_before) > 1 else 0
        # decrease font size to 8pt via the ribbon input
        size_input = t.page.locator('input[aria-label="Font size in points"]')
        size_input.fill("8")
        size_input.press("Enter")
        t.page.keyboard.press("Escape")
        t.page.wait_for_timeout(2500)
        pages_final = t.thumbs_count()
        rects_after = t.block_rects()
        report(name + " · page 1 has stacked blocks to measure", len(rects_after) >= 2,
               f"blocks={len(rects_after)}")
        gap_after = (rects_after[1]["top"] - rects_after[0]["bottom"]) / p if len(rects_after) > 1 else -1
        report(name + " · pages pulled back after shrink", pages_final < pages_after_paste,
               f"pages {pages_after_paste} → {pages_final}")
        report(name + " · vertical gap closed (<= 16pt, no void)", 0 <= gap_after <= 16.0,
               f"gap_before={round(gap_before/p,1)}pt gap_after={round(gap_after,1)}pt")
        # no collision
        overlap = (min(rects_after[0]["bottom"], rects_after[1]["bottom"]) - max(rects_after[0]["top"], rects_after[1]["top"])) > 0.5 and \
                  (min(rects_after[0]["right"], rects_after[1]["right"]) - max(rects_after[0]["left"], rects_after[1]["left"])) > 0.5
        report(name + " · no block collision after pull", not overlap, "")
    except Exception as e:
        report(name, False, f"EXCEPTION {e}")


# ─── E2E_03 ──────────────────────────────────────────────────────────────────
def e2e_03(t: T):
    name = "E2E_03_IMAGE_CROP_VISIBLE_AND_PROPORTIONAL"
    try:
        t.goto()
        t.upload(FIX_MULTI)
        t.insert_image(IMG)
        t.select_image()
        before = t.image_rect()
        crop_btn = t.page.locator('button[title="Crop image"]')
        report(name + " · Crop button present in floating pill", crop_btn.count() == 1, f"count={crop_btn.count()}")
        crop_btn.click()
        t.page.wait_for_timeout(600)
        style = t.page.evaluate(
            "() => { const img = document.querySelector('[data-stage-image] img');"
            " const cs = getComputedStyle(img); const r = img.getBoundingClientRect();"
            " return { opacity: cs.opacity, visibility: cs.visibility, left: r.left, width: r.width }; }"
        )
        report(name + " · crop img opacity=1 + visible",
               style["opacity"] == "1" and style["visibility"] == "visible", json.dumps(style))
        report(name + " · crop img inside viewport", style["left"] >= 0 and style["width"] > 50,
               f"left={round(style['left'],1)} width={round(style['width'],1)}")
        masks = t.page.locator('svg rect[fill="#000000"]').count()
        report(name + " · 4 inverted mask strips", masks == 4, f"count={masks}")
        # drag SE crop handle to 50% width/height
        handle = t.page.evaluate(
            "() => { const rs = Array.from(document.querySelectorAll('svg rect[style*=\"nwse-resize\"]'));"
            " let best = null; for (const r of rs) { const b = r.getBoundingClientRect();"
            "  if (!best || (b.x + b.y) > (best.x + best.y)) best = { x: b.x + b.width/2, y: b.y + b.height/2 }; }"
            " return best; }"
        )
        cx = before["x"] + before["w"] / 2
        cy = before["y"] + before["h"] / 2
        t.page.mouse.move(handle["x"], handle["y"])
        t.page.mouse.down()
        t.page.mouse.move(cx, cy, steps=10)
        t.page.mouse.up()
        t.page.wait_for_timeout(400)
        t.page.get_by_role("button", name="Apply crop").click()
        t.page.wait_for_timeout(1800)
        after = t.image_rect()
        wf = after["w"] / before["w"]
        hf = after["h"] / before["h"]
        report(name + " · bbox shrank to ~50% both axes", abs(wf - 0.5) < 0.08 and abs(hf - 0.5) < 0.08,
               f"wf={round(wf,3)} hf={round(hf,3)}")
        ratio_before = before["w"] / before["h"]
        ratio_after = after["w"] / after["h"]
        report(name + " · aspect ratio preserved", abs(ratio_after - ratio_before) / ratio_before < 0.08,
               f"ratio {round(ratio_before,3)} → {round(ratio_after,3)}")
        report(name + " · no console errors during crop", len(engine_errors()) == 0,
               f"errors={engine_errors()[:2]}")
    except Exception as e:
        report(name, False, f"EXCEPTION {e}")


# ─── E2E_04 ──────────────────────────────────────────────────────────────────
PASTE_5K = (
    "The cursor wraps around every object while the editors place and adjust the "
    "highlighted paragraphs of this long story; each line keeps its true spacing "
    "and the solver carries the overflow onto fresh pages without dropping a "
    "single character of the source text that was pasted here for verification. "
)
PASTE_5K = PASTE_5K * (5000 // len(PASTE_5K) + 1)
PASTE_5K = PASTE_5K[:5000]


def e2e_04(t: T):
    name = "E2E_04_INSTANT_5K_PASTE_AND_LIVE_THUMBNAILS"
    try:
        t.goto()
        t.upload(FIX_2PAGE)
        pages_before = t.thumbs_count()
        t.page.locator(".notepad-block").first.click()
        t.page.keyboard.press("Control+End")
        t0 = time.time()
        t.page.keyboard.insert_text(PASTE_5K)
        ok = t.wait_thumbs(4, timeout_ms=6000)
        elapsed = (time.time() - t0) * 1000
        report(name + " · displayNumPages >= 4 after 5k paste", ok,
               f"elapsed={round(elapsed)}ms pages={t.thumbs_count()}")
        report(name + " · zero-lag cascade (< 1500ms)", elapsed < 1500, f"elapsed={round(elapsed)}ms")
        t.page.wait_for_timeout(1200)
        # zero overflow past the page container bottom
        box = t.page_box_rect()
        blocks = t.block_rects()
        bleeds = [round(b["bottom"] - box["bottom"], 1) for b in blocks if b["bottom"] > box["bottom"] + 1.0]
        report(name + " · no text past the page container bottom", len(bleeds) == 0, f"bleeds={bleeds[:4]}")
        # thumbnails 1..4 painted with real content
        counts = {}
        ok_thumbs = True
        for n in (2, 3, 4):
            px = t.wait_thumb_paint(n, 200)
            counts[n] = px
            if not (px > 200):
                ok_thumbs = False
        report(name + " · thumbnails 2/3/4 painted (>200 non-white px)", ok_thumbs, json.dumps(counts))
    except Exception as e:
        report(name, False, f"EXCEPTION {e}")


# ─── E2E_05 ──────────────────────────────────────────────────────────────────
def e2e_05(t: T):
    name = "E2E_05_MIDDLE_PAGE_DELETE_CASCADE_AND_THUMB_SYNC"
    try:
        t.goto()
        t.upload(FIX_2PAGE)
        t.page.locator(".notepad-block").first.click()
        t.page.keyboard.press("Control+End")
        filler = ("The cursor wraps around every object while the editors place and adjust "
                  "the highlighted paragraphs of this long story; each line keeps its true "
                  "spacing and the solver carries the overflow onto fresh pages. ")
        t.page.keyboard.insert_text(filler * 18)
        ok_grown = t.wait_thumbs(4, timeout_ms=15000)
        t.page.wait_for_timeout(1500)
        pages_before = t.thumbs_count()
        report(name + " · document grew to 4+ pages", ok_grown and pages_before >= 4, f"pages={pages_before}")
        # go to page 2
        t.page.locator('button[aria-label="Go to page 2"]').click()
        t.page.wait_for_timeout(900)
        blocks_before = t.page.locator(".notepad-block").count()
        # click into the first block, select ~15 visual lines, delete
        t.page.locator(".notepad-block").first.click()
        t.page.keyboard.press("Control+Home")
        for _ in range(15):
            t.page.keyboard.press("Shift+ArrowDown")
        t.page.keyboard.press("Backspace")
        t.page.wait_for_timeout(600)
        blocks_after_delete = t.page.locator(".notepad-block").count()
        # click empty canvas (below the last text) → blur + flush + NO stray block
        box = t.page_box_rect()
        t.page.mouse.click(box["x"] + box["w"] / 2, box["bottom"] - 12)
        t.page.wait_for_timeout(400)
        blocks_after_click = t.page.locator(".notepad-block").count()
        report(name + " · click-off did NOT create a stray empty block",
               blocks_after_click <= blocks_before, f"{blocks_before} → {blocks_after_delete} → {blocks_after_click}")
        # pull-up cascade + trailing empty auto-page removal
        ok_pull = True
        pages_after = pages_before
        t0 = time.time()
        while (time.time() - t0) < 12:
            pages_after = t.thumbs_count()
            if pages_after < pages_before:
                ok_pull = True
                break
            t.page.wait_for_timeout(300)
        t.page.wait_for_timeout(1200)
        pages_after = t.thumbs_count()
        report(name + " · pages pulled up + trailing auto-page removed", ok_pull and pages_after < pages_before,
               f"pages {pages_before} → {pages_after}")
        # thumb rail synced with the display page count (parse the workspace
        # action hint "... on N page(s)")
        nav_count = t.thumbs_count()
        hint = t.page.evaluate("() => (document.body.innerText.match(/on (\\d+) page/) || [])[1]")
        report(name + " · thumbnail count synced", hint is not None and nav_count == int(hint),
               f"rail={nav_count} display={hint}")
    except Exception as e:
        report(name, False, f"EXCEPTION {e}")


# ─── E2E_06 ──────────────────────────────────────────────────────────────────
def e2e_06(t: T):
    name = "E2E_06_EXPORT_ROUNDTRIP_PARITY"
    try:
        t.goto()
        t.upload(FIX_2PAGE)
        t.page.locator(".notepad-block").first.click()
        t.page.keyboard.press("Control+End")
        t.page.keyboard.insert_text(PASTE_5K)
        ok_grown = t.wait_thumbs(4, timeout_ms=8000)
        t.page.wait_for_timeout(1500)
        pages = t.thumbs_count()
        report(name + " · pre-export page count >= 4", ok_grown and pages >= 4, f"pages={pages}")
        # Save PDF builds the edited document; the result card then offers the
        # "Download the edited PDF" button (blob-URL a.click()).
        t.page.get_by_role("button", name="Save PDF").click()
        dl_btn = t.page.locator('button[aria-label="Download the edited PDF"]')
        ok_card = False
        t0 = time.time()
        while (time.time() - t0) < 60:
            if dl_btn.count() > 0:
                ok_card = True
                break
            t.page.wait_for_timeout(400)
        report(name + " · save pipeline produced the result card", ok_card, "")
        with t.page.expect_download(timeout=45000) as dl:
            dl_btn.first.click()
        dl.value.save_as(EXPORT)
        t.page.wait_for_timeout(1200)
        proc = subprocess.run(
            ["bun", "/home/z/my-project/scripts/e2e-verify-export.mjs", EXPORT, str(pages), "4000",
             "cursor", "object", "place and adjust", "highlight"],
            capture_output=True, text=True, timeout=120,
        )
        try:
            verdict = json.loads(proc.stdout.strip().splitlines()[-1])
        except Exception:
            verdict = {"ok": False, "error": proc.stdout[-400:] + proc.stderr[-400:]}
        report(name + " · pdf-lib page count == displayNumPages",
               verdict.get("ok") is True and verdict.get("pages") == pages,
               json.dumps(verdict)[:300])
        report(name + " · pasted text present in export", verdict.get("ok") is True, "")
        report(name + " · console error count == 0 (whole session)", len(engine_errors()) == 0,
               f"errors={engine_errors()[:3]}")
    except Exception as e:
        report(name, False, f"EXCEPTION {e}")


def main():
    headless = "--headed" not in sys.argv
    with sync_playwright() as pw:
        t = T(pw, headless=headless)
        e2e_01(t)
        e2e_02(t)
        e2e_03(t)
        e2e_04(t)
        e2e_05(t)
        e2e_06(t)
        t.browser.close()
    failed = [r for r in results if not r[1]]
    print("\n==== SUMMARY ====")
    for name, ok, detail in results:
        print(f"{'PASS' if ok else 'FAIL'}  {name}")
    print(f"\n{len(results) - len(failed)}/{len(results)} assertions passed")
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
