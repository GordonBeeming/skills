# The storyboard

The explainer kind's storyboard is `scenes.json`, below. The demo and done kinds write
`storyboard.json` instead: a list of beats, each `{ "id", "segment", "caption", "action",
"callout", "text", "pauseAfter" }`, where `caption` is the lower-third, `action` is what happens on
camera, `callout` names the element to ring (optional), `text` is the narration line (optional
for demo, required for done), and `segment` groups beats (`intro`, `before`, `after`, `outro` for
done; the section names for demo). The done kind's `beats.json` is this list with `action` and
`callout` dropped, which is what Matt's kit reads.

Every card on screen is a beat too, so a voiced video never goes quiet over one: `{ "id", "card",
"segment", "text" }` with `card` one of `cover`, `agenda`, `chapter` (the popup between sections),
`interstitial` or `end`. In a voiced demo or done video **every card beat has a `text`**: the cover
says what the video shows, and a chapter card's line **is the start of its section's narration**,
not a caption read aloud: it begins introducing what is about to be shown and runs straight on into
the section's first action line as the screen appears, like a presenter turning to the demo ("Now
let's switch processing on, and you'll see the two audits get picked up straight away..."). Write
the card line and the section's lines as one passage and read them together; a card line that
would make sense on its own, followed by a pause and a fresh sentence, is wrong. An interstitial
says what happened off camera, and the end card speaks the
recap and signs off with a natural variant of "If you have any questions, please let me know." The intro (the first line, over the cover) opens as User's AI introducing the video, in a
natural variant of: "Hi, I'm User's AI, and today I'm going to show you <what this video shows>."
The voice is User's clone, so the opening says plainly that it's his AI talking.

`scenes.json` is the whole video: the template renders it, `narrate.sh` voices it, `scene-frames.mjs`
times it. Edit it and re-render; never edit the React for one video.

```json
{
  "title": "My AI setup",
  "slug": "my-ai-setup",
  "voice": "user",
  "scenes": [
    { "id": "s1", "type": "title", "kicker": "user.com", "heading": "My AI setup", "sub": "Nine months, four phases, eight primitives.", "narration": "..." },
    { "id": "s2", "type": "chapter", "label": "01", "heading": "Where it came from", "narration": "..." },
    { "id": "s3", "type": "point", "kicker": "Phase 1", "heading": "Rules in prose decay", "body": "Every incident added a paragraph.", "bullets": ["...", "..."], "narration": "..." },
    { "id": "s4", "type": "stat", "kicker": "Today", "value": "215", "unit": "commits", "label": "on skills main, all signed", "narration": "..." },
    { "id": "s5", "type": "chart", "kicker": "Commits by month", "heading": "September was the cut-over", "bars": [{ "label": "Jul", "value": 24 }], "narration": "..." },
    { "id": "s6", "type": "quote", "text": "A rule that keeps getting broken becomes a hook, not more prose.", "by": "The standing rule", "narration": "..." },
    { "id": "s7", "type": "media", "kicker": "The deck", "heading": "Eight primitives", "src": "media/primitives.png", "caption": "...", "narration": "..." },
    { "id": "s8", "type": "outro", "heading": "Thanks for watching", "cta": "Read the full post", "narration": "..." }
  ]
}
```

`voice` is copied from the menu. `id` values are short and unique; they name the narration files.

## Scene types

| Type | Fields | Use |
|---|---|---|
| `title` | kicker, heading, sub | First scene, once. Lower third and lockup appear here. |
| `chapter` | label, heading | A card on the accent colour between groups of scenes. `label` is `01`, `02`. |
| `point` | kicker, heading, body, bullets (up to 4) | The workhorse. Heading under 8 words, bullets under 6 words each. |
| `stat` | kicker, value, unit, label | One number that counts up. `value` keeps its own formatting (`A$170`, `2,000`, `99.5%`). |
| `chart` | kicker, heading, bars (2 to 8 of `{label, value}`) | Bars grow in; the largest sets the scale. |
| `quote` | text, by | One line against the accent rule. Under 20 words. |
| `media` | kicker, heading, src, caption | A screenshot or clip in a card. `src` is under `public/`. |
| `outro` | heading, cta | Last scene, once. Lockup, link and lower third return. |

Optional on any scene: `emphasis`, the heading word that gets the accent underline (the longest word
otherwise); `mood`, `calm` or `energetic` (default), which sets the spring energy and backdrop speed;
on a `media` still, `motion`: `zoom-in`, `zoom-out`, `pan-left` or `pan-right` (cycled by scene index
otherwise). Bullets and bars appear on the word that speaks them when the narration names them
(the first two words of the bullet matched in the line), so write bullets with the words the
narration uses.

Every scene may carry `narration`. With `voice: user` it is spoken; with `captions` it is shown;
with `none` it is kept for the record and not used.

## From brief to scenes

1. One `title` from the brief's title and goal.
2. Group the points: three or fewer stay flat; more get a `chapter` card before each group of two
   to four.
3. Each point becomes a `point` scene. The point's heading is the scene heading; the detail becomes
   the body or two to three bullets, whichever reads better on screen. A point with a number in it
   becomes a `stat` instead.
4. Each series becomes a `chart`; each media item a `media` scene, placed where its point sits.
5. The brief's quote, when it has one, goes after the strongest point.
6. One `outro` with the CTA.

## Narration budget

Narration runs at about 2.6 words a second. The length target is a budget for the whole video:
30 s is about 75 words, 60 s about 150, 90 s about 230, 2 m about 300. `auto` is the brief's own
size: about 25 words a scene. A scene's narration is one or two sentences and says more than the
screen shows, never the screen's text read aloud. The screen text is for the viewer with the sound
off; the narration is for the one with it on.

## Prose

Every on-screen line and every narration line goes through the `humanizer` skill before the gate.
Personal-brand narration also goes through `content:personal-voice`: first person, plain, no hype.
SSW and client brands keep that brand's register from `brand-guidelines/references/<brand>.md`.
