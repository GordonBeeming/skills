# The demo kind: record a running app

Loaded at step 5 when `kind` is `demo`. A demo shows a feature working, driven by the session,
recorded as it happens, with a lower-third naming each section, a callout on the element being
shown, and a drawn pointer travelling between actions. The production effort sets how much sits
around the recording; the driver sets who moves the mouse (`references/recording.md`).

Keep this skill and its `scripts/` generic: no app names, URLs, ports, selectors, credentials or
domain words in here. Specifics live in the per-project version under the artifacts folder and in
the app's own `navigate-<app>` skill.

## Effort

| Effort | What the viewer gets | Detail |
|---|---|---|
| `quick` | the take, cut tight, with lower-thirds and callouts; the `/work` evidence default | `references/demo/quick-mode.md` |
| `light` | one pass with blur chapter cards between sections and inline callouts | `references/demo/light-mode.md` |
| `full` | cover, agenda, persistent lower-thirds, off-camera logins, interstitials, end recap, the bounded QA loop | `references/demo/workflow.md` |

## D1. Working directory

Versioned, in the artifacts folder, never a temp dir:

```
~/Developer/artifacts/<project>/video-<slug>/
  index.html, out/, img/                  # the deliverable
  versions/vN/  core -> <this skill's scripts/>   # symlink, one canonical core
                record-all.mjs config.mjs cards.json …   # this version's specifics (playwright driver)
                take/ (recordings, segment mp4s, stills, qa/findings.md, the cut)
```

A new cut is a new `vN/` (copy the previous forward, then edit), so any cut is reproducible.

## D2. App state

`references/demo/app-state-setup.md`: the app running where it runs (hold the env lock when it is
a shared one), seeded data staged the way the real action stages it, a scripted reset between
takes. Seeded dev credentials are form values: read the constant, type it. Never a stop to ask
User to sign in; SSO walls are reported, never driven headless.

## D2b. Narration first (voiced)

Before recording, voice every line, card beats and action beats, in story order as **one take**:
write them as a scenes file (`{ "slug", "voice", "scenes": [ { "id", "narration" } ] }` in
`<take>/narration/src/data/scenes.json`) and run `${CLAUDE_PLUGIN_ROOT}/skills/make-video/scripts/narrate.sh
--project <take>/narration --voice <name>`. It holds the voice to its profile and cuts the take into
`public/narration/<id>.wav` with `timings.json`. The recording then knows how long each card must
hold: a card stays up for its line plus 0.3 s (never shorter than 2.5 s; the cover 3 s, the end card
4 s), so the section's screen arrives as the card's line hands over to the section's first action
line with no gap: the two are one passage. The 0.9 s pause sits before a card, between the end of
one section and the next card, and the first line starts 0.8 s into the video.

## D3. The take

One take per section group, per `references/recording.md` and `references/demo/take.md`:

- `computer` driver: `scripts/screen-record.sh start <take.mov> --app "<app>" [--viewport WxH]`,
  drive the real window with computer use (say what will be controlled first, per the Codex and
  Claude GUI rule), flash the start mark, drive the storyboard, `screen-record.sh stop`.
- `playwright` driver: `scripts/take-check.sh begin`, the `playwright-demo` browser with
  `scripts/live-overlay.js` injected after every load, `__mark`, `__setStep`, `__callout`,
  `__moveTo` before every click, `browser_close`, `scripts/take-check.sh end`.

Then `scripts/tighten.sh <raw> <cut.mp4> --from-mark`: everything before the mark is dropped,
think time between actions is cut, a new screen holds 1.5 s, the closing state 3 s. That is for a
`computer` take, where stillness is the model thinking. A `playwright` take's waits are its callout
and lower-third holds, chosen on purpose: use `--from-mark --mark-only`, which only drops the part
before the mark. Production
rules that apply to every take (real visible clicks, human pacing, no dead air, overlays never
spanning a navigation, no plumbing on camera, a broken user path is a bug to surface) are in
`references/demo/SKILL.old.md` "Production rules" and move here unchanged.

## D4. Build

`quick`: the cut is the video. `light`: the cut plus chapter cards from `scripts/cards.mjs`.
`full`: `references/demo/assembly.md` with `scripts/assemble.mjs` (cover, agenda, segments,
interstitials, end card, crisp ffmpeg settings, native fps).

Intro and outro on `quick` and `light` follow the menu (`mode.intro`, `mode.outro`): the cover from
`cards.mjs` (`cover`: title, issue or PR) before the cut and the end card (`end`) after it, joined
with `assemble.mjs`'s `imageClip` and `concat` at the cut's native fps. `full` always has both.

Build with the skill's scripts (`cards.mjs`, `assemble.mjs`, `mux-narration.sh`), never a one-off
build script in the project: a hand-rolled build is how a demo shipped with no cover, no end card
and no walkthrough. If a script can't do something the video needs, say so in the report and fix the
script; don't route around it.

Narration (`--voice` set): `lines.json` carries every line, the card beats included: each card's
line starts 0.4 s after its card appears (the cover's at 0.8 s), and the section's first line
follows the card's line straight on, as voiced in the one take (keep the gap the take had, never
add one). A card with no line in a voiced video is a defect, not a style choice.
`scripts/mux-narration.sh --video <cut.mp4> --lines <lines.json> --out <narrated.mp4>`
places each section's wav at the section's start time (from the take's step log: the mark offset
plus each `__setStep` time for the playwright driver, the times you noted while driving for the
computer driver), mixes under the clicks, and normalises speech to about -18 dB. A line longer than
its section is a storyboard defect, not a mixing problem: shorten the line or hold the screen.

## D5. QA

Frame samples per section (`references/demo/qa-loops.md`, light version), the first frame is
section 1 and never a login, nothing sensitive on screen, every action visible, the end state
visible, layout symmetric. `full` runs the bounded `video-qa` loop. Two rounds at most.

## Codex

`evidence.driver: codex` in the profile, or User asking, sends the playwright take to Codex
through `scripts/take-run.sh` with `references/demo/codex-take.md`. The computer driver is never
Codex: the sandbox blocks screencapture.
