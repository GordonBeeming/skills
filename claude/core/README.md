# core

Gordon's always-on workflow set: /work (plan, build, verify, PR with an autonomy dial), /review (PR and branch review with a depth dial), /skill-fix, the azure context skill, envlock, cross-agent runners for Codex and Antigravity, and the hooks that enforce them.

## Install

### Claude Code

```bash
claude plugin install core@gordon-skills
```

### Codex

```bash
codex plugin add core@gordon-codex-skills
```

## Skills

- **azure** — Set the right Azure subscription and tenant for the current repo before any az or Azure MCP call, and run App Insights / Log Analytics queries the way that actually returns rows. Use when the task mentions Azure, az, a subscription, App Insights, Log Analytics, Kusto/KQL, container apps, or "the logs" for a client app. Reads the org's profile for the subscription map; asks when the profile has none.
- **cross-agent** — Route /work and /review reviewer rows to Codex, Antigravity or Grok (other models review, Claude builds), and how to call codex-run.sh / agy-run.sh / grok-run.sh and read their report files. Use whenever /work or /review composes a team that includes a codex, agy or grok reviewer, or a task explicitly asks to run something in Codex, Antigravity or Grok. Not a standalone user-facing workflow; the runner scripts are the mechanics, this skill is the routing and report-shape reference.
- **design-considerations** — Lists of questions to answer before a design is settled, one list per kind of change: data model (column, table, index, migration), API or contract, background work (job, queue, timer, sync), caching and derived state, auth and tenancy, UI, and integrations with outside systems. Use when writing or judging a plan, spec, map ticket or ADR that proposes one of those changes, and when reviewing a diff that makes one. Each repo can add its own list. Not a design method and not a replacement for the repo's own conventions.
- **envlock** — Environment lock for shared dev resources (ports, database, containers) that a worktree can't isolate on its own. Use before starting a dev server, Aspire host, or anything the profile's env.launch patterns match, and when a launch is denied with "run: envlock acquire".
- **git-usage** — The git rules for every repo on this machine: plain git on a native worktree, commit signing that must never be bypassed, identity per folder, headless push scope, and PR conventions. Invoke before the first commit, push, branch, worktree, or PR of a session. Not a tutorial; it's the rules skills and agents follow so nothing lands unsigned, attributed to an AI, or on the wrong branch.
- **pr** — Take the current worktree's changes to a pull request and, if asked, through to merge: commit, draft PR with the repo template, bot review rounds, publish, optional auto-merge. Explicit slash only: `/pr [--merge] [--no-merge] [--draft-only] [--cap <time>]`. Use when the code is already built in this session (or by hand) and only the PR tail of `/work` is needed. Not for building the change (use /work), not for reviewing someone else's PR (use /review).
- **review** — Review code at a chosen depth, report the findings first, and post back only what User then chooses. Explicit slash only: runs when User types `/review [target] [--depth auto|quick|standard|deep|ultra] [--post levels] [--event ...] [--cap time]`. Target is a PR URL or number, a branch name, nothing (the current branch against the default branch), `backlog`, or `dependabot`. Not for fixing review comments on my own PR (use /work), not for judging a screen or its UX (use review-ux), never merges anything, and never triggered by a bare URL or a pasted PR link.
- **skill-fix** — Apply the lessons `skill-dream` logged overnight to the skills they're about: read `~/.claude/skill-notes.md`, propose a diff per skill, apply on approval, bump the plugin version, and archive the handled rows. Explicit slash only: runs when User types `/skill-fix [skill[,skill...]] [--apply-all|--one-at-a-time] [--cap <time>]`. This is the only place a skill edit happens outside a human writing one by hand. No other skill may edit a skill mid-task.
- **wayfind-land** — Land the outcome of a mapping session on the default branch as a frozen pull request: the ADRs, glossary entries and other files a wayfind worktree holds outside `docs/wayfind/`, copied to their own branch exactly as written, then draft PR, bot rounds, publish and optional merge. Review rounds fix only mechanical problems; nothing that touches meaning changes without User. Explicit slash only: `/wayfind-land [--merge] [--no-merge] [--draft-only] [--files <paths>] [--cap <time>]`, run inside a wayfind worktree. Not for code (use /pr or /work), and not for merging the research itself, which…
- **work** — Plan, build, verify, and open a PR for a piece of work, with an autonomy dial that says which checkpoints wait for User. Explicit slash only: runs when User types `/work <source> [--mode ...] [--workers ...] [--reviewers ...]`. Source is an issue URL, a PR URL for my own branch, a spec file, or plain words. Not for reviewing someone else's PR (use /review), not for read-only research or an explainer (plain plan mode), and never triggered by a bare URL.
- **wt-prune** — Remove stale agent worktrees (`.claude`, `.codex` and `.agy` worktrees under every repo in `~/Developer`, or one repo) when they are clean and their branch is merged or old; never one a live session is in, never one with uncommitted work. User-invoked only: `/wt-prune [--apply] [--dir <repo>]`. The weekly `wt-prune` routine runs the same script on its own.
