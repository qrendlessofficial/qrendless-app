#!/bin/bash
# Ensures the Next.js dev server is running on port 3000. Safe to call before any check.
cd /home/z/my-project
if ss -tln 2>/dev/null | grep -q ':3000 '; then
  exit 0
fi
pkill -f "next dev" 2>/dev/null
sleep 1
setsid nohup bun run dev > dev.log 2>&1 < /dev/null &
disown
for i in $(seq 1 30); do
  sleep 2
  if ss -tln 2>/dev/null | grep -q ':3000 '; then
    echo "dev server up (waited $((i*2))s)"
    exit 0
  fi
done
echo "dev server FAILED to start"
exit 1
