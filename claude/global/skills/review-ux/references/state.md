# State — where a run lives on disk

Reviews are re-run, so a run needs a home that makes rounds comparable and nothing gets overwritten.

```
<artifacts>/<project>/ux-review/<surface-slug>/
  index.html                    # latest artifact
  rounds/
    r1/
      captures/                 # full-screen, named by state
      crops/                    # per-finding crops
      findings.json             # ids, severity, lens, status, capture refs
      artifact.html
    r2/
      ...
```

- **Captures are named by state**, identically across rounds (`default.png`, `expanded.png`,
  `dialog-move-home-team.png`, `w1280.png`), so before/after pairs line up automatically.
- **`findings.json` is the spine.** It carries the stable ids, so round 2 can tell reappeared from new,
  and closed from still-open, without re-reading prose.
- The latest `index.html` is what gets handed over; the round folders are the history.

Keep captures out of the repo — this belongs in the artifacts area, not source control.
