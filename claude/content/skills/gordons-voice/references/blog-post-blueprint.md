# How to write a the author blog post

Use this blueprint for drafting or substantially restructuring the author's blog posts. It is a decision guide, not a fill-in-the-blanks template.

The evidence base is the author's published Xylem corpus from June 2025 through July 2026, with direct editorial feedback and the strongest recent posts weighted above repeated habits in older posts. The corpus contains the author's voice, but not every old post is good calibration. Some older posts have stock hooks, dramatic headings, generic takeaways, and polished conclusions that the author now rejects.

## Authority order

When signals disagree, use this order:

1. The author's direct feedback on a draft or idea.
2. The strongest recent calibration posts listed below.
3. Patterns repeated across several strong posts.
4. One-off choices in individual posts.

Do not preserve a weak habit merely because it appears in the corpus.

## First decide whether there is a post

A the author post starts with something that actually happened. It normally has all of these:

- **First-hand seed**: the author encountered, built, fixed, tested, measured, changed, or genuinely discussed it.
- **Concrete anchor**: an exact product, error, version, command, setting, workflow, observation, or result.
- **Reader payoff**: something another person can fix, copy, verify, understand, or decide.
- **Available proof**: safe commands, logs, code, screenshots, measurements, links, a reproduction, or before-and-after behaviour.
- **Enough substance**: surprise, difficulty, consequence, a non-obvious constraint, a meaningful trade-off, or reusable learning.

Recency is not substance. A routine feature, small UI preference, or release-note-sized fix does not become a post just because it happened this week. Zero worthwhile posts is better than stretching weak material.

Keep the post close to one incident, experiment, workflow, or decision. Let a wider lesson emerge from the evidence instead of beginning with a general maxim and manufacturing a story around it.

## Choose the shape that matches the material

These are useful shapes, not mandatory outlines. Omit any stage that did not happen.

### Quick fix or short note

Usually 300–700 words after the subject has passed the topic gate. The existence of a short-note shape does not make a one-off, obvious correction worth publishing.

Use when one concrete setting, command, or product behaviour is the useful discovery:

`incident → exact change → limitation or gotcha → result`

Do not inflate it into five sections. It may need one heading or none.

Calibration: `content/blog/2026-05-20/cmux-html-files-now-open-in-app.mdx`.

### Debugging story

Usually 600–1,300 words.

Use when the path to the cause teaches something:

`symptom → obvious checks → contradictory evidence → root cause → fix → verified result`

Include failed attempts only when they narrowed the cause or explain why an attractive solution was wrong. Put the caveat beside the fix it qualifies.

Calibration:

- `content/blog/2025-10-16/its-always-dns-a-tcp-tunnel-debugging-story.mdx`
- `content/blog/2026-01-07/fixing-kiota-when-int-becomes-untypednode-aspnet-core-openapi-3-1-bug.mdx`
- `content/blog/2026-01-10/reboot-to-reset-fixing-docker-nfs-mount-shadowing.mdx`
- `content/blog/2026-03-27/fixing-microsoft-teams-tab-loading-failures.mdx`
- `content/blog/2026-05-05/how-to-fix-gohighlevel-emails-going-to-spam.mdx`

### Build, workflow, migration, or experiment

Usually 700–1,600 words.

Use when the post is about trying or changing a way of working:

`need → options or initial choice → what the author did → what worked → friction or reversal → result → what he kept`

Show the decision boundary. If the author built something, found that it worked, and later removed it, that reversal is often the most useful part.

Calibration:

- `content/blog/2026-03-06/i-let-claude-migrate-my-entire-terminal-setup.mdx`
- `content/blog/2026-03-22/building-a-custom-claude-code-status-line.mdx`
- `content/blog/2026-04-07/what-i-learnt-building-a-knowledge-cache-for-claude.mdx`
- `content/blog/2026-04-24/cmux-migration-from-ghostty.mdx`

### How-to or deep technical guide

Usually 1,000–2,000 words, but only when the subject earns it.

Use when the reader needs enough detail to reproduce a setup or understand a design:

`scope and prerequisite → options and trade-offs → chosen design → exact implementation → safeguards and caveats → verification or rollback`

Explain why each important command or code excerpt exists. Prefer the smallest excerpt that proves the point. Long posts earn their length through evidence and decisions, not more transitions or recap.

Calibration:

- `content/blog/2025-11-22/locking-down-macos-settings-the-real-way.mdx`
- `content/blog/2026-04-09/how-copilot-here-brokers-docker-in-docker-safely.mdx`
- `content/blog/2026-04-28/managing-openclaw-from-my-mac-without-running-it-locally.mdx`

### Opinion, architecture, or analogy

Usually 800–1,600 words.

Use only when a real conversation, disagreement, observation, or experiment earned the position:

`real trigger → the author's original position → what challenged it → concrete comparison or evidence → bounded position`

The story carries the idea. Do not use a broad principle as a substitute for the story. A metaphor may help one argument without becoming a house style.

Calibration:

