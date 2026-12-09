#!/bin/bash
cd /home/z/my-project
ensure() {
  c=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/ --max-time 5)
  if [ "$c" != "200" ]; then
    pkill -f "next dev" 2>/dev/null; sleep 2; rm -f dev.log
    (bun run dev > dev.log 2>&1 &)
    for i in $(seq 1 45); do sleep 2; c=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/ --max-time 4); [ "$c" = "200" ] && break; done
    sleep 2
  fi
}
for s in "$@"; do
  ensure
  node scripts/verify-mobile-390.mjs "$s" 2>&1 | rg "^PASS|^FAIL" | head -1
done
