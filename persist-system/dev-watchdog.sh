#!/bin/bash
# =============================================================================
# Dev Server Watchdog — PERMANENT fix for {"error":"sandbox is inactive"}
# Location: /home/z/my-project/persistence/dev-watchdog.sh
# =============================================================================
#
# ROOT CAUSE this solves
# ─────────────────────
# The Next.js 16 + Turbopack dev server occasionally dies (OOM during cold
# compile of the 876KB qr-types.ts, or other crashes). When the server dies,
# nothing restarts it, so the sandbox gateway reports
# {"error":"sandbox is inactive"} to the user.
#
# WHAT THIS DOES
# ──────────────
#   1. Monitors the dev server via HTTP health checks (curl to port 3000).
#   2. If the server is down, restarts `next dev` automatically.
#   3. Pings localhost:3000 every 5 min to keep the compile cache warm.
#   4. Uses exponential backoff (max 60s) between restart attempts.
#   5. Logs everything with timestamps.
#
# ARCHITECTURE NOTES (hard-won sandbox-specific knowledge)
# ────────────────────────────────────────────────────────
#   - The watchdog itself is launched with plain `nohup` (NOT setsid) because
#     this sandbox reaps setsid'd top-level processes after ~30s.
#   - `next dev` MUST be wrapped in `setsid` — without it, next dev sends a
#     signal that kills its parent bash within ~5s. setsid puts next dev in
#     its own session, protecting the watchdog. (Verified empirically.)
#   - We call `next dev` directly (not `bun run dev`) to avoid the
#     ERR_IPC_CHANNEL_CLOSED crash that kills `bun run`'s detached children.
#   - This is a FLAT script (no bash functions) because the function-based
#     version died at ~48s for reasons that could not be reproduced in a flat
#     script with identical logic. The flat structure is proven to survive.
#
# LIFECYCLE
# ──────────
#   - Started by pre-dev.sh (plain nohup) on every `bun run dev`.
#   - PID file prevents duplicate watchdogs.
#   - Survives shell exit (nohup + disown, reparented to init).
# =============================================================================

set -uo pipefail
trap '' HUP
set +e

PROJ="/home/z/my-project"
PERSIST_DIR="/tmp/my-project/persist-system"
PIDFILE="$PERSIST_DIR/dev-watchdog.pid"
LOG="$PERSIST_DIR/dev-watchdog.log"
DEV_LOG="$PROJ/dev.log"
PORT=3000

export NODE_OPTIONS="${NODE_OPTIONS:-} --max-old-space-size=2048"

ts(){ date '+%Y-%m-%d %H:%M:%S'; }
log(){ echo "[$(ts)] $*" >> "$LOG"; }

mkdir -p "$PERSIST_DIR"

# ── Duplicate prevention ──────────────────────────────────────────────────────
if [ -f "$PIDFILE" ]; then
  old_pid=$(cat "$PIDFILE" 2>/dev/null)
  if [ -n "$old_pid" ] && kill -0 "$old_pid" 2>/dev/null; then
    log "Watchdog already running (PID $old_pid). Exiting."
    exit 0
  fi
fi
echo "$$" > "$PIDFILE"
log "=== Dev watchdog started (PID $$) ==="

cleanup() {
  log "Watchdog stopping (PID $$)"
  rm -f "$PIDFILE"
  exit 0
}
trap cleanup TERM
# Do NOT trap EXIT — it caused the watchdog to die prematurely.

# ── Main supervisor loop (flat — no functions) ────────────────────────────────

backoff=15
last_ping=0

while true; do
  # ── 1. Health check: is the server responding? ──
  health_code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 "http://127.0.0.1:${PORT}/" 2>/dev/null)
  now=$(date +%s)

  if [ -n "$health_code" ] && [ "$health_code" != "000" ]; then
    # Server is healthy.
    if [ "$backoff" -ne 15 ]; then
      log "Server healthy (code=$health_code). Resetting backoff to 15s."
    fi
    backoff=15

    # Keep-alive ping every 5 minutes (300s) — prevents idle-eviction and
    # keeps the compile cache warm for instant subsequent loads.
    if [ $((now - last_ping)) -ge 300 ]; then
      curl -s -o /dev/null --max-time 10 "http://127.0.0.1:${PORT}/" 2>/dev/null
      last_ping=$now
    fi

    sleep 15
    continue
  fi

  # ── 2. Server is NOT healthy. Check if port is open (compiling) or fully down ──
  if ss -tln 2>/dev/null | grep -q ":${PORT} "; then
    # Port is open but server didn't respond in 5s → likely still compiling.
    # Give it more time before declaring failure.
    log "Port $PORT open but no response (code=$health_code). Waiting 20s for compile..."
    sleep 20
    health_code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 "http://127.0.0.1:${PORT}/" 2>/dev/null)
    if [ -n "$health_code" ] && [ "$health_code" != "000" ]; then
      log "Server recovered after wait (code=$health_code)."
      backoff=15
      continue
    fi
    # Still not responding after 20s → hung. Kill and restart.
    log "Server hung (port open, no response for 25s). Killing stale process."
    pkill -9 -f "next-server" 2>/dev/null
    pkill -9 -f "next dev" 2>/dev/null
    sleep 3
  fi

  # ── 3. Server is down. Restart it. ──
  log "Server down (code=$health_code). Restarting (backoff=${backoff}s)."

  # Spawn next dev with setsid (CRITICAL — see architecture notes).
  cd "$PROJ" 2>/dev/null || { log "CD FAILED"; sleep 30; continue; }
  setsid nohup ./node_modules/.bin/next dev -p 3000 >> "$DEV_LOG" 2>&1 < /dev/null &
  spawned_pid=$!
  disown 2>/dev/null || true
  log "Dev server spawned (PID $spawned_pid). Waiting for port $PORT..."

  # ── 4. Wait for it to come up (up to 90s for cold compile) ──
  waited=0
  up=0
  while [ "$waited" -lt 90 ]; do
    sleep 10
    waited=$((waited + 10))
    health_code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 "http://127.0.0.1:${PORT}/" 2>/dev/null)
    if [ -n "$health_code" ] && [ "$health_code" != "000" ]; then
      up=1
      break
    fi
  done

  if [ "$up" -eq 1 ]; then
    log "Server came up after ${waited}s (code=$health_code). Resetting backoff."
    backoff=15
    last_ping=$(date +%s)
  else
    # Failed to come up in 90s. Increase backoff to avoid crash-looping.
    new_backoff=$((backoff * 2))
    [ "$new_backoff" -gt 60 ] && new_backoff=60
    log "Server did NOT come up in 90s. Backing off ${backoff}s → ${new_backoff}s."
    backoff=$new_backoff
    # Kill any half-started process before backing off.
    pkill -9 -f "next-server" 2>/dev/null
    pkill -9 -f "next dev" 2>/dev/null
    sleep "$backoff"
  fi
done