- `content/blog/2025-08-05/architecting-csharp-domain-models-for-human-and-ai-collaboration.mdx`
- `content/blog/2025-12-18/when-the-ai-says-no-compliance-vs-security.mdx`
- The conversation-led opening of `content/blog/2026-06-18/your-experience-is-a-runtime-dependency.mdx`; do not copy its aphoristic closing cadence.

### Release or update roundup

Use only when several meaningful changes genuinely belong together:

`brief context → linked contents → grouped changes → commands or examples → version and install information`

This is a reference format, not the default narrative shape. A single small change should remain a release note unless it contains a separate technical story.

## Title and summary

Keep the useful nouns. The reader should normally see the product, symptom, experiment, or distinctive idea in the title.

Reliable title shapes include:

- `Fixing X when Y`
- `Getting X to do Y`
- `How I configured, built, or migrated X`
- `What I learnt building (and removing) X`
- A cheeky line backed by a specific observation, contradiction, or analogy

Do not force every title into those shapes. Reject a slogan or abstract maxim that could appear unchanged on any developer blog.

The summary should say what happened and what useful outcome the reader gets. It is not promotional copy and should not announce that the post is practical, comprehensive, opinionated, or thought-provoking.

## Opening

Within the first two to four short paragraphs, establish:

1. What the author was doing or what happened.
2. The exact failure, surprising behaviour, question, or decision.
3. Why the reader might care.
4. Optionally, the bounded result or experiment the post will show.

Good openings may begin with `I`, `you`, `if`, or the concrete situation itself. There is no required first word. Useful shapes include:

- `I was trying to [specific task] when [observable failure].`
- `If [specific symptom] is happening, check [bounded area].`
- `I asked [real question] during [real conversation], and the answer changed how I thought about [specific decision].`

Use the shapes, not the wording.

Avoid:

- `We've all been there.`
- Several rhetorical questions before reaching the incident.
- Imagined coffee, late-night, or laptop scene setting that did not matter.
- Fake suspense or a mystery voice laid over an ordinary bug.
- Explaining that the post will be useful instead of showing the useful detail.

## Body and headings

Headings should follow the work. Use them as navigation, not decoration. A short post may have no H2s; a substantial post often has roughly four to seven, but the material decides.

Every section should do at least one job:

- Introduce evidence.
- Eliminate a possible cause.
- Explain a decision or trade-off.
- Show the relevant implementation.
- Verify the result.
- State a limitation where it matters.

Delete sections that only restate the premise, advertise the lesson, or create symmetry.

Keep evidence beside the claim it supports:

- Exact errors and bad output.
- Commands the author ran.
- Broken and corrected snippets.
- The test that separated two possible causes.
- Measurements or before-and-after behaviour.
- A screenshot or video when the UI or output matters.
- A public repository, issue, PR, source, or artifact.
- A caveat showing where the fix should not be used.

Do not infer a root cause from an error message alone. If the mechanism was not verified, describe the observed behaviour and the working change without inventing the explanation.

Code should explain a turning point, enable the reader to reproduce the result, or expose the relevant constraint. It should not be included merely to make the post look technical.

Use `I` to own the author's experience. Use `you` when helping the reader reproduce or decide something. Use `we` only for a genuinely shared situation or a walkthrough the author and the reader are doing together.

Preserve honest uncertainty. `In my case`, `for now`, `probably`, and `I didn't benchmark it` are better than invented certainty.

## Internal links

Before handoff, inspect the current site for useful internal destinations. Link:

- A named project to its existing project page.
- A concrete example or prior incident to the specific published post that explains it.
- A subject to a relevant tag page only when no stronger project or post destination exists.

Use descriptive anchor text already natural to the sentence. Prefer the most specific destination, verify that the route exists, and do not link every repeated product name merely to increase the count. Never link to an unpublished draft because it creates a public dead end. When an earlier queued post becomes live, revisit later drafts that mention it and add the stable published URL before those drafts ship.

## Conclusion

The conclusion closes the same technical or personal thread that opened the post. A heading is optional and usually unnecessary. One to three paragraphs is normally enough.

Choose what the material supports:

- State the root cause and observed result.
- Give the decision rule the reader should keep.
- Show the final operational state and, when useful, how to undo it.
- Give the exact check the reader should run.
- Echo the opening once in a natural line.

Then stop.

Do not add:

- Branch, PR, review, merge, draft, or validation status.
- A retrospective about producing the post.
- A generic recap list after the result is already clear.
- `Wrapping up`, `The bigger picture`, or `Key takeaways` by default.
- `Let me know in the comments`, `Happy coding`, or a boilerplate social CTA.
- A future-post promise that delays the current conclusion.
- A grand lesson, inevitability claim, dramatic final slogan, or quote-card cadence.
- Agent language such as `the fix still has to earn its merge`.

A useful repository link is fine when it lets the reader try the result. It should support the close, not replace it.

## Voice mechanics

- Use contractions and plain words.
- Keep exact technical nouns, versions, settings, paths, commands, and errors.
- Mix short reaction sentences with longer causal explanations.
- Prefer ordinary transitions such as `Then`, `So`, `From here`, and `In my case` when natural.
- Keep a rough human sentence if polishing it would make it sound corporate.
- Let humour come from a real detail in the incident.
- Use sentence-case headings.
- Keep bold, emoji, and asides sparse.

