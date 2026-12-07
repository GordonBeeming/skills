---
name: wayfind-land
description: >
  Land the outcome of a mapping session on the default branch as a frozen pull request: the ADRs,
  glossary entries and other files a wayfind worktree holds outside `docs/wayfind/`, copied to their
  own branch exactly as written, then draft PR, bot rounds, publish and optional merge. Review rounds
  fix only mechanical problems; nothing that touches meaning changes without User. Explicit slash
  only: `/wayfind-land [--merge] [--no-merge] [--draft-only] [--files <paths>] [--cap <time>]`, run
  inside a wayfind worktree. Not for code (use /pr or /work), and not for merging the research
  itself, which stays on its wayfind branch.
gates: []
---

# /wayfind-land

A wayfind worktree (`wayfind-<key>` on `gb/docs/wayfind-<key>`) keeps its research under
`docs/wayfind/<key>/`, and that never merges. What it decided does: ADRs, glossary entries. This
skill takes those to the default branch through a PR whose content is **frozen**, because the PBIs
written from the same map already depend on the wording.

It adds the menu, the start state and one up-front edit. Everything from the commit onwards is
`${CLAUDE_PLUGIN_ROOT}/skills/work/references/pr-cycle.md`, with its "Frozen content" section in
force. Git never prompts: apply the `git-usage` skill's "Never prompt" section before the first
commit or push.

## Step 0: the menu

One `AskUserQuestion` call, skipped when a flag is on the command:

1. "How far?" single-select: `draft only`, `publish` (bot rounds, then mark ready), `merge`. Flags:
   `--draft-only`, `--no-merge` (= publish), `--merge`.
2. When the PR will link an issue (any level past `draft only`): the closing-comment question from
   `/pr` step 0, same flag (`--closing auto|review|skip`), same profile key.

Unattended with no flag: stop with one line, `/wayfind-land: pass --draft-only, --no-merge, or --merge`.

## Step 1: start state

Input: the wayfind worktree. Output: the land worktree, `<run dir>/run.json`, `<run dir>/files.txt`.

- The session's checkout must be a `wayfind-*` worktree (`basename "$(git rev-parse --show-toplevel)"`).
  Anywhere else: stop, `/wayfind-land: run this in the PBI's wayfind worktree (clw <pbi>)`.
- `<key>` is the folder name after `wayfind-`. The map issue is the one the worktree's research names;
  ask User in the step 0 batch when it isn't obvious.
- The wayfind worktree must have nothing uncommitted and nothing unpushed. If it does, commit and push
  it first (its own branch, as the wayfind rule says), so the research record is safe before anything
  is copied out of it.
- Files to land: `git diff --name-status origin/<default>...HEAD -- . ':!docs/wayfind'`, or the
  `--files` paths. None: stop, `/wayfind-land: nothing outside docs/wayfind/ to land`. Print the list
  with line counts before going on; a deleted file in the list is landed as a deletion.
- Land branch `gb/docs/<key>-<slug>` (slug from what is landing, e.g. `14491-sandbox-adrs-and-glossary`),
  in its own worktree off the default branch:
  `bash ${CLAUDE_PLUGIN_ROOT}/scripts/sprig-worktree.sh create --repo <repo> --name <key>-<slug> --branch gb/docs/<key>-<slug> --base origin/<default>`.
  The session-scope guard asks User once for this worktree and for the writes in it. That prompt
  is expected; say so in one line before the first one.
- Copy the files exactly as they are on the wayfind branch, no edits:
  `git -C <land worktree> checkout <wayfind sha> -- <paths>` (`git rm` for a deletion).
- Run dir `${AI_RUNS_DIR:-$HOME/Developer/ai-runs}/<yyyymmdd>-wayfind-land-<key>/`. `run.json` has the
  `/pr` steps plus `mode.frozen: true`, `wayfind: {key, branch, sha, mapIssue}`, `worktree` set to
  the land worktree, and `caps.wallClock` (`none`, or the `--cap` value).

## Step 2: links into the research

Input: the land worktree. Output: `<run dir>/links.md`.

A link from a landed file into `docs/wayfind/` is dead on the default branch. Rewrite each one to
the same path on the wayfind branch:
`https://github.com/<owner>/<repo>/blob/gb/docs/wayfind-<key>/docs/wayfind/<rest of the path>`.
This is the only edit this skill makes on its own. Record every rewrite (file, old target, new
target) in `links.md`; the PR body lists them.

## Steps 3 to 8

Follow `references/pr-cycle.md` sections 2 (commit), 3 (create), 4 and 5 (bots), 6 (publish), 7
(merge) and the closing comment, in the land worktree, stopping at the level chosen in step 0.
`run.json.mode.frozen` is true, so section 5's "Frozen content" rules decide what a review round
may change. The PR body says, as User, that this is the agreed outcome of the mapping session,
links the map issue, and lists the rewritten links.

A wording change User approves during a round is made on the land branch and then copied back to
the wayfind branch (commit and push there), so the two never drift.

## Step 9: report

Set `endedAt` and the top-level `status` in `run.json` first. Three summary lines, one line per
step (`done`, `skipped (reason)`, `failed (reason)`), the PR URL, then any finding still waiting on
User, one line each. Nothing else.

## Caps

The `/pr` caps: one request per bot, three bot rounds, no time cap unless `--cap` was given.
