#!/usr/bin/env bash
# narrate.sh - voices every scene's narration with the generate-voice skill (ElevenLabs) and writes
# timings.
# Default: ONE take for the whole video. Every scene's line goes to ElevenLabs as one script, and the
# take is cut into scenes at the gaps between lines using the character timings it returns. Separate
# takes per scene each pick their own pitch level (measured: 1.2 semitones scene to scene, up to 2.5),
# which made the voice sound like a different person every scene; one take holds it within 0.4.
# The take is then held to the voice's profile (generate-voice voice-check.py) and retaken with the
# next seed, up to 3 takes, when it drifts; the closest take is kept and the drift reported.
# --per-scene: the old one-request-per-scene mode (with its opt-in --context and --stitch).
#   narrate.sh --project <dir> --voice <name> [--say <path to say.sh>] [--seed <n>] [--per-scene [--context] [--stitch]]
# Reads <project>/src/data/scenes.json, writes <project>/public/narration/<id>.wav and
# <project>/src/data/timings.json ({ "<id>": seconds }). A scene with no narration is skipped.
# A line that fails twice stops the run: a silent scene in a voiced video is worse than no video.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
project="" voice="" seed="" context=0 stitch=0 per_scene=0 say="$here/../../generate-voice/scripts/say.sh"
while [[ $# -gt 0 ]]; do
  case "$1" in
    --project) project="$2"; shift 2 ;;
    --voice) voice="$2"; shift 2 ;;
    --say) say="$2"; shift 2 ;;
    --seed) seed="$2"; shift 2 ;;
    --context) context=1; shift ;;
    --stitch) stitch=1; shift ;;
    --per-scene) per_scene=1; shift ;;
    *) echo "narrate.sh: unknown argument $1" >&2; exit 2 ;;
  esac
done
[[ -n "$project" && -f "$project/src/data/scenes.json" && -n "$voice" ]] || { echo "usage: narrate.sh --project <dir> --voice <name>" >&2; exit 2; }
[[ -f "$say" ]] || { echo "narrate.sh: say.sh not found at $say (generate-voice skill)" >&2; exit 2; }

scenes="$project/src/data/scenes.json"
outdir="$project/public/narration"; mkdir -p "$outdir"
timings="$project/src/data/timings.json"
tmp="$(mktemp)"; echo '{}' > "$tmp"
voices_file="$(cd "$(dirname "$say")/../assets" && pwd)/voices.json"
check="$(dirname "$say")/voice-check.py"
# Seed: --seed, else the voice's pinned seed (the audition pick), else one from the slug, so a re-run
# of the same video lands on the same delivery.
[[ -n "$seed" ]] || seed="$(jq -r --arg v "$voice" '.voices[$v].settings.seed // empty' "$voices_file" 2>/dev/null || true)"
[[ -n "$seed" ]] || seed="$(jq -r '.slug // "video"' "$scenes" | cksum | cut -d' ' -f1)"
seed=$(( seed % 4294967295 ))

