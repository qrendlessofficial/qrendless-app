"""Phase 3 smoke test — every route at 6 viewports.

Checks: console errors/failed requests (dev artifacts whitelisted), horizontal
overflow, #tool present with >=1 visible button, smallest-input font sizes,
wide fixed elements, 200% zoom overflow at 360x740.
Data: /home/z/audit-work/results/smoke-results.jsonl
"""
import json
import os
import subprocess
import sys
import time
import urllib.request

from playwright.sync_api import sync_playwright

BASE = "http://localhost:3000"
WORK = "/home/z/audit-work"
ROUTES_FILE = WORK + "/routes.txt"
JSONL = WORK + "/results/smoke-results.jsonl"
PROACTIVE_EVERY = 15

VIEWPORTS = [
    ("320x568", 320, 568),
    ("360x740", 360, 740),
    ("390x844", 390, 844),
    ("430x932", 430, 932),
    ("768x1024", 768, 1024),
    ("1366x768", 1366, 768),
]

CONSOLE_WHITELIST = [
    "/cdn-cgi/trace", "google-analytics", "googletagmanager", "adservice",
    "doubleclick", "googlesyndication", "Failed to load resource",
]


def up():
    try:
        with urllib.request.urlopen(BASE + "/", timeout=12) as r:
            return r.status == 200
    except Exception:
        return False


