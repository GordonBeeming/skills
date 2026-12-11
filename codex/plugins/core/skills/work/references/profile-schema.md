# Profile schema (v1)

File: `$CLAUDE_CONFIG_DIR/profiles/<org>.json` overlays `profiles/default.json`. `<org>` is the owner
of `git remote get-url origin` (`github.com/<org>/<repo>`, https or ssh form), lowercase. No remote or
no git means default only. Unknown keys are an error: the resolver prints the key and exits 2.

Profiles are shared with Claude, one set of files, resolved the same way regardless of which harness
is asking. Resolver: `${PLUGIN_ROOT}/scripts/profile.sh [--dir <repo>] [--get <dotted.key>]` prints the
merged JSON, or one value with `--get`. It still reads `$CLAUDE_CONFIG_DIR` internally (default
`~/.claude`), that's intentional, not a leftover; it's how a Codex run and a Claude run land on the
same profile.

```json
{
  "plan":   { "postToIssue": false, "requireIssue": false },
  "review": { "postComments": "never", "approve": "never" },
  "pr":     { "draft": true, "botReview": ["copilot"], "coAuthorTrailer": true, "autoMerge": false, "closingComment": "ask" },
  "git":    { "system": "git", "branchPrefix": "gb/", "signCommits": true },
  "test":   { "command": "", "e2e": "none" },
  "azure":  { "default": "", "environments": {}, "prodGuard": "", "named": {} },
  "env":    { "lock": "", "launch": [], "teardown": [], "teardownTimeout": "60s", "ports": [], "portOffsetPerWorktree": false },
  "scope":  { "never": [], "askFirst": [] },
  "evidence": { "driver": "claude", "viewports": ["1920x1080","390x844"], "devLogin": false, "loginDriver": "claude" },
  "wt":     { "pruneDays": 7 }
}
```

Enums: `review.postComments` and `review.approve` are `never`, `ask`, or `always`. `git.system` is
`git` only. `test.e2e` is `none` or `scratch-only`.

## Keys

- `plan.postToIssue`: after the plan is approved or logged, post it as a comment on the source issue.
- `plan.requireIssue`: `$work` refuses to start without an issue and asks for one in step 2.
- `review.postComments`: whether `$review` may post inline comments on a PR.
- `review.approve`: whether `$review` may submit an approving review.
- `pr.draft`: ignored; every PR starts as a draft and is made ready only after the bot rounds. Kept so old profiles still validate. Was: open the PR as a draft so bot rounds happen before it is published.
- `pr.botReview`: the reviewers to request on every head: `copilot`, `codex`, `coderabbit`.
- `pr.coAuthorTrailer`: allow a `Co-Authored-By` line for a human co-author User names. AI or agent
  attribution is never added, whatever this says.
- `pr.autoMerge`: after the bot rounds are clean, arm auto-merge or press the merge; false leaves the
  merge to User.
- `git.system`: always `git`; plain git on a native worktree.
- `git.branchPrefix`: always `gb/`; a branch is `gb/<category>/<slug>` (categories in the git-usage skill).
- `git.signCommits`: commits must be signed; a signing failure is a stop, never a bypass.
- `test.command`: the test command the lead runs in step 8; empty means use what the repo's CI runs.
- `test.e2e`: `none` means never launch the app; `scratch-only` means launch against scratch data only.
- `azure.default`: the environment name to use when none is stated.
- `azure.environments`: environment name to `{ subscription, tenant }` map for the azure skill.
- `azure.prodGuard`: a glob; any resource name matching it needs an explicit go before a write.
- `azure.named`: name to `{ aliases, subscription, subscriptionId, tenant }` for subscriptions User
  calls by name from any repo ("personal azure", "mvp azure"). Lives in `default.json`, so every org
  profile inherits it; an org's `environments` never shadow it.
- `env.lock`: the envlock name to acquire before launching the app; empty means no lock.
- `env.launch`: command substrings that must never run outside a held lock, Codex has no hook to
  deny them automatically, so `$work` and the `envlock` skill are the enforcement.
