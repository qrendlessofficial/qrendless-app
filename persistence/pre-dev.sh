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

# Dev server watchdog — auto-restarts `bun run dev` if it crashes / gets
# OOM-killed. This is the permanent fix for {"error":"sandbox is inactive"}.
WATCHDOG="$DIR/dev-watchdog.sh"
WATCHDOG_PIDFILE="$DIR/dev-watchdog.pid"

ts() { date '+%Y-%m-%d %H:%M:%S'; }
echo "[$(ts)] === pre-dev hook start ===" >> "$LOG"

# Step 0a: launch continuous sync daemon (if not already running)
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

# Step 0b: launch dev-server watchdog (if not already running)
# The watchdog is a detached supervisor that monitors port 3000 and restarts
# `bun run dev` whenever the server dies (OOM, crash, etc.). Loop-safe: when
# the watchdog restarts `bun run dev`, this pre-dev hook runs again, sees the
# watchdog PID file is alive, and skips relaunching it.
if [ -f "$WATCHDOG" ]; then
  wd_already=0
  if [ -f "$WATCHDOG_PIDFILE" ]; then
    wd_pid=$(cat "$WATCHDOG_PIDFILE" 2>/dev/null)
    if [ -n "$wd_pid" ] && kill -0 "$wd_pid" 2>/dev/null; then
      wd_already=1
    fi
  fi
  if [ "$wd_already" -eq 0 ]; then
    echo "[$(ts)] launching dev-server watchdog..." >> "$LOG"
    # Plain nohup (NOT setsid) — this sandbox reaps setsid sessions after ~30s.
    # The sync daemon uses this same pattern and survives for hours.
    nohup bash "$WATCHDOG" >> "$DIR/dev-watchdog.log" 2>&1 < /dev/null &
    disown 2>/dev/null || true
  else
    echo "[$(ts)] dev-server watchdog already running (PID $wd_pid)" >> "$LOG"
  fi
else
  echo "[$(ts)] dev-watchdog.sh missing — will be copied by next bootstrap" >> "$LOG"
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
