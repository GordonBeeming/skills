#!/usr/bin/env bash
# new-project.sh - creates a video project from the template and the run's data files.
#   new-project.sh --out <dir> --scenes <scenes.json> [--timings <timings.json>] [--media <dir>]
#                  (--brand <key> | --custom <answers.json>) [--no-install]
# The project is complete after this: `npx remotion studio` previews it, render.sh renders it.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
template="$here/../assets/template"
out="" scenes="" timings="" media="" brand="" custom="" install=1
while [[ $# -gt 0 ]]; do
  case "$1" in
    --out) out="$2"; shift 2 ;;
    --scenes) scenes="$2"; shift 2 ;;
    --timings) timings="$2"; shift 2 ;;
    --media) media="$2"; shift 2 ;;
    --brand) brand="$2"; shift 2 ;;
    --custom) custom="$2"; shift 2 ;;
    --no-install) install=0; shift ;;
    *) echo "new-project.sh: unknown argument $1" >&2; exit 2 ;;
  esac
done
[[ -n "$out" && -n "$scenes" && ( -n "$brand" || -n "$custom" ) ]] || {
  echo "usage: new-project.sh --out <dir> --scenes <scenes.json> [--timings <timings.json>] [--media <dir>] (--brand <key> | --custom <answers.json>) [--no-install]" >&2; exit 2; }
[[ -f "$scenes" ]] || { echo "new-project.sh: scenes file not found: $scenes" >&2; exit 2; }
jq -e '.scenes | type == "array" and length > 0' "$scenes" >/dev/null || { echo "new-project.sh: $scenes has no scenes[]" >&2; exit 2; }

mkdir -p "$out"
# Copy the template but never clobber a project's own node_modules or renders on a re-run.
rsync -a --exclude node_modules --exclude out --exclude .gitkeep "$template/" "$out/"
mkdir -p "$out/src/data" "$out/public/narration" "$out/public/media"
cp "$scenes" "$out/src/data/scenes.json"
if [[ -n "$timings" && -f "$timings" ]]; then cp "$timings" "$out/src/data/timings.json"; else echo '{}' > "$out/src/data/timings.json"; fi
if [[ -n "$media" && -d "$media" ]]; then rsync -a "$media/" "$out/public/media/"; fi

if [[ -n "$brand" ]]; then node "$here/theme.mjs" --brand "$brand" --project "$out"
else node "$here/theme.mjs" --custom "$custom" --project "$out"; fi

if [[ $install -eq 1 ]]; then
  ( cd "$out" && npm install --no-audit --no-fund --silent )
fi
echo "project ready: $out"
