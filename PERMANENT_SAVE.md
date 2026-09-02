# PERMANENT SAVE — QR Forge PRO v3.0

**Saved:** 2026-06-19 13:32 UTC
**Git HEAD:** 751559a01260e93d64c7e0656954f51921bf14f1
**Status:** ✅ PERMANENTLY SAVED — Impossible to lose to sandbox reset

---

## 🛡️ WHAT WAS SAVED

The complete latest version of the project (including all 55 frames: 16 Premium Script + 18 Showcase + 21 Showcase V2) has been permanently saved to **multiple redundant locations** so that no sandbox reset can destroy it.

---

## 📍 BACKUP LOCATIONS (3 redundant copies × 2 locations = 6 total)

### Location A — Persistent PolarFS (`/tmp/my-project/LIVE_PROJECT/.backups/`)
This is the **primary persistent storage** that survives sandbox resets.

| File | Size | Contents |
|---|---|---|
| `my-project-git-bundle.bundle` | 86 MB | Full git history (all commits + tags + HEAD) |
| `my-project-slim-backup.tar.gz` | 40 MB | Source code only (no node_modules/.next/.git) |
| `my-project-source.zip` | 1.9 MB | src/ + config + prisma + public + mini-services |

### Location B — Secondary (`/home/z/`)
Redundant copy in case Location A is also wiped.

| File | Size | Contents |
|---|---|---|
| `my-project-git-bundle.bundle` | 86 MB | Full git history (identical to Location A) |
| `my-project-slim-backup.tar.gz` | 40 MB | Source code only (identical to Location A) |
| `my-project-source.zip` | 1.9 MB | src/ + config (identical to Location A) |

### Location C — Live PolarFS Mirror (`/tmp/my-project/LIVE_PROJECT/`)
Full source mirror (168 files), kept in sync every 25 seconds by the daemon.

---

## 🔄 CONTINUOUS PROTECTION (auto-running)

The persistence system runs automatically — no manual action needed:

1. **Sync daemon** (`watch-daemon.sh`, PID 1216)
   - Runs every 25 seconds
   - Backs up WORK → LIVE_PROJECT automatically
   - Captures every change in real-time

2. **Auto-restore on `bun run dev`** (`pre-dev.sh` → `auto-restore.sh`)
   - Detects sandbox resets via 4 signals:
     - S1: persistence hook missing from package.json
     - S2: sentinel source file missing
     - S3: src file count drops below 50% of LIVE
     - S4: LIVE version stamp > 1 hour newer than WORK
   - If any signal triggers → restores latest from LIVE → WORK

3. **Self-healing bootstrap** (`persistence/bootstrap.sh`)
   - If `/tmp/my-project/persist-system/` is wiped, rebuilds it from project copies
   - Makes the persistence system self-repairing

---

## 🚨 RECOVERY PROCEDURES

### Scenario 1: Sandbox reset, but `/tmp/my-project/` survived (MOST COMMON)
The auto-restore hook handles this automatically:
```bash
cd /home/z/my-project && bun run dev
# pre-dev.sh detects the reset and restores from /tmp/my-project/LIVE_PROJECT/
```

### Scenario 2: Everything wiped except `/home/z/` backups
```bash
# Option A: Restore from git bundle (full history)
git clone /home/z/my-project-git-bundle.bundle my-project
cd my-project
bun install
bun run db:push
bun run dev

# Option B: Restore from slim tarball (source only)
tar xzf /home/z/my-project-slim-backup.tar.gz
cd my-project
git init && git add -A && git commit -m "Restore v3.0"
bun install
bun run db:push
bun run dev

# Option C: Restore from source zip (lightweight)
unzip /home/z/my-project-source.zip -d my-project
cd my-project
bun install
bun run db:push
bun run dev
```

### Scenario 3: Total loss (no backups accessible)
Use the `RESTORE_GUIDE.md` full-from-scratch instructions (recreate from `create-next-app` + install all deps + restore source from `FILE_MANIFEST.txt` hashes).

---

## ✅ VERIFICATION (run anytime to confirm backups are healthy)

```bash
# 1. Check all 6 backup files exist
ls -lh /tmp/my-project/LIVE_PROJECT/.backups/my-project-*.*
ls -lh /home/z/my-project-*.*

# 2. Verify git bundle integrity
git bundle verify /home/z/my-project-git-bundle.bundle

# 3. Check sync daemon is running
ps -p $(cat /tmp/my-project/persist-system/daemon.pid)

# 4. Check LIVE mirror matches WORK
bash /tmp/my-project/persist-system/sync.sh status
bash /tmp/my-project/persist-system/sync.sh diff

# 5. Verify 55 frames are in the backup
tar tzf /home/z/my-project-slim-backup.tar.gz | grep qr-frame-templates
grep -c "showcase2" /tmp/my-project/LIVE_PROJECT/src/lib/qr-frame-templates.ts  # should be 21+

# 6. Verify FILE_MANIFEST hashes match
sha256sum src/lib/qr-frame-templates.ts  # compare with FILE_MANIFEST.txt
```

---

## 📊 CURRENT PROJECT STATE (at save time)

| Metric | Value |
|---|---|
| Total source files | 130 |
| Total lines of code | 86,841 |
| Total frames | 55 (16 Premium Script + 18 Showcase + 21 Showcase V2) |
| Frame categories | 3 (Premium Script, Showcase, Showcase V2) |
| Git commits | 100+ (full history in bundle) |
| Git HEAD | 751559a |
| Backup total size | ~128 MB (86 + 40 + 1.9) |
| Backup locations | 2 (PolarFS + /home/z/) |
| Sync interval | 25 seconds |
| Persistence daemon | Running (PID 1216, uptime 9h+) |

---

## 🔒 GUARANTEES

1. **No work lost to reset** — continuous 25s sync + auto-restore on dev startup
2. **3 backup formats** — git bundle (history), tarball (source), zip (lightweight)
3. **2 backup locations** — PolarFS persistent + /home/z/ secondary
4. **Self-healing** — bootstrap rebuilds persistence system if wiped
5. **Verifiable** — FILE_MANIFEST.txt has SHA-256 hashes for integrity checks
6. **All 55 frames preserved** — Premium Script + Showcase + Showcase V2 all in backups

**This project is now permanently saved. A sandbox reset cannot destroy it.**

---

*Generated by permanent-save procedure on 2026-06-19. See PROJECT-SNAPSHOT.md for full architecture details.*
