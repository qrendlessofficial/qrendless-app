#!/bin/bash
# =============================================================================
# persistctl — Persistence System Control (user-facing helper)
# Location: /tmp/my-project/persist-system/persistctl.sh  (PERSISTENT PolarFS)
# =============================================================================
# Usage:
#   bash /tmp/my-project/persist-system/persistctl.sh status    — show state
#   bash /tmp/my-project/persist-system/persistctl.sh backup    — save NOW
#   bash /tmp/my-project/persist-system/persistctl.sh restore   — restore NOW
#   bash /tmp/my-project/persist-system/persistctl.sh diff      — list differences
#   bash /tmp/my-project/persist-system/persistctl.sh daemon-start   — start sync daemon
#   bash /tmp/my-project/persist-system/persistctl.sh daemon-stop    — stop sync daemon
#   bash /tmp/my-project/persist-system/persistctl.sh daemon-status  — daemon status
# =============================================================================

DIR="/tmp/my-project/persist-system"
SYNC="$DIR/sync.sh"
DAEMON="$DIR/watch-daemon.sh"
PIDFILE="$DIR/daemon.pid"

case "${1:-status}" in
  status)
    bash "$SYNC" status
    echo ""
    if [ -f "$PIDFILE" ]; then
      pid=$(cat "$PIDFILE" 2>/dev/null)
      if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
        echo " Sync daemon   : RUNNING (PID $pid)"
      else
        echo " Sync daemon   : STALE pidfile (PID $pid not alive)"
      fi
    else
      echo " Sync daemon   : NOT RUNNING"
    fi
    echo "=============================================="
    ;;
  backup)
    echo "Saving current project to persistent storage..."
    bash "$SYNC" backup
    ;;
  restore)
    echo "Restoring latest project from persistent storage..."
    bash "$SYNC" restore
    ;;
  diff)
    bash "$SYNC" diff
    ;;
  daemon-start)
    if [ -f "$PIDFILE" ]; then
      pid=$(cat "$PIDFILE" 2>/dev/null)
      if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
        echo "Daemon already running (PID $pid)."
        exit 0
      fi
    fi
    echo "Starting sync daemon..."
    nohup bash "$DAEMON" >> "$DIR/daemon.log" 2>&1 &
    disown 2>/dev/null || true
    sleep 1
    cat "$PIDFILE" 2>/dev/null && echo " <- daemon PID"
    ;;
  daemon-stop)
    if [ -f "$PIDFILE" ]; then
      pid=$(cat "$PIDFILE" 2>/dev/null)
      if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
        kill "$pid" 2>/dev/null
        echo "Stopped daemon (PID $pid)."
        rm -f "$PIDFILE"
      else
        echo "Stale pidfile, removing."
        rm -f "$PIDFILE"
      fi
    else
      echo "No daemon running."
    fi
    ;;
  daemon-status)
    if [ -f "$PIDFILE" ]; then
      pid=$(cat "$PIDFILE" 2>/dev/null)
      if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
        echo "RUNNING (PID $pid)"
        exit 0
      fi
    fi
    echo "NOT RUNNING"
    ;;
  *)
    echo "Usage: $0 {status|backup|restore|diff|daemon-start|daemon-stop|daemon-status}"
    exit 1
    ;;
esac
