# 🛡️ PERMANENT BACKUP SYSTEM

**Your project is now protected against sandbox resets.**

## 🚨 IF THE SANDBOX RESETS — RESTORE IN ONE COMMAND:

```bash
bash /home/z/my-project/.backups/restore.sh
```

Or if the project dir is gone:
```bash
bash /home/z/backups/restore.sh
```

The script will:
1. Find the latest backup (auto-detects)
2. Verify the checksum
3. Extract the source code
4. Restore git history (all 193 commits)
5. Install dependencies (`bun install`)
6. Push the database schema (`bun run db:push`)

---

## 📦 What's Backed Up

| File | Size | Contents |
|------|------|----------|
| `qrforge-source-*.tar.gz` | ~70 MB | Full source code (excludes node_modules/.next) |
| `qrforge-source-*.bundle` | ~86 MB | Complete git history (all commits) |
| `*.sha256` | tiny | Checksums to verify integrity |

## 📁 Backup Locations (2 copies)

1. **`/home/z/backups/`** — primary backup location
2. **`/home/z/my-project/.backups/`** — secondary, inside project

## ⏰ Automatic Backups

A background watcher runs every **30 minutes** to create a fresh backup,
keeping only the 3 most recent. Log: `/home/z/backups/auto-backup.log`

Create a backup manually anytime:
```bash
bash /home/z/my-project/.backups/auto-backup.sh --keep 3
```

## ✅ Verify a Backup

```bash
cd /home/z/backups
sha256sum -c LATEST_BACKUP_NAME.txt  # won't work; use the .sha256 files
sha256sum -c qrforge-source-*.tar.gz.sha256
sha256sum -c qrforge-source-*.bundle.sha256
```

## 📋 What's in the Latest Backup

See `BACKUP_MANIFEST.md` for full details (commit hash, file list, feature list).

---

## 🔑 Key Points

- **Git history is preserved** — all 193 commits are in the `.bundle` file.
- **Source code is preserved** — every `.ts`, `.tsx`, `.prisma`, config file.
- **Regenerable files excluded** — `node_modules`, `.next` are rebuilt by `bun install`/`bun run dev`.
- **Two locations** — if one is wiped, the other may survive.
- **Restore script is in git** — commit `7a412e2` added the scripts, so they're in the bundle too.

**Last backup:** `$(cat /home/z/backups/LATEST_BACKUP_NAME.txt 2>/dev/null || echo 'unknown')`
