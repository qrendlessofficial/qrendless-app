#!/bin/bash
# =============================================================================
# Auto-Restore Hook — called before `next dev` starts
# Location: /tmp/my-project/persist-system/auto-restore.sh  (PERSISTENT)
# =============================================================================
# Detects whether the working dir was reverted to an OLD snapshot by a sandbox
# reset, and if so, restores the LATEST version from the persistent LIVE mirror.
#
# Detection signals (any one triggers restore — all are STRONG signals that
# only occur after a genuine reset, never during normal editing):
#
#   S1. PERSISTENCE-HOOK LOST: LIVE package.json contains "pre-dev.sh" (the
#       persistence hook) but WORK package.json does NOT. This is the primary
#       signal — a reset reverts package.json to the pre-persistence version.
#
#   S2. SENTINEL MISSING: A key source file exists in LIVE but is entirely
#       absent in WORK (not just different — missing).
#
#   S3. MAJOR FILE LOSS: WORK src file count < 50% of LIVE src file count.
#
#   S4. VERSION STAMP REGRESSION: LIVE has a newer version stamp than WORK.
#
# This script NEVER fails the dev startup. All errors are swallowed.
# =============================================================================

set -uo pipefail

LIVE="/tmp/my-project/LIVE_PROJECT"
WORK="/home/z/my-project"
LOG="/tmp/my-project/persist-system/auto-restore.log"
STAMP_LIVE="$LIVE/.persist_stamp"
STAMP_WORK="$WORK/.persist_stamp"
SENTINELS=(
  "src/components/qr/CustomizeQRApp.tsx"
  "src/components/qr/BulkQRForgeApp.tsx"
  "src/lib/qr-custom-renderer.ts"
)

ts() { date '+%Y-%m-%d %H:%M:%S'; }
alog() { echo "[$(ts)] $*" >> "$LOG"; }

alog "---- auto-restore check ----"

# No LIVE mirror yet -> first-ever boot, nothing to restore
if [ ! -d "$LIVE" ] || [ ! -f "$LIVE/package.json" ]; then
  alog "No LIVE mirror — skip (first boot)."
  exit 0
fi

need_restore=0
reason=""

# --- S1: persistence-hook lost (PRIMARY signal) ---
work_has_hook=0
live_has_hook=0
if [ -f "$WORK/package.json" ] && grep -q "persist-system/pre-dev.sh" "$WORK/package.json" 2>/dev/null; then
  work_has_hook=1
fi
if grep -q "persist-system/pre-dev.sh" "$LIVE/package.json" 2>/dev/null; then
  live_has_hook=1
fi
alog "hook check: WORK=$work_has_hook LIVE=$live_has_hook"
if [ "$live_has_hook" -eq 1 ] && [ "$work_has_hook" -eq 0 ]; then
  need_restore=1
  reason="S1: persistence hook lost in WORK package.json (sandbox reset detected)"
fi

# --- S2: sentinel file missing in WORK but present in LIVE ---
if [ $need_restore -eq 0 ]; then
  for s in "${SENTINELS[@]}"; do
    if [ -f "$LIVE/$s" ] && [ ! -f "$WORK/$s" ]; then
      need_restore=1
      reason="S2: sentinel '$s' missing in WORK but present in LIVE"
      break
    fi
  done
fi

# --- S3: major file loss (WORK < 50% of LIVE src files) ---
if [ $need_restore -eq 0 ]; then
  live_count=$(find "$LIVE/src" -type f 2>/dev/null | wc -l)
  work_count=$(find "$WORK/src" -type f 2>/dev/null | wc -l)
  alog "file count: WORK=$work_count LIVE=$live_count"
  if [ "$live_count" -ge 50 ] && [ "$work_count" -lt $((live_count / 2)) ]; then
    need_restore=1
    reason="S3: WORK src files ($work_count) < 50% of LIVE ($live_count)"
  fi
fi

# --- S4: version stamp regression ---
if [ $need_restore -eq 0 ]; then
  if [ -f "$STAMP_LIVE" ] && [ -f "$STAMP_WORK" ]; then
    live_stamp=$(cat "$STAMP_LIVE" 2>/dev/null)
    work_stamp=$(cat "$STAMP_WORK" 2>/dev/null)
    alog "stamp: WORK=$work_stamp LIVE=$live_stamp"
    if [ -n "$live_stamp" ] && [ -n "$work_stamp" ] && [ "$live_stamp" -gt "$work_stamp" ] 2>/dev/null; then
      # live stamp is more than 1 hour newer than work -> likely a reset
      diff=$((live_stamp - work_stamp))
      if [ "$diff" -gt 3600 ]; then
        need_restore=1
        reason="S4: LIVE stamp ($live_stamp) is ${diff}s newer than WORK ($work_stamp)"
      fi
    fi
  fi
fi

if [ $need_restore -eq 1 ]; then
  alog "RESTORE TRIGGERED: $reason"
  echo "[persistence] Detected sandbox reset ($reason)" >&2
  echo "[persistence] Restoring latest project from persistent storage..." >&2
  bash /tmp/my-project/persist-system/sync.sh restore >> "$LOG" 2>&1
  # refresh the work stamp after restore
  date +%s > "$STAMP_WORK" 2>/dev/null || true
  echo "[persistence] Restore complete. Latest version is now live." >&2
else
  alog "No restore needed. WORK is current."
  # update work stamp to reflect this boot
  date +%s > "$STAMP_WORK" 2>/dev/null || true
fi

# --- Git credential restore (runs every boot; survives home-dir wipe) ---
# The credential FILE itself lives ONLY on persistent PolarFS, never in the repo.
CRED_SRC="/tmp/my-project/persist-system/git-credentials"
CRED_DST="$HOME/.git-credentials"
if [ -f "$CRED_SRC" ]; then
  if [ ! -f "$CRED_DST" ] || ! cmp -s "$CRED_SRC" "$CRED_DST" 2>/dev/null; then
    mkdir -p "$HOME"
    cp "$CRED_SRC" "$CRED_DST"
    chmod 600 "$CRED_DST"
    alog "git credential restored from persistent storage"
  fi
fi
if ! git config --global credential.helper >/dev/null 2>&1; then
  git config --global credential.helper store 2>/dev/null || true
  alog "git credential.helper set to store"
fi

exit 0
