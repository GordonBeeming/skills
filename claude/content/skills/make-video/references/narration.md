# Narration

## Voice: user

`scripts/narrate.sh --project <dir> --voice <name>` voices the whole video as **one take**: every
scene's `narration`, in order, goes to the `generate-voice` skill's `scripts/say.sh` as one script with
the voice's pinned settings and seed, and the take is cut into scenes at the gaps between lines using
the character timings ElevenLabs returns. Separate takes per scene each pick their own pitch level
(measured on User's clone: 1.2 semitones scene to scene, up to 2.5), which sounds like a different
person every scene; one take holds it within 0.4 semitones. The take is then checked against the
voice's measured `profile` (`voice-check.py`) and retaken with the next seed when it drifts, three
takes at most; the closest is kept and the drift is said in the report. It writes
`public/narration/<id>.wav` and `<id>.json` (the word timestamps the template syncs reveals to) per
scene, and each clip's length into `src/data/timings.json`:

```json
{ "s1": 4.21, "s2": 2.9, "s3": 6.05 }
```

`--per-scene` voices one request per scene instead (only for a script over 4,500 characters, or a
take whose timings don't match the script); `--context` and `--stitch` apply only there, and both
darken the clone's tone (measured), so they stay off.

The template plays each clip 8 frames into its scene (after the entrance lands) and the first scene's
24 frames in, so the video opens on a short pause, not a word. It sizes the scene to the clip:
narration plus 0.9 s, floor 2.5 s, title 3 s, outro 4 s, which leaves about 0.9 s of quiet between
sections (0.6 s ran them together). A line that fails twice stops
the run; say which scene and why.

Narration is not transcribed back to check it. Whisper mishears synthetic speech and reports wrong
words for good clips; the text that went in is the ground truth, and User's ear is the check.

Prerequisite: the ElevenLabs key in 1Password (`ai-secrets / ElevenLabs API key`) and the voice
name in `generate-voice/assets/voices.json`. `say.sh` says which is missing; when it is, say so in
pre-flight and offer `captions`.

## Words the voice says wrong

Write numbers and units the way people say them aloud. A word that comes out wrong (User says so,
or it's a product name, acronym or unit) gets an alias in the `generate-voice` skill's
`assets/pronunciation.pls` in the same run, both twins, then the line is re-voiced; never respell it
in the script. That dictionary goes with every request, so the fix holds for every later video.

## Tags and pauses in a narration line

A narration line may carry one ElevenLabs audio tag (`[laughs]`, `[sighs]`, `[whispers]`) when the
scene or beat on screen carries that feeling and the voice is User's own in his own video; the
`generate-voice` skill says which models voice them and strips them otherwise. A pause inside a
line is `<break time="1s" />` (v2 models) or an ellipsis; a pause between beats is the scene
gap (explainer) or `pauseAfter` (done kit), never a tag. Client and SSW narration: no tags.

## Voice: captions

No audio. Each scene shows its `narration` in a band at the bottom (above the lower third on the
title and outro). Scene length is the word count at 2.6 words a second plus 0.9 s, same floors.

## Voice: none

Silent, 4 s a scene (title 3 s floor, outro 4 s). The `narration` field is kept in `scenes.json` for
the artifact page and a later voiced render.

## Changing the rules

`src/data/timing-rules.json` in the template holds fps, the transition length, the pad, the floors,
the words-per-second rate and the silent length. `src/lib/timing.ts` and `scripts/scene-frames.mjs`
both read it, so a change there moves the render and the QA stills together.
