---
name: work
description: >
  Plan, build, verify, and open a PR for a piece of work, with an autonomy dial that says which
  checkpoints wait for User. Explicit slash only: runs when User types `$work <source> [--mode ...]
  [--workers ...] [--reviewers ...]`. Source is an issue URL, a PR URL for my own branch, a spec file, or plain words.
  Not for reviewing someone else's PR (use $review), not for read-only research or an explainer
  (plain plan mode), and never triggered by a bare URL.
---

# $work

Active gates come from step 0's menu (or `--mode`), never from this frontmatter: `plan`, `review`,
`test`, `pr`, any subset, or none (`auto`).

One fixed path: menu, profile, source, research, team, plan, build, verify, test, PR, report. The lead
(this session) writes specs, reviews every diff, runs the verification itself, and owns git. Teammates
build. Teammates never commit.

Each step names its input and output. Nothing between steps is optional prose. The only things that
stop and ask are the gates chosen at step 0, plus the issue question in step 2 when the profile
demands an issue.

## Caps

| Cap | Value | On hit |
|---|---|---|
| Teammates per wave | 5 | split into another wave |
| Fix rounds per workstream | 2 | mark the workstream `failed`, carry on with the rest |
| Asking a bot for a review | 1 per PR, ever | read and work every review it posts anyway; this limits the ask, never the work |
| Wait for one bot round | 30 min | treat the round as done; what came in is worked, the rest is the next round |
| Any single wait | 5 min | the `run-guard` hook denies `sleep` over 300 s; check now or record the step as blocked |
| Quiet | 45 min without a `run.json` update | the hook denies the next build command until the step status is written |
| Wall clock, build phase | chosen at step 0 (`2h`, `4h`, `8h`, or none), none when unattended and no `--cap` | the hook allows only git, gh, and read-only commands: commit, push, open the PR, mark remaining steps `skipped (cap)`, write the report. The clock stops once step 9 has a `startedAt`, and never counts time a gate spends waiting for User |

The last three are enforced by `scripts/run-guard.sh` (a PreToolUse hook), not by memory. The run
is found from cwd and `run.json.worktree`, so `run.json` must be real: `startedAt` is the actual UTC
time the run began (`date -u +%FT%TZ`), never a placeholder, and `endedAt` is set when the report is
written. `caps.wallClock` in `run.json` holds the answer (`"4h"`, `"90m"`, `"none"`). Waiting on User is
never build time: the moment a gate opens, write `caps.pausedAt` (epoch seconds) in `run.json`; the
moment he answers, clear it and add the wait to `caps.pausedSeconds`. The hook subtracts both, and
its stall rule is off while `pausedAt` is set. Editing `startedAt` to buy time is a defect; pause
and resume are the mechanism. Step 9 writes its `startedAt` the moment it begins, because that
is what stops the clock.

Delegate only for large, independent, parallel tracks. Work the lead can finish in a handful of tool
calls is not a workstream. If one teammate can own the whole track, use one.

## Flags

- `--mode auto` or `--mode <gate>[,<gate>]` where gate is `plan`, `review`, `test`, `pr`.
- `--workers codex`. Codex builds; nothing else does.
- `--reviewers <kind>[,<kind>]` where kind is `claude`, `agy`, `grok`, or `none`. Cross-agent reviewers.
- `--closing auto|review|skip`. What happens to the closing comment on linked issues after the merge.
- `--evidence none|na|screenshots|video`. Screenshots or video means before and after captures of every affected screen or flow go into the PR. `na` keeps the PR's evidence heading with `N/A - <reason>`; `none` leaves it out. `--evidence-reason "<text>"` answers the reason question for `na`.
- `--cap 2h|4h|8h|none`. The build-phase wall clock. `none` is no cap.
- Everything else on the command line is the source.

## Step 0: the menu

Input: the command line. Output: `mode`, `workers`, and `mode.chosenBy` for run.json.

Before any other tool call, ask the menu in `request_user_input` (Plan mode when available, directly
otherwise), as few calls as its question limit allows, nothing else in between. Drop a question when
its flag is already on the command.

1. "Which gates wait for you?" multi-select, exactly four options: `plan`, `review`, `test`, `pr`.
   Nothing ticked = `auto`.
