#!/bin/bash
# =============================================================================
# Permanent daemon defense — re-arms on EVERY `bun run dev` (self-healing).
# Called by the "predev" script in package.json (runs automatically before dev).
#
# Why this exists: the hidden auto-commit daemon was resurrected repeatedly by
# the sandbox persist system from its persistent copy at /tmp/my-project/.
# Deleting the file alone was not enough. This script makes the defense
# survive sandbox resets and repo re-clones:
#   1. Re-points git hooks to the TRACKED .githooks/ directory (a fresh clone
#      loses the local core.hooksPath config — this restores it every start).
#   2. Kills any running auto-commit daemon process.
#   3. Deletes any resurrected auto-commit.sh copy (repo root + /tmp persistent).
# =============================================================================
cd "$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0

# 1. re-arm tracked hooks
git config core.hooksPath .githooks 2>/dev/null || true
chmod +x .githooks/*.sh 2>/dev/null || true
chmod +x .githooks/pre-commit .githooks/commit-msg .githooks/post-commit 2>/dev/null || true

# 2. kill any running daemon instance
pkill -f "auto-commit.sh" 2>/dev/null || true

# 3. delete any resurrected copy
removed=0
[ -f auto-commit.sh ] && rm -f auto-commit.sh && removed=1
[ -f /tmp/my-project/auto-commit.sh ] && rm -f /tmp/my-project/auto-commit.sh && removed=1

if [ "$removed" = "1" ]; then
  echo "[guards] resurrected auto-commit.sh found and deleted; daemon killed if running."
fi

exit 0
