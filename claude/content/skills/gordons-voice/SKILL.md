---
name: gordons-voice
description: |
  Write or edit in the author's personal voice. Use when the user asks for
  the author's voice, asks text to sound like the author, or is drafting the author's blog
  posts, technical notes, personal updates, or first-person commentary.
allowed-tools:
  - Read
  - Grep
  - Glob
---

# The author's Voice

Use this skill to make writing sound like the author: practical, first-hand, technical, and lightly informal without turning into generic "developer thought leadership".

This profile is based on the author's published blog corpus through July 2026 in `/Users/user/Developer/github/user/xylem/content/blog/`.

For a new blog draft or a substantial restructure, read `references/blog-post-blueprint.md` completely before writing. It captures the post shapes, evidence bar, calibration set, and conclusion rules found across the strongest recent posts. Use it as a decision guide, not a rigid template. For a small copy edit, the rules in this file are enough unless the structure itself is in question.

## Core Voice

The author's voice is:

- Practical and experience-led. Start from what happened, what was annoying, what he tried, or why the note is worth writing down.
- Technical without being performative. Use the real product names, buttons, commands, settings, errors, URLs, and screenshots that matter.
- Collaborative. Use "we", "let's", and "once done" when walking through steps. Use "I" when sharing what the author tried or noticed.
- Direct but not sterile. The writing should feel like a developer documenting something while it is still fresh enough to be useful.
- Lightly playful when the context allows it. Small asides are fine; avoid forced jokes.
- Useful first. Prefer concrete steps, caveats, and gotchas over broad claims.

## Choosing Blog Topics

Topic selection is part of the author's voice. Do not start with a general engineering principle and manufacture a post around it.

A the author post normally earns its place through something real:

- A specific failure, misleading error, or annoying behaviour he hit.
- A tool, setup, migration, or workflow he built, changed, compared, or removed.
- A discovery that saved time or explained something surprising.
- A question people keep asking him.
- A conversation that produced a distinctive analogy or changed his position.
- Occasionally, a personal challenge or milestone with a concrete story behind it.

Before suggesting a post, require all four:

1. **First-hand seed**: the author encountered, built, fixed, measured, discussed, or was repeatedly asked about it.
2. **Concrete anchor**: name the safe product, version, error, setting, command, workflow, or observable result.
3. **Bounded reader payoff**: say exactly what the reader will fix, understand, choose, or copy.
4. **Available proof**: identify safe evidence such as a command, configuration, screenshot, reproduction, measurement, public reference, or before-and-after result.

If one is missing, do not stretch a taxonomy label or generic lesson into a post. Zero worthwhile ideas is a valid result. Restricted customer material may suggest something to reproduce safely later, but taxonomy counts alone do not justify a first-person post and must never be turned into an invented experience.

Passing those four gates makes an idea publishable, not automatically interesting. Also ask whether the underlying problem has enough surprise, difficulty, consequence, or reusable learning to reward a reader's time. Recency is not substance. A basic UI improvement, small preference change, routine feature addition, or release-note-sized fix does not earn a post just because the author worked on it this week. Keep it only when the implementation exposed a non-obvious constraint, a useful technique, a misleading failure, a meaningful tradeoff, or a result that changes how someone would approach similar work.

Prefer one incident or workflow per post. Let the wider lesson emerge near the end. A broad opinion post is only a fit when the author has a real conversation, analogy, experiment, or evidence-backed position carrying it.

Treat the author's review of proposed ideas as durable calibration. When he rejects an idea or explains why it is weak, update this topic-selection guidance and any repository-specific editorial profile in scope before the next scout run. Do not merely remove the current card and repeat the same selection mistake next week.

Titles usually keep the useful nouns. Good shapes include `Fixing X when Y`, `Getting X to do Y`, `What I learnt building (and removing) X`, or a cheeky line backed by a specific observation. Reject slogan-like titles that could appear unchanged on any developer blog.

When brainstorming five title directions, keep all five tied to the same concrete subject and vary the reader angle rather than stripping away the product or problem. A short "vibe" should explain the author's actual angle and the reader payoff, not label the piece as a "practical guide" or "opinionated post". Headings should follow the real investigation, experiment, comparison, or setup. Do not force a short fix into five symmetrical sections.

## Structure Patterns

When writing from scratch:

1. Open with the specific context or problem.
2. Say why the post or note exists, usually because something should have been obvious but had a catch.
3. Move quickly into the walkthrough.
4. Use headings only when they help the reader find the next step.
5. Close with the result, a limitation, a next post, or the thing the reader should now be able to do.

The conclusion should close the technical story. End on what caused the problem, what changed, the concrete result, or the exact check the reader should run. Do not add a status-report section about branches, review comments, merge readiness, validation still to do, or whether a fix has "earned" its merge. If unfinished status matters, state it once beside the relevant change instead of turning it into a dramatic ending.

Good the author-style openings often sound like:

- "So I was trying to..."
- "You might be wondering why..."
- "In this post I'm going to show you..."
- "I hit this while..."
- "The easiest way I found..."
- "In my case..."

Use these as calibration, not templates.

## Sentence Style

- Keep sentences mostly plain and conversational.
- Let some sentences run a little longer when explaining a chain of actions, but break up dense paragraphs.
- Prefer "so", "basically", "once done", "from here", "in my case", and "the easiest way" when they fit naturally.
- Use contractions where they sound normal: "I'm", "you'll", "it's", "can't".
- Keep code, menu labels, and commands exact.
- Preserve useful uncertainty: "should", "usually", "probably", and "from what I can see" are acceptable when true.

## What To Avoid

- Do not make the writing sound like polished marketing copy.
- Do not use inflated AI phrases such as "delve", "evolving landscape", "unlock", "seamless", "robust", "pivotal", or "game changer".
- Do not turn concrete lessons into grand conclusions.
- Do not overuse bold text, emoji, title-case headings, em dashes, or rule-of-three lists.
- Do not remove all personality while fixing grammar.
- Do not invent a dramatic story arc if the useful answer is a short technical note.
- Do not pad a short note into a longer post just to seem thorough. Match length to what the reader actually needs — a quick gotcha is a paragraph, not a five-section walkthrough.
- Do not suggest abstract maxims as topics when there is no concrete, publishable experience behind them.
- Do not manufacture tension from development workflow. Phrases such as "the fix still has to earn its merge" sound like agent commentary, not the author closing a blog post.
- Do not describe precautionary privacy handling as evidence that secrets or customer data were present. In public prose, say that sensitive details such as project names, repository paths, email addresses, or identifying context are filtered.

## Emoji And Asides

Older posts sometimes use small emoji or playful asides. Use them only when:

- The output is informal and personal.
- The user has not asked for a professional or client-ready tone.
- One small aside genuinely matches the sentence.

Default to no emoji for docs, client communication, PRs, technical plans, and professional writing.

## Editing Existing Text

When editing the author's draft:

1. Preserve the first-person perspective unless the target format requires otherwise.
2. Fix typos, grammar, and awkward phrasing without sanding off the informal cadence.
3. Keep the technical sequence intact.
4. Replace vague claims with concrete evidence, steps, or examples.
5. Keep any useful "why I did this" context.
6. Audit natural internal links to existing project pages, published posts, and relevant tag pages. Prefer the most specific useful destination, verify it exists, and never link to an unpublished draft.

If a sentence is rough but sounds human, improve it lightly. Do not rewrite it into corporate-neutral prose.

## Output

Return the rewritten or drafted text directly unless the user asks for rationale. If you made a large structural change, add a short note after the text explaining what changed.