2. Workers are always `Codex teammates` (in-process, `spawn_agent`, named, `send_message`, shared
   tree); not asked. Other models never build here; they review (question 6).

3. "Evidence?" single-select: `none`, `N/A (say why in the PR)`, `before + after screenshots`,
   `before + after demo video` (the change touches something a user sees). Skipped by `--evidence`. Pick
   `N/A` when nothing a user sees changes but the repo's PR template or its review bots expect an
   evidence section; `none` when the PR shouldn't carry one at all. Pick
   screenshots for a static change, video when the behaviour is the point (a flow, an animation, a
   state change); the answer sets `mode.evidence` and is what makes step 3 capture the "before" state.
   A screen the change creates has no before; step 3 records that per screen, it is never a question.
   On `N/A`, the very next `AskUserQuestion` (unless `--evidence-reason`): "Why no evidence?" with
   two to four reasons written for this change, the best fit first and marked `(Recommended)`
   (e.g. `Backend only: no screen changes`, `Config / CI only`, `Docs only`, `Covered by tests: no
   visible behaviour`); User types his own through Other. The reason is stored as
   `mode.evidenceReason` in run.json, used verbatim with `N/A - ` prepended.

4. UI work (a new screen, page, view, component, layout, or a redesign): User designs those on a
   `/design` canvas that only User can run (it refuses model invocation even in Claude), so no
   agent draws it and no agent hand-builds a substitute. Say so in one line and ask whether to hand
   the design workstream to Claude (`claude-run.sh`) or to go straight to code. A pure bug fix, an
   API, a script, or anything with no visible surface: not asked.
5. "Build-phase time cap?" single-select: `2h` (a focused change), `4h` (most work), `8h` (a big
   multi-workstream build), `unlimited` (no cap; the stall rule still applies). The recommendation
   is the first option, chosen from the source in one line: how many workstreams it looks like and
   whether anything is unknown. Skipped by `--cap 2h|4h|8h|none`. The answer is written to
   `run.json.caps.wallClock` (`unlimited` writes `"none"`), and it covers build time only: the
   clock stops at step 9 and never runs while a gate waits for User.

6. "Cross-agent reviewers?" multi-select, exactly three options: `Claude` (claude-run), `Antigravity`
   (agy-run), `Grok` (grok-run). Skipped by `--reviewers`. Nothing ticked = none. Each ticked one
   becomes a review row in step 4. The answer goes to `run.json.workers.reviewers`.

No user to answer (a routine, `codex exec`, or a teammate session) and a flag missing: stop with one
line, `$work: pass --mode and --reviewers when nobody can answer the menu`. An unattended run whose
`--mode` names any gate stops the same way, because a gate with nobody behind it never opens. Nothing
is researched before this step resolves.

## Step 1: profile and run manifest

Input: cwd. Output: `<run dir>/run.json`, profile JSON in memory.

- Profile: `${PLUGIN_ROOT}/scripts/profile.sh` (add `--dir <repo>` when cwd is not the repo). Exit 2
  means an unknown key in a profile file; stop and print its output. Schema and key meanings:
  `${PLUGIN_ROOT}/skills/work/references/profile-schema.md`. Profiles are shared with Claude: the
  script always resolves them under `~/.claude/profiles/`, regardless of which harness is running it.
- Run dir: `${AI_RUNS_DIR:-$HOME/Developer/ai-runs}/<yyyymmdd>-<slug>/`, slug from the source (issue number
  plus two or three words, or the branch name). Write `run.json` in the shape in
  `references/done-report.md` with every step `pending`, `mode`, `workers.pool`, `profile`, `source`.
- Worktree: `git rev-parse --show-toplevel` and the branch. If this is the main checkout sitting on
  the default branch, no commit can land there, build a fresh worktree yourself per the `git-usage`
  skill: `git fetch origin`, `bash ${PLUGIN_ROOT}/scripts/sprig-worktree.sh create --repo <repo> --name <slug> --branch
  gb/<category>/<slug> --base origin/<default>` (prints the path), then run every later git, `gh`, and
  build command with `-C <that path>`. Never Codex's own `--worktree` / `create_worktree`: they bypass
  sprig, and a hook refuses them.
  Record the path in `run.json.worktree`.

Update `run.json` at every step boundary: `status`, `startedAt`, `endedAt`, `reason`.

## Step 2: source

