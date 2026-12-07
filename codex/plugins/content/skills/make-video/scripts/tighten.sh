#!/usr/bin/env bash
# tighten.sh - cut the dead air out of a live-driven recording.
# A model driving a browser thinks for seconds between clicks; the screen sits still the whole time.
# This keeps every moment where something moves and shortens every still stretch to --hold seconds,
# so the pace reads like a person doing it. Video only (a take has no narration yet).
#
#   tighten.sh <in.mp4|in.webm> <out.mp4> [--from-mark] [--mark-only] [--hold <sec>] [--hold-big <sec>] [--hold-last <sec>]
#              [--merge <sec>] [--min-still <sec>] [--noise <0..1>] [--fps <n>]
#
# --from-mark drop everything up to the last magenta flash (live-overlay.js __mark, called after login),
#             so the login never ships; fails if there is no flash
# --mark-only with --from-mark: cut before the mark and keep everything after it untouched. For a
#             scripted (playwright) take, whose waits are deliberate callout and lower-third holds;
#             still-trimming is for a live computer-use take, where the stillness is the model thinking
# --hold      how much of a still stretch to keep after a small change (a cell filled, a toggle) (default 0.5)
# --hold-big  how much to keep after a big change (new page, modal, section) so the eye can land (default 1.5)
# --merge     motion shorter than this between two stills (a pointer twitch, one keystroke) does not
#             count as a moment: the stills either side are joined and held once (default 0.3)
# --hold-last how much of the final still stretch to keep (default 3.0): a closing card is read, not watched
# --min-still stretches shorter than this are left alone (default 1.5)
# --noise     freezedetect noise tolerance (default 0.001; raise for video with a blinking cursor)
# --fps       output frame rate (default 30; the input is variable-rate and is made constant first)
set -euo pipefail
inp="${1:?in.mp4}"; out="${2:?out.mp4}"; shift 2
hold=0.5; hold_big=1.5; hold_last=3.0; merge=0.3; min_still=0.7; noise=0.001; fps=30; from_mark=0; mark_only=0
while (( $# )); do case "$1" in
  --from-mark) from_mark=1; shift;; --mark-only) mark_only=1; shift;; --hold) hold="$2"; shift 2;; --hold-big) hold_big="$2"; shift 2;; --merge) merge="$2"; shift 2;; --hold-last) hold_last="$2"; shift 2;; --min-still) min_still="$2"; shift 2;; --noise) noise="$2"; shift 2;; --fps) fps="$2"; shift 2;;
  *) echo "tighten.sh: unknown option $1" >&2; exit 2;;
esac; done
command -v ffmpeg >/dev/null || { echo "tighten.sh: ffmpeg not installed (brew install ffmpeg)" >&2; exit 6; }
dur="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$inp")"
# webm from Playwright reports N/A duration; take it from the decoded stream instead.
if [[ -z "$dur" || "$dur" == "N/A" ]]; then
  dur="$(ffmpeg -hide_banner -nostats -i "$inp" -f null - 2>&1 | grep -o 'time=[0-9:.]*' | tail -1 | sed 's/time=//' | awk -F: '{print ($1*3600)+($2*60)+$3}')"
fi
start=0
if [[ $from_mark -eq 1 ]]; then
  # 10 samples/s, 4x4 thumbnails: the last frame that is (almost) pure magenta is the mark.
  start="$(ffmpeg -hide_banner -loglevel error -i "$inp" -vf "fps=10,scale=4:4" -f rawvideo -pix_fmt rgb24 - | python3 -c '
import sys
d=sys.stdin.buffer.read(); n=len(d)//48; last=-1
for i in range(n):
    px=[d[i*48+k*3:i*48+k*3+3] for k in range(16)]
    if all(p[0]>200 and p[1]<60 and p[2]>200 for p in px): last=i
print(-1 if last<0 else round(last/10+0.15,2))')"
  [[ "$start" == "-1" ]] && { echo "tighten.sh: --from-mark given but no magenta flash found in $inp (did the brief call window.__mark() after login?)" >&2; exit 4; }
  echo "tighten.sh: take starts at ${start}s (after the mark)" >&2
