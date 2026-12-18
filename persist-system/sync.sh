#!/bin/bash
# =============================================================================
# QR Forge — Persistent Project Sync Engine
# Location: /tmp/my-project/persist-system/sync.sh  (PERSISTENT PolarFS)
# =============================================================================
# Mirrors the live project source between:
#   WORK  = /home/z/my-project        (ephemeral rootfs — wiped on reset)
#   LIVE  = /tmp/my-project/LIVE_PROJECT  (persistent PolarFS — survives reset)
#
# Modes:
#   sync.sh backup    — WORK -> LIVE  (save current state)
#   sync.sh restore   — LIVE -> WORK  (recover latest after reset)
#   sync.sh status    — show file count + last sync time
#   sync.sh diff      — list files that differ between WORK and LIVE
# =============================================================================

set -uo pipefail

WORK="/home/z/my-project"
LIVE="/tmp/my-project/LIVE_PROJECT"
LOG="/tmp/my-project/persist-system/sync.log"
STATE="/tmp/my-project/persist-system/.last_sync"

ts() { date '+%Y-%m-%d %H:%M:%S'; }
log() { echo "[$(ts)] $*" | tee -a "$LOG"; }

SYNC_PATHS=(
  "src" "public" "mini-services" "persistence" 
  "package.json"
  "tsconfig.json" "next.config.ts" "next.config.mjs" "next.config.js"
  "Caddyfile" "components.json"
  "tailwind.config.ts" "tailwind.config.js"
  "postcss.config.mjs" "postcss.config.js" "postcss.config.ts"
  ".env" ".env.local"
  "worklog.md"
)

EXCLUDES=(
  "node_modules" ".next" ".git" "tool-results" "upload"
  "dev.log" "server.log" "*.log" ".zscripts"
  "QRFORGE_PRO_BACKUP" ".cache" "eslint-cache"
)

build_exclude_args() {
  local args=()
  for ex in "${EXCLUDES[@]}"; do
    args+=( --exclude="$ex" )
  done
  printf '%s\n' "${args[@]}"
}

do_backup() {
  log "=== BACKUP: WORK -> LIVE ==="
  mkdir -p "$LIVE"
  # write version stamp (epoch seconds) for regression detection
  date +%s > "$LIVE/.persist_stamp" 2>/dev/null || true
  local synced=0 failed=0
  for path in "${SYNC_PATHS[@]}"; do
    if [ ! -e "$WORK/$path" ]; then continue; fi
    if rsync -a --delete $(build_exclude_args) "$WORK/$path" "$LIVE/" 2>>"$LOG"; then
      synced=$((synced + 1))
    else
      failed=$((failed + 1))
      log "  WARN: rsync failed for '$path' (continuing)"
    fi
  done
  echo "$(ts)" > "$STATE"

  # WORK stamp must match LIVE after a successful backup — WORK is current and
  # authoritative. Without this, auto-restore's S4 check ("LIVE stamp >1h newer
  # than WORK") fires spuriously after any backup and rsync-restores the mirror
  # over the working tree, silently reverting fresh edits and resurrecting
  # deleted files (the exact "deleted things come back" bug this system was
  # blamed for).
  date +%s > "$WORK/.persist_stamp" 2>/dev/null || true
  local file_count
  file_count=$(find "$LIVE" -type f 2>/dev/null | wc -l)
  log "Backup complete: $synced paths synced, $failed failed, $file_count files in LIVE mirror"

  # ── Dev server health check ──────────────────────────────────────────────
  # Piggyback on the sync daemon (which is proven to survive 3h+) to keep
  # the dev server alive. This is the permanent fix for
  # {"error":"sandbox is inactive"}: if the dev server crashed or was
  # OOM-killed, restart it here. The standalone dev-watchdog.sh also exists
  # but this is the reliable path because the sync daemon never dies.
  do_dev_health
}

# ── Dev server health check + auto-restart ────────────────────────────────────
# Called by do_backup every 25s. Checks if the dev server is responding on
# port 3000; if not, starts `next dev` (with setsid to protect the parent).
# Logs to the same dev-watchdog.log for unified debugging.
do_dev_health() {
  local PORT=3000
  local DEV_LOG="$WORK/dev.log"
  local WD_LOG="/tmp/my-project/persist-system/dev-watchdog.log"
  local health_code

  # Quick HTTP health check (5s timeout).
  health_code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 "http://127.0.0.1:${PORT}/" 2>/dev/null)

  if [ -n "$health_code" ] && [ "$health_code" != "000" ]; then
    # Server is healthy — nothing to do. Keep this silent to avoid log spam
    # (called every 25s). Only log on state transitions (handled below).
    return 0
  fi

  # Server is down or unresponsive. Check if port is open (maybe compiling).
  if ss -tln 2>/dev/null | grep -q ":${PORT} "; then
    # Port is open but no HTTP response — likely still compiling. Give it
    # time; the next 25s cycle will re-check. Don't restart yet.
    echo "[$(ts)] [dev-health] Port $PORT open but no response (code=$health_code) — compiling?" >> "$WD_LOG" 2>/dev/null
    return 0
  fi

  # Port is not listening → server is fully down. Restart it.
  echo "[$(ts)] [dev-health] Server down (code=$health_code). Starting next dev..." >> "$WD_LOG" 2>/dev/null

  # CRITICAL: setsid is required — without it, next dev sends a signal that
  # kills its parent bash within ~5s. setsid puts next dev in its own session.
  # Call `next dev` directly (not `bun run dev`) to avoid ERR_IPC_CHANNEL_CLOSED.
  (cd "$WORK" && setsid nohup ./node_modules/.bin/next dev -p 3000 >> "$DEV_LOG" 2>&1 < /dev/null &) 2>/dev/null

  echo "[$(ts)] [dev-health] next dev spawned. Will re-check on next sync cycle (25s)." >> "$WD_LOG" 2>/dev/null
}

