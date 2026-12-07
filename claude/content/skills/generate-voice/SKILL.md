---
name: generate-voice
description: Make spoken audio from text in a named voice through the ElevenLabs API. User's own professional voice clone is `user`; other voices come from the registry in assets/voices.json. Use for "say this in my voice", a voiceover, narration, or when another skill needs a wav or mp3 of a line. Returns the file path, duration and a per-character timing file. Not for music or sound effects, and not for transcribing audio.
---

# generate-voice

Turns text into a wav or mp3 in a named voice by calling the ElevenLabs text-to-speech API. `scripts/say.sh` does the work and prints one metadata line. It needs network access and the API key in 1Password.

## Call it

```bash
scripts/say.sh --voice user --text "The line to speak." --out /abs/path/line.wav
scripts/say.sh --voice user --text "The line." --out /abs/line.mp3 --timestamps /abs/line.json
```

- `--voice`, `--text` and `--out` are required. `--out` ends in `.wav` (24 kHz mono) or `.mp3` (44.1 kHz, 192 kbps).
- `--timestamps` writes the per-character alignment (`characters`, `character_start_times_seconds`, `character_end_times_seconds`) to a JSON file. Use it for captions and for syncing visuals.
- `--model` overrides the model set for the voice in the registry.
- `--no-dictionary` skips the pronunciation dictionary for one call.
- `say.sh --quota` prints `VOICE_QUOTA {tier, used, limit, remaining, reset_unix}` and exits. Run it in a
  pre-flight before a long narration and compare `remaining` with the script's character count.
- `SAY_VOICES_FILE` and `SAY_PLS_FILE` point the script at another registry or dictionary (tests).
- Continuity across one script: `--previous-text` and `--next-text` carry the neighbouring lines,
  `--previous-request-ids id,id,id` the request ids of the lines already voiced (ElevenLabs request
  stitching, last three), `--seed <n>` one seed for the whole run. `VOICE_META` returns
  `request_id` for the chain. make-video's `narrate.sh` and `narrate-beats.sh` do this for every
  line in order only when asked (`--context`, `--stitch`): on User's clone both the neighbour text and
  the stitching pull the spectral centroid down by about half (a darker, muffled voice), while the
  settings and the seed alone hold the pitch. A single line needs none of it.
- `--stability`, `--similarity` and `--seed` override the voice's pinned `settings` in the registry;
  a voice that pins none gets the narration defaults (stability 0.7 on v2, 0.5 on v3/v4; similarity 0.8;
  style 0; speaker boost on). Lines voiced cold with the account defaults
  drift in pitch and end on a rise; the defaults plus the chain hold them together.
- Relative paths resolve from the current directory. The output folder is created when missing.

From another skill, call the script by its install path and write `--out` into that skill's own folder, so the clip sits next to the work that uses it. Claude paths use `${CLAUDE_PLUGIN_ROOT}/skills/generate-voice/scripts/say.sh`. Codex paths use `${PLUGIN_ROOT}/skills/generate-voice/scripts/say.sh`.

## What you get back

One line on stdout: `VOICE_META` followed by a JSON object. Parse it and hand it to whoever asked.

| Field | Meaning |
|-------|---------|
| `path` | absolute path of the audio file |
| `duration_seconds` | clip length, for timing video and captions |
| `sample_rate` | Hz |
| `channels` | 1 for wav, 2 can occur for mp3 |
| `bytes` | file size |
| `text` | the text that was spoken |
| `voice` | registry name used |
| `model` | ElevenLabs model id used |
| `characters` | length of `text`, which is the credit cost |
| `created_utc` | generation time |
| `dictionary` | true when the pronunciation dictionary was applied |
| `credits_remaining` | credits left on the subscription after this call |
| `temporary` | always false, the file stays where `--out` put it |

`model` in the metadata is the model that spoke the line, which is the `tagsModel` when a tag switched it.

Always report `path` and `duration_seconds`. Add the other fields when the consumer will use them.

## Voices

`assets/voices.json` is the registry. Each entry under `voices` has a `voiceId`, a `model` and a `note`. `user` is User's professional voice clone, pinned by blind audition to Eleven v4 at stability 1.0 (robust), seed 41821, with a measured `profile`; `claire` is a neutral narrator from the same account for videos that are not in User's voice. An empty `voiceId` means the voice is not set up yet and the script stops.

To add a voice, copy its voice id from the ElevenLabs account (Voices, then the voice, then copy the id) and add an entry:

```json
"narrator": { "voiceId": "<id>", "model": "eleven_multilingual_v2", "tagsModel": "eleven_v4", "note": "what this voice is" }
```

