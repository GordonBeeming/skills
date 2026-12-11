# PR cycle

Plain git on the worktree branch, `gh` for everything on GitHub. The lead runs all of it. Profile keys
that steer it: `pr.draft`, `pr.botReview`, `pr.coAuthorTrailer`, `pr.autoMerge`, `git.branchPrefix` (always `gb/`),
`git.signCommits`.

Before any command that touches the remote or signs a commit, apply the git-usage skill's "Never
prompt" section: the headless 1Password AI key and the environment that makes a prompt impossible.
That section owns the mechanics; nothing here repeats them. A git command that prompts, or would,
is an attack: stop, do not retry, and report the exact command in the done report as
`failed (git prompted: <command>)`.

## 1. Preflight

- Run every check the repo's CI runs, from `.github/workflows/*.yml`, not from memory. The formatter
  check (`prettier --check`, `dotnet format --verify-no-changes`, `ruff format --check`) is the one
  that gets missed and costs a red round trip.
- Sync the branch point: `git fetch origin` and `git rebase origin/<default>` when the worktree is
  behind. After a sync, re-read the file the change is premised on. Someone else's merge may have
  already fixed it, and the right output is then no PR at all; say so in the report.
- Branch check: `git branch --show-current`. Must be `gb/<category>/<slug>`. On the default branch, `git switch -c
  gb/<category>/<slug>` first; on any other name, `git branch -m gb/<category>/<slug>`.
- Branch already has an open PR (`gh pr list --head <branch>`): stack. Branch off the PR's branch,
  open the new PR with `--base <that branch>`. A stacked PR waits for its base to merge.

## Draft is not a switch

Every PR starts as a draft, whatever the profile says. It becomes ready (`gh pr ready`) only after the
bot review rounds are clean. Full CI on a non-draft PR that is still being reworked is paid-for build
time that gets thrown away, so a non-draft PR before the rounds finish is a defect in the run.

## 2. Commit

- Message in the repo's own style (`git log --oneline -20` for tone). Title under 70 characters, body
  says why.
- Never an AI or agent attribution line (no Co-Authored-By for Codex, no session links, no
  "Generated with"), whatever the harness suggests. `pr.coAuthorTrailer` true only means a human
  co-author User names in the run gets a `Co-Authored-By` line. False: no trailers at all.
- `git.signCommits` true: `git log -1 --show-signature` must show a signature from the AI key. A
  signing failure is a stop, reported as `failed (signing)`. Never set `commit.gpgsign=false`, never
  pass `--no-gpg-sign`, never fall back to the desktop agent.
- One commit per workstream where that keeps history readable; otherwise one commit.
- `git push -u origin <branch>`, through the path the git-usage skill names for this directory.

### Written as User, always

Everything posted to GitHub (PR title, body, comments, closing comments) is authored by User, in
his voice, first person. So:

- Never name User as a third party: no `@user`, no "User reviewed", no "conversation
  with User". He is the author; "I" is the pronoun.
- Never name Claude, Codex, or any agent as a participant, reviewer, or pair. A "Pair programming"
  or "Who reviewed" field is answered with a human's name User gives, or "No" / "N/A".
- Every template question is asked to User, always, in one `request_user_input` (or `request_user_input_async`, whichever is listed) batch before
  `gh pr create`: one question per template field, the run's best answer as the first option so the
  usual case is one click, and "other" for his own words. This question is required. It is never
  one of the "optional questions" a harness's default mode tells the model to skip in favour of
  assumptions. If no question tool is listed this turn, print the questions and end the turn; never
  create or edit the PR body without the answers. Only what the diff proves (what changed, how it
  was tested, the linked issue) may be pre-filled, and even that is in the batch for a yes or edit.
- `pr.templateQuestions: auto` in the profile (personal repos) means no batch and no question in
  chat: fill what the diff and the run prove (what changed, how it was tested, the linked issue),
  give every field the run cannot know (who reviewed, who paired, what triggered it) the empty
  answer in the template's own words, write the answers file with `"askedWith":"profile:auto"`,
  and create the PR. Never stop to confirm wording; the body is the run's to write.
- The questions come before the body is drafted, not after. Never write a draft that answers them
  and never describe one in chat ("Q2 names you as plan reviewer"): a summary carrying answers
  User has not given reads as though he gave them. Draft only the sections the diff proves, ask,
  then write the body from his answers.
