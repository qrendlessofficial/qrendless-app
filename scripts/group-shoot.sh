#!/bin/bash
cd /home/z/my-project
shoot() {
  name=$1; route=$2
  pkill -f "next-server" 2>/dev/null; pkill -f "bun run dev" 2>/dev/null; sleep 2
  nohup bun run dev > dev.log 2>&1 &
  sleep 5
  code=$(curl -sL -o /dev/null -w "%{http_code}" -m 180 "http://localhost:3000$route")
  echo "$name warm=$code"
  if [ "$code" = "200" ]; then
    node scripts/shot1.mjs "$name" "$route" 2>&1 | tail -1
  fi
  pkill -f "next-server" 2>/dev/null; pkill -f "bun run dev" 2>/dev/null; sleep 1
}
shoot loan-calculator /loan-calculator
shoot pdf-merger /pdf-merger
shoot image-resizer /image-resizer
shoot qr-scanner /qr-scanner
shoot about /about