A voice can also pin `settings` (`stability`, `similarity`, `seed`; `say.sh` uses them unless a flag
overrides) and a `profile`: the range its good takes measure in (`f0_hz` median pitch,
`pitch_movement_st` how much the pitch moves, `chars_per_s` pace, plus a fixed `pitch_search_hz`
window). `scripts/voice-check.py` holds a take to it:
`uv run --quiet --with numpy python scripts/voice-check.py --voice user --wav <take.wav> --timestamps <take.json>`
prints `{"pass", "metrics", "outside", "distance"}` and exits 0 inside, 1 outside, 2 when it can't
measure. make-video's `narrate.sh` uses it to retake a drifting narration. A new pick comes from a
fresh audition (same paragraph, a grid of settings, loudness-matched, blind), never from tweaking by
ear; the current audition lives in `~/Developer/artifacts/voice-audition`.

In Codex the twin skill carries a byte-identical registry. Edit both.

## Pronunciation dictionary

`assets/pronunciation.pls` holds alias rules for words the voices get wrong (`SSW` is read as
"S S W", `Howzit` as "how's it", `a client project` as "Hub X"). `say.sh` hashes the file, uploads it to
ElevenLabs when the content changed (`POST /v1/pronunciation-dictionaries/add-from-file`), keeps
the dictionary id and version in `${XDG_STATE_HOME:-~/.local/state}/generate-voice/dictionary.json`,
and passes it on every request. To fix a word: add a `<lexeme>` with the `grapheme` as written and
the `alias` as it should sound, in both twins, then run any `say.sh` call. Alias rules work on
every model; `<phoneme>` rules only on the flash and turbo v2 models. A failed upload is reported
on stderr and the line is still spoken without the dictionary.

**When User says a word sounds wrong, the fix goes in this file, in the same session, every time:**
add the lexeme (both twins), re-voice the line, and say which rule was added. Never respell the word in
the script to dodge it; the next script would hit it again. The dictionary is how a fix outlives the
session: every agent and every later video gets it. Byte units are already covered (mebibytes and
MiB say "megabytes", KiB and kibibytes say "kilobytes", and so on), so a script can keep exact units
on screen.

## Audio tags and pauses

ElevenLabs reads bracketed audio tags (`[laughs]`, `[sighs]`, `[whispers]`, `[excited]`) on its v3 and
v4 models only; a v2 model reads them aloud or drops them. `say.sh` decides per line: a line with
tags uses the voice's `tagsModel` from the registry when one is set (a v3/v4 model the clone is
trained on), otherwise the tags are stripped and stderr says so. Pauses: `<break time="1.5s" />`
(up to 3 s, a few per line at most) on v2 models; on v3/v4 the script turns a break into an
ellipsis, which is how those models pause.

Who writes a tag: the storyboard, not the voice step. One tag per line at most, placed right
before the words it changes, only where the moment on screen carries that feeling (a `[laughs]`
after a line User would laugh at, a `[sighs]` opening the pain beat of a done video). User's
own voice only, in his own videos; a client or SSW narration takes none. Never a sound-effect tag
(`[applause]`, `[explosion]`): stingers and the mix do that. Never an accent tag on a clone.

## Cost

ElevenLabs bills 1 credit per character of `text`. A 60 second narration is about 900 credits. Generate per paragraph for long scripts, and do not regenerate a clip that is already fine.

## Verifying output: listen, don't transcribe

Do not run the generated audio through a speech-to-text tool to check the words. Transcription mishears synthetic and accented speech and reports errors in clips that are right, which leads to fixing audio that needs no fix. The ground truth is a person listening. If accuracy matters, ask them to listen. Never build a transcribe-and-retry loop on top of this skill.

## If it fails

| Message | Cause and action |
|---------|------------------|
| `voice "<name>" is not in .../voices.json; add under voices: ...` | Unknown name. Exit 2. Add the JSON shown, with a real voice id. |
| `voice id is not set for "<name>"; ...` | Registry entry exists with an empty `voiceId`. Exit 2. Fill it in. |
| `create 1Password item "ElevenLabs API key" in vault ai-secrets as a Login item (the key in its password field)` | `op` could not read the key. Exit 2. Create the item, or export `ELEVENLABS_API_KEY`. |
| `ElevenLabs rejected the API key (HTTP 401)` | The key is wrong or revoked. Exit 2. Fix the 1Password item. Same for 403. |
| `voice "<name>" (<id>) is not ready in ElevenLabs yet` | A professional clone still training or awaiting verification (API `voice_not_fine_tuned`). Exit 1. Check Voices in the app; use another registry voice meanwhile. |
| `ElevenLabs rejected the request (HTTP 422): ...` | The API's own detail follows, for example an unknown model or an invalid voice id. Exit 1. |
| `request failed` or an HTTP 5xx | The script already retried once. Exit 1. Report it and stop. |

Do not bypass an error by calling the API by hand. The key must stay inside `op run` and never be printed.

## Boundaries

`user` is User's own voice clone for his own use. Do not use it to impersonate him deceptively or to produce audio attributed to him without his intent. Only add other voices the account is licensed to use.