fi
log="$(ffmpeg -hide_banner -nostats -i "$inp" -vf "freezedetect=n=${noise}:d=${min_still}" -an -f null - 2>&1 | grep -o 'freeze_\(start\|end\): [0-9.]*' || true)"
thumbs="$(mktemp)"
ffmpeg -y -hide_banner -loglevel error -i "$inp" -vf "fps=10,scale=16:16" -f rawvideo -pix_fmt gray "$thumbs"
[[ $mark_only -eq 1 && $from_mark -ne 1 ]] && { echo "tighten.sh: --mark-only needs --from-mark" >&2; exit 2; }
filter="$(MARK_ONLY="$mark_only" HOLD="$hold" HOLD_BIG="$hold_big" HOLD_LAST="$hold_last" MERGE="$merge" DUR="$dur" FPS="$fps" START="$start" THUMBS="$thumbs" python3 - "$log" <<'PY'
import os, sys, re
hold=float(os.environ['HOLD']); dur=float(os.environ['DUR'])
ev=re.findall(r'freeze_(start|end): ([0-9.]+)', sys.argv[1])
stills=[]; cur=None
for kind,t in ev:
    t=float(t)
    if kind=='start': cur=t
    elif cur is not None: stills.append((cur,t)); cur=None
if cur is not None: stills.append((cur,dur))
# keep = everything except (start+hold, end) of each still stretch
hold_big=float(os.environ.get('HOLD_BIG', hold)); hold_last=float(os.environ.get('HOLD_LAST', hold))
merge=float(os.environ.get('MERGE','0')); start=float(os.environ.get('START','0'))
stills=[(max(s,start),e) for s,e in stills if e>start]
# 16x16 grey thumbs at 10 fps, to judge how much the screen changed between two moments: a mean
# difference above ~12/255 is a new screen, a few points is a small edit, near zero is the same view.
thumbs=open(os.environ['THUMBS'],'rb').read(); n=len(thumbs)//256
def thumb(t):
    i=min(n-1,max(0,int(t*10))); return thumbs[i*256:(i+1)*256]
def change(a,b):
    ta,tb=thumb(a),thumb(b); return sum(abs(x-y) for x,y in zip(ta,tb))/256.0
# Join stills separated by a flicker of motion (a pointer twitch) only when there was some motion
# (at least a frame) and the screen looks the same on both sides. An instant switch (a tab change, a
# callout appearing) leaves zero motion between two stills, freezedetect ending one and starting the
# next on the same frame; that is the moment itself, and at 16x16 a tab change in a dense table can
# look nearly unchanged, so a zero gap is never joined. Joining those collapsed a whole take into one
# held still.
merged=[]
for s,e in stills:
    gap=s-merged[-1][1] if merged else None
    if merged and 0.05 <= gap < merge and change(max(start,merged[-1][1]-0.15), s+0.15) < 4:
        merged[-1]=(merged[-1][0], e)
    else: merged.append((s,e))
stills=merged
keep=[]; pos=start
for i,(s,e) in enumerate(stills):
    if i==len(stills)-1: h=hold_last
    else:
        nxt=stills[i+1][0]
        h=hold_big if change(max(start,s-0.05), nxt) > 12 else hold
    cut_from=s+h
    if cut_from>=e: continue
    if cut_from>pos: keep.append((pos,cut_from))
    pos=e
if pos<dur: keep.append((pos,dur))
if not keep: keep=[(0.0,dur)]
if os.environ.get('MARK_ONLY')=='1': keep=[(start,dur)]
# screencapture and Playwright write variable frame rate: a still screen has no frames at all, so
# a kept stretch of stillness would collapse to nothing. Force constant frame rate first, then one
# select expression keeps the wanted intervals in a single pass (hundreds of trim+concat legs took
# minutes and gigabytes on a ten-minute source).
fps=int(os.environ.get('FPS','30'))
sep=chr(92)+","  # ffmpeg needs the commas inside select() escaped
expr="+".join(f"between(t{sep}{a:.3f}{sep}{b:.3f})" for a,b in keep)
print(f"[0:v]fps={fps},select='{expr}',setpts=N/{fps}/TB[out]")
kept=sum(b-a for a,b in keep)
print(f"tighten.sh: {len(stills)} still stretches after merging, {dur:.1f}s -> {kept:.1f}s", file=sys.stderr)
PY
)"
rm -f "$thumbs"
ffmpeg -y -loglevel error -i "$inp" -filter_complex "$filter" -map "[out]" -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -movflags +faststart "$out"
echo "wrote $out ($(ffprobe -v error -show_entries format=duration -of csv=p=0 "$out" | cut -c1-6)s)"
