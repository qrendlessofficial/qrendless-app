"""Aggregate smoke-results.jsonl into a per-issue priority list.
Writes /home/z/audit-work/results/smoke-summary.json and prints a report.
"""
import json
import sys
from collections import defaultdict

WORK = "/home/z/audit-work"
JSONL = WORK + "/results/smoke-results.jsonl"
OUT = WORK + "/results/smoke-summary.json"

recs = [json.loads(l) for l in open(JSONL) if l.strip()]
issues = defaultdict(list)  # key -> list of (route, viewport, detail)

for r in recs:
    vp = r.get("viewport")
    route = r.get("route")
    if not r.get("ran"):
        issues["RAN_FALSE"].append((route, vp, str(r.get("error", ""))[:80]))
        continue
    if r.get("status") == "ERROR" or r.get("status") == 500 or (isinstance(r.get("status"), int) and r["status"] >= 400):
        issues["HTTP_BAD"].append((route, vp, str(r.get("status"))))
    h = r.get("hOverflow")
    if isinstance(h, int) and h > 2:
        issues["H_OVERFLOW"].append((route, vp, f"{h}px"))
    if r.get("hasTool") is False:
        issues["NO_TOOL_SECTION"].append((route, vp, ""))
    pb = r.get("primaryBtn") or {}
    if pb and pb.get("h", 99) < 44:
        issues["SMALL_PRIMARY_BTN"].append((route, vp, f"{pb.get('h')}px '{pb.get('txt','')}'"))
    for si in (r.get("smallInputs") or []):
        issues["SMALL_INPUT_FONT"].append((route, vp, f"{si.get('tag')} {si.get('fs')}px"))
    for fw in (r.get("fixedWide") or []):
        # potential CTA overlays: only flag those near the bottom (top > 60% of vh) OR covering top area excluding header height
        issues["FIXED_WIDE"].append((route, vp, f"{fw.get('tag')} {fw.get('w')}x{fw.get('h')} top={fw.get('top')} cls={str(fw.get('cls'))[:60]}"))
    z = r.get("zoom2_hOverflow")
    if isinstance(z, int) and z > 2:
        issues["ZOOM2_OVERFLOW"].append((route, vp, f"{z}px"))
    ce = r.get("console_errors") or []
    if ce:
        issues["CONSOLE_ERROR"].append((route, vp, ce[0][:100]))
    fr = r.get("failed_requests") or []
    if fr:
        issues["FAILED_REQUEST"].append((route, vp, fr[0][:100]))

summary = {k: v for k, v in issues.items()}
json.dump(summary, open(OUT, "w"), indent=1)

print(f"records: {len(recs)}")
for k in sorted(summary, key=lambda k: -len(summary[k])):
    v = summary[k]
    print(f"\n== {k} ({len(v)}) ==")
    shown = 0
    for route, vp, detail in v:
        if shown >= 12:
            print(f"   ... and {len(v)-shown} more")
            break
        print(f"   {vp:9s} {route:32s} {detail}")
        shown += 1