# Only the scenes with a line, in order (a read loop: /bin/bash 3.2 has no mapfile).
ids=()
while IFS= read -r line; do [[ -n "$line" ]] && ids+=("$line"); done < <(jq -r '.scenes[] | select((.narration // "") != "") | .id' "$scenes")
n=${#ids[@]}
[[ $n -gt 0 ]] || { echo "narrate.sh: no scene has narration" >&2; exit 1; }

if [[ $per_scene -eq 0 ]]; then
  # ---- One take for the whole video ----
  (( context + stitch == 0 )) || echo "narrate.sh: --context and --stitch only apply with --per-scene; ignored" >&2
  script_text=""
  for id in "${ids[@]}"; do
    line="$(jq -r --arg id "$id" '.scenes[] | select(.id == $id) | .narration' "$scenes")"
    script_text="${script_text:+$script_text }$line"
  done
  (( ${#script_text} <= 4500 )) || { echo "narrate.sh: the script is ${#script_text} characters, over one request's 4500; use --per-scene" >&2; exit 1; }
  has_profile="$(jq -r --arg v "$voice" '.voices[$v].profile // empty | length' "$voices_file" 2>/dev/null || true)"
  takes="$outdir/.takes"; mkdir -p "$takes"
  best="" best_d="" best_seed="" report=""
  for attempt in 1 2 3; do
    s=$(( (seed + attempt - 1) % 4294967295 ))
    wav="$takes/take-$s.wav"
    meta=""
    for try in 1 2; do
      meta="$(bash "$say" --voice "$voice" --text "$script_text" --out "$wav" --seed "$s" --timestamps "$takes/take-$s.json" 2>/dev/null | grep -m1 '^VOICE_META ' || true)"
      [[ -n "$meta" && -f "$wav" ]] && break
      echo "narrate.sh: take (seed $s) request $try failed" >&2; meta=""
    done
    [[ -n "$meta" ]] || { echo "narrate.sh: could not voice the script (seed $s) after 2 requests" >&2; exit 1; }
    if [[ -z "$has_profile" ]]; then best="$wav"; best_seed="$s"; report="no profile for $voice, not checked"; break; fi
    res="$(uv run --quiet --with numpy python -I "$check" --voice "$voice" --wav "$wav" --timestamps "$takes/take-$s.json" --voices-file "$voices_file" || true)"
    pass="$(jq -r '.pass' <<<"$res" 2>/dev/null || echo null)"
    d="$(jq -r '.distance // empty' <<<"$res" 2>/dev/null || true)"
    echo "take $attempt (seed $s): $(jq -c '{pass, metrics, outside}' <<<"$res" 2>/dev/null || echo "$res")"
    [[ "$pass" == "null" ]] && { echo "narrate.sh: voice-check could not measure the take: $res" >&2; exit 1; }
    if [[ -z "$best_d" ]] || awk -v a="$d" -v b="$best_d" 'BEGIN{exit !(a<b)}'; then best="$wav"; best_d="$d"; best_seed="$s"; fi
    if [[ "$pass" == "true" ]]; then report="inside the profile"; break; fi
    report="outside the profile after $attempt takes, kept the closest (seed $best_seed): $(jq -r '.outside | join("; ")' <<<"$res")"
  done
  echo "narrate.sh: one take, seed $best_seed, $report"
  # Cut the take into scenes at the midpoint of each gap between lines, from the returned character
  # timings (never transcribed). A take whose characters don't match the script is not cut.
  python3 -I - "$best" "${best%.wav}.json" "$outdir" "$tmp" "$scenes" "${ids[@]}" <<'PY'
import json, sys, wave
from pathlib import Path
take, ts, outdir, timings_path, scenes_path, ids = sys.argv[1], sys.argv[2], Path(sys.argv[3]), sys.argv[4], sys.argv[5], sys.argv[6:]
scenes = {s["id"]: s for s in json.loads(Path(scenes_path).read_text())["scenes"]}
lines = [scenes[i]["narration"] for i in ids]
a = json.loads(Path(ts).read_text())
chars, st, en = a["characters"], a["character_start_times_seconds"], a["character_end_times_seconds"]
if "".join(chars) != " ".join(lines):
    sys.exit("narrate.sh: the take's character timings don't match the script; not cutting it (use --per-scene)")
with wave.open(take, "rb") as src:
    params = src.getparams(); pcm = src.readframes(src.getnframes())
total = params.nframes / params.framerate
starts, k = [], 0
for line in lines:
    starts.append(k); k += len(line) + 1
cuts = [0.0] + [(en[s - 2] + st[s]) / 2 for s in starts[1:]] + [total]
frame = params.sampwidth * params.nchannels
timings = {}
for n, (sid, line) in enumerate(zip(ids, lines)):
    a0, a1 = round(cuts[n] * params.framerate), round(cuts[n + 1] * params.framerate)
    with wave.open(str(outdir / f"{sid}.wav"), "wb") as dst:
        dst.setparams(params); dst.writeframes(pcm[a0 * frame:a1 * frame])
    off, c0 = a0 / params.framerate, starts[n]
    part = {"characters": chars[c0:c0 + len(line)],
            "character_start_times_seconds": [max(0.0, x - off) for x in st[c0:c0 + len(line)]],
            "character_end_times_seconds": [max(0.0, x - off) for x in en[c0:c0 + len(line)]]}
    (outdir / f"{sid}.json").write_text(json.dumps(part))
    timings[sid] = round((a1 - a0) / params.framerate, 3)
    print(f"{sid} {timings[sid]:.2f}s")
Path(timings_path).write_text(json.dumps(timings))
PY
fi

prev_ids=""
for ((i = 0; i < n && per_scene == 1; i++)); do
  id="${ids[$i]}"
  text="$(jq -r --arg id "$id" '.scenes[] | select(.id == $id) | .narration' "$scenes")"
  prev_text=""; next_text=""
  (( i > 0 )) && prev_text="$(jq -r --arg id "${ids[$((i-1))]}" '.scenes[] | select(.id == $id) | .narration' "$scenes")"
  (( i < n - 1 )) && next_text="$(jq -r --arg id "${ids[$((i+1))]}" '.scenes[] | select(.id == $id) | .narration' "$scenes")"
  wav="$outdir/$id.wav"
  # Neighbouring lines are sent only on --context: they steady the pacing but darken the clone's
  # tone (measured), so the default is settings, seed and request stitching alone.
  ctx_prev=""; ctx_next=""; if [[ $context -eq 1 ]]; then ctx_prev="$prev_text"; ctx_next="$next_text"; fi
  # Request stitching darkens the clone the same way (measured), so it is opt-in too (--stitch).
  stitch_ids=""; [[ $stitch -eq 1 ]] && stitch_ids="$prev_ids"
  ok=0
  for attempt in 1 2; do
    if meta="$(bash "$say" --voice "$voice" --text "$text" --out "$wav" --seed "$seed" \
                 --timestamps "$outdir/$id.json" ${ctx_prev:+--previous-text "$ctx_prev"} ${ctx_next:+--next-text "$ctx_next"} \
                 ${stitch_ids:+--previous-request-ids "$stitch_ids"} 2>/dev/null | grep -m1 '^VOICE_META ')"; then
      dur="$(jq -r '.duration_seconds' <<<"${meta#VOICE_META }")"
      rid="$(jq -r '.request_id // ""' <<<"${meta#VOICE_META }")"
      if [[ -f "$wav" && "$dur" != "null" && "$dur" != "" ]]; then ok=1; break; fi
    fi
    echo "narrate.sh: $id attempt $attempt failed" >&2
  done
  [[ $ok -eq 1 ]] || { echo "narrate.sh: could not voice scene $id after 2 attempts" >&2; exit 1; }
  [[ -n "$rid" ]] && prev_ids="$(printf '%s,%s' "$prev_ids" "$rid" | sed 's/^,//' | tr ',' '\n' | tail -3 | paste -sd, -)"
  jq --arg id "$id" --argjson d "$dur" '.[$id] = $d' "$tmp" > "$tmp.next" && mv "$tmp.next" "$tmp"
  printf '%s %.2fs\n' "$id" "$dur"
done
mv "$tmp" "$timings"
echo "timings -> $timings"

# Word timings for the template: ElevenLabs returns one entry per character; group them into words
# at the spaces. src/data/words.json = { "<id>": [ { "w", "s", "e" }, ... ] }.
words="$project/src/data/words.json"
python3 -I - "$outdir" "$words" <<'EOF'
import json, pathlib, sys
src, dst = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
out = {}
for ts in sorted(src.glob("*.json")):
    try:
        a = json.loads(ts.read_text())
        chars, st, en = a["characters"], a["character_start_times_seconds"], a["character_end_times_seconds"]
    except (ValueError, KeyError, TypeError):
        continue
    words, cur = [], None
    for ch, s0, e0 in zip(chars, st, en):
        if ch.isspace():
            if cur: words.append(cur); cur = None
        elif cur is None:
            cur = {"w": ch, "s": round(s0, 3), "e": round(e0, 3)}
        else:
            cur["w"] += ch; cur["e"] = round(e0, 3)
    if cur: words.append(cur)
    out[ts.stem] = words
dst.write_text(json.dumps(out, separators=(",", ":")) + "\n")
print(f"words -> {dst} ({len(out)} scenes)")
EOF
