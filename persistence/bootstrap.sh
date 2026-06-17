#!/bin/bash
# =============================================================================
# Bootstrap — ensures /tmp/my-project/persist-system/ exists & is up to date
# Location: /home/z/my-project/persistence/bootstrap.sh  (IN PROJECT — git/LIVE)
# =============================================================================
# Called at the very start of `bun run dev`. If the persistent persist-system
# directory is missing (e.g. PolarFS was wiped but project survived), it
# rebuilds it from the copies stored inside the project. This makes the
# persistence system SELF-HEALING.
#
# Best-effort: never fails the dev server startup.
# =============================================================================

set -uo pipefail

PROJ="/home/z/my-project"
PERSIST_DIR="/tmp/my-project/persist-system"
SRC="$PROJ/persistence"

# If persistent dir already has the key scripts, nothing to do (it survived)
if [ -f "$PERSIST_DIR/sync.sh" ] && [ -f "$PERSIST_DIR/auto-restore.sh" ] && [ -f "$PERSIST_DIR/pre-dev.sh" ]; then
  exit 0
fi

# Persistent dir missing or incomplete — rebuild from project copies
mkdir -p "$PERSIST_DIR"
for f in sync.sh auto-restore.sh pre-dev.sh watch-daemon.sh persistctl.sh; do
  if [ -f "$SRC/$f" ]; then
    cp "$SRC/$f" "$PERSIST_DIR/$f"
    chmod +x "$PERSIST_DIR/$f" 2>/dev/null || true
  fi
done

echo "[persistence] Self-healed: rebuilt persist-system from project copies." >&2
exit 0