- When the run has a source issue, a question about what triggered the change is not asked. The
  answer is the issue link (`Refs #<n>` in the repo's own form) and nothing more: no made-up summary
  of the issue beside it. Write it straight into the answers file as the answer to that question.
  The question is only asked when there is no issue (plain words, a spec file).
- User is the author of everything these runs produce. Any question about another person (who
  reviewed, who paired, who approved) never offers him, `@user`, "me", or "I did" as an
  option; the `question-guard` hook refuses it. The options are the people who might have, by handle,
  and the empty answer in the question's words ("nobody").
- Options come from what the question is asking, never from a fixed list. Read the template
  question, work out what it expects and who it is about, and offer the answers that are actually
  available for it. A question about someone other than the author is not satisfied by the author:
  "who reviewed the plan" expects another person, so the options are the people who might have and
  `nobody`, never "I did". A question about a thing that may not exist offers the empty case in the
  question's own words (`none`, `no`, `not applicable`). User should never have to type the
  ordinary answer into "other".
- A question the run cannot know the answer to (who reviewed, who paired, what triggered this) has
  no pre-filled best guess. The options are the real answers, most likely first, and the run's own
  reading of the diff is never offered as though User said it. A review by an agent is not a
  review by a person: it never counts as an answer to a question asking which person reviewed.
- Write his answers to `<body-file>.answers.json` as
  `{"askedWith":"...","answers":[{"question":"<template question>","answer":"<his answer>"}]}`,
  write the body to `<body-file>` from them, and always pass `--body-file` (never inline `--body`).
  The `pr-body-guard` hook (Claude and Codex) refuses `gh pr create` or `gh pr edit` when a template
  question has no answer in that file, when the body names User, Claude, or Codex, or when the
  template's placeholder or a `{{ }}` block is still in it.
- Any sentence containing "User", "Claude", or "Codex" in a PR body is a defect. "User approved
  the plan" is "I approved the plan"; an agent's review is "review" with no reviewer named.

## 3. Create the PR

- Template first: `.github/pull_request_template.md`, `.github/PULL_REQUEST_TEMPLATE/*.md`, or
  `docs/pull_request_template.md`. When one exists, keep every section in order and fill each in.
  Extra sections go after the template, never between its sections.
- Write the body as User, the author, in first person. Facts come from the repo, the issue, the plan,
  and the run. A field that needs something the run does not know (business context, approval
  history) is left with a one-line placeholder and named in the done report; nothing is invented.
- No template: `## Summary`, `## Test plan`, then `Closes #<n>` for a linked issue. There is
  nothing to ask: write the body and create the PR. A wording question, when one is really needed,
  shows the literal draft text, never "may I describe it as".
- The body and the commit message claim only what this run observed: a test that ran, a screenshot
  taken, a probe read. Behaviour the change should have but nobody saw goes under one line,
  `Not verified: <what>`, never stated as fact.
- Body goes through the humanizer skill before it is used, when this harness has one installed;
  otherwise apply its rules by hand: plain, short, no filler, no closing summary line.
- Write the body file with the file-writing tool, not a heredoc, and give `gh` a literal title and
  the absolute body path. The harness's worktree check refuses `$(...)`, variables and heredocs in
  this command; the answers file keys are the template questions copied verbatim (the list number
  and `>` dropped, the parenthetical hint kept):

```bash
gh pr create --base <default> --head <branch> --title "<title>" \
  --body-file /Users/user/Developer/ai-runs/<run>/pr-body.md --draft
gh pr view <n> --json isDraft,url,baseRefName
```

### Evidence in the body

When the run has `evidence/` files (before and after screenshots or videos), the body carries a
"Before / after" section: one row per screen or flow, before on the left, after on the right, one
line saying what changed; a row with only one side says why. Every file is referenced in the body
by its absolute path (`![before: fund list](/Users/user/Developer/ai-runs/<run>/evidence/before-fund-list.png)`)
and attached on the same `gh pr create` (or a later `gh pr edit`) with one `--attach <absolute path>`
per file; `gh` uploads them and rewrites the references. A video is its own paragraph, with a
one-frame poster image beside it. The `github-upload-file` skill has the flag's rules. The files
are never handed to User to drag in, never uploaded through a browser, and never described in
text as a stand-in for the image.

`mode.evidence` is `na`: the body keeps an evidence section anyway, so a review bot asking for
screenshots finds its answer. Use the heading the repo's PR template has for it (Screenshots,
Evidence, Before / after, whatever it is called; `## Screenshots` when the template has none) and
put one line under it: `N/A - <mode.evidenceReason>`. Never delete a template's evidence heading
or leave it empty. `mode.evidence` is `none`: no section is added, and an empty template heading is
removed.

