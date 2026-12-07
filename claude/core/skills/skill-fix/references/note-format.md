# skill-notes.md format

Canonical definition of the table `skill-dream` writes and `/skill-fix` reads. Keep this file
in sync with the row-format block in the `skill-dream` routine's `SKILL.md`
(`~/.claude/scheduled-tasks/skill-dream/SKILL.md`) if either changes.

## Active notes: `~/.claude/skill-notes.md`

```markdown
| Date | Skill | Session | What happened | Suggested rule |
| --- | --- | --- | --- | --- |
| 2026-09-08 | review-branch | claude:a1b2c3d4-... | Skipped the verification step under time pressure and reported done anyway. | State the verification step is never optional, even under a stated deadline. |
```

Column rules:

- **Date**, the date the session happened, `YYYY-MM-DD`. Not the date the note was written.
- **Skill**, the skill's id as it would be typed or invoked (`review-branch`,
  `global:git-usage`, `plugin:skill` form where the skill is plugin-scoped). `unknown` means
  `skill-dream` couldn't attribute the session to one skill, read the linked session before
  treating it as an actionable note.
- **Session**, `<harness>:<sessionId>`, harness is `claude` or `codex`. This is the pointer
  back to ground truth; always resolvable to a transcript file.
- **What happened**, the observed fact, ≤ 120 chars. What went wrong, not what should change.
- **Suggested rule**, `skill-dream`'s proposal for the fix, ≤ 120 chars, phrased as a rule
  Not a story, no session details (the Session column already carries that).

## Archive: `~/.claude/skill-notes.archive.md`

Same table shape, plus one column: `Resolved`, the date `/skill-fix` applied or dismissed the
row. `/skill-fix` is the only writer of this file, moves rows here out of `skill-notes.md`
once handled, verbatim except for the appended date.

```markdown
| Date | Skill | Session | What happened | Suggested rule | Resolved |
| --- | --- | --- | --- | --- | --- |
| 2026-09-08 | review-branch | claude:a1b2c3d4-... | Skipped the verification step under time pressure and reported done anyway. | State the verification step is never optional, even under a stated deadline. | 2026-09-12 |
```

## Locating a session from its pointer

- `claude:<sessionId>`, glob `$CLAUDE_CONFIG_DIR/projects/*/<sessionId>.jsonl` (default
  `$CLAUDE_CONFIG_DIR` is `~/.claude`); the project-directory segment isn't recoverable from
  the pointer alone, so the glob is the only way in.
- `codex:<sessionId>`, search `$CODEX_HOME/sessions/**/` and
  `$CODEX_HOME/archived_sessions/` for a filename ending `<sessionId>.jsonl` (default
  `$CODEX_HOME` is `~/.codex`).

A pointer that resolves to nothing (the transcript was pruned) is not a reason to skip the
row, the `What happened` and `Suggested rule` columns are usually enough on their own.
