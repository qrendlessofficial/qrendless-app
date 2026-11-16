#!/bin/bash
# OOM-safe stress loop: fresh dev server per page, run stress-overflow at given width
# usage: bash scripts/stress-loop.sh 390
WIDTH=${1:-390}
SLUGS="age-calculator auto-loan-calculator basic-calculator bmi-calculator check-digit-calculator compound-interest-calculator concrete-calculator date-calculator discount-calculator fraction-calculator fuel-cost-calculator gpa-calculator income-calculator loan-calculator markup-calculator mortgage-calculator percentage-calculator quadratic-equation-calculator retirement-calculator roi-calculator salary-calculator sales-tax-calculator scientific-calculator square-footage-calculator statistics-calculator time-card-calculator tip-calculator"
mkdir -p /tmp/stress
for s in $SLUGS; do
  pkill -f "next dev" 2>/dev/null
  sleep 1
  (bun run dev > /dev/null 2>&1 &)
  ok=0
  for i in $(seq 1 45); do
    code=$(curl -s -o /dev/null -w "%{http_code}" "http://localhost:3000/$s/" --max-time 2 2>/dev/null)
    if [ "$code" = "200" ]; then ok=1; break; fi
    sleep 1
  done
  if [ "$ok" != "1" ]; then echo "SERVER-FAIL $s"; continue; fi
  node scripts/stress-overflow.mjs "$s" "$WIDTH" 2>&1 | tail -1
done
pkill -f "next dev" 2>/dev/null
echo "LOOP-DONE width=$WIDTH"
