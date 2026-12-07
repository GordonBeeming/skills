# The brief

`brief.json` is what the storyboard is built from. It lives in the run dir and is copied into the
project as `brief.json` for the record.

```json
{
  "title": "My AI setup",
  "slug": "my-ai-setup",
  "kind": "explainer",
  "audience": "developers who run AI coding agents day to day",
  "goal": "the one thing a viewer should remember",
  "points": [
    { "heading": "Rules became hooks", "detail": "A rule that keeps getting broken becomes a hook, not more prose." },
    { "heading": "Skills are menus", "detail": "Every switch is asked once, up front, or passed as a flag." }
  ],
  "stats": [{ "value": "215", "label": "signed commits on main" }],
  "series": [{ "heading": "Commits by month", "bars": [{ "label": "Jul", "value": 24 }] }],
  "quote": { "text": "...", "by": "..." },
  "media": [{ "src": "media/deck-slide-3.png", "heading": "...", "caption": "..." }],
  "cta": "Read the full post",
  "link": "user.com",
  "lengthTarget": "60s"
}
```

- `points` carry the explainer; `stats` and `series` carry a data video. Either kind may use both.
- `media` paths are relative to the run dir's `media/` folder; `new-project.sh --media` copies that
  folder into the project's `public/media/`. Screenshots at 1920 wide or larger; clips as MP4.
- `slug` is lower-case, hyphenated, what the project directory and the MP4s are named after.

## From a URL or a file

A URL (a blog post, a PR, a page) or a file (a deck, a markdown post, an HTML artifact) is read in
full and reduced to the fields above: the title is the page's, the points are its headings and the
one-sentence substance under each, the stats are its numbers, the quote is its strongest line, the
CTA is the page itself. The brief says what the page says, in fewer words; it never adds claims the
source does not make.

## From words

Plain words on the command line are the brief as given. What they leave unsettled is asked once,
at most four questions: audience, goal, CTA, and whether there is media to include.