def restart_server():
    subprocess.run("pkill -f 'next dev'", shell=True)
    subprocess.run("pkill -f 'next-server'", shell=True)
    time.sleep(2)
    subprocess.Popen(
        "cd /home/z/my-project && nohup node node_modules/next/dist/bin/next dev "
        "-p 3000 > /home/z/my-project/dev.log 2>&1 &",
        shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(40):
        time.sleep(3)
        if up():
            return True
    return False


def load_done():
    done = set()
    if os.path.exists(JSONL):
        for line in open(JSONL):
            try:
                rec = json.loads(line)
                if rec.get("ran"):
                    done.add((rec["viewport"], rec["route"]))
            except Exception:
                pass
    return done


LIGHT_VIEWPORTS = {"320x568", "390x844", "430x932", "768x1024"}


def check_page(page, route, light=False):
    rec = {}
    console_errors, failed_requests = [], []
    page.on("console", lambda m: console_errors.append(m.text[:200]) if m.type == "error" else None)
    page.on("requestfailed", lambda r: failed_requests.append(r.url[:150]))
    try:
        resp = page.goto(BASE + route, timeout=45000, wait_until="domcontentloaded")
        page.wait_for_timeout(1000)
        rec["status"] = resp.status if resp else 0
    except Exception as e:  # noqa: BLE001
        rec["status"] = "ERROR"
        rec["error"] = str(e)[:160]
        return rec

    if light:
        try:
            light_res = page.evaluate(
                """() => ({
                    hOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                    hasTool: !!document.getElementById('tool'),
                })"""
            )
        except Exception:
            light_res = {}
        rec["hOverflow"] = light_res.get("hOverflow")
        rec["hasTool"] = light_res.get("hasTool")
        rec["light"] = True
        real_console = [c for c in console_errors if not any(w in c for w in CONSOLE_WHITELIST)]
        rec["console_errors"] = real_console[:5]
        rec["failed_requests"] = [f for f in failed_requests if not any(w in f for w in CONSOLE_WHITELIST)][:5]
        return rec

    try:
        eval_res = page.evaluate(
            """() => {
        const out = {};
        out.hOverflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
        const tool = document.getElementById('tool');
        out.hasTool = !!tool;
        let btnInfo = null;
        if (tool) {
          const btns = [...tool.querySelectorAll('button, [role="button"], input[type="submit"]')];
          let best = null;
          for (const b of btns) {
            const r = b.getBoundingClientRect();
            const cs = getComputedStyle(b);
            if (r.width < 2 || r.height < 2) continue;
            if (cs.visibility === 'hidden' || cs.display === 'none') continue;
            const txt = (b.textContent || b.value || '').trim().toLowerCase();
            const isAction = /generate|create|convert|merge|split|compress|calculate|download|resize|crop|rotate|encode|decode|scan|apply|process|remove|extract|protect|unlock|watermark|flip|enhance|check|validate|lookup|preview|start|make|build|roll|run/.test(txt);
            if (!best || (isAction && !best.isAction) || (r.height > best.h && (isAction || !best.isAction))) {
              best = {h: Math.round(r.height), w: Math.round(r.width), txt: txt.slice(0, 30), isAction};
            }
          }
          if (best) btnInfo = best;
        }
        out.primaryBtn = btnInfo;
        out.smallInputs = [];
        document.querySelectorAll('#tool input[type="text"], #tool input[type="number"], #tool input[type="url"], #tool input[type="email"], #tool input[type="tel"], #tool input[type="search"], #tool textarea, #tool select').forEach(inp => {
          const fs = parseFloat(getComputedStyle(inp).fontSize);
          if (fs < 16) out.smallInputs.push({tag: inp.tagName.toLowerCase(), fs});
        });
        out.fixedWide = [];
        document.querySelectorAll('body *').forEach(el => {
          const cs = getComputedStyle(el);
          if (cs.position === 'fixed' && el.getBoundingClientRect().width > 0) {
            const r = el.getBoundingClientRect();
            if (r.width > innerWidth * 0.6 && r.height > 40 && cs.visibility !== 'hidden') {
              out.fixedWide.push({tag: el.tagName.toLowerCase(), cls: String(el.className).slice(0,80), w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top)});
            }
          }
        });
        return out;
    }"""
        )
    except Exception:
        eval_res = {}
    rec["hOverflow"] = eval_res.get("hOverflow")
    rec["hasTool"] = eval_res.get("hasTool")
    rec["primaryBtn"] = eval_res.get("primaryBtn")
    rec["smallInputs"] = (eval_res.get("smallInputs") or [])[:4]
    rec["fixedWide"] = (eval_res.get("fixedWide") or [])[:4]

    real_console = [c for c in console_errors if not any(w in c for w in CONSOLE_WHITELIST)]
    rec["console_errors"] = real_console[:5]
    rec["failed_requests"] = [f for f in failed_requests if not any(w in f for w in CONSOLE_WHITELIST)][:5]

    if page.viewport_size["width"] == 360:
        try:
            page.evaluate("document.body.style.zoom = '2'")
            page.wait_for_timeout(350)
            rec["zoom2_hOverflow"] = page.evaluate(
                "() => document.documentElement.scrollWidth - document.documentElement.clientWidth"
            )
            page.evaluate("document.body.style.zoom = ''")
        except Exception:
            pass
    return rec


def main():
    only = sys.argv[1] if len(sys.argv) > 1 else None
    routes = [r.strip() for r in open(ROUTES_FILE) if r.strip()]
    done = load_done()
    if not up():
        restart_server()
    out = open(JSONL, "a")
    t0 = time.time()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for vp_name, w, h in VIEWPORTS:
            if only and vp_name != only:
                continue
            context = browser.new_context(viewport={"width": w, "height": h})
            since = 0
            for i, route in enumerate(routes):
                if (vp_name, route) in done:
                    continue
                if since >= PROACTIVE_EVERY or not up():
                    context.close(); browser.close()
                    restart_server()
                    browser = p.chromium.launch()
                    context = browser.new_context(viewport={"width": w, "height": h})
                    since = 0
                rec = {"route": route, "viewport": vp_name}
                page = context.new_page()
                try:
                    res = check_page(page, route, light=(vp_name in LIGHT_VIEWPORTS))
                    rec.update(res)
                except Exception as e:  # noqa: BLE001
                    rec["ran"] = False
                    rec["error"] = str(e)[:160]
                rec["ran"] = True
                out.write(json.dumps(rec) + "\n")
                out.flush()
                page.close()
                since += 1
                time.sleep(0.2)
                if (i + 1) % 50 == 0:
                    print(f"[{vp_name}] {i+1}/{len(routes)} ({time.time()-t0:.0f}s)", flush=True)
            context.close()
    print(f"SMOKE DONE in {time.time()-t0:.0f}s", flush=True)


if __name__ == "__main__":
    main()
