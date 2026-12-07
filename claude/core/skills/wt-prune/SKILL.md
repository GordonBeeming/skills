---
name: wt-prune
description: >
  Remove stale agent worktrees (`.claude`, `.codex` and `.agy` worktrees under every repo in
  `~/Developer`, or one repo) when they are clean and their branch is merged or old; never one a
  live session is in, never one with uncommitted work. User-invoked only: `/wt-prune [--apply]
  [--dir <repo>]`. The weekly `wt-prune` routine runs the same script on its own.
disable-model-invocation: true
user-invocable: true
gates: []
---

# /wt-prune

Runs `scripts/wt-prune.sh` and reports. The rules live in the script, nowhere else: a worktree is
removed only when no live `claude`, `codex`, `node` or `agy` process has it as its working
directory, its tree is clean, and its branch is merged into `origin/<default>` or its last commit
is older than the repo profile's `wt.pruneDays` (default 7). A dirty worktree is listed, never
removed. The merged branch goes with its worktree, and finished `gb/*` branches with no worktree
are deleted too.

## Step 0: the menu

One `AskUserQuestion` for what the flags did not set:

1. **Scope**: `every repo under ~/Developer` (`--all`, the default) or `this repo` (`--dir <path>`,
   the current checkout).
2. **Mode**: `dry run` (show what would go) or `apply`. Flags: `--dry-run`, `--apply`.

## Step 1: run

```bash
bash "${CLAUDE_PLUGIN_ROOT}/scripts/wt-prune.sh" --all --dry-run
bash "${CLAUDE_PLUGIN_ROOT}/scripts/wt-prune.sh" --all --apply
```

One plain command, no variables (the worktree check refuses them). The script fetches each repo's
default branch headlessly first; a `git tried to prompt` line means that repo was skipped, and the
report says so.

## Step 2: report

Under 15 lines, from the script output only: the `summary:` line, removed worktrees grouped by
repo as `repo: N`, every `dirty` line as `repo/kind/name (branch, N changed, Nd)` oldest first,
and any `skipping` or `failed` line verbatim. After a dry run, offer `apply` in one line.
