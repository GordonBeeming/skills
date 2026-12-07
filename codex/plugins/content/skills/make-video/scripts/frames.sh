#!/usr/bin/env bash
# frames.sh - renders three stills per scene (entrance landed, middle, just before the exit) for the QA
# look, so motion is checked at three points, not one frame.
#   frames.sh --project <dir> [--format 16x9]
# Output: <project>/out/frames-<format>/element-<n>.png, three per scene in order (frame numbers
# in index.txt), plus which scene each is so the reader knows what it is looking at.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
project="" format="16x9"
while [[ $# -gt 0 ]]; do
  case "$1" in
    --project) project="$2"; shift 2 ;;
    --format) format="$2"; shift 2 ;;
    *) echo "frames.sh: unknown argument $1" >&2; exit 2 ;;
  esac
done
[[ -n "$project" && -d "$project" ]] || { echo "usage: frames.sh --project <dir> [--format 16x9]" >&2; exit 2; }
case "$format" in 16x9) comp="Video16x9" ;; 9x16) comp="Video9x16" ;; *) echo "frames.sh: unknown format $format" >&2; exit 2 ;; esac
dir="$project/out/frames-$format"; rm -rf "$dir"; mkdir -p "$dir"
frames="$(node "$here/scene-frames.mjs" --project "$project" | jq -r '[.scenes[] | (.from + ([20, .durationInFrames - 15] | min)), (.from + (.durationInFrames / 2 | floor)), (.from + .durationInFrames - 14)] | map(tostring) | join(",")')"
( cd "$project" && npx remotion render "$comp" "$dir" --frames="$frames" --image-format=png --log error )
node "$here/scene-frames.mjs" --project "$project" | jq -r '.scenes | to_entries[] | "\(.key): \(.value.id) \(.value.type) from \(.value.from) (\(.value.seconds)s): stills at \(.value.from + ([20, .value.durationInFrames - 15] | min)), \(.value.from + (.value.durationInFrames / 2 | floor)), \(.value.from + .value.durationInFrames - 14)"' > "$dir/index.txt"
ls "$dir"/*.png | wc -l | xargs printf 'stills: %s in %s\n' "$dir"
cat "$dir/index.txt"
