#!/bin/bash
# Verify protected live-tool files still match the live-perfect versions.
# Run: bash scripts/verify-live-tools.sh
# Exit 0 = all files match live. Exit 1 = drift found (DO NOT deploy).
cd "$(dirname "$0")/.."
fail=0
while read -r sum file; do
  cur=$(sha256sum "$file" 2>/dev/null | cut -d' ' -f1)
  if [ "$cur" != "$sum" ]; then
    echo "MISMATCH: $file"
    echo "  expected (live): $sum"
    echo "  current:         $cur"
    fail=1
  fi
done < scripts/live-tool-checksums.txt
if [ $fail -eq 0 ]; then
  echo "OK: all 20 protected tool files match the live-perfect version."
else
  echo "DRIFT DETECTED — these files differ from the live-perfect version."
fi
exit $fail
