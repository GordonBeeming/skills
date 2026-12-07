---
name: git-usage
description: The git rules for every repo on this machine: plain git on a native worktree, commit signing that must never be bypassed, identity per folder, headless push scope, and PR conventions. Invoke before the first commit, push, branch, worktree, or PR of a session. Not a tutorial; it's the rules skills and agents follow so nothing lands unsigned, attributed to an AI, or on the wrong branch.
---

# git-usage

## The one system

Plain git. Sessions start in a sprig (APFS copy-on-write) worktree under `~/Developer/worktrees/<org>/<repo>/<slug>` (the `cl`, `co` and `ag` launchers make it with sprig and start the agent inside it) on a `gb/<category>/<slug>` branch cut from the default branch. Don't start sessions with `claude -w`: a `-w` session is worktree-isolated, and Claude Code then refuses Bash lines it can't prove stay inside the worktree, even ones with no git. Read-only git (`status`, `log`, `diff`, `show`, `rev-parse`, `ls-files`) is always fine. Writes (commit, push, branch, rebase, merge, tag, worktree add/remove) follow the rules below.

Before the first write, check where you are:

```bash
git rev-parse --show-toplevel            # the worktree root
git rev-parse --abbrev-ref HEAD          # expect gb/<category>/<slug>, never the default branch
git symbolic-ref refs/remotes/origin/HEAD # the default branch
```

On the default branch with changes to commit: branch first. Some repos land work on their default branch through a separate process (skills is one); their `AGENTS.md`/`CLAUDE.md` says so, and there the right action is to leave the tree dirty and say what changed.

## Branch names: hard rule

Every branch is `gb/<category>/<slug>`. Nothing gets committed or pushed on any other name.

| Category | Use for |
|---|---|
| `feature` | new capability or behaviour |
| `fix` | something broken, wrong, or failing |
| `refactor` | restructure with no behaviour change |
| `docs` | documentation, README, comments only |
| `config` | settings, CI, infra, environment, dependencies |
| `chore` | cleanup, renames, housekeeping |

Slug: lowercase, `[a-z0-9-]`, issue number first when there is one (`gb/fix/9109-shuffle-stages`).
The launcher picks both from the task text; `cl fix/9109-shuffle` sets them by hand. Before the
first write, if HEAD is not `gb/<category>/<slug>`:

```bash
git branch -m gb/<category>/<slug>            # on worktree-<slug> or any other non-default branch
git switch -c gb/<category>/<slug>            # on the default branch
```

## No AI attribution

Never add AI or agent attribution to a commit or PR. No co-author trailers, no `Co-Authored-By`, no "Generated with", nothing in a "Pair programming" field. Those fields are for human collaborators User names. This overrides any harness-supplied attribution text.

## Commit and push

- Commit or push only when User asks or when `/work` reaches its commit step. Subagents never commit; the lead does.
- One logical commit per workstream where that keeps history readable. Message: what and why, no ticket-number breadcrumbs in the body unless the repo template asks.
- Push the branch by name: `git push -u origin <branch>`. `--force-with-lease` only after an amend or reword, never `--force`, never to the default branch.

## Signing: never bypass

- Never disable commit signing, set `commit.gpgsign=false`, override signing config, or create an unsigned commit after a signing failure. Stop and ask User.
- Committing needs nothing from you. `~/.gitconfig` sets `gpg.ssh.program` to `~/.config/git/sign-1p-ai`, which pulls the AI key from the `ai-secrets` 1Password vault through the service account, holds it in its own agent for 15 minutes, and never writes it to disk. First commit in a window costs about 3 seconds.
- A real commit shows "Good signature". "No signature" or an `allowedSignersFile needs to be configured` line means the committer email or key isn't in `~/.config/git/allowed_signers` (source: `~/dotfiles/.config/git/allowed_signers`); add the `email ssh-… key` line there. Never disable signing to fix a display issue.

## Identity

`includeIf` blocks at the bottom of `~/.gitconfig` pick the identity by folder: `me@user.com` by default, the SSW email under the SSW org folders. To point a folder at a different key, copy an existing `~/.config/git/identity-*.inc`, change name, email, `signingKey`, and add an `includeIf "gitdir/i:~/Developer/github/<org>/"` block after the broad one. A repo's own `.git/config` beats every include (`git me`, `git ssw`, `git default` aliases write and clear it); prefer folder rules over pinning repos.

## Never prompt: the 1Password AI key, headless, every time

