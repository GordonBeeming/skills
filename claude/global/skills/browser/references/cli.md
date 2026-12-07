# `browser` CLI reference

Checked against Browser.app 0.1.4. `browser --help` and `browser page help` print the live surface.
Every command takes `--json`. `--profiles-root <path>` targets a scratch instance instead of the
running app.

## App-level

| Command | Does |
|---|---|
| `browser profiles` | Lists profiles (name, id, window count) |
| `browser open <url> [--profile P] [--new-window\|--little]` | Opens a normal tab for a person; creates the profile if it doesn't exist (`page open` doesn't) |
| `browser windows`, `browser tabs [--profile P]` | What's open |
| `browser history search <q>`, `browser bookmarks list` | Read-only lookups in a profile |

## Pages (agent control)

| Command | Notes |
|---|---|
| `page open [<url>] [--profile P\|--private] [--viewport WxH \| --width W --height H] [--headless] [--cursor] [--dialogs accept\|dismiss] [--allow-popups]` | Prefer `scripts/open.sh`. `--viewport` sizes the page; `--width/--height` size the window |
| `page resize <id> --viewport WxH` | New page size, same page and session; refused while recording |
| `page list` | id, url, title, profile, engine (`webkit`/`cef`), headless |
| `page show <id> [--focus]` / `page hide <id>` | Bring a headless page on screen (for User to sign in), hide again |
| `page navigate <id> <url>`, `page reload <id>` | Take the same `--wait-*` flags as open |
| `page wait <id> [--selector S] [--text T] [--js EXPR] [--url U] [--idle] [--gone] [--timeout MS]` | `--idle` = no request in flight and the DOM still for 500 ms |
| `page snapshot <id> [--max-text N] [--max-elements N]` | Title, url, viewport, elements with refs, visible text. `--json` gives `snapshot.elements` |
| `page click <id> [<ref>] [--selector S\|--text T] [--role R] [--double] [--wait-idle]` | |
| `page hover <id> ...`, `page scroll <id> [--dy N] [--dx N] [<target>]` | |
| `page type <id> <text> [<target>] [--clear] [--delay MS] [--submit] [--wait-idle]` | Password fields refused unless `--allow-password`, which works only on localhost pages |
| `page press <id> <key> [--modifiers cmd,shift,alt,ctrl]` | `press $p v --modifiers cmd` pastes the clipboard |
| `page select <id> <value> [<target>]`, `page upload <id> <file>... [<target>]` | |
| `page dialogs <id> accept\|dismiss [--prompt-text T]` | |
| `page eval <id> <code> [--raw]` | Expression, or statements ending in `return`; promises awaited; `--raw` prints strings plain |
| `page screenshot <id> [--out f.png] [--full-page]` | Page only. Full page on WebKit scrolls and stitches, so fixed headers repeat |
| `page record start <id> [--out dir] [--quality N] [--cursor]` / `record stop <id>` | JPEG frames plus `frames.ffconcat`. Use `scripts/record.sh` for the MP4 |
| `page close <id>` | |

## Targets

A ref from the last snapshot (`e12`), `--selector` (CSS), or `--text` (an element's accessible name,
case-insensitive: a link or button wins over plain text, a heading comes last). `--role link|button|…`
narrows a selector or text match. An ambiguous match says `(1 of N matches)`.

## Known limits (0.1.4)

- A visible window is limited by the main display; only a page opened headless gets a larger exact
  `--viewport` (`open.sh` opens headless and then shows it).
- `page open --profile` won't create a missing profile; `browser open --profile` does but leaves a
  window open (bradystroud/browser#29).
- Private pages share nothing with profiles. Use the project profile when a sign-in should persist.
- Sandboxed shells (Codex) can point the CLI at the app with `--socket <path>` or `BROWSER_CLI_SOCKET`.
