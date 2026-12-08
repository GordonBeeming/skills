---
name: make-video
description: >
  Make a branded video: an explainer from a brief (Remotion motion graphics), a demo of a running
  app (the session drives it, the screen is recorded, cards and callouts added), or a done video
  of a bug fix (before on one git ref, after on the other, narration first). Narrated in a named
  ElevenLabs voice (User's own for his videos) or captioned, rendered 16:9 and 9:16. Runs when
  User types `$make-video <brief, URL, file, issue or PR> [--kind ...] [--brand ...] [--voice ...]
  [--driver ...] [--formats ...] [--length ...] [--effort ...] [--refs ...] [--studio ...]`, when he
  asks for a video in his own words ("record a demo of this PR", "send me a video when it's pushed"),
  or when a run needs video evidence ($work with evidence set to video: the demo kind at
  quick effort). Never on an agent's own initiative and never from a bare URL. Not for QA of an
  existing video (video-qa).
gates: [storyboard, preview]
---

# $make-video

One skill, three kinds. Every kind shares the same front (menu, brief, brand, storyboard gate,
voice) and the same tail (QA, artifact, report); what sits between is the kind's own pipeline in
`references/<kind>.md`. Each video lives under `~/Developer/artifacts/<project>/video-<slug>/`.

| Kind | What it is | Pipeline |
|---|---|---|
| `explainer` | motion graphics from a brief: title, points, stats, charts, quote, media, outro; Remotion | `references/explainer.md` |
| `demo` | a feature walkthrough of a running app, recorded while the session drives it; quick, light or full production | `references/demo.md` |
| `done` | a bug fix shown as pain then fix: the same steps on the broken ref and the fixed ref, narration written first | `references/done.md` |

## Pre-flight

Remotion's skills for Codex are installed once with `npx skills add remotion-dev/skills`; without
them the explainer kind still works, the template already follows Remotion's markup rules.

## Caps

| Cap | Value | On hit |
|---|---|---|
| Scenes or beats | 12 (explainer), 15 (demo, done) | split into two videos, say so |
| QA rounds | 2 | ship with the open items in the report |
| Narration retries per line | 2 (`say.sh` retries once itself) | stop; a silent line in a voiced video is a defect |
| Renders or takes per round | 1 per format | fix the data, the storyboard or the state, then one more round |
| Takes handed to an agent | 1 at a time | the lead keeps the storyboard, QA and assembly |

Delegate only a long take (`references/demo/take.md`, "Driving from a subagent"); everything else
is sequential work the lead finishes itself.

## Flags

- `--kind explainer|demo|done`.
- `--brand auto|personal|ssw|asf|fortress|tina|custom`. `auto` resolves with brand-guidelines routing.
- `--voice user|<name>|captions|none`. A name from `generate-voice/assets/voices.json`. Default:
  `user` when the brand is personal or the video is about User's own work; otherwise the
  profile's `voice.narrator`, and `user` when the profile has none. `captions` prints the
  narration on screen; `none` is silent (the demo kind's default).
- `--driver computer|playwright` (demo and done). `computer` is the default: the real app in a real
  window, recorded by `scripts/screen-record.sh`, driven by computer use; native apps, dialogs and
  two windows side by side all work. `playwright` drives the `playwright-demo` browser (or the done
  kit's `record.mjs`) for a scripted flow that needs exact repeatability. `references/recording.md`.
- `--effort quick|light|full` (demo). Quick: drive and cut. Light: one pass with chapter cards and
  callouts. Full: cover, agenda, lower-thirds, interstitials, the bounded QA loop.
- `--intro yes|no` and `--outro yes|no` (demo, quick and light): the branded cover card before the
  cut, the end card after it. Full always has both, so they are never asked there.
- `--refs <before>..<after>` (done): the broken and fixed git refs.
- `--formats 16x9[,9x16]`. Default both for explainer, `16x9` for demo and done.
- `--length 30s|60s|90s|2m|auto`. Narration budget; `auto` sizes from the source.
- `--studio yes|no` (explainer). Open Remotion Studio before rendering (the `preview` gate).
- Everything else on the command line is the source: words, a URL, a file, an issue or PR URL, an
  existing artifact.

## Step 0: the menu

Input: the command line. Output: `mode` in run.json.

One `request_user_input` carrying every switch the flags did not set, and only the ones the kind
uses: kind first, then brand, voice, driver, effort, formats, length. Studio and refs are asked
only when the kind needs them; intro and outro (two yes/no questions) only for a quick or light
demo. Unattended callers pass flags or the skill stops here with one line.

## Step 1: the source

Input: the source. Output: `brief.json` in the run dir, per `references/brief.md`.

Words are the brief as given; a URL, file, issue or PR is read for its substance (a PR gives the
done kind its two refs and its title). Fields the source does not settle (audience, the one thing
a viewer should remember, the call to action, the app URL and login for demo and done) are asked
in one `request_user_input` batch, at most four questions. A `custom` brand asks its own batch here
(`references/branding.md`), saved to `~/Developer/artifacts/_brands/<slug>.json` for next time.

Write the run manifest: `${CODEX_HOME:-$HOME/.codex}/runs/<yyyymmdd>-make-video-<slug>/run.json`,
`skill: "make-video"`, `kind`, real `startedAt`, one status per step below and per step of the
kind's pipeline.

## Step 2: brand

Input: `--brand`, the brief's context. Output: the brand key or the custom answers file.

Resolve with `brand-guidelines/references/routing.md`: an explicit ask wins, then the path (an ASF
repo means ASF, with the dual lockup), then personal. Two plausible brands is a question, not a
guess. Tokens, fonts and logos are read by the scripts (`theme.mjs` for explainer, the `CFG` for
demo cards); nothing is copied by hand. Cursor, callout rings and annotation boxes are always SSW
red `#CC4141`, whatever the brand: a pointer the same colour as the product's accent disappears.

## Step 3: storyboard

Input: `brief.json`, the length target, the kind. Output: `scenes.json` (explainer) or
`storyboard.json` (demo, done) in the run dir, per `references/storyboard.md`.

Explainer: 5 to 12 scenes. Demo: sections, each with a lower-third title, the actions on camera,
the callouts, and a narration line when voiced. Done: Matt's shape, an intro beat, the before
beats, the after beats, the outro that names what now exists, then the sign-off in User's
own words. Every on-screen line and narration line goes through `humanizer`; personal-brand
narration also through `content:personal-voice`. About 2.6 narrated words a second, two sentences
a beat at most.

**Gate `storyboard`:** enter Codex Plan mode, write the storyboard to the plan as a table (beat,
on-screen, action, narration, seconds), present it and wait for approval via
`request_user_input` where available; otherwise end the turn and wait for User's answer.
Feedback means revise and present again. Approval is the go. Nothing is recorded or rendered
before it.

## Step 4: voice

Input: the approved storyboard. Output: one wav per narrated line and its seconds, in the run dir
or the project, per `references/narration.md`.

`--voice <name>`: every line through the `generate-voice` skill's `scripts/say.sh --voice <name>`;
the response carries the duration, so no probe is needed. First, `say.sh --quota`: when `remaining`
is under the storyboard's character count, stop and say so. Explainer writes `src/data/timings.json`
(`scripts/narrate.sh`); done writes the kit's `timings.json` (`scripts/narrate-beats.sh`); demo
keeps the wavs for `scripts/mux-narration.sh` at assembly. Narration is made before any recording,
so a take is paced to the words and a word change never costs a re-record. `captions` and `none`
skip this step with the reason.

## Step 5: the kind's pipeline

Follow `references/<kind>.md` from its first step to its last, updating run.json as it goes. Each
pipeline ends with the rendered MP4(s) in `<dir>/out/` and a poster per format.

## Step 6: QA

Input: the renders. Output: `qa.md` in the run dir, the fixed project or take when a round was
needed.

Explainer: stills per scene plus the probes in `references/render-qa.md`. Demo and done: frame
samples per section plus the probes in `references/demo/qa-loops.md` (light version) and the done
kit's measured checks (volumedetect mean near -18 dB, freezedetect for dead air, beat overlap).
Any unexplained pixel is a defect until root-caused. Two rounds at most.

## Step 7: artifact

Input: the renders, the storyboard. Output: `<dir>/index.html`, handed back as a `file://` URL.

`node "${PLUGIN_ROOT}/skills/make-video/scripts/artifact.mjs" --project <dir> --slug <slug>`
(explainer) or the page in `references/demo/artifact.md` (demo, done): players with posters, then
the **walkthrough** (every kind, never skipped): key frames under the player in order, one per scene
or beat plus any moment that changes state, each captioned with what it shows and the line spoken
over it, so someone who never presses play gets the whole video from the page. Then the storyboard
table, the narration, the brand used, the file links. Hand back the URL on its own line,
percent-encoded.

## Step 8: report

From `run.json`: three summary lines, one line per step (`done`, `skipped (reason)`, `failed
(reason)`), then the outputs: MP4 paths, artifact URL, project or take directory, the command to
edit or re-run. Nothing else. Set `endedAt` and `status: "done"`.

## References

- `references/explainer.md`: Remotion project, preview gate, render, stills.
- `references/demo.md`: quick, light and full demos; the take; cards, callouts, cursor.
- `references/done.md`: the done kind on Matt Wicks' kit (`done-kit/`, vendored) with ElevenLabs narration.
- `references/recording.md`: computer use or Playwright, `screen-record.sh`, the start mark, the cut.
- `references/brief.md`, `references/storyboard.md`, `references/branding.md`,
  `references/narration.md`, `references/render-qa.md`: the shared front and tail.
- `references/demo/`: the demo kind's detail (take, quick, light, workflow, cards, assembly, qa-loops,
  artifact, app-state-setup, adapting-drivers, codex-take).
- `done-kit/SKILL.md`: Matt's own write-up of the kit, read before the first done video.
