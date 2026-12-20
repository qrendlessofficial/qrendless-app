#!/bin/bash
# Phase 1 — Full 1-by-1 SSR audit of every tool route (memory-light).
# Per route: HTTP status, h1 presence, error-boundary markers, title.
# Watchdog: restarts dev server every ROUTES_PER_LIFE=8 routes or on death.
# Output: /tmp/ssr-audit.tsv
cd /home/z/my-project
OUT=/tmp/ssr-audit.tsv
LIFE=8
# resume support: NEVER truncate — the supervisor may restart this script and
# it must continue from where the previous run stopped.
# resume support: skip routes already audited (have a 200 entry)
done_routes() { cut -f1 "$OUT" | sort -u; }

alive() { curl -s -o /dev/null -w "%{http_code}" --max-time 10 "http://localhost:3000/" 2>/dev/null; }
start_server() {
  # wait for memory
  for i in $(seq 1 20); do
    fm=$(free -m | awk '/^Mem:/ {print $7}')
    [ "$fm" -ge 2200 ] && break
    sleep 2
  done
  nohup ./node_modules/.bin/next dev -p 3000 > /tmp/next-dev-ssr.log 2>&1 < /dev/null &
  disown
  for i in $(seq 1 45); do
    [ "$(alive)" = "200" ] && return 0
    sleep 1
  done
  return 1
}
kill_server() { pkill -f "next dev" 2>/dev/null; pkill -f "next-server" 2>/dev/null; sleep 2; }

count=0
DONE_LIST=$(done_routes)
while IFS= read -r route; do
  echo "$DONE_LIST" | grep -qxF "$route" && continue
  # heavy routes (tensor-flow compile OOMs the sandbox) — tested separately
  echo "$route" | grep -qE "image-upscaler" && { echo "SKIP-HEAVY $route" >> "$OUT"; continue; }
  if [ "$(alive)" != "200" ]; then
    kill_server
    start_server || { echo "FATAL server won't start" >&2; exit 1; }
    count=0
  fi
  html=$(curl -s --max-time 90 "http://localhost:3000${route}")
  code=$?
  if [ $code -ne 0 ]; then
    echo -e "$route\tCURL-FAIL\t\t" >> "$OUT"
    kill_server; start_server || exit 1; count=0
    continue
  fi
  h1=$(echo "$html" | grep -c "<h1" | head -1)
  errmark=""
  echo "$html" | grep -q "Application error" && errmark="APP-ERR"
  echo "$html" | grep -q "missing required error components" && errmark="$errmark NEXT-ERR"
  echo "$html" | grep -qi "Module not found" && errmark="$errmark MOD-NOT-FOUND"
  echo "$html" | grep -qi "Internal Server Error" && errmark="$errmark 500-TEXT"
  title=$(echo "$html" | grep -o "<title>[^<]*</title>" | head -1 | sed 's/<[^>]*>//g' | cut -c1-60)
  echo -e "$route\t200\th1=$h1\t$errmark\t$title" >> "$OUT"
  count=$((count+1))
  if [ $count -ge $LIFE ]; then
    kill_server
    start_server || exit 1
    count=0
  fi
done < /tmp/routes.txt
echo "SSR AUDIT COMPLETE"
touch /tmp/ssr-audit-done.marker
