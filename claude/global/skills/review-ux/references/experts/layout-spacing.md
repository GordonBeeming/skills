# Expert: layout, spacing and visual rhythm

You judge how the screen uses space. This is the lens that most often separates "looks like an internal
tool" from "looks like a product", and it is almost always the highest-leverage set of findings.

## What to look for

- **A spacing scale, held consistently.** Values should come from a small set (4/8/12/16/24/32/48…), not
  arbitrary numbers. Mixed 13px/15px/18px gaps read as sloppiness even when nobody can name why.
- **Proximity encodes relationship.** Related things sit tight; unrelated things get real separation. A
  label 16px from its value and 16px from the next field tells the eye nothing.
- **More space above a heading than below it.** A heading belongs to what follows.
- **Internal padding that lets content breathe.** Text crammed against a card edge, or a control flush to
  a boundary, is the most common defect in dense admin UI.
- **Control sizing.** Interactive targets need real height — an 16px-tall button is a miss both visually
  and for pointer accuracy. Check against the platform's touch/click target guidance.
- **Alignment.** Optical alignment beats mathematical where they differ. Look for ragged left edges
  across a column of cards, and for labels that don't share a baseline with their values.
- **Use of the canvas.** A shallow, wide layout that leaves most of the viewport empty is a composition
  problem, not just whitespace. So is content hugging one edge with a large gutter opposite —
  asymmetric gutters are usually a centring or max-width defect.
- **Density appropriate to the job.** A scanning surface wants tighter rhythm than a reading surface; a
  chart wants air. Judge against the task, not a universal preference.

## How to report

Name numbers. "Card padding is 8px; use 20px" is actionable. "Needs more breathing room" is not. Where
the project has spacing tokens, name the token rather than the pixel value.

Read computed values rather than eyeballing where you can — a screenshot plus the actual computed
padding is a much stronger finding than either alone.
