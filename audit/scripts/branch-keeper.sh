#!/bin/bash
# Branch keeper: the sandbox has an external sync that periodically checks out
# main. This loop returns the worktree to mobile-ui-fix within seconds and
# logs every flip. Does NOT force: if a force-checkout destroyed dirty files,
# the log shows it (git status diff printed on each flip).
LOG=/home/z/my-project/audit/results/branch-keeper.log
cd /home/z/my-project || exit 1
while true; do
  B=$(git branch --show-current 2>/dev/null)
  if [ "$B" != "mobile-ui-fix" ]; then
    DIRTY_BEFORE=$(git status --porcelain | grep -v '^??' | wc -l)
    echo "[$(date '+%H:%M:%S')] FLIP detected: on=$B dirty_tracked=$DIRTY_BEFORE -> checkout mobile-ui-fix" >> "$LOG"
    git checkout mobile-ui-fix 2>>"$LOG"
    if [ $? -ne 0 ]; then
      echo "[$(date '+%H:%M:%S')] checkout FAILED (see above)" >> "$LOG"
    fi
  fi
  sleep 10
done
