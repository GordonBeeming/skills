#!/usr/bin/env bash
# open.sh - open a Browser.app page at an exact page size, in the right profile.
#
# Browser 0.1.4+ sizes the page itself with --viewport (browser chrome excluded). A visible window is
# still limited by the main display (a laptop screen gives about 1100x624 for a 1920x1080 ask), but a
# page opened headless gets the exact size and keeps it when it's shown. So a visible page is opened
# headless at the size, then shown: User sees it and the size is exact on any display.
#
# Usage: open.sh <url> [--viewport WxH] [--project | --profile <name> | --private] [--headless]
#                [--cursor] [--strict] [-- <extra browser page open flags>]
#   Profile: --project (the default inside a git repo) is browser-profile.sh's <owner>/<repo>, created
#   on first use. Outside a repo, pick --profile <name> or --private; there is no silent default.
#   A visible window unless --headless. Waits for the page to go idle.
# Prints JSON: {"id","profile","asked":"WxH","got":"WxH","capped":bool}. Exit 6 when the size isn't
# exact and --strict was passed; otherwise a mismatch is reported on stderr and the page stays open.
set -uo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
url=""; vp=""; mode=""; profile=""; headless=0; cursor=0; strict=0; extra=()
while (( $# > 0 )); do
  case "$1" in
    --viewport) vp="$2"; shift 2 ;;
    --project) mode=project; shift ;;
    --profile) mode=named; profile="$2"; shift 2 ;;
    --private) mode=private; shift ;;
    --headless) headless=1; shift ;;
    --cursor) cursor=1; shift ;;
    --strict) strict=1; shift ;;
    --) shift; extra=("$@"); break ;;
    -h|--help) sed -n '2,15p' "$0"; exit 0 ;;
    -*) echo "open.sh: unknown flag $1" >&2; exit 2 ;;
    *) [[ -z "$url" ]] && url="$1" || { echo "open.sh: one url only" >&2; exit 2; }; shift ;;
  esac
done
[[ -n "$url" ]] || { echo "open.sh: <url> is required" >&2; exit 2; }
if [[ -n "$vp" && ! "$vp" =~ ^[0-9]+x[0-9]+$ ]]; then echo "open.sh: --viewport WxH" >&2; exit 2; fi
"$here/ensure-running.sh" || exit $?
browser page help 2>&1 | grep -q -- '--viewport' \
  || { echo "open.sh: this Browser.app has no --viewport; update it to 0.1.4 or later" >&2; exit 2; }

if [[ -z "$mode" ]]; then
  if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then mode=project; else
    echo "open.sh: not in a git repo, so name the profile: --profile <name> or --private" >&2; exit 2
  fi
fi
args=()
case "$mode" in
  project) profile="$("$here/browser-profile.sh" --create)" || exit $?; args+=(--profile "$profile") ;;
  named)   args+=(--profile "$profile") ;;
  private) profile="Private"; args+=(--private) ;;
esac
# Always open headless: with a size it's the only way to get it exact; shown afterwards when visible.
args+=(--headless)
(( cursor )) && args+=(--cursor)
[[ -n "$vp" ]] && args+=(--viewport "$vp")

# ${a[@]+"${a[@]}"}: macOS bash 3.2 treats an empty array as unbound under set -u.
out="$(browser page open "$url" ${args[@]+"${args[@]}"} --wait-idle --json ${extra[@]+"${extra[@]}"})" || { echo "$out" >&2; exit 1; }
id="$(jq -r '.page.id // empty' <<<"$out")"
[[ -n "$id" ]] || { echo "open.sh: no page id in: $out" >&2; exit 1; }
(( headless )) || browser page show "$id" >/dev/null || echo "open.sh: couldn't show $id; it's still open headless" >&2
got="$(browser page eval "$id" 'return innerWidth + "x" + innerHeight' --raw 2>/dev/null)"

capped=false
if [[ -n "$vp" && "$got" != "$vp" ]]; then
  capped=true
  echo "open.sh: asked for $vp, the page is $got" >&2
fi
jq -cn --arg id "$id" --arg p "$profile" --arg a "${vp:-default}" --arg g "$got" --argjson c "$capped" \
  '{id: $id, profile: $p, asked: $a, got: $g, capped: $c}'
[[ "$capped" == true && $strict -eq 1 ]] && exit 6
exit 0
