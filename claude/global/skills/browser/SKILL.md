---
name: browser
description: Drive a web browser for any task through Browser.app's `browser` CLI - open pages, read them, click and type, run JavaScript, take screenshots, record video, check a page at exact sizes. Use whenever a task needs a browser - evidence screenshots, a demo take, visual QA of an HTML artifact, signing in to a web app, filling a form, reading a page that needs a session. Not for writing Playwright test files (playwright-cli) and not for simulator browsers (ios-simulator-browser).
---

# Browser

Every agent, model and Claude account drives the same app, `/Applications/Browser.app`, through its
CLI `browser` (on PATH). There's no MCP server: it's plain shell, so subagents and Codex can use it too.
The command surface, targets, waits and output formats are in `references/cli.md`.

Scripts are in `${CLAUDE_PLUGIN_ROOT}/skills/browser/scripts/`.

## Which profile

Profiles hold cookies and sign-ins. One profile per project, shared by everyone, so a sign-in made once
works for every session on that project, whichever account or model it runs on.

- **In a repo:** the project profile, named `<owner>/<repo>` from the `origin` remote (e.g.
  `client-org/a client project`). `browser-profile.sh` prints it, and `open.sh` uses it by default. It's the same
  from a sprig worktree as from the main checkout.
- **Not about a repo** (mail, a personal site, research): the profile the task names, e.g. `SSW` or
  `Personal`. Run `browser profiles` to see them.
- **No sign-in needed** (an artifact, a public page): `--private`, so nothing leaks between pages.

A missing project profile is created on first use: `open.sh` runs `browser-profile.sh --create`, which
makes it with `browser open about:blank --profile <name> --little` (`page open` alone won't create a
profile). A sign-in the project needs is then done once in that profile. Never use a different profile
in its place.

## The loop

```bash
B=${CLAUDE_PLUGIN_ROOT}/skills/browser/scripts
page=$($B/open.sh https://localhost:5001 --viewport 1920x1080 | jq -r .id)   # project profile, visible window
browser page snapshot $page             # title, url, elements with refs (e1, e2...), visible text
browser page click $page e4 --wait-idle
browser page type $page 'bob' --selector '#Username' --clear
browser page screenshot $page --out evidence/after-dashboard.png
browser page close $page                # always, when done
```

- **Open with `open.sh`.** It asks Browser for the window that gives the exact page size, then checks
  what it got. `--viewport WxH` sets the size, pages open as visible windows (`--headless` only when User asks), `--cursor` draws a pointer
  for recordings, `--strict` fails rather than accepting a smaller page.
- **Act on refs from the last snapshot.** Use `--selector` or `--text` when a ref isn't there. Snapshot
  again after the page changes.
- **Wait on something real:** `--wait-idle`, or `browser page wait $page --text 'Saved'`. Never sleep.
- **Read state with `eval`:** `browser page eval $page 'return document.title' --raw`.
- **Never start the app yourself.** `open.sh` and `browser-profile.sh` check the CLI first and start Browser.app (in the background) only when it isn't running. If a raw `browser` command says no instance is running, run `$B/ensure-running.sh` and retry; don't run `open -a`.
- **Close every page you open.** Pages outlive your turn.

## Page size

`open.sh --viewport WxH` gives an exact page size (Browser 0.1.4+), visible or headless, on any display:
it opens the page headless at that size and then shows it, because a window opened visible is still
limited by the main display (about 1100x624 on the laptop screen). It prints `"capped": true` if the
size still isn't exact; report the size you got next to the evidence and don't pad or fake it.
`browser page resize $page --viewport 390x844` changes an open page's size and keeps its session, so
one sign-in serves every evidence size (not while recording).

## Recording

```bash
$B/record.sh start $page "$run_dir/take-frames" --cursor
# ...drive the flow...
$B/record.sh stop $page "$run_dir/evidence/after-flow.mp4"   # prints mp4, frames, size, seconds
```

It records only the page (no browser chrome) at about 15 fps, and writes a 30 fps H.264 MP4.
Start recording after signing in, so the sign-in isn't in the take.

## Signing in

- A sign-in made in the project profile stays. Check whether you're already signed in before typing
  anything.
- Seeded dev logins (the repo documents them) are typed like any form value. The password field
  needs `--allow-password` on `type` or `press`, which Browser allows only on a page served from this
  machine (localhost, *.localhost, 127.0.0.1). Anywhere else the field stays refused.
- Real accounts (Microsoft, Google, a client's SSO): never type credentials. If the profile isn't
  signed in, ask User to sign in once in that profile's window (`browser page show $page --focus` brings it forward).