Input: the source argument. Output: `<run dir>/source.md`.

- Issue or PR URL: `gh issue view <n> --repo <o>/<r> --json title,body,comments,labels,state,assignees`
  or `gh pr view` with comments. Fetch anything it links (`#123`, `fixes #456`, full URLs) as well.
- Claim the issue before any research, so nobody else picks it up while the plan is being written:
  no assignees, `gh issue edit <n> --repo <o>/<r> --add-assignee @me`; already User, nothing;
  assigned to someone else, one `request_user_input` (take it over, or stop) and never a silent
  takeover. Record `claimed: <login>` in `source.md`. Same claim for an issue supplied through the
  `plan.requireIssue` question below.
- Then move it to in progress on its project board(s): `bash "${PLUGIN_ROOT}/scripts/issue-status.sh"
  --repo <o>/<r> --issue <n> --dir <repo>`. `SET`/`OK` lines: done. Exit 3 prints an `ASK <board>
  <title> <options>` line per board whose in-progress option isn't in the profile yet: one
  `request_user_input` per board ("Which status on <title> means in progress?"), its options in board
  order with the one matching progress/doing/active/wip first and marked recommended, then rerun
  with `--remember "<board>=<chosen option>"` (saved to the org profile, asked once per board).
  Exit 4: the gh token lacks the `project` scope; tell User `gh auth refresh -h github.com -s
  project`, record `status: not set (scope)` and carry on. Record the outcome in `source.md`
  (`status: <board>: <from> -> <to>`); the done report repeats it.
- Words: quote the load-bearing phrases verbatim.
- Spec file: read all of it.

`plan.requireIssue` true and no issue in the source: one `request_user_input` with two options: the issue
URL or number, or create one from the source. Create with
`gh issue create --repo <o>/<r> --title "<title>" --body-file <run dir>/issue.md --assignee @me`:
the assignee is on the create command itself, never a second step, so the issue is never open and
unowned. Body is the source (words or spec) written as User, in the repo's issue template if one
exists. Record the URL in `source.md` and `run.json.source`. This is the only question outside the
gates, and only when the profile demands it. Unattended: stop with one line naming the profile key.

## Step 3: research

Input: `source.md`, the repo. Output: `<run dir>/research.md`.

- Broad search for breadth, direct reads for every file the work will touch. A plan built on unread
  code is worse than no plan.
- Read the repo's `AGENTS.md` and any `CLAUDE.md` it carries. Note the conventions and any ADR the
  work brushes up against.
- Test commands: `profile.test.command` when set, else what the repo's CI workflows and package
  scripts run.
- `mode.evidence` is screenshots or video: capture the **before** state now, while the code is still unchanged.
  Acquire the env lock if the app has to run (`envlock.sh acquire <env.lock> --wait 30m`), drive the
  affected screens with the driver in `profile.evidence.driver` (a Chrome session, computer use, or
  headless Playwright) at each size in `profile.evidence.viewports`, save to
  `<run dir>/evidence/before-<screen>.png`; for video, record the flow with the `make-video` skill's
  demo kind at quick effort (`references/demo/quick-mode.md`) (drive the browser live, `screen-record.sh` records the window) and save `<run dir>/evidence/before-<flow>.mp4`; release the lock. A before exists only for a screen
  or flow that is already in the product and reachable with the repo's seeded data. A screen the
  change adds (a new page, component, question type, or state the local data cannot show) has
  none: write `after only: <reason>` for it in `<run dir>/evidence/plan.md` and move on, no question.
  Ask User, with one `request_user_input`, only when the before exists and you cannot reach it (a login
  you cannot do, an environment you cannot start); record his answer. Never skip a reachable
  capture silently. This is the only step-3 question and only in screenshot mode.
- Source is a bug report: split it into observables (symptoms, ids, times, quoted logs) and inferences
  (the stated root cause, "confirmed via" sections, the task list). Verify the observables against
  code and telemetry, treat the inferences as hypotheses, and write the fault in one sentence: what
  stopped working, for whom, since when. If that sentence cannot be written, the plan's Approach is
  "gather these missing facts" and the build steps are skipped with that reason.

## Step 4: compose the team

Input: `research.md`, `workers.pool`, `workers.reviewers`. Output: the Team table and `run.json.workers.composition`.

