#!/usr/bin/env bash
# ============================================================================
# QRForge PRO — Auto-Backup Script
# ============================================================================
# Creates a fresh timestamped backup of the project source + git history.
# Run manually or on a schedule (cron) to keep backups current.
#
# Usage:
#   bash auto-backup.sh                # create new backup
#   bash auto-backup.sh --keep 5       # keep only the 5 most recent backups
#
# Schedule (run every 30 min):
#   crontab -e
#   */30 * * * * /home/z/my-project/.backups/auto-backup.sh --keep 3 >> /home/z/backups/auto-backup.log 2>&1
# ============================================================================
set -euo pipefail

PROJECT_DIR="/home/z/my-project"
BACKUP_DIR="/home/z/backups"
KEEP_COUNT="${2:-5}"  # default keep 5 most recent

mkdir -p "$BACKUP_DIR"
mkdir -p "$PROJECT_DIR/.backups"

TIMESTAMP=$(date +%Y%m%d-%H%M%S)
BACKUP_NAME="qrforge-source-${TIMESTAMP}"

echo "[$(date -u +"%Y-%m-%dT%H:%M:%SZ")] Starting backup: $BACKUP_NAME"

# ── 1. Commit any uncommitted changes to git first (so bundle has them) ──────
cd "$PROJECT_DIR"
if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "[$(date -u +"%Y-%m-%dT%H:%M:%SZ")] Committing uncommitted changes..."
  git add -A
  git commit -m "auto-backup ${TIMESTAMP}" --no-verify 2>&1 | tail -2 || true
fi

# ── 2. Create source tarball ─────────────────────────────────────────────────
echo "[$(date -u +"%Y-%m-%dT%H:%M:%SZ")] Creating source tarball..."
tar czf "$BACKUP_DIR/${BACKUP_NAME}.tar.gz" \
  --exclude='node_modules' \
  --exclude='.next' \
  --exclude='.git' \
  --exclude='QRFORGE_PRO_BACKUP' \
  --exclude='tool-results' \
  --exclude='upload' \
  --exclude='dev.log' \
  --exclude='*.log' \
  --exclude='.backups' \
  -C /home/z my-project 2>/dev/null

# ── 3. Create git bundle ─────────────────────────────────────────────────────
echo "[$(date -u +"%Y-%m-%dT%H:%M:%SZ")] Creating git bundle..."
git bundle create "$BACKUP_DIR/${BACKUP_NAME}.bundle" --all 2>&1 | tail -1

# ── 4. Generate checksums ────────────────────────────────────────────────────
sha256sum "$BACKUP_DIR/${BACKUP_NAME}.tar.gz" > "$BACKUP_DIR/${BACKUP_NAME}.tar.gz.sha256"
sha256sum "$BACKUP_DIR/${BACKUP_NAME}.bundle" > "$BACKUP_DIR/${BACKUP_NAME}.bundle.sha256"

# ── 5. Copy to project .backups dir (second location) ────────────────────────
cp "$BACKUP_DIR/${BACKUP_NAME}.tar.gz" "$PROJECT_DIR/.backups/" 2>/dev/null || true
cp "$BACKUP_DIR/${BACKUP_NAME}.bundle" "$PROJECT_DIR/.backups/" 2>/dev/null || true
cp "$BACKUP_DIR/${BACKUP_NAME}.tar.gz.sha256" "$PROJECT_DIR/.backups/" 2>/dev/null || true
cp "$BACKUP_DIR/${BACKUP_NAME}.bundle.sha256" "$PROJECT_DIR/.backups/" 2>/dev/null || true

# ── 6. Update LATEST pointer ─────────────────────────────────────────────────
echo "$BACKUP_NAME" > "$BACKUP_DIR/LATEST_BACKUP_NAME.txt"
cp "$BACKUP_DIR/LATEST_BACKUP_NAME.txt" "$PROJECT_DIR/.backups/" 2>/dev/null || true

# ── 7. Prune old backups (keep most recent KEEP_COUNT) ───────────────────────
if [[ "$1" == "--keep" && "$KEEP_COUNT" =~ ^[0-9]+$ ]]; then
  echo "[$(date -u +"%Y-%m-%dT%H:%M:%SZ")] Pruning old backups (keeping $KEEP_COUNT)..."
  ls -t "$BACKUP_DIR"/qrforge-source-*.tar.gz 2>/dev/null | tail -n +"$((KEEP_COUNT + 1))" | while read -r old; do
    base="${old%.tar.gz}"
    rm -f "$old" "${base}.bundle" "${old}.sha256" "${base}.bundle.sha256" 2>/dev/null || true
    echo "  removed: $(basename "$old")"
  done
fi

# ── 8. Report ────────────────────────────────────────────────────────────────
SIZE_TAR=$(du -h "$BACKUP_DIR/${BACKUP_NAME}.tar.gz" | cut -f1)
SIZE_BUN=$(du -h "$BACKUP_DIR/${BACKUP_NAME}.bundle" | cut -f1)
echo "[$(date -u +"%Y-%m-%dT%H:%M:%SZ")] Backup complete:"
echo "  tarball: $BACKUP_DIR/${BACKUP_NAME}.tar.gz ($SIZE_TAR)"
echo "  bundle:  $BACKUP_DIR/${BACKUP_NAME}.bundle ($SIZE_BUN)"
echo "  commit:  $(git log -1 --format='%h %s')"
