---
name: review
description: >
  Review code at a chosen depth, report the findings first, and post back only what User then chooses. Explicit slash only: runs when
  User types `$review [target] [--depth auto|quick|standard|deep|ultra] [--post levels] [--event ...] [--cap time]`. Target
  is a PR URL or number, a branch name, nothing (the current branch against the default branch),
  `backlog`, or `dependabot`. Not for fixing review comments on my own PR (use $work), not for
  judging a screen or its UX, never merges anything, and never triggered by a bare URL or a pasted
  PR link.
---

# $review

One fixed path: menu, resolve, gather, review, verify, rank, artifact, write-back, fix plan, report.
The lead reads every hunk itself. At `ultra`, six independent seats review the change, followed
by one verification pass before findings are ranked. Nothing reaches GitHub unless
step 0 chose it. There are no gates after step 0: nothing else stops and asks.

The shared review rules and automatic thresholds live in `references/review-contract.json`,
`references/review-common.md` and the selected `standard.md`, `deep.md` or `ultra.md` reference.
Read them before review. Deep is the thorough single-reviewer mode; the former Deep panel is now
Ultra, explicit only. Auto never selects Ultra. For an unattended caller with pinned snapshots
and a structured schema, use `references/unattended.md` instead of the interactive steps below.

Each step names its input and output.

## Caps

| Cap | Value | On hit |
|---|---|---|
| Panel experts | 5 | fixed roster in `references/panel.md`, never more |
| Verification passes | 1 | no second pass; unverified findings stay `unverified` |
| Concurrent reviewers (backlog) | 5 | queue the rest |
| Runner timeout (claude, agy, grok) | none, unless `--cap` was given (the runner gets what is left of it) | mark that pass `failed (timeout)`, carry on |
| Wall clock | none, unless User passes `--cap <time>` | stop, mark remaining steps `skipped (cap)`, write the report |

Delegate only at `ultra` (the panel) and for a backlog of five or more PRs. One PR at `quick`,
`standard` or `deep` is the lead's own read. No subagent ever double-checks the lead.

## Flags

- `--depth auto|quick|standard|deep|ultra`. `auto` picks from the target in step 1. What each does: `references/depth-matrix.md`.
- `--post <levels>`: post without asking, levels comma-separated (`blocker,high,medium`) or `none`.
- `--event approve|comment|request-changes`: the review event, without asking.
- `--blind`: read hunks only, explain the change, no verdict, no write-back.
- `--reviewer claude[:<model>]`, `--reviewer agy[:<model>]` or `--reviewer grok[:<model>]` (repeatable):
  an extra independent pass through that runner. `standard`, `deep` or `ultra` only. Defaults: claude
  `sonnet`, agy `gemini-4-argon-medium`, grok `grok-4.7`.
- `--focus "<text>"`: a brief to validate against. Also taken from the words around the command.
- Anything else on the command line is the target.

## Step 0: the menu

Input: the command line, the profile. Output: `mode` for run.json.

Before any other tool call, one `request_user_input` (or `request_user_input_async`, whichever is listed) call with one single-select question, dropped
when `--depth` is already on the command:

1. "Review depth?" options `auto (Recommended)`, `quick`, `standard`, `deep`, `ultra`, each described by what it
   does. `auto` resolves in step 1: `deep` for a PR or branch that is XL or bigger (a size label, or
   over 2,000 changed lines that are not noise) or labelled high risk, `standard` for anything else
   (`backlog`, `dependabot`, `--blind` included). Only `standard`, `deep` and `ultra` can end in an approval;
   `quick` is a blocker check and always holds. None of them re-runs what CI already ran.

Write-back is never decided here. Nothing reaches GitHub until the findings exist and User has
seen the summary (step 7). This question is required; it is not one of the "optional questions" a
default mode tells the model to skip in favour of assumptions.

Record `mode.chosenBy` as `question` or `flag` per answer.

Stop with one line, before any research, when:

- `--post` and the profile says `review.postComments: never`:
  `$review: profile <org> sets review.postComments=never; drop --post`. Same shape for `--event approve`
  against `review.approve: never`.
- `--post` or `--event` with `--blind`: `$review: blind mode never writes back`.
- `--depth ultra` with `backlog`, `dependabot`, or `--blind`:
  `$review: ultra is for one PR or branch; run it on the PRs this pass flags`.
- `--reviewer` with `--depth quick`: `$review: --reviewer needs standard, deep or ultra`.
- Nobody can answer (a routine, `codex exec`, or a teammate session) and a flag is missing:
  `$review: pass --depth and --post (levels or none) when nobody can answer the menu`. Unattended
  with `--post <levels>` and no `--event`, the recommendation in `references/post-review.md` is the
  event.
  A profile `always` never stands in for the flag.

## Step 1: resolve

