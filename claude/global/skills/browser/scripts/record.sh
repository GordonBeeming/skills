#!/usr/bin/env bash
# record.sh - record a Browser.app page to an MP4.
#
# `browser page record` writes JPEG frames plus frames.ffconcat (real per-frame timing, about 15 fps on
# 0.1.3). stop turns them into a constant 30 fps H.264 MP4 with even dimensions, the app's own line.
#
# Usage: record.sh start <page id> <frames dir> [--cursor] [--quality N]
#        record.sh stop  <page id> <out.mp4>
# stop prints JSON: {"mp4","frames","width","height","seconds"}. Exit 5 when no frames were written.
set -uo pipefail

cmd="${1:-}"; id="${2:-}"; target="${3:-}"
[[ -n "$cmd" && -n "$id" && -n "$target" ]] || { sed -n '7,9p' "$0" >&2; exit 2; }
shift 3

state_file() { printf '%s/browser-record-%s' "${TMPDIR:-/tmp}" "$1"; }

case "$cmd" in
  start)
    mkdir -p "$target"
    browser page record start "$id" --out "$target" "$@" --json >/dev/null || exit 1
    printf '%s\n' "$target" > "$(state_file "$id")"
    echo "recording $id into $target" >&2 ;;
  stop)
    out="$(browser page record stop "$id" --json)" || { echo "$out" >&2; exit 1; }
    dir="$(jq -r '.path // empty' <<<"$out")"; [[ -n "$dir" ]] || dir="$(cat "$(state_file "$id")" 2>/dev/null)"
    frames="$(jq -r '.frameCount // 0' <<<"$out")"
    rm -f "$(state_file "$id")"
    if [[ -z "$dir" || ! -f "$dir/frames.ffconcat" || "$frames" -eq 0 ]]; then
      echo "record.sh: no frames recorded for $id" >&2; exit 5
    fi
    mkdir -p "$(dirname "$target")"
    ffmpeg -loglevel error -y -f concat -safe 0 -i "$dir/frames.ffconcat" \
      -vf 'fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p' -c:v libx264 -crf 18 "$target" || exit 1
    probe="$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -show_entries format=duration -of json "$target")"
    jq -c --arg mp4 "$target" --argjson f "$frames" \
      '{mp4: $mp4, frames: $f, width: .streams[0].width, height: .streams[0].height, seconds: (.format.duration | tonumber)}' <<<"$probe" ;;
  *) echo "record.sh: start|stop" >&2; exit 2 ;;
esac
