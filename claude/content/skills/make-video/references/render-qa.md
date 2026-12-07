# Render and QA

## Render

`scripts/render.sh --project <dir> --slug <slug> --formats 16x9,9x16` renders `Video16x9`
(1920x1080) and `Video9x16` (1080x1920) with `npx remotion render`: H.264, CRF 16, `yuv420p`,
AAC, 30 fps, into `out/<slug>-<format>.mp4`, plus `out/<slug>-<format>-poster.png` from frame 45.
It prints each file's duration, dimensions, frame rate and mean loudness.

Why those settings: screen text on flat colour smears at CRF 23; `yuv420p` is what QuickTime,
LinkedIn and YouTube accept without re-encoding; nothing resamples the frame rate, so there is no
judder on the moving elements.

## The still check

`scripts/frames.sh --project <dir> --format <f>` renders three PNGs per scene (entrance landed,
middle, just before the exit; `index.txt` names the frames) for each format. Read every still for:

- text clipped by the frame edge, or a heading wrapped to four lines (shorten it in `scenes.json`);
- a caption band over the lockup or the lower third;
- a logo that is the wrong variant for the surface, or any drawn stand-in for a logo;
- a colour outside the brand's tokens (the chart bars, the chip, the CTA all use `accent`);
- chart labels hidden or bars with no room;
- 9:16 layouts that are a squeezed 16:9 (every scene re-flows from `useLayout()`; a scene that
  does not is a template defect).

## Probes

```bash
node "${CLAUDE_PLUGIN_ROOT}/skills/make-video/scripts/scene-frames.mjs" --project <dir>    # timeline
ffprobe -v error -show_entries format=duration -of csv=p=0 out/<slug>-16x9.mp4           # equals totalSeconds
ffmpeg -i out/<slug>-16x9.mp4 -af volumedetect -f null - 2>&1 | grep mean_volume          # voiced: about -18 dB
ffmpeg -i out/<slug>-16x9.mp4 -vf freezedetect=n=-55dB:d=1 -f null - 2>&1 | grep freeze   # nothing still for 1 s: every scene keeps moving
```

Voiced: every `timings.json` value plus its narration offset (8 frames, 24 for the first scene) must fit inside its scene (`sceneSeconds` already
guarantees it; a scene edited by hand can break it). Mean loudness far from -18 dB means a clip
came out quiet; re-voice that line.

## Fixing

Words, scene order and scene types are fixed in `src/data/scenes.json`. Layout is fixed in the
template under the skill (`assets/template/src/scenes/*.tsx`), generalised, and copied into the
project with `rsync -a --exclude node_modules --exclude out --exclude src/data assets/template/ <dir>/`.
Two QA rounds at most; what is still open goes in the report.

## The artifact page

`scripts/artifact.mjs --project <dir> --slug <slug>` writes `<dir>/index.html`: the brand's tokens,
a player per format with its poster, the storyboard as a table (scene, type, on-screen text,
narration, seconds), the files with `file://` links, the Studio command. Light theme, no logo for
personal, the lockup for the others. Hand the URL back on its own line, percent-encoded.
