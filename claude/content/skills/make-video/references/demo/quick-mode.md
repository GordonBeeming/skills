# Quick mode: record the real browser while you drive it

No Playwright script. You drive the browser live and macOS records the window. Right for before/after
evidence, a quick proof clip, or anything where writing a script would take longer than doing the thing.

## Steps

1. The driver is this session, with the `playwright-demo` Google Chrome (own profile, 1920x1080
   viewport, headless, records itself), following `references/demo/take.md`. Log in with the repo's
   seeded credentials, get the screen to the starting state, resize to the first entry of
   `profile.evidence.viewports` (1920x1080 unless the profile says otherwise), then flash the start
   mark (`window.__mark()`). Codex drives only when `evidence.driver` is `codex`.
2. `scripts/take-check.sh begin` before the first browser call and `scripts/take-check.sh end` after
   `browser_close`; the end call prints the webm path or fails loudly. A take report is never
   evidence of a recording. `scripts/screen-record.sh` is only for a window the browser does not
   own, such as a desktop app.
3. Annotate as you go. Quick is not a bare screencast: every section gets a lower-third naming it, and the
   element being shown gets a callout, and the pointer is drawn. Inject `scripts/live-overlay.js`
   with `browser_evaluate` after each full page load; it provides `__setStep` (lower-third),
   `__callout` (ring plus note, placed where no text sits under it), and `__moveTo` (the pointer
   glides to the element). Before every click run `__moveTo` on the element's ref, so the take has a
   visible pointer travelling between actions instead of jump cuts.
4. Drive the flow: click, type, scroll, no idle pauses, updating the lower-third when the section
   changes, then `browser_close`.
5. Cut the recording into the take, always, before QA:
   ```
   <skill-dir>/scripts/tighten.sh <webm from take-check.sh end> <run dir>/evidence/before-<flow>.mp4 --from-mark
   ```
   `--from-mark` drops everything before the magenta start mark (the login never ships, and a take
   with no mark is refused). A model driving live thinks for seconds between clicks and the screen
   sits still (one 11-beat take: 464 s raw, 36 s worth watching). Stills split by a flicker are
   joined; a small change holds 0.5 s, a new screen 1.5 s, the closing state 3 s; callouts pulse
   and keep their own reading time. A take that still feels like a slideshow has too many tiny
   actions in the brief, not too little hold.
6. (The raw webm is deleted by the next run's step 2; copy it next to the MP4 if it must be kept.)
7. Repeat for the after take with the same window size and the same steps, so the two cuts line up.
8. Watch both files once (frame-sample QA from `references/demo/qa-loops.md`, the light version): the start
   state is visible, every action is visible, nothing sensitive is on screen, the end state is visible.

## Rules

- Same window size, same starting state, same order of actions for before and after.
- No section without a lower-third; no highlighted element without a callout. A take that skipped them is
  re-recorded, not shipped.
- No logins on camera unless the login is the story; do it before `start`.
- The session drives the take and types the seeded dev credentials itself. `devLogin` false or
  credentials not documented in the repo: stop and ask User for them, then continue; never ask him
  to sign in for you.
- No recorder runs anywhere: the browser records itself. Codex's sandbox blocks `screencapture` anyway.
- If the browser tools can't reach the screen (data, access, environment), stop and ask for it. Don't
  fake a take.
- `screen-record.sh` (window capture, not the Codex flow) asks macOS for Screen Recording permission once.
- Output is always MP4 (H.264). The raw `.mov` is deleted after conversion; `--keep-mov` keeps it.

## Edits still apply

A quick recording is just an MP4, so the same post-production works on it:

- **Cards** (cover, agenda, interstitial, end): `cards.renderCards` then `assemble.imageClip` and
  `assemble.concat`, exactly as light and full mode do.
- **Dead-air trim and speed-ups**: `assemble.trimDeadAir` and `assemble.videoClip` on the MP4. Pass an
  `annot` list of `[start, end]` seconds for the moments you want kept (note the timestamps while you
  drive; `screen-record.sh` prints the start time).
- **Callouts and lower-thirds**, two ways:
  - Browser drivers (`chrome`, `playwright`): inject the studio's overlay in the live page before the
    take with the driver's JavaScript tool: the lower-third is `setStep` in `scripts/studio.mjs`, the
    inline callout overlay is the snippet in `references/demo/light-mode.md`. Both then get recorded as part
    of the screen.
  - Anything else (`computer-use`): render a transparent callout with `cards.callout` and composite it
    with `assemble.overlayClip(mp4, png, out, { from, to, x, y })`.
- Frame rate: screencapture records at 60 fps. `probeFps` reads it, so build at the source rate; never
  resample to 25 or 30 (it judders).

## When to step up

Chapter cards, callouts, or a cursor glide: use Light. A narrated multi-section walkthrough with cover,
agenda, and recap: use Full. Both are in `references/demo/light-mode.md` and `references/demo/workflow.md`.
