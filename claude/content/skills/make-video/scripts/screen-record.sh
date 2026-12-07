#!/usr/bin/env bash
# screen-record.sh - record the front browser window (or a rect / the whole screen) with macOS
# screencapture, no Playwright script needed. Drive the browser live while it records.
#
#   screen-record.sh start <out.mp4> [--demo|--pid <pid>|--app "Google Chrome"|--rect x,y,w,h|--screen] [--viewport WxH] [--max <seconds>]
#   screen-record.sh stop  <out.mp4> [--keep-mov]  # stops, converts the raw .mov to H.264 MP4, deletes the .mov
#   screen-record.sh window [--demo|--pid <pid>] [--viewport WxH]   # print the rect it would record, or fail
#   screen-record.sh status
#
# --demo (default) records the Codex playwright-demo browser: the Google Chrome process launched with
# --user-data-dir .../browser-profiles/demo, found by pid through the Quartz window list. Never
# someone else's Chrome. No mode ever falls back to the whole screen; --screen must be typed.
# --viewport WxH records only the page area (WxH directly above the unused band Chrome leaves under
# an emulated viewport), so the MP4 has no tab bar, address bar, or band.
# Run this from Claude's shell, never from inside Codex: the Codex sandbox blocks screencapture.
# First use asks macOS for Screen Recording permission for the terminal app; grant it once.
set -euo pipefail
usage(){ sed -n 2,16p "$0" | sed 's/^# \{0,1\}//'; }
[[ $# -lt 1 ]] && { usage; exit 2; }
cmd="$1"; shift
pidfile_for(){ echo "${1%.*}.pid"; }
mov_for(){ echo "${1%.*}.mov"; }

# window_rect_for_pids <pid>... -> "x,y,w,h" of the largest normal-layer window owned by any of the pids.
# With VIEWPORT=WxH set: the page area only. Playwright sizes a headed Chrome window from its own
# estimate of the toolbar height, so a dark unused band sits under the page; this measures that band
# from the window's pixels (centre column, bottom up) and returns the WxH block directly above it.
window_rect_for_pids(){
  VIEWPORT="${VIEWPORT:-}" python3 - "$@" <<'PYEOF'
import sys, os, Quartz
pids={int(p) for p in sys.argv[1:] if p.isdigit()}
ws=Quartz.CGWindowListCopyWindowInfo(Quartz.kCGWindowListOptionAll, Quartz.kCGNullWindowID)
best=None
for w in ws:
    if w.get('kCGWindowOwnerPID') not in pids or w.get('kCGWindowLayer',0)!=0: continue
    b=w.get('kCGWindowBounds') or {}
    area=b.get('Width',0)*b.get('Height',0)
    if area<200*200: continue
    if best is None or area>best[0]: best=(area,b,w.get('kCGWindowNumber'))
if not best: sys.exit(3)
_,b,wid=best
x,y,w,h=int(b['X']),int(b['Y']),int(b['Width']),int(b['Height'])
vp=os.environ.get('VIEWPORT','')
if not vp:
    print(f"{x},{y},{w},{h}"); sys.exit(0)
vw,vh=(int(v) for v in vp.lower().split('x'))
if w<vw or h<vh:
    print(f"window {w}x{h} is smaller than the {vp} viewport; resize the browser first", file=sys.stderr); sys.exit(3)
import time
img=None
for _ in range(6):  # the image is briefly unavailable right after a navigation or resize
    img=Quartz.CGWindowListCreateImage(Quartz.CGRectNull, Quartz.kCGWindowListOptionIncludingWindow, wid, Quartz.kCGWindowImageBoundsIgnoreFraming)
    if img is not None: break
    time.sleep(0.5)
if img is None:
    print("could not read the window's pixels (Screen Recording permission?)", file=sys.stderr); sys.exit(3)
iw,ih=Quartz.CGImageGetWidth(img),Quartz.CGImageGetHeight(img)
bpr=Quartz.CGImageGetBytesPerRow(img); bpp=Quartz.CGImageGetBitsPerPixel(img)//8
data=bytes(Quartz.CGDataProviderCopyData(Quartz.CGImageGetDataProvider(img)))
scale=iw/w
col=iw//2
def px(row):
    o=row*bpr+col*bpp; return data[o:o+3]
base=px(ih-1); gap=0
while gap<int(200*scale) and all(abs(a-b)<=6 for a,b in zip(px(ih-1-gap),base)): gap+=1
gap=int(round(gap/scale))
top=y+h-gap-vh
if top<y:
    print(f"page area shorter than {vh}px (window {h}px, band {gap}px)", file=sys.stderr); sys.exit(3)
print(f"{x},{top},{vw},{vh}")
PYEOF
}
demo_pids(){ pgrep -f -- '--user-data-dir=.*browser-profiles/demo' 2>/dev/null || pgrep -f 'browser-profiles/demo' 2>/dev/null || true; }
resolve_rect(){
  # $1 = mode, $2 = app or pid
  case "$1" in
    demo)
      local pids; pids="$(demo_pids)"
      [[ -z "$pids" ]] && { echo "screen-record.sh: no playwright-demo browser is running (no process with browser-profiles/demo)" >&2; return 3; }
      window_rect_for_pids $pids; local rc=$?
      [[ $rc -eq 3 ]] && echo "screen-record.sh: playwright-demo browser is running but no usable window/pixels (see above); navigate somewhere first" >&2
      return $rc;;
    pid)
      window_rect_for_pids "$2" || { echo "screen-record.sh: pid $2 owns no window" >&2; return 3; };;
    app)
      local b; b="$(osascript -e "tell application \"$2\" to get bounds of front window" 2>/dev/null | tr -d ' ')" || true
      [[ -z "$b" ]] && { echo "screen-record.sh: no front window for '$2' (or Automation permission missing); use --demo, --pid, or --rect" >&2; return 3; }
      local l t r btm; IFS=, read -r l t r btm <<<"$b"; echo "$l,$t,$((r-l)),$((btm-t))";;
  esac
}
case "$cmd" in
  start)
    out="${1:?out.mp4 required}"; shift; mov="$(mov_for "$out")"
    target="Google Chrome"; rect=""; max=""; mode="demo"; viewport=""
    while (( $# )); do case "$1" in
      --viewport) viewport="$2"; shift 2;;
      --demo) mode="demo"; shift;;
      --pid) target="$2"; mode="pid"; shift 2;;
      --app) target="$2"; mode="app"; shift 2;;
      --rect) rect="$2"; mode="rect"; shift 2;;
      --screen) mode="screen"; shift;;
      --max) max="$2"; shift 2;;
      *) echo "screen-record.sh: unknown option $1" >&2; exit 2;;
    esac; done
    case "$mode" in demo|pid) rect="$(VIEWPORT="$viewport" resolve_rect "$mode" "$target")" || exit 3;;
                    app) rect="$(resolve_rect "$mode" "$target")" || exit 3;; esac
    [[ "$mode" == "screen" ]] && echo "screen-record.sh: recording the WHOLE screen, including whatever else is on it" >&2
    args=(-v -x)
    [[ -n "$max" ]] && args+=(-V "$max")
    [[ "$mode" != "screen" ]] && args+=(-R "$rect")
    rm -f "$out" "$mov"
    screencapture "${args[@]}" "$mov" & echo $! > "$(pidfile_for "$out")"
    sleep 1
    kill -0 "$(cat "$(pidfile_for "$out")")" 2>/dev/null || { echo "screen-record.sh: screencapture exited at once; grant Screen Recording permission to this terminal app in System Settings > Privacy & Security" >&2; exit 4; }
    echo "recording ${mode}${rect:+ $rect} -> $out (pid $(cat "$(pidfile_for "$out")"))";;
  stop)
    out="${1:?out.mp4 required}"; shift; keep=0; [[ "${1:-}" == "--keep-mov" ]] && keep=1; mov="$(mov_for "$out")"
    pf="$(pidfile_for "$out")"; [[ -f "$pf" ]] || { echo "screen-record.sh: no recording for $out" >&2; exit 3; }
    pid="$(cat "$pf")"; kill -INT "$pid" 2>/dev/null || true
    for _ in 1 2 3 4 5 6 7 8 9 10; do kill -0 "$pid" 2>/dev/null || break; sleep 0.5; done
    rm -f "$pf"
    [[ -s "$mov" ]] || { echo "screen-record.sh: $mov is empty (a sandboxed caller, e.g. Codex, cannot capture; run this from Claude's shell)" >&2; exit 5; }
    command -v ffmpeg >/dev/null || { echo "screen-record.sh: ffmpeg not installed (brew install ffmpeg); raw recording kept at $mov" >&2; exit 6; }
    ffmpeg -y -loglevel error -i "$mov" -vcodec libx264 -pix_fmt yuv420p -movflags +faststart "$out"
    (( keep )) || rm -f "$mov"
    echo "wrote $out";;
  window)
    mode="demo"; target=""; viewport=""
    while (( $# )); do case "$1" in
      --demo) mode="demo"; shift;; --pid) target="$2"; mode="pid"; shift 2;; --app) target="$2"; mode="app"; shift 2;;
      --viewport) viewport="$2"; shift 2;;
      *) echo "screen-record.sh: unknown option $1" >&2; exit 2;;
    esac; done
    VIEWPORT="$viewport" resolve_rect "$mode" "$target";;
  status) ls "${TMPDIR:-/tmp}"/*.pid 2>/dev/null; pgrep -fl "screencapture -v" || echo "no recording running";;
  -h|--help) usage;;
  *) echo "screen-record.sh: unknown command $cmd" >&2; usage; exit 2;;
esac
