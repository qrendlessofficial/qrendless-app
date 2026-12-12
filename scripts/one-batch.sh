#!/bin/bash
cd /home/z/my-project
for attempt in 1 2 3; do
  pkill -f "next-server" 2>/dev/null; pkill -f "bun run dev" 2>/dev/null; sleep 2
  nohup bun run dev > dev.log 2>&1 &
  sleep 5
  ok=1
  for r in /qr-generator/communication /bulk-qr/communication /qr-customize/communication /barcode-generator/ean-13 /blog/how-qr-codes-work /qr-decoder /pdf /calculators; do
    code=$(curl -sL -o /dev/null -w "%{http_code}" -m 120 "http://localhost:3000$r")
    if [ "$code" != "200" ]; then ok=0; echo "restart needed at $r (code $code)"; break; fi
  done
  if [ "$ok" = "1" ]; then node scripts/batch8.mjs 2>&1 | tail -10; break; fi
done
pkill -f "next-server" 2>/dev/null; pkill -f "bun run dev" 2>/dev/null
