#!/bin/bash
# Usage: drive-one.sh <TestId> <route>
set -u
ID="$1"; ROUTE="$2"
cd /home/z/my-project
pkill -f next-server 2>/dev/null; pkill -f chrome 2>/dev/null; pkill -f "bun run dev" 2>/dev/null; sleep 3
(nohup bun run dev > dev.log 2>&1 &)
sleep 26
curl -s -o /dev/null "http://localhost:3000/$ROUTE/" -L --max-time 300
sleep 45
ONLY="$ID" node tmp-debug/bm-e2e/run-filtered.mjs > "tmp-debug/bm-e2e/one-$ID.log" 2>&1
grep -E "^(PASS|FAIL) " "tmp-debug/bm-e2e/one-$ID.log" | tail -1
