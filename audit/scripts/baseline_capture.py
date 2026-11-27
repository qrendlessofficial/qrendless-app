"""Phase 0 baseline capture v2: resilient, incremental, resumable.

- Appends each record to audit/results/baseline-results.jsonl immediately.
- Skips routes already captured OK (state = jsonl).
- Proactively restarts dev server every PROACTIVE_EVERY routes (OOM prevention).
- Self-heals: health-check before each route; restart if down.
"""
import json
import os
import subprocess
import sys
import time

from playwright.sync_api import sync_playwright
import urllib.request

BASE = "http://localhost:3000"
AUDIT = "/home/z/my-project/audit"
ROUTES_FILE = "/home/z/audit-work/routes.txt"
JSONL = os.path.join(AUDIT, "results", "baseline-results.jsonl")
PROACTIVE_EVERY = 20

VIEWPORTS = [("360x740", 360, 740), ("1366x768", 1366, 768)]


def up() -> bool:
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
        shell=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    for _ in range(40):
        time.sleep(3)
        if up():
            return True
    return False


def load_done():
    done = set()
    if os.path.exists(JSONL):
        with open(JSONL) as f:
            for line in f:
                try:
                    rec = json.loads(line)
                    if rec.get("status") == 200:
                        done.add((rec["viewport"], rec["route"]))
                except Exception:
                    pass
    return done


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
            todo = [r for r in routes if (vp_name, r) not in done]
            print(f"[{vp_name}] {len(todo)} routes to capture", flush=True)
            shot_dir = os.path.join(AUDIT, "before", vp_name)
            os.makedirs(shot_dir, exist_ok=True)
            context = browser.new_context(viewport={"width": w, "height": h})
            since_restart = 0
            for i, route in enumerate(routes):
                if (vp_name, route) in done:
                    continue
                if since_restart >= PROACTIVE_EVERY or not up():
                    context.close()
                    browser.close()
                    restart_server()
                    browser = p.chromium.launch()
                    context = browser.new_context(viewport={"width": w, "height": h})
                    since_restart = 0

                slug = route.strip("/").replace("/", "__") or "home"
                rec = {"route": route, "viewport": vp_name}
                page = context.new_page()
                console_errors, failed_requests = [], []
                page.on("console", lambda m, e=console_errors: e.append(m.text[:300]) if m.type == "error" else None)
                page.on("requestfailed", lambda r, fr=failed_requests: fr.append(f"{r.url[:150]}"))
                try:
                    resp = page.goto(BASE + route, timeout=45000, wait_until="domcontentloaded")
                    page.wait_for_timeout(1500)
                    rec["status"] = resp.status if resp else 0
                    rec["h_overflow_px"] = page.evaluate(
                        "() => document.documentElement.scrollWidth - document.documentElement.clientWidth"
                    )
                    rec["title"] = (page.title() or "")[:90]
                    page.screenshot(path=os.path.join(shot_dir, f"{slug}.png"))
                    rec["screenshot"] = f"audit/before/{vp_name}/{slug}.png"
                except Exception as e:  # noqa: BLE001
                    rec["status"] = "ERROR"
                    rec["error"] = str(e)[:200]
                rec["console_errors"] = console_errors[:6]
                rec["failed_requests"] = failed_requests[:6]
                out.write(json.dumps(rec) + "\n")
                out.flush()
                page.close()
                since_restart += 1
                time.sleep(0.3)
                if (i + 1) % 25 == 0:
                    print(f"[{vp_name}] progress {i+1}/{len(routes)} ({time.time()-t0:.0f}s)", flush=True)

    print(f"CAPTURE DONE in {time.time()-t0:.0f}s", flush=True)


if __name__ == "__main__":
    main()
