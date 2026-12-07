#!/usr/bin/env bash
# take-run.sh - run one Codex demo take and refuse to call it done without a recording.
# A take's report is not evidence that a video exists: two takes drove every beat, reported
# success, and wrote no webm. This wrapper snapshots the video dir, runs codex-run.sh in build
# mode with the demo profile and video dirs writable, then fails loudly unless a new webm of
# real size appeared. It prints the webm path on success, for tighten.sh.
#
#   take-run.sh --repo <dir> --prompt <take.md> --out <take.json> [--timeout <time>] [--model gpt-6.2-sol]
#
# Exit 5: no new recording. Exit 6: recording too small (browser closed before the mark, or the
# page died). Any other non-zero: codex-run.sh's own failure.
set -uo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
core="$(ls -d "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/plugins/cache/gordon-skills/core/* 2>/dev/null | sort -V | tail -1)"
codex_run="${CODEX_RUN:-$core/scripts/codex-run.sh}"
[[ -x "$codex_run" || -f "$codex_run" ]] || { echo "take-run.sh: codex-run.sh not found (looked in $core/scripts)" >&2; exit 2; }
videos="$HOME/.codex/browser-profiles/demo-videos"; profile="$HOME/.codex/browser-profiles/demo"
# A demo take is a driving job, not a build row: it stays on the strong model.
repo=""; prompt=""; out=""; timeout_dur="none"; model="gpt-6.2-sol"
while [[ $# -gt 0 ]]; do case "$1" in
  --repo) repo="$2"; shift 2;; --prompt) prompt="$2"; shift 2;; --out) out="$2"; shift 2;;
  --timeout) timeout_dur="$2"; shift 2;; --model) model="$2"; shift 2;;
  -h|--help) sed -n 2,12p "$0" | sed 's/^# \{0,1\}//'; exit 0;;
  *) echo "take-run.sh: unknown option $1" >&2; exit 2;;
esac; done
[[ -n "$repo" && -n "$prompt" && -n "$out" ]] || { echo "take-run.sh: --repo, --prompt, and --out are required" >&2; exit 2; }
mkdir -p "$videos"
grep -q "__mark()" "$prompt" || { echo "take-run.sh: the brief never calls window.__mark(); without it the login ships and tighten.sh refuses the take" >&2; exit 2; }
grep -q "browser_close" "$prompt" || { echo "take-run.sh: the brief never calls browser_close; a killed browser loses the tail of its recording" >&2; exit 2; }
# A Chrome on the demo profile has `--user-data-dir=<path>` (with =); an idle MCP server (space
# form, no browser launched yet) is not a holder.
if pgrep -f "user-data-dir=/Users/user/.codex/browser-profiles/demo" >/dev/null 2>&1; then
  echo "take-run.sh: a Chrome is already open on the demo profile (pid $(pgrep -f 'user-data-dir=/Users/user/.codex/browser-profiles/demo' | head -1)); a second one cannot take the profile. Wait, or stop only that Chrome: pkill -f 'user-data-dir=/Users/user/.codex/browser-profiles/demo'   (never plain 'pkill -f playwright-mcp', that kills every session's Playwright server)" >&2
  exit 3
fi
before="$(ls "$videos" 2>/dev/null | sort)"
bash "$codex_run" --mode build --model "$model" --repo "$repo" --prompt "$prompt" --out "$out" --timeout "$timeout_dur" \
  --writable "$videos" --writable "$profile"
rc=$?
after="$(ls "$videos" 2>/dev/null | sort)"
new="$(comm -13 <(echo "$before") <(echo "$after") | grep '\.webm$' || true)"
if [[ -z "$new" ]]; then
  echo "take-run.sh: NO RECORDING. Codex exited $rc and reported '$(jq -r '.status // "?"' "$out" 2>/dev/null)', but no new .webm appeared in $videos. The take did not record; do not QA, do not ship, do not trust the report. Check that every browser call in $out.jsonl went to server playwright-demo and that the profile was not held by another server." >&2
  exit 5
fi
# largest new file is the page that ran the beats
best=""; best_size=0
while IFS= read -r f; do s=$(stat -f %z "$videos/$f"); [[ $s -gt $best_size ]] && { best="$f"; best_size=$s; }; done <<<"$new"
if [[ $best_size -lt 20000 ]]; then
  echo "take-run.sh: recording is only ${best_size} bytes ($videos/$best); the page closed almost at once. Not a take." >&2
  exit 6
fi
[[ $rc -ne 0 ]] && { echo "take-run.sh: codex-run.sh exited $rc; recording exists at $videos/$best but the run failed, read $out" >&2; exit $rc; }
echo "$videos/$best"
