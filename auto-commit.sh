#!/bin/bash
# QR Forge - Auto-Commit Safety Net
# This script automatically commits ALL changes every 60 seconds
# so no work is ever lost to a sandbox reset.
#
# Run it in the background: nohup bash auto-commit.sh > /dev/null 2>&1 &

cd /home/z/my-project

while true; do
  # Check if there are any changes (staged, unstaged, or untracked)
  if [ -n "$(git status --porcelain --untracked-files=all 2>/dev/null)" ]; then
    TIMESTAMP=$(date '+%Y-%m-%d %H:%M:%S')
    git add -A
    git commit -m "auto-save: ${TIMESTAMP}" --no-verify 2>/dev/null
  fi
  sleep 60
done