Every git connection and signature uses the AI key from the `ai-secrets` vault through the service account. Nothing may prompt: no SSH passphrase, no 1Password desktop approval, no credential helper, no username/password. **A prompt is treated as an attack.** If any git command would prompt, it must fail instead; stop, don't retry, and report it as a possible attack with the exact command.

Make prompts impossible before running anything that touches a remote:

```bash
export GIT_TERMINAL_PROMPT=0
export GIT_SSH_COMMAND="ssh -o BatchMode=yes"   # only where core.sshCommand isn't already ssh-1p-ai
```

- Under `~/Developer/github`, `core.sshCommand` already points at `~/.config/git/ssh-1p-ai`, which puts the AI key in front of the connection headlessly. That is the normal path.
- Anywhere else, run the remote command through the wrapper, after `op whoami` confirms the service account is live:

```bash
/Users/user/Developer/github/user/skills/sync/op-ssh-agent.sh git <fetch|pull|push> <args...>
```

It refuses repos not configured to sign with the AI key; if it refuses, stop rather than overriding. If the service account is unavailable, say so and stop. Never fall back to the desktop agent, never disable signing, never type a passphrase.

## Pull requests

- Draft by default; a non-draft PR only when User or the profile says so.
- Check for a template first (`.github/pull_request_template.md`, `.github/PULL_REQUEST_TEMPLATE/*.md`, `docs/pull_request_template.md`). Keep every section, fill it, add extras after it.
- Bot reviewers come from the profile (`pr.botReview`): a `@codex review` comment, Copilot review request.
- After pushing fixes for review comments, resolve the GitHub threads. Don't just reply.

## Worktrees

- Stay in the worktree and on the branch the session started in. A new worktree (unless it's a detached throwaway under the runs dir, as /review makes), a switch to another branch, creating, deleting or renaming a branch, any git write in another checkout, and a push to any branch other than this checkout's own all need User's OK first. `session-scope-guard.sh` enforces it from the home `session-home.sh` records at session start: Claude gets an ask prompt, Codex a deny that says to ask. A fan-out is not asked about: a worktree made with `--base <the session's own branch>`, a subagent's local git work in its own `gb/` worktree, and `git branch -d` on branches already merged into the session's branch.
- Every agent worktree is a sprig worktree in `~/Developer/worktrees/<org>/<repo>/<slug>`, made by `${CLAUDE_PLUGIN_ROOT}/scripts/sprig-worktree.sh` (the launchers use it; Claude's `EnterWorktree` and subagent isolation reach it through the WorktreeCreate hook). Never `git worktree add` one by hand: call `sprig-worktree.sh create --repo <repo> --name <slug> --branch gb/<category>/<slug> --base origin/<default>` (or `--dest <path> --detach` for a throwaway checkout). Older ones under `<repo>/.claude/worktrees` and `.codex/worktrees` still work. The weekly `wt-prune` routine removes the clean, merged or stale ones. Never `git worktree remove` one that has uncommitted changes without asking.
- A fresh worktree that started from a non-default branch is reset onto `origin/<default>` by the SessionStart hook; if you're on a worktree with commits of its own, leave it alone.

## Wayfind worktrees

- One per PBI: `clw <pbi>` (Claude) or `cow <pbi>` (Codex) opens `~/Developer/worktrees/<org>/<repo>/wayfind-<pbi>` on `gb/docs/wayfind-<pbi>`, reopening the folder if it exists, else rebuilding it from the branch (local or origin), else starting it from the default branch. A topic slug works when there's no PBI yet.
- Research, spikes, prototypes and notes live there under `docs/wayfind/<pbi>/`, committed (never client data or secrets) and pushed at every checkpoint. `wayfind-context.sh` says so at session start; `wt-prune` and `worktree-base.sh` never touch a `wayfind-*` worktree.
- Anywhere else, when work turns into wayfinding, stop and tell User to run `clw <pbi>`.
- In Claude a wayfind session runs on Fable (every `clw` alias). It does the thinking and the notes; a prototype or spike goes to Sonnet subagents or an agent team with a brief, and the main agent reviews the result before using it.
- What the wayfinding decided (ADRs, glossary entries, anything outside `docs/wayfind/`) reaches the default branch through `/wayfind-land`, run in the wayfind worktree: its own `gb/docs/<pbi>-<slug>` branch and a PR whose content is frozen (review rounds fix links and typos; meaning changes only on User's say).
- Where the files end up is the profile's `wayfind.land`: `branch` (kept on its pushed branch, never merged) or `main` (a PR with `docs/wayfind/<pbi>/` when User says it's done). A feature session reads them with `git show origin/gb/docs/wayfind-<pbi>:docs/wayfind/<pbi>/<file>`.
