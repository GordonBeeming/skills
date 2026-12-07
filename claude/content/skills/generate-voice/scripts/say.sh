#!/bin/bash
# Text to speech through the ElevenLabs API.
# Usage: say.sh --voice <name> --text "<line>" --out <path.wav|.mp3> [--timestamps <path.json>] [--model <id>] [--no-dictionary]
#               [--previous-text "<line before>"] [--next-text "<line after>"] [--previous-request-ids id,id,id] [--seed <n>]
#               [--stability <0..1>] [--similarity <0..1>]
# Stability, similarity and seed default to the voice's "settings" in voices.json when it pins them.
# Continuity across the lines of one script: pass the neighbouring lines and the request ids of the
# lines already voiced (ElevenLabs request stitching, up to 3); VOICE_META carries request_id for that.
#        say.sh --quota            prints VOICE_QUOTA {...} (credits used, limit, remaining, reset) and exits
# The pronunciation dictionary assets/pronunciation.pls is uploaded when its content changes (state in
# ${XDG_STATE_HOME:-~/.local/state}/generate-voice/dictionary.json) and passed on every request.
set -euo pipefail

SELF="$0"
HERE="$(cd "$(dirname "$0")" && pwd)"
VOICES_FILE="${SAY_VOICES_FILE:-$(cd "$HERE/../assets" && pwd)/voices.json}"
PLS_FILE="${SAY_PLS_FILE:-$(cd "$HERE/../assets" && pwd)/pronunciation.pls}"
STATE_DIR="${XDG_STATE_HOME:-$HOME/.local/state}/generate-voice"
DICT_STATE="$STATE_DIR/dictionary.json"
OP_REF="op://ai-secrets/ElevenLabs API key/password"
OP_HINT='create 1Password item "ElevenLabs API key" in vault ai-secrets as a Login item (the key in its password field)'
API="https://api.elevenlabs.io/v1"

die() { echo "$1" >&2; exit "${2:-2}"; }

ORIG_ARGS=("$@")
voice="" text="" out="" timestamps="" model="" quota=0 use_dict=1
prev_text="" next_text="" prev_ids="" seed="" stability="" similarity=""
while [ $# -gt 0 ]; do
  case "$1" in
    --voice) [ $# -ge 2 ] || die "--voice needs a value"; voice="$2"; shift 2 ;;
    --text) [ $# -ge 2 ] || die "--text needs a value"; text="$2"; shift 2 ;;
    --out) [ $# -ge 2 ] || die "--out needs a value"; out="$2"; shift 2 ;;
    --timestamps) [ $# -ge 2 ] || die "--timestamps needs a value"; timestamps="$2"; shift 2 ;;
    --model) [ $# -ge 2 ] || die "--model needs a value"; model="$2"; shift 2 ;;
    --quota) quota=1; shift ;;
    --no-dictionary) use_dict=0; shift ;;
    --previous-text) [ $# -ge 2 ] || die "--previous-text needs a value"; prev_text="$2"; shift 2 ;;
    --next-text) [ $# -ge 2 ] || die "--next-text needs a value"; next_text="$2"; shift 2 ;;
    --previous-request-ids) [ $# -ge 2 ] || die "--previous-request-ids needs a value"; prev_ids="$2"; shift 2 ;;
    --seed) [ $# -ge 2 ] || die "--seed needs a value"; seed="$2"; shift 2 ;;
    --stability) [ $# -ge 2 ] || die "--stability needs a value"; stability="$2"; shift 2 ;;
    --similarity) [ $# -ge 2 ] || die "--similarity needs a value"; similarity="$2"; shift 2 ;;
    *) die "unknown argument: $1" ;;
  esac
done
if [ "$quota" -eq 0 ]; then
  [ -n "$voice" ] && [ -n "$text" ] && [ -n "$out" ] || die "usage: say.sh --voice <name> --text \"<line>\" --out <path.wav|.mp3> [--timestamps <path.json>] [--model <id>] [--no-dictionary] | say.sh --quota"
  case "$out" in
    *.wav) fmt="wav" ;;
    *.mp3) fmt="mp3" ;;
    *) die "--out must end in .wav or .mp3" ;;
  esac
fi

