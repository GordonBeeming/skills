# The artifact — an HTML report where every finding shows its pixels

The deliverable is a single self-contained HTML file. Its job is to make a finding undeniable: the reader
sees the problem before they read the sentence about it, and can compare rounds without trusting anyone's
summary.

Follow the user's global artifact rules for location, branding and the mandatory visual-QA pass. Brand
selection is the `brand-guidelines` skill's job — don't hardcode a palette here.

## Structure

1. **Header** — the surface reviewed, environment, round number, date, and the counts by severity.
2. **Verdict** — two or three sentences. What state is this UI in, and what is the one thing that would
   most improve it? No preamble.
3. **Round strip** — if earlier rounds exist, a compact row: round, date, counts by severity, and how many
   findings closed. Progress should be visible at a glance.
4. **Findings**, grouped by severity, blockers first. Each carries:
   - a stable id (`UX-014`) that survives across rounds
   - the lens it came from
   - one-line summary, then what/where/why
   - **the screenshot** — cropped to the finding, full-width in the card
   - the concrete fix, with values, tokens or component names
   - status: `open`, `fixed`, `accepted` (user chose to live with it), or `dropped` (didn't survive
     verification — keep it visible with the reason)
5. **Fixed this round** — the closed findings with before and after side by side. This is the most
   satisfying part of the report and the reason to keep rounds comparable.
6. **Coverage** — which lenses ran, which states were captured, and what was *not* looked at. An honest
   gap list stops the report reading as a clean bill of health it hasn't earned.

## Screenshots

- **Embed them, don't link them.** Base64 data URIs keep the file portable — it must survive being moved
  or sent to someone. External paths break the moment it leaves the machine.
- **Crop to the finding**, and keep the full-screen capture available for context (a details/summary
  disclosure is enough).
- Watch total size. Crop first, then encode; a wall of full-resolution PNGs makes a file nobody opens.
  PNG for UI, and downscale a 2x capture to its logical size rather than embedding both.
- **Before/after uses identical framing** — same state, same width, same crop box. Different framing
  makes comparison worthless.
- Every image needs an `alt` describing what it shows.

## Round history

Each round writes a new artifact rather than overwriting the last, and carries the previous rounds'
summaries forward. Keeping them means a finding's whole life is visible: raised in round 1, still open in
round 2, fixed in round 3 — with the pixels at each step.

Finding ids are stable across rounds. A finding that reappears keeps its original id rather than getting a
new one, so regressions are obvious.

## Tone

Direct and specific. No praise padding, no hedging, no "consider possibly". A finding is a claim: state
it, evidence it, and say what to do. Where something is genuinely good, one line is plenty.

Run the humanizer pass over the prose before handing it over, like any other human-facing writing.
