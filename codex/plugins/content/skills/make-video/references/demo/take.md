# The take, driven in this session

The `playwright-demo` MCP server (user scope in Claude, and the same definition in Codex) launches
the installed Google Chrome headless with its own profile dir, a 1920x1080 viewport, and
`demo.config.json`, which hides Chrome's bubbles and turns on Playwright `recordVideo` into
`~/.codex/browser-profiles/demo-videos`. Nothing on User's screen is touched. Use these tools, never
the plain `playwright` server, and never a script.

Seeded dev credentials from the repo are form values like any other: read the constant, type it.
Never stop to ask User to sign in. A few wrong attempts lock a seeded account, so try the value the
repo's notes say a long-lived local DB holds first, then the constant, once each.

## Steps

1. `scripts/take-check.sh begin`. It refuses if a Chrome is already open on the demo profile (stop only
   that one: `pkill -f 'user-data-dir=/Users/user/.codex/browser-profiles/demo'`, never
   `pkill -f playwright-mcp`) and snapshots the video dir.
2. Open the app, log in, reach the first screen of beat 1, `browser_resize` to 1920x1080 if needed.
3. After every full page load: `browser_evaluate` with the entire contents of
   `scripts/live-overlay.js` as the function. It returns "live overlay ready".
4. Once, after login, on the first screen: `browser_evaluate` `() => window.__mark()` and wait.
   Everything before the flash is cut, so the login never ships.
5. Per section: `() => window.__setStep(<n>, '<title>', '<sub>')`. Per highlighted element:
   `browser_evaluate` on its ref with `(el) => window.__callout(el, '<note>')`; clear with
   `() => window.__clearCallout()`. The ring pulses for two seconds and keeps its own reading time.
6. Before EVERY click: `browser_evaluate` on the element's ref with `(el) => window.__moveTo(el)`,
   wait for it, then click. Playwright teleports the mouse; this is the pointer on camera.
7. Pace: no pauses, no idling. Type a field's whole value in one `browser_type`. Scroll with one
   PageDown or End. Never hover to show something; use a callout. For a repetitive fill, the first
   two on camera with callouts, the rest plainly. Hold the closing state three seconds.
8. `browser_close`. A killed browser loses the last seconds of its recording.
9. `scripts/take-check.sh end`. It prints the webm path or exits 5; a take with no new webm is not a
   take, whatever the beats said.
10. `scripts/tighten.sh <webm> <run dir>/<name>.mp4 --from-mark`, then frame-sample QA: first frame
    is beat 1, never a login form.

## Driving from a subagent

When the take is long, hand these steps to one `Agent` (general-purpose, the session's model) with
the storyboard and the `playwright-demo` tools allowed; the lead keeps QA and assembly. One agent,
one take, no retries inside it: a missing beat is a new take from a narrowed storyboard.

## Codex instead

`evidence.driver: codex` in the profile, or User asking, sends the take to Codex through
`scripts/take-run.sh` with the brief in `references/demo/codex-take.md`. Same overlay, same mark, same cut.