# Re-run under `op run` when the key is not in the environment, so it is injected and never printed.
if [ -z "${ELEVENLABS_API_KEY:-}" ]; then
  command -v op >/dev/null 2>&1 || die "$OP_HINT (the op CLI is not installed; or export ELEVENLABS_API_KEY)"
  work="$(mktemp -d)"
  trap 'rm -rf "$work"' EXIT
  printf 'ELEVENLABS_API_KEY="%s"\n' "$OP_REF" > "$work/env"
  rc=0
  SAY_SENTINEL="$work/started" op run --env-file="$work/env" -- "$SELF" ${ORIG_ARGS[@]+"${ORIG_ARGS[@]}"} || rc=$?
  if [ "$rc" -ne 0 ] && [ ! -e "$work/started" ]; then
    die "$OP_HINT"
  fi
  exit "$rc"
fi
[ -n "${SAY_SENTINEL:-}" ] && : > "$SAY_SENTINEL"

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

# GET <path> into <file>; prints the HTTP code.
api_get() { curl -sS -o "$2" -w '%{http_code}' -H "xi-api-key: ${ELEVENLABS_API_KEY}" "$API$1" 2>/dev/null || echo 000; }

subscription() {
  local code; code="$(api_get /user/subscription "$tmp/sub.json")"
  [ "$code" = "200" ] || return 1
  jq -c '{tier, status, used: .character_count, limit: .character_limit, remaining: (.character_limit - .character_count), reset_unix: .next_character_count_reset_unix}' "$tmp/sub.json"
}

if [ "$quota" -eq 1 ]; then
  s="$(subscription)" || die "could not read the subscription (key rejected or network)" 1
  echo "VOICE_QUOTA $s"
  exit 0
fi

[ -f "$VOICES_FILE" ] || die "voice registry not found: $VOICES_FILE"
jq -e --arg v "$voice" '.voices[$v] != null' "$VOICES_FILE" >/dev/null \
  || die "voice \"$voice\" is not in $VOICES_FILE; add under voices: \"$voice\": {\"voiceId\": \"<ElevenLabs voice id>\", \"model\": \"eleven_multilingual_v2\", \"note\": \"<what it is>\"}"
voice_id="$(jq -r --arg v "$voice" '.voices[$v].voiceId // ""' "$VOICES_FILE")"
[ -n "$voice_id" ] || die "voice id is not set for \"$voice\"; put the ElevenLabs voice id in voices.$voice.voiceId in $VOICES_FILE"
if [ -z "$model" ]; then
  model="$(jq -r --arg v "$voice" '.voices[$v].model // "eleven_multilingual_v2"' "$VOICES_FILE")"
fi

# Pronunciation dictionary: upload assets/pronunciation.pls once per content change and remember its
# id and version outside the plugin, so the plugin cache stays read-only. A failed upload is reported
# and the line is still spoken without it.
locators='[]'
if [ "$use_dict" -eq 1 ] && [ -f "$PLS_FILE" ]; then
  sha="$(shasum -a 256 "$PLS_FILE" | cut -d' ' -f1)"
  mkdir -p "$STATE_DIR"
  if [ -f "$DICT_STATE" ] && [ "$(jq -r '.sha256 // ""' "$DICT_STATE")" = "$sha" ]; then
    locators="$(jq -c '[{pronunciation_dictionary_id: .id, version_id: .version_id}]' "$DICT_STATE")"
  else
    dcode="$(curl -sS -o "$tmp/dict.json" -w '%{http_code}' -X POST "$API/pronunciation-dictionaries/add-from-file" \
      -H "xi-api-key: ${ELEVENLABS_API_KEY}" -F "name=generate-voice $(date -u +%Y%m%d-%H%M%S)" -F "file=@$PLS_FILE" 2>/dev/null || echo 000)"
    if [ "$dcode" = "200" ] && jq -e '.id and .version_id' "$tmp/dict.json" >/dev/null 2>&1; then
      jq -c --arg sha "$sha" --arg f "$PLS_FILE" --arg at "$(date -u +%Y-%m-%dT%H:%M:%SZ)" '{id, version_id, sha256: $sha, file: $f, uploaded_utc: $at}' "$tmp/dict.json" > "$DICT_STATE"
      echo "say.sh: pronunciation dictionary uploaded ($(xmllint --xpath 'count(//*[local-name()="lexeme"])' "$PLS_FILE" 2>/dev/null || echo '?') rules)" >&2
      locators="$(jq -c '[{pronunciation_dictionary_id: .id, version_id: .version_id}]' "$DICT_STATE")"
    else
      echo "say.sh: dictionary upload failed (HTTP $dcode: $(head -c 200 "$tmp/dict.json" 2>/dev/null)); speaking without it" >&2
    fi
  fi
