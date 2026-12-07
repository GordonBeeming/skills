# Recording: who drives, what records

Two drivers. The default is computer use on the real app; Playwright is for a scripted flow that
has to replay exactly.

| | `computer` (default) | `playwright` |
|---|---|---|
| What is recorded | a real window: the app in Chrome, a native app, a dialog, two windows side by side | the `playwright-demo` headless Chrome's own `recordVideo` (1920x1080 viewport, no chrome) |
| Who moves the mouse | the session, with the Claude desktop app's computer-use tools (Claude only; a Codex run uses the `playwright` driver) | the session, with the `playwright-demo` MCP tools, or `record.mjs` / `studio.mjs` scripts |
| Recorder | `scripts/screen-record.sh start <out> --app "<name>" \| --pid <pid> \| --rect x,y,w,h [--viewport WxH]` then `stop` | `scripts/take-check.sh begin` and `end` around the take |
| Overlays | drawn by the app itself or by `live-overlay.js` when the window is a browser page | `live-overlay.js` after every load |
| Can Codex drive | no: the sandbox blocks screencapture | yes: `scripts/take-run.sh`, `references/demo/codex-take.md` |

Before computer use takes the mouse, say what window will be controlled and wait for User's
go (the GUI-automation rule in both harnesses). Never record the whole screen unless `--screen`
is typed; `screen-record.sh` refuses to fall back to it. First use asks macOS for Screen
Recording permission for the terminal app; grant it once.

## The start mark

Every take flashes a magenta mark once the login is done and the first screen is up
(`window.__mark()` from `live-overlay.js`, or for a native app a magenta card held for 300 ms
over the window with the computer driver). `scripts/tighten.sh --from-mark` drops everything
before it, so no login ever ships, and `calibrate.py` (done kind, playwright driver) uses it to
move the beat timeline onto the video's clock. Flash it at least a second in; a mark in frame 0
bounds the offset instead of measuring it.

## The cut

`scripts/tighten.sh <raw> <cut.mp4> --from-mark`: stills split by a flicker are joined, a small
change holds 0.5 s, a new screen 1.5 s, the closing state 3 s; callouts keep their own reading
time. A take that still feels like a slideshow has too many tiny actions in the storyboard.

## Window and size

Record at the viewport the profile names (`profile.evidence.viewports`, first entry; 1920x1080
otherwise). With `--viewport WxH` the recorder crops to the page area so no tab bar or address
bar is in the MP4. Playwright pads rather than scales: set the record size equal to the viewport.
Same size and same steps for a before and an after take, so the two cuts line up.
