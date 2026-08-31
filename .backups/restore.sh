#!/usr/bin/env bash
# ============================================================================
# QRForge PRO — Restore Script
# ============================================================================
# Restores the full project from a backup tarball + git bundle.
#
# Usage:
#   ./restore.sh                          # auto-detect latest backup
#   ./restore.sh /path/to/backup.tar.gz   # restore from specific tarball
#
# This script will:
#   1. Find the backup (auto-detect or use provided path)
#   2. Extract the source code
#   3. Restore git history from the bundle
#   4. Install dependencies (bun install)
#   5. Verify the restore
# ============================================================================
set -euo pipefail

# Color output
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; NC='\033[0m'
info()  { echo -e "${BLUE}[INFO]${NC}  $*"; }
ok()    { echo -e "${GREEN}[OK]${NC}    $*"; }
warn()  { echo -e "${YELLOW}[WARN]${NC}  $*"; }
err()   { echo -e "${RED}[ERR]${NC}   $*"; }

PROJECT_DIR="/home/z/my-project"
BACKUP_DIR="/home/z/backups"

# ── 1. Locate the backup tarball ─────────────────────────────────────────────
TARBALL="${1:-}"
if [[ -z "$TARBALL" ]]; then
  info "Auto-detecting latest backup..."
  # Try multiple locations
  for DIR in "$BACKUP_DIR" "$PROJECT_DIR/.backups" "/tmp"; do
    if [[ -d "$DIR" ]]; then
      TARBALL=$(ls -t "$DIR"/qrforge-source-*.tar.gz 2>/dev/null | head -1)
      [[ -n "$TARBALL" ]] && break
    fi
  done
fi

if [[ -z "$TARBALL" || ! -f "$TARBALL" ]]; then
  err "No backup tarball found. Looked in: $BACKUP_DIR, $PROJECT_DIR/.backups, /tmp"
  err "Pass the tarball path as an argument: ./restore.sh /path/to/qrforge-source-XXXX.tar.gz"
  exit 1
fi
ok "Found backup: $TARBALL"

# Derive bundle path (same name, .bundle extension)
BUNDLE="${TARBALL%.tar.gz}.bundle"
TIMESTAMP=$(basename "$TARBALL" .tar.gz | sed 's/qrforge-source-//')

# ── 2. Verify checksum if available ──────────────────────────────────────────
SHA_FILE="${TARBALL}.sha256"
if [[ -f "$SHA_FILE" ]]; then
  info "Verifying checksum..."
  if (cd "$(dirname "$TARBALL")" && sha256sum -c "$(basename "$SHA_FILE")"); then
    ok "Checksum verified"
  else
    warn "Checksum mismatch! Backup may be corrupted. Continuing anyway..."
  fi
else
  warn "No checksum file found at $SHA_FILE (skipping verification)"
fi

# ── 3. Confirm destructive operation ─────────────────────────────────────────
echo ""
warn "This will OVERWRITE the project at $PROJECT_DIR"
warn "Backup timestamp: $TIMESTAMP"
read -r -p "Proceed? [y/N] " ans
[[ "$ans" =~ ^[Yy]$ ]] || { info "Aborted."; exit 0; }

# ── 4. Backup current state (safety net) ─────────────────────────────────────
if [[ -d "$PROJECT_DIR" ]]; then
  SAFETY="$PROJECT_DIR.safety-$(date +%Y%m%d-%H%M%S)"
  info "Creating safety copy of current state at $SAFETY (source only)..."
  mkdir -p "$SAFETY"
  cp -r "$PROJECT_DIR/src" "$SAFETY/" 2>/dev/null || true
  cp -r "$PROJECT_DIR/prisma" "$SAFETY/" 2>/dev/null || true
  cp -r "$PROJECT_DIR/mini-services" "$SAFETY/" 2>/dev/null || true
  cp "$PROJECT_DIR/package.json" "$SAFETY/" 2>/dev/null || true
  cp "$PROJECT_DIR/bun.lockb" "$SAFETY/" 2>/dev/null || true
  ok "Safety copy created"
fi

# ── 5. Extract source code ───────────────────────────────────────────────────
info "Extracting source from tarball..."
TEMP_EXTRACT="/tmp/qrforge-restore-$$"
mkdir -p "$TEMP_EXTRACT"
tar xzf "$TARBALL" -C "$TEMP_EXTRACT"
ok "Extracted to $TEMP_EXTRACT"

# ── 6. Replace project source (preserve node_modules/.next if present) ────────
info "Replacing project source..."
# Preserve regenerable/heavy dirs to speed up restore
PRESERVE_DIRS=("node_modules" ".next" ".git")
for d in "${PRESERVE_DIRS[@]}"; do
  if [[ -d "$PROJECT_DIR/$d" ]]; then
    mv "$PROJECT_DIR/$d" "$TEMP_EXTRACT/my-project/$d" 2>/dev/null || true
  fi
done
# Swap
rm -rf "$PROJECT_DIR"
mv "$TEMP_EXTRACT/my-project" "$PROJECT_DIR"
rmdir "$TEMP_EXTRACT" 2>/dev/null || true
ok "Source restored to $PROJECT_DIR"

# ── 7. Restore git history from bundle ───────────────────────────────────────
cd "$PROJECT_DIR"
if [[ -f "$BUNDLE" ]]; then
  info "Restoring git history from bundle: $BUNDLE"
  # Verify bundle
  if git bundle verify "$BUNDLE" 2>/dev/null; then
    # If .git was preserved, just fetch; otherwise clone
    if [[ -d ".git" ]]; then
      git fetch "$BUNDLE" --all 2>&1 | tail -3 || warn "fetch failed (history may already be present)"
    else
      git clone --bare "$BUNDLE" .git-temp 2>&1 | tail -3
      mv .git-temp .git
      git config core.bare false
      git checkout main 2>&1 | tail -3 || git checkout -f HEAD 2>&1 | tail -3
    fi
    ok "Git history restored"
  else
    warn "Bundle verification failed — keeping current git state"
  fi
else
  warn "No git bundle found at $BUNDLE (skipping history restore)"
fi

# ── 8. Install dependencies ──────────────────────────────────────────────────
if command -v bun &>/dev/null; then
  info "Installing dependencies with bun..."
  bun install 2>&1 | tail -5
  ok "Dependencies installed"
else
  warn "bun not found — run 'bun install' manually after installing bun"
fi

# ── 9. Push database schema ──────────────────────────────────────────────────
if [[ -f "prisma/schema.prisma" ]]; then
  info "Pushing prisma schema..."
  bun run db:push 2>&1 | tail -3 || warn "db:push failed (may need manual run)"
fi

# ── 10. Final verification ───────────────────────────────────────────────────
echo ""
ok "=============================================="
ok "  RESTORE COMPLETE"
ok "=============================================="
info "Project: $PROJECT_DIR"
info "Backup:  $TARBALL"
info "Bundle:  ${BUNDLE:-none}"
echo ""
info "Git log (latest 3 commits):"
git log --oneline -3 2>/dev/null || warn "git not available"
echo ""
info "Source files:"
find src -type f 2>/dev/null | wc -l | xargs -I{} echo "  {} files in src/"
echo ""
ok "Next steps:"
echo "  1. cd $PROJECT_DIR"
echo "  2. bun run dev   (start dev server on port 3000)"
echo "  3. Open the Preview Panel to view the app"
echo ""
warn "If the sandbox reset your work, re-run this script to restore."
