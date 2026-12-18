#!/bin/bash
# Per-tool interactive verification with fresh dev server each (OOM-resilient).
cd /home/z/my-project
TOOLS=("$@")
for t in "${TOOLS[@]}"; do
  pkill -f "next dev" 2>/dev/null
  sleep 2
  (bun run dev > dev.log 2>&1 &)
  ok=0
  for i in $(seq 1 15); do
    sleep 4
    code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 8 "http://localhost:3000/$t/")
    if [ "$code" = "200" ]; then ok=1; break; fi
  done
  if [ "$ok" = "1" ]; then
    node scripts/verify-interactive.mjs "$t" 2>&1 | rg '^(PASS|FAIL)' || echo "FAIL | $t | script-error"
  else
    echo "SERVER-FAIL | $t"
  fi
done
pkill -f "next dev" 2>/dev/null
