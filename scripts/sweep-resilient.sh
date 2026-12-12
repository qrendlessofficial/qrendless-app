#!/bin/bash
# Resilient dropzone sweep: restarts dev server whenever it dies, one slug per attempt.
cd /home/z/my-project
ensure_server() {
  local c=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/ --max-time 5)
  if [ "$c" != "200" ]; then
    pkill -f "next dev" 2>/dev/null; sleep 2; rm -f dev.log
    (bun run dev > dev.log 2>&1 &)
    for i in $(seq 1 45); do sleep 2; c=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/ --max-time 4); [ "$c" = "200" ] && break; done
    sleep 2
  fi
}
PASSES=0; FAILS=0; FAILED=""
for slug in "$@"; do
  ensure_server
  out=$(node scripts/verify-dropzone.mjs "$slug" 2>&1 | rg "^PASS|^FAIL" | head -1)
  if echo "$out" | rg -q "^PASS"; then
    PASSES=$((PASSES+1)); echo "$out"
  else
    # one retry after fresh restart
    pkill -f "next dev" 2>/dev/null; sleep 2
    ensure_server
    out=$(node scripts/verify-dropzone.mjs "$slug" 2>&1 | rg "^PASS|^FAIL" | head -1)
    if echo "$out" | rg -q "^PASS"; then PASSES=$((PASSES+1)); echo "$out (retry)";
    else FAILS=$((FAILS+1)); FAILED="$FAILED $slug"; echo "$out"; fi
  fi
done
echo ""; echo "SUMMARY: $PASSES PASS, $FAILS FAIL${FAILED:+ — failed:$FAILED}"
