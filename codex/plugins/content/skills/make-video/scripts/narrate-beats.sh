#!/usr/bin/env bash
# narrate-beats.sh - the done kind's stand-in for the kit's clone.py: voices every beat in
# <kit>/beats.json through the generate-voice skill (ElevenLabs) and writes <kit>/timings.json in
# the kit's own shape, so calibrate.py and assemble.sh run unchanged. Beats are voiced in order as
# one script: neighbouring lines, request stitching across the last three, one seed per run.
#   narrate-beats.sh --kit <copied kit dir> --voice <name> [--say <path to say.sh>] [--seed <n>] [--context] [--stitch]
# Output: <kit>/audio/<id>_000.wav (24 kHz mono, what assemble.sh resamples from) and
# <kit>/timings.json: [ { ...beat, "file": "<abs wav>", "seconds": <float> }, ... ].
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
kit="" voice="" seed="" context=0 stitch=0 say="$here/../../generate-voice/scripts/say.sh"
while [[ $# -gt 0 ]]; do
  case "$1" in
    --kit) kit="$2"; shift 2 ;;
    --voice) voice="$2"; shift 2 ;;
    --say) say="$2"; shift 2 ;;
    --seed) seed="$2"; shift 2 ;;
    --context) context=1; shift ;;
    --stitch) stitch=1; shift ;;
    *) echo "narrate-beats.sh: unknown argument $1" >&2; exit 2 ;;
  esac
done
[[ -n "$kit" && -f "$kit/beats.json" && -n "$voice" ]] || { echo "usage: narrate-beats.sh --kit <dir> --voice <name>" >&2; exit 2; }
[[ -f "$say" ]] || { echo "narrate-beats.sh: say.sh not found at $say (generate-voice skill)" >&2; exit 2; }

mkdir -p "$kit/audio"
tmp="$(mktemp)"; echo '[]' > "$tmp"
[[ -n "$seed" ]] || seed="$(cksum "$kit/beats.json" | cut -d' ' -f1)"
seed=$(( seed % 4294967295 ))
count="$(jq 'length' "$kit/beats.json")"
total=0
prev_ids=""
for ((i = 0; i < count; i++)); do
  beat="$(jq -c ".[$i]" "$kit/beats.json")"
  id="$(jq -r '.id' <<<"$beat")"
  text="$(jq -r '.text // empty' <<<"$beat")"
  [[ -n "$text" ]] || { echo "narrate-beats.sh: beat $id has no text" >&2; exit 1; }
  prev_text=""; next_text=""
  (( i > 0 )) && prev_text="$(jq -r ".[$((i-1))].text // \"\"" "$kit/beats.json")"
  (( i < count - 1 )) && next_text="$(jq -r ".[$((i+1))].text // \"\"" "$kit/beats.json")"
  wav="$kit/audio/${id}_000.wav"
  # Neighbouring lines are sent only on --context: they steady the pacing but darken the clone's
  # tone (measured), so the default is settings, seed and request stitching alone.
  ctx_prev=""; ctx_next=""; if [[ $context -eq 1 ]]; then ctx_prev="$prev_text"; ctx_next="$next_text"; fi
  # Request stitching darkens the clone the same way (measured), so it is opt-in too (--stitch).
  stitch_ids=""; [[ $stitch -eq 1 ]] && stitch_ids="$prev_ids"
  ok=0
  for attempt in 1 2; do
    if meta="$(bash "$say" --voice "$voice" --text "$text" --out "$wav" --seed "$seed" \
                 ${ctx_prev:+--previous-text "$ctx_prev"} ${ctx_next:+--next-text "$ctx_next"} \
                 ${stitch_ids:+--previous-request-ids "$stitch_ids"} 2>/dev/null | grep -m1 '^VOICE_META ')"; then
      dur="$(jq -r '.duration_seconds' <<<"${meta#VOICE_META }")"
      rid="$(jq -r '.request_id // ""' <<<"${meta#VOICE_META }")"
      if [[ -f "$wav" && "$dur" != "null" && "$dur" != "" ]]; then ok=1; break; fi
    fi
    echo "narrate-beats.sh: $id attempt $attempt failed" >&2
  done
  [[ $ok -eq 1 ]] || { echo "narrate-beats.sh: could not voice beat $id after 2 attempts" >&2; exit 1; }
  [[ -n "$rid" ]] && prev_ids="$(printf '%s,%s' "$prev_ids" "$rid" | sed 's/^,//' | tr ',' '\n' | tail -3 | paste -sd, -)"
  jq --argjson b "$beat" --arg f "$wav" --argjson d "$dur" '. + [($b + {file: $f, seconds: $d})]' "$tmp" > "$tmp.next" && mv "$tmp.next" "$tmp"
  total="$(awk -v a="$total" -v b="$dur" 'BEGIN { printf "%.2f", a + b }')"
  printf '%-4s %5.2fs  %s\n' "$id" "$dur" "$(jq -r '.caption // ""' <<<"$beat")"
done
mv "$tmp" "$kit/timings.json"
echo "total speech ${total}s -> $kit/timings.json (seed $seed)"
