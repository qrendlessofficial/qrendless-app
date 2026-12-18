#!/bin/bash
# Robust per-page audit: fresh dev server per page (OOM-resilient).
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
    node scripts/audit-calculators.mjs "$t" > "/tmp/re-$t.json" 2>&1
    node -e "
const r=JSON.parse(require('fs').readFileSync('/tmp/re-$t.json','utf8'));
for(const x of r){const i=x.info||{};console.log((x.problems.length?'PROBLEM':'ok      ')+' | '+x.tool.padEnd(30)+' | 2col:'+(i.twoColumns===undefined?'-':i.twoColumns)+' | bottom:'+(i.bottomPx??'-')+'px'+(x.problems.length?' | '+x.problems.join(' ; '):''))}"
  else
    echo "SERVER-FAIL | $t"
  fi
done
pkill -f "next dev" 2>/dev/null
