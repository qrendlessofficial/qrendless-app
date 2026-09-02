#!/usr/bin/env bash
# One-command restore: bash /home/z/my-project/.backups/RESTORE_NOW.sh
exec bash /home/z/my-project/.backups/restore.sh "$@"
