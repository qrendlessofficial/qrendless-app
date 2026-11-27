"""Warm-compile all routes in small batches, restarting dev server between
batches to avoid the 4GB-sandbox OOM kill. Turbopack's persistent filesystem
cache keeps compiled routes on disk, so restarts are cheap and progress
persists (audit/results/warmup-state.json).
"""
import json
import os
import subprocess
import time
import urllib.request

BASE = "http://localhost:3000"
ROUTES_FILE = "/home/z/audit-work/routes.txt"
STATE = "/home/z/audit-work/results/warmup-state.json"
BATCH = 12


def up() -> bool:
    try:
        with urllib.request.urlopen(BASE + "/", timeout=12) as r:
            return r.status == 200
    except Exception:
        return False


def restart():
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


def warm(route: str) -> bool:
    try:
        with urllib.request.urlopen(urllib.request.Request(BASE + route), timeout=90) as r:
            return r.status == 200
    except Exception:
        return False


def main():
    routes = [r.strip() for r in open(ROUTES_FILE) if r.strip()]
    state = {"ok": [], "fail": []}
    if os.path.exists(STATE):
        try:
            state = json.load(open(STATE))
        except Exception:
            pass

    todo = [r for r in routes if r not in state["ok"]]
    print(f"{len(state['ok'])} already warm, {len(todo)} to go", flush=True)
    if not up():
        restart()

    batch_n = 0
    for i, route in enumerate(todo):
        ok = warm(route)
        if not ok and not up():
            restart()
            ok = warm(route)
        if not ok:
            restart()
            ok = warm(route)
        (state["ok"] if ok else state["fail"]).append(route)
        if not ok:
            print(f"STILL FAILING: {route}", flush=True)
        batch_n += 1
        if batch_n >= BATCH:
            batch_n = 0
            json.dump(state, open(STATE, "w"), indent=0)
            print(f"[{i+1}/{len(todo)}] warm={len(state['ok'])} fail={len(state['fail'])} — restarting", flush=True)
            restart()
    json.dump(state, open(STATE, "w"), indent=0)
    print(f"WARMUP DONE ok={len(state['ok'])} fail={len(state['fail'])}", flush=True)
    if state["fail"]:
        print("FAILURES:", state["fail"], flush=True)


if __name__ == "__main__":
    main()
