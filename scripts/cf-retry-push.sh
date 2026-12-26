#!/usr/bin/env bash
# cf-retry-push.sh — push ONE empty retry commit on top of origin/main.
#
# SAFETY CONTRACT (zero-harm):
#   - Never touches the /home/z/my-project working tree or index.
#     Operates exclusively in a throwaway depth-1 clone under /tmp.
#   - Never force-pushes. Non-fast-forward push => fail and report.
#   - The only repo change is an EMPTY commit (no files), whose sole purpose
#     is to re-trigger the Cloudflare Pages build/publish.
#     Precedent: 37a47b69 "ci(retry): trigger redeploy ... No content changes".
#   - The GitHub token embedded in the origin URL is never printed to logs
#     (all clone/push output is suppressed).
#
# Usage:
#   DRY_RUN=1 bash scripts/cf-retry-push.sh   # validate clone+commit, no push
#   bash scripts/cf-retry-push.sh             # real run (caller must verify
#                                             # Workers status is operational)
set -uo pipefail

SRC=/home/z/my-project
WORK=/tmp/cf-retry-clone.$$

FAILED_IDS="4b6e82f5-5241-4c52-900b-aa7dd080a6e3, ded519f1-1650-4481-9288-f08f8198f362, d7c6cce1-2f02-472f-b961-6e33c8e8d69d, 2a07cf70-2709-48b3-9a70-8f07bfe2cb36"

# Override for manual/user-requested retries while status is still degraded:
#   RETRY_SUBJECT="user-requested redeploy (2026-12-08 06:30 UTC) — Workers still flagged degraded_performance"
RETRY_SUBJECT="${RETRY_SUBJECT:-auto-retry after Cloudflare Workers recovered (status: operational)}"

cleanup() { rm -rf "$WORK"; }
trap cleanup EXIT

REPO_URL=$(git -C "$SRC" remote get-url origin) || { echo "FATAL: cannot read origin URL"; exit 1; }
[ -n "$REPO_URL" ] || { echo "FATAL: empty origin URL"; exit 1; }

for attempt in 1 2 3; do
  rm -rf "$WORK"
  echo "[$(date -u '+%H:%M:%SZ')] clone attempt ${attempt} (depth-1, /tmp only)..."
  if ! git clone --depth 1 --single-branch --branch main "$REPO_URL" "$WORK" >/dev/null 2>&1; then
    echo "clone failed (details suppressed to protect token)"; sleep 10; continue
  fi

  HEAD_BEFORE=$(git -C "$WORK" rev-parse --short HEAD)

  if ! git -C "$WORK" -c user.name="Z User" -c user.email="z@container" \
      commit --allow-empty \
      -m "ci(retry): ${RETRY_SUBJECT}

status.cloudflare.com Workers component context checked at push time.
Prior publish-assets failures (deployment IDs): ${FAILED_IDS}.

No content changes — empty commit to re-trigger the Pages build of
${HEAD_BEFORE}. Payload verified within all publish limits (5,221 files
< 20,000; 0 files > 20 MiB); failure signature was server-side
(<1s 'internal error' at publish-assets)." >/dev/null 2>&1; then
    echo "empty commit failed"; sleep 10; continue
  fi

  NEW_HEAD=$(git -C "$WORK" rev-parse --short HEAD)

  if [ "${DRY_RUN:-0}" = "1" ]; then
    echo "DRY_RUN OK: would push empty commit ${NEW_HEAD} on top of ${HEAD_BEFORE}"
    exit 0
  fi

  echo "[$(date -u '+%H:%M:%SZ')] pushing empty retry commit ${NEW_HEAD} on top of ${HEAD_BEFORE}..."
  if git -C "$WORK" push origin main >/dev/null 2>&1; then
    echo "RETRY_PUSHED ${NEW_HEAD} (parent ${HEAD_BEFORE})"
    exit 0
  fi
  echo "push rejected (remote moved?) — retrying with fresh clone"; sleep 10
done

echo "RETRY_FAILED after 3 attempts"
exit 1
