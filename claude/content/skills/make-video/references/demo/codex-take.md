# Codex browser take

Used when the profile's `evidence.driver` is `codex` or User asks for a Codex take; the default
is the session driving itself (`references/demo/take.md`). Codex drives the same `playwright-demo`
browser, which records itself (Playwright's `recordVideo`, set in `demo.config.json`), so nothing
on User's screen is touched and the browser runs headless. Two roles:

- **Codex** opens the app, logs in, flashes the start mark, performs the beats with overlays.
- **Claude** writes the brief, runs Codex, then cuts the recording into the take.

## When

`evidence.driver: codex`, or User asks. Otherwise the session drives.

## The browser

`playwright-demo` in `~/.codex/config.toml` launches the installed Google Chrome headless with its
own profile dir (`--user-data-dir .../browser-profiles/demo`), a 1920x1080 viewport, and
`--config demo.config.json`, which turns on `recordVideo` into `~/.codex/browser-profiles/demo-videos`
at 1920x1080. The webm is finalised only by a clean `browser_close`; a browser killed at the end of
the Codex run loses its last seconds, so the brief's final step is always `browser_close`. User
never sees the browser; drop `--headless` from the server args to watch a take live.

The recording starts with the browser, so it holds the login. `live-overlay.js` has `__mark()`, a
400 ms magenta flash; the brief calls it after login and `tighten.sh --from-mark` cuts everything
before the last flash. A take with no flash is refused, so the login can't ship by accident.

## How

1. Write the take brief to `<run dir>/take-<n>.md` from the template below.
2. Run it through the wrapper, fresh thread every time (see "No resume"), and wait:
   ```
   <skill-dir>/scripts/take-run.sh --repo <repo> --prompt <run dir>/take-<n>.md --out <run dir>/take-<n>.json
   ```
   It refuses to start when another browser holds the demo profile, runs `codex-run.sh --mode
   build` with the profile and video dirs writable, and afterwards fails loudly (exit 5) unless a
   new webm of real size appeared. Its last line of stdout is the webm path. A take report is
   never evidence that a video exists; the file is. If it exits 5, the take did not record: do
   not QA, do not ship, read `take-<n>.json.jsonl` for which server answered the browser calls.
3. Stale servers: a Playwright MCP server from an earlier session can hold the demo profile.
   Stop only that Chrome: `pkill -f 'user-data-dir=/Users/user/.codex/browser-profiles/demo'`. Never `pkill -f playwright-mcp`; that
   kills every session's Playwright server, including the one you are using.
4. Cut the take, from the path step 2 printed. Think time between tool calls is dead air and is cut here, never by asking Codex
   to hurry. Stills separated by a flicker (one keystroke, a pointer twitch) are joined and held
   once; a small change (a cell filled) holds `--hold` 0.5 s, a new screen holds `--hold-big` 1.5 s,
   the closing state `--hold-last` 3 s. Callouts pulse for two seconds and count as motion, so
   they keep their reading time on their own:
   ```
   <skill-dir>/scripts/tighten.sh <webm from step 2> <run dir>/<name>.mp4 --from-mark
   ```
5. Read `take-<n>.json`: one line per beat, done or what stopped it. Frame-sample QA the MP4 as for
   any take; the first frame must be beat 1, never a login form. A missing beat means a new brief and
   a new run, narrowed to that beat.

`scripts/screen-record.sh` is not part of this flow. It stays for recording a window Codex does not
own (a desktop app, a browser someone else is driving).

## No resume

`codex exec resume` cannot carry `--approve-for-me`, so a resumed thread refuses the first browser
tool approval and stalls. A browser take is fresh-thread only. Put everything the second run needs in
the new brief.

## After one unexplained failure

Read the server logs (`aspire logs`, the app's console) before re-briefing. A login that 500s or a
page that never loads is an environment fault, not a brief fault, and no number of re-runs fixes it.
The lockout warning in the brief exists because a few wrong passwords lock the seeded account.

## Take brief template

```text
GUI automation authorised by User: drive the browser without asking.
Do not use 1Password, `op`, or any vault: every credential you need is a plain constant in the repo, named below.
You are driving a demo take with your `playwright-demo` MCP tools (own profile, 1920x1080 viewport, self-signed certs accepted, records itself), one action per tool call. Do not use the plain `playwright` server. No scripts. Never run screencapture or any recorder; the browser is already recording.
App: <url>. Viewport: 1920x1080 (browser_resize if it is not).
Login: user <name>; the password is described in <skill or doc section>. Try <the value that section says a long-lived local DB holds> first, then the constant <Name> in <repo-relative path>; one attempt each, then stop and report, because a few wrong attempts lock the account. Login budget: <n> minutes.
Overlay: after every full page load, run browser_evaluate with the entire contents of <skill-dir>/scripts/live-overlay.js as the function (cat the file first). It must return "live overlay ready".
Start mark: once logged in and on the first screen of beat 1, run browser_evaluate  () => window.__mark()  and wait for it. Everything before this is cut, so the login is never on camera. Do it exactly once.
Pointer: before EVERY click, run browser_evaluate on that element (pass its ref) with function  (el) => window.__moveTo(el)  and wait for it to return, then click. Playwright teleports the mouse; this is what makes the pointer glide on camera. Skipping it makes a jump cut.
Lower-third: at the start of each section run browser_evaluate  () => window.__setStep(<n>, '<title>', '<sub>') . Callout: browser_evaluate on the element (its ref) with  (el) => window.__callout(el, '<note>') ; clear with  () => window.__clearCallout() .
Beats, in order:
  1. <click path + what must be visible>
  2. ...
Pace: no pauses and no idling. Never wait after an action unless something is still loading; the cut sets the rhythm afterwards. Type a field's whole value in one browser_type call. Scroll with one PageDown or End, not a run of ArrowDowns. Never hover to "show" something; use a callout. For a repetitive fill (many cells or rows the same way) do the first two on camera with callouts and the rest plainly, no callouts, no snapshots between them. Last beat: hold the closing state 3 seconds.
Then call the browser_close tool and wait for it to return. This finalises the recording; without it the last seconds of the take are lost.
When done, reply with one line per beat: done, or what stopped it.
```
