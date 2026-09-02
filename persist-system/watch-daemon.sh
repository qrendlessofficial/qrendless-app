#!/bin/bash
# =============================================================================
# Continuous Background Sync Daemon
# Location: /tmp/my-project/persist-system/watch-daemon.sh  (PERSISTENT)
# =============================================================================
# Runs an infinite loop that backs up the working project to the persistent
# LIVE mirror every 25 seconds. This captures changes in real-time so that
# even an abrupt sandbox reset does not lose work.
#
# Start:  nohup bash /tmp/my-project/persist-system/watch-daemon.sh >> /tmp/my-project/persist-system/daemon.log 2>&1 &
# Stop:   kill $(cat /tmp/my-project/persist-system/daemon.pid)
# =============================================================================

set -uo pipefail

PIDFILE="/tmp/my-project/persist-system/daemon.pid"
LOG="/tmp/my-project/persist-system/daemon.log"
SYNC="/tmp/my-project/persist-system/sync.sh"
INTERVAL=25

ts() { date '+%Y-%m-%d %H:%M:%S'; }

# Prevent duplicate daemons
if [ -f "$PIDFILE" ]; then
  old_pid=$(cat "$PIDFILE" 2>/dev/null)
  if [ -n "$old_pid" ] && kill -0 "$old_pid" 2>/dev/null; then
    echo "[$(ts)] Daemon already running (PID $old_pid). Exiting." >> "$LOG"
    exit 0
  fi
fi

echo "$$" > "$PIDFILE"
echo "[$(ts)] === Sync daemon started (PID $$), interval=${INTERVAL}s ===" >> "$LOG"

trap 'echo "[$(ts)] Daemon stopping (PID $$)" >> "$LOG"; rm -f "$PIDFILE"; exit 0' INT TERM EXIT

# Initial backup immediately
echo "[$(ts)] Initial backup..." >> "$LOG"
bash "$SYNC" backup >> "$LOG" 2>&1

while true; do
  sleep "$INTERVAL"
  echo "[$(ts)] Periodic backup..." >> "$LOG"
  bash "$SYNC" backup >> "$LOG" 2>&1
done
