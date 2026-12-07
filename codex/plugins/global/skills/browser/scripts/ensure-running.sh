#!/usr/bin/env bash
# ensure-running.sh - make sure the `browser` CLI can reach Browser.app, starting the app only when it
# isn't running. open.sh and browser-profile.sh call this first, so nobody runs `open` by hand.
#
#   1. The CLI answers: nothing to do.
#   2. The app isn't running: start it in the background (no focus change) and wait for the CLI.
#   3. The app is running but the CLI can't reach it: don't start a second copy. That's a socket
#      problem (a sandboxed shell), so say how to point the CLI at the socket and exit 5.
set -uo pipefail
app="${BROWSER_APP:-/Applications/Browser.app}"

answers() { browser profiles --json >/dev/null 2>&1; }
answers && exit 0

if pgrep -f "$app/Contents/MacOS/" >/dev/null 2>&1; then
  err="$(browser profiles --json 2>&1 | head -c 400)"
  echo "ensure-running: Browser.app is running but the CLI can't reach it: $err" >&2
  echo "ensure-running: in a sandboxed shell, set BROWSER_CLI_SOCKET (or pass --socket) to the app's socket; don't open the app again." >&2
  exit 5
fi

[[ -d "$app" ]] || { echo "ensure-running: $app is not installed" >&2; exit 5; }
open -g -a "$app" || { echo "ensure-running: could not start $app" >&2; exit 5; }
for _ in $(seq 1 40); do
  answers && { echo "ensure-running: started Browser.app" >&2; exit 0; }
  sleep 0.5
done
echo "ensure-running: started Browser.app but the CLI still can't reach it after 20s" >&2
exit 5
