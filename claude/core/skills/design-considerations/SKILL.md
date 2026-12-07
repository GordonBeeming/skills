---
name: design-considerations
description: >
  Lists of questions to answer before a design is settled, one list per kind of change: data model
  (column, table, index, migration), API or contract, background work (job, queue, timer, sync),
  caching and derived state, auth and tenancy, UI, and integrations with outside systems. Use when
  writing or judging a plan, spec, map ticket or ADR that proposes one of those changes, and when
  reviewing a diff that makes one. Each repo can add its own list. Not a design method and not a
  replacement for the repo's own conventions.
---

# Design considerations

The same design mistakes are easy to make twice: a value written every hour put on a table that
keeps history, an endpoint with no limit, a job that overlaps with itself. These lists hold the
questions that catch them, so nobody has to remember to ask.

## Using the lists

1. **Name the kinds of change** the design (or diff) makes. One change often has several: a new
   column that a job writes is `data-model` and `background-work`.

   | Kind | Covers | List |
   |---|---|---|
   | data-model | a new or changed column, table, index, constraint or migration | `references/data-model.md` |
   | api | a new or changed endpoint, message, event or other contract | `references/api.md` |
   | background-work | a job, queue consumer, timer, scheduled task or sync | `references/background-work.md` |
   | caching-state | a cache, session state, or data derived from other data | `references/caching-state.md` |
   | auth-tenancy | a permission, role, or anything that separates one client's data from another's | `references/auth-tenancy.md` |
   | ui | a new or changed screen, page, component or flow | `references/ui.md` |
   | integration | a call to or from an outside system or partner | `references/integration.md` |

2. **Read each list that applies**, in this skill's `references/` folder, then the repo's own list
   when it has one: the path in the profile's `design.considerations`
   (`bash ${CLAUDE_PLUGIN_ROOT}/scripts/profile.sh --get design.considerations`), by default
   `docs/agents/design-considerations.md`. The repo's list wins where the two disagree.

3. **Answer every item, in writing, where the design lives** (the plan, spec, ticket or ADR), under
   a "Design considerations" heading: one line per item with the answer and the reason, or
   `n/a: <why it can't apply>`. An item whose answer is "this applies and it's a problem" changes
   the design before any code is written; say what changed. No item is skipped without a line.

## Reviewing against the lists

For a diff, name the kinds of change it makes, read the same lists, and check the code against each
item. A miss is a finding about the code, with file and line, at the severity its consequence
deserves. A design that works today but answers an item badly (history that will bloat, a save that
will start to conflict under load) is still a finding.

## When a new consideration turns up

When User corrects a design choice ("that should be its own table"), finish the task in hand, then
say in one line what the consideration was and which list it belongs in, and ask once whether to add
it. A shared one is written to `~/.claude/skill-notes.md` for `/skill-fix`; one that only makes sense
in this repo is proposed as an edit to the repo's own list on the current branch.
