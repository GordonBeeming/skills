---
name: skill-fix
description: >
  Apply the lessons `skill-dream` logged overnight to the skills they're about: read
  `~/.claude/skill-notes.md`, propose a diff per skill, apply on approval, bump the plugin
  version, and archive the handled rows. Explicit slash only: runs when User types
  `$skill-fix [skill[,skill...]] [--apply-all|--one-at-a-time] [--cap <time>]`. This is the only place a
  skill edit happens outside a human writing one by hand. No other skill may edit a skill
  mid-task.
---

# $skill-fix

Every proposed edit is checked against `references/skill-standards.md` and the skill-authoring guide at
`/Users/user/Developer/github/user/skills/model-guides/opus/5/skill-authoring-guide.md`
before it is shown.

Fixed path: menu, read notes, group, propose per skill, apply on approval, archive, report.
One skill's diff is never bundled into another's, even in apply-all mode, each skill gets
its own review and its own commit-sized diff.

`skill-dream` is a single nightly routine that watches both harnesses and writes one shared
note file, so this skill runs the same whether User types `$skill-fix` in Codex or
`/skill-fix` in Claude, same file, same rows, same rules. A note can point at a skill that
only exists on the other harness (`claude/core`'s spine, say); read and edit that skill's
actual file wherever it lives, this skill isn't limited to `codex/plugins/`.

## Caps

| Cap | Value | On hit |
|---|---|---|
| Skills fixed per run | 10 | stop, report the rest as `skipped (cap)`, still pending in `skill-notes.md` |
| Wall clock | none, unless User passes `--cap <time>` | stop, mark remaining steps `skipped (cap)`, write the report |
| Concurrent research subagents | 3 | only spawn one past a single skill's own investigation when 3+ skills need session reads in parallel; never delegate the edit itself, you write every diff |

## Step 0: the menu

One `request_user_input` call (Plan mode when available, directly otherwise), before any file
read, carrying:

1. **Which skills?** Multi-select, built from the distinct `Skill` values currently in
   `~/.claude/skill-notes.md` (read the file just far enough to list them, this doesn't
   count as step 1), plus an "all of them" option.
2. **Apply all at once, or one at a time?** All-at-once still shows every diff before applying
   any of them; one-at-a-time stops for approval after each skill's diff.

Skip the question for whatever's already on the command line: a comma-separated skill list
satisfies (1), `--apply-all` or `--one-at-a-time` satisfies (2). An unattended caller with
neither answered and nobody to ask fails here with a one-line reason, never guess a default.

Write `<scratchpad>/run.json` now with the chosen skills and mode (shape: `skill: "skill-fix"`,
one `steps[]` entry per skill plus `read-notes` and `archive`). Every step below updates its
own entry as it runs; the done report in step 6 is generated from it.

## 1. Read notes

Read `~/.claude/skill-notes.md`. Missing or header-only (no data rows) is a normal outcome:
report "nothing to fix" and stop, don't invent work.

## 2. Group

Group rows by `Skill`, restricted to what was picked at step 0. Row format and column meaning
are in `references/note-format.md`, read it now if you haven't already this session.

## 3. Propose a diff, per skill

For each skill group, in the order picked:

1. Open the skill's current files (`SKILL.md` and any `references/*.md` it points to), wherever
   that skill actually lives on disk, `claude/core`, `codex/plugins/core`, or elsewhere.
2. For any row whose "What happened" doesn't fully explain itself, open the linked session
   (`references/note-format.md` has the lookup recipe for both harnesses) and read enough
   surrounding context to be sure what actually happened.
3. Draft the edit against the rules in
   `/Users/user/Developer/github/user/skills/model-guides/opus/5/skill-authoring-guide.md`,
   smallest change that fixes the lesson, no incident citations, no dates, no session ids
   inside the skill text itself (those stay in `skill-notes.md`/the archive, never in the
   skill). Never introduce language that tells the skill to edit, fix, or evolve itself while
   it runs, that loop lives in `skill-dream` and `$skill-fix` now, not inside the skill.
4. If the fix changes what the skill covers enough that its one-line entries in the set's
   `README.md` or the plugin's `description` no longer match, include that in the same diff
   (per this repo's `AGENTS.md`, docs move with the skill).

Show the diff. This is the only approval gate in this skill; nothing in this skill applies an
edit without it.

## 4. Apply

On approval: write the file(s), bump `version` in that skill's plugin's manifest
(`.claude-plugin/plugin.json` for a `claude/` skill, `.codex-plugin/plugin.json` for a
`codex/plugins/` skill, patch bump unless the fix is bigger than a patch, your call, say
which and why in one line), and move every row you just handled from `skill-notes.md` to
`skill-notes.archive.md` with today's date in the `Resolved` column (`references/note-format.md`
has both table shapes). Leave unhandled rows for other skills exactly where they are.

If the plugin set is currently installed, note that `claude plugin update <set>@gordon-skills`
(for a `claude/` skill) or `codex plugin add <set>@gordon-codex-skills` again (for a
`codex/plugins/` skill) refreshes the cache, mention it in the report rather than running it,
since a stale cache until the next natural update is harmless and it's User's call when to
refresh.

One-at-a-time mode repeats steps 3 to 4 per skill before moving to the next. All-at-once mode
runs step 3 for every picked skill first, gets one combined approval, then applies all of
them in step 4.

## 5. Archive

Confirm every row you applied landed in `skill-notes.archive.md` and is gone from
`skill-notes.md`. A row you investigated but decided needs no change also moves to the
archive (with a one-line reason in place of a diff reference), a note that was read and
judged is handled, not still pending.

## 6. Report

Fixed shape, generated from `run.json`'s `steps[]`: one line per skill, done (with the
version it landed at), skipped (reason: cap, not selected, or judged no-change-needed), or
failed (reason). Close with a one-line total: skills fixed / skipped / failed.

## References

- `references/note-format.md`, the `skill-notes.md` / `skill-notes.archive.md` table shapes
  and the session-lookup recipe for both harnesses.