- `env.teardown`: commands envlock runs on handover to another worktree before granting the lock.
- `env.teardownTimeout`: how long a teardown command may take before the acquire fails.
- `env.ports`: the stack's app ports. On every acquire, a port held by an app from another worktree
  has that worktree's whole stack stopped (every process whose command line names a path inside it);
  a port held by a process from no worktree fails the acquire.
- `env.portOffsetPerWorktree`: the app reads its ports from env, so each worktree gets an offset and
  skips the lock.
- `scope.never`: path globs no `$work` teammate or lead edit may touch.
- `scope.askFirst`: path globs whose edits are called out as an open question at the plan gate.
- `wt.pruneDays`: age after which a clean, unmerged agent worktree (`.claude`, `.codex`, `.agy`) is removed by `/wt-prune` and the weekly prune routine.
- `evidence.driver`: who drives a demo take or evidence capture: `claude` (default; this session, with the `playwright-demo` MCP browser) or `codex` (the take is briefed and run through `take-run.sh`).
- `evidence.viewports`: window sizes to capture, `WxH`, in order.
- `tracker.inProgress`: project board (`<owner>/<number>`) to the Status option that means in
  progress on that board (`{"acme/2": "🏗 In progress"}`). /work moves a claimed issue to it
  with `issue-status.sh`, and asks User once for a board that isn't listed, saving the answer here.
- `voice.narrator`: the `generate-voice` voice name (`assets/voices.json`) that narrates this org's videos when the brand is not personal; `user` when absent.
- `design.considerations`: path, relative to the repo root, of the repo's own design-considerations list (default `docs/agents/design-considerations.md`). The `design-considerations` skill reads it after its shared lists, at design time and at review time; a repo with no such file just uses the shared lists.
- `wayfind.land`: where a PBI's wayfind files end up. `branch` (default): `gb/docs/wayfind-<key>` stays pushed as the research record and is never merged; feature work copies across only what ships. `main`: when User says the wayfinding is done, the wayfind branch goes to a PR with `docs/wayfind/<key>/`. Either way the files live under `docs/wayfind/<key>/` in the wayfind worktree (`clw`/`cow <key>`), and `wayfind-context.sh` tells the session which applies.
- `claude.account`: the Claude account this org's sessions run on, a config folder under `~/.claude-accounts/<name>` that the `ai-launch` launcher picks for any repo under `~/Developer/github/<org>` or `~/Developer/worktrees/<org>`. A list (`["client-a", "client-a2"]`) means several logins for the org: each new launch takes the one with the most room left in its 5-hour and weekly windows (from the usage the status line records), and a resume goes to the account that holds the conversation. Absent means User's own `~/.claude`. Nothing in a skill reads it.
- `confidential.terms`: words that name this client (company, product, short forms). `client-leak-guard.sh` blocks a commit, push, PR, issue, comment, release or attached image in any public repo outside this org that contains one, matched case-insensitively as a whole word. The org folder name, its repo folder names and its `claude.account` names are added automatically.
- `pr.requireHumanApproval`: `true` means a PR is merged or armed only after a person other than
  its author has approved it, whatever GitHub's branch protection says; `merge-guard` enforces it.
  `false` (default) leaves it to branch protection.
- `repos.<repo name, lowercase>`: any profile keys, laid over the org's values for that one repo
  (`"repos": {"ssw.yakshaver": {"pr": {"requireHumanApproval": false}}}`).
- `pr.templateQuestions`: `ask` (default) asks User every template field before the PR is created;
  `auto` (personal repos) asks nothing: fields the diff proves are filled from it, fields the run
  cannot know get the empty answer in the template's words, and the answers file records `profile:auto`.
- `pr.closingComment`: what happens to the closing comment on linked issues at merge time. `ask` (default) asks once; `auto` posts on merge without asking; `review` always shows the draft in plan mode first; `skip` never posts. A `--closing` flag on the command overrides the profile.
- `evidence.devLogin`: true means the repo's seeded dev credentials (documented in its navigate-* skill, CLAUDE.local.md, or README) are test data and the driver types them itself to reach a screen. false means stop and ask User for credentials, then continue; never ask him to sign in for you.
