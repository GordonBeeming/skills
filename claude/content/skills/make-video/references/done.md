# The done kind: pain, then the fix

Loaded at step 5 when `kind` is `done`. Per the SSW done-video rule: show the bug on the broken
ref, show the same steps working on the fixed ref, name what now exists, sign off. The kit is
Matt Wicks' `done-video`, vendored untouched under `done-kit/` (`vendor.json`, MIT). Read
`done-kit/SKILL.md` before the first done video: its "Two clocks", "Pitfalls" and "Verifying
without eyes or ears" sections are the reason the kit works, and they are not repeated here.

What changes from Matt's version: the voice is ElevenLabs through `say.sh` (his `clone.py` and the
MLX model are not used; no `voice/ref.wav` is needed), the driver can be computer use, and the
brand cards come from this skill. Nothing inside `done-kit/` is edited; a run works in a copy.

## Inputs

- The bug with a deterministic repro, and two git refs (`--refs <before>..<after>`; a PR URL gives
  both). Two PRs: merge them into a throwaway branch and say so in the report.
- The dev command (`DEV_CMD`), never guessed; `BUILD_CMD` when the app serves from `dist`.
- A page for the intro and outro to rest on (`PR_URL`).

## N1. Work dir

```bash
WORK=~/Developer/artifacts/<project>/video-<slug>/kit
cp -R "${CLAUDE_PLUGIN_ROOT}/skills/make-video/done-kit/kit" "$WORK" && cd "$WORK"
python3 -m venv .venv && ./.venv/bin/pip install numpy     # mlx-audio is not needed
```

`beats.json` is rewritten from the approved storyboard (`id`, `segment`, `caption`, `text`,
optional `pauseAfter`). The outro is two beats: what was done, then the sign-off in User's words.

## N2. Narration first

The intro (the first line, over the cover) opens as User's AI introducing the video, in a
natural variant of: "Hi, I'm User's AI, and today I'm going to show you <what this video shows>."
The voice is User's clone, so the opening says plainly that it's his AI talking. The outro speaks the recap over the end card and signs off with a natural variant of "If you have
any questions, please let me know." No card in a done video is silent.


```bash
bash "${CLAUDE_PLUGIN_ROOT}/skills/make-video/scripts/narrate-beats.sh" --kit "$WORK" --voice <name>
```

Reads `beats.json`, voices each beat through `say.sh` into `audio/<id>_000.wav` (24 kHz mono, the
sample rate `assemble.sh` expects), and writes `timings.json` in the kit's shape
(`{...beat, "file", "seconds"}`), so `calibrate.py` and `assemble.sh` run unchanged. A beat
longer than its action is paced by the recorder, never trimmed.

## N3. Record both refs

- `playwright` driver: edit `record.mjs` for the app's DOM and the repro steps, then
  `harness.sh` with `REPO`, `APP_DIR`, `DEV_CMD`, `PR_URL`, `BEFORE_REF`, `AFTER_REF`, `OUT_NAME`.
  It refuses a dirty tree, picks a free port, records each ref, and leaves the repo where it was.
  The kit borrows Playwright from the app (`@playwright/test` in its `node_modules`).
- `computer` driver: check out the before ref in a worktree, start the app, `screen-record.sh
  start` on its window, drive the repro with computer use pacing each beat to its narration
  seconds, flash the mark, stop; repeat on the after ref with the same steps and window size. Then
  `tighten.sh --from-mark` per clip and note each beat's start time for the mux. Use this driver
  for a native app, a dialog, or two windows side by side; it has no `record.mjs` timeline, so
  `calibrate.py` is skipped and `mux-narration.sh` places the lines from your noted times.

## N4. Assemble

`playwright`: `calibrate.py` then `assemble.sh` (upscale to 1080p, place each line at its beat,
mix clicks and the win/lose stingers, title cards). `computer`: the two tightened clips, the cards
from `scripts/cards.mjs` (cover with the PR title, "Before" and "After" chapter cards, the closing
card held 1.5 s after the last word), `mux-narration.sh`, then `scripts/assemble.mjs concat`.

## N5. Checks

From Matt's list, all measured: `ffmpeg -af volumedetect` mean near -18 dB and peak near -1.5;
`freezedetect` finds no dead air over 1.5 s; no beat starts before the previous beat's start plus
its audio; the closing words of every line are present (listen to the last second of each line's
wav rather than transcribing). Under 3 minutes, 1080p, H.264 + AAC. The repo is back on its
original ref, tree clean, no dev server left running.
