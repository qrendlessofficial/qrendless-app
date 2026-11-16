#!/bin/bash
# OOM-resilient per-slug dropzone sweep: fresh server -> curl warm compile -> chromium verify
RESULTS=/tmp/dz-sweep.txt
for slug in "$@"; do
  pkill -f "next dev" 2>/dev/null; sleep 2
  (bun run dev > dev.log 2>&1 &)
  for i in $(seq 1 60); do sleep 2; curl -s -o /dev/null -m 3 http://localhost:3000/ && break; done
  code=$(curl -s -o /dev/null -w "%{http_code}" -m 180 "http://localhost:3000/$slug/" 2>/dev/null)
  if [ "$code" = "200" ]; then
    node scripts/verify-dropzone.mjs "$slug" 2>&1 | rg "^(PASS|FAIL)" | tee -a $RESULTS
  else
    echo "FAIL | $slug | warm=$code" | tee -a $RESULTS
  fi
done
