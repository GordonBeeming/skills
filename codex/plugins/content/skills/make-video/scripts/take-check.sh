#!/usr/bin/env bash
# take-check.sh - the recording guard for a take Claude drives itself.
#   take-check.sh begin              before the first browser call: refuses if another browser holds
#                                    the demo profile; snapshots the video dir to ~/Developer/ai-runs/.take-snapshot
#   take-check.sh end                after browser_close: prints the new webm path, or exits 5 (none)
#                                    or 6 (too small). A take without a new webm is not a take.
# The Codex-driven equivalent is take-run.sh, which wraps codex-run.sh with the same checks.
set -uo pipefail
videos="$HOME/.codex/browser-profiles/demo-videos"; snap="${AI_RUNS_DIR:-$HOME/Developer/ai-runs}/.take-snapshot"
mkdir -p "$videos" "$(dirname "$snap")"
case "${1:-}" in
  begin)
    # A Chrome on the demo profile has `--user-data-dir=<path>` (with =). The MCP server's own args use
    # a space and it only launches Chrome on its first browser call, so an idle server is not a holder.
    if pgrep -f "user-data-dir=/Users/user/.codex/browser-profiles/demo" >/dev/null 2>&1; then
      echo "take-check: a Chrome is already open on the demo profile (pid $(pgrep -f 'user-data-dir=/Users/user/.codex/browser-profiles/demo' | head -1)); another session's take is running, or it never closed its browser. Wait, or stop only that Chrome: pkill -f 'user-data-dir=/Users/user/.codex/browser-profiles/demo'   (never plain 'pkill -f playwright-mcp')" >&2; exit 3
    fi
    ls "$videos" 2>/dev/null | sort > "$snap"; echo "take-check: snapshot taken ($(wc -l < "$snap" | tr -d ' ') existing files); drive the take now";;
  end)
    [[ -f "$snap" ]] || { echo "take-check: no snapshot; run 'take-check.sh begin' before the take" >&2; exit 2; }
    new="$(comm -13 "$snap" <(ls "$videos" 2>/dev/null | sort) | grep '\.webm$' || true)"
    [[ -z "$new" ]] && { echo "take-check: NO RECORDING. No new .webm in $videos since begin. The browser did not record (wrong server, or browser_close never ran). Do not QA, do not ship." >&2; exit 5; }
    best=""; best_size=0
    while IFS= read -r f; do s=$(stat -f %z "$videos/$f"); [[ $s -gt $best_size ]] && { best="$f"; best_size=$s; }; done <<<"$new"
    [[ $best_size -lt 20000 ]] && { echo "take-check: recording is only ${best_size} bytes ($videos/$best); the page closed almost at once. Not a take." >&2; exit 6; }
    rm -f "$snap"; echo "$videos/$best";;
  *) sed -n 2,7p "$0" | sed 's/^# \{0,1\}//'; exit 2;;
esac
