#!/bin/bash
set -o pipefail
cd /home/z/my-project
for attempt in 1 2 3; do
  pkill -f "next-server" 2>/dev/null; pkill -f "bun run dev" 2>/dev/null; sleep 2
  nohup bun run dev > dev.log 2>&1 &
  sleep 5
  code=$(curl -sL -o /dev/null -w "%{http_code}" -m 180 "http://localhost:3000$3")
  if [ "$code" = "200" ]; then
    if node "$1" "$2" "$3" 2>&1 | tail -1; then echo "OK $2"; break; fi
    echo "retry $2 (render fail)"
  else
    echo "retry $2 (warm $code)"
  fi
done
pkill -f "next-server" 2>/dev/null; pkill -f "bun run dev" 2>/dev/null
