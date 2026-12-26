#!/usr/bin/env bash
# cf-publish-watch.sh — poll Cloudflare status; fire ONE safe retry when Workers recovers.
#
# Context: 2026-12-07 publish-assets outage — 4 deployments failed identically
# (<1s "internal error ... Failed to publish assets") while status.cloudflare.com
# showed Workers=degraded_performance. All repo-side limits verified green.
# This watcher waits for the backend to recover, then triggers exactly one
# empty-commit retry (see scripts/cf-retry-push.sh safety contract).
#
# Logs: /home/z/my-project/cf-publish-watch.log (append-only)
set -uo pipefail

LOG=/home/z/my-project/cf-publish-watch.log
INTERVAL=300
DEADLINE=$(( $(date +%s) + 86400 ))

log() { echo "[$(date -u '+%Y-%m-%dT%H:%M:%SZ')] $*" >> "$LOG"; }

log "watcher started (pid $$) — poll every ${INTERVAL}s, deadline 24h, trigger: Workers=operational"

while [ "$(date +%s)" -lt "$DEADLINE" ]; do
  status=$(curl -s --max-time 20 https://www.cloudflarestatus.com/api/v2/summary.json \
    | python3 -c "
import json,sys
try:
    d=json.load(sys.stdin)
    for c in d.get('components',[]):
        if c.get('name')=='Workers':
            print(c.get('status','unknown')); break
    else:
        print('not-found')
except Exception:
    print('api-error')
" 2>/dev/null)

  case "$status" in
    operational)
      log "Workers=operational → firing single safe retry"
      if bash /home/z/my-project/scripts/cf-retry-push.sh >> "$LOG" 2>&1; then
        log "DONE: retry pushed — watcher exiting 0"
      else
        log "DONE: retry push FAILED (see script output above) — watcher exiting 1"
      fi
      exit $?
      ;;
    "")
      log "status fetch failed → keep waiting"
      ;;
    *)
      log "Workers=${status} → keep waiting"
      ;;
  esac
  sleep "$INTERVAL"
done

log "24h deadline reached without Workers recovery — watcher exiting 2"
exit 2
