#!/bin/bash
# =============================================================================
# Pre-Dev Wrapper — runs BEFORE `next dev` starts
# Location: /tmp/my-project/persist-system/pre-dev.sh  (PERSISTENT PolarFS)
# =============================================================================
# Called by package.json "dev" script. Does three things, all best-effort:
#   1. Launch the continuous sync daemon (if not already running) so changes
#      are backed up to PolarFS every 25s during the session.
#   2. auto-restore: if working dir was reset to an old snapshot, restore the
#      LATEST version from the persistent LIVE mirror.
#   3. backup: save the current working state to the LIVE mirror.
#
# This script NEVER blocks or fails the dev server startup.
# =============================================================================

set -uo pipefail

DIR="/tmp/my-project/persist-system"
RESTORE="$DIR/auto-restore.sh"
SYNC="$DIR/sync.sh"
DAEMON="$DIR/watch-daemon.sh"
PIDFILE="$DIR/daemon.pid"
LOG="$DIR/pre-dev.log"

ts() { date '+%Y-%m-%d %H:%M:%S'; }
echo "[$(ts)] === pre-dev hook start ===" >> "$LOG"

# Step 0: launch continuous sync daemon (if not already running)
if [ -f "$DAEMON" ]; then
  already=0
  if [ -f "$PIDFILE" ]; then
    old_pid=$(cat "$PIDFILE" 2>/dev/null)
    if [ -n "$old_pid" ] && kill -0 "$old_pid" 2>/dev/null; then
      already=1
    fi
  fi
  if [ "$already" -eq 0 ]; then
    echo "[$(ts)] launching sync daemon..." >> "$LOG"
    nohup bash "$DAEMON" >> "$DIR/daemon.log" 2>&1 &
    disown 2>/dev/null || true
  else
    echo "[$(ts)] sync daemon already running (PID $old_pid)" >> "$LOG"
  fi
fi

# Step 1: auto-restore (recovers latest after a sandbox reset)
if [ -f "$RESTORE" ]; then
  bash "$RESTORE" >> "$LOG" 2>&1 || echo "[$(ts)] auto-restore returned non-zero (ignored)" >> "$LOG"
else
  echo "[$(ts)] auto-restore.sh missing — first boot, skipping" >> "$LOG"
fi

# Step 2: backup current state
if [ -f "$SYNC" ]; then
  bash "$SYNC" backup >> "$LOG" 2>&1 || echo "[$(ts)] backup returned non-zero (ignored)" >> "$LOG"
fi

echo "[$(ts)] === pre-dev hook done ===" >> "$LOG"
exit 0