- Draw only from the pool and the ticked reviewers. A kind not ticked never appears in the table, except a reviewer swapped in when a ticked one runs out of quota (`cross-agent`, "Quota never blocks").
- `codex` rows build, review, or test. `claude`, `agy` and `grok` rows only review: a foreign build
  row exists only when User asked for one in words for this run.
- One row per teammate: id, kind (`codex`, `claude`, `agy`, `grok`), model, role (`build`, `review`, `test`),
  what they own. Every `codex` row runs `gpt-6.2-sol`; there is no Codex model question.
  Antigravity rows use `gemini-4-argon-medium`, Grok rows `grok-4.7` (the latest from `grok models`),
  `claude` rows `sonnet` unless the review needs `opus`. Every foreign row names its model; the
  runners refuse a run without one.
- `claude`, `agy` and `grok` rows name the runner with `--mode review` and state the round cap.
- Exclusive file ownership within a wave. Two rows that need the same file go in different waves.
- Fewer, larger workstreams. Then a line on sequencing: what runs in parallel, what waits, and why.

## Step 5: plan

Input: everything above. Output: `<run dir>/plan.md`, and the `plan` step marked done.

Sections in this order, template in `${PLUGIN_ROOT}/skills/work/references/plan-template.md`: Team,
Gates, Context, Approach, Design considerations, Workstream specs, Testing, Risks, Glossary. The Gates line is one line
naming the active gates so the reader sees what will stop.

Before the Approach is settled, load the `design-considerations` skill, name the kinds of change this
work makes (data model, API, background work, caching, auth, UI, integration), and answer every item
on those lists and on the repo's own list in the plan's Design considerations section. An item that
applies and is a problem changes the Approach; it is never left as a note.

A convention the work would break (naming, architecture, an ADR) is never folded in silently. With the
`plan` gate it is an open question in Risks for User to answer at the gate. Without the gate the plan
conforms to the convention and Risks says so.

- `plan` gate on: enter Codex Plan mode, write the plan, present it, and wait for approval via
  `request_user_input` where available. Approval is the go; no second confirmation. A rejection with
  notes means revise and present again.
- `plan` gate off: write the plan to the run dir, log its path in chat in one line, continue.
- `plan.postToIssue` true and the source is an issue: right after approval or logging,
  `gh issue comment <n> --body-file <run dir>/plan.md`. Record the comment URL in `outputs.plan`.

## Step 6: build by wave

Input: `plan.md`. Output: teammate reports in `<run dir>/reports/<id>.md` or `.json`.

Write `<run dir>/shared-context.md` once and `<run dir>/spec-<id>.md` per workstream, templates in
`${PLUGIN_ROOT}/skills/work/references/teammate-brief.md`. Then, per wave, in one message:

- `codex`: `spawn_agent` with the workstream id as its name, prompt pointing at both files. When
  `spawn_agent`'s schema exposes a model field, set it from the table; when it doesn't, use the
  teammate default and record that limitation on the row rather than inventing an unsupported
  argument. Later feedback goes through `send_message(to: <id>)`, never a second `spawn_agent` call
  with the same name, that creates a fresh, contextless teammate and strands the real one. A row
  whose files overlap another row in the same wave gets its own worktree first (`bash ${PLUGIN_ROOT}/scripts/sprig-worktree.sh create
  --repo <worktree> --dest <run dir>/wt-<id> --branch <branch>`), so `--repo`-equivalent scoping stays exclusive even though
  `spawn_agent` shares this session's tools; the lead merges that worktree's diff back afterwards.
- Review rows (`claude`, `agy`, `grok`) don't run in a build wave; they run in step 7.

Completion is a file, not a message. Every teammate, whatever its kind, ends by writing
`<run dir>/reports/<id>.md` (team and agent rows write it themselves; the runners write the JSON).
A message that says "done" without the file is not done; a file without a message is done. The
lead never waits on a message.

Stall monitor, armed in the same message as the wave, `run_in_background`, and stopped when the
wave's report files are all present. It reports new report files, and it ends itself after 30
minutes so waiting has a hard stop:

```bash
bash "${PLUGIN_ROOT}/scripts/stall-monitor.sh" --run-dir <run dir> --worktree <worktree>
```