fi

# Audio tags ([laughs], [whispers], [sighs] ...) are an Eleven v3/v4 feature; v2 models read or drop
# them. <break time="1.5s" /> is a v2 feature that v3/v4 do not support (an ellipsis pauses there).
# The registry can name a "tagsModel" per voice (a v3/v4 model the clone is trained on); a line with
# tags switches to it. Without one, the tags are stripped and said so, never read aloud.
supports_tags() { case "$1" in eleven_v3*|eleven_v4*) return 0 ;; *) return 1 ;; esac; }
if printf '%s' "$text" | grep -qE '\[[a-zA-Z][a-zA-Z ]{1,30}\]'; then
  if ! supports_tags "$model"; then
    tags_model="$(jq -r --arg v "$voice" '.voices[$v].tagsModel // ""' "$VOICES_FILE")"
    if [ -n "$tags_model" ] && supports_tags "$tags_model"; then
      model="$tags_model"
      echo "say.sh: audio tags present, using $model for this line" >&2
    else
      text="$(printf '%s' "$text" | sed -E 's/ ?\[[a-zA-Z][a-zA-Z ]{1,30}\]//g; s/  +/ /g')"
      echo "say.sh: audio tags stripped; $model cannot voice them (set voices.$voice.tagsModel to a v3/v4 model the clone is trained on)" >&2
    fi
  fi
fi
if supports_tags "$model" && printf '%s' "$text" | grep -qiE '<break[^>]*/?>'; then
  text="$(printf '%s' "$text" | sed -E 's#<break[^>]*/?>#...#gi')"
  echo "say.sh: <break> is not supported on $model; replaced with an ellipsis" >&2
fi

if [ "$fmt" = "mp3" ]; then of="mp3_44100_192"; else of="pcm_24000"; fi
url="$API/text-to-speech/${voice_id}/with-timestamps?output_format=${of}"
# Narration wants a steady delivery: high stability on v2, "natural" (0.5) on v3/v4 where stability is a
# three-step setting and "robust" (1.0) flattens the audio tags. Style stays 0; speaker boost on.
# A voice can pin its own settings in the registry (chosen by audition); a flag still wins.
pin() { jq -r --arg v "$voice" --arg k "$1" '.voices[$v].settings[$k] // empty' "$VOICES_FILE"; }
[ -n "$stability" ] || stability="$(pin stability)"
[ -n "$similarity" ] || similarity="$(pin similarity)"
[ -n "$seed" ] || seed="$(pin seed)"
if [ -z "$stability" ]; then if supports_tags "$model"; then stability=0.5; else stability=0.7; fi; fi
[ -n "$similarity" ] || similarity=0.8
ids_json="$(printf '%s' "$prev_ids" | tr ',' '\n' | sed '/^$/d' | tail -3 | jq -R . | jq -sc .)"
jq -nc --arg t "$text" --arg m "$model" --argjson l "$locators" --argjson st "$stability" --argjson si "$similarity" \
  --arg pt "$prev_text" --arg nt "$next_text" --argjson ids "$ids_json" --arg seed "$seed" \
  '{text:$t, model_id:$m, voice_settings:{stability:$st, similarity_boost:$si, style:0, use_speaker_boost:true}}
   + (if ($l|length) > 0 then {pronunciation_dictionary_locators: $l} else {} end)
   + (if $pt != "" then {previous_text:$pt} else {} end)
   + (if $nt != "" then {next_text:$nt} else {} end)
   + (if ($ids|length) > 0 then {previous_request_ids:$ids} else {} end)
   + (if $seed != "" then {seed:($seed|tonumber)} else {} end)' > "$tmp/req.json"

