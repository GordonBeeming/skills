#!/usr/bin/env bash
# mux-narration.sh - lay narration lines onto a silent (or click-only) video at given start times.
#   mux-narration.sh --video <in.mp4> --lines <lines.json> --out <out.mp4> [--gain-db <n>]
# lines.json: [ { "file": "<wav>", "start": <seconds> }, ... ] in any order. Speech is normalised to
# about -18 dB mean (loudnorm on the speech bus only, so a click or a stinger in the video's own
# track is not ridden up), then mixed over the video's existing audio when it has one, and limited.
# A line that would start after the video ends is an error; a line that overlaps the next one is
# reported and kept, since the storyboard, not the mixer, decides what to cut.
set -euo pipefail
video="" lines="" out="" gain=0
while [[ $# -gt 0 ]]; do
  case "$1" in
    --video) video="$2"; shift 2 ;;
    --lines) lines="$2"; shift 2 ;;
    --out) out="$2"; shift 2 ;;
    --gain-db) gain="$2"; shift 2 ;;
    *) echo "mux-narration.sh: unknown argument $1" >&2; exit 2 ;;
  esac
done
[[ -f "$video" && -f "$lines" && -n "$out" ]] || { echo "usage: mux-narration.sh --video <mp4> --lines <json> --out <mp4>" >&2; exit 2; }
command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null && command -v jq >/dev/null || { echo "mux-narration.sh: ffmpeg, ffprobe and jq are required" >&2; exit 2; }

vdur="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$video")"
has_audio="$(ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 "$video" | head -1)"
n="$(jq 'length' "$lines")"
[[ "$n" -gt 0 ]] || { echo "mux-narration.sh: no lines" >&2; exit 2; }

inputs=(-i "$video")
filters=()
speech=""
idx=1
prev_end=0
while IFS=$'\t' read -r file start; do
  [[ -f "$file" ]] || { echo "mux-narration.sh: missing $file" >&2; exit 1; }
  awk -v s="$start" -v d="$vdur" 'BEGIN { exit (s < d) ? 0 : 1 }' || { echo "mux-narration.sh: line at ${start}s starts after the video ends (${vdur}s)" >&2; exit 1; }
  ldur="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$file")"
  awk -v s="$start" -v p="$prev_end" 'BEGIN { exit (s + 0.001 < p) ? 0 : 1 }' && echo "mux-narration.sh: line at ${start}s overlaps the previous line (ends ${prev_end}s); fix the storyboard" >&2
  prev_end="$(awk -v s="$start" -v l="$ldur" 'BEGIN { printf "%.3f", s + l }')"
  ms="$(awk -v s="$start" 'BEGIN { printf "%d", s * 1000 }')"
  inputs+=(-i "$file")
  filters+=("[$idx:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${ms}|${ms}[n$idx]")
  speech+="[n$idx]"
  idx=$((idx + 1))
done < <(jq -r 'sort_by(.start)[] | [.file, (.start|tostring)] | @tsv' "$lines")

filters+=("${speech}amix=inputs=$((idx - 1)):normalize=0:dropout_transition=0,loudnorm=I=-18:TP=-1.5:LRA=11,volume=${gain}dB[speech]")
if [[ -n "$has_audio" ]]; then
  filters+=("[0:a]aresample=48000,aformat=channel_layouts=stereo[bed]")
  filters+=("[bed][speech]amix=inputs=2:normalize=0:dropout_transition=0,alimiter=limit=0.95,apad[mix]")
else
  filters+=("[speech]alimiter=limit=0.95,apad[mix]")
fi
# The output is exactly the video's length: the mix is padded with silence and cut at the video's
# end. -shortest used to end the file at the last spoken line and drop the end card after it.
fc="$(IFS=';'; echo "${filters[*]}")"
ffmpeg -v error -y "${inputs[@]}" -filter_complex "$fc" -map 0:v -map "[mix]" -c:v copy -c:a aac -b:a 192k -t "$vdur" "$out"
ffmpeg -i "$out" -af volumedetect -f null - 2>&1 | grep -E 'mean_volume|max_volume' | sed 's/^.*\] //'
echo "narrated -> $out"