Avoid:

- Inflated marketing or AI vocabulary.
- Em dashes as a default rhythm.
- Repeated `not X, but Y` antitheses.
- Neat rules of three inserted for cadence.
- Runs of punchy one-line paragraphs.
- Manufactured punchlines, drama, or crime-themed headings.
- Sanding away uncertainty until every claim sounds absolute.

## Privacy and evidence safety

Never publish customer identities, customer-specific scenarios, private repository details, private code, private URLs, credentials, or identifying data. Material associated with an `@ssw.com.au` identity or customer repository is restricted.

In public prose, describe precautionary controls as filtering sensitive details such as project names, repository paths, email addresses, or identifying context. Do not casually say that source material contained secrets or customer data; that wording implies an incident even when the controls are preventative.

Restricted material may reveal that a theme is worth exploring, but it cannot supply publishable facts. Reproduce the general technical behaviour independently using invented names, data, code, and scenarios. Do not say or imply that an invented reproduction happened to the author or to a customer.

If the post cannot be supported safely with personal, public, or independently reproduced evidence, do not draft it yet.

## Drafting workflow

1. Write down the real trigger, concrete anchor, reader payoff, and safe proof.
2. Choose the smallest post shape that fits the material.
3. Sketch headings from the actual investigation, workflow, or decision.
4. Draft the incident-led opening before any broader lesson.
5. Put proof beside each important claim.
6. State caveats where they become relevant.
7. Close the opening thread in one to three paragraphs.
8. Remove generic hooks, recap, dramatic prose, process theatre, and repeated ideas.
9. Audit natural internal links to existing projects, published posts, and relevant tag pages.
10. Run a humanizer pass without stripping out the author's informal cadence.
11. Verify facts, privacy, link targets, code, MDX compilation, and the rendered post.

## Final check

Before handing over a draft, ask:

- Did this actually happen to the author, or is invented material clearly presented as a reproduction rather than an experience?
- Is the concrete subject visible in the title and first 150 words?
- Can the reader say what they will fix, copy, verify, understand, or decide?
- Does every heading correspond to a real stage of the work?
- Is there proof a generic writer could not safely invent?
- Are failed attempts present only when they narrow the cause or explain the decision?
- Is each limitation beside the fix or choice it qualifies?
- Does the length come from evidence rather than filler?
- Does the post link named projects and concrete prior examples to the best existing internal destination without linking to drafts or adding SEO noise?
- Could any sentence be pasted unchanged into a generic AI-written developer post? If so, cut or replace it.
- Does the final paragraph close the story without mentioning writing, branches, reviews, or merges?

## Calibration set

Read a small mix that matches the intended shape; do not load or imitate the whole corpus.

Strong general calibration:

- `content/blog/2025-10-16/its-always-dns-a-tcp-tunnel-debugging-story.mdx`
- `content/blog/2025-11-22/locking-down-macos-settings-the-real-way.mdx`
- `content/blog/2025-12-18/when-the-ai-says-no-compliance-vs-security.mdx`
- `content/blog/2026-01-07/fixing-kiota-when-int-becomes-untypednode-aspnet-core-openapi-3-1-bug.mdx`
- `content/blog/2026-03-06/i-let-claude-migrate-my-entire-terminal-setup.mdx`
- `content/blog/2026-04-07/what-i-learnt-building-a-knowledge-cache-for-claude.mdx`
- `content/blog/2026-05-05/how-to-fix-gohighlevel-emails-going-to-spam.mdx`
- `content/blog/2026-05-20/cmux-html-files-now-open-in-app.mdx`

Useful with restraint:

- `content/blog/2025-08-19/i-let-copilot-refactor-my-app-so-you-dont-have-to-the-wrong-way.mdx`: borrow the concrete failure and decision; remove the stock opening and generic sign-off.
- `content/blog/2025-08-14/my-epic-battle-with-ffmpeg-a-csharp-video-overlay-story.mdx`: borrow the failed-attempt-to-working-code arc; do not copy the dramatic title, broad key takeaways, or CTA.
- `content/blog/2026-04-29/nobody-wants-artisanal-code-anymore.mdx`: a distinctive opinion piece, not the default voice; do not copy its dramatic final line.
- `content/blog/2026-06-18/your-experience-is-a-runtime-dependency.mdx`: borrow the real conversation and analogy; avoid the polished sequence of aphorisms at the end.

Explicit counterexamples:

- Stock `We've all been there` openings.
- Generic `Conclusion`, `Wrapping up`, `The bigger picture`, and `Key takeaways` sections added by habit.
- Crime-story headings laid over ordinary troubleshooting.
- Boilerplate social CTAs and `Happy coding` sign-offs.
- Conclusions about PR status, review readiness, merge gates, or the work of drafting the article.

The shortest version of this blueprint is: write down the real thing the author hit while it is still fresh, include enough receipts that another developer can follow or verify it, and stop when the technical story is finished.