attempt=0
while :; do
  attempt=$((attempt + 1))
  code="$(curl -sS -o "$tmp/resp.json" -D "$tmp/resp.headers" -w '%{http_code}' -X POST "$url" \
    -H "xi-api-key: ${ELEVENLABS_API_KEY}" -H "Content-Type: application/json" \
    --data-binary @"$tmp/req.json" 2>"$tmp/curl.err")" || code="000"
  case "$code" in
    5??|000) if [ "$attempt" -lt 2 ]; then sleep 2; continue; fi ;;
  esac
  break
done

# A malformed key (no sk_ prefix) comes back as HTTP 400 with an authentication_error body.
if [ "$code" = "400" ] && jq -e '.detail.type == "authentication_error"' "$tmp/resp.json" >/dev/null 2>&1; then
  code="401"
fi

# A professional clone that has not finished training (or is awaiting voice verification) answers
# 400 voice_not_fine_tuned; that is ElevenLabs' side, not the request.
if [ "$code" = "400" ] && jq -e '.detail.status == "voice_not_fine_tuned"' "$tmp/resp.json" >/dev/null 2>&1; then
  die "voice \"$voice\" ($voice_id) is not ready in ElevenLabs yet: the professional clone is still training or waiting for User's verification. Check Voices in the ElevenLabs app; use another registry voice meanwhile." 1
fi

case "$code" in
  200) ;;
  401|403) die "ElevenLabs rejected the API key (HTTP $code); check the 1Password item \"ElevenLabs API key\" in vault ai-secrets (the password field)" ;;
  422) die "ElevenLabs rejected the request (HTTP 422): $(jq -c '.detail // .' "$tmp/resp.json" 2>/dev/null || cat "$tmp/resp.json")" 1 ;;
  000) die "request failed: $(cat "$tmp/curl.err")" 1 ;;
  *) die "ElevenLabs returned HTTP $code: $(head -c 400 "$tmp/resp.json")" 1 ;;
esac

jq -e '.audio_base64 | strings | length > 0' "$tmp/resp.json" >/dev/null || die "response had no audio_base64" 1
jq -r '.audio_base64' "$tmp/resp.json" > "$tmp/audio.b64"
if ! base64 -d < "$tmp/audio.b64" > "$tmp/audio.bin" 2>/dev/null; then
  base64 -D < "$tmp/audio.b64" > "$tmp/audio.bin"
fi

mkdir -p "$(dirname "$out")"
out_abs="$(cd "$(dirname "$out")" && pwd -P)/$(basename "$out")"
if [ "$fmt" = "wav" ]; then
  ffmpeg -nostdin -loglevel error -y -f s16le -ar 24000 -ac 1 -i "$tmp/audio.bin" "$out_abs"
else
  cp "$tmp/audio.bin" "$out_abs"
fi

if [ -n "$timestamps" ]; then
  mkdir -p "$(dirname "$timestamps")"
  jq '.alignment' "$tmp/resp.json" > "$timestamps"
fi

duration="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$out_abs")"
sample_rate="$(ffprobe -v error -select_streams a:0 -show_entries stream=sample_rate -of csv=p=0 "$out_abs")"
channels="$(ffprobe -v error -select_streams a:0 -show_entries stream=channels -of csv=p=0 "$out_abs")"
bytes="$(wc -c < "$out_abs" | tr -d ' ')"
request_id="$(grep -i '^request-id:' "$tmp/resp.headers" 2>/dev/null | head -1 | sed -E 's/^[^:]*:[[:space:]]*//' | tr -d '\r')"
remaining="$(subscription 2>/dev/null | jq -r '.remaining' 2>/dev/null || echo null)"
[ -n "$remaining" ] || remaining=null

jq -nc --arg path "$out_abs" --arg dur "$duration" --arg sr "$sample_rate" --arg ch "$channels" \
  --arg bytes "$bytes" --arg text "$text" --arg voice "$voice" --arg model "$model" \
  --argjson dict "$([ "$locators" != "[]" ] && echo true || echo false)" --argjson remaining "$remaining" --arg rid "$request_id" \
  --arg created "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
  '"VOICE_META " + ({path:$path, duration_seconds:(($dur|tonumber*1000|round)/1000), sample_rate:($sr|tonumber),
    channels:($ch|tonumber), bytes:($bytes|tonumber), text:$text, voice:$voice, model:$model,
    characters:($text|length), dictionary:$dict, request_id:$rid, credits_remaining:$remaining, created_utc:$created, temporary:false} | tojson)' -r