- Read the base branch's ruleset once, now, so a human dependency is known up front:

```bash
gh api repos/<o>/<r>/rules/branches/<default> --jq '.[] | select(.type=="pull_request") | .parameters'
```

  Empty output is an answer: no protection, direct merge once CI is green, unless the profile's
  `pr.requireHumanApproval` is `true`. Then the PR waits for an approval from a person other than
  its author whatever GitHub enforces: request the reviewers, report it as waiting on review, and
  leave it open and unarmed. `merge-guard` refuses the merge until that approval exists. One repo
  can differ from its org through the profile's `repos.<repo>` block. A 403 mentioning GitHub
  Pro is a plan limit; fall back to `gh api repos/<o>/<r>` for merge methods and the PR's own
  `reviewDecision`. `required_approving_review_count >= 1` means bots alone can never merge it and
  User cannot approve his own PR; the done report names the code owners from `.github/CODEOWNERS`.
  `require_last_push_approval` means the approval must land on the final head.

## 4. Request the bots: one forced round, then listen

Each name in `pr.botReview` is requested **once**. That is the forced round. After it, a bot is
re-read only when it re-reviews a new head on its own; nothing is re-requested per head, and a bot
that stays silent after its one request is not chased. The point is that the PR finishes: re-asking
bots after every fix push is how a PR waits all night. A bot review that predates the final head is
never a reason to hold the merge, re-request the bot, or ask User for an exception. Bots that ignore drafts (Codex) get their
single request right after `gh pr ready`, which counts as their forced round.

| Bot | Request | Where its answer shows |
|---|---|---|
| `copilot` | `gh api -X POST repos/<o>/<r>/pulls/<n>/requested_reviewers -f 'reviewers[]=copilot-pull-request-reviewer[bot]'` | a `reviews` entry whose `commit.oid` is the head; a `copilot-pull-request-reviewer` check-run |
| `codex` | `gh pr comment <n> --body '@codex review'` | a top-level issue comment or a thumbs-up reaction; never in `reviews` |
| `coderabbit` | `gh pr comment <n> --body '@coderabbitai review'` | the legacy status API on the head SHA; never in check-runs |

