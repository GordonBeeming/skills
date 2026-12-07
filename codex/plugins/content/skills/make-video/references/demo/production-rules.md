# Production rules for a recorded take

What separates a good demo from scripted automation. They apply to every demo and done take, whichever driver records it.

We're making **good product videos**, not efficient automation. Optimise for how the video reads.

1. **Every interaction is a real, VISIBLE user input, never fake or manipulate the page directly.**
   - **Clicks:** the real actionable click on the real element (`moveClick` → `locator.click()`). **No**
     `page.goto` to skip to a page a user reaches by clicking, **no** synthetic `el.click()` via
     `evaluate`, **no** blind coordinate clicks. The only acceptable `goto` is opening the app at its base
     URL to start a session (or a segment's own starting screen).
   - **Scrolls:** visible mouse-wheel scrolling at a brisk human pace; never `scrollIntoView` jumps.
   - **Interception is a state problem, not a reason to bypass**, fix the UI state, then click for real.
   - **No "search then teleport"**, and no redundant navigation to a screen you're already on.
   - Capture per-app navigation knowledge in a `navigate-<app>` skill and keep it current.
2. **Pace like a human.** Deliberate cursor travel; let the eye keep up.
3. **No dead air.** Demo-segment freezes ≤ 250–500 ms; hold ≤ 1–2 s only while an annotation is read.
   Cards can hold longer.
4. **Overlays never span a navigation.** A chapter card or callout must fully finish (its duration elapsed,
   plus a small buffer) before any click or navigation fires. One-shot overlays injected into the page lose
   their styling across a load and re-render as raw text stuck at the top-left, the studio's lower-third
   is immune (re-injected via `addInitScript` on every navigation), which is why step context always comes
   from `setStep`, not from a long-lived ad-hoc overlay.
5. **Don't show internal plumbing** (job dashboards, DB tools, infra). Trigger it off-camera and show the
   *result*; in full mode the "behind the scenes" interstitial explains it. Exception: the plumbing IS the
   feature.
6. **Show real interactions visually**, cursor to the real control, capture the success toast, open the
   place a result landed.
7. **Mirror the app when staging data.** Direct DB staging must set every field the real action sets, or
   the UI renders a broken half-state. Check the service/handler code for companion writes (audit-stamp
   tokens, timestamps, approver ids, often under a different provider/table than the obvious one), then
   open the screen and confirm it looks exactly like the real thing.
8. **Reset hygiene between takes.** Script the reset (SQL/API) and clear *all* consumed state, rows,
   mappings, flags, files, or leftovers leak into the recording. See `references/demo/app-state-setup.md`.
9. **Cut glitches; QA is a loop, not a glance.** In **any** QA pass, full mode's bounded `video-qa` loop
   or light mode's frame samples, **any unexplained text, element, or pixel in a frame is a defect until
   root-caused.** "Probably a transient animation" is not a root cause; it's the exact dismissal that lets
   a broken cut ship. Full mode's loop and caps: `references/demo/qa-loops.md` §7. Layout balance is part of
   this check, not just stray content: a content block hugging one edge with a large empty gutter on the
   other side reads as harmless whitespace at a glance but is usually a centering/width defect, compare
   the left and right gaps around the main content block on sampled frames, and treat asymmetry as a
   defect until root-caused just like an unexplained pixel.
10. **A user-path that doesn't work is a bug signal, investigate it, don't route around it.** A record
    that won't appear, an action that 404s, a misaligned control: that's product feedback the demo just
    earned. Stop, read the code, fix or surface it with the root cause. Papering over it with a deep-link
    or DB poke makes the demo a lie. The demo's QA pass doubles as UI QA, stills of every screen the video
    touches, reviewed properly, catch real product defects before the recording bakes them in.

Full-effort-only rules (login cuts via `storageState`, interstitials, still capture mid-recording, the cut
cap) live in `references/demo/workflow.md` and `references/demo/recording.md`.