do_restore() {
  log "=== RESTORE: LIVE -> WORK ==="
  if [ ! -d "$LIVE" ]; then
    log "No LIVE backup exists yet — nothing to restore."
    return 0
  fi
  local live_count
  live_count=$(find "$LIVE" -type f 2>/dev/null | wc -l)
  if [ "$live_count" -lt 5 ]; then
    log "LIVE backup too small ($live_count files) — skipping restore to avoid wiping work."
    return 0
  fi
  local restored=0
  for path in "${SYNC_PATHS[@]}"; do
    if [ ! -e "$LIVE/$path" ]; then continue; fi
    if rsync -a --delete $(build_exclude_args) "$LIVE/$path" "$WORK/" 2>>"$LOG"; then
      restored=$((restored + 1))
    else
      log "  WARN: rsync restore failed for '$path' (continuing)"
    fi
  done
  echo "$(ts)" > "$STATE"

  # WORK stamp must match LIVE after a successful backup — WORK is current and
  # authoritative. Without this, auto-restore's S4 check ("LIVE stamp >1h newer
  # than WORK") fires spuriously after any backup and rsync-restores the mirror
  # over the working tree, silently reverting fresh edits and resurrecting
  # deleted files (the exact "deleted things come back" bug this system was
  # blamed for).
  date +%s > "$WORK/.persist_stamp" 2>/dev/null || true
  log "Restore complete: $restored paths restored from LIVE mirror ($live_count files)"
}

do_status() {
  echo "=============================================="
  echo " QR Forge Persistence System — Status"
  echo "=============================================="
  echo " WORK (ephemeral) : $WORK"
  echo " LIVE (persistent): $LIVE"
  echo "----------------------------------------------"
  if [ -f "$STATE" ]; then
    echo " Last sync       : $(cat "$STATE")"
  else
    echo " Last sync       : (never)"
  fi
  echo "----------------------------------------------"
  local work_src live_src
  work_src=$(find "$WORK/src" -type f 2>/dev/null | wc -l)
  live_src=$(find "$LIVE/src" -type f 2>/dev/null | wc -l)
  echo " WORK src files  : $work_src"
  echo " LIVE src files  : $live_src"
  echo "----------------------------------------------"
  if [ -f "$WORK/package.json" ] && [ -f "$LIVE/package.json" ]; then
    echo " WORK pkg mtime  : $(stat -c %y "$WORK/package.json" 2>/dev/null)"
    echo " LIVE pkg mtime  : $(stat -c %y "$LIVE/package.json" 2>/dev/null)"
  fi
  echo "=============================================="
}

do_diff() {
  echo "Files differing between WORK and LIVE:"
  echo "----------------------------------------"
  for path in "${SYNC_PATHS[@]}"; do
    if [ ! -e "$WORK/$path" ] && [ ! -e "$LIVE/$path" ]; then continue; fi
    if [ -d "$WORK/$path" ] || [ -d "$LIVE/$path" ]; then
      diff -rq "$WORK/$path" "$LIVE/$path" 2>/dev/null | head -40
    elif [ -f "$WORK/$path" ] && [ -f "$LIVE/$path" ]; then
      if ! diff -q "$WORK/$path" "$LIVE/$path" >/dev/null 2>&1; then
        echo "MODIFIED: $path"
      fi
    elif [ -f "$WORK/$path" ] && [ ! -e "$LIVE/$path" ]; then
      echo "ONLY-IN-WORK: $path"
    elif [ -f "$LIVE/$path" ] && [ ! -e "$WORK/$path" ]; then
      echo "ONLY-IN-LIVE: $path"
    fi
  done
}

case "${1:-status}" in
  backup)  do_backup ;;
  restore) do_restore ;;
  status)  do_status ;;
  diff)    do_diff ;;
  *) echo "Usage: $0 {backup|restore|status|diff}"; exit 1 ;;
esac