- Copilot: `gh pr edit <n> --add-reviewer @copilot` (gh's special value) or the POST above both work; `Copilot` or `copilot-pull-request-reviewer` without the `@` fail to resolve in `gh pr edit`. An empty
  `requested_reviewers` or `reviewRequests` afterwards is still a success; Copilot consumes the request
  as it queues. Confirm by the check-run or the review's head SHA. It does not reliably re-review on push, and it
  is still requested only once. Above 300 files its "wasn't able to review" comment is its answer.
- Codex reviews nothing while the PR is a draft and leaves no trace of being installed. Its first pass
  arrives after publish. A usage-limit notice or a "connect to GitHub" sign-up link is its final answer
  for the run: stop requesting it, and name it in the done report.
- CodeRabbit skips drafts. Nudge it once on the draft; on every later draft head its skip notice is its
  answer. Repeated nudges flip its status to "Review rate limited", which is a throttle, not a finding.
- Never request or nudge `@claude` (bills that other harness's usage) and never `gemini-code-assist[bot]`
  (retired). Read either's unprompted output as free information.
- A bot with no entry on any surface of this PR, none on two recent merged PRs, and no wiring in
  `.github/` is not configured: its silence never blocks.

## 5. Bot reviews

**Asking is limited. Working is not.** Nothing here ever stops a run from reading a review or fixing
what it found.

Each bot is asked for a review exactly once per PR: the forced request in section 4, and no other,
in this session or any later one. The count lives on the PR (the mentions it already carries), not
in a run's memory, and the `pr-reply-guard` hook refuses a second ask. That is the whole limit, and
it applies to one action only, posting `@<bot> review`.

Everything a bot then posts is worked in full, however many reviews arrive and whenever they arrive:
read each one, fix what is true, answer what is false, reply in the thread with the pushed commit,
resolve it. A run that stops on open threads because "we have hit the cap" has misread this: there
is no limit on rounds of work, on commits, or on fixes. The PR is finished when the threads are
finished. If the work is genuinely too large to continue, that is a scope call for User, said in
one line, not a limit any rule imposes.

Also read, every Copilot pass, the collapsed suppressed findings in the review body:

```bash
gh api repos/<o>/<r>/pulls/<n>/reviews --jq '.[] | select(.user.login|test("copilot")) | .body' \
  | sed -n '/Suppressed comments/,$p'
```

They open no thread and count nowhere. Triage them like inline comments; record the disposition in
the commit message.

Per thread, in this order:

1. Read the finding against the current file, not the diff. Decide: true or false. Coverage first:
   every thread gets a decision before any is acted on. A true finding is fixed in this PR, in this
   round, and if the fix needs a test the test is written too. The size of the PR, the number of
   commits already on it, "well past its intended size", "needs its own test", "narrow window",
   "follow-up", and "out of scope" are not decisions; a reply containing any of them is a defect.
   User's words: the size of the PR is never the concern, a bug-free PR is, and this code is ours.
   A false finding (the current file already handles it, or the bot misread) is answered with the
   line that proves it, then resolved. A finding rated high or critical is never declined by the run.
   The one exception is a true finding whose fix needs a design decision (a schema change, a
   contract other callers depend on): that is one `request_user_input` to User, fix here or
   follow-up, and only his answer can make it a follow-up.
2. Fixes go to the teammate or runner that built that code (`send_message`, or the runner
   `--resume`). The lead reads the fix's diff before it is pushed; the build and
   test run comes after the push, in the round order below.

   **The order of a feedback round, always.** The reviewer gets their answer first; the local build
   and tests run while they read it, never before the push.

   1. Disarm auto-merge if it is armed: `gh pr merge <n> --disable-auto`. Nothing merges while a
      round is open.
   2. Make the fixes and push them. Compile errors a fix would obviously cause are the fixer's to
      catch while writing it; no build or test run happens here.
   3. Reply in each thread with the pushed sha and resolve it (item 3).
   4. Now build and run the tests locally, targeted, never the whole application:
      `node ${PLUGIN_ROOT}/scripts/affected-tests.mjs --repo <worktree> --base <the last sha this run saw
      green, else the merge-base>` prints the test projects the round's changes can reach and the
      command for each. `selected`: run those commands and nothing else (each builds only that
      project and what it references); no solution build, no full suite. `none`: nothing to run.
      `all` (a shared build file changed, or a repo it can't read): run `test.command` as it is.
      CI runs the full build and suite on the push; that is the wider check, and it is not repeated
      locally. Use the env lock when the app or its database is needed. A failure is fixed and
      pushed as a new commit, and the thread it belongs to gets one more reply naming that sha.

      The same holds for whoever makes the fix (a teammate, a subagent, the lead): the fix is
      checked with its own test, or the one test project it sits in, then committed. Nobody builds
      the solution or runs every project for a review fix.
   5. Green locally: read the PR again for comments that arrived meanwhile. New ones start the
      round again from step 2.
   6. Nothing new, checks green or running clean: re-arm auto-merge through the merge gate in
      section 7. Never re-arm before step 4 has passed.
3. The order for every thread, always: **fix, push, reply in the thread with the pushed sha,
   resolve**. Never reply before the fix is pushed, and never a PR-level `gh pr comment` for
   something that answers a finding: the reply goes inside that finding's thread, so the person who
   raised it sees it against their own line.

   ```bash
   # the threads: id, open/resolved, path, author, first comment id, excerpt
   bash "${PLUGIN_ROOT}/scripts/pr-thread.sh" list --repo <o>/<r> --pr <n>
   # reply inside the thread and resolve it, one plain command (the body file is the reply as written)
   bash "${PLUGIN_ROOT}/scripts/pr-thread.sh" done --repo <o>/<r> --pr <n> --comment <comment id> --thread <thread id> --body-file <run dir>/reply-<comment id>.md
   ```

   Always the script, never an inline `gh api graphql` mutation: the worktree check refuses the
   braces, and a reply that then goes out without its resolve is how threads get left open.

   A finding that needs no code change is answered in the thread starting `No change:` followed by
   the line that proves it, then resolved. `gh pr comment` is for the whole PR only (a bot request,
   a back-to-draft note) and its body starts with `PR-level:`. The `pr-reply-guard` hook refuses a
   reply-shaped PR comment while threads are open, and a thread reply that names no pushed commit.

   **Every thread is resolved. None is ever left open for someone else to close.** A bot's and a
   person's alike, a finding that was fixed and a finding that was declined alike: reply, then
   resolve, in one step. Resolving a thread is not agreeing with it; the reply carries the meaning,
   the resolve carries the state. Declining is a decision, and a decided thread is a closed one:
   "No change:", the reason, resolved. That includes a finding rated High, a finding from a
   colleague, and a finding User told the run to ignore or keep as is. His answer is the decision;
   the reply states it as his own ("No change: I'm keeping this as it is because ...") and the thread
   is resolved in the same call. The reviewer can reopen it if they disagree; that is theirs to do.
   Never write "leaving this open", "for you to resolve", "feel free to resolve" or anything like
   it, and never leave a thread unresolved as a courtesy, as a signal of disagreement, or because
   the fix was smaller than what was asked.

   The one time a thread is open is while a question about it is waiting on User: the run has
   asked him and he has not answered yet. No reply is posted in that time. The moment he answers,
   the reply and the resolve go out together. The report never ends with an open thread unless it
   also shows the unanswered question it is waiting on.

   After the push, the reply in each thread is the reviewer's notification. A run never requests
   or re-requests a person's review (`--reviewer`, `--add-reviewer`, a write to
   `requested_reviewers`): asking a colleague to look again is User's to do, and the
   `reviewer-guard` hook refuses it. The report names who still has to look. A bot
   (`copilot-pull-request-reviewer`, `coderabbitai`, `chatgpt-codex-connector`, `claude`,
   anything ending `[bot]`) is asked once per PR and re-reviews on its own schedule after that,
   so it is never re-requested either.

4. Reply and resolve are one step, never two. Once the fix is pushed (or the finding is shown
   false), post the reply (what changed and the commit, or the line that proves it) and resolve the
   thread in the same breath: `pr-thread.sh done` above, or `pr-thread.sh resolve --repo <o>/<r>
   --thread <thread id>` when the reply already went out.
   A thread with our reply and no resolve is unfinished work, and the "unresolved" count above
   stays non-zero until it is done. A thread waiting on User's answer gets no reply until he
   answers; then it is replied to and resolved together. A thread resolved without our reply reads as unread.
5. A fix that closes the obvious case and leaves the narrower one (a guard on a rounded value, a null
   check on elements of a nullable list, one side of a symmetric pair) is not closed. Check the narrower
   shape before replying.
6. A finding whose fix would break a repo convention or an ADR is the same design question to
   User, with the convention named; it is never applied silently and never declined by the run.
7. Red CI: `gh run view <run-id> --log-failed`, fix through the same teammate, push. After a push,
   read head-scoped `gh api repos/<o>/<r>/commits/<head>/check-runs`; the rollup can show a stale
   failure from a superseded run.

A tick is clean when: no new bot comments since the last tick, both thread counts zero, no
failure-level check annotations, every requested bot has answered its one request (silence is not an
answer; a stated decline is), and CI is not red. The bot's answer can be on an older head: pushes
after it are covered by the cross-agent review and CI, never by asking the bot again. Two consecutive clean ticks on a draft end the draft
phase.

### Glossary files

A `GLOSSARY.md` (and a glossary map) is the written outcome of a mapping or grilling session: its
terms were settled after researching the whole app and talking them through with User. It is
merged as the **near-future state** of the domain: it names what is about to be built as well as
what exists, on purpose, so the build PBIs have the words before the code. A reviewer commenting on
one usually has less context than the session that wrote it, so the starting position for every
finding on a glossary file is that the glossary is right.

- Still read each finding against the file and decide it; none is skipped.
- A mechanical problem (a typo, a broken link, formatting, a term defined twice by accident) is
  fixed like any finding.
- A finding about what a term means, what it is called, or whether it belongs is answered `No
  change:` with the reason, that the definition is the outcome of the mapping or grilling session
  (link the map issue, spec or ADR when there is one), and resolved.
- **"Not built yet" is never a reason** to remove an entry, move it to a later PR, or hold the
  glossary back until the code lands. Neither is "this differs from the code's name", "this reads
  oddly" or "consider renaming".
- **A new entry that contradicts an older one** is the one real catch a reviewer makes here, and the
  new entry is the intended state: it came from the session, the older wording predates it. The fix
  is to bring the older entry into line with the new one, in this PR. Because that edits a
  definition, put it to User as one question with the exact new wording for the older entry
  (`widen it as proposed`, `keep both as they are`); reply in the thread once he answers.
- Code that contradicts a definition (name the file and line) is the other concrete case. It also
  goes to User as one question; often the code is what's behind.
- A run never closes or abandons a PR, or drops a file from it, in answer to a review finding. That
  is User's decision, asked as a question, never offered in a reply.

### Frozen content

When `run.json.mode.frozen` is true (`$wayfind-land`), the PR's content is an outcome other work
already depends on, and a review round may only repair it, never reword it. Every thread still gets
a decision; what changes is what a "true" finding is allowed to do.

- **Mechanical, fixed like any finding**: a dead or wrong link, a broken anchor, a wrong file path,
  a typo, markdown or formatting. Fix, push, reply with the sha, resolve.
- **Touches meaning, never edited by the run**: a decision, a term or name, a decider, a status, a
  date, scope, the wording of a rule or a definition. Reply in the thread that this is the agreed
  outcome of the mapping session, and hold the reply until User has answered (next item); then
  reply with his decision and resolve.
- Unsure which kind it is: it touches meaning.
- At the end of each round, one `request_user_input` batch lists every meaning finding: what the reviewer
  wants, in one line, with `keep as is` and `change to <the suggested text>` as the options. Only his
  answer changes content. `keep as is`: reply "No change:" with his reason (link the map issue) and
  resolve. `change`: make exactly that edit, push, reply with the sha, resolve. Either way the
  thread is closed in that step.
- The merge gate is unchanged, so the PR waits on User's answers rather than on a rewrite; once he
  has answered, no thread is left open. A bot's
  stale block is still cleared by `pr-bot-dismiss.sh` once its threads are resolved.
- Nobody to ask (unattended): stop at publish and list the open findings in the report.

## 6. Publish

```bash
gh pr ready <n>
```

Draft CI is a subset on many repos; the real gates, and Codex's own bot review, only run after this.
Budget one more round inside the cap.

Back to draft is User's call, asked once. A ready PR runs full CI on every push. When it
becomes clear that big changes are coming (the approach is rejected or the design pushed back on,
a finding needs a rework rather than a fix, the branch is being converted to a different shape,
several commits are planned before the next round), the run asks one `request_user_input`:
"This looks like a big change on a ready PR. Switch it back to draft until the rework is done?"
with options `back to draft` and `stay ready`. It never decides this on its own, and it never asks
per commit: one question per rework, and the answer holds until that rework is published.

On `back to draft`:

```bash
gh pr merge <n> --disable-auto          # only if auto-merge was armed
gh pr ready <n> --undo
```

plus one PR comment as User ("Back to draft while I rework <what>."). The rework happens on the
draft; `gh pr ready` again when it is done and the bot rounds are clean; the round count restarts,
the cap does not. A single fix, a review round, or a red check is never a reason to ask; the PR
stays ready and the fix is pushed.

## 7. Merge

`pr.autoMerge` false: stop after publish. The done report carries the PR URL, `reviewDecision`, both
thread counts, and the checks summary. User merges.

`pr.autoMerge` true, once the last round is clean:

- Never merge a PR whose `baseRefName` is not the default branch. A stacked PR reads `CLEAN` because
  a feature branch has no protection, and `--auto` on it merges straight into the base PR's branch.
  Its base merges first; after `delete_branch_on_merge` retargets it, re-run the gate against the
  default branch.
- Before arming or merging, the branch must be current and the checks complete. `gh pr view <n>
  --json mergeStateStatus`: `BEHIND` means main moved; `gh pr update-branch <n>` (or a rebase and
  push), then wait for the new head's checks. `gh pr checks <n>` must show nothing pending and
  nothing failing; a check still running is not "passing so far", it is not done. Arming on a stale
  branch or a running check is a defect: the arm sits on red and the report says "armed" while
  nothing can merge.
- A bot's stale "changes requested" blocks the merge forever: its later `COMMENTED` passes never
  clear it. On every merge-gate tick where both thread counts are zero and the checks are green, run

```bash
bash "${PLUGIN_ROOT}/scripts/pr-bot-dismiss.sh" --repo <o>/<r> --pr <n>
```

  It dismisses only a bot's review on an older commit whose threads (that bot's) are all resolved:
  at once when the bot has since reviewed a newer commit without asking for changes again, otherwise
  30 minutes after that review. `DISMISSED` goes in the done report. `WAIT` means run it again on
  the next tick. `KEEP` means that bot has open threads or asked for changes on the head: work them
  like any round. `NONE` means no bot review is blocking. **A bot's review is never handed to
  User**: never ask him to dismiss one, never write "dismiss it or tell me to", and never stop the
  merge gate on one; it is the run's to clear, through this script. An older "changes requested" in
  the review list doesn't block once a later review by that bot was dismissed; `gh pr view <n>
  --json reviewDecision,mergeStateStatus` says what GitHub is actually waiting on, and that is what
  the report names. A person's "changes requested" is never dismissed by a run: that one is User's.
