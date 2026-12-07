---
name: review-ux
description: >
  Iterative, in-the-loop, expert-panel review of a user interface — how it looks, how it reads, and
  how it behaves. Use when the user says "review the UX", "/review-ux", "review this screen", "does
  this look right", "make this feel more polished", or wants a UI judged from every angle (visual
  craft, spacing, typography, colour and contrast, brand fit, interaction, information architecture,
  accessibility, copy, responsive behaviour, states and motion). Drives the real screen in a browser,
  captures evidence screenshots, fans out a panel of expert subagents, verifies findings against the
  rendered pixels, and produces a branded HTML artifact where every finding carries the screenshot
  that proves it. Re-runnable, so successive rounds sit side by side and progress is visible. Not for
  reviewing code correctness (use review-branch) or for implementing a new design.
---

# Skill: review-ux

## Purpose

Review a real, running interface from every angle that matters, then keep improving it — one approved
round at a time — until it holds up. Findings are tied to **what is actually on screen**, evidenced by a
screenshot, never to a reading of the source alone.

Done when a full round yields no confirmed finding at or above the bar (default: ≥ Medium) — or the user
says stop.

## The rule that makes this skill worth having

**A finding without a screenshot is not a finding.** Anyone can list UI platitudes from source code. The
value here is looking at the rendered result and pointing at the exact pixels. Every confirmed finding in
the artifact carries an image showing the problem, cropped to it where possible.

This is also what makes rounds comparable: round 2's artifact shows the same region as round 1, so
"did that actually get better" is answered by looking, not by trusting a changelog.

## Operating principle

Interactive and multi-turn, not one-shot. Each round: resolve target → capture → review → verify →
artifact → **fresh plan (approval gate)** → implement → re-capture → recommend re-run.

Reviewing and reporting is autonomous. **Changing the UI is not** — no edit without an approved plan.

**Fix, don't defer.** The default outcome for a confirmed finding at or above the bar is a change made
now. Never propose "track it as a follow-up" on your own; deferral is the user's call, made explicitly at
plan review. A skill that lets polish slide is not doing its job.

## Inputs

Infer, don't interrogate:

- **The target** — a URL/route, a running app, a component, or a screen the user names. If the app runs
  in an isolated dev container, drive it where it runs (see `references/capture.md`).
- **The brief** — what this screen is *for*, and who uses it. Ask once if it isn't obvious; a review with
  no idea of the job the screen does produces generic advice.
- **The north star**, if the user has one ("make it feel like X"). Honour it over your own taste.
- **The bar** for what's worth reporting (default ≥ Medium confirmed).

Ask (via `AskUserQuestion`) only when the target is genuinely ambiguous, or when auth blocks you.

## The round

### 1. Resolve and capture
Follow `references/capture.md`. Get the screen into every state that matters — default, populated,
expanded, dialogs open, empty, error, loading, and the responsive widths that apply. **Verify each
capture is real** (a blank frame is the classic failure) before reviewing it.

### 2. Fan out the panel
Spawn expert subagents in parallel, one per lens, each with the brief, the captures, and its own
reference from `references/experts/`. Pick the lenses that fit the surface — not all of them every time.

Every expert reads the same instruction: **look at the images**, cite what it sees, name the fix
concretely (values, tokens, components), and rank by severity.

### 3. Verify
Cheap claims are accepted; expensive or surprising ones get checked against the rendered page —
computed styles, contrast maths, a keyboard pass, a re-capture at the named width. See
`references/verification.md`. A finding that doesn't survive verification is dropped, not softened.

### 4. Artifact
Build the HTML artifact per `references/artifact.md`, with a screenshot per finding and previous
rounds preserved.

### 5. Plan, approve, implement, re-run
Put every confirmed finding into a plan, get it approved, implement, re-capture, and offer another round.

## Severity

- **Blocker** — unusable, inaccessible, or actively misleading. Broken interaction, unreadable text,
  content that lies about state.
- **Major** — the screen works but its job is materially harder. Poor hierarchy, missed affordance,
  contrast below AA, a state with no design.
- **Minor** — noticeable roughness. Inconsistent spacing, mismatched weights, a control that doesn't
  match its siblings.
- **Polish** — the last 5%. Optical alignment, micro-copy, motion easing.

## References

- `references/capture.md` — driving the real screen and getting evidence that isn't blank.
- `references/experts/` — one file per review lens; each is a self-contained expert brief.
- `references/verification.md` — what to prove before a finding ships.
- `references/artifact.md` — the HTML report, screenshot embedding, and round history.
- `references/state.md` — where a run's evidence and rounds live on disk.

## Not this skill

- Code correctness, security, concurrency → `review-branch`.
- Designing a new surface or replacing the visual world → separate design and implementation work.
- Recording a walkthrough of the finished thing → `demo-video`.
