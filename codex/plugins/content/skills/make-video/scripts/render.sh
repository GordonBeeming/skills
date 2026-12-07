#!/usr/bin/env bash
# render.sh - renders the project in each format, writes a poster, prints an ffprobe summary.
#   render.sh --project <dir> --slug <slug> [--formats 16x9,9x16]
# Output: <project>/out/<slug>-<format>.mp4 and <slug>-<format>-poster.png.
# H.264 at CRF 16 with yuv420p: screen text on flat colour smears at the default CRF, and the
# pixel format keeps QuickTime and LinkedIn happy. Audio AAC. Nothing resamples the frame rate.
set -euo pipefail
project="" slug="" formats="16x9,9x16"
while [[ $# -gt 0 ]]; do
  case "$1" in
    --project) project="$2"; shift 2 ;;
    --slug) slug="$2"; shift 2 ;;
    --formats) formats="$2"; shift 2 ;;
    *) echo "render.sh: unknown argument $1" >&2; exit 2 ;;
  esac
done
[[ -n "$project" && -n "$slug" && -d "$project" ]] || { echo "usage: render.sh --project <dir> --slug <slug> [--formats 16x9,9x16]" >&2; exit 2; }
mkdir -p "$project/out"
cd "$project"
IFS=',' read -r -a list <<<"$formats"
for f in "${list[@]}"; do
  case "$f" in
    16x9) comp="Video16x9" ;;
    9x16) comp="Video9x16" ;;
    *) echo "render.sh: unknown format $f (16x9, 9x16)" >&2; exit 2 ;;
  esac
  mp4="out/$slug-$f.mp4"
  npx remotion render "$comp" "$mp4" --codec h264 --crf 16 --pixel-format yuv420p --audio-codec aac --log error
  npx remotion still "$comp" "out/$slug-$f-poster.png" --frame 45 --log error
  dur="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$mp4")"
  size="$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate -of csv=p=0 "$mp4")"
  loud="$(ffmpeg -i "$mp4" -af volumedetect -f null - 2>&1 | grep -oE 'mean_volume: [-0-9.]+ dB' || echo 'mean_volume: n/a')"
  echo "$f: $mp4 ${dur}s $size $loud"
done