Input: the target, cwd. Output: `<run dir>/run.json`, `<run dir>/profile.json`.

- Repo: `git rev-parse --show-toplevel`, then `gh repo view --json nameWithOwner`. A PR URL naming
  another repo: pass `-R <owner>/<repo>` on every `gh` call; there is no local checkout, so step 4
  ends `skipped (no local checkout)`.
- Target: `backlog` or `dependabot` as written; a URL, `#n`, or a number is a PR; a name is a branch
  and must pass `git rev-parse --verify <name>`; nothing is the current branch. On the default branch
  with no target: stop, `$review: on <default>; name a PR or branch`.
- Default branch: `git symbolic-ref refs/remotes/origin/HEAD --short`, else `origin/main`, else
  `origin/master`, else stop with one line.
- Profile: `bash ${PLUGIN_ROOT}/scripts/review-gather.sh profile --dir <repo> --out <run dir>`
  writes `profile.json` (and creates the run dir). Exit 2 is an unknown key; stop and print its
  output. Keys read here: `review.postComments`, `review.approve`, `test.command`.
- Run dir: `${CODEX_HOME:-$HOME/.codex}/runs/<yyyymmdd>-review-<slug>/`, slug `pr-<n>`, the branch
  name, `backlog`, or `dependabot`. Write `run.json` in the shape in `references/depth-matrix.md`
  with every step `pending`. Update it at every step boundary.
- `auto` resolves here, once the size is known; `mode.depth` records the result, `mode.depthAuto: true`.
  Print one scope line: target, base, file count, `+a/-d`, depth (`auto -> deep (4XL)`), write-back.

## Step 2: gather

Input: the resolved target. Output: `<run dir>/diff.patch`, `pr.json`, `threads.json`, `checks.txt`,
`context.md`; for `backlog` and `dependabot`, `triage.json`.

PR target, one command (it runs the `gh pr view`, `gh pr diff`, `gh pr checks`, and GraphQL
`reviewThreads` calls; `--blind` limits it to the diff and file counts):

```bash
bash ${PLUGIN_ROOT}/scripts/review-gather.sh pr --repo <owner>/<repo> --pr <n> --out <run dir> [--blind]
```

Run it as written: an inline version with a quoted GraphQL query, a redirect after `&&`, or
`$((...))` is refused in a worktree session as too complex to verify. Read a file range with the
Read tool's offset and limit, not `sed -n` arithmetic. `--blind` never uses `gh pr diff --patch` (it
prepends commit messages). Blind sees no title, body, labels, threads, checks, or commit messages;
if any are already in context from earlier in the session, say so in the report.

Branch target: `base=$(git merge-base HEAD <default>)`, then `git diff "$base"...HEAD` plus
`git diff HEAD` for uncommitted work, both into `diff.patch`.

`context.md`: what the change does in plain words (blind: from the hunks alone), the kinds of
change it makes (data model, API, background work, caching, auth, UI, integration) with the
design-considerations lists that therefore apply, the `AGENTS.md`
and `CLAUDE.md` paths at the root and in each touched directory, the files skipped as noise
(lockfiles, generated clients, vendored code, `dist/`, `bin/`, `obj/`) so the exclusion is visible,
and the test command (`test.command`, else what CI runs).

`backlog` and `dependabot`: `references/backlog-triage.md` builds `triage.json` and prints the
triage table before any PR is read.

## Step 3: review

Input: `diff.patch`, `context.md`. Output: `<run dir>/findings.json` (schema in
`references/depth-matrix.md`); `--blind` writes `reading.md` instead.

For Deep, also read `references/deep.md` and apply its full context and follow-up procedure.

Coverage first, ranking later. Every finding goes in, including uncertain and low-severity ones, each
with a confidence and a severity guess. No reviewer, human or agent, is ever told to report only what
matters; step 5 ranks. Read the base-branch code around a hunk before calling it a bug.

- `quick`, `standard` and `deep`: the lead reads every hunk and the code it touches, then writes every
  finding. `standard` also sets `needs_run` where only a build or test can settle it.
- `ultra`: six independent `spawn_agent` calls using the configured review model, one per seat in `references/panel.md`.
  Hand each its shared brief, immutable input paths, schema and coverage instruction. Output
  `panel/<seat>.json`. Every required seat must return a valid result. If a seat or verifier
  fails, record an incomplete Ultra review and hold; never silently substitute Deep or claim
  the missing seat completed.
- `--reviewer`: write `runner/<name>.prompt.md` (generalist brief from `references/panel.md`), then
  `${PLUGIN_ROOT}/scripts/claude-run.sh --mode review --model <m> --repo <repo> --prompt <that file>
  --out runner/<name>.json` (or `agy-run.sh`, `grok-run.sh`). Extract the findings array from the
  report's response.
