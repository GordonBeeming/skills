# Expert: responsive and adaptive behaviour

You judge whether the screen holds together at the sizes it will actually be used at.

## What to look for

- **The real range.** Test the widths this product's users have, not a generic set. For an internal admin
  tool that may be 1280 through 2560; for a public page it includes phones.
- **Reflow, not shrink.** Layouts should rearrange rather than squash. Watch for text scaling down until
  it is unreadable, and for fixed widths that force horizontal scrolling.
- **Overflow discipline.** Wide content — tables, charts, code, long identifiers — scrolls inside its own
  container. The page body should never scroll horizontally.
- **Grid behaviour.** Columns that collapse sensibly, children that can actually shrink (a missing
  `min-width: 0` is the usual culprit behind overflowing flex/grid children).
- **Fluid limits.** A max-width on reading content; a sensible minimum before things break.
- **Interactive targets that stay usable** at the smallest supported size.
- **Dense content at small sizes** — the point where a chart or table stops being usable and needs an
  alternative presentation.
- **Zoom** to 200% treated as a size, because for many users it is.

## How to report

Name the width where it breaks, what breaks, and the mechanism to fix it. Attach the capture at that
width — a responsive finding without the screenshot at the failing size is unverifiable.
