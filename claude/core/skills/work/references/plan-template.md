# Plan template

The plan file is `<run dir>/plan.md`. With the `plan` gate the same content goes through
`EnterPlanMode` / `ExitPlanMode`. Sections in this order, none skipped. A section with nothing to say
holds one line saying so ("No open risks."). Length follows the work: cover the substance, no recap
of the source, no filler.

```markdown
# <title: the work in one line, issue number first when there is one>

## Team

| Id | Kind | Model | Role | Owns | Notes |
|---|---|---|---|---|---|
| ws-api | team | sonnet | build | src/api/**, tests/api/** | |
| ws-migrate | agent | opus | build | migrations/** | Justification: <what Sonnet could not do here> |
| rev-codex | codex | <model> | review | read-only, whole diff | codex-run --mode review, max 3 rounds |
| rev-grok | grok | grok-4.7 | review | read-only, whole diff | grok-run --mode review, max 3 rounds |

Waves: ws-api first; ws-migrate after ws-api because both touch src/db/schema.ts. rev-codex and
rev-grok run in parallel once every build row is accepted.

## Gates

Active gates: plan, test. (or: none, mode auto)

## Design

- <`canvas`: the /design canvas is the first workstream, these screens, User refines it before any
  code | `none`: straight to code, because <why> | `n/a`: nothing visible changes>

## Context

- Source: <URL, or the quoted phrases, or the spec path>
- What the research found: <the files, the current behaviour, the constraint that shapes the fix>
- Bug reports only: the fault in one sentence, and which of the report's claims were confirmed,
  refuted, or could not be checked.

## Approach

<the strategy; name a real alternative in one line when one exists and say why it lost>

## Design considerations

<the kinds of change this makes, then one line per item on each list that applies (shared lists and
the repo's own): the answer and why, or `n/a: <reason>`. `none: no listed kind of change` when the
work makes none.>

## Workstream specs

### ws-api
- Owns: <paths>
- Scope: <what to build, what to leave alone>
- Verification: `<command>`, `<command>`
- Reports: files changed, verification output, anything skipped or uncertain

### ws-migrate
...

## Testing

- Suites: `<command>`
- End to end: <the flow the lead drives after integration, and what it must show>
- Environment: <env.lock name when set; scratch data only>

## Risks

- <risk, and what is done about it>
- Open question for the gate: <a convention the work would break, with the cost of breaking it and the
  option to conform>

## Glossary

- <term>: <meaning>, alphabetical, every acronym and domain word used above
```

## Rules the table encodes

- Kinds come from the ticked pool and reviewers only. `codex`, `agy` and `grok` rows are review
  rows. Model is explicit on every row.
- `Justification:` is mandatory on any Claude row above Sonnet.
- Owned paths never overlap inside a wave. Overlap forces a later wave or `isolation: "worktree"` on
  an `agent` row.
- Review rows say who reviews, in what mode, and the round cap.
- The lead is never a row. The lead plans, reviews, verifies, and commits.