- `backlog`: batches from `triage.json`, one pass per PR at the chosen depth. Under five PRs the lead
  reads them in sequence; five or more, one `spawn_agent` per PR, model `gpt-5.6-sol`, five at a time.
- `dependabot`: classify per `references/backlog-triage.md`; the concerns are the findings.
- `--blind`: read every hunk, fill context gaps from unchanged code, then sort into the taxonomy in
  `references/depth-matrix.md`. Every count is `grep -c` over `diff.patch`, never an estimate.

Every reviewer that is not the lead is read-only and runs no git network command (`fetch`, `pull`,
`checkout`, `gh pr checkout`). Git never prompts on this machine and a prompt is treated as an attack
(git-usage skill, "Never prompt"). `gh pr diff` and the working copy on disk are enough.

Merge everything into `findings.json` with `expert` set per source.

Coverage is recorded, never assumed. Every changed file is read except noise: lockfiles, generated
clients, migration snapshots, vendored code, `dist/`, `bin/`, `obj/`. Tests and test infrastructure
are not noise; a test helper the change now drives is where runtime cost hides. Write
`coverage: {"complete": true|false, "skipped": [<paths>]}` to `run.json`: anything that is not noise
left unread makes it `false`, and the verdict is `hold (partial coverage)`. A change too big to read
whole at this depth is a reason to go deeper, never to skim. Every pass at every depth also works
through the `cost` brief in `references/panel.md` as a checklist, and through the
`design-considerations` lists for each kind of change the diff makes (the skill's `references/`, then
the repo's own list), as `references/review-common.md` sets out.

## Step 4: verify

Input: `findings.json`. Output: `findings.json` with a `status` per finding, `verification.log`.

- `quick`: `skipped (depth quick)`.
- `standard` and `deep`: CI is the build and test run; never repeat it. Read what CI already settled:
  `gh pr checks <n>` and, for anything failing, `gh run view <run-id> --log-failed`. A finding CI
  settles is marked from CI with the check name as evidence; the finding stays a statement about the
  code, never about the check. Only a `needs_run` finding CI cannot answer gets a local run, and that
  run is the narrowest thing that settles it: one test written or filtered for that case, one
  command, never the suite (CI-skipped tests are the next bullet) and never a full build. With a local checkout: `git fetch origin
  <headRefName>` (headless per the git-usage skill's "Never prompt" section; a prompt is an attack,
  stop and report), `bash ${PLUGIN_ROOT}/scripts/sprig-worktree.sh create --repo <repo> --dest <run dir>/wt --detach --base <headRefOid>`,
  run there, `bash ${PLUGIN_ROOT}/scripts/sprig-worktree.sh remove --path <run dir>/wt` when the step ends. CI still running: say so and verify from the diff, never
  run the suite to get ahead of it. Never launch the app; a finding only a running app can settle is
  marked `unverified` and lands in open questions. Log each command and its real result.
- `standard`, `deep` and `ultra`, when CI ran a selected subset (a `select-tests`-style job, or a touched
  module's test project missing from `checks.txt`): run the test projects of the touched modules that
  CI did not run, at the head (the detached worktree above), under the env lock (`envlock acquire
  <env.lock> --wait`), with the profile's `test.command` scoped to those projects and per-test
  durations on. Findings, `expert: cost`: Medium for any test at 30 s or more, or several tests
  stopping at the same duration (a timeout signature); High when the suite takes more than 1.5 times
  the latest default-branch CI run of the same job. Log the command, the total time, and the ten
  slowest tests. This is the one suite run the review makes; CI could not have shown it.
- `ultra`: one pass over every finding, panel and runner alike. Dedup on file, nearby line, and
  normalised title, keeping the highest severity and every contributing seat. Score 0 to 100 with the
  rubric in `references/ultra.md`; the score overwrites the finder's confidence. A finding
  drawn from a rule file: open the file and quote the rule, drop it if the rule does not say that.
  Drop findings on lines the change did not touch unless the change makes them reachable, and say
  why. `needs_run` findings get the same targeted validation as `standard`. Status: `confirmed` at
  the threshold in `references/review-contract.json` or above, else `filtered`; a verified non-issue is `false-positive`. Nothing is deleted:
  `filtered` and `false-positive` stay in the file and in the artifact appendix.

## Step 5: rank

Input: `findings.json`. Output: `findings.json` with `verdict` and findings ordered by severity.

Severity and category definitions live in `references/review-common.md` for every mode.

**A finding is a defect in the code, never a state of the build.** "CI red", "build break",
"checks failing" are not findings and never appear as one: User reads the checks himself and their
colour tells him nothing he wants from a review. A failing check is a lead, not a result. Follow it
to the code and report what it found, in code terms, with `file:line`, or drop it:

- The failure points at a real defect in this diff: report that defect. The check may be named once
  as evidence, in the finding's body, never as its title.
- The failure is a flaky test, an infrastructure fault, a missing secret, or a break that came from
  the base branch: it is not a finding at all. One line in the report's notes, no severity, no entry
  in `findings.json`.
- The failure is a test this diff broke on purpose (an intended behaviour change with a stale test):
  the finding is the stale test, named by file.

The verdict follows the same rule: it is a judgement on the code, so a PR with a red build and no
code defect is `approve`, and a PR that is green with a Blocker in the diff is `hold`.

Borderline between two: the higher one. Verdict is `approve` when the bar in `references/post-review.md` says approve (at
`ultra`, among `confirmed`), coverage is complete, and the depth fits the size: `standard`, or
`deep` or explicit `ultra` for XL and up. Otherwise `hold`, and `quick` always holds. `review-post-guard` refuses an
approval whose `run.json` (`repo`, `pr`, `mode.depth`, `coverage`) does not show this. With `--focus`, add `meets`, `partial`, or `fails` against
the brief. Backlog with `--approve` uses the same bar. `--blind` has no verdict.

In chat: `quick` prints the verdict and Blockers only; `standard`, `deep` and `ultra` print the verdict,
counts per severity, and the top findings with `file:line`.

## Step 6: artifact

Input: `findings.json` or `reading.md`. Output: `outputs.artifact` in run.json.

`standard`, `deep` and `ultra` (and `--blind` at `standard`) build one HTML file per
`references/artifact.md` at `/Users/user/Developer/artifacts/<repo>/review-<pr-or-branch>-<yyyymmdd>.html`.
Brand from the `brand-guidelines` skill (personal unless the repo's org routes elsewhere). Run the
global visual QA loop before handing back the `file://` link. `quick`: `skipped (depth quick)`.

At Ultra, also render a Markdown report containing per-seat coverage, verified findings,
filtered candidates and caveats. Include it in the PR comment/review body when posting is
explicitly authorised. Never replace it with only a link; if it cannot fit, report the limit
and preserve the local report without silently publishing a partial Ultra result.

## Step 7: post the review, if User says so

Input: `findings.json`, the chat summary. Output: `<run dir>/writeback.log`.

Nothing has been posted before this step, whatever the profile says. In order:

1. The summary in chat: the verdict, the counts per level, and every finding in one line each
   (level, file and line, what is wrong). This is what User decides from.
2. The three questions in `references/post-review.md`: post at all, which levels, which event.
   The event is `request changes` when a Blocker or High is posted and `approve` otherwise;
   `comment` only when User asks for it. Each is skipped by its flag. `no` ends the step: `skipped (not chosen)`.
3. Build `<run dir>/review-comments.json` (one entry per posted finding, anchored to a line the diff
   touches) and `<run dir>/review-body.md`, then post ONE review with the chosen event, exactly as
   `references/post-review.md` sets out. Every comment lands inside that review; never a loose
   comment, never one review per finding.
4. Record every URL in `writeback.log` and `run.json.outputs.review`.

Branch target with no PR: `skipped (no PR)`. `backlog` and `dependabot`: per PR, per the write-back
rules in `references/backlog-triage.md`, still asked once for the whole sweep rather than per PR.

Never merge, never dismiss another reviewer's review, never approve over an unresolved thread.

## Step 8: fix plan

Input: `findings.json`. Output: `<run dir>/fix-plan.md`.

`ultra` only; other depths `skipped (depth <x>)`. One item per `confirmed` finding at Medium or above:
finding id, file, the intended edit in one or two lines. First line of the file:
`$work <run dir>/fix-plan.md --mode plan`. Do not run `$work`, do not edit code.

## Step 9: report

Input: `run.json`. Output: the report, in chat. Set `endedAt` first.

Three summary lines, then one line per step, then outputs.

```text
$review <target> at <depth>: <verdict>. <the biggest finding in one line, or "no Blocker or High">.
Posted: <nothing (not chosen) | <event> with n inline comments <url> | skipped (no PR)>.
Reviewers: <lead | lead + seats that reported | lead + claude>.
Steps: 0 menu done · 1 resolve done · 2 gather done · 3 review done · 4 verify skipped (depth quick) · ...
Outputs: artifact file:///... · fix plan <path> · run.json <path>
```

## Boundaries

- Never edit the target code, never commit, never push, never merge, never retarget or rebuild a PR.
- Posts exactly what step 0 chose, once, and nothing on a `hold`.
- Deliver the review asked for. No refactor proposals, no follow-up tickets; at `ultra` the fix plan
  is the only forward-looking output.
- A finding is never dropped silently. Filtered and false-positive findings stay visible.
- A cap hit is reported as a stop with its reason, never worked around.