Call it with the paths written out, as one plain command; never re-type it as an inline loop.
It runs no git: change is read from file and folder modification times in the worktree (`.git`,
dependencies and build output skipped), so it works in a worktree-isolated session too.

On `REPORT <id>`: read the file and move on for that row. On the second consecutive `STALL`: the
lead checks, right then, with its own commands, never with another wait: `ls <run dir>/reports/`,
then `git -C <worktree> diff --stat -- <the row's files>`. Files changed and a report present means
done and unannounced (accept it). Files changed and no report means the teammate is finishing:
`SendMessage` once for the report, and if it is not on disk by the next check, mark the row
`failed (stalled)` and take the diff as is. Nothing changed means dead: mark `failed (stalled)`,
re-run that spec in the foreground (one-shot `Agent`) or do it yourself. `MONITOR END` with rows
still open is the same decision, made now. A third wait on the same row, in any form, is a defect.

Between waves that share files, the lead reviews (step 7 for those rows) and commits a checkpoint on
the worktree branch so the next wave starts from committed state.

## Step 7: lead verifies

Input: the diff and reports per workstream. Output: `run.json.workers.composition[].status`.

For every workstream, before accepting it:

1. Read the full diff (`git diff` on its owned files). Check it against the spec, the repo
   conventions, and the code-quality rules.
2. Re-run the verification commands from its spec yourself. A teammate's green is necessary, never
   sufficient.
3. Send feedback with the problem, the fix shape, and the files: `send_message` for `codex`,
   nothing to a reviewer row (reviewers never fix). Two rounds, then `failed (2 fix rounds)` and
   move on.

Then integrate: every accepted workstream together, one run of the full test command.

