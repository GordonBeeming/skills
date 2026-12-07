# content

Writing and media production: voice work, long-form and social content, branded infographics and decks, and demo-video recording and QA.

## Install

### Claude Code

```bash
claude plugin install content@gordon-skills
```

### Codex

```bash
codex plugin add content@gordon-codex-skills
```

## Skills

- **generate-voice** — Make spoken audio from text in a named voice through the ElevenLabs API. User's own professional voice clone is `user`; other voices come from the registry in assets/voices.json. Use for "say this in my voice", a voiceover, narration, or when another skill needs a wav or mp3 of a line. Returns the file path, duration and a per-character timing file. Not for music or sound effects, and not for transcribing audio.
- **make-video** — Make a branded video: an explainer from a brief (Remotion motion graphics), a demo of a running app (the session drives it, the screen is recorded, cards and callouts added), or a done video of a bug fix (before on one git ref, after on the other, narration first). Narrated in a named ElevenLabs voice (User's own for his videos) or captioned, rendered 16:9 and 9:16. Runs when User types `/make-video <brief, URL, file, issue or PR> [--kind ...] [--brand ...] [--voice ...] [--driver ...] [--formats ...] [--length ...] [--effort ...] [--refs ...] [--studio ...]`, when he asks for a video in his…
- **personal-voice** — Write or edit in the author's personal voice. Use when the user asks for the author's voice, asks text to sound like the author, or is drafting the author's blog posts, technical notes, personal updates, or first-person commentary.
- **video-qa** — QA technical product-demo and software-walkthrough MP4s against an intended storyboard and return a timestamped issue list. Use for screen-recorded UI demos and walkthroughs that need checks for scripted beats, navigation flow, loading or error states, title cards, dead air, hard cuts, on-screen data, branding, and ship readiness. Always runs the deterministic probe, then hands analysis to a fresh teammate.
