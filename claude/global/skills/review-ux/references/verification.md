# Verification — what to prove before a finding ships

An expert panel produces confident prose. Some of it is wrong. Verification is what keeps the artifact
worth reading.

## The bar scales with cost

- **Cheap and visible** (spacing looks inconsistent, the heading is smaller than the label): accept from
  the screenshot.
- **Numeric claims** (contrast ratios, sizes, target dimensions): compute or read them. Do not ship a
  ratio nobody measured.
- **Behavioural claims** (this control does nothing, focus is trapped, this breaks at 1280): reproduce
  it. A claim about behaviour that nobody exercised is a guess.
- **Anything surprising**: reproduce it before it goes in.

## How to verify the common ones

- **Contrast** — read the computed foreground and background of the actual element and compute the ratio.
  Colours picked out of a screenshot by eye are not evidence.
- **Sizes and spacing** — read computed styles from the live page rather than measuring pixels in an
  image.
- **Dead controls** — click them for real, with real pointer events, and watch the result. A synthetic
  `element.click()` bypasses exactly the mechanisms that break real clicks, so it can report success on a
  control a user cannot use. If synthetic works and real does not, that gap *is* the finding.
- **Keyboard claims** — tab through it and record where focus actually goes.
- **Responsive claims** — re-capture at the named width.

## Dropping findings

A finding that fails verification is **dropped and recorded as dropped**, with the reason. Do not soften
it into a vaguer version to keep it alive — a report padded with unverified claims trains the reader to
skim, which is how the real findings get missed.

## When the UI is genuinely broken

If verification turns up something worse than a design problem — a control that cannot be operated, an
action that silently fails — that is a bug, not a polish note. Raise it as a Blocker, say how you proved
it, and don't file it as a cosmetic nit.