Then each review row, in parallel: write `<run dir>/review-<id>.md` (the whole diff against the
base, the plan, the generalist brief from the review skill's `references/panel.md`), and run
`${PLUGIN_ROOT}/scripts/<claude|agy|grok>-run.sh --mode review --model <m> --repo <worktree>
--prompt <run dir>/review-<id>.md --out <run dir>/reports/<id>.json`. The lead checks every finding
against the code; a real one goes back to the Codex teammate that built it (or the lead fixes it),
and the next round resumes the reviewer with `--resume <id>`, up to the row's round cap. A finding the
lead declines is listed in the done report with the reason.

`review` gate on: present the lead's review in chat, short, one paragraph per workstream with the
verdict and what changed in the fix rounds. An HTML artifact only when the diff is large enough that
chat cannot carry it. Then one `request_user_input`: continue, or stop and report.

## Step 8: test

Input: the integrated worktree. Output: `<run dir>/test.md` with commands and observed output.

- `env.lock` set: `${PLUGIN_ROOT}/scripts/envlock.sh acquire <env.lock> --wait 30m` before any launch
  (see the `envlock` skill; Codex has no hook to enforce this automatically, so this call is the
  enforcement). Exit 4 means another session holds it past the wait; mark the step `failed (lock held
  by <session>)`, no launch.
- Run `profile.test.command` (or the repo's commands from step 3), then the end-to-end checks the plan
  promised: drive the real flow, read the real output. `test.e2e` = `none` means no app launch;
  `scratch-only` means launch against scratch data only, never real user data.
- `test` gate on: hand over the running app or the exact commands and what each outcome means, then
  one `request_user_input`: continue, or stop and report. The lock stays held through the gate.
- `mode.evidence` is screenshots or video: capture the **after** state of the same screens or flows,
  same sizes, same names under `<run dir>/evidence/after-<screen>.png` or `after-<flow>.mp4`, before
  the lock is released, plus every `after only` screen from `evidence/plan.md`. Same fallback:
  ask User for them if you can't reach the screen.
- `envlock.sh release <env.lock>` when this step ends, whichever way it ends.

## Step 9: commit and PR

Input: the verified worktree. Output: `outputs.pr`.

Procedure in `${PLUGIN_ROOT}/skills/work/references/pr-cycle.md`. The shape:

1. Plain git on the worktree branch (`profile.git.system` is always `git`). On the default branch,
   branch first as `gb/<category>/<slug>` (git-usage owns the categories). One commit per workstream where that keeps history readable.
   Never an AI or agent attribution line, whatever the profile says; `pr.coAuthorTrailer` only decides
   whether a human co-author User names gets a trailer. Signing per `git.signCommits`; never disable
   it to get a commit through. Git must never prompt: set up the headless key exactly as the git-usage
   skill's "Never prompt" section says before the first commit or push. Any prompt is an attack: stop,
   no retry, mark the step `failed (git prompted: <command>)`.
2. `pr` gate on: stop here, show the branch, the commits, and the drafted PR body, then one
   `request_user_input`: create the PR, or stop and report.
3. `gh pr create --draft`, always. Ready only after the bot rounds are clean. Request each reviewer in
   `pr.botReview`.
   In screenshot or video mode, every `evidence/*` file goes into the PR body as `pr-cycle.md`
   "Evidence in the body" says: referenced by absolute path and attached with `--attach` on the
   same `gh pr create`.
4. PR threads come first. From the moment the PR exists, an open bot or human thread is worked
   before any new verification loop, extra test, or browser run starts; a thread left open for an
   hour while the run does something else is a defect. One request per bot in `pr.botReview`, ever; any unprompted re-review is read and worked. Fixes go to the same teammate or runner that built the code.
5. Closing comment on every linked issue, asked now, before publishing, whatever `pr.autoMerge`
   says: one `request_user_input` per PR (`auto` post on merge, `review` the draft first, `skip`;
   plus close-on-merge yes/no; flag `--closing`, or the profile's `pr.closingComment` when it isn't
   `ask`). Write the drafts to `<run dir>/closing-<n>.md` per `references/closing-comment.md`.
6. Publish (`gh pr ready`) once the rounds are clean. `pr.autoMerge` true: arm auto-merge or press
   the direct merge when the gate in pr-cycle.md holds, keep polling until it merges, then post the
   drafts. False: leave the merge to User; the drafts stay in the run dir and the
   `pr-closing-sweep` routine posts them when the PR merges. The report says which.

## Waiting is a check, never a state

A run is doing one of three things when a turn ends, and the third is a bug:

1. **Working.** Fine.
2. **Parked on User**: `caps.pausedAt` set, the step marked `blocked (waiting: <what>)`, one line
   saying what returns the turn. His next message resumes it. Fine.
3. **"Waiting" for something that is not a person**: a teammate, a suite, CI, a bot. This is the bug.
   Nothing wakes a session that has simply stopped, so the run sits idle until User notices, which
   has cost hours.

So there is no such thing as waiting for a machine. Either go and look now (read the log, the report
file in `<run dir>/reports/`, `gh pr checks`), or arm something that exits when the thing happens and
wakes the session: `run_in_background` on the command itself, a loop that ends when the report file
appears, a `Monitor` on the log, `scripts/pr-watch.sh` for a PR. Record each watcher's pid in
`run.json.watchers[]` and clear it when it is done. The `run-stop-guard` Stop hook refuses a turn
that ends with a step still running, nobody parked, and no watcher alive.

A teammate that has gone quiet is not a wait either: check its worktree diff and its report file,
and if both say it is finished, take the work over. If neither does, mark the row `failed (stalled)`
and do it yourself. Never say "I'll check on it later" and end the turn.

## A question User does not answer in time

The question tool gives him a minute. A minute passing means he was not at the screen, so it is not
a failure and it never ends the run. The run parks and waits for him to come back:

- Set `caps.pausedAt` in `run.json` and leave `endedAt` empty. The run is open, not over.
- Mark the step `blocked (waiting: <what you asked for>)`. `failed` is for something that went
  wrong; nothing has.
- Say it in one line, plainly: the question timed out, nothing is wrong, the run is holding here.
  Then list what is waiting, and end the turn with: say **ready** and I will ask again.
- Do not print the questions as prose for him to answer by hand, and do not answer them yourself.

When he says ready (or anything else that returns the turn), ask the same batch again with the same
`request_user_input` call, clear `caps.pausedAt`, add the wait to `caps.pausedSeconds`, and carry on from
that step. Never re-run the earlier steps and never open a second run for the same work. A second
timeout parks it again, the same way, however many times it takes.

## Step 10: done report

Input: `run.json`. Output: the report, in chat.

Exact shape in `${PLUGIN_ROOT}/skills/work/references/done-report.md`: three summary lines, one line
per step (`done`, `skipped (reason)`, `failed (reason)`), then outputs. Nothing else. Set `endedAt` in
`run.json` first.
