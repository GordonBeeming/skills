# The explainer kind: Remotion

Loaded at step 5 when `kind` is `explainer`. The Remotion plugin (`remotion@remotion`) knows
Remotion; this file knows the project, the gate, the render and the stills. Input is the approved
`scenes.json` and the voiced lines from step 4 (or the captions/none choice).

## E1. Project

Output: the project directory.

```bash
bash "${CLAUDE_PLUGIN_ROOT}/skills/make-video/scripts/new-project.sh" \
  --out ~/Developer/artifacts/<project>/video-<slug> --scenes <run dir>/scenes.json \
  --media <run dir>/media --brand <key>        # or --custom <answers.json>
```

`<project>` is the artifacts folder the work belongs to (the repo name, or the topic). The script
copies `assets/template/`, drops in the data, runs `theme.mjs` and `npm install`. Scenes and theme
are data the template reads, so no React is written for a video. A scene the template cannot
express is a template change (generalised, in the skill, noted in the report), never a one-off
edit in the project.

## E2. Narration into the project

`scripts/narrate.sh --project <dir> --voice <name>` voices every scene through `say.sh`, writes
`public/narration/<id>.wav` and `src/data/timings.json`; scene length becomes narration plus
0.9 s, floor 2.5 s (title 3 s, outro 4 s); the first word waits 0.8 s, so the video opens on a breath.
Text never drifts: the camera only pushes in slowly (a sine drift on the content layer read as a
wobble), and the backdrop shapes carry the ambient motion. `captions`: no audio, length from the word count.
`none`: 4 s a scene. The rules live in `src/data/timing-rules.json`, nowhere else.

## E3. Preview

**Gate `preview`**, only on `--studio yes`: `cd <dir> && npx remotion studio`, say the URL, end
the turn; User's next message continues. Otherwise `skipped (studio no)`.

## E4. Render

Output: `out/<slug>-<format>.mp4` and a poster per format.

```bash
bash "${CLAUDE_PLUGIN_ROOT}/skills/make-video/scripts/render.sh" --project <dir> --slug <slug> --formats 16x9,9x16
```

H.264 at CRF 16, `yuv420p`, AAC, native 30 fps; the script prints duration, size and mean loudness.

## E5. Stills for QA

`scripts/frames.sh --project <dir> --format <f>` renders three stills per scene (entrance, middle,
exit) for each format, so the motion is judged at three points. Read every still: clipped or wrapped text, a logo on the wrong surface, a colour outside
the brand, a caption over the lockup, a chart label hidden, a 9:16 layout that is a squeezed 16:9.
Then the probes in `references/render-qa.md`. A defect is fixed in `scenes.json` (words, scene
type) or the template, then one more render.
