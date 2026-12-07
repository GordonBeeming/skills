# Capture — getting evidence that is actually evidence

A UX review is only as good as its screenshots. Most of the failures in this step are silent: you get a
file, it opens, and it is blank or stale. Treat capture as something to verify, not assume.

## Drive the real screen

Use a real browser against the running app. Click the way a user clicks — a screenshot of a state you
reached by calling a method or injecting DOM is not evidence of anything a user can get to.

**Record where the app runs.** If it runs in an isolated dev container, drive it inside that container
rather than from the host; a host browser often cannot reach it, and several instances can be reviewed
in parallel when each is driven in place.

Authentication: reuse a saved session where you can. Never drive a real SSO login headlessly — ask the
user to sign in if the environment needs it.

## Every capture gets verified

**A blank frame is the default failure mode**, not an exotic one. A client-rendered app (Blazor WASM, a
large SPA) has nothing in the DOM until its runtime boots, and a fixed `sleep` races that. Worse, the
blank file looks perfectly valid on disk.

After each capture, check it programmatically before using it:

```
python3 - <<'PY'
from PIL import Image
im = Image.open(PATH).convert('L').resize((160, 90))
px = list(im.getdata())
print('BLANK' if (max(px) - min(px)) < 12 else 'has content')
PY
```

If it is blank, do not re-shoot on a longer timer until it works — find out why:

- **Poll for real content**, not a timer: wait until a grid row, card, or node actually exists in the DOM.
- **Read the console.** `Failed to find a valid digest in the 'integrity' attribute` / `SRI's integrity
  checks failed` on `_framework` assets means the client bundle was rebuilt while the server kept serving
  the old manifest — the app will never boot until it is rebuilt and restarted. No wait fixes that.
- A page that neither renders nor redirects to login is usually not an auth problem; the runtime never
  started.

Building a client bundle while its app is running is a common self-inflicted version of this. If a
teammate or watch process rebuilds mid-review, expect every route to go blank until you restart.

## Cover the states, not just the happy screen

A review of one screenshot reviews one moment. Capture, at minimum, whichever of these exist:

- **Default** on load, at the widths that matter.
- **Populated** with realistic volume — the real number of rows, nodes or items, not three.
- **Interactive states** — expanded, selected, hovered, focused (tab to it and shoot).
- **Overlays** — dialogs, panels, menus, tooltips.
- **Empty**, **loading**, and **error**. These are where design usually stops and they are where users
  end up.
- **Dense and sparse** extremes if the content varies.

Name files for the state (`hierarchy-expanded.png`, not `shot3.png`) — the artifact and later rounds
both depend on being able to find the same state again.

## Realistic data matters

Reviewing a screen seeded with three tidy rows hides exactly the problems worth finding: overflow, wrap,
truncation, alignment under long names, scannability at volume. Get real-shaped data in first. If you
have to seed it, mirror what the real writes produce so the UI is not rendering a half-state.

## Crop for the finding

The artifact wants the reader to see the problem immediately. Keep the full-screen capture for context,
and crop a tight region per finding. Cropping is cheap:

```
ffmpeg -y -i full.png -vf "crop=W:H:X:Y" finding-03.png
```

Where an annotation helps, draw a single rectangle in one consistent accent — not a collage of arrows.

## Comparing rounds

Re-capture the same states, at the same widths, with the same names, into the new round's folder. Same
framing means the artifact can show round 1 and round 2 side by side and the change is self-evident.
